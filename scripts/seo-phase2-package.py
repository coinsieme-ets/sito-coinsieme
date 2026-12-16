"""Build and validate a private differential from a verified deployed artifact."""
import argparse,importlib.util,json,os
from pathlib import Path
import subprocess,tarfile,zipfile

def load(name,file):
    s=importlib.util.spec_from_file_location(name,Path(__file__).with_name(file));m=importlib.util.module_from_spec(s);s.loader.exec_module(m);return m
p=load('preserve','pages-rassegna.py')
seo=load('editorial','seo-editorial.py')
sitemap=load('sitemap','sitemap-public.py')
ROOT=Path(__file__).resolve().parent.parent

def unpack(file,target):
    with zipfile.ZipFile(file) as z,z.open('artifact.tar') as f,tarfile.open(fileobj=f,mode='r|*') as tar:
        return p.entries(tar,target)

def inventory(root):return {f.relative_to(root).as_posix():p.sha(f.read_bytes()) for f in root.rglob('*') if f.is_file()}

def build(archive,digest,folder,live=False):
    p.require('sha256:'+p.sha(Path(archive).read_bytes())==digest,'SHA-256 base diverso da GitHub')
    folder=Path(folder).resolve()
    if os.name=='nt' and not str(folder).startswith(chr(92)*2+'?'+chr(92)):
        folder=Path(chr(92)*2+'?'+chr(92)+str(folder))
    site=folder/'site'
    p.require(not site.exists(),'Destinazione gia esistente')
    before=unpack(archive,site)
    if live:p.live(before)
    rows=seo.plan(ROOT/'content/seo-priorita.json')
    result=seo.apply(site,rows,strict=True)
    p.require(len(result['checked'])==30,'Coorte incompleta')
    first=inventory(site)
    again=seo.apply(site,rows,strict=True)
    p.require(not again['changed'] and inventory(site)==first,'Generazione SEO non idempotente')
    sitemap.refresh(site)
    after=inventory(site)
    allowed={r['path'] for r in rows}|{'index.html',seo.ALIAS}
    added=sorted(set(after)-set(before));removed=sorted(set(before)-set(after))
    modified=sorted(n for n in before if before[n]!=after.get(n))
    p.require(not removed and added==[seo.ALIAS],'Aggiunte/rimozioni non autorizzate')
    p.require(set(modified)==allowed-{seo.ALIAS},'Modifiche estranee o priorita non aggiornate')
    p.require(before['sitemap.xml']==after['sitemap.xml'],'Sitemap alterata senza nuove pagine indicizzabili')
    # Source static pages and package must be semantically identical; CRLF in a
    # Windows checkout is not a content change in the Linux deployment artifact.
    for r in rows:
        if not r['path'].startswith('articoli/'):
            p.require((ROOT/r['path']).read_text(encoding='utf-8')==(site/r['path']).read_text(encoding='utf-8'),'Sorgente statico divergente: '+r['path'])
    receipt={'base_digest':digest,'before':before,'after':after,'modified':modified,'added':added,'removed':removed,
             'unchanged':len(before)-len(modified),'metadata_pages':30,'idempotent':True,'published':False}
    (folder/'verification.json').write_text(json.dumps(receipt,sort_keys=True,indent=2),encoding='utf-8')
    with zipfile.ZipFile(folder/'differential.zip','w',zipfile.ZIP_DEFLATED) as z:
        for n in modified+added:z.write(site/n,n)
        z.writestr('VERIFICA.json',json.dumps(receipt,sort_keys=True,indent=2))
    print(json.dumps({k:v for k,v in receipt.items() if k not in ('before','after')},ensure_ascii=False),flush=True)
    return receipt

if __name__=='__main__':
    parser=argparse.ArgumentParser();parser.add_argument('folder');parser.add_argument('--archive');parser.add_argument('--digest');parser.add_argument('--live',action='store_true');args=parser.parse_args()
    folder=Path(args.folder);folder.mkdir(parents=True,exist_ok=True)
    if args.archive:
        build(args.archive,args.digest,folder,args.live)
    else:
        base=p.latest()
        artifacts=[a for a in p.gh(f"actions/runs/{base['run']}/artifacts")['artifacts'] if a['name']=='github-pages' and not a['expired']]
        p.require(len(artifacts)==1,'Artefatto pubblico non identificabile')
        a=artifacts[0];archive=folder/'base.zip'
        with archive.open('wb') as out:subprocess.run(['gh','api',f"repos/{os.environ['GITHUB_REPOSITORY']}/actions/artifacts/{a['id']}/zip"],stdout=out,check=True)
        receipt=build(archive,a['digest'],folder,True)
        p.require(p.latest()==base,'Base cambiata durante il collaudo')
        (folder/'baseline.json').write_text(json.dumps({'base':base,'artifact':a},indent=2),encoding='utf-8')

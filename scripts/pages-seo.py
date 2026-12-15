"""Isolated technical SEO release over the exact latest deployed artifact."""
import importlib.util
import json
import os
from pathlib import Path
import subprocess
import sys
import tarfile
import zipfile

def module(name, file):
    spec=importlib.util.spec_from_file_location(name,Path(__file__).with_name(file))
    m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m);return m
p=module('preserve','pages-rassegna.py')
seo=module('sitemap','sitemap-public.py')
FLOW='.github/workflows/pages-seo.yml'
folder=Path(os.environ.get('RUNNER_TEMP','scratch/seo-release'))

def download(run,name,target):
    matches=[a for a in p.gh(f'actions/runs/{run}/artifacts')['artifacts'] if a['name']==name and not a['expired']]
    p.require(len(matches)==1,'Artefatto mancante o ambiguo')
    a=matches[0]
    with target.open('wb') as out:
        subprocess.run(['gh','api',f"repos/{os.environ['GITHUB_REPOSITORY']}/actions/artifacts/{a['id']}/zip"],stdout=out,check=True)
    p.require('sha256:'+p.sha(target.read_bytes())==a['digest'],'SHA-256 ZIP differente da GitHub')
    return a

def unpack(file,dest=None):
    with zipfile.ZipFile(file) as z,z.open('artifact.tar') as f,tarfile.open(fileobj=f,mode='r|*') as tar:
        return p.entries(tar,dest)

def inventory(root):
    return {f.relative_to(root).as_posix():p.sha(f.read_bytes()) for f in root.rglob('*') if f.is_file()}

def transform(site):
    file=site/'anteprima-sportello/index.html'
    before=file.read_bytes()
    old=b'<meta name="robots" content="noindex,nofollow">'
    new=b'<meta name="robots" content="index,follow">'
    p.require(before.count(old)==1,'Sportello: noindex inatteso o rilascio gia effettuato')
    file.write_bytes(before.replace(old,new))
    p.require(b"connect-src 'none'" in before,'Protezione Sportello assente')
    p.require(b'noindex,nofollow' in (site/'sportello/index.html').read_bytes(),'Demo privata non protetta')
    report=seo.refresh(site)
    return report

def fresh(receipt):
    p.require(p.latest()==receipt['base'],'Base pubblica cambiata: ricollaudare')
    p.require(p.gh('commits/main')['sha']==os.environ['GITHUB_SHA'],'Main cambiato: ricollaudare')

def proof(run,receipt):
    info=p.gh(f'actions/runs/{run}')
    p.require(info['path']==FLOW and info['head_sha']==os.environ['GITHUB_SHA'] and info['conclusion']=='success'
              and info['run_attempt']==1,'Collaudo non valido sullo stesso commit')
    jobs=p.gh(f'actions/runs/{run}/jobs?per_page=100')['jobs']
    p.require({j['name']:j['conclusion'] for j in jobs}=={'prepare':'success','deploy':'skipped'},'Collaudo deve essere senza deploy')
    download(run,'github-pages',folder/'dry.zip')
    p.require(unpack(folder/'dry.zip')==receipt['after'],'Pacchetto differente dal collaudato')
    download(run,'seo-verification',folder/'proof.zip')
    with zipfile.ZipFile(folder/'proof.zip') as z:
        dry=json.loads(z.read('seo-verification.json'))
    p.require(dry==receipt,'Base o rapporto diverso dal collaudato')

def main(mode):
    folder.mkdir(parents=True,exist_ok=True)
    dry=os.environ.get('DRY_RUN_ID','')
    reportfile=folder/'seo-verification.json'
    if mode=='prepare':
        base=p.latest()
        a=download(base['run'],'github-pages',folder/'base.zip')
        before=unpack(folder/'base.zip',folder/'site')
        p.live(before)
        changes=transform(folder/'site')
        after=inventory(folder/'site')
        modified=sorted(n for n in after if before.get(n)!=after[n])
        p.require(before.keys()==after.keys(),'File aggiunti o rimossi')
        p.require(set(modified)=={'anteprima-sportello/index.html','sitemap.xml'},'Differenze estranee')
        receipt={'base':base,'artifact':a['id'],'digest':a['digest'],'before':before,'after':after,
                 'modified':modified,'sitemap':changes}
        fresh(receipt)
        if dry:
            proof(dry,receipt)
        reportfile.write_text(json.dumps(receipt,sort_keys=True,indent=2))
        print(json.dumps({'base':base,'modified':modified,'unchanged':len(before)-2,'sitemap':changes}))
    elif mode=='recheck':
        p.require(dry.isdecimal(),'Collaudo obbligatorio')
        with zipfile.ZipFile(folder/'report.zip') as z:
            receipt=json.loads(z.read('seo-verification.json'))
        proof(dry,receipt)
        with tarfile.open(folder/'packed/artifact.tar') as tar:
            p.require(p.entries(tar)==receipt['after'],'Artefatto diverso dal collaudato')
        p.live(receipt['before']);fresh(receipt)
    elif mode=='post':
        with zipfile.ZipFile(folder/'report.zip') as z:
            receipt=json.loads(z.read('seo-verification.json'))
        p.live(receipt['after'])
        print('PASS: tutti i file pubblici corrispondono al pacchetto collaudato')
    else:
        raise ValueError(mode)

if __name__=='__main__':
    main(sys.argv[1])

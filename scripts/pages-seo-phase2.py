"""Release the approved SEO differential; never regenerate editorial datasets."""
import importlib.util,json,os,sys,tarfile,zipfile
from pathlib import Path

def load(name,file):
    spec=importlib.util.spec_from_file_location(name,Path(__file__).with_name(file))
    module=importlib.util.module_from_spec(spec);spec.loader.exec_module(module);return module

release=load('seo_release','pages-seo.py')
package=load('seo_package','seo-phase2-package.py')
p=release.p
FLOW='.github/workflows/pages-seo-phase2.yml'
folder=Path(os.environ.get('RUNNER_TEMP','scratch/seo-phase2-release'))

def proof(run,receipt):
    p.require(run.isdecimal(),'ID collaudo non valido')
    info=p.gh('actions/runs/'+run)
    p.require(info['path']==FLOW and info['head_sha']==os.environ['GITHUB_SHA']
              and info['head_branch']=='main' and info['conclusion']=='success'
              and info['run_attempt']==1,'Collaudo non valido sullo stesso commit')
    jobs=p.gh('actions/runs/'+run+'/jobs?per_page=100')['jobs']
    p.require({j['name']:j['conclusion'] for j in jobs}=={'prepare':'success','deploy':'skipped'},'Richiesto collaudo senza deploy')
    release.download(run,'github-pages',folder/'dry.zip')
    p.require(release.unpack(folder/'dry.zip')==receipt['after'],'Pacchetto differente dal collaudato')
    release.download(run,'seo-phase2-verification',folder/'proof.zip')
    with zipfile.ZipFile(folder/'proof.zip') as archive:
        dry=json.loads(archive.read('seo-phase2-verification.json'))
    p.require(dry==receipt,'Base o rapporto diverso dal collaudato')

def main(mode):
    folder.mkdir(parents=True,exist_ok=True)
    dry=os.environ.get('DRY_RUN_ID','')
    if mode=='prepare':
        base=p.latest()
        artifact=release.download(base['run'],'github-pages',folder/'base.zip')
        receipt=package.build(folder/'base.zip',artifact['digest'],folder,True)
        receipt.update(base=base,artifact=artifact['id'],digest=artifact['digest'])
        release.fresh(receipt)
        if dry:proof(dry,receipt)
        (folder/'seo-phase2-verification.json').write_text(json.dumps(receipt,sort_keys=True,indent=2))
    elif mode=='recheck':
        receipt=json.loads((folder/'verification/seo-phase2-verification.json').read_text())
        proof(dry,receipt)
        with tarfile.open(folder/'packed/artifact.tar') as archive:
            p.require(p.entries(archive)==receipt['after'],'Pacchetto Pages diverso dal collaudato')
        p.live(receipt['before']);release.fresh(receipt)
    elif mode=='post':
        receipt=json.loads((folder/'verification/seo-phase2-verification.json').read_text())
        p.live(receipt['after'])
        print('PASS: ogni file pubblico coincide con il pacchetto SEO collaudato')
    else:raise ValueError(mode)

if __name__=='__main__':main(sys.argv[1])

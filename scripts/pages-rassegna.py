"""Preserve the exact latest successful deployment; fail closed on races or drift."""
import concurrent.futures
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import tarfile
import urllib.parse
import urllib.request
import zipfile

def require(ok, message):
    if not ok:
        raise RuntimeError(message)

def sha(data):
    return hashlib.sha256(data).hexdigest()

def gh(endpoint):
    return json.loads(subprocess.check_output(['gh', 'api', 'repos/'+os.environ['GITHUB_REPOSITORY']+'/'+endpoint]))

def published(jobs):
    names={'Run actions/deploy-pages@v4','Pubblica su GitHub Pages','Deploy su GitHub Pages'}
    return any(s.get('name') in names and s.get('conclusion')=='success'
               for job in jobs for s in job.get('steps',[]))

def latest():
    for page in range(1, 11):
        deployments=gh('deployments?environment=github-pages&per_page=100&page='+str(page))
        for d in deployments:
            statuses=gh('deployments/'+str(d['id'])+'/statuses')
            if not statuses:
                continue
            s=statuses[0]
            if s['state']=='success':
                run=re.search(r'/actions/runs/(\d+)/',s.get('log_url','')+'/')
                require(run,'Run del deploy non identificabile')
                # An environment job can succeed without actually deploying Pages.
                jobs=gh('actions/runs/'+run[1]+'/jobs?per_page=100')['jobs']
                if not published(jobs):
                    continue
                return {'deployment':d['id'],'run':int(run[1])}
            require(s['state'] in ('inactive','failure','error') or '/actions/runs/'+os.environ['GITHUB_RUN_ID']+'/' in s.get('log_url',''), 'Altra distribuzione in corso')
        if len(deployments)<100:
            break
    raise RuntimeError('Base pubblica non disponibile')

def fresh(receipt):
    require(latest()==receipt['base'],'Base pubblica cambiata durante la preparazione')

def entries(tar,dest=None):
    result={}
    for e in tar:
        if e.isdir():
            continue
        n=e.name.removeprefix('./')
        require(e.isfile() and n not in result and not Path(n).is_absolute() and '..' not in Path(n).parts,'Percorso artefatto non sicuro')
        b=tar.extractfile(e).read()
        result[n]=sha(b)
        if dest:
            p=dest/n
            p.parent.mkdir(parents=True,exist_ok=True)
            p.write_bytes(b)
    return result

def live(expected):
    def check(n):
        url='https://www.coinsieme.it/'+urllib.parse.quote(n,safe='/')
        request=urllib.request.Request(url,headers={'Accept-Encoding':'identity','Cache-Control':'no-cache'})
        with urllib.request.urlopen(request,timeout=60) as response:
            require(sha(response.read())==expected[n],'Contenuto pubblico differente: '+n)
    with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool:
        list(pool.map(check,expected))

def main(mode,folder):
    receipt_file=folder/'rassegna-base.json'
    diff_file=folder/'rassegna-diff.json'
    if mode=='capture':
        base=latest()
        artifacts=gh('actions/runs/'+str(base['run'])+'/artifacts')['artifacts']
        candidates=[a for a in artifacts if a['name']=='github-pages' and not a['expired']]
        require(len(candidates)==1,'Artefatto pubblico assente o ambiguo: sospendere senza ricostruire a intuito')
        a=candidates[0]
        zip_path=folder/'rassegna-base.zip'
        with zip_path.open('wb') as out:
            subprocess.run(['gh','api','repos/'+os.environ['GITHUB_REPOSITORY']+'/actions/artifacts/'+str(a['id'])+'/zip'],stdout=out,check=True)
        digest='sha256:'+sha(zip_path.read_bytes())
        require(digest==a.get('digest'),'SHA-256 artefatto diverso da GitHub')
        with zipfile.ZipFile(zip_path) as z,z.open('artifact.tar') as f,tarfile.open(fileobj=f,mode='r|*') as tar:
            before=entries(tar,folder/'rassegna-base')
        receipt={'base':base,'artifact':a['id'],'digest':digest,'before':before}
        receipt_file.write_text(json.dumps(receipt))
        fresh(receipt)
        live(before)
    elif mode=='assemble':
        receipt=json.loads(receipt_file.read_text())
        output=folder/'rassegna-isolated'
        subprocess.run(['node','scripts/rassegna-overlay.js',str(folder/'rassegna-base'),'_site',str(output),str(diff_file)],check=True)
        diff=json.loads(diff_file.read_text())
        require(diff['before']==receipt['before'],'Inventario di base alterato')
        # Both directories are within this run's checkout/temp area; no user files.
        Path('_site').rename(folder/'rassegna-generated')
        output.rename(Path('_site'))
        fresh(receipt)
        live(diff['before'])
    elif mode=='recheck':
        receipt=json.loads(receipt_file.read_text())
        diff=json.loads(diff_file.read_text())
        with tarfile.open('_site-packed/artifact.tar') as tar:
            require(entries(tar)==diff['after'],'Pacchetto Pages diverso dal collaudato')
        fresh(receipt)
        live(diff['before'])
    elif mode=='post':
        diff=json.loads(diff_file.read_text())
        live(diff['after'])
    else:
        raise ValueError(mode)

if __name__=='__main__':
    main(sys.argv[1],Path(sys.argv[2]))

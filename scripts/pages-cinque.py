"""Verifica il pacchetto Pages e le due pagine autorizzate."""
import concurrent.futures
import hashlib
import io
import json
import os
from pathlib import Path
import subprocess
import sys
import tarfile
import urllib.parse
import urllib.request
import zipfile

mode, folder = sys.argv[1], Path(sys.argv[2])
manifest = Path('release-elevatori/manifest-after.json')
before = json.loads(manifest.read_bytes())
changes = {
    'index.html': 'da856c48fd724e5193da65249278168b4da04b5deb7a1195c8dc857f66f75283',
    'rassegna.html': 'd6436e5f97fa4b71436e175bbfe61995bf5ab2e7f26c5a9e82f7498bc4475ca6',
}
after = before | changes

def require(test, message):
    if not test:
        raise RuntimeError(message)

def digest(data):
    return hashlib.sha256(data).hexdigest()

def gh(endpoint):
    repo = os.environ['GITHUB_REPOSITORY']
    return json.loads(subprocess.check_output(['gh','api',f'repos/{repo}/{endpoint}']))

def fresh():
    require(gh('commits/main')['sha'] == os.environ['GITHUB_SHA'], 'main cambiato')
    deployments = gh('deployments?environment=github-pages&per_page=3')
    for deployment in deployments:
        status = gh(f"deployments/{deployment['id']}/statuses")[0]
        if deployment['id'] == 8450471739:
            require(status['state']=='success','base non attiva')
            return
        own = '/actions/runs/'+os.environ['GITHUB_RUN_ID']+'/'
        require(own in status.get('log_url','') and status['state'] in ('queued','in_progress','pending'), 'altra distribuzione')
    raise RuntimeError('base Pages non confermata')

def live(expected):
    def one(name):
        url = 'https://www.coinsieme.it/'+urllib.parse.quote(name,safe='/')
        req = urllib.request.Request(url,headers={'Cache-Control':'no-cache','Accept-Encoding':'identity'})
        with urllib.request.urlopen(req,timeout=60) as response:
            data=response.read()
            require(digest(data)==expected[name], 'HTTP differente: '+name)
            if mode=='post' and name in changes:
                rows=json.loads(Path('release-cinque/cinque.json').read_text())
                for i,row in enumerate(rows):
                    require((row['url_fonte'].encode() in data)==(name=='rassegna.html' or i<2),'collocazione errata')
    with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool:
        list(pool.map(one,expected))

def scan_tar(archive, expected, dest=None):
    seen=set()
    for entry in archive:
        if entry.isdir():
            continue
        name=entry.name.removeprefix('./')
        require(entry.isfile() and name in expected and name not in seen and not Path(name).is_absolute() and '..' not in Path(name).parts,'file inatteso')
        data=archive.extractfile(entry).read()
        require(digest(data)==expected[name],'hash errato: '+name)
        if dest:
            target=dest/name
            target.parent.mkdir(parents=True,exist_ok=True)
            target.write_bytes(data)
        seen.add(name)
    require(seen==set(expected),'inventario incompleto')

require(len(before)==839 and len(after)==839 and all(before[k]!=v for k,v in changes.items()),'perimetro')
if mode=='prepare':
    fresh()
    base=folder/'base.zip'
    with base.open('wb') as output:
        subprocess.run(['gh','api','repos/'+os.environ['GITHUB_REPOSITORY']+'/actions/artifacts/16438313207/zip'],stdout=output,check=True)
    overlay=folder/'overlay'
    subprocess.run([sys.executable,'release-cinque/verifica-rassegna.py',str(base),str(manifest),'release-cinque/cinque.json',str(overlay)],check=True)
    with zipfile.ZipFile(base) as z, z.open('artifact.tar') as f, tarfile.open(fileobj=f,mode='r|*') as tar:
        scan_tar(tar,before,folder/'site')
    for name in changes:
        data=(overlay/name).read_bytes()
        require(digest(data)==changes[name],'overlay errato')
        (folder/'site'/name).write_bytes(data)
elif mode=='check':
    site=folder/'site'
    require({p.relative_to(site).as_posix():digest(p.read_bytes()) for p in site.rglob('*') if p.is_file()}==after,'contenuto candidato differente')
    fresh()
    live(before)
    print('839 file: 2 modificati, 837 identici, zero aggiunti o rimossi')
elif mode=='recheck':
    with tarfile.open(folder/'packed/artifact.tar') as tar:
        scan_tar(tar,after)
    live(before)
    fresh()
elif mode=='post':
    live(after)
else:
    raise ValueError(mode)

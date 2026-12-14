"""Isolated 14 December shoulder. Only the packed and verified artifact is deployed."""
import importlib.util
import json
import os
from pathlib import Path
import subprocess
import sys
import tarfile
from datetime import datetime, timezone
from urllib.request import Request, urlopen

spec=importlib.util.spec_from_file_location('pages',Path(__file__).with_name('pages-rassegna.py'))
pages=importlib.util.module_from_spec(spec)
spec.loader.exec_module(pages)
token_api=pages.gh
def read_api(endpoint):
    if endpoint.startswith('deployments'):
        url='https://api.github.com/repos/coinsieme-ets/sito-coinsieme/'+endpoint
        with urlopen(Request(url,headers={'User-Agent':'coinsieme-spalla-release'}),timeout=30) as response:
            return json.load(response)
    return token_api(endpoint)
pages.gh=read_api
check=pages.require
base={'deployment':8509537466,'run':49086584378}
digest='sha256:79dd7963daef0d46270f40b394f94c9a631af731fcbf152f3066c6455a65eb7f'
article='articoli/feste-in-famiglia-che-cosa-ti-farebbe-piacere-quest-anno/index.html'
mode=sys.argv[1]
folder=Path(os.environ['RUNNER_TEMP'])
receipt=folder/'rassegna-base.json'
manifest=folder/'spalla-manifest.json'
def fresh():
    check(read_api('commits/main')['sha']==os.environ['GITHUB_SHA'],'main cambiato')
    check(pages.latest()==base,'deploy effettivo cambiato')
def due():
    check(datetime.now(timezone.utc)>=datetime(2026,12,14,8,tzinfo=timezone.utc),'prima delle 09 Roma')
if mode=='capture':
    fresh()
    pages.main('capture',folder)
    r=json.loads(receipt.read_text())
    check(r['base']==base and r['artifact']==16664931263 and r['digest']==digest,'base inattesa')
elif mode=='check':
    r=json.loads(receipt.read_text())
    site=folder/'rassegna-base'
    before=r['before']
    after={p.relative_to(site).as_posix():pages.sha(p.read_bytes()) for p in site.rglob('*') if p.is_file()}
    check(set(after)-set(before)=={article} and set(before)<=set(after),'inventario inatteso')
    check({p for p in before if before[p]!=after[p]}=={'index.html'},'differenze estranee')
    manifest.write_text(json.dumps(after,sort_keys=True,separators=(',',':')))
    site.rename(folder/'site')
    fresh()
    print('Modificato index.html, aggiunta '+article+', identici '+str(len(before)-1))
    print('Manifest SHA256 '+pages.sha(manifest.read_bytes()))
elif mode=='recheck':
    due()
    r=json.loads(receipt.read_text())
    check(r['base']==base and r['digest']==digest,'ricevuta diversa')
    check(pages.sha(manifest.read_bytes())==os.environ['EXPECTED'],'manifest diverso dal dry run')
    with tarfile.open(folder/'packed/artifact.tar') as tar:
        check(pages.entries(tar)==json.loads(manifest.read_text()),'pacchetto differente')
    pages.live(r['before'])
    fresh()
elif mode=='post':
    pages.live(json.loads(manifest.read_text()))
    print('HTTPS verificato per tutto il pacchetto pubblico')
else:
    raise ValueError(mode)

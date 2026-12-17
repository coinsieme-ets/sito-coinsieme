"""Isolated 17 December shoulder. Only the packed and verified artifact is deployed."""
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
base={'deployment':8624594960,'run':49997261220}
digest='sha256:f4a748be2a3a758bd4163ef88677fe434671b24426bb42978f4fb5188a538c65'
article='articoli/tecnologie-assistive-e-autonomia-domestica/index.html'
import time
from urllib.error import HTTPError
raw_live=pages.live
def verify_site(manifest):
    # Keep the original HTTPS and SHA checks. Limit simultaneous requests
    # and retry only a failed pair instead of re-fetching the entire site.
    names = sorted(manifest)
    pages.require(names, 'Manifest vuoto')
    for start in range(0, len(names), 2):
        pair = {name: manifest[name] for name in names[start:start+2]}
        for attempt in range(4):
            try:
                raw_live(pair)
                break
            except HTTPError as error:
                if error.code != 503 or attempt == 3:
                    raise
                print('HTTP 503, riprovo', error.url.split('?')[0], flush=True)
                time.sleep(5 * (attempt + 1))
    print('HTTPS:', len(names), 'file verificati', flush=True)
pages.live=verify_site
mode=sys.argv[1]
folder=Path(os.environ['RUNNER_TEMP'])
receipt=folder/'rassegna-base.json'
manifest=folder/'spalla-manifest.json'
def fresh():
    check(read_api('commits/main')['sha']==os.environ['GITHUB_SHA'],'main cambiato')
    check(pages.latest()==base,'deploy effettivo cambiato')
def due():
    check(datetime.now(timezone.utc)>=datetime(2026,12,17,8,tzinfo=timezone.utc),'prima delle 09 Roma')
if mode=='capture':
    fresh()
    pages.main('capture',folder)
    r=json.loads(receipt.read_text())
    check(r['base']==base and r['artifact']==17089228437 and r['digest']==digest,'base inattesa')
elif mode=='check':
    r=json.loads(receipt.read_text())
    site=folder/'rassegna-base'
    before=r['before']
    after={p.relative_to(site).as_posix():pages.sha(p.read_bytes()) for p in site.rglob('*') if p.is_file()}
    check(set(after)-set(before)=={article,'assets/editoriale/generated/tecnologie-assistive-e-autonomia-domestica.jpg'} and set(before)<=set(after),'inventario inatteso')
    check({p for p in before if before[p]!=after[p]}=={'index.html','articoli.html'},'differenze estranee')
    check(after['assets/editoriale/generated/tecnologie-assistive-e-autonomia-domestica.jpg']=='25a43f7055fcd93c800f6b954c1adff13730794e6722ae58bdb21e47ad22233d','JPEG diverso')
    manifest.write_text(json.dumps(after,sort_keys=True,separators=(',',':')))
    site.rename(folder/'site')
    fresh()
    print('Modificati index.html e articoli.html, aggiunto '+article+', aggiunta copertina JPEG, identici '+str(len(before)-2))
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
    expected=json.loads(manifest.read_text())
    pages.live(expected)
    for url,name in [('/', 'index.html'),('/articoli.html','articoli.html'),('/'+article.removesuffix('index.html'),article),('/articoli/la-salute-vicino-a-casa-dove-andare-a-roma-est/','articoli/la-salute-vicino-a-casa-dove-andare-a-roma-est/index.html')]:
        with urlopen(Request('https://www.coinsieme.it'+url,headers={'Cache-Control':'no-cache'}),timeout=45) as response:
            check(pages.sha(response.read())==expected[name],'canonico pubblico differente')
    home=pages.read_public(Request('https://www.coinsieme.it/',headers={'Cache-Control':'no-cache'})).decode()
    link='/'+article.removesuffix('index.html')
    check('data-cover="roma-est-comitati-di-quartiere"' in home and 'feste-in-famiglia-che-cosa-ti-farebbe-piacere-quest-anno' in home,'apertura o spalla mancante')
    check(link in home.split('Le riflessioni di COINSIEME</h3>')[1].split('</article>')[0],'prima spalla')
    page=pages.read_public(Request('https://www.coinsieme.it'+link,headers={'Cache-Control':'no-cache'})).decode()
    check('Massimo Lorusso' in page and 'Tecnologie assistive e autonomia domestica' in page and pages.sha(page.encode())==expected[article],'pagina firmata')
    print('HTTPS verificato per tutto il pacchetto pubblico')
else:
    raise ValueError(mode)

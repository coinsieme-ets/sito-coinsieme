"""Pubblicazione isolata della notizia approvata, esclusivamente in Rassegna."""
import base64
import concurrent.futures
import hashlib
import html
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

BASE_SHA='bc6e9ee10a43766016278b9edce1ffc8ebfe32715082894a409e072dd0c67347'
TITLE="Anziani a 65 o a 75 anni? Il Giappone riapre il dibattito"
SUMMARY="In Giappone oltre nove milioni di persone lavorano ancora dopo i 65 anni. Il governo ha avviato un confronto su come definire l’età anziana. Come racconta Francesca Milano su Open, già nel 2017 geriatri e gerontologi giapponesi avevano proposto di spostare la soglia a 75 anni. La proposta non comporta alcun aumento automatico dell’età pensionabile."
SOURCE="https://www.open.online/2026/12/13/giappone-vuole-riscrivere-regole-vecchiaia-ufficialmente-anziani-75-anni/"
PRIMARY='https://www.mhlw.go.jp/stf/newpage_77888.html'
ANCHOR='giappone-eta-anziana'
MARK='<p>Le segnalazioni pubblicate da COINSIEME, con i collegamenti alle fonti.</p>'
CARD=(f'<article class="rassegna-card" id="{ANCHOR}"><p class="meta">Open · Fonte del '
      '<time datetime="2026-12-13">13 dicembre 2026</time> · In Rassegna dal '
      '<time datetime="2026-12-14">14 dicembre 2026</time></p>'
      f'<h2><a href="{SOURCE}">{TITLE}</a></h2><p>{SUMMARY}</p>'
      f'<p><a href="{PRIMARY}">Materiali del Ministero giapponese della salute, del lavoro e del welfare</a></p></article>')
mode,folder=sys.argv[1],Path(sys.argv[2])
site=folder/'site'

def require(ok,msg):
    if not ok:
        raise RuntimeError(msg)
def sha(b):
    return hashlib.sha256(b).hexdigest()
def api(endpoint):
    return ['gh','api','repos/'+os.environ['GITHUB_REPOSITORY']+'/'+endpoint]
def fresh():
    require(json.loads(subprocess.check_output(api('commits/main')))['sha']==os.environ['GITHUB_SHA'],'main cambiato')
    for d in json.loads(subprocess.check_output(api('deployments?environment=github-pages&per_page=3'))):
        st=json.loads(subprocess.check_output(api(f"deployments/{d['id']}/statuses")))[0]
        if d['id']==8529215124:
            require(st['state']=='success' and '/49242464219/job/151492558204' in st['log_url'],'base inattiva')
            return
        require('/actions/runs/'+os.environ['GITHUB_RUN_ID']+'/' in st.get('log_url','') and st['state'] in ('pending','in_progress','queued'),'deploy intervenuto')
    raise RuntimeError('base assente')
def entries(tar,write=False):
    m={}
    for e in tar:
        if e.isdir():continue
        n=e.name.removeprefix('./')
        require(e.isfile() and n not in m and not Path(n).is_absolute() and '..' not in Path(n).parts,'percorso inatteso')
        data=tar.extractfile(e).read()
        m[n]=sha(data)
        if write:
            dest=site/n
            dest.parent.mkdir(parents=True,exist_ok=True)
            dest.write_bytes(data)
    return m
def verify(page):
    require(page.count(CARD)==1 and all(page.count(x)==1 for x in (TITLE,SOURCE,PRIMARY,'id="legge-104-documenti"','id="cucinare-a-casa-e-demenza"','id="'+ANCHOR+'"')), 'notizia duplicata o incompleta')
def live(m):
    def check(n):
        req=urllib.request.Request('https://www.coinsieme.it/'+urllib.parse.quote(n,safe='/'),headers={'Cache-Control':'no-cache','Accept-Encoding':'identity'})
        with urllib.request.urlopen(req,timeout=60) as response:data=response.read()
        require(sha(data)==m[n],'HTTP diverso: '+n)
        if mode=='post' and n=='rassegna.html':verify(data.decode())
    with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool:list(pool.map(check,m))
if mode in ('prepare','recheck','post'):
    zipfile_path=folder/'current.zip'
    with zipfile_path.open('wb') as f:subprocess.run(api('actions/artifacts/16729672953/zip'),stdout=f,check=True)
    require(sha(zipfile_path.read_bytes())==BASE_SHA,'artefatto differente')
    with zipfile.ZipFile(zipfile_path) as z,z.open('artifact.tar') as f,tarfile.open(fileobj=f,mode='r|*') as tar:base=entries(tar,True)
    p=site/'rassegna.html'
    original=p.read_bytes()
    require(original.count(MARK.encode())==1,'punto di inserimento ambiguo')
    page=original.decode()
    home=(site/'index.html').read_text()
    require(all(x not in doc for x in (TITLE,SOURCE,ANCHOR,'recU2rWQrQt0kyN71') for doc in (page,home)), 'possibile duplicato')
    require('data-cover="feste-in-famiglia-che-cosa-ti-farebbe-piacere-quest-anno"' in home and 'la-salute-vicino-a-casa-dove-andare-a-roma-est' in home,'apertura inattesa')
    candidate=original.replace(MARK.encode(),(MARK+CARD).encode())
    verify(candidate.decode())
    after=base|{'rassegna.html':sha(candidate)}
    require(candidate.replace(CARD.encode(),b'')==original and after.keys()==base.keys() and {n for n in after if base[n]!=after[n]}=={'rassegna.html'},'perimetro inatteso')
    if mode=='prepare':
        fresh()
        live(base)
        p.write_bytes(candidate)

        (folder/'manifest.json').write_text(json.dumps(after))
    elif mode=='recheck':
        with tarfile.open(folder/'packed/artifact.tar') as tar: require(entries(tar)==after,'pacchetto non identico')
        live(base)
        fresh()
    else:live(after)
elif mode=='check':
    expected=json.loads((folder/'manifest.json').read_text())
    require({p.relative_to(site).as_posix():sha(p.read_bytes()) for p in site.rglob('*') if p.is_file()}==expected,'diff inatteso')
    verify((site/'rassegna.html').read_text())
    print('Modificato solo rassegna.html;',len(expected)-1,'file identici')

else:raise ValueError(mode)

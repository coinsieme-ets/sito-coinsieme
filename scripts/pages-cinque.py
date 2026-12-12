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

BASE_SHA='fd29216b7cdf12b7f47b391432a538af5dbe6dca2a1b043f6ece3460ae760cd6'
TITLE="Permessi, congedo, auto e contrassegno: quali documenti servono?"
SUMMARY="Non c’è un solo verbale che basti per tutte le richieste. Per i permessi di lavoro e il congedo straordinario si consultano due procedure INPS distinte. Per le agevolazioni fiscali sull’auto, verifica con l’Agenzia delle Entrate quale requisito deve risultare dalla certificazione prima dell’acquisto. Per il contrassegno a Roma serve la certificazione pertinente: chi non usa SPID o CIE può chiamare il 06 57003 per fissare un appuntamento allo sportello di Roma Mobilità, in via Silvio D’Amico 38."
SOURCE="https://www.pmi.it/economia/lavoro/445134/documenti-legge-104.html"
REFERENCES=[["INPS · Permessi di lavoro","https://www.inps.it/it/it/dettaglio-scheda.it.schede-servizio-strumento.schede-servizi.50098.indennit-per-permessi-fruiti-dai-lavoratori-per-assistere-familiari-disabili-in-situazione-di-gravit-o-fruiti-dai-lavoratori-disabili.html"],["INPS · Congedo straordinario","https://www.inps.it/it/it/dettaglio-scheda.it.schede-servizio-strumento.schede-servizi.50097.indennit-per-congedi-straordinari-assistenza-familiari-disabili-.html"],["Agenzia delle Entrate · Agevolazioni fiscali","https://www1.agenziaentrate.gov.it/web_app_entrate/agevolazioni_disabilita.html"],["Roma Mobilità · Contrassegno","https://romamobilita.it/servizi-al-pubblico/contrassegno-persone-con-disabilita/"]]
ANCHOR='legge-104-documenti'
MARK='<p>Le segnalazioni pubblicate da COINSIEME, con i collegamenti alle fonti.</p>'
official_links = ''.join(f'<li><a href="{url}">{label}</a></li>' for label,url in REFERENCES)
CARD=(f'<article class="rassegna-card" id="{ANCHOR}"><p class="meta">PMI.it · Anna Fabi</p>'
      f'<h2><a href="{SOURCE}">{TITLE}</a></h2><p>{SUMMARY}</p><ul>{official_links}</ul></article>')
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
        if d['id']==8498666294:
            require(st['state']=='success' and '/48999938056/job/150714340170' in st['log_url'],'base inattiva')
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
    require(page.count(CARD)==1 and all(page.count(x)==1 for x in (TITLE,SOURCE,'id="cucinare-a-casa-e-demenza"','id="'+ANCHOR+'"')), 'notizia duplicata o incompleta')
def live(m):
    def check(n):
        req=urllib.request.Request('https://www.coinsieme.it/'+urllib.parse.quote(n,safe='/'),headers={'Cache-Control':'no-cache','Accept-Encoding':'identity'})
        with urllib.request.urlopen(req,timeout=60) as response:data=response.read()
        require(sha(data)==m[n],'HTTP diverso: '+n)
        if mode=='post' and n=='rassegna.html':verify(data.decode())
    with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool:list(pool.map(check,m))
if mode in ('prepare','recheck','post'):
    zipfile_path=folder/'current.zip'
    with zipfile_path.open('wb') as f:subprocess.run(api('actions/artifacts/16627691439/zip'),stdout=f,check=True)
    require(sha(zipfile_path.read_bytes())==BASE_SHA,'artefatto differente')
    with zipfile.ZipFile(zipfile_path) as z,z.open('artifact.tar') as f,tarfile.open(fileobj=f,mode='r|*') as tar:base=entries(tar,True)
    p=site/'rassegna.html'
    original=p.read_bytes()
    require(original.count(MARK.encode())==1,'punto di inserimento ambiguo')
    for page in (original,(site/'index.html').read_bytes()):
        require(not any(x.encode() in page for x in (TITLE,SOURCE,ANCHOR)), 'possibile duplicato')
    candidate=original.replace(MARK.encode(),(MARK+CARD).encode())
    verify(candidate.decode())
    after=base|{'rassegna.html':sha(candidate)}
    require({n for n in after if base[n]!=after[n]}=={'rassegna.html'},'perimetro inatteso')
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
    print('Modificato solo rassegna.html;',len(expected)-1,'identici')

else:raise ValueError(mode)

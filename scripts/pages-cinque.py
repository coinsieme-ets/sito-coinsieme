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

BASE_SHA='2655636411a8484759f38dbfa8036f5dabe291b23552fbae0d51c85e9de7dd30'
TITLE='Cucinare a casa e demenza: cosa dice uno studio giapponese'
SUMMARY='Uno studio osservazionale ha seguito per sei anni quasi 11.000 persone dai 65 anni in su in Giappone. Chi cucinava a casa almeno una volta a settimana aveva meno spesso una diagnosi di demenza tale da richiedere assistenza. Il 67% citato nel titolo della fonte è una stima relativa a un sottogruppo con poca esperienza in cucina: non vale per tutti e non dimostra che cucinare prevenga la demenza.'
SOURCE='https://www.sanitainformazione.it/cucinare-una-volta-a-settimana-puo-ridurre-il-rischio-di-demenza-fino-al-67/'
STUDY='https://jech.bmj.com/content/80/7/512'
ANCHOR='cucinare-a-casa-e-demenza'
MARK='<p>Le segnalazioni pubblicate da COINSIEME, con i collegamenti alle fonti.</p>'
CARD=(f'<article class="rassegna-card" id="{ANCHOR}"><p class="meta">Sanità Informazione · '
      f'<time datetime="2026-12-11">11 dicembre 2026</time></p><h2><a href="{SOURCE}">{TITLE}</a></h2>'
      f'<p>{SUMMARY}</p><p><a href="{STUDY}">Leggi lo studio originale</a></p></article>')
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
        if d['id']==8493394924:
            job=json.loads(subprocess.check_output(api('actions/jobs/150587129222')))
            steps={s['number']:s['conclusion'] for s in job['steps']}
            require(job['run_id']==48960117896 and all(steps[i]=='skipped' for i in (16,17,18,20)), 'distribuzione interposta ambigua')
            continue
        if d['id']==8478621202:
            require(st['state']=='success' and '/48839364870/job/150174805514' in st['log_url'],'base inattiva')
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
    require(page.count(CARD)==1 and all(page.count(x)==1 for x in (TITLE,SOURCE,STUDY,'id="'+ANCHOR+'"')), 'notizia duplicata o incompleta')
def live(m):
    def check(n):
        req=urllib.request.Request('https://www.coinsieme.it/'+urllib.parse.quote(n,safe='/'),headers={'Cache-Control':'no-cache','Accept-Encoding':'identity'})
        with urllib.request.urlopen(req,timeout=60) as response:data=response.read()
        require(sha(data)==m[n],'HTTP diverso: '+n)
        if mode=='post' and n=='rassegna.html':verify(data.decode())
    with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool:list(pool.map(check,m))
if mode in ('prepare','recheck','post'):
    zipfile_path=folder/'current.zip'
    with zipfile_path.open('wb') as f:subprocess.run(api('actions/artifacts/16553491925/zip'),stdout=f,check=True)
    require(sha(zipfile_path.read_bytes())==BASE_SHA,'artefatto differente')
    with zipfile.ZipFile(zipfile_path) as z,z.open('artifact.tar') as f,tarfile.open(fileobj=f,mode='r|*') as tar:base=entries(tar,True)
    p=site/'rassegna.html'
    original=p.read_bytes()
    require(original.count(MARK.encode())==1,'punto di inserimento ambiguo')
    for page in (original,(site/'index.html').read_bytes()):
        require(not any(x.encode() in page for x in (TITLE,SOURCE,STUDY,ANCHOR)), 'possibile duplicato')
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

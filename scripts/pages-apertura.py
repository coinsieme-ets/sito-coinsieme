"""Ripristina solo la selezione della homepage sul pacchetto ordinario verificato."""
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

BASE_SHA='f5fef0401e5acb1d1dd1e5ef42bf8c93981d9879e18b06a90dfb43a8094ba5ff'
V='la-salute-vicino-a-casa-dove-andare-a-roma-est'
C='roma-est-dove-ci-si-incontra'
mode,folder=sys.argv[1],Path(sys.argv[2])
site=folder/'site'
rows=json.loads(Path('release-cinque/cinque.json').read_text())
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
        if d['id']==8465668903:
            require(st['state']=='success','base inattiva')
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
def one(pattern,s):
    matches=re.findall(pattern,s,re.S)
    require(len(matches)==1,'attesa una corrispondenza: '+pattern[:70])
    return matches[0]
def verify(s):
    cover=one(r'<article class="cover[^"]*" data-cover="'+V+r'">.*?</article>',s)
    require('/articoli/'+V+'/' in one(r'<h2>(.*?)</h2>',cover),'apertura errata')
    news=one(r'<ul class="news-list">.*?</ul>',s)
    require(news.count('<li>')==2 and all(r['url_fonte'] in news for r in rows[:2]),'notizie errate')
def live(m):
    def check(n):
        req=urllib.request.Request('https://www.coinsieme.it/'+urllib.parse.quote(n,safe='/'),headers={'Cache-Control':'no-cache','Accept-Encoding':'identity'})
        with urllib.request.urlopen(req,timeout=60) as response:data=response.read()
        require(sha(data)==m[n],'HTTP diverso: '+n)
        if mode=='post' and n=='index.html':verify(data.decode())
    with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool:list(pool.map(check,m))
def layout_test():
    from functools import partial
    from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
    import shutil
    import threading
    # Serve the complete package locally. Only the diagnostic response contains the probe.
    probe = """<script>window.addEventListener('load',()=>{
      const card=document.querySelector('article.cover'), img=card.querySelector('img');
      const box=img.getBoundingClientRect(), copy=card.querySelector('.cover-copy').getBoundingClientRect();
      const stacked=matchMedia('(max-width:48rem)').matches;
      const needs=document.querySelector('#coinsieme-benvenuto .needs');
      const tools=document.querySelector('.community-tools').getBoundingClientRect();
      const bounds=needs.getBoundingClientRect();
      const transcript=document.querySelector('.transcript');
      transcript.querySelector('summary').click();
      const welcomeOk=transcript.open && transcript.textContent.includes('Leggi la trascrizione')
        && needs.querySelectorAll('a[href]').length===4 && !document.querySelector('#coinsieme-benvenuto .primary')
        && document.querySelector('#top-news-live-date').textContent.trim()
        && document.querySelector('#top-news-live-clock').textContent.includes(':')
        && Math.abs(bounds.left-tools.left)<1 && Math.abs(bounds.right-tools.right)<1;
      if(welcomeOk && img.naturalWidth && box.width>0 && box.height>0 &&
         Math.abs(box.width/box.height-img.naturalWidth/img.naturalHeight)<0.02 &&
         (stacked ? box.bottom<=copy.top+1 : box.right<=copy.left+1) &&
         card.querySelector('.cover-link').href===card.querySelector('h2 a').href)
        document.documentElement.dataset.layoutCheck='passed';
    })</script>"""
    class Handler(SimpleHTTPRequestHandler):
        def do_GET(self):
            if self.path!='/check':
                return super().do_GET()
            self.send_response(200)
            self.send_header('Content-Type','text/html; charset=utf-8')
            self.end_headers()
            self.wfile.write((site/'index.html').read_bytes().replace(b'</body>',probe.encode()+b'</body>'))
    chrome=shutil.which('google-chrome') or shutil.which('chromium')
    require(chrome,'Chromium assente')
    with ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=str(site))) as server:
        threading.Thread(target=server.serve_forever,daemon=True).start()
        for width in (320,390,1280):
            output=subprocess.check_output([chrome,'--headless','--no-sandbox','--disable-gpu',
                '--blink-settings=minimumFontSize=0','--window-size='+str(width)+',900',
                '--virtual-time-budget=10000','--dump-dom','http://127.0.0.1:'+str(server.server_port)+'/check'],timeout=90)
            require(b'data-layout-check="passed"' in output,'layout non verificato '+str(width))
        server.shutdown()
if mode in ('prepare','recheck','post'):
    zipfile_path=folder/'current.zip'
    with zipfile_path.open('wb') as f:subprocess.run(api('actions/artifacts/16499575580/zip'),stdout=f,check=True)
    require(sha(zipfile_path.read_bytes())==BASE_SHA,'artefatto differente')
    with zipfile.ZipFile(zipfile_path) as z,z.open('artifact.tar') as f,tarfile.open(fileobj=f,mode='r|*') as tar:base=entries(tar,True)
    p=site/'index.html'
    original=p.read_bytes().decode()
    verify(original)
    old=one(r'<section id="coinsieme-benvenuto".*?</script>',original)
    require(sha(old.encode())=='23680f63beff00948d13c8a0607f1eedbd31b199b91098bd5eb147b513aa88c4','benvenuto di base inatteso')
    welcome=Path('preview/home-dinamica/benvenuto.html').read_text().strip()
    require(base.get('assets/home-dinamica/clock.js')==sha(Path('preview/home-dinamica/clock.js').read_bytes()),'orologio diverso')
    old_link='href="/anteprima-sportello/#esplora-servizi">Cerca un servizio'
    require(original.count(old_link)==1,'ingresso Sportello inatteso')
    candidate=original.replace(old,welcome).replace(old_link,'href="/anteprima-sportello/">Apri lo Sportello').encode()
    after=base|{'index.html':sha(candidate)}
    require(after!=base,'nessuna modifica')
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
    verify((site/'index.html').read_text())
    print('Modificato solo index.html;',len(expected)-1,'identici')
    layout_test()
else:raise ValueError(mode)

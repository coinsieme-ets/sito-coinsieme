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

BASE_SHA='4efc43c2c00286ffa37b8311a80cf8348f0647baf7dcb0de2c60852d88a82c74'
ASSET='assets/copertina-case-comunita-roma-est.jpg'
VAL='articoli/la-salute-vicino-a-casa-dove-andare-a-roma-est/index.html'
OLD=b'https://wa.me/393756855171'
NEW=b'https://wa.me/393757869684'
FOOT=b'<li><a href="'+OLD+b'" target="_blank" rel="noopener noreferrer">WhatsApp</a></li>'
mode,folder=sys.argv[1],Path(sys.argv[2])
if mode not in ('prepare','check'): raise RuntimeError('Solo verifica HTTPS')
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
        if d['id']==8535697928:
            require(st['state']=='success' and '/49291481400/job/151660186352' in st['log_url'],'base inattiva')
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
def one(data, old, new):
    require(data.count(old)==1,'marcatore ambiguo: '+repr(old[:80]))
    return data.replace(old,new)
def home(original):
    config=json.loads(subprocess.check_output(['node','-p','JSON.stringify(require("./preview/home-dinamica/richiami"))']))
    thumb=config['thumbnail'].encode()
    notice=config['reminder'].encode()
    rows=re.findall(rb'<article class="editorial-row">.*?</article>',original,re.S)
    row,=[r for r in rows if ('/articoli/'+config['valenti']+'/').encode() in r]
    require(b'<img' not in row and notice not in original,'modifica precedente')
    require(b'data-cover="feste-in-famiglia-che-cosa-ti-farebbe-piacere-quest-anno"' in original,'principale inatteso')
    heading=b'<h3>Notizie e informazioni utili</h3>'
    start=original.index(heading)
    at=original.index(b'<ul class="news-list">',start)+len(b'<ul class="news-list">')
    result=one(original[:at]+notice+original[at:],row,row.replace(b'<article class="editorial-row">',b'<article class="editorial-row">'+thumb,1))
    require(result.replace(thumb,b'',1).replace(notice,b'',1)==original,'modifica estranea')
    return result
def live(m):
    def check(n):
        req=urllib.request.Request('https://www.coinsieme.it/'+urllib.parse.quote(n,safe='/'),headers={'Cache-Control':'no-cache','Accept-Encoding':'identity'})
        with urllib.request.urlopen(req,timeout=60) as response:data=response.read()
        require(sha(data)==m[n],'HTTP diverso: '+n)

    with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool:list(pool.map(check,m))
def layout():
    from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
    from functools import partial
    import threading,shutil
    probe='''<script>addEventListener("load",()=>{
      const grid=document.querySelector(".community-editorial .updates-grid");
      const [a,b]=[grid.querySelector(".articles-column"),grid.querySelector(".news-column")].map(x=>x.getBoundingClientRect());
      const img=grid.querySelector('img[src="/assets/copertina-case-comunita-roma-est.jpg"]');
      const box=img.getBoundingClientRect(),link=grid.querySelector(".news-list li:first-child a");
      const aligned=innerWidth<=760 ? (b.top>=a.bottom-1 || a.top>=b.bottom-1) : b.left>=a.right-1 && Math.abs(a.top-b.top)<2;
      if(aligned && img.naturalWidth===1600 && img.naturalHeight===1000 && box.width>0 && box.width<=161 && Math.abs(box.width/box.height-1.6)<.02 && link.hash==="#vi-buoni-lazio-2027" && document.documentElement.scrollWidth<=innerWidth+1)document.documentElement.dataset.layoutCheck="passed";
    })</script>'''
    class Handler(SimpleHTTPRequestHandler):
        def do_GET(self):
            if self.path.startswith('/frame/'):
                width=int(self.path.split('/')[-1])
                self.send_response(200)
                self.send_header('Content-Type','text/html')
                self.end_headers()
                self.wfile.write(f'<iframe style="width:{width}px;height:900px;border:0" src="/check" onload="document.body.dataset.layoutCheck=this.contentDocument.documentElement.dataset.layoutCheck"></iframe>'.encode())
                return
            if self.path!='/check':
                return super().do_GET()
            self.send_response(200)
            self.send_header('Content-Type','text/html; charset=utf-8')
            self.send_header('Content-Security-Policy', "default-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'")
            self.end_headers()
            self.wfile.write((site/'index.html').read_bytes().replace(b'</body>',probe.encode()+b'</body>'))
    chrome=shutil.which('google-chrome') or shutil.which('chromium')
    require(chrome,'Chromium assente')
    with ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=str(site))) as server:
        threading.Thread(target=server.serve_forever,daemon=True).start()
        for width in (320,390,430,1280,1440):
            output=subprocess.check_output([chrome,'--user-data-dir='+str(folder/'browser-profile'),'--headless','--hide-scrollbars','--no-sandbox','--disable-gpu',
                '--blink-settings=minimumFontSize=0','--window-size='+str(width)+',900',
                '--dump-dom','http://127.0.0.1:'+str(server.server_port)+'/frame/'+str(width)],timeout=90)
            require(b'data-layout-check="passed"' in output,'layout non verificato '+str(width))
        server.shutdown()
if mode in ('prepare','recheck','post'):
    zipfile_path=folder/'current.zip'
    with zipfile_path.open('wb') as f:subprocess.run(api('actions/artifacts/16753846091/zip'),stdout=f,check=True)
    require(sha(zipfile_path.read_bytes())==BASE_SHA,'artefatto differente')
    with zipfile.ZipFile(zipfile_path) as z,z.open('artifact.tar') as f,tarfile.open(fileobj=f,mode='r|*') as tar:base=entries(tar,True)
    require(base.get(ASSET)=='03b94fd2a199b7996d139d845b4438967601be07bc7c49141ddb24e9219dac62','copertina inattesa')
    require(b'id="vi-buoni-lazio-2027"' in (site/'anteprima-sportello/index.html').read_bytes(),'ancora assente')
    p=site/'index.html'
    result=home(p.read_bytes())
    p.write_bytes(result)
    after=base|{'index.html':sha(result)}
    require({n for n in base if after[n]!=base[n]}=={'index.html'},'perimetro inatteso')
    if mode=='prepare':
        import time
        for attempt in range(3):
            try:
                live(after)
                break
            except urllib.error.HTTPError as exc:
                if exc.code not in (502,503,504) or attempt==2:raise
                time.sleep(5*(attempt+1))
        with urllib.request.urlopen(urllib.request.Request('https://www.coinsieme.it/',headers={'Cache-Control':'no-cache'}),timeout=60) as response:
            require(sha(response.read())==after['index.html'],'home pubblica diversa')
        print('Verificati home canonica e tutti i file HTTPS dopo il deploy')
        (folder/'manifest.json').write_text(json.dumps(after))
    elif mode=='recheck':
        with tarfile.open(folder/'packed/artifact.tar') as tar: require(entries(tar)==after,'pacchetto non identico')
        live(base)
        fresh()
    else:
        live(after)
        with urllib.request.urlopen(urllib.request.Request('https://www.coinsieme.it/',headers={'Cache-Control':'no-cache'}),timeout=60) as response:
            require(sha(response.read())==after['index.html'],'home pubblica diversa')
elif mode=='check':
    expected=json.loads((folder/'manifest.json').read_text())
    require({p.relative_to(site).as_posix():sha(p.read_bytes()) for p in site.rglob('*') if p.is_file()}==expected,'diff inatteso')
    layout()
    print('Solo index.html modificato;',len(expected)-1,'file identici; layout verificato 320/390/430/1280/1440')
else:raise ValueError(mode)

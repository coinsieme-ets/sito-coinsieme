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

BASE_SHA='f25c9a304b0df6adc33ec63c2364d2eae49885cc16fa6f50eba12b1c7826fb30'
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
        if d['id']==8462396787:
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
def correct(s):
    old=one(r'<article class="cover[^"]*" data-cover="'+C+r'">.*?</article>',s)
    secondary=one(r'<article class="editorial-row">(?:(?!</article>).)*?/articoli/'+V+r'/(?:(?!</article>).)*?</article>',s)
    approved=Path('release-salute/overlay/index.html').read_text()
    cover=one(r'<article class="cover" data-cover="'+V+r'">.*?</article>',approved)
    image=one(r'<img\b[^>]+>',cover)
    if not (site/'assets/uploads/salute-roma-est.jpg').is_file():
        # The ordinary package may omit the historical cover path. Keep the
        # exact approved JPEG in the homepage without adding any public file.
        original=Path('release-salute/overlay/assets/uploads/salute-roma-est.jpg').read_bytes()
        manifest=json.loads(Path('release-salute/manifest-after.json').read_text())
        require(sha(original)==manifest['assets/uploads/salute-roma-est.jpg'],'copertina non attestata')
        candidates=sorted((site/'assets').rglob('*.jpg'))
        same=next((x for x in candidates if x.stat().st_size==len(original) and sha(x.read_bytes())==sha(original)),None)
        src='/'+same.relative_to(site).as_posix() if same else 'data:image/jpeg;base64,'+base64.b64encode(original).decode()
        cover=cover.replace(image,re.sub(r'src="[^"]+"','src="'+src+'"',image))
    title=one(r'<h2>(<a .*?</a>)</h2>',old)
    photo=re.search(r'<img\b[^>]+>',old)
    meta=one(r'<div class="cover-copy">(<p class="meta">.*?</p>)',old)
    summary=one(r'</h2>(<p>.*?</p>)',old)
    card='<article class="editorial-row">'+(photo[0] if photo else '')+'<div>'+meta+'<h3>'+title+'</h3>'+summary+'</div></article>'
    news='<ul class="news-list">'+''.join('<li><p class="meta">'+html.escape(r['fonte'])+'</p><h4><a href="'+html.escape(r['url_fonte'],quote=True)+'">'+html.escape(r['titolo_editoriale'])+'</a></h4><p>'+html.escape(r['sintesi_editoriale'])+'</p></li>' for r in rows[:2])+'</ul>'
    prev=one(r'<ul class="news-list">.*?</ul>',s)
    result=s.replace(old,cover).replace(secondary,card).replace(prev,news)
    verify(result)
    return result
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
if mode in ('prepare','recheck','post'):
    zipfile_path=folder/'current.zip'
    with zipfile_path.open('wb') as f:subprocess.run(api('actions/artifacts/16488340050/zip'),stdout=f,check=True)
    require(sha(zipfile_path.read_bytes())==BASE_SHA,'artefatto differente')
    with zipfile.ZipFile(zipfile_path) as z,z.open('artifact.tar') as f,tarfile.open(fileobj=f,mode='r|*') as tar:base=entries(tar,True)
    p=site/'index.html'
    candidate=correct(p.read_bytes().decode()).encode()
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
    print('Un solo file modificato: index.html;',len(expected)-1,'identici;',expected['index.html'])
else:raise ValueError(mode)

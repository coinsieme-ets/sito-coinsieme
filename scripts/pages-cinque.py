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

BASE_SHA='5f246cbe851edbfd78cfc69aff054f43a7ce1c5ad700c6af5a8b8a6dfa86afb0'
ASSET='assets/copertina-case-comunita-roma-est.jpg'
VAL='articoli/la-salute-vicino-a-casa-dove-andare-a-roma-est/index.html'
OLD=b'https://wa.me/393756855171'
NEW=b'https://wa.me/393757869684'
FOOT=b'<li><a href="'+OLD+b'" target="_blank" rel="noopener noreferrer">WhatsApp</a></li>'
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
        if d['id']==8531500634:
            require(st['state']=='success' and '/49260368695/job/151552534632' in st['log_url'],'base inattiva')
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
def candidate(n,data):
    if re.fullmatch(r'articoli/[^/]+/index\.html',n):
        if FOOT in data:
            require(data.index(FOOT)>data.index(b'<footer'), 'link fuori footer')
            data=one(data,FOOT,FOOT.replace(OLD,NEW))
        if n==VAL:
            archive=Path('release-salute/overlay',VAL).read_bytes()
            fig=re.search(rb'<figure[^>]*><img[^>]+salute-roma-est.jpg.*?</figure>',archive,re.S)[0]
            fig=fig.replace(b'../../assets/uploads/salute-roma-est.jpg',('/'+ASSET).encode())
            body=b'<div class="article-body">'
            if b'<figure' not in data:
                data=one(data,body,body+b'\n'+fig)
            else:
                existing=re.search(rb'<figure[^>]*>.*?</figure>',data,re.S)[0]
                require(b'salute-roma-est.jpg' in existing,'copertina inattesa')
                data=one(data,existing,fig)
            for field in (b'property="og:image"',b'name="twitter:image"'):
                pattern=b'(<meta '+field+b' content=")[^"]+(")'
                data,count=re.subn(pattern,lambda m:m[1]+('https://www.coinsieme.it/'+ASSET).encode()+m[2],data)
                require(count==1,'anteprima Valenti ambigua')
        return data
    if n in ('index.html','contribuisci.html','anteprima-sportello/index.html'):
        src=Path('preview/home-dinamica/build.js' if n=='index.html' else n).read_bytes()
        tags=re.findall(rb'<meta property="og:(?:title|description|type|url|image)" content="[^"]+">',src)
        require(len(tags)==5,'metadati sorgente ambigui')
        for tag in tags:
            key=tag.split(b' content=')[0]
            existing=re.findall(re.escape(key)+rb' content="[^"]*">',data)
            require(len(existing)<=1,'metadati duplicati')
            data=one(data,existing[0],tag) if existing else one(data,b'</head>',tag+b'</head>')
        if n=='index.html':
            require(b'data-cover="feste-in-famiglia-che-cosa-ti-farebbe-piacere-quest-anno"' in data and VAL.split('/')[1].encode() in data,'ordine editoriale inatteso')
            mail=b'<a href="mailto:segreteria@coinsieme.it">Scrivi alla segreteria</a>'
            data=one(data,mail,mail+b'<a href="'+NEW+b'">WhatsApp della segreteria</a>')
        if n.startswith('anteprima-sportello/'):
            pattern=rb'<p class="sp-preview-notice">[^<]+</p>'
            old=re.findall(pattern,data)
            require(len(old)==1 and b'Versione di collaudo' in old[0],'avviso inatteso')
            data=one(data,old[0],re.search(rb'<p class="sp-preview-notice">.*?</p>',src)[0])
    return data
def live(m):
    def check(n):
        req=urllib.request.Request('https://www.coinsieme.it/'+urllib.parse.quote(n,safe='/'),headers={'Cache-Control':'no-cache','Accept-Encoding':'identity'})
        with urllib.request.urlopen(req,timeout=60) as response:data=response.read()
        require(sha(data)==m[n],'HTTP diverso: '+n)

    with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool:list(pool.map(check,m))
if mode in ('prepare','recheck','post'):
    zipfile_path=folder/'current.zip'
    with zipfile_path.open('wb') as f:subprocess.run(api('actions/artifacts/16736628795/zip'),stdout=f,check=True)
    require(sha(zipfile_path.read_bytes())==BASE_SHA,'artefatto differente')
    with zipfile.ZipFile(zipfile_path) as z,z.open('artifact.tar') as f,tarfile.open(fileobj=f,mode='r|*') as tar:base=entries(tar,True)
    after=base.copy()
    image=Path(ASSET).read_bytes()
    require(ASSET not in base and len(image)==307067 and sha(image)=='03b94fd2a199b7996d139d845b4438967601be07bc7c49141ddb24e9219dac62','JPEG inatteso')
    for n in base:
        if not n.endswith('.html'):continue
        p=site/n
        original=p.read_bytes()
        changed=candidate(n,original)
        if changed!=original:
            after[n]=sha(changed)
            p.write_bytes(changed)
            print('Modificato',n)
    require(all(after[n]!=base[n] for n in (VAL,'index.html','contribuisci.html','anteprima-sportello/index.html')),'pagina obbligatoria invariata')
    (site/ASSET).write_bytes(image)
    after[ASSET]=sha(image)
    if mode=='prepare':
        fresh()
        live(base)
        (folder/'manifest.json').write_text(json.dumps(after))
    elif mode=='recheck':
        with tarfile.open(folder/'packed/artifact.tar') as tar: require(entries(tar)==after,'pacchetto non identico')
        live(base)
        fresh()
    else:live(after)
elif mode=='check':
    expected=json.loads((folder/'manifest.json').read_text())
    require({p.relative_to(site).as_posix():sha(p.read_bytes()) for p in site.rglob('*') if p.is_file()}==expected,'diff inatteso')
    print('Inventario verificato:',len(expected))
else:raise ValueError(mode)

import hashlib,json,os,shutil,subprocess,sys,runpy,urllib.robotparser,urllib.request,xml.etree.ElementTree as ET
from pathlib import Path
folder=Path(sys.argv[1])
site=Path('_site')
guard=runpy.run_path('scripts/sitemap-public.py')
sha=lambda b:hashlib.sha256(b).hexdigest()
origin='https://www.coinsieme.it/'
def validate(live):
 def get(name):
  data=(site/name).read_bytes()
  if live:
   url=origin+name.removesuffix('index.html')
   with urllib.request.urlopen(urllib.request.Request(url,headers={'Cache-Control':'no-cache'}),timeout=30) as r:
    assert r.status==200 and r.url==url and r.read()==data,url
    assert not r.headers.get_all('X-Robots-Tag'),url
  return data.decode()
 robots=urllib.robotparser.RobotFileParser()
 robots.parse(get('robots.txt').splitlines())
 assert origin+'sitemap-sportello.xml' in robots.site_maps()
 urls=[e.text for e in ET.fromstring(get('sitemap-sportello.xml')).iterfind('.//{*}loc')]
 assert len(urls)==len(set(urls))==28
 assert urls[0]==origin+'sportello/schede/' and urls[0] in get('sportello/index.html')
 paths=set()
 for url in urls:
  assert url.startswith(urls[0]) and guard['safe'](url) and robots.can_fetch('Googlebot',url)
  name=url[len(origin):]+'index.html'
  paths.add(name)
  html=get(name)
  page=guard['Page'](html)
  assert not page.blocked and page.canonicals==[url] and html.count('<h1>')==1
  if url==urls[0]: assert {origin+'sportello/schede/'+a for a in page.links if not a.startswith('/')}==set(urls[1:])
 print('Verifica 28 URL, robots, canonical e sitemap OK, HTTPS:',live)
 return paths
if len(sys.argv)>2:
 validate(True)
 sys.exit()
receipt=json.loads((folder/'rassegna-base.json').read_text())
assert receipt['artifact']==18073813613 and receipt['digest']=='sha256:330d476f78d830b1d9b8425cb77099359336d37b77fb27d220a324cbd2b18177'
before=receipt['before']
base=folder/'rassegna-base'
shutil.copytree(base,site)
assert len(before)==929 and receipt['base']['run']==52354590207
wanted={'articoli/assistenza-domiciliare-a-chi-rivolgersi-servizi-costi/index.html': 'd9f55fcaf4b38589d38f7231accc5102b6328f920f893d66804b1763b2cc830c', 'articoli/la-salute-vicino-a-casa-dove-andare-a-roma-est/index.html': 'a8d9cef1d94e576f819023e56314a472bc903896fd5a2bd2ede83790d7dca5c9', 'articoli/il-rientro-a-casa-dopo-un-grave-incidente/index.html': '3b71dbb4992f82bb90f1ac7a79a3d9cb2c9e80b2ad1f70b883f8b315f0b68e6d'}
targets=list(wanted)
subprocess.run(['node','scripts/guide-wa28.cjs'],check=True)
for name in targets:
 assert sha((site/name).read_bytes())==wanted[name]
validate(False)
after={p.relative_to(site).as_posix():sha(p.read_bytes()) for p in site.rglob('*') if p.is_file()}
assert set(after)==set(before) and {n for n in before if before[n]!=after[n]}==set(targets)
digest=sha(json.dumps(after,sort_keys=True,separators=(',',':')).encode())
expected=os.environ.get('EXPECTED','')
assert not expected or expected==digest
(folder/'rassegna-diff.json').write_text(json.dumps(dict(before=before,after=after,digest=digest,changed=targets,added=[],removed=[])))
rollback=folder/'rollback-wa'
shutil.copytree(site,rollback)
for name in targets: shutil.copyfile(base/name,rollback/name)
assert {p.relative_to(rollback).as_posix():sha(p.read_bytes()) for p in rollback.rglob('*') if p.is_file()}==before
print('Rollback 929 OK')
print('GUIDE28',digest,len(before)-3,'identici',targets)

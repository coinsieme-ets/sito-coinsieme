import hashlib,json,os,shutil,subprocess,sys,runpy,urllib.robotparser,urllib.request,xml.etree.ElementTree as ET
from pathlib import Path
cfg=json.loads(Path('scripts/sportello29-expected.json').read_text())
zones=json.loads(Path('scripts/nidi-approvati.json').read_text())
groups=json.loads(Path('content/sportello/servizi-verificati.json').read_text())
cards={k:v for g in groups.values() for k,v in g['cards'].items()}
total=34+len(cards)+sum(map(len,zones.values()))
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
 assert len(urls)==len(set(urls))==total
 assert urls[0]==origin+'sportello/schede/' and urls[0] in get('sportello/index.html')
 paths=set()
 for url in urls:
  assert url.startswith(urls[0]) and guard['safe'](url) and robots.can_fetch('Googlebot',url)
  name=url[len(origin):]+'index.html'
  paths.add(name)
  html=get(name)
  page=guard['Page'](html)
  assert not page.blocked and page.canonicals==[url] and html.count('<h1>')==1
  key=url.rstrip('/').split('/')[-1]
  if key in cards:
   from html import escape
   assert '<h1>'+escape(cards[key]['name'])+'</h1>' in html
   for num in cards[key]['phones']:assert 'href="tel:'+num+'"' in html
   for src in cards[key]['sources']:assert 'href="'+escape(src)+'"' in html
  if url==urls[0]:
   assert html.count('id="Consultori"')==1
   expected_links=['/sportello/','#Consultori']+['#zona'+z for z in zones]+['#'+k for k in groups]+[u.removeprefix(urls[0]) for u in urls[1:]]
   assert len(expected_links)==total+1+len(zones)+len(groups) and sorted(page.links)==sorted(expected_links)
 print('Verifica',total,' URL, robots, canonical e sitemap OK, HTTPS:',live)
 return paths
if len(sys.argv)>2:
 validate(True)
 sys.exit()
receipt=json.loads((folder/'rassegna-base.json').read_text())
assert receipt['artifact']==cfg['artifact'] and receipt['digest']==cfg['digest']
before=receipt['before']
base=folder/'rassegna-base'
shutil.copytree(base,site)
assert len(before)==cfg['count'] and receipt['base']['run']==cfg['run']
assert sha(json.dumps(before,sort_keys=True,separators=(',',':')).encode())==cfg['prior']
wanted=cfg['wanted']
build=folder/'seg-build'
def generate():
 subprocess.run(['node','scripts/sportello-unico-build.js',str(build)],check=True)
 return {str(p.relative_to(build)):sha(p.read_bytes()) for p in build.rglob('*') if p.is_file()}
generated=generate()
assert generated==generate()
targets=['sitemap-sportello.xml','sportello/schede/index.html','sportello/index.html']
import re
old=(base/'sportello/index.html').read_bytes()
new=(build/'sportello/index.html').read_bytes()
clean,n=re.subn(r'<h4>Servizi sociosanitari pubblici · ASL Roma 2</h4><p><a href="/sportello/schede/serd-v(?:i{0,2})/">[^<]+</a></p><p><strong><a href="/sportello/schede/serd-v(?:i{0,2})/#gioco">[^<]+</a></strong><br>Anche per i familiari</p>', '', new.decode())
assert n==3 and clean.encode()==old
assert 'podologo-roma-est-studio-domicilio' in (base/'index.html').read_text()
added=sorted(set(wanted)-set(targets))
assert added==sorted('sportello/schede/'+k+'/index.html' for k in groups[cfg['zone']]['cards']) and not set(added).intersection(before)
for name,h in wanted.items():
 assert generated[name]==h
 (site/name).parent.mkdir(parents=True,exist_ok=True)
 shutil.copyfile(build/name,site/name)
subprocess.run(['python3','scripts/sitemap-public.py',str(site),'--incremental'],check=True)
assert (site/'sitemap.xml').read_bytes()==(base/'sitemap.xml').read_bytes()
validate(False)
after={p.relative_to(site).as_posix():sha(p.read_bytes()) for p in site.rglob('*') if p.is_file()}
assert set(after)==set(before)|set(added) and {n for n in before if before[n]!=after[n]}==set(targets)
digest=sha(json.dumps(after,sort_keys=True,separators=(',',':')).encode())
expected=os.environ.get('EXPECTED','')
assert not expected or expected==digest
(folder/'rassegna-diff.json').write_text(json.dumps(dict(before=before,after=after,digest=digest,changed=targets+added,added=added,removed=[])))
rollback=folder/'rollback-wa'
shutil.copytree(site,rollback)
for name in added: (rollback/name).unlink()
for name in targets: shutil.copyfile(base/name,rollback/name)
assert {p.relative_to(rollback).as_posix():sha(p.read_bytes()) for p in rollback.rglob('*') if p.is_file()}==before
print('Rollback',len(before),' OK')
print('SERVIZI29',digest,len(before)-len(targets),'identici',targets,len(added))

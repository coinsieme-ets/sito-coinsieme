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
 assert len(urls)==len(set(urls))==34
 assert urls[0]==origin+'sportello/schede/' and urls[0] in get('sportello/index.html')
 paths=set()
 for url in urls:
  assert url.startswith(urls[0]) and guard['safe'](url) and robots.can_fetch('Googlebot',url)
  name=url[len(origin):]+'index.html'
  paths.add(name)
  html=get(name)
  page=guard['Page'](html)
  assert not page.blocked and page.canonicals==[url] and html.count('<h1>')==1
  if url==urls[0]:
   assert html.count('id="Consultori"')==1
   expected_links=['/sportello/','#Consultori']+[u.removeprefix(urls[0]) for u in urls[1:]]
   assert len(expected_links)==35 and sorted(page.links)==sorted(expected_links)
 print('Verifica 34 URL, robots, canonical e sitemap OK, HTTPS:',live)
 return paths
if len(sys.argv)>2:
 validate(True)
 sys.exit()
receipt=json.loads((folder/'rassegna-base.json').read_text())
assert receipt['artifact']==18081382295 and receipt['digest']=='sha256:1ae8f3b6f1962d905e3ad4d17d6c192a35dbfcda058da5e16187c2b5f55fe423'
before=receipt['before']
base=folder/'rassegna-base'
shutil.copytree(base,site)
assert len(before)==929 and receipt['base']['run']==52370849359
assert sha(json.dumps(before,sort_keys=True,separators=(',',':')).encode())=='a21dad4897458c318f2cfcf68ee502d97035db5ee81d90c05c4755b9c5e82233'
wanted={'sitemap-sportello.xml': '001cff4d8afcf72f141971722a7f64bca39b48a3e663600a87e10fe4ec06929a', 'sportello/schede/index.html': 'dbe064a3185a5a785c385255be451a95d866dda14a026023f1740fcee2c1629f', 'sportello/schede/territorio-consultorio-spencer/index.html': '681b2ff70f3aec72036b7b059f8604ecc5266143b2a8a4ed0b79eaa022b3b730', 'sportello/schede/vii-consultorio-rizzieri/index.html': '080dad13d6bd4537479be24451ba4e5497b5c6ae5678f05a96283a56d3c09b10', 'sportello/schede/vii-consultorio-monza/index.html': '12c43863db86a8babadc8dc68e79b5da1630e691ab826be3bedba424593b66cd', 'sportello/schede/territorio-consultorio-condottieri/index.html': 'ab869c86c2c4581bf3c82442032864f0e199bfea383e4006742193d5c36ed99b', 'sportello/schede/vi-consultorio-canapiglie/index.html': 'ec2dec794d922109a1de8058aef1e5be0abd7c80c6f05ab9c2f87a1c433142e5', 'sportello/schede/vi-consultorio-cambellotti/index.html': '5a85f549ec7c6da06d1a0e035ec2833d3acbb11e27f821c1f07d61d7440bfc23'}
build=folder/'seg-build'
def generate():
 subprocess.run(['node','scripts/sportello-unico-build.js',str(build)],check=True)
 return {str(p.relative_to(build)):sha(p.read_bytes()) for p in build.rglob('*') if p.is_file()}
generated=generate()
assert generated==generate()
targets=['sitemap-sportello.xml','sportello/schede/index.html']
added=sorted(set(wanted)-set(targets))
assert len(added)==6 and not set(added).intersection(before)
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
print('Rollback 929 OK')
print('CONS28',digest,len(before)-2,'identici',targets,added)

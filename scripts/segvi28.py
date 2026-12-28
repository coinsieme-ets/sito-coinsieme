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
assert receipt['artifact']==18078767662 and receipt['digest']=='sha256:1f12e578c2a2c7de48e57eb38309a2a276b799d08f6a2b35ebdcb8a29960441a'
before=receipt['before']
base=folder/'rassegna-base'
shutil.copytree(base,site)
assert len(before)==929 and receipt['base']['run']==52365280439
wanted={'sportello/bisogni-vi.html': '6013e33e9b71db3b3135b8b6445eab356190b28408efb030fc61a4c3869db6a6', 'sportello/index.html': '1cbf8f85947fcc09b52c9726cc77c388cc7ecf414a057bb02f52ed2f85db2873', 'sportello/municipio-vi/sollievo.html': '34339d76ea43e047a780d1a1ec5c9fcb2eefdff2e89f14445fc1a77a94f6a431', 'sportello/municipio-vi/card-giver.html': 'ac2bf4f241642a836dee849bb3af153c6247ebb125eab614ec27ea7d67128c35', 'sportello/municipio-vi/progetto-di-vita.html': '7da8ef857b8719d1c567fffc8a8d1bb9f07403b569ec0c29a722007c3552604f'}
import re
build=folder/'seg-build'
def generate():
 subprocess.run(['node','scripts/sportello-unico-build.js',str(build)],check=True)
 return {str(p.relative_to(build)):sha(p.read_bytes()) for p in build.rglob('*') if p.is_file()}
generated=generate()
assert generated==generate()
for name,h in wanted.items():
 assert generated[name]==h
 old=(base/name).read_bytes()
 new=(build/name).read_bytes()
 assert b'2018165' in old and b'2018165' not in new
 assert all(new.count(('tel:066960894'+v).encode())==old.count(b'tel:062018165') for v in '123')
 assert re.findall(b'tel:(?!062018165)[^"]+',old)==re.findall(b'tel:(?!066960894[123])[^"]+',new)
 shutil.copyfile(build/name,site/name)
index='assets/home-dinamica/search-index.js'
old=(base/index).read_bytes()
key=b'Segretariato del VI, 06 2018165'
assert old.count(key)==old.count(b'2018165')==2
(site/index).write_bytes(old.replace(key,b'Segretariato del VI, 06 6960 8941 / 06 6960 8942 / 06 6960 8943'))
subprocess.run(['node','--check',str(site/index)],check=True)
targets=[*wanted,index]
for p in site.rglob('*'):
 if p.is_file() and p.suffix in ['.html','.js','.json']:
  assert b'2018165' not in p.read_bytes(),p
assert all((site/k).read_bytes()==(base/k).read_bytes() for k in ['sitemap.xml','sitemap-sportello.xml'])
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
print('SEGVI28',digest,len(before)-6,'identici',targets)

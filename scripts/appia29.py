import hashlib,json,os,shutil,subprocess,sys,runpy,urllib.robotparser,urllib.request,xml.etree.ElementTree as ET
from pathlib import Path
cfg={'artifact': 18090694495, 'digest': 'sha256:523dc9d007589de740cdf46d63b4e6026d83c2b3a7596d68a94ec98b04be56c5', 'count': 1045, 'run': 52394269253, 'prior': 'e01b7970ada948c2aabae6de80ee287baa2e4805c8423bdef43d088eeee574bc', 'wanted': {'anteprima-sportello/app/servizi.js': '6054785a38ba16c4900b0ce096ae5195ffdca01ebe172617806bc9c065054fbd', 'sportello/app/servizi.js': '6054785a38ba16c4900b0ce096ae5195ffdca01ebe172617806bc9c065054fbd', 'sportello/schede/index.html': '4d5da6cb83ac6d5ba0c128575a9e66ed2f6000d39397f600bd1b8c1cc14ca79b', 'sportello/schede/podologia-appia/index.html': 'ab6780673d72eb9e2c5585c912ae3655b8cb6bfe5f6f156add4dab9bf2c29574'}}
zones=json.loads(Path('scripts/nidi-approvati.json').read_text())
total=34+sum(map(len,zones.values()))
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
 assert len(urls)==len(set(urls))==total==144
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
   expected_links=['/sportello/','#Consultori']+['#zona'+z for z in zones]+[u.removeprefix(urls[0]) for u in urls[1:]]
   assert len(expected_links)==total+1+len(zones) and sorted(page.links)==sorted(expected_links)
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
 legacy=Path('anteprima-sportello/app/servizi.js')
 assert legacy.read_bytes()==(build/'sportello/app/servizi.js').read_bytes()
 (build/legacy).parent.mkdir(parents=True,exist_ok=True)
 shutil.copyfile(legacy,build/legacy)
 return {str(p.relative_to(build)):sha(p.read_bytes()) for p in build.rglob('*') if p.is_file()}
generated=generate()
assert generated==generate()
targets=['anteprima-sportello/app/servizi.js', 'sportello/app/servizi.js', 'sportello/schede/index.html', 'sportello/schede/podologia-appia/index.html']
assert set(wanted)==set(targets)
assert {x:before[x] for x in targets}=={'anteprima-sportello/app/servizi.js': '3a6e47e3ac2bc220f3d13b57d9dd25a708c50243fbde956941ba3cdf449785e2', 'sportello/app/servizi.js': '3a6e47e3ac2bc220f3d13b57d9dd25a708c50243fbde956941ba3cdf449785e2', 'sportello/schede/index.html': 'd200a086d8c48c1f9007fa91f11ada293b8a9caac12330ab0e17b1bac8478203', 'sportello/schede/podologia-appia/index.html': 'b3869a7b1f3712c1e049e9eca171282ad4e3b86175c59757c976a37abad7f33d'}
added=[]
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
print('APPIA29',digest,len(before)-4,'identici',targets,len(added))

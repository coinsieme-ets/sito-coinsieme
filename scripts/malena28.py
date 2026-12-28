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
assert receipt['artifact']==18036673019 and receipt['digest']=='sha256:90d2a46ad07e539f23a5c7594058187abf9b7c0501796e2c525e8fcd04f7a94f'
before=receipt['before']
base=folder/'rassegna-base'
shutil.copytree(base,site)
build=folder/'family-build'
subprocess.run(['node','scripts/sportello-unico-build.js',str(build)],check=True)
old='https://'+'psicologia'+'centocelle.it/'
new='https://ordinepsicologilazio.it/albo/antonio-malena'
page='sportello/schede/psicoterapia-antonio-malena/index.html'
targets=[page,'sportello/app/servizi.js','anteprima-sportello/app/servizi.js']
for name in targets:
 source=Path(name) if name.startswith('anteprima-') else build/name
 original=(base/name).read_text()
 assert original.count(old)==1
 expected_text=original.replace(old,new)
 if name==page:
  expected_text=expected_text.replace('>Sito professionale</a>','>Albo ufficiale</a>')
 else:
  expected_text=expected_text.replace("label:'Sito professionale'","label:name==='Antonio Malena'?'Albo ufficiale':'Sito professionale'",1)
 assert source.read_text()==expected_text and old not in expected_text
 shutil.copyfile(source,site/name)
validate(False)
assert (build/'sitemap-sportello.xml').read_bytes()==(base/'sitemap-sportello.xml').read_bytes()
after={p.relative_to(site).as_posix():sha(p.read_bytes()) for p in site.rglob('*') if p.is_file()}
assert set(after)==set(before) and {n for n in before if before[n]!=after[n]}==set(targets)
digest=sha(json.dumps(after,sort_keys=True,separators=(',',':')).encode())
expected=os.environ.get('EXPECTED','')
assert not expected or expected==digest
(folder/'rassegna-diff.json').write_text(json.dumps(dict(before=before,after=after,digest=digest,changed=targets,added=[],removed=[])))
print('MALENA28',digest,len(before)-3,'identici',targets)

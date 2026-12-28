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
assert receipt['artifact']==18028761561 and receipt['digest']=='sha256:3dc2dd480ec51d3b833a923323c62ffa8511ce4f1c5d88b25abb36599cfc38d9'
before=receipt['before']
base=folder/'rassegna-base'
shutil.copytree(base,site)
build=folder/'family-build'
subprocess.run(['node','scripts/sportello-unico-build.js',str(build)],check=True)
link='<p><a href="https://www.coinsieme.it/sportello/schede/">Podologia e psicoterapia a Roma Est · Consulta le schede</a></p>'
home='sportello/index.html'
assert (build/home).read_text()==(base/home).read_text().replace('</main>',link+'</main>')
assert Path('robots.txt').read_bytes()==(base/'robots.txt').read_bytes()+b'Sitemap: https://www.coinsieme.it/sitemap-sportello.xml\n'
shutil.copyfile('robots.txt',site/'robots.txt')
shutil.copyfile(build/home,site/home)
shutil.copytree(build/'sportello/schede',site/'sportello/schede')
shutil.copyfile(build/'sitemap-sportello.xml',site/'sitemap-sportello.xml')
added=validate(False)|{'sitemap-sportello.xml'}
after={p.relative_to(site).as_posix():sha(p.read_bytes()) for p in site.rglob('*') if p.is_file()}
assert set(after)-set(before)==added and not set(before)-set(after)
assert {n for n in before if before[n]!=after[n]}=={home,'robots.txt'}
digest=sha(json.dumps(after,sort_keys=True,separators=(',',':')).encode())
expected=os.environ.get('EXPECTED','')
assert not expected or expected==digest
(folder/'rassegna-diff.json').write_text(json.dumps(dict(before=before,after=after,digest=digest,changed=[home,'robots.txt'],added=sorted(added),removed=[])))
print('SCHEDE28',digest,len(before)-2,'identici',len(added),'aggiunti')

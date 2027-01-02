import os,json,sys,subprocess,shutil,hashlib,re
from pathlib import Path
import xml.etree.ElementTree as ET
tmp=Path(sys.argv[1])
r=json.loads((tmp/'rassegna-base.json').read_text())
print(r['base'],r['artifact'],len(r['before']))
assert r['artifact']==18457791000 and r['digest']=='sha256:cd7025b258e90a9ee9d3c049bc9c692db351a30c0d1e4a0b74caffa75deb8902'
base=tmp/'rassegna-base'
out=Path('_site')
before=r['before']
sha=lambda data:hashlib.sha256(data).hexdigest()
def manifest(root):
 return {p.relative_to(root).as_posix():sha(p.read_bytes()) for p in root.rglob('*') if p.is_file()}
assert manifest(base)==before
shutil.copytree(base,out)
aliases=json.load(open('scripts/lotti02/aliases.json'))
added=['assets/lotti02/menu.css','assets/lotti02/ricerca.js','scelte-difficili/index.html']+[u[1:] for u in aliases]
changed=['index.html','articoli.html','articoli/badante-o-casa-di-riposo/index.html','rassegna.html','sportello/index.html','sitemap.xml','js/site-search.js']+['rassegna/'+x+'/index.html' for x in ['attualita','notizie-utili','domotica-e-innovazione']]
def build():
 subprocess.run(['node','scripts/lotti02/build.cjs',str(out)],check=True)
 shutil.copyfile('js/site-search.js',out/'js/site-search.js')
 return manifest(out)
after=build()
print('diff',sorted(k for k in before if before[k]!=after.get(k)))
assert set(after)==set(before)|set(added) and set(after)-set(before)==set(added)
assert {k for k in before if before[k]!=after[k]}==set(changed)
assert build()==after
def urls(root):
 return [x.text for x in ET.parse(root/'sitemap.xml').findall('.//{*}loc')]
assert urls(out)==urls(base)+['https://www.coinsieme.it/scelte-difficili/']
assert len(ET.parse(out/'sitemap-sportello.xml').findall('.//{*}loc'))==234
for old,url in aliases.items():
 assert 'content="0;url='+url+'"' in (out/old[1:]).read_text()
 text=(out/url[1:]/'index.html').read_text()
 assert 'https://www.coinsieme.it'+url+'"' in text and 'noindex' not in text, url
for k in changed:
 if k.endswith('html'):
  text=(out/k).read_text()
  assert 'class="pv"' in text
  for href in re.findall('href="(/[^"]*)"',Path('scripts/lotti02/nav.html').read_text()):assert (out/href[1:]).exists(),href
for pat in ['<article class="cover".*?</article>','<div id="four".*?</article>','<meta name="coinsieme-public-state"[^>]+>']:
 a,b=[re.findall(pat,(d/'index.html').read_text(),re.S) for d in (base,out)]
 assert a==b and len(a)==1,pat
for k in ['rassegna.html','articoli.html']:
 a,b=[re.findall('<article class="rassegna-card".*?</article>' if k.startswith('rass') else '<a href="/articoli/[^"]+/" class="archivio-card archivio-card-link".*?</a>',(d/k).read_text(),re.S) for d in (base,out)]
 print('cards',k,len(a),len(b))
 assert len(a)>80 and set(a)<=set(b) and len(b)==len(a)+(k=='articoli.html')
rollback=tmp/'rollback-lotti'
shutil.copytree(out,rollback)
for k in changed:shutil.copyfile(base/k,rollback/k)
for k in added:(rollback/k).unlink()
assert manifest(rollback)==before
digest=sha(json.dumps(after,sort_keys=True,separators=(',',':')).encode())
print('LOTTI02',digest,len(before),len(after),'rollback OK')
assert not os.getenv('EXPECTED') or os.environ['EXPECTED']==digest
(tmp/'rassegna-diff.json').write_text(json.dumps(dict(before=before,after=after,digest=digest,changed=changed,added=added,removed=[])))

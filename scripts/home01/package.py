import os,json,sys,subprocess,shutil,hashlib,runpy,re
from pathlib import Path
import xml.etree.ElementTree as ET
tmp=Path(sys.argv[1])
r=json.loads((tmp/'rassegna-base.json').read_text())
print(r['base'],r['artifact'],len(r['before']))
assert r['artifact']==18397110577 and r['digest']=='sha256:6329e4fed2152196f4f7a1e00beb0a33e8bbc4619b75354b9854e438ce8d031f'
base=tmp/'rassegna-base'
out=Path('_site')
before=r['before']
sha=lambda data:hashlib.sha256(data).hexdigest()
def manifest(root):
 return {p.relative_to(root).as_posix():sha(p.read_bytes()) for p in root.rglob('*') if p.is_file()}
assert manifest(base)==before
shutil.copytree(base,out)
home=(base/'index.html').read_text()
assert home.count('class="container rf-doors"')==1 and home.count('<nav class="needs"')==1
def build():
 subprocess.run(['node','scripts/home01/build.cjs'],check=True)
 return manifest(out)
after=build()
changed=['index.html','articoli.html','sitemap.xml']
added=['mobilita-fuori-casa/index.html','articoli/badante-o-casa-di-riposo/index.html']
print([k for k in after if after[k]!=before.get(k)])
assert set(after)==set(before)|set(added) and set(after)-set(before)==set(added)
assert {k for k in before if before[k]!=after[k]}==set(changed)
assert build()==after
def urls(root):
 return [x.text for x in ET.parse(root/'sitemap.xml').findall('.//{*}loc')]
assert urls(out)==urls(base)+['https://www.coinsieme.it/'+k[:-10] for k in added]
assert len(set(urls(out)))==len(urls(out))
assert len(ET.parse(out/'sitemap-sportello.xml').findall('.//{*}loc'))==234
for k in added:
 s=(out/k).read_text()
 assert 'noindex' not in s and 'Anteprima privata' not in s and s.count('rel="canonical"')==1
assert (out/added[0]).read_text().count('temporaneamente sospeso')==7
rollback=tmp/'rollback-home'
shutil.copytree(out,rollback)
for k in changed:shutil.copyfile(base/k,rollback/k)
for k in added:(rollback/k).unlink()
assert manifest(rollback)==before
digest=sha(json.dumps(after,sort_keys=True,separators=(',',':')).encode())
print('HOME01',digest,len(before),'rollback OK')
assert not os.getenv('EXPECTED') or os.environ['EXPECTED']==digest
(tmp/'rassegna-diff.json').write_text(json.dumps(dict(before=before,after=after,digest=digest,changed=changed,added=added,removed=[])))

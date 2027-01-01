import os,json,sys,subprocess,shutil,hashlib,runpy,re
from pathlib import Path
import xml.etree.ElementTree as ET
tmp=Path(sys.argv[1])
r=json.loads((tmp/'rassegna-base.json').read_text())
print(r['base'],r['artifact'],len(r['before']))
assert r['artifact']==18399312624 and r['digest']=='sha256:dcd8f40186ed132b7b7ab8974fb8330ec94ed62f6bf650b88d22bd0eaa24688b'
base=tmp/'rassegna-base'
out=Path('_site')
before=r['before']
sha=lambda data:hashlib.sha256(data).hexdigest()
def manifest(root):
 return {p.relative_to(root).as_posix():sha(p.read_bytes()) for p in root.rglob('*') if p.is_file()}
assert manifest(base)==before
shutil.copytree(base,out)
home=(base/'index.html').read_text()
assert home.count('id="four"')==1
changed=['mobilita-fuori-casa/index.html']
added=[]
dest=out/changed[0]
assert sha(dest.read_bytes())=="9e3c25819f5edfc544e8ea056b60f411e62872228a305f1a13bed843d77b6c8d"
def build():
 shutil.copyfile('scripts/home01/Mobilita.html',dest)
 return manifest(out)
after=build()
print([k for k in after if after[k]!=before.get(k)])
assert set(after)==set(before)|set(added) and set(after)-set(before)==set(added)
assert {k for k in before if before[k]!=after[k]}==set(changed)
assert build()==after
def urls(root):
 return [x.text for x in ET.parse(root/'sitemap.xml').findall('.//{*}loc')]
assert urls(out)==urls(base) and urls(out).count('https://www.coinsieme.it/mobilita-fuori-casa/')==1
assert len(ET.parse(out/'sitemap-sportello.xml').findall('.//{*}loc'))==234
assert dest.read_text().count('temporaneamente sospeso')==8
assert 'romamobilita.it/contatti' not in dest.read_text() and 'tel:+390657003' in dest.read_text()
assert 'noindex' not in dest.read_text()
subprocess.run(['node','scripts/home01/build.cjs'],check=True)
assert manifest(out)==after
rollback=tmp/'rollback-home'
shutil.copytree(out,rollback)
for k in changed:shutil.copyfile(base/k,rollback/k)
for k in added:(rollback/k).unlink()
assert manifest(rollback)==before
digest=sha(json.dumps(after,sort_keys=True,separators=(',',':')).encode())
print('HOME01',digest,len(before),'rollback OK')
assert not os.getenv('EXPECTED') or os.environ['EXPECTED']==digest
(tmp/'rassegna-diff.json').write_text(json.dumps(dict(before=before,after=after,digest=digest,changed=changed,added=added,removed=[])))

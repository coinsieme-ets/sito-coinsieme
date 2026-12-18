"""Overlay only the approved Sportello files on the latest verified public package."""
import hashlib,json,os,shutil,sys,subprocess
import xml.etree.ElementTree as ET
from pathlib import Path

def require(ok,message):
 if not ok:raise RuntimeError(message)
def sha(b):return hashlib.sha256(b).hexdigest()
def inventory(root):return {p.relative_to(root).as_posix():sha(p.read_bytes()) for p in root.rglob('*') if p.is_file()}
def main(folder):
 receipt=json.loads((folder/'rassegna-base.json').read_text())
 base=folder/'rassegna-base';before=inventory(base)
 require(before==receipt['before'],'Inventario pubblico diverso dalla ricevuta')
 scope=json.loads(Path('content/sportello/rilascio-unico.json').read_text())
 require(all(before.get(n)==s for n,s in scope['before'].items()),'Sportello aggiornato dopo anteprima: richiede riallineamento')
 require(all(n not in before for n in scope['added']),'Stile gia presente: riesaminare il rilascio')
 site=Path('_site');require(not site.exists(),'Directory candidato gia presente')
 shutil.copytree(base,site)
 files=list(scope['before'])+scope['added']+['sitemap.xml']
 subprocess.run(['node','scripts/sportello-unico-build.js',str(site)],check=True)
 subprocess.run([sys.executable,'scripts/sitemap-public.py',str(site)],check=True)
 def urls(p):return {n.text for n in ET.parse(p).findall('.//{http://www.sitemaps.org/schemas/sitemap/0.9}loc')}
 old=urls(base/'sitemap.xml');new=urls(site/'sitemap.xml')
 require(new==(old-{'https://www.coinsieme.it/anteprima-sportello/'})|{'https://www.coinsieme.it/sportello/'},'Sitemap modificata oltre il cambio indirizzo')
 after=inventory(site)
 changed=sorted(n for n in before if before[n]!=after.get(n))
 require(changed==sorted(list(scope['before'])+['sitemap.xml']),'Differenze fuori perimetro')
 require(set(after)-set(before)==set(scope['added']),'Aggiunte fuori perimetro')
 require(set(before)<=set(after),'Rimozioni non autorizzate')
 require(all(after[n]==s for n,s in before.items() if n not in files),'Contenuti estranei alterati')
 digest=sha(json.dumps(after,sort_keys=True,separators=(',',':'),ensure_ascii=False).encode())
 expected=os.environ.get('EXPECTED','')
 require(not expected or expected==digest,'Pacchetto differente dal collaudo approvato')
 diff={'before':before,'after':after,'changed':changed,'added':scope['added'],'removed':[],'digest':digest,'unchanged':len(before)-len(changed)}
 (folder/'rassegna-diff.json').write_text(json.dumps(diff,ensure_ascii=False))
 print(json.dumps({k:v for k,v in diff.items() if k not in ('before','after')},ensure_ascii=False))
if __name__=='__main__':main(Path(sys.argv[1]))

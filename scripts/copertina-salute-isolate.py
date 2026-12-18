"""Restore only the missing historical image URL, preserving every public byte."""
import hashlib,json,os,shutil,sys
from pathlib import Path
def sha(b):return hashlib.sha256(b).hexdigest()
def inventory(root):return {p.relative_to(root).as_posix():sha(p.read_bytes()) for p in root.rglob('*') if p.is_file()}
def require(ok,message):
 if not ok:raise RuntimeError(message)
def main(folder):
 receipt=json.loads((folder/'rassegna-base.json').read_text());base=folder/'rassegna-base';before=inventory(base)
 require(before==receipt['before'],'Inventario diverso dalla base verificata')
 source='assets/copertina-case-comunita-roma-est.jpg';target='assets/uploads/salute-roma-est.jpg';data=Path(target).read_bytes()
 require(source in before and sha(data)==before[source],'Copertina differente da quella gia pubblica')
 require(target not in before,'URL storico gia presente: riesaminare')
 site=Path('_site');require(not site.exists(),'Candidato gia presente');shutil.copytree(base,site)
 (site/target).parent.mkdir(parents=True,exist_ok=True);(site/target).write_bytes(data)
 after=inventory(site);require(all(after.get(n)==s for n,s in before.items()),'Contenuto pubblico alterato')
 require(set(after)-set(before)=={target},'Aggiunte fuori perimetro')
 digest=sha(json.dumps(after,sort_keys=True,separators=(',',':'),ensure_ascii=False).encode());expected=os.environ.get('EXPECTED','')
 require(not expected or expected==digest,'Pacchetto differente dal collaudato')
 diff={'before':before,'after':after,'changed':[],'added':[target],'removed':[],'digest':digest,'unchanged':len(before)}
 (folder/'rassegna-diff.json').write_text(json.dumps(diff));print(json.dumps({k:v for k,v in diff.items() if k not in ('before','after')}))
if __name__=='__main__':main(Path(sys.argv[1]))

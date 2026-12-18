"""Apply the approved tourism delta to the latest byte-verified public site."""
import json
from pathlib import Path
import shutil
import sys
import hashlib
import importlib.util

spec=importlib.util.spec_from_file_location('preserve',Path(__file__).with_name('pages-rassegna.py'))
preserve=importlib.util.module_from_spec(spec)
spec.loader.exec_module(preserve)

def inventory(folder):
    return {p.relative_to(folder).as_posix():hashlib.sha256(p.read_bytes()).hexdigest() for p in folder.rglob('*') if p.is_file()}

def assemble(folder):
    receipt=json.loads((folder/'rassegna-base.json').read_text())
    base=folder/'rassegna-base'
    approved=json.loads(Path('release-turismo/approved.json').read_text())
    preserve.require(inventory(base)==receipt['before'],'Inventario base alterato')
    for name,digest in approved['before'].items():
        preserve.require(receipt['before'].get(name)==digest,'Base Sportello cambiata: '+name)
    for name,digest in approved['after'].items():
        preserve.require(preserve.sha(Path(name).read_bytes())==digest,'Candidato non approvato: '+name)
    page='anteprima-sportello/index.html'
    tags=json.loads(Path('release-turismo/imports.json').read_text())['tags']
    candidate=Path(page).read_text(encoding='utf-8')
    preserve.require(candidate.count(tags)==1 and candidate.replace(tags,'')==(base/page).read_text(encoding='utf-8'),'Modifica HTML fuori dagli import Turismo')
    output=Path('_site')
    preserve.require(not output.exists(),'Directory candidato gia esistente')
    shutil.copytree(base,output)
    for name in approved['after']:
        dest=output/name
        dest.parent.mkdir(parents=True,exist_ok=True)
        shutil.copyfile(name,dest)
    after=inventory(output)
    changed=sorted(n for n in after if n in receipt['before'] and after[n]!=receipt['before'][n])
    added=sorted(set(after)-set(receipt['before']))
    removed=sorted(set(receipt['before'])-set(after))
    preserve.require(changed==sorted(approved['before']) and added==sorted(set(approved['after'])-set(approved['before'])) and not removed,'Differenze fuori perimetro')
    diff={'before':receipt['before'],'after':after,'changed':changed,'added':added,'removed':removed,'unchanged':sum(receipt['before'].get(n)==v for n,v in after.items())}
    (folder/'rassegna-diff.json').write_text(json.dumps(diff,indent=2))
    preserve.fresh(receipt)
    preserve.live(receipt['before'])
    print(json.dumps({k:v for k,v in diff.items() if k not in ['before','after']}))

if __name__=='__main__':
    assemble(Path(sys.argv[1]))

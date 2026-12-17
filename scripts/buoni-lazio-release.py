"""Overlay only the approved Sportello files on the verified live artifact."""
import json
from pathlib import Path
import shutil
import sys
import hashlib
import importlib.util

spec=importlib.util.spec_from_file_location('preserve',Path(__file__).with_name('pages-rassegna.py'))
preserve=importlib.util.module_from_spec(spec)
spec.loader.exec_module(preserve)
PAGE='anteprima-sportello/index.html'
ASSETS=['anteprima-sportello/app/appuntamenti.js']
import re
CARD=re.compile(r'<section id="vi-buoni-lazio-2027"[\s\S]*?</details></section>')

def inventory(folder):
    return {p.relative_to(folder).as_posix():hashlib.sha256(p.read_bytes()).hexdigest() for p in folder.rglob('*') if p.is_file()}

def assemble(folder):
    receipt=json.loads((folder/'rassegna-base.json').read_text())
    base=folder/'rassegna-base'
    preserve.require(inventory(base)==receipt['before'],'Inventario base alterato')
    candidate=Path(PAGE).read_text(encoding='utf-8')
    before=(base/PAGE).read_text(encoding='utf-8')
    approved=json.loads(Path('release-buoni-date/approved.json').read_text())
    old=CARD.findall(before)
    new=CARD.findall(candidate)
    preserve.require(len(old)==len(new)==1,'Scheda assente o duplicata')
    preserve.require(preserve.sha(old[0].encode())==approved['original'] and preserve.sha(new[0].encode())==approved['card'],'Scheda non approvata')
    preserve.require(candidate.replace(new[0],'')==before.replace(old[0],''),'Modifica fuori dalla scheda Buoni')
    preserve.require(preserve.sha(Path(ASSETS[0]).read_bytes())==approved['script'],'Script non approvato')
    output=Path('_site')
    preserve.require(not output.exists(),'Directory candidato gia esistente')
    shutil.copytree(base,output)
    for name in [PAGE]+ASSETS:
        dest=output/name
        dest.parent.mkdir(parents=True,exist_ok=True)
        shutil.copyfile(name,dest)
    after=inventory(output)
    changed=sorted(n for n in after if n in receipt['before'] and after[n]!=receipt['before'][n])
    added=sorted(set(after)-set(receipt['before']))
    removed=sorted(set(receipt['before'])-set(after))
    preserve.require(changed==[PAGE] and added==sorted(ASSETS) and not removed,'Differenze fuori perimetro')
    diff={'before':receipt['before'],'after':after,'changed':changed,'added':added,'removed':removed,'unchanged':sum(receipt['before'].get(n)==v for n,v in after.items())}
    (folder/'rassegna-diff.json').write_text(json.dumps(diff,indent=2))
    preserve.fresh(receipt)
    preserve.live(receipt['before'])
    print(json.dumps({k:v for k,v in diff.items() if k not in ['before','after']}))

if __name__=='__main__':
    assemble(Path(sys.argv[1]))

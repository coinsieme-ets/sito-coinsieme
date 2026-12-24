import hashlib, json, os, shutil, subprocess, sys
from pathlib import Path
def check(ok,msg):
    if not ok: raise RuntimeError(msg)
def sha(data): return hashlib.sha256(data).hexdigest()
folder=Path(sys.argv[1])
receipt=json.loads((folder/'rassegna-base.json').read_text())
check(receipt['artifact']==17790604495 and receipt['digest']=='sha256:a5b5d76a7dcb8c93831bd63bbae63430fbe7d924640594fabd66619df5049e9b','Base cambiata')
before=receipt['before']
site=Path('_site')
shutil.copytree(folder/'rassegna-base',site)
build=folder/'family-build'
subprocess.run(['node','scripts/sportello-unico-build.js',str(build)],check=True)
targets={'sportello/app/servizi.js': ('629c536b196a55b2bf02036d6cd7676042edbde955c4c96008cb2dbf7d00a792', '5c9f4e503eea0531eaee3d0bacd076216a6125b747f7ac1c353ae5a3039e64e3')}
# The legacy alias keeps source JS while the canonical path uses rewritten URLs.
legacy={'anteprima-sportello/app/servizi.js': ('629c536b196a55b2bf02036d6cd7676042edbde955c4c96008cb2dbf7d00a792', '5c9f4e503eea0531eaee3d0bacd076216a6125b747f7ac1c353ae5a3039e64e3')}
targets.update(legacy)
for name in legacy:
    (build/name).parent.mkdir(exist_ok=True,parents=True)
    shutil.copyfile(name,build/name)
for name,(old,new) in targets.items():
    check(before.get(name)==old,'Guida di partenza diversa '+name+' '+str(before.get(name)))
    check(sha((build/name).read_bytes())==new,'Candidato diverso '+name)
    shutil.copyfile(build/name,site/name)
after={p.relative_to(site).as_posix():sha(p.read_bytes()) for p in site.rglob('*') if p.is_file()}
check(after==dict(before,**{n:v[1] for n,v in targets.items()}),'Differenze estranee')
for n in after:
    if n.endswith('.html'):
        t=(site/n).read_text(errors='replace')
        if 'vi-buoni-lazio-2027' in t:
            check('pausa natalizia da confermare' not in t and 'Ultimo turno ordinario:' not in t,'Copia obsoleta '+n)
digest=sha(json.dumps(after,sort_keys=True,separators=(',',':')).encode())
expected=os.environ.get('EXPECTED','')
check(not expected or expected==digest,'Pacchetto diverso dal collaudo')
(folder/'rassegna-diff.json').write_text(json.dumps(dict(before=before,after=after,digest=digest,changed=sorted(targets),added=[],removed=[])))
print('PSICOTERAPIA',digest,len(after)-len(targets),sorted(targets))

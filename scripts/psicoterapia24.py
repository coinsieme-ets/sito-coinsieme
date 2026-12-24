import hashlib, json, os, shutil, subprocess, sys
from pathlib import Path
def check(ok,msg):
    if not ok: raise RuntimeError(msg)
def sha(data): return hashlib.sha256(data).hexdigest()
folder=Path(sys.argv[1])
receipt=json.loads((folder/'rassegna-base.json').read_text())
check(receipt['artifact']==17787836541 and receipt['digest']=='sha256:546c64f4a6ca8be9919cae6750d45d7038f2f2bfa346b72f1bde52fd8b451798','Base cambiata')
before=receipt['before']
site=Path('_site')
shutil.copytree(folder/'rassegna-base',site)
build=folder/'family-build'
subprocess.run(['node','scripts/sportello-unico-build.js',str(build)],check=True)
targets={'sportello/app/esplora.js': ('ba6b2da42e9be756f63115ec33c97b3130972e5e3109b4e3ab9c31719379c322', 'f11c2b9f4c889e7cb22f34fbf34c2038c7da8fd14d5acd2be7d881c01dd00400'), 'sportello/app/servizi.js': ('e03919e74416c7a6d37ac504842b1bdec23be664542dd729ebca63b844a3af8b', 'fca4cf87c8354a8f7a422a3428628b9b30273c38b5f866df5b69d009ee33eb01')}
# The legacy alias keeps source JS while the canonical path uses rewritten URLs.
legacy={'anteprima-sportello/app/esplora.js': ('ba6b2da42e9be756f63115ec33c97b3130972e5e3109b4e3ab9c31719379c322', 'f11c2b9f4c889e7cb22f34fbf34c2038c7da8fd14d5acd2be7d881c01dd00400'), 'anteprima-sportello/app/servizi.js': ('e03919e74416c7a6d37ac504842b1bdec23be664542dd729ebca63b844a3af8b', 'fca4cf87c8354a8f7a422a3428628b9b30273c38b5f866df5b69d009ee33eb01')}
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

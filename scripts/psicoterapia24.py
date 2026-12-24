import hashlib, json, os, shutil, subprocess, sys
from pathlib import Path
def check(ok,msg):
    if not ok: raise RuntimeError(msg)
def sha(data): return hashlib.sha256(data).hexdigest()
folder=Path(sys.argv[1])
receipt=json.loads((folder/'rassegna-base.json').read_text())
check(receipt['artifact']==17786317667 and receipt['digest']=='sha256:6ef6d72d4998e9396d8e480a66a1dbda330d2178e3bb7f65930ff329835cbfc9','Base cambiata')
before=receipt['before']
site=Path('_site')
shutil.copytree(folder/'rassegna-base',site)
build=folder/'family-build'
subprocess.run(['node','scripts/sportello-unico-build.js',str(build)],check=True)
targets={'sportello/app/esplora.js': ('35d8f43a6b6dc0d6cce899b5c01eb987c7d12c7ded7f67b1bf737ca0a47d777e', 'ba6b2da42e9be756f63115ec33c97b3130972e5e3109b4e3ab9c31719379c322'), 'sportello/app/servizi.js': ('406f2994171896cfc155d172e19de53b41d60888115e5e0ec03d3f3dd248cece', 'e03919e74416c7a6d37ac504842b1bdec23be664542dd729ebca63b844a3af8b'), 'sportello/app/orientamento.js': ('f5328b81b1c966047c50ec8ebcc59bdd88cdeb293ea60c153b46815d7a8662cb', '953a4e9f49d42cfefa0453bf066532e562ae766bdabdb03facc253f61c040078'), 'sportello/app/presentazione.js': ('e460461f4b8bdbce8566ee8043341d977e907d1710116a32bf92eeae277ffb87', '952e30155eee43e3a55eaf2ae53cb99bb081c64a4035e0bfe486189f1920a160')}
# The legacy alias keeps source JS while the canonical path uses rewritten URLs.
legacy={'anteprima-sportello/app/esplora.js': ('35d8f43a6b6dc0d6cce899b5c01eb987c7d12c7ded7f67b1bf737ca0a47d777e', 'ba6b2da42e9be756f63115ec33c97b3130972e5e3109b4e3ab9c31719379c322'), 'anteprima-sportello/app/servizi.js': ('406f2994171896cfc155d172e19de53b41d60888115e5e0ec03d3f3dd248cece', 'e03919e74416c7a6d37ac504842b1bdec23be664542dd729ebca63b844a3af8b'), 'anteprima-sportello/app/orientamento.js': ('f5328b81b1c966047c50ec8ebcc59bdd88cdeb293ea60c153b46815d7a8662cb', '953a4e9f49d42cfefa0453bf066532e562ae766bdabdb03facc253f61c040078'), 'anteprima-sportello/app/presentazione.js': ('e460461f4b8bdbce8566ee8043341d977e907d1710116a32bf92eeae277ffb87', '952e30155eee43e3a55eaf2ae53cb99bb081c64a4035e0bfe486189f1920a160')}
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

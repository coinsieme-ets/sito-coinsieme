import hashlib, json, os, shutil, subprocess, sys
from pathlib import Path
def check(ok,msg):
    if not ok: raise RuntimeError(msg)
def sha(data): return hashlib.sha256(data).hexdigest()
folder=Path(sys.argv[1])
receipt=json.loads((folder/'rassegna-base.json').read_text())
check(receipt['artifact']==17931015084 and receipt['digest']=='sha256:9cc5c994dca3cdbe973af3a7cde0d7c5160320f653558800e9ed035ad7cc3156','Base cambiata')
before=receipt['before']
site=Path('_site')
shutil.copytree(folder/'rassegna-base',site)
build=folder/'family-build'
subprocess.run(['node','scripts/sportello-unico-build.js',str(build)],check=True)
targets={'sportello/app/servizi.js': ('5c9f4e503eea0531eaee3d0bacd076216a6125b747f7ac1c353ae5a3039e64e3', 'df1b5818c7a1ccb3c56324c72336e98308a9b0d6ff41cb937ba5610c1086d278'), 'sportello/app/esplora.js': ('dcfb49ee0deeea4fe42f38a2d485503a88588ed898f161d6b98000cd067361c6', 'bc8c3aa5a1d075246b57832a9b2b110d8897a8c5579b789cadc48c057ded783a')}
# The legacy alias keeps source JS while the canonical path uses rewritten URLs.
legacy={'anteprima-sportello/app/servizi.js': ('5c9f4e503eea0531eaee3d0bacd076216a6125b747f7ac1c353ae5a3039e64e3', 'df1b5818c7a1ccb3c56324c72336e98308a9b0d6ff41cb937ba5610c1086d278'), 'anteprima-sportello/app/esplora.js': ('dcfb49ee0deeea4fe42f38a2d485503a88588ed898f161d6b98000cd067361c6', 'bc8c3aa5a1d075246b57832a9b2b110d8897a8c5579b789cadc48c057ded783a')}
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

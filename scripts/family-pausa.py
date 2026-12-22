import hashlib, json, os, shutil, subprocess, sys
from pathlib import Path
def check(ok,msg):
    if not ok: raise RuntimeError(msg)
def sha(data): return hashlib.sha256(data).hexdigest()
folder=Path(sys.argv[1])
receipt=json.loads((folder/'rassegna-base.json').read_text())
check(receipt['artifact']==17519372834 and receipt['digest']=='sha256:b3484f37b35c6c1cb5f388d1fff54e8ac7c7d90c82fbc5221c978adbb89ecb00','Base cambiata')
before=receipt['before']
site=Path('_site')
shutil.copytree(folder/'rassegna-base',site)
build=folder/'family-build'
subprocess.run(['node','scripts/sportello-unico-build.js',str(build)],check=True)
targets={
'sportello/index.html':('e101ea7c22db4693c1dc542e93b4a2a0c3606e87a6219691e080cbc16f2cf928','58d21aff758a3d3ae6bea19ce95146f6c9379349ba5a5e57d02222a9f3cca44e'),
'sportello/bisogni-vi.html':('fcbca6528bb056f51ee9adc74d5cfefb5be2f09aa3e86b6943cd712498cbb553','30af6a02cddbe60ce0df5dbad7493ce82c203a6d72fb4538b14fad1001e07634')}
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
print('FAMILY',digest,len(after)-2,sorted(targets))

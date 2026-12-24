import hashlib, json, os, shutil, subprocess, sys
from pathlib import Path
def check(ok,msg):
    if not ok: raise RuntimeError(msg)
def sha(data): return hashlib.sha256(data).hexdigest()
folder=Path(sys.argv[1])
receipt=json.loads((folder/'rassegna-base.json').read_text())
check(receipt['artifact']==17789896949 and receipt['digest']=='sha256:029df02626695351fea9eabca69a9ce5fe169edd568ec21d64864c116dad16f0','Base cambiata')
before=receipt['before']
site=Path('_site')
shutil.copytree(folder/'rassegna-base',site)
build=folder/'family-build'
subprocess.run(['node','scripts/sportello-unico-build.js',str(build)],check=True)
targets={'sportello/app/esplora.js': ('f11c2b9f4c889e7cb22f34fbf34c2038c7da8fd14d5acd2be7d881c01dd00400', 'dcfb49ee0deeea4fe42f38a2d485503a88588ed898f161d6b98000cd067361c6'), 'sportello/app/servizi.js': ('fca4cf87c8354a8f7a422a3428628b9b30273c38b5f866df5b69d009ee33eb01', '629c536b196a55b2bf02036d6cd7676042edbde955c4c96008cb2dbf7d00a792'), 'sportello/app/orientamento.js': ('953a4e9f49d42cfefa0453bf066532e562ae766bdabdb03facc253f61c040078', 'b530551fb6c6f65740ed673c1e55b7d128a010fc6e9818a7977e2b8183598e91'), 'sportello/app/presentazione.js': ('952e30155eee43e3a55eaf2ae53cb99bb081c64a4035e0bfe486189f1920a160', 'a9c25b39ba6c2de951f2e47c4541df8d6f8a9f9a57d37d7ed509ead878c6c3c8')}
# The legacy alias keeps source JS while the canonical path uses rewritten URLs.
legacy={'anteprima-sportello/app/esplora.js': ('f11c2b9f4c889e7cb22f34fbf34c2038c7da8fd14d5acd2be7d881c01dd00400', 'dcfb49ee0deeea4fe42f38a2d485503a88588ed898f161d6b98000cd067361c6'), 'anteprima-sportello/app/servizi.js': ('fca4cf87c8354a8f7a422a3428628b9b30273c38b5f866df5b69d009ee33eb01', '629c536b196a55b2bf02036d6cd7676042edbde955c4c96008cb2dbf7d00a792'), 'anteprima-sportello/app/orientamento.js': ('953a4e9f49d42cfefa0453bf066532e562ae766bdabdb03facc253f61c040078', 'b530551fb6c6f65740ed673c1e55b7d128a010fc6e9818a7977e2b8183598e91'), 'anteprima-sportello/app/presentazione.js': ('952e30155eee43e3a55eaf2ae53cb99bb081c64a4035e0bfe486189f1920a160', 'a9c25b39ba6c2de951f2e47c4541df8d6f8a9f9a57d37d7ed509ead878c6c3c8')}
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

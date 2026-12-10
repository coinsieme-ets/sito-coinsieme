"""Reconstruct only the verified public files and overlay the approved article."""
import concurrent.futures
import hashlib
import json
from pathlib import Path
import shutil
import urllib.parse
import urllib.request
import sys

source=Path('release-salute')
target=Path(sys.argv[1])
before=json.loads((source/'manifest-before.json').read_text(encoding='utf-8'))
after=json.loads((source/'manifest-after.json').read_text(encoding='utf-8'))
target.mkdir(parents=True,exist_ok=True)
def acquire(item):
    p,expected=item
    request=urllib.request.Request('https://www.coinsieme.it/'+urllib.parse.quote(p,safe='/'),headers={'Cache-Control':'no-cache','Accept-Encoding':'identity'})
    with urllib.request.urlopen(request,timeout=40) as response:data=response.read()
    if hashlib.sha256(data).hexdigest()!=expected:raise RuntimeError('Baseline pubblica cambiata: '+p)
    file=target/'site'/p;file.parent.mkdir(parents=True,exist_ok=True);file.write_bytes(data)
with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool:list(pool.map(acquire,before.items()))
for p in after:
    if before.get(p)!=after[p]:
        data=(source/'overlay'/p).read_bytes()
        if hashlib.sha256(data).hexdigest()!=after[p]:raise RuntimeError('Overlay alterato: '+p)
        dest=target/'site'/p;dest.parent.mkdir(parents=True,exist_ok=True);dest.write_bytes(data)
for name in ['manifest-before.json','manifest-after.json']:shutil.copyfile(source/name,target/name)
print('Base verificata e overlay applicato senza build editoriale globale.')

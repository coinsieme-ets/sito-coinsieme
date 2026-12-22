import hashlib
import importlib.util
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys
import tarfile
import xml.etree.ElementTree as ET
import zipfile

spec=importlib.util.spec_from_file_location('pages',Path(__file__).with_name('pages-rassegna.py'))
pages=importlib.util.module_from_spec(spec)
spec.loader.exec_module(pages)
folder=Path(sys.argv[1])
base=folder/'rassegna-base'
site=Path('_site')
require=pages.require
sha=pages.sha


receipt=json.loads((folder/'rassegna-base.json').read_text())
current=receipt['before']
require(receipt['base']['run']==51044881424 and receipt['artifact']==17541865541 and receipt['digest']=='sha256:7dee4881b8f58719adf5e4f5fccc9bcf07482bd48a3ca1d65e9ef0e914a0247d','Base diversa')
files={'casa-che-si-prende-cura/casa.js': 'bd290626611957d1a20acbc6c9dd4687362a3ee06a288776f47e268c6158d560', 'casa-che-si-prende-cura/assets/ausili/s0.webp': 'f3fec91f5788f49b0c0302c0c0f7e116c6ebe6d3c734ffa01a1f1f6112c9387d', 'casa-che-si-prende-cura/assets/ausili/s1.webp': 'f3f5ae0151e64cd5dcadb49ed4d1668e302520c179533dda5724296f74c635fd', 'casa-che-si-prende-cura/assets/ausili/s2.webp': '50a24be005c2f10710522901ccca72b4886b5e5b98281ef021ba53570e82c565', 'casa-che-si-prende-cura/assets/ausili/s3.webp': '64780954f5a2e6a9c9d4f690abdcb65540c1d29aba76d9a14d2144d6a56274e2'}
js='casa-che-si-prende-cura/casa.js'
require(current[js]=='7b1ba21c3e5a011e650495259caeb18b48af3ea8cb5501ce03bafa34824242d0' and Path(js).read_bytes().startswith((base/js).read_bytes()),'Script originale diverso')
require({p.relative_to(site).as_posix():sha(p.read_bytes()) for p in site.rglob('*') if p.is_file()}==current,'Copia base incompleta')
for p,h in files.items():
    require(sha(Path(p).read_bytes())==h,'Contenuto inatteso')
    shutil.copyfile(p,site/p)
after={p.relative_to(site).as_posix():sha(p.read_bytes()) for p in site.rglob('*') if p.is_file()}
changed=sorted(n for n in current if after.get(n)!=current[n])
added=sorted(after.keys()-current.keys())
require(changed==[js] and set(added)==set(files)-{js} and current.keys()<=after.keys(),'Perimetro errato')
digest=sha(json.dumps(after,sort_keys=True,separators=(',',':')).encode())
expected=os.environ.get('EXPECTED','')
if expected: require(digest==expected,'Pacchetto diverso dal collaudato')
diff=dict(before=current,after=after,changed=changed,added=added,removed=[],digest=digest)
(folder/'rassegna-diff.json').write_text(json.dumps(diff))
print(digest,changed,added,len(current)-1)

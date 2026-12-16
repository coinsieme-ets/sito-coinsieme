"""Private differential for reviewing the exact validated candidate."""
import hashlib,json,sys,zipfile
from pathlib import Path
folder=Path(sys.argv[1])
diff=json.loads((folder/'rassegna-diff.json').read_text())
assert not diff['removed']
with zipfile.ZipFile(folder/'comitati-differential.zip','w',zipfile.ZIP_DEFLATED) as z:
    for name in diff['changed']:
        value=(Path('_site')/name).read_bytes()
        assert hashlib.sha256(value).hexdigest()==diff['after'][name]
        z.writestr(name,value)
    for name in ('rassegna-base.json','rassegna-diff.json'):
        z.write(folder/name,'verification/'+name)
    z.write('scratch/publication-manifest.json','verification/publication-manifest.json')

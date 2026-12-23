"""Limit the migration of the known 870-file deployment to its metadata tag."""
import json, os, sys
from pathlib import Path
from hashlib import sha256
root=Path(sys.argv[1])
receipt=json.loads((root/'rassegna-base.json').read_text())
if receipt['artifact']!=17644683169:
    if os.environ.get('ALIGN_ONLY')=='true': raise RuntimeError('Base cambiata')
    sys.exit(0)
def check(test):
    if not test: raise RuntimeError('Transizione firma fuori perimetro')
check(receipt['base']['run']==51291955112 and receipt['digest']=='sha256:c3f93af6663580ac667e4057d971f21182bd6817181c537ea729fe744a1497aa')
diff=json.loads((root/'rassegna-diff.json').read_text())
old=(root/'rassegna-base/index.html').read_bytes()
a=b'<meta name="coinsieme-public-state" content="150244311272597c56a4fc828d5aebcc4bbd7716886de8292a284e83e1a7e7ce">'
b=b'<meta name="coinsieme-public-state" content="685078ee4b6447e74c6467dbf6476cbedb99106f1e988fee1bf5c6749a7810f6">'
check(old.count(a)==1 and old.count(b)==0 and len(receipt['before'])==870)
expected=old.replace(a,b)
check(Path('_site/index.html').read_bytes()==expected)
check(diff['after']==dict(receipt['before'],**{'index.html':sha256(expected).hexdigest()}))
print('869 identici, solo firma index.html, 0 aggiunti, 0 rimossi',sha256(expected).hexdigest())

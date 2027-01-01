from pathlib import Path
import json
a=json.loads(Path(__file__).with_name('links.json').read_text())
a=[u for u in a if 'pantano.com/' in u or u.endswith('strisce-rosa/')]
a.extend(['https://www.coinsieme.it/articoli/assistenza-domiciliare-a-chi-rivolgersi-servizi-costi/','https://viaggiacon.atac.roma.it/?service=calcolapercorso','https://www.atac.roma.it/utility/servizi-accessibili'])
from urllib.request import urlopen
for u in a[5:]:
 with urlopen(u,timeout=40) as r:
  data=r.read()
  assert r.status==200 and len(data)>1000 and r.url.startswith('https:')
  if 'coinsieme' in u:assert u.encode() in data and b'noindex' not in data and b'<h1' in data
  print('OK',u,len(data))

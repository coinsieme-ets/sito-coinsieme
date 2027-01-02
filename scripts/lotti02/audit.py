import json,sys,urllib.request,urllib.error,concurrent.futures,re,pathlib
p=pathlib.Path(sys.argv[1])/'rassegna-base'
a=json.load(open('scripts/lotti02/aliases.json'))
def probe(u):
 try:
  with urllib.request.urlopen('https://www.coinsieme.it'+u,timeout=20) as r:return r.status
 except urllib.error.HTTPError as e:return e.code
 except Exception:return 0
with concurrent.futures.ThreadPoolExecutor(4) as ex: results=dict(zip(a,ex.map(probe,a)))
print('Alias',len(results),{v:list(results.values()).count(v) for v in set(results.values())})
for u,t in a.items():
 if results[u]!=404 or (p/u[1:]).exists() or not (p/t[1:]/'index.html').exists() or 'caregiver' in u:print('check',u,results[u],(p/t[1:]/'index.html').exists())
for f in ['index.html','articoli.html','sportello/index.html','rassegna.html','assets/home-dinamica/search-index.js']:
 s=(p/f).read_text();print('site',f,len(s),[s.count(x) for x in ['community-search','archivio-card-link','vi-buoni-lazio-2027','badante-o-casa-di-riposo','site-header','2026 Fondazione','recr5wsEGBsFHEzCd']])
print('archives',len(list((p/'articoli').glob('*/index.html'))),len(list((p/'rassegna').glob('rec*.html'))))
print('missing',sorted(set(re.findall(r'href="(?:https://www.coinsieme.it)?(/[^"]+?\.html)"',(p/'articoli.html').read_text()+(p/'index.html').read_text()))-{"/"+str(x.relative_to(p)) for x in p.rglob('*.html')}))
print('base',json.load(open(p.parent/'rassegna-base.json'))['artifact'])
assert set(results.values())=={404}

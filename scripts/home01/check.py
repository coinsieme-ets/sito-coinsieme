import json,urllib.parse,urllib.request,concurrent.futures,ssl,re,subprocess
from pathlib import Path
def check(url):
 try:
  with urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':'Mozilla/5.0 (compatible; COINSIEME link check)','Cache-Control':'no-cache'}),timeout=18) as r:
   b=r.read(8000000)
   assert r.status==200 and b and r.url.startswith('https:')
   if url.startswith('https://www.coinsieme.it/'):
    assert r.url.split('#')[0]==url.split('#')[0]
    if '/schede/' in url and '#' not in url: assert url.encode() in b and b'<h1>' in b and b'noindex' not in b
    if '#' in url:assert ('id="'+url.split('#')[1]+'"').encode() in b
   if 'tabella-retributiva/' in url:assert b'1.193,84' in b and b'8,30' in b
   if 'Itemid=1188' in url:assert b'431/2012' in b and b'COT-D' in b
   print('OK',url,len(b),re.findall('<title[^>]*>(.*?)</title>',b.decode(errors='ignore'),re.S|re.I)[:1][0][:80] if b'<title' in b.lower() and b'</title>' in b.lower() else b[:4].hex(),flush=True)
   return True
 except Exception as e: print('CHECK',url,type(e).__name__,str(e)[:70],flush=True);return False
links=json.loads(Path(__file__).with_name('links.json').read_text())+['https://www.coinsieme.it/sportello/#nota-ascolto','https://www.coinsieme.it/sportello/#cerca-servizio']
import sys
if sys.argv[1]=='inchiesta':
 links=links[:27]
 assert len(links)==27 and sum('/sportello/schede/' in x for x in links)==5
else:
 assert sys.argv[1]=='mobilita'
 links=links[27:]+['https://viaggiacon.atac.roma.it/?service=calcolapercorso']
with concurrent.futures.ThreadPoolExecutor(4) as pool:
 results=list(pool.map(check,links))
print('Passed',sum(results),'of',len(results))
assert all(results)

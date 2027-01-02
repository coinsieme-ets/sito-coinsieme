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
   if 'INF38612&pagina=' in url:
    from html import unescape
    t=' '.join(unescape(re.sub('<[^>]*>',' ',b.decode(errors='ignore'))).lower().split())
    for key in {'4':['chius'],'5':['250','70'],'6':['buozzi','crocco','157','70']}.get(url[-1],[]):assert key in t,key
   print('OK',url,len(b),re.findall('<title[^>]*>(.*?)</title>',b.decode(errors='ignore'),re.S|re.I)[:1][0][:80] if b'<title' in b.lower() and b'</title>' in b.lower() else b[:4].hex(),flush=True)
   return True
 except Exception as e: print('CHECK',url,type(e).__name__,str(e)[:70],flush=True);return False
import html,time
links=sorted({html.unescape(u) for p in Path(__file__).parent.glob('*.html') for u in re.findall('<a [^>]*href="(https://[^"]+)',p.read_text()) if not u.startswith('https://wa.me/')})
browser=[u for u in links if re.search('fiat.it/|bmw.it/|#cerca-servizio|^https://www[.]prenatal[.]com/store/',u)]
assert len(browser)==5 and len([u for u in browser if u.startswith("https://www.prenatal.com/store/")])==2 and len(links)>35
Path('/tmp/browser-links.json').write_text(json.dumps(browser))
def retry(u):
 for i in range(3):
  if check(u):return True
  time.sleep(2+i)
 return False
with concurrent.futures.ThreadPoolExecutor(4) as pool:
 results=list(pool.map(retry,[u for u in links if u not in browser]))
print('Passed',sum(results),'of',len(results))
assert all(results)

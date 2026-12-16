"""Read local responsive image dependencies with the standard HTML parser."""
import json,sys
from html.parser import HTMLParser
from urllib.parse import unquote,urljoin,urlsplit
class Images(HTMLParser):
 def __init__(self):super().__init__(convert_charrefs=True);self.paths=set()
 def handle_starttag(self,tag,attributes):
  if tag not in ('img','source'):return
  attrs=dict(attributes)
  if tag=='source' and not attrs.get('srcset') and not attrs.get('type','').startswith('image/'):return
  candidates=[attrs['src']] if attrs.get('src') else []
  if attrs.get('srcset'):
   candidates.extend(part.strip().split()[0] for part in attrs['srcset'].split(',') if part.strip())
  for candidate in candidates:
   if candidate.startswith('data:'):continue
   url=urlsplit(urljoin('https://www.coinsieme.it/',candidate))
   if url.scheme not in ('http','https') or url.netloc!='www.coinsieme.it':continue
   name=unquote(url.path).lstrip('/')
   if '..' in name.split('/') or '\\' in name:raise ValueError('Percorso immagine non sicuro')
   self.paths.add(name)
if __name__=='__main__':
 parser=Images();parser.feed(sys.stdin.buffer.read().decode('utf-8'));print(json.dumps(sorted(parser.paths)))

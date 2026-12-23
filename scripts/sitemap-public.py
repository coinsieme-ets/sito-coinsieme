"""Refresh only approved public URLs using the exact package, never source drafts."""
import json
from html.parser import HTMLParser
from pathlib import Path
import re
import sys
from urllib.parse import unquote, urljoin, urlsplit
import xml.etree.ElementTree as ET

ORIGIN='https://www.coinsieme.it'
NS='http://www.sitemaps.org/schemas/sitemap/0.9'
PUBLIC=['/sportello/','/rassegna/attualita/','/rassegna/notizie-utili/','/rassegna/domotica-e-innovazione/','/anteprima-sportello/','/anteprima-sportello/municipio-vi/']+[
    '/anteprima-sportello/municipio-vi/'+n+'.html'
    for n in ('caregiver','card-giver','sollievo','progetto-di-vita')]
PUBLIC += ['/sostienici/']+[u.replace('/anteprima-sportello/','/sportello/') for u in PUBLIC if u.startswith('/anteprima-sportello/')]

class Page(HTMLParser):
    def __init__(self, data):
        super().__init__(convert_charrefs=True)
        self.canonicals=[]; self.links=[]; self.blocked=False
        self.feed(data)
    def handle_starttag(self, tag, attrs):
        a=dict(attrs)
        if tag=='link' and 'canonical' in a.get('rel','').lower().split():
            self.canonicals.append(a.get('href',''))
        if tag=='a' and a.get('href'):
            self.links.append(a['href'])
        if tag=='meta' and (a.get('http-equiv','').lower()=='refresh' or
            (a.get('name','').lower() in ('robots','googlebot') and
             re.search(r'\b(?:noindex|none)\b',a.get('content',''),re.I))):
            self.blocked=True

def safe(url):
    u=urlsplit(url)
    return (u.scheme=='https' and u.netloc=='www.coinsieme.it' and not u.query and not u.fragment
            and not any(x.lower() in ('..','admin','scratch','preview','private','bozze')
                        for x in unquote(u.path).split('/'))
            and not u.path.endswith('/facsimile.html'))

def file_for(root, url):
    name=unquote(urlsplit(url).path).lstrip('/')
    p=root/name
    if not name or name.endswith('/'):
        p=p/'index.html'
    if not p.resolve().is_relative_to(root.resolve()):
        raise ValueError('Percorso fuori dal pacchetto')
    return p

def refresh(root, additions=None):
    root=Path(root)
    sitemap=root/'sitemap.xml'
    tree=ET.parse(sitemap)
    if tree.getroot().tag!='{'+NS+'}urlset':
        raise ValueError('Sitemap inattesa')
    old=[x.text for x in tree.findall('.//{'+NS+'}loc')]
    candidates=set(old)|{ORIGIN+name for name in PUBLIC}
    # Discover new articles/news only through their already-public archives.
    for name in ('index.html','articoli.html','rassegna.html'):
        f=root/name
        if not f.exists():
            continue
        for link in Page(f.read_text(encoding='utf-8')).links:
            u=urljoin(ORIGIN+'/'+name,link)
            if safe(u) and re.fullmatch(r'/(?:articoli/[a-z0-9-]+/|rassegna/(?:rec[A-Za-z0-9]{14}\.html|notizie-utili/[a-z0-9-]+\.html))',urlsplit(u).path):
                candidates.add(u)
    urls=set()
    for u in sorted(candidates):
        if not safe(u):
            continue
        f=file_for(root,u)
        if not f.is_file():
            if u in old:
                raise ValueError('Pagina sitemap mancante: '+u)
            continue
        p=Page(f.read_text(encoding='utf-8'))
        if p.blocked:
            continue
        if len(p.canonicals)!=1 or not safe(p.canonicals[0]):
            raise ValueError('Canonical assente, ambiguo o non sicuro: '+u)
        c=p.canonicals[0]
        if c!=u:
            target=file_for(root,c)
            if not target.is_file() or Page(target.read_text(encoding='utf-8')).blocked:
                raise ValueError('Canonical non pubblicabile: '+c)
        urls.add(c)
    if additions is not None:
        if len(old)!=len(set(old)) or not set(old)<=urls:
            raise ValueError('Sitemap precedente duplicata o con ritiri non autorizzati')
        requested=set()
        for name in additions:
            if not re.fullmatch(r'(?:articoli/[a-z0-9-]+/index\.html|rassegna/rec[A-Za-z0-9]{14}\.html)',name):
                raise ValueError('Percorso incrementale non ammesso')
            requested.add(ORIGIN+'/'+name.removesuffix('index.html'))
        if not requested<=urls:
            raise ValueError('Nuova destinazione non verificata')
        delta=sorted(requested-set(old))
        if delta:
            raw=sitemap.read_bytes()
            if raw.count(b'</urlset>')!=1:
                raise ValueError('Chiusura sitemap ambigua')
            insert=''.join('  <url>\n    <loc>'+u+'</loc>\n  </url>\n' for u in delta).encode()
            out=raw.replace(b'</urlset>',insert+b'</urlset>')
            if [x.text for x in ET.fromstring(out).findall('.//{'+NS+'}loc')]!=old+delta:
                raise ValueError('Modifiche fuori perimetro')
            sitemap.write_bytes(out)
        return {'added':delta,'removed':[],'deferred':sorted(urls-set(old)-requested)}
    ET.register_namespace('',NS)
    out=ET.Element('{'+NS+'}urlset')
    for u in sorted(urls):
        e=ET.SubElement(out,'{'+NS+'}url')
        ET.SubElement(e,'{'+NS+'}loc').text=u
    ET.indent(out,space='  ')
    sitemap.write_bytes(ET.tostring(out,encoding='utf-8',xml_declaration=True)+b'\n')
    return {'urls':len(urls),'added':sorted(urls-set(old)),'removed':sorted(set(old)-urls)}

if __name__=='__main__':
    print(json.dumps(refresh(sys.argv[1],sys.argv[3:] if sys.argv[2:3]==["--incremental"] else None),ensure_ascii=False))

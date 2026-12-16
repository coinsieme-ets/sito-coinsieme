"""Deterministic public SEO transformations; no network or editorial-data writes."""
import argparse
import hashlib
import html
from html.parser import HTMLParser
import json
from pathlib import Path
import re
import sys
from urllib.parse import urljoin

ORIGIN='https://www.coinsieme.it'
MARKER='<!-- COINSIEME_SEO_V2 -->'
CSS='<style id="coinsieme-seo-mobile">@media(max-width:600px){html{font-size:18px}body{font-size:1rem}body p,body li{font-size:1rem!important;line-height:1.6}body small{font-size:.875rem}input,select,button{font-size:1rem}p,li,a{overflow-wrap:anywhere;min-width:0}.navbar{gap:8px}.navbar .nav-logo{flex:1 1 0;min-width:0;gap:8px}.navbar .logo-wordmark{min-width:0}.navbar .logo-img{width:38px;height:auto;flex:0 0 38px}.navbar .logo-text{font-size:1.15rem;line-height:1.15;letter-spacing:0}.navbar .logo-sub{font-size:12px;letter-spacing:0}.navbar .nav-toggle{flex:0 0 44px;width:44px;min-width:44px;height:44px;margin-left:4px}}</style>'
MOBILE=re.compile(r'<style id="coinsieme-seo-mobile">[\s\S]*?</style>')
ALIAS='articoli/contrassegno-disabili-e-ztl-un-diritto-una-piattaforma-ancora-incompleta/index.html'
TARGET='articoli/contrassegno-disabili-e-ztl-un-diritto-nazionale-una-piattaforma-ancora-incompleta/index.html'
NAV=re.compile(r'<nav data-coinsieme-seo-resources\b[^>]*>[\s\S]*?</nav>')

def require(ok,message):
    if not ok:raise ValueError(message)

class Tags(HTMLParser):
    def __init__(self,data):
        super().__init__(convert_charrefs=True)
        self.canonicals=[];self.links=[];self.metas=[]
        self.feed(data)
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if tag=='link' and 'canonical' in a.get('rel','').lower().split():self.canonicals.append(a.get('href'))
        if tag=='a' and a.get('href'):self.links.append(a['href'])
        if tag=='meta':self.metas.append((a,self.get_starttag_text()))
    def indexable(self):
        return not any(a.get('http-equiv','').lower()=='refresh' or
            (a.get('name','').lower() in ('robots','googlebot') and re.search(r'\b(?:noindex|none)\b',a.get('content',''),re.I)) for a,_ in self.metas)

def one(pattern,data,label):
    matches=list(re.finditer(pattern,data,re.I))
    require(len(matches)==1,'Struttura non univoca: '+label)
    return matches[0]

def plan(file):
    rows=json.loads(Path(file).read_text(encoding='utf-8'))
    require(len(rows)==30 and len({r['url'] for r in rows})==30,'Coorte SEO non valida')
    for r in rows:
        require(r['url']==ORIGIN+'/'+r['path'].removesuffix('index.html'),'URL SEO non coerente')
        require(r['title'].strip() and r['description'].strip(),'Metadati vuoti')
        require('..' not in Path(r['path']).parts and not Path(r['path']).is_absolute(),'Percorso non sicuro')
    return rows

def resources(item):
    if any(w in item['url'] for w in ('cooperative','lavoro-e-inclusione')):
        return [('/anteprima-sportello/','Esplora i servizi dello Sportello'),('/articoli/roma-cooperative-sociali-di-tipo-b-pubblicato-l-elenco-capitolino/','Cooperative sociali di tipo B a Roma')]
    return [('/anteprima-sportello/','Esplora i servizi dello Sportello'),('/casa-che-si-prende-cura/','Esplora la Casa che si prende cura')]

def transform(data,item):
    head=one(r'<head\b[^>]*>([\s\S]*?)</head>',data,'head')
    parsed=Tags(head[1])
    require(parsed.canonicals==[item['url']],'Canonical SEO differente: '+item['url'])
    require(parsed.indexable(),'SEO non autorizza una pagina noindex: '+item['url'])
    title=one(r'<title\b[^>]*>[\s\S]*?</title>',head[1],'title')
    newhead=head[1][:title.start()]+'<title>'+html.escape(item['title'])+'</title>'+head[1][title.end():]
    old=[raw for a,raw in parsed.metas if a.get('name','').lower()=='description']
    require(len(old)<=1,'Description duplicata')
    tag='<meta name="description" content="'+html.escape(item['description'],quote=True)+'">'
    newhead=newhead.replace(old[0],tag,1) if old else newhead+tag
    newhead=newhead.replace(MARKER,'')+MARKER
    if item['path']=='casa-che-si-prende-cura/index.html':
        require(len(MOBILE.findall(newhead))<=1,'Stile mobile duplicato')
        newhead=MOBILE.sub('',newhead)+CSS
    result=data[:head.start(1)]+newhead+data[head.end(1):]
    # The only permitted body change is a separately marked navigation block.
    oldnav=NAV.findall(result);require(len(oldnav)<=1,'Navigazione SEO duplicata')
    if oldnav:result=result.replace(oldnav[0],'',1)
    main=one(r'<main\b[^>]*>([\s\S]*?)</main>',result,'main')
    existing={urljoin(item['url'],u).split('#')[0] for u in Tags(main[0]).links}
    links=[(u,label) for u,label in resources(item) if ORIGIN+u not in existing and ORIGIN+u!=item['url']]
    if links:
        nav='<nav data-coinsieme-seo-resources aria-label="Risorse COINSIEME correlate"><h2>Per orientarti</h2><ul>'+''.join('<li><a href="'+u+'">'+html.escape(label)+'</a></li>' for u,label in links)+'</ul></nav>'
        result=result[:main.end()-7]+nav+result[main.end()-7:]
    body=data[head.end():]
    after=result[one(r'<head\b[^>]*>[\s\S]*?</head>',result,'head').end():]
    require(NAV.sub('',body)==NAV.sub('',after),'Corpo editoriale alterato')
    return result

def mobile(data):
    head=one(r'<head\b[^>]*>([\s\S]*?)</head>',data,'homepage head')
    require(len(MOBILE.findall(head[1]))<=1,'Stile mobile duplicato')
    value=MOBILE.sub('',head[1])+CSS
    return data[:head.start(1)]+value+data[head.end(1):]

def restore(data,item):
    """For historical hash tests: undo only our exact approved SEO changes."""
    require(MARKER in data,'Marcatura SEO assente nel confronto storico')
    require(item['original_title_tag'],'Titolo storico assente')
    title=one(r'<title\b[^>]*>[\s\S]*?</title>',one(r'<head\b[^>]*>([\s\S]*?)</head>',data,'head')[1],'title')[0]
    require(title=='<title>'+html.escape(item['title'])+'</title>','Titolo SEO non approvato')
    result=data.replace(title,item['original_title_tag'],1)
    desc='<meta name="description" content="'+html.escape(item['description'],quote=True)+'">'
    require(result.count(desc)==1,'Description SEO non approvata')
    return NAV.sub('',result.replace(desc,item['original_description_tag'] or '',1).replace(MARKER,'').replace(CSS,''))

def apply(root,rows,visible=None,strict=False,static_only=False):
    root=Path(root);changed=[];checked=[];pending=[]
    for item in rows:
        is_article=item['path'].startswith('articoli/')
        if static_only and is_article:continue
        if visible is not None and is_article and item['path'].split('/')[1] not in visible:continue
        file=root/item['path']
        if not file.exists():
            if strict:raise ValueError('Priorita pubblica mancante: '+item['path'])
            continue
        before=file.read_bytes();data=before.decode('utf-8');after=transform(data,item).encode('utf-8')
        checked.append(item['path'])
        if after!=before:pending.append((file,after));changed.append(item['path'])
    if not static_only:
        file=root/'index.html'
        if file.exists():
            before=file.read_bytes();after=mobile(before.decode('utf-8')).encode('utf-8')
            if after!=before:pending.append((file,after));changed.append('index.html')
        target=root/TARGET;alias=root/ALIAS
        if target.exists() and (visible is None or TARGET.split('/')[1] in visible):
            require(Tags(target.read_text(encoding='utf-8')).canonicals==[ORIGIN+'/'+TARGET.removesuffix('index.html')],'Destinazione storica errata')
            require(Tags(target.read_text(encoding='utf-8')).indexable(),'Destinazione storica riservata')
            value='<!doctype html><html lang="it"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Contrassegno disabili e ZTL - Articolo trasferito</title><meta name="robots" content="noindex,follow"><link rel="canonical" href="'+ORIGIN+'/'+TARGET.removesuffix('index.html')+'"><meta http-equiv="refresh" content="0;url='+ORIGIN+'/'+TARGET.removesuffix('index.html')+'"></head><body data-coinsieme-seo-compat><p>L\'articolo e disponibile al suo <a href="'+ORIGIN+'/'+TARGET.removesuffix('index.html')+'">indirizzo attuale</a>.</p></body></html>'
            if alias.exists():require('data-coinsieme-seo-compat' in alias.read_text(encoding='utf-8'),'Non sovrascrivere un articolo storico reale')
            after=value.encode('utf-8')
            if not alias.exists() or alias.read_bytes()!=after:pending.append((alias,after));changed.append(ALIAS)
    for file,value in pending:
        file.parent.mkdir(parents=True,exist_ok=True);file.write_bytes(value)
    return {'checked':checked,'changed':changed}

if __name__=='__main__':
    parser=argparse.ArgumentParser();parser.add_argument('root');parser.add_argument('--config');parser.add_argument('--visible-stdin',action='store_true');parser.add_argument('--strict',action='store_true');parser.add_argument('--static',action='store_true');parser.add_argument('--restore')
    args=parser.parse_args();rows=plan(args.config or Path(args.root)/'content/seo-priorita.json')
    if args.restore:
        item=next(r for r in rows if r['path']==args.restore)
        sys.stdout.buffer.write(restore(sys.stdin.buffer.read().decode('utf-8'),item).encode('utf-8'))
    else:
        visible=set(json.load(sys.stdin)) if args.visible_stdin else None
        print(json.dumps(apply(args.root,rows,visible,args.strict,args.static),ensure_ascii=False))

from pathlib import Path
import subprocess,json,re,xml.etree.ElementTree as ET
from html import escape as e
base='https://www.coinsieme.it/sportello/schede/'
import sys
root=Path('.')
files={}
out=root/'sportello/schede'
data=json.loads(subprocess.check_output(['node','-e',"let s=require('./anteprima-sportello/app/servizi');console.log(JSON.stringify([...s.podiatry,...s.psychotherapy]))"]))
assert len(data)==len(set(x['id'] for x in data))==27
assert {x['id'] for x in data}=={"podologia-torrespaccata","podologia-finocchio","podologia-fallo","podologia-tuscolana","podologia-palocci","podologia-arcidiacono","podologia-di-vasta","podologia-zappala","podologia-prosperini","podologia-codispoti","podologia-leoni","podologia-colombo","podologia-papi","podologia-appia","podologia-cinecitta","psicoterapia-domus-salus","psicoterapia-giordano","psicoterapia-canuleio","psicoterapia-anna-paolantonio","psicoterapia-antonio-malena","psicoterapia-oriana-perna","psicoterapia-andrea-bragalone","psicoterapia-silvia-clausi","psicoterapia-catia-del-monte","psicoterapia-olga-donato","psicoterapia-vittorio-mendicino","psicoterapia-adila-salman"}
css="""*{box-sizing:border-box}body{margin:0;color:#163937;background:#f5f6ef;font:18px/1.53 system-ui;overflow-wrap:anywhere}main,header{max-width:1070px;margin:auto;padding:20px}header{display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #ccd7ce}strong{letter-spacing:.04em}b{color:#ae3b11}small,.tag{font-size:15px;font-weight:650}h1,h2{line-height:1.13;letter-spacing:-.035em}h1{font-size:clamp(32px,5vw,51px);margin:18px 0}h2{font-size:24px}a{color:#00635d;text-underline-offset:4px}a:focus-visible,summary:focus-visible{outline:4px solid #b44108;outline-offset:4px}.grid{display:grid;grid-template-columns:1.55fr 1fr;gap:20px;margin:26px 0}section,aside{border-radius:18px;background:white;padding:clamp(18px,3vw,34px);border:1px solid #d6dfd6}aside{background:#e2eee8}h2:first-child{margin-top:0}.cta{display:block;text-align:center;background:#005c55;color:white;padding:14px;border-radius:12px;font-weight:bold;text-decoration:none}.tag{color:#943711;text-transform:uppercase;letter-spacing:.09em;margin-top:30px}nav{margin-bottom:22px}summary,.row{cursor:pointer;display:block;padding:17px 4px;border-bottom:1px solid #bdcdc6;font-weight:bold}summary:before,.row:before{content:'→  ';color:#ac4116}summary:hover,.row:hover{background:#e2eee8}details[open]{background:#fff;padding:12px;border-radius:14px}footer{font-size:16px;border-top:1px solid #c6d1c7;padding:18px 0} @media(max-width:720px){.grid{display:flex;flex-direction:column}header{flex-wrap:wrap;gap:6px}main{padding:16px}body{font-size:17px}}"""
def page(title,desc,slug,body):
 return f'<!doctype html><html lang="it"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="index,follow"><title>{e(title)} | COINSIEME</title><link rel="canonical" href="{base+slug}"><meta name="description" content="{e(desc)}"><style>{css}</style></head><body><header><strong>CO<b>INSIEME</b></strong><small>Sportello · Roma Est</small></header><main>{body}</main></body></html>'
intro='<div class="tag">Roma Est / Assistenza</div><h1>Podologia, psicoterapia e consultori familiari</h1><p>Scegli uno studio o un servizio. <a href="#Consultori">Vai ai consultori familiari</a> La zona della sede può essere diversa da quella delle visite a domicilio.</p>'
index='<nav><a href="/sportello/">← Sportello COINSIEME</a></nav>'+intro
urls=[base]
for kind in ['Podologia','Psicoterapia']:
 rows=[x for x in data if x['id'].startswith(kind.lower()+'-')]
 heading=f'<h2 id="{kind}">{kind} · {len(rows)}</h2>'
 index+=heading

 for x in sorted(rows,key=lambda x:(x.get('seatMunicipio') or 'Z',x.get('surname',x['name']))):
  slug=x['id']+'/'
  assert re.fullmatch('[a-z0-9-]+/',slug) and x['status']=='presenza_documentata'
  urls.append(base+slug)
  m=x.get('seatMunicipio')
  zone=x['zone']+(' · Municipio '+m if m and 'Municipio' not in x['zone'] else '')
  title=kind+' · '+('' if 'Roma' in zone else 'Roma · ')+zone+' – '+x['name']
  assert x['description'] and x['verifiedAt'] and x['sources']
  assert all(s['url'].startswith('https://') for s in x['sources'])
  links=' · '.join(f'<a href="{e(s["url"])}">{e(s["label"])}</a>' for s in x['sources'])
  phones=x.get('phones') or []
  cta=''.join(f'<a class="cta" href="tel:{e(p["number"])}">Chiama {e(p["number"])}</a>' for p in phones) or f'<a class="cta" href="{e(x["source"])}">Apri il profilo professionale ↗</a>'
  info=''.join('<p>'+e(t)+'</p>' for t in dict.fromkeys([x['description'],x.get('declaredCoverage'),x.get('access'),x.get('availability')]) if t and (t==x['description'] or t not in x['description']))
  label=e(zone+' — '+x['name'])
  body=f"""<div class="tag">{kind} / {e(x['providerType'])}</div><h1>{e(x['name'])}</h1><strong>{e(zone)}</strong><div class="grid"><section><h2>{e(' · '.join(x['services']))}</h2>{info}</section><aside><h2>Contatti</h2>{cta}<p>{e(x.get('address') or '')}</p>Prima di spostarti, verifica disponibilità, costi e accessibilità.</aside></div><footer>Ultima verifica in catalogo · {'.'.join(reversed(x['verifiedAt'].split('-')))}<p>{links}</p><a href="https://www.coinsieme.it/sportello/">Vai allo Sportello COINSIEME</a></footer>"""
  folder=out/slug
  files[str(folder/'index.html')]=(page(title,x['name']+' · '+x['description'],slug,f'<nav><a href="../#{kind}">← Tutti i servizi</a></nav>'+body))
  index+=f'<a class="row" href="{slug}">{label}</a>'
# Il catalogo territoriale fornisce già i due recapiti del V.
# I quattro record VI/VII sono limitati alle pagine autonome.
territory=json.loads(subprocess.check_output([
 'node','-e',"console.log(JSON.stringify(require('./anteprima-sportello/app/territorio')))"
]))
clinics=[]
for key in ('condottieri','spencer'):
 record,=[x for x in territory if x['id']=='territorio-consultorio-'+key]
 assert record['entity']=='ASL Roma 2'
 phone,=record['phones']
 clinics.append((record['id'],'V',record['address'].removesuffix(', Roma'),phone['number']))
extra=[
 ('vi-consultorio-cambellotti','VI','Via Duilio Cambellotti 7','0641436130'),
 ('vi-consultorio-canapiglie','VI','Via delle Canapiglie 88','0641436121'),
 ('vii-consultorio-monza','VII','Via Monza 2','0651006518'),
 ('vii-consultorio-rizzieri','VII','Viale Bruno Rizzieri 226','0641434012'),
]
assert not {x[0] for x in extra}.intersection(x['id'] for x in territory)
clinics.extend(extra)
source='https://www.aslroma2.it/index.php/consultori-familiari'
index+='<h2 id="Consultori">Consultori familiari · 6</h2>'
for key,municipality,address,number in clinics:
 assert re.fullmatch('[a-z-]+',key) and re.fullmatch('06[0-9]{8}',number)
 slug=key+'/'
 assert base+slug not in urls
 urls.append(base+slug)
 name='Consultorio familiare · '+address
 index+=f'<a class="row" href="{slug}">Municipio {municipality} — {e(name)}</a>'
 display=f'{number[:2]} {number[2:6]} {number[6:]}'
 content=(
  '<nav><a href="../#Consultori">← Tutti i consultori</a></nav>'
  f'<div class="tag">ASL Roma 2 · Municipio {municipality}</div><h1>{e(name)}</h1>'
  f'<p>Roma · Municipio {municipality}</p><a class="row" href="tel:+39{number}">Chiama {display}</a>'
  '<h2>Prima di andare</h2><p>Accoglienza dalle 12:15 alle 13:15. Chiedi quali prestazioni sono disponibili '
  'nella sede, in quali giorni e se occorre un appuntamento.</p>'
  '<p>Verifica gli eventuali documenti richiesti e l’accessibilità dell’ingresso.</p>'
  f'<a href="{source}">Consultori familiari · ASL Roma 2</a><p>Verifica documentale del 28 dicembre 2026</p>'
 )
 files[str(out/slug/'index.html')]=page(
  f'{name} · Roma {municipality}',name+', Roma. Telefono e accoglienza del consultorio ASL Roma 2.',slug,content)
assert len(urls)==len(set(urls))==34
files[str(out/'index.html')]=(page('Podologia, psicoterapia e consultori familiari a Roma Est','Studi e servizi a Roma Est, contatti e modalità di accesso.','',index))
files[str(root/'sitemap-sportello.xml')]=('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+''.join('<url><loc>'+u+'</loc></url>' for u in urls)+'</urlset>')
print(json.dumps(files))

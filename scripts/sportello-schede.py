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
intro='<div class="tag">Roma Est / Assistenza</div><h1>Sportello · Servizi, salute e nidi</h1><p>Scegli uno studio o un servizio. <a href="#Consultori">Vai ai consultori familiari</a> La zona della sede può essere diversa da quella delle visite a domicilio.</p>'
intro+='<nav aria-label="Nidi per zona">'+ ' · '.join(f'<a href="#zona{z}">Nidi Municipio {z}</a>' for z in json.loads(Path('scripts/nidi-approvati.json').read_text()))+'</nav>'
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
approved=json.loads(Path('scripts/nidi-approvati.json').read_text())
catalog=json.loads(Path('anteprima-sportello/app/nidi-data.js').read_text().split('=',1)[1].strip().rstrip(';'))
records={r['id']:r for r in catalog}
assert len(records)==len(catalog)
index+='<section id="nidi"><h2>Nidi della rete capitolina 2026/27</h2><p>Verifica con il Municipio le modalità di accesso. La presenza in elenco non garantisce posti.</p>'
index+='''<label hidden id="cerca">Cerca per nome o via <input type="search" style="font:inherit;max-width:95%;padding:.5em"></label><p role="status"></p>'''
labels={'CAPITOLINA':'Nido capitolino','CAPITOLINA IN APPALTO':'Nido capitolino in appalto','PRIVATA':'Gestione privata nella rete capitolina','PRIVATA IN PROGETTO DI FINANZA':'Gestione privata in progetto di finanza'}
for zone,group in approved.items():
 index+=f'<h3 id="zona{zone}">Nidi · Municipio {zone}</h3>'
 for key,options in group.items():
  r=records[key]
  assert r['municipio']==zone and key.startswith('nido-'+zone.lower()+'-')
  slug=key+'/'
  urls.append(base+slug)
  name,address=r['name'],r['address']
  index+=f'<a class="row" href="{slug}">{e(name)} · {e(address)}</a>'
  content=f'<nav><a href="../#zona{zone}">← Nidi del Municipio {zone}</a></nav><div class="tag">{labels[r["management"]]}</div><h1>{e(name)} · Municipio {zone}</h1><p>{e(address)}, Roma</p>'
  content+=f'<p>Fascia educativa indicata nel prospetto 2026/27 · <strong>{e(r["hours"])}</strong>. Verifica calendario e orario effettivo con la sede.</p>'
  if options.get('nota'): content+='<p><strong>'+e(options['nota'])+'</strong></p>'
  content+='<p>Per i posti della rete segui il bando di Roma Capitale. '
  if r['management'].startswith('PRIVATA'): content+='Chiedi se la proposta riguarda un posto convenzionato o un contratto privato con retta distinta. '
  content+='Iscrizioni ordinarie chiuse. Chiedi al Municipio se sono previste altre finestre.</p>'
  digits=re.sub(r'\D','',r['phone'])
  split=options.get('split',len(digits))
  for number in filter(None,[digits[:split],digits[split:]]):
   assert re.fullmatch(r'(06|3)\d{6,10}',number)
   content+=f'<a class="row" href="tel:+39{number}">Telefono da elenco · {number}</a>'
  content+='<p>Prima della visita chiedi conferma di ingresso, posti, costi, accessibilità e supporto educativo. Nessuna disponibilità garantita.</p>'
  assert r['source'].startswith('https://www.comune.roma.it/') and r['source'].endswith('#page='+str(r['page']))
  content+=f'<a class="row" href="{e(r["source"])}">Prospetto comunale · pagina {r["page"]}</a><a class="row" href="https://www.comune.roma.it/web/it/scheda-servizi.page?contentId=INF40142">Aggiornamenti di Roma Capitale</a>'
  files[str(out/slug/'index.html')]=page(f'Nido {name} · Roma {zone}',f'{name}, {address}, Municipio {zone}. Telefono e fascia educativa della rete capitolina 2026/27.',slug,content)
index+='''</section><script>
const label=document.querySelector('#cerca'),field=label.querySelector('input');
label.hidden=false;
field.addEventListener('input',()=>{
 let count=0;
 for(const row of document.querySelectorAll('#nidi .row')){
  row.hidden=!row.textContent.toLowerCase().includes(field.value.trim().toLowerCase());
  row.style.display=row.hidden?'none':'';
  if(!row.hidden)count++;
 }
 document.querySelector('#nidi [role=status]').textContent='Nidi trovati: '+count;
});
</script>'''
from hashlib import sha256
groups=json.loads(Path('content/sportello/servizi-verificati.json').read_text())
jump='<nav aria-label="Servizi per argomento">'+ ' · '.join(f'<a href="#{k}">{e(v["label"])}</a>' for k,v in groups.items())+'</nav>'
index=index.replace('<h2 id="Podologia">',jump+'<h2 id="Podologia">',1)
assert jump in index
for key,group in groups.items():
 assert re.fullmatch('[a-z-]+',key)
 index+=f'<h2 id="{key}">{e(group["label"])}</h2>'
 if key=='dipendenze':
  index+='''<p>SerD e SerT · Tossicodipendenze, alcol e gioco d’azzardo. Scegli il Municipio di residenza.</p><label hidden id="filtro-serd">Filtra per zona o servizio, senza dati personali <input autocomplete="off" style="font:inherit;max-width:95%" type="text" placeholder="Es. ludopatia o Roma VI"></label><p id="esito-serd" role="status"></p>'''
 for id_,item in group['cards'].items():
  assert re.fullmatch('[a-z0-9-]+',id_) and item['phones'] and item['sources'] and item['steps']
  slug=id_+'/'
  name,zone=item['name'],item['zone']
  urls.append(base+slug)
  index+=f'<a class="row" href="{slug}">{e(zone)} — {e(name)}</a>'
  body=f'<nav><a href="../#{key}">← {e(group["label"])}</a></nav><div class="tag">{e(zone)}</div><h1>{e(name)}</h1>'
  body+=''.join('<p>'+e(t)+'</p>' for t in item['steps'])
  if key=='dipendenze':
   local,green,general=item['phones']
   assert re.fullmatch(r'\+3906[0-9]{8}',local) and green=='800558822' and general=='800940789'
   number=f'{local[3:5]} {local[5:9]} {local[9:]}'
   body+=f'''<a class="cta" href="tel:{local}">Chiama il SerD · {number}</a>
   <h2>Orientamento per droghe e alcol</h2>
   <p>Il Numero Verde Nazionale Dipendenze dell’ISS è gratuito e anonimo. Risponde dal lunedì al venerdì tra le 10 e le 19:30, con fasce diverse a seconda del tipo di dipendenza.</p>
   <a class="cta" href="tel:{general}">Numero Verde Dipendenze · 800 940 789</a>
   <section id="gioco" tabindex="-1" style="background:#fff3d9;border-left:5px solid #a34410;padding:1em;margin:1em 0;scroll-margin-top:1em">
   <h2>Aiuto per il gioco d’azzardo (ludopatia)</h2>
   <p>Se il gioco crea difficoltà a te o a un familiare, l’ambulatorio dedicato della ASL offre sostegno anche ai familiari. Per prenotare telefona al SerD del Municipio in cui risiedi.</p>
   <a class="cta" href="tel:{local}">Prenota per telefono · {number}</a>
   <p>Per parlare con qualcuno in modo gratuito e anonimo, chiama il Telefono Verde nazionale dell’Istituto Superiore di Sanità, dal lunedì al venerdì dalle 10 alle 16.</p>
   <a class="cta" href="tel:{green}">Telefono Verde ISS · 800 558822</a></section>
   <p>Email del SerD per informazioni generali: {e(item["email"])}. Non inviare dati sanitari o documenti a COINSIEME.</p>'''
  else:
   for pos,number in enumerate(item['phones']):
    assert re.fullmatch(r'(?:\+39)?[0-9]{5,12}',number)
    prefix='Chiama' if 'phoneLabels' not in item else 'Chiama · '+e(item['phoneLabels'][pos])
    body+=f'<a class="cta" href="tel:{number}">{prefix} {number.removeprefix("+39")}</a>'
   if 'other' in item:
    other=item['other']
    related=next(g['cards'][other] for g in groups.values() if other in g['cards'])
    assert related['other']==id_
    body+=f'<p>Ti serve un altro percorso? <a href="../{e(other)}/">{e(related["name"])}</a></p>'
  body+='<p>Prima di spostarti verifica disponibilità, eventuali costi e accessibilità.</p><footer>Verifica documentale · 29 dicembre 2026'
  for src in item['sources']:
   assert src.startswith('https://')
   body+=f'<p><a href="{e(src)}">Fonte · {e(src.split("/")[2])}</a></p>'
  body+='</footer>'
  files[str(out/slug/'index.html')]=page(name+' · '+zone,name+' · '+zone+'. '+item['steps'][0],slug,body)
index+='''<script>
(()=>{
 const label=document.getElementById('filtro-serd'),field=label.querySelector('input');
 const rows=[...document.querySelectorAll('a.row[href^="serd-"]')];
 const norm=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,' ').trim().split(/ +/);
 label.hidden=false;
 field.addEventListener('input',()=>{
 let n=0;
 for(const row of rows){
 const words=norm(row.textContent+' dipendenze ludopatia sert tossicodipendenze');
 const show=norm(field.value).every(w=>!w||words.includes(w));
 row.style.display=show?'':'none';if(show)n++;
 }
 document.getElementById('esito-serd').textContent='Sedi trovate: '+n;
 });
})();
</script>'''
assert len(urls)==len(set(urls))==34+sum(map(len,approved.values()))+sum(len(g['cards']) for g in groups.values())


files[str(out/'index.html')]=(page('Sportello · Servizi, salute e nidi a Roma Est','Studi e servizi a Roma Est, contatti e modalità di accesso.','',index))
files[str(root/'sitemap-sportello.xml')]=('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+''.join('<url><loc>'+u+'</loc></url>' for u in urls)+'</urlset>')
print(json.dumps(files))

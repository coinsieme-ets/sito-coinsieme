'use strict';
const fs=require('fs'),path=require('path'),assert=require('node:assert/strict');
const asset=n=>fs.readFileSync(path.join(__dirname,n),'utf8');
const nav=asset('nav.html'),sheet='<link rel="stylesheet" href="/assets/lotti02/menu.css">';
const story='/articoli/badante-o-casa-di-riposo/',series='/scelte-difficili/';
const go=(url,text)=>'<a class="pvjump" href="'+url+'">'+text+'</a>';
function menu(s){
 if(s.includes(sheet))return s;
 const header=/<header class="site-header"[^>]*>[\s\S]*?<\/header>/;
 return (header.test(s)?s.replace(header,nav):s.replace(/<body\b[^>]*>/,'$&'+nav))
 .replace('</head>',sheet+'</head>').replace(/2026 Fondazione COINSIEME/g,'2027 Fondazione COINSIEME');
}
function sport(s){
 if(s.includes(sheet))return s;
 const section=/<aside class="regionale">[^]*?(<section id="vi-buoni-lazio-2027"[^]*?<\/section>)\s*<\/aside>/;
 const old=s.match(section);assert(old&&old[1].includes('2026-12-30T12:00:00+01:00'));
 const past=old[1].replace('Paghi l’assistenza a un familiare? Buoni servizio Lazio 2027','Buoni servizio Lazio 2027 · Domande chiuse il 30 dicembre 2026');
 return menu(s.replace(section,'').replace('</main>',()=>'<details id="storico-avvisi"><summary>Archivio degli avvisi scaduti</summary>'+past+'</details></main>').replace(/<script src="\/sportello\/app\/navigazione.js"[^>]*><\/script>/,''));
}
function apply(root){
 const file=n=>path.join(root,n),exists=n=>fs.existsSync(file(n)),get=n=>fs.readFileSync(file(n),'utf8');
 function put(n,s){fs.mkdirSync(path.dirname(file(n)),{recursive:true});fs.writeFileSync(file(n),s)}
 if(!exists('index.html')||!get('index.html').includes('id="four"'))return;
 for(const n of ['menu.css','ricerca.js'])put('assets/lotti02/'+n,asset(n));
 const home=get('index.html');
 if(!home.includes(sheet)){
  const block=home.match(/<div class="container community-search">[\s\S]*?<\/details>\s*<\/div>/);
  assert(block&&block[0].includes('site-search-input'));
  const search=block[0].replace('container community-search','container community-search pv-search').replace(/<summary>[^<]+<\/summary>/,'<summary>Cerca notizie, servizi e inchieste</summary>');
  let h=menu(home.replace(block[0],'')).replace(nav,()=>nav+search)
   .replace('</head>','<script defer src="/assets/lotti02/ricerca.js"></script></head>');
  const four=fs.readFileSync(path.join(__dirname,'../home01/four.html'),'utf8').trim();
  assert(h.includes(four));h=h.replace(four,()=>four+go(series,'Scelte difficili · Tutte le puntate →'));
  put('index.html',h);
 }
 if(exists('articoli.html')&&!get('articoli.html').includes(sheet)){
  let s=menu(get('articoli.html')).replace(/<p class="container">Scelte difficili · <a [^>]+>Badante o casa di riposo\?<\/a><\/p>/,go(series,'Scelte difficili · Vai alla rubrica →'));
  const count=(s.match(/<a href="\/articoli\/[^"]+\/" class="archivio-card archivio-card-link"[^>]*data-title="/g)||[]).length;
  const card='<a href="'+story+'" class="archivio-card archivio-card-link" data-title="scelte difficili badante o casa di riposo?" data-rubrica="Scelte difficili"><div class="archivio-card-content"><div class="archivio-card-meta">Scelte difficili · 01</div><h2 class="archivio-card-title">Badante o casa di riposo?</h2><p>Leggi l’inchiesta →</p></div></a>';
  s=s.replace(/<select id="archivio-rubrica"[^>]*>[\s\S]*?<\/select>/,x=>x.replace('</select>','<option value="Scelte difficili">Scelte difficili</option></select>'))
   .replace(/<div class="archivio-grid" id="archivio-results">/,'$&'+card)
   .replace('<span id="archivio-stats-count">'+count+'</span>','<span id="archivio-stats-count">'+(count+1)+'</span>');
  assert(s.includes(card)&&s.split('href="'+story+'"').length===2&&s.includes('value="Scelte difficili"')&&s.includes('id="archivio-stats-count">'+(count+1)+'</span>'));
  put('articoli.html',s);
 }
 const page=story.slice(1)+'index.html';
 if(exists(page)&&!get(page).includes(sheet))put(page,menu(get(page)).replace(nav,()=>nav+go(series,'← Scelte difficili · Tutte le puntate')));
 for(const n of ['rassegna.html','rassegna/attualita/index.html','rassegna/notizie-utili/index.html','rassegna/domotica-e-innovazione/index.html'])if(exists(n))put(n,menu(get(n)));
 if(exists('sportello/index.html'))put('sportello/index.html',sport(get('sportello/index.html')));
 put('scelte-difficili/index.html',menu('<!doctype html><html lang="it"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Scelte difficili · Le inchieste di COINSIEME</title><link rel="canonical" href="https://www.coinsieme.it/scelte-difficili/"></head><body>'+asset('rubrica.html')+'</body></html>'));
 if(exists('sitemap.xml')&&!get('sitemap.xml').includes('https://www.coinsieme.it/scelte-difficili/'))put('sitemap.xml',get('sitemap.xml').replace('</urlset>','<url><loc>https://www.coinsieme.it/scelte-difficili/</loc></url>\n</urlset>'));
 for(const [old,to] of Object.entries(require('./aliases.json'))){
  if(!exists(to.slice(1)+'index.html'))continue;
  const redirect='<!doctype html><html lang="it"><head><meta charset="utf-8"><title>Pagina trasferita · COINSIEME</title><link rel="canonical" href="https://www.coinsieme.it'+to+'"><meta http-equiv="refresh" content="0;url='+to+'"></head><body><a href="'+to+'">Apri la pagina aggiornata</a></body></html>';
  assert(!exists(old.slice(1))||get(old.slice(1))===redirect);
  put(old.slice(1),redirect);
 }
}
module.exports={apply,sport};
if(require.main===module)apply(process.argv[2]);

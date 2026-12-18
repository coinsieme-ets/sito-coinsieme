(() => {
  'use strict';
  const el=(tag,text)=>{const n=document.createElement(tag);if(text)n.textContent=text;return n;};
  const link=(text,url)=>{const a=el('a',text);a.href=url;return a;};
  const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  const official='https://www.comune.roma.it/web/it/scheda-servizi.page?contentId=';
  const notice='https://www.comune.roma.it/web-resources/cms/documents/AVVISO_PUBBLICO_2026.27_Iscrizioni_Servizi_educativi.pdf';
  const main=document.querySelector('main');
  const panel=el('section');panel.id='cerca-servizio';panel.className='family-preview';
  panel.append(el('h2','Di quale servizio hai bisogno?'));
  const form=el('form');form.setAttribute('role','search');
  const label=el('label','Cerca un servizio, un nome o una zona');const query=el('input');query.type='search';query.id='cerca-tutti';query.placeholder='Asilo nido, badante, trasporto…';label.htmlFor=query.id;
  const submit=el('button','Cerca');submit.type='submit';form.append(label,query,submit);
  const status=el('p');status.setAttribute('role','status');
  const results=el('div');results.className='family-results';
  panel.append(form,status,results,link('Bambini e famiglie: nidi nei Municipi V, VI e VII','#bambini-famiglie'));
  const welcome=main.querySelector('.sp-home-lead')||main.querySelector('.coinsieme-welcome-audio');
  if(welcome)welcome.after(panel);else main.prepend(panel);
  const family=el('section');family.id='bambini-famiglie';family.className='family-preview';
  const familyParent=el('p');familyParent.append(link('Famiglia e quartieri','#famiglia-quartieri'),document.createTextNode(' › Bambini e famiglie'));
  family.append(familyParent,el('h2','Un nido vicino a casa'),el('p','Nidi capitolini e privati della rete capitolina nei Municipi V, VI e VII. Anno educativo 2026/27.'));
  const intro=el('div');intro.className='family-answers';
  for(const [h,p] of [
    ['Quanto costa?','La quota dipende da ISEE del minore e fascia oraria. Stesse quote per posti della rete a gestione diretta e indiretta. Per 8:00–16:30: 0 euro/mese fino a 5.000 euro ISEE; 100 euro da 10.000,01 a 15.000; 285 euro da 25.000,01 a 30.000; 518 euro oltre 50.000,01. Sono esempi della tabella, non preventivi personali.'],
    ['Posso fare domanda adesso?','La finestra ordinaria 2026/27 era 24 febbraio–30 marzo 2026 ed è chiusa. Per domande fuori termine, età ammessa e posti attuali contatta il Municipio: non sono verificati in tempo reale.'],
    ['Quali requisiti servono?','Nel bando ordinario 2026/27: nascita dal 1 gennaio 2024 al 31 maggio 2026, regolarità vaccinale e condizioni di residenza o domicilio previste dal bando. I casi particolari e le iscrizioni fuori termine richiedono verifica con l’ufficio. Non è sufficiente abitare vicino alla sede.'],
    ['Quali orari?','Ogni scheda riporta la fascia del prospetto ufficiale dell’11 agosto 2026: non è l’orario di ricevimento dell’ufficio. Turni effettivi, calendario, ambientamento, eventuali trasferimenti e chiusure sono da confermare prima dell’iscrizione.']
  ]){const item=el('div');item.append(el('h3',h),el('p',p));intro.append(item);}
  family.append(intro);
  const more=el('details');more.append(el('summary','Tariffe, agevolazioni e documenti'));
  more.append(el('p','Per la quota agevolata il bando richiede dichiarazione ISEE e autorizzazione al recupero INPS nella domanda; altrimenti si applica la quota massima. Esenzioni e riduzioni previste vanno verificate con l’ufficio. Bonus INPS distinto dalla retta comunale. Spese aggiuntive, se richieste, da chiarire prima dell’accettazione; qui non sono attestate.'),link('Calcola la quota sul simulatore di Roma Capitale',official+'INF80749'),el('br'),link('Bando completo: requisiti, inclusione e tariffe (PDF)',notice));family.append(more);
  const controls=el('div');controls.className='family-controls';
  const muni=el('select');muni.id='nidi-municipio';const ml=el('label','Municipio');ml.htmlFor=muni.id;
  for(const [v,t] of [['','Tutti: V, VI e VII'],['V','Municipio V'],['VI','Municipio VI'],['VII','Municipio VII']]){const o=el('option',t);o.value=v;muni.append(o);}
  const kind=el('select');kind.id='nidi-gestione';const kl=el('label','Gestione');kl.htmlFor=kind.id;
  for(const [v,t] of [['','Tutte le gestioni'],['CAPITOLINA','Capitolina'],['PRIVATA','Privata nella rete capitolina']]){const o=el('option',t);o.value=v;kind.append(o);}
  const name=el('input');name.id='nidi-nome';name.type='search';const nl=el('label','Nome del nido o indirizzo');nl.htmlFor=name.id;
  controls.append(ml,muni,kl,kind,nl,name);family.append(controls);
  const count=el('p');count.setAttribute('role','status');const list=el('div');list.className='family-list';family.append(count,list);
  const contacts=el('details');contacts.append(el('summary','Chi contattare nei tre Municipi'));
  for(const [m,email,src] of [['V','asilinido.mun05@comune.roma.it','https://www.comune.roma.it/web/it/informazione-di-servizio.page?contentId=IDS1685129'],['VI','gestioneasilinido.mun06@comune.roma.it','https://www.comune.roma.it/web/it/municipio-vi-uffici-e-contatti.page?contentId=UFF1134330'],['VII','ufficionidi.mun07@comune.roma.it','https://www.comune.roma.it/web/it/informazione-di-servizio.page?contentId=IDS1627945']]){const p=el('p','Municipio '+m+': ');p.append(link(email,'mailto:'+email),el('br'),link('Recapiti e aggiornamenti ufficiali',src));contacts.append(p);}
  contacts.append(el('p','Municipio VII: il vecchio indirizzo gestione0-6 non è più attivo secondo l’avviso del 6 agosto 2026. Orari e accesso agli uffici da verificare nei collegamenti ufficiali.'));family.append(contacts);
  family.append(el('p','Fonti consultate il 17 dicembre 2026. Censimento delle 115 voci nido nel prospetto ufficiale: 33 nel V, 41 nel VI, 41 nel VII. Non comprende sezioni ponte e spazi gioco. Non è un elenco di posti oggi disponibili.'),link('Elenco ufficiale e aggiornamenti Roma Capitale',official+'INF40142'));
  family.append(el('br'),link('Torna a Famiglia e quartieri','#famiglia-quartieri'));
  panel.after(family);
  function card(r){const d=el('details');d.id=r.id;const s=el('summary');s.append(el('strong',r.name),el('span','Municipio '+r.municipio+' · '+(r.management==='CAPITOLINA'?'Capitolina':r.management==='PRIVATA'?'Privata nella rete capitolina':r.management.toLowerCase())));d.append(s);
    for(const [h,t] of [['Sede',r.address+', Roma'],['Orario da prospetto',r.hours+' · variazioni da confermare'],['Retta','Quota comunale per ISEE e fascia scelta; importo personale da confermare con il simulatore e l’ufficio. Non è una tariffa privata di accesso diretto.'],['Requisiti','Regole del bando 2026/27 e fascia di età della struttura; verifica domanda fuori termine e disponibilità con il Municipio.'],['Telefono da prospetto',r.phone],['Da confermare','Posti attuali, calendario, eventuali costi extra, accessibilità fisica e modalità di inclusione personalizzata.']]){const p=el('p');p.append(el('strong',h+': '),document.createTextNode(t));d.append(p);}
    if(r.municipio==='VII'&&r.name.includes('GERMOGLIO'))d.append(el('p','Nota del prospetto: Germoglio Verde riservato a bambini con 13 mesi compiuti entro il 31 agosto 2026; età inferiori non accettate.'));
    if(r.name.includes('GREGNA'))d.append(el('p','Nota del prospetto: per il micronido Gregna di Sant’Andrea non è consentito l’accesso al bonus regionale e-family. Verifica applicabilità attuale con l’ufficio.'));
    if(r.municipio==='V'&&r.name.includes('ALBERO AZZURRO'))d.append(el('p','Nota del prospetto: capienza ridotta per lavori straordinari; attivazione dei posti subordinata al completamento dei lavori. Stato attuale da confermare.'));
    if(r.municipio==='VII'&&['MELODILLA','POLLICINO'].includes(r.name))d.append(el('p','Nota del prospetto: alcuni posti sono assegnabili solo fino alle 14:30 per ragioni logistiche, dopo l’esaurimento dei posti a tempo pieno. Verifica la fascia del posto effettivamente assegnato.'));
    d.append(link('Verifica sede e orario nella fonte · pagina '+r.page,r.source));return d;}
  let data=[];
  function render(){const q=norm(name.value).trim();const found=data.filter(r=>(!muni.value||muni.value===r.municipio)&&(!kind.value||r.management.startsWith(kind.value))&&(!q||norm(r.name+' '+r.address).includes(q)));list.replaceChildren(...found.map(card));count.textContent=found.length+' nidi nel prospetto consultato';if(!found.length)list.append(el('p','Nessun nido corrisponde a questi filtri. Prova un altro nome o tutti i Municipi.'));}
  [muni,kind,name].forEach(n=>n.addEventListener(n===name?'input':'change',render));
  function search(){results.replaceChildren();let q=norm(query.value).trim();if(!q){status.textContent='';return;}
    if(/asilo|asili|nido|nidi|bambin|infanzia/.test(q))q='nidi';
    const matches=[];const seen=new Set();
    function add(title,text,url,category){const key=norm(title)+'|'+String(url||category||'');if(seen.has(key))return;seen.add(key);matches.push({title,text,url,category});}
    if(q==='nidi')add('Nidi comunali e della rete capitolina','Bambini e famiglie · Municipi V, VI e VII','#bambini-famiglie');
    for(const r of data)if(q==='nidi'||q.split(/\s+/).every(t=>norm(r.name+' '+r.address+' municipio '+r.municipio).includes(t)))add(r.name,'Municipio '+r.municipio+' · '+r.address,'#'+r.id);
    const visited=new WeakSet();function walk(value){if(!value||typeof value!=='object'||visited.has(value))return;visited.add(value);
      const title=value.name||value.title;const text=[value.description,value.text,value.address,value.zone,value.municipio].filter(v=>typeof v==='string').join(' ');
      if(title&&typeof title==='string'&&q!=='nidi'&&q.split(/\s+/).every(t=>norm(title+' '+text).includes(t)))add(title,text,value.link||value.source||value.url,value.category||value.id);
      for(const v of Object.values(value))if(v&&typeof v==='object')walk(v);
    }
    for(const [key,val] of Object.entries(window))if(key.startsWith('Sportello')&&val&&typeof val==='object')walk(val);
    status.textContent=matches.length+' risultati. Nessuna categoria necessaria.';
    for(const r of matches.slice(0,40)){const a=el('article');a.append(el('h3',r.title),el('p',r.text.slice(0,240)));const checkbox=document.getElementById('servizio-'+r.category);
      if(checkbox){const b=el('button','Apri il percorso nello Sportello');b.type='button';b.onclick=()=>{checkbox.checked=true;checkbox.dispatchEvent(new Event('change',{bubbles:true}));document.getElementById('esplora-servizi').scrollIntoView();checkbox.focus();};a.append(b);}
      else if(typeof r.url==='string'&&/^(https:\/\/|\/|#)/.test(r.url))a.append(link('Apri la scheda o la fonte',r.url));
      results.append(a);}
    if(matches.length>40)results.append(el('p','Mostrati i primi 40 risultati: aggiungi nome o indirizzo per restringere la ricerca.'));
    if(!matches.length)results.append(el('p','Nessun risultato. Prova una parola più semplice oppure esplora le categorie.'));
  }
  form.addEventListener('submit',e=>{e.preventDefault();search();});
  results.addEventListener('click',e=>{const a=e.target.closest('a');if(a?.hash.startsWith('#nido-')){const d=document.getElementById(a.hash.slice(1));if(d)d.open=true;}});
  if(Array.isArray(window.SportelloNidiPreview)){data=window.SportelloNidiPreview;render();}else count.textContent='Elenco non disponibile. Consulta la fonte ufficiale.';
  function route(){const hash=location.hash;family.hidden=!(hash==='#bambini-famiglie'||hash.startsWith('#nido-'));
    if(hash==='#famiglia-quartieri'){const category=document.getElementById('servizio-vicinato');if(category){category.checked=true;category.dispatchEvent(new Event('change',{bubbles:true}));category.scrollIntoView({block:'center'});category.focus();}}
    if(hash.startsWith('#nido-')){muni.value='';kind.value='';name.value='';render();const item=document.getElementById(hash.slice(1));if(item){item.open=true;item.scrollIntoView();}}
  }
  window.addEventListener('hashchange',route);route();
})();

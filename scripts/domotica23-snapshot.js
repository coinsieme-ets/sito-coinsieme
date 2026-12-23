'use strict';
const fs=require('node:fs');
const launch=[{"recordId":"rechyWHOnxcOEpr1W","expected":{"id":"hdblog-680956-google-home-gemini","categoria":"Domotica & Tecnologia","sezione":"domotica_innovazione","data_fonte":"2026-12-22","titolo_originale":"Google Home, con Gemini si creano le automazioni conversando","titolo_editoriale":"Google Home: con Gemini le automazioni si impostano conversando","fonte":"HDblog","url_fonte":"https://www.hdblog.it/google/articoli/n680956/google-home-gemini-automazioni-conversazionali/","sintesi_editoriale":"Nell’app Google Home, Gemini permette di descrivere a parole una routine e poi modificarla rispondendo alle domande di «Chiedi a Home». Per esempio, puoi chiedere di accendere una luce compatibile a un orario preciso e poi cambiare l’orario senza rifare tutto da capo. La funzione richiede Google Home Premium ed è in distribuzione graduale: prima di abbonarti verifica che sia disponibile nell’app per la tua casa. Controlla che la routine funzioni prima di farci affidamento.","stato":"approvata","posizione_sito":"solo_rassegna"}},{"recordId":"recXUxZBgQeUfMBo3","expected":{"id":"immobiliare-609841-cyber-resilience-act-domotica","categoria":"Domotica & Tecnologia","sezione":"domotica_innovazione","data_fonte":"2026-12-22","titolo_originale":"Videocitofoni e termostati smart: cosa cambia dal 2027","titolo_editoriale":"Videocitofoni e termostati smart: dal 2027 sarà più chiaro fino a quando saranno aggiornati","fonte":"Immobiliare.it News","url_fonte":"https://www.immobiliare.it/news/progettare-casa/smart-home-e-domotica/videocitofoni-e-termostati-smart-cosa-cambia-dal-2027-609841/","sintesi_editoriale":"Dall’11 dicembre 2027 si applicheranno in via generale le nuove regole europee sulla sicurezza dei prodotti digitali. Per dispositivi coperti dal regolamento, come videocitofoni Wi-Fi e termostati connessi, al momento dell’acquisto il produttore dovrà rendere visibili almeno il mese e l’anno in cui termina il supporto di sicurezza. Di norma il periodo è di almeno cinque anni, salvo prodotti con una vita d’uso prevista più breve. La nuova regola non estende automaticamente il supporto dei dispositivi già sul mercato.","stato":"approvata","posizione_sito":"solo_rassegna"}}];
const {createApi}=require('./publish-segnalazioni');
async function main(){
 const raw=createApi(process.env.AIRTABLE_PERSONAL_ACCESS_TOKEN||'');
 const targets=new Set(launch.map(x=>x.recordId));
 const readonly=async(p,m='GET',body)=>{if(m!=='GET')throw Error('Collaudo: scrittura Airtable vietata');return raw(p,m,body);};
 for(const entry of launch){
  const expected=entry.expected;const record=await readonly('tblonsfQ2mnaelCAn/'+entry.recordId),f=record.fields;
  if(Object.keys(expected).some(k=>f[k]!==expected[k])||f.data_pubblicazione||require('./home-feature').todayRome()!=='2026-12-23')throw Error('Dati o data Domotica cambiati');
 }
 const editorial=require('./articles-editorial'),records=[];let offset;
 do{const page=await readonly(editorial.TABLE+'?pageSize=100'+(offset?'&offset='+encodeURIComponent(offset):''));records.push(...page.records);offset=page.offset;}while(offset);
 require('./editorial-calendar').cachePrivate(records);
 const snapshot={generatedAt:new Date().toISOString(),articles:{}};
 for(const a of editorial.inventory()){
  const matches=records.filter(r=>r.fields.id_cms===a.name);if(matches.length>1)throw Error('Articolo duplicato: '+a.name);
  snapshot.articles[a.name]={hash:a.hash,recordId:matches[0]?.id||'',...editorial.decision(matches[0]?.fields||editorial.initialFields(a))};
 }
 fs.mkdirSync('scratch',{recursive:true});fs.writeFileSync('scratch/articles-editorial.json',JSON.stringify(snapshot,null,2));
 await require('./editorial-calendar').materializeImages(editorial.inventory(),snapshot);
 // Simulate only the explicitly approved launch records; never write editorial states.
 const simulateRecord=r=>targets.has(r.id)?{...r,fields:{...r.fields,stato:'pubblica'}}:r;
 const simulated=async(p,m='GET',body)=>{const response=await readonly(p,m,body);return response.records?{...response,records:response.records.map(simulateRecord)}:simulateRecord(response);};
 const manifest=await require('./publish-rassegna').prepare(simulated,{newsRecordIds:[...targets],dynamicHome:true,write:items=>{for(const {expected} of launch){const x=items.find(n=>n.id===expected.id);if(!x||x.sezione!==expected.sezione||x.sintesi_editoriale!==expected.sintesi_editoriale)throw Error("Snapshot incoerente");}},prepareSegments:async()=>({items:[],errors:[]})});
 if(manifest.newsErrors.length||manifest.news.length!==launch.length)throw Error('Collaudo lancio incompleto');
 fs.writeFileSync('scratch/publication-manifest.json',JSON.stringify(manifest,null,2));
 const state=require('./homepage-state');if(!manifest.dynamicHome?.signature||!state)throw Error('Snapshot homepage assente');
 fs.writeFileSync('scratch/news-sections-validation.json',JSON.stringify({airtableWrites:0,simulatedStatesOnly:true,recordIds:[...targets],manifestNews:manifest.news.length,signature:manifest.dynamicHome.signature},null,2));
 console.log('Simulazione approvata: '+manifest.news.length+' notizie, zero scritture Airtable, nessun invio o deploy');
}
if(require.main===module)main().catch(e=>{console.error(e.message);process.exitCode=1;});

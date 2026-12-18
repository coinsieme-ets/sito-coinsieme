'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),crypto=require('node:crypto');
const data=require('../anteprima-sportello/app/psicologia'),catalog=require('../anteprima-sportello/app/servizi'),engine=require('../anteprima-sportello/app/orientamento');
const ids=data.resources.map(r=>r.id),newRecord=r=>ids.includes(r.id);
const previousDigital={title:'Assistenza digitale',text:'Smartphone, servizi online e tecnologie utili.',description:'L’affiancamento digitale aiuta a usare strumenti e servizi senza sostituirsi alle scelte della persona. Non condividere password o codici di accesso con soggetti non autorizzati.',recipients:'Chi vuole acquisire familiarita con strumenti digitali e comandi accessibili.',access:'Definire obiettivi, strumenti e garanzie sulla riservatezza. Per ausili e domotica esplora le soluzioni gia raccolte nella Casa.'};
const previousFamily={id:'vicinato',title:'Vicinato e solidarietà',text:'Reti solidali e aiuti di prossimita.',icon:'people',description:'Reti di vicinato, volontariato e assistenza condivisa possono sostenere la vita a casa. La cosiddetta badante di condominio richiede ruoli, responsabilita e accordi chiari.',recipients:'Abitanti, famiglie e gruppi condominiali interessati alla collaborazione.',access:'Verificare chi coordina la rete, limiti degli aiuti, responsabilita e continuita.',link:'/persone-famiglie.html'};
const approvedFamily={id:'vicinato',title:'Famiglia e quartieri',text:'Bambini e famiglie, nidi, reti solidali e aiuti di prossimità.',icon:'people',description:'Bambini e famiglie: consulta il percorso sui nidi comunali e della rete capitolina nei Municipi V, VI e VII. Restano disponibili le reti di vicinato, il volontariato e gli aiuti condivisi. La cosiddetta badante di condominio richiede ruoli, responsabilità e accordi chiari.',recipients:'Bambini, famiglie, abitanti e gruppi condominiali interessati ai servizi e alla collaborazione.',access:'Per i nidi verificare bando, requisiti, rette e posti con il Municipio. Per le reti solidali verificare chi coordina, limiti degli aiuti, responsabilità e continuità.',link:'/persone-famiglie.html'};
function historicalFamily(r){if(r.id!=='info-vicinato')return r;assert.deepEqual({name:r.name,description:r.description,recipients:r.recipients,access:r.access},{name:approvedFamily.title,description:approvedFamily.description,recipients:approvedFamily.recipients,access:approvedFamily.access});return {...r,name:previousFamily.title,description:previousFamily.description,recipients:previousFamily.recipients,access:previousFamily.access};}
test('Psicologia: sei servizi condivisi, nove categorie, nessun record precedente alterato',()=>{
 assert.equal(data.records.length,6);assert.equal(data.resources.length,7);assert.equal(catalog.resources.length,62);assert.equal(catalog.areas.length,9);
 // Baseline digests from published fde4ac7; fixtures need no .git directory.
 const digest=value=>crypto.createHash('sha256').update(JSON.stringify(value)).digest('hex');
 const historical=catalog.resources.filter(r=>!r.id.startsWith('vi-')&&r.id!=='avi-vita-indipendente-anemoni'&&r.id!=='coinsieme-barriere-digitali'&&!r.id.startsWith('facilitazione-roma-')&&r.id!=='territorio-fabia-mater'&&r.id!=='territorio-tor-vergata'&&r.id!=='recup-lazio'&&!newRecord(r)&&r.id!=='info-fisioterapia-domicilio').map(r=>r.id==='info-digitale'?{...r,name:previousDigital.title,description:previousDigital.description,recipients:previousDigital.recipients,access:previousDigital.access,links:r.links.filter(l=>l.url!=='/assistenza-digitale.html')}:r);
 const previousNursing='Un ambito distinto dall’aiuto domestico e dall’assistenza familiare. Requisiti, percorsi di accesso e servizi territoriali saranno documentati con fonti ufficiali.';
 const currentNursing='Percorsi pubblici ADI e servizi infermieristici privati sono distinti. Le schede riportano copertura dichiarata, recapiti e limiti della verifica: non disponibilità in tempo reale.';
 assert.equal(catalog.resources.find(r=>r.id==='info-salute-domiciliare-sanitaria').description,currentNursing);
 assert.equal(catalog.subcategories.find(r=>r.id==='domiciliare-sanitaria').description,currentNursing);
 const historicalNursing=r=>r.id==='info-salute-domiciliare-sanitaria'||r.id==='domiciliare-sanitaria'?{...r,description:previousNursing}:r;
 assert.deepEqual(catalog.areas.find(r=>r.id==='vicinato'),approvedFamily);
 assert.equal(digest(historical.map(historicalNursing).map(historicalFamily)),'6cd601eef35c7969d10fc8133f447258f18deddd699de5e3058a41f36b1ac403');
 assert.equal(catalog.areas.find(r=>r.id==='socialita').text,'Incontri, cultura, sport e opportunità di relazione');
 assert.equal(catalog.areas.find(r=>r.id==='digitale').title,'Accessibilità e barriere');
 const historicalAreas=catalog.areas.map(r=>r.id==='socialita'?{...r,text:'Incontri, cultura e opportunita di relazione.'}:r.id==='digitale'?{...r,...previousDigital}:r.id==='vicinato'?previousFamily:r);
 assert.equal(digest(historicalAreas),'b95d9bf1711d601388462442782fbe0b14e3fd3924c10f282adc9faadcee3af5');assert.equal(digest(catalog.subcategories.map(historicalNursing)),'7c365be6372c4eb90192914abff961aa2a83072c6b54f5417c6f104e52b1adb1');
 for(const selected of [['salute'],['domicilio'],['salute','domicilio']]){const found=engine.chooseHomeResources(selected,catalog).filter(newRecord);assert.equal(found.length,7);assert.equal(new Set(found.map(r=>r.id)).size,7);}
});
test('Psicologia: ricerca, territori remoti e filtro dedicato senza alterare le altre tipologie',()=>{
 const find=opts=>engine.chooseHomeResources(['domicilio'],catalog,opts);
 assert.equal(find({kind:'psicologia'}).length,7);
 assert.deepEqual(find({name:'Serenis'}).filter(newRecord).map(r=>r.id),['info-sostegno-psicologico-online','psicologia-serenis']);
 assert.equal(find({kind:'badante'}).filter(newRecord).length,0);
 for(const territory of ['v','est'])assert.equal(find({kind:'psicologia',territory}).filter(newRecord).length,7);
 assert.equal(find({kind:'psicologia',territory:'nazionale'}).some(r=>r.id==='psicologia-bonus-psiconcologia-lazio'),false);
 for(const r of data.resources.filter(r=>r.remoteItaly))assert.equal(r.seatMunicipio,undefined);
});
test('Psicologia: prezzi, gratuità limitata, durata e qualifiche dichiarate non certificate',()=>{
 const by=id=>data.records.find(r=>r.id===id);
 for(const id of ['unobravo','serenis','psicologo4u'])assert.match(by(id).costs,/49 euro individuale, 59 euro coppia/);
 assert.match(by('psicodigitale').costs,/45 euro individuale, 55 euro coppia/);assert.match(by('santagostino-psiche').costs,/50 euro/);
 assert.match(by('serenis').duration,/45 minuti.*55 minuti/);assert.match(by('psicologo4u').duration,/50 minuti.*15 minuti/);
 assert.match(by('bonus-psiconcologia-lazio').costs,/1.200.*16 colloqui/);assert.match(by('bonus-psiconcologia-lazio').requirements,/40.000/);
 for(const r of data.records){assert.ok(r.credentials&&r.duration&&r.audienceEvidence);assert.ok(r.sources.length>=2);for(const s of r.sources){assert.equal(new URL(s.url).protocol,'https:');const contact=r.id==='santagostino-psiche'&&s.url==='https://www.santagostino.it/it/contatti';assert.equal(s.checkedAt,contact?'2026-11-13':data.checkedAt);}}
 assert.match(by('psicologo4u').notes.join(' '),/giurisdizione inglesi/);
});
test('Psicologia: misura pubblica distinta, domande non garantite e tariffe private datate',()=>{
 const services=data.resources.filter(r=>r.verificationScope==='psicologia-online');
 assert.equal(services.filter(r=>r.funding==='public').length,1);assert.equal(services.filter(r=>r.funding==='private').length,5);
 for(const resource of services.filter(r=>r.funding==='private'))assert.match(resource.costs,/verificate al 28 ottobre 2026, soggette ad aggiornamento/);
 assert.match(services.find(r=>r.funding==='public').notes.join(' '),/Accettazione di nuove richieste.*non garantisce fondi disponibili/);
 const js=fs.readFileSync('anteprima-sportello/app/esplora.js','utf8'),css=fs.readFileSync('anteprima-sportello/styles/esplora.css','utf8');
 assert.match(js,/Opportunità finanziata pubblicamente/);assert.match(js,/Servizio privato a pagamento/);assert.match(css,/sp-psychology-public/);assert.match(css,/sp-psychology-private/);
});
function introNodes(id='info-sostegno-psicologico-online'){
 const nodes=[],document={createElement(tag){const node={tag,children:[],append(...items){this.children.push(...items);}};nodes.push(node);return node;}};
 const ctx={window:{},document};vm.runInNewContext(fs.readFileSync('anteprima-sportello/app/psicologia.js','utf8'),ctx);
 ctx.window.SportelloPsicologia.decorate({id},document.createElement('div'));return nodes;
}
test('Psicologia: introduzione diretta, consenso e caregiver senza moduli o duplicazioni',()=>{
 const found=engine.chooseServiceResources(['salute'],catalog),group=engine.groupServiceResources(found,['salute'],catalog).find(g=>g.id==='salute:sostegno-psicologico-online');assert.equal(group.resources.length,7);
 assert.deepEqual(engine.servicePresentation(group.resources.find(r=>r.id==='info-sostegno-psicologico-online'),group,catalog),{inline:true,showHeading:false});
 const nodes=introNodes(),text=nodes.map(n=>n.textContent||'').join(' ');for(const pattern of [/Psichiatria/,/Emergenze/,/112/,/consenso informato/,/presenza durante il colloquio non è automatica/,/non raccoglie dati clinici/,/non in graduatoria/])assert.match(text,pattern);
 assert.equal(nodes.filter(n=>n.tag==='details').length,0);assert.equal(introNodes('info-salute-continuita-assistenziale').length,1);
 const js=fs.readFileSync('anteprima-sportello/app/psicologia.js','utf8');assert.doesNotMatch(js,/fetch\(|XMLHttpRequest|localStorage|sessionStorage|<form/);
});
test('Psicologia: script locale preservato nel catalogo pubblico e prima del catalogo',()=>{
 const html=fs.readFileSync('anteprima-sportello/index.html','utf8');assert.match(html,/<meta name="robots" content="index,follow">/);
 assert.ok(html.indexOf('/app/psicologia.js')<html.indexOf('/app/servizi.js'));assert.ok(html.indexOf('/app/psicologia.js')<html.indexOf('/app/esplora.js'));
 const engineSource=fs.readFileSync('anteprima-sportello/app/esplora.js','utf8');assert.match(engineSource,/SportelloPsicologia.decorate/);assert.match(engineSource,/\['psicologia','Sostegno psicologico online'\]/);
});

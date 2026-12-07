'use strict';

const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const data=require('../anteprima-sportello/app/farmacie-data');
const catalog=require('../anteprima-sportello/app/servizi');
const deliveryContext={window:{}};
vm.runInNewContext(fs.readFileSync('anteprima-sportello/app/consegne-data.js','utf8'),deliveryContext);
const deliveries=deliveryContext.window.SportelloConsegneData;

const h24=[
 ['V','farmacia-robinie','Farmacia delle Robinie','062313527'],
 ['V','farmacia-pharmaserenissima','Pharmaserenissima','062593878'],
 ['VI','farmacia-squarti','Farmacia Squarti','062022565'],
 ['VI','farmacia-torraccio','Farmacia comunale Torraccio di Torrenova','0657088710'],
 ['VII','farmacia-madre-del-buon-consiglio','Farmacia Madre del Buon Consiglio','0676961716']
];

test('Farmacie: otto schede di base e venti sedi FARMACAP, senza duplicati',()=>{
 assert.equal(data.baseRecords.length,8);
 assert.equal(data.records.length,27);
 assert.equal(new Set(data.records.map(r=>r.id)).size,27);
 assert.equal(data.records.filter(r=>!r.deliveryRef).length,26);
 const ref=data.records.find(r=>r.deliveryRef);
 assert.equal(ref.id,'consegne-castelforte');
 assert.equal(ref.address,undefined);
 assert.equal(ref.phone,undefined);
 const base=deliveries.records.find(r=>r.id===ref.id),record=data.resolve(ref,deliveries);
 assert.equal(record.address,base.address);
 assert.equal(record.phone,base.phones[0].number);
 assert.equal(record.original,base);
 assert.equal(catalog.resources.length,62);
 assert.equal(catalog.areas.length,9);
 assert.throws(()=>data.resolve(ref,{records:[]}),/non trovata/);
});

test('Farmacie: tre modalità e ricerca combinata senza presunzioni sui turni odierni',()=>{
 assert.equal(data.choose(deliveries,{mode:'notturne'}).length,6);
 assert.equal(data.choose(deliveries,{mode:'festive'}).length,7);
 assert.equal(data.choose(deliveries,{mode:'consegna'}).length,4);
 assert.equal(data.choose(deliveries,{mode:'consegna',name:'ROBINIE'}).length,1);
 assert.equal(data.choose(deliveries,{mode:'notturne',name:'Castelforte'}).length,0);
 assert.equal(data.choose(deliveries,{name:'Settecamini'}).length,1);
 assert.equal(data.dutyVerifiedDate,null);
 assert.ok(data.records.every(r=>r.openNow===undefined&&r.onDutyToday===undefined));
});

test('Farmacie: recapito Torraccio distinto dallo sportello sociale e date delle singole fonti',()=>{
 const record=data.records.find(r=>r.id==='farmacia-torraccio');
 assert.equal(record.phone,'0657088710');
 assert.match(record.note,/Recapito principale/);
 assert.match(record.note,/discordanza/);
 assert.match(record.note,/non è confermato come attivo/);
 assert.notEqual(record.phone,'0657088712');
 assert.equal(data.checkedAt,'2026-10-27');
 const squartiSource='https://farmaciasquarti.com/contatti/';
 let squartiSourceCount=0;
 for(const r of data.baseRecords)for(const source of r.sources){
  assert.equal(new URL(source.url).protocol,'https:');
  if(source.url===squartiSource){
   assert.equal(r.id,'farmacia-squarti');
   assert.equal(source.checkedAt,'2026-12-06');
   squartiSourceCount++;
  }else assert.equal(source.checkedAt,'2026-10-27',source.url);
 }
 assert.equal(squartiSourceCount,1);
 assert.deepEqual(record.sources.map(s=>s.checkedAt),['2026-10-27',...Array(5).fill('2026-11-25')]);
 for(const r of data.records)for(const source of r.sources){
  assert.equal(new URL(source.url).protocol,'https:');
  assert.match(source.checkedAt,/^2026-\d{2}-\d{2}$/);
 }
 for(const r of data.choose(deliveries)){
  const url=new URL(data.mapUrl(r.address));
  assert.equal(url.searchParams.get('query'),r.address);
  assert.match(r.phone,/^0\d+$/);
 }
});

function render(resources=[]){
 const nodes=[];
 const document={
  createElement(tag){
   const el={tag,children:[],value:'',append(...items){
    this.children.push(...items);
    if(tag==='select'&&!this.value&&items[0]?.tag==='option')this.value=items[0].value;
   },prepend(...items){this.children.unshift(...items);},setAttribute(){},addEventListener(){},replaceChildren(){this.children=[];}};
   nodes.push(el);
   return el;
  },
  createTextNode(text){return {nodeType:3,textContent:String(text)};}
 };
 const context={window:{SportelloFarmacieData:data,SportelloConsegneData:deliveries},document};
 vm.runInNewContext(fs.readFileSync('anteprima-sportello/app/farmacie.js','utf8'),context);
 const target=document.createElement('div');
 context.window.SportelloFarmacie.decorate({id:'info-salute-farmacie'},target,catalog,resources);
 return {nodes,target};
}

test('Farmacie: nessun doppio introduttivo, consegna distinta da corriere e vendita online',()=>{
 const {nodes}=render();
 assert.equal(nodes.filter(n=>n.tag==='details').length,27);
 assert.equal(nodes.filter(n=>n.tag==='a'&&n.href?.startsWith('tel:')).length,32); // 27 schede + 5 link nel riquadro.
 assert.equal(nodes.filter(n=>n.href==='tel:0657088710').length,2); // Una scheda e il suo collegamento H24.
 assert.equal(nodes.filter(n=>n.href==='tel:0620686868'||n.href==='tel:0657088712').length,0);
 assert.ok(nodes.some(n=>n.textContent==='Consegna locale o spedizione tramite corriere'));
 assert.ok(nodes.some(n=>/non acquisisce i turni giornalieri/.test(n.textContent||'')));
 assert.ok(nodes.some(n=>/vendita online di medicinali con ricetta non è consentita/.test(n.textContent||'')));
 assert.match(data.records.find(r=>r.id==='farmacia-robinie').delivery,/2–4 giorni/);
 assert.match(data.records.find(r=>r.id==='farmacia-romaest').opening,/Altri festivi da confermare/);
 const js=fs.readFileSync('anteprima-sportello/app/farmacie.js','utf8');
 assert.doesNotMatch(js,/fetch\(|XMLHttpRequest|localStorage|sessionStorage|<form/);
});

test('Farmacie: selezione con Consegne mostra un solo dettaglio completo per Castelforte',()=>{
 const {nodes}=render([deliveries.records.find(r=>r.id==='consegne-castelforte')]);
 assert.equal(nodes.filter(n=>n.tag==='details').length,26);
 assert.equal(nodes.filter(n=>n.href==='#risorsa-consegne-castelforte').length,1);
 const html=fs.readFileSync('anteprima-sportello/index.html','utf8');
 assert.ok(html.indexOf('/app/farmacie-data.js')<html.indexOf('/app/farmacie.js'));
 assert.ok(html.indexOf('/app/farmacie.js')<html.indexOf('/app/esplora.js'));
});

test('Farmacie H24: cinque identità, Municipi, link diretti e relative schede univoche',()=>{
 const {target,nodes}=render(),box=target.children[0];
 assert.equal(box.tag,'section');
 assert.equal(box.children[0].textContent,'Farmacie aperte 24 ore');
 assert.match(box.children[1].textContent,/telefona per confermare ingresso, modalità notturne e disponibilità/);
 const fromData=data.records.filter(r=>r.h24Zone).map(r=>[r.h24Zone,r.id,r.name,r.phone]);
 const sorted=rows=>[...rows].sort((a,b)=>a[1].localeCompare(b[1]));
 assert.deepEqual(sorted(fromData),sorted(h24));
 const rows=[],zones=[];
 let zone;
 for(const node of box.children){
  if(node.tag==='h5'){
   zones.push(node.textContent);
   zone=node.textContent.replace('Municipio ','');
  }else if(node.tag==='article'){
   const [heading]=node.children;
   assert.equal(heading.tag,'h6');
   const [a]=heading.children;
   assert.equal(a.tag,'a');
   const match=a.href.match(/^#cerca=salute\/farmacia\/(farmacia-[a-z-]+)$/);
   assert.ok(match,a.href);
   const id=match[1],tel=node.children.find(x=>x.href?.startsWith('tel:'));
   rows.push([zone,id,a.textContent,tel.href.slice(4)]);
   const matches=nodes.filter(n=>n.tag==='details'&&n.id==='farmacia-'+id);
   assert.equal(matches.length,1,id);
   assert.equal(matches[0].children[0].textContent.split(' · ')[0],a.textContent);
   const known=data.records.find(r=>r.id===id);
   const map=node.children.find(x=>x.textContent==='Indicazioni');
   assert.equal(new URL(map.href).searchParams.get('query'),known.mapQuery||known.address);
  }
 }
 assert.deepEqual(zones,['Municipio V','Municipio VI','Municipio VII']);
 assert.deepEqual(rows,h24);
 for(const node of box.children.flatMap(n=>[n,...(n.children||[])])){
  assert.doesNotMatch(node.textContent||'',/apert[ao] (adesso|ora)|di turno oggi/i);
 }
});

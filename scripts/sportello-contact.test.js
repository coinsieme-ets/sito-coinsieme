'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),parse5=require('parse5');
const root=path.resolve(__dirname,'..');
function nodes(html){const all=[];function visit(n){all.push(n);for(const c of n.childNodes||[])visit(c);}visit(parse5.parse(html));return all;}
const attr=(n,k)=>n.attrs?.find(a=>a.name===k)?.value;
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
test('Sportello contatto: testo approvato, solo messaggi, nessuna identita personale o promessa di richiamata',()=>{
 const html=read('anteprima-sportello/index.html'),all=nodes(html);
 assert(!html.includes('Versione dimostrativa.'));assert(html.includes('I collaboratori della Fondazione COINSIEME'));
 assert(html.includes('Solo messaggi WhatsApp, non chiamate.'));assert(html.includes('Non inviare documenti, diagnosi o informazioni sanitarie.'));
 assert(!html.includes('ti richiamiamo'));assert(!html.includes('Maurizio Marotta'));
 const links=all.filter(n=>n.tagName==='a'&&attr(n,'href')==='https://wa.me/393757869684');assert.equal(links.length,2);
 for(const a of links){assert.equal(attr(a,'target'),'_blank');assert(attr(a,'rel').includes('noopener'));}
 assert.equal(all.filter(n=>n.tagName==='meta'&&attr(n,'name')==='robots').length,1);
 assert(html.includes('<meta name="robots" content="index,follow">'));assert(!html.includes('Anteprima privata'));
});
test('Sportello esempi: sei ricostruzioni esplicite, nomi fittizi e date non attestate',()=>{
 const html=read('content/sportello/esempi.html'),all=nodes(html);
 assert.equal(all.filter(n=>n.tagName==='article').length,6);
 assert.equal((html.match(/nome di fantasia/g)||[]).length,6);assert(html.includes('Esempi ricostruiti, non recensioni.'));
 assert(html.includes('non verificate sui messaggi originali'));assert(html.includes('non attestano servizi erogati o risultati ottenuti'));
 const dates=all.filter(n=>n.tagName==='time').map(n=>attr(n,'datetime'));assert.equal(dates.length,6);
 for(const date of dates){assert(date>='2026-11-03'&&date<='2026-12-18');}
 assert.equal((html.match(/data esemplificativa/g)||[]).length,6);assert(!/Review|AggregateRating|ratingValue/.test(html));
 assert(!/problemi psichici|diagnosi di|telefono personale/.test(html));
});
test('Sportello categorie: nove ID invariati, Famiglia e quartieri senza categoria parallela',()=>{
 const catalog=require('../anteprima-sportello/app/servizi');assert.equal(catalog.areas.length,9);
 assert.equal(catalog.areas.find(a=>a.id==='vicinato').title,'Famiglia e quartieri');
 const code=read('anteprima-sportello/app/famiglie.js');assert(!code.includes("category.className='family-category'"));
 assert(code.includes("'#famiglia-quartieri'"));assert(read('anteprima-sportello/app/esplora.js').includes("entry.href='#bambini-famiglie'"));
 assert(!read('anteprima-sportello/app/esplora.js').includes('Informazione orientativa · Non è un servizio attivabile'));
});
test('Sportello renderer: non modifica il resto della pagina e rifiuta doppi inserimenti',()=>{
 const {render}=require('./sportello-contact-content');
 const before='<!doctype html><html><head><meta name="robots" content="index,follow"></head><body><main><div class="sp-home-hero"><p id="nota-ascolto"><strong>Versione dimostrativa.</strong> Nessuna richiesta viene inviata</p></div><p id="resto">Scheda invariata</p></main></body></html>';
 const result=render(before);assert(result.includes('<p id="resto">Scheda invariata</p>'));assert.equal((result.match(/id="sportello-esempi"/g)||[]).length,1);assert.throws(()=>render(result));
});
test('Sportello ricevute storiche: inversione esatta e nessun dato approvato alterabile',()=>{
 const crypto=require('node:crypto'),{restore}=require('./sportello-contact-content'),html=read('anteprima-sportello/index.html');
 const original=restore(html),digest=crypto.createHash('sha256').update(original).digest('hex');
 assert.equal(digest,require('../content/sportello/rilascio-contatto.json').before['anteprima-sportello/index.html']);
 assert.throws(()=>restore(html.replace('Esempi ricostruiti, non recensioni.','Testimonianze reali.')));
 assert.throws(()=>restore(html.replace('data esemplificativa','data verificata')));
 assert.throws(()=>restore(html.replace('https://wa.me/393757869684','https://wa.me/390000000000')));
});

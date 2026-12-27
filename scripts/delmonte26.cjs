const assert=require('node:assert/strict'),{chromium}=require('playwright');
const id='psicoterapia-catia-del-monte',origin=process.argv[2];
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
 for(const width of [1280,390]){
 const p=await browser.newPage({viewport:{width,height:900},serviceWorkers:'block'});
 await p.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
 await p.goto(origin+'/sportello/#esplora-servizi',{waitUntil:'domcontentloaded'});
 await p.locator('input[value=domicilio]').press('Space');
 await p.selectOption('#domicilio-tipo','psicoterapia');
 const g=p.locator('[data-group="domicilio:psicoterapia"]');
 await g.locator(':scope > summary').press('Enter');
 const cards=g.locator('[data-resource-id]'),card=g.locator('[data-resource-id="'+id+'"]');
 assert.equal(await cards.count(),12);
 assert.equal(await card.count(),1);
 assert.equal(await card.evaluate(e=>{while(e&&e.tagName!=='H4')e=e.previousElementSibling;return e?.textContent}),'Studi · Municipio VI');
 await p.fill('#domicilio-nome','del monte');
 assert.equal(await cards.count(),1);
 await card.locator('summary').press('Enter');
 const text=await g.innerText();
 for(const s of ['Catia Del Monte','Studi · Municipio VI','Via del Torraccio di Torrenova 198','tre gradini','336783131','Municipi V, VI e VII','in studio e online','adolescenti, adulti e coppie','Non effettua visite a domicilio','26/12/2026'])assert(text.includes(s),s);
 assert(!/Anche a domicilio|domicilio da confermare|domicilio non sono confermate/i.test(text));
 assert.equal(await card.locator('a[href="https://ordinepsicologilazio.it/albo/catiadelmonte"]').count(),1);
 assert.deepEqual(await card.locator('a[href^="tel:"]').evaluateAll(els=>els.map(a=>a.getAttribute('href'))),['tel:336783131','tel:336783131']);
 const rows=await p.evaluate(()=>window.SportelloServizi.psychotherapy);
 const base=require(process.env.RUNNER_TEMP+'/rassegna-base/sportello/app/servizi.js').psychotherapy;
 assert.deepEqual(rows.filter(x=>x.id!==id),base.filter(x=>x.id!==id));
 assert.equal(rows.filter(x=>x.id===id&&x.studioOnly&&!x.homePending&&!x.coverageMunicipi.length).length,1);
 console.log('OK',origin,width,id,'11 unchanged');await p.close();
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

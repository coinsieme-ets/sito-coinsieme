const assert=require('node:assert/strict'),{chromium}=require('playwright');
const id='podologia-finocchio',origin=process.argv[2];
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
 for(const width of [1280,390]){
 const p=await browser.newPage({viewport:{width,height:900},serviceWorkers:'block'});
 await p.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
 await p.goto(origin+'/sportello/#esplora-servizi',{waitUntil:'domcontentloaded'});
 await p.locator('input[value=domicilio]').press('Space');
 await p.selectOption('#domicilio-tipo','podologia');
 const g=p.locator('[data-group="domicilio:podologia"]');
 await g.locator(':scope > summary').press('Enter');
 const cards=g.locator('[data-resource-id]'),card=g.locator('[data-resource-id="'+id+'"]');
 assert.equal(await cards.count(),15);
 assert.equal(await card.count(),1);
 assert.equal(await card.evaluate(e=>{while(e&&e.tagName!=='H4')e=e.previousElementSibling;return e?.textContent}),'Anche a domicilio');
 await p.fill('#domicilio-nome','cura del piede 2');
 assert.equal(await cards.count(),1);
 await card.locator('summary').press('Enter');

 const checks=async el=>{
   for(const n of ['0689111599','3930727024'])assert(await el.locator('a[href="tel:'+n+'"]').first().isVisible());
   const t=await el.innerText();
   for(const v of ['Via Casilina 2191/B','Municipio VI','V e VII','piano terra','due posti auto riservati','costo è maggiore','baropodometrico','28 dicembre 2026','non ha effettuato'])assert(t.includes(v),v);
 };
 await checks(card);
 const rows=await p.evaluate(()=>window.SportelloServizi.podiatry);
 const base=JSON.parse(JSON.stringify(require(process.env.RUNNER_TEMP+'/rassegna-base/sportello/app/servizi.js').podiatry));
 const other=items=>items.filter(x=>x.id!==id);
 assert.deepEqual(other(rows),other(base));
 await p.goto(origin+'/sportello/schede/'+id+'/');
 await checks(p.locator('main'));
 assert.equal(await p.locator('footer a[href="https://www.curadelpiede2.it/"]').count(),1);
 console.log('OK',width,id,'14 invariati');await p.close();
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

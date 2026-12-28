const assert=require('node:assert/strict'),{chromium}=require('playwright');
const id='psicoterapia-antonio-malena',origin=process.argv[2];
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
 assert.equal(await card.evaluate(e=>{while(e&&e.tagName!=='H4')e=e.previousElementSibling;return e?.textContent}),'Studi · Municipio V');
 await p.fill('#domicilio-nome','malena');
 assert.equal(await cards.count(),1);
 await card.locator('summary').press('Enter');
 const url='https://ordinepsicologilazio.it/albo/antonio-malena';
 const old='https://'+'psicologia'+'centocelle.it/';
 assert.equal(await card.locator('a[href="'+url+'"]').count(),1);
 assert(!(await card.innerHTML()).includes(old));
 const rows=await p.evaluate(()=>window.SportelloServizi.psychotherapy);
 const base=structuredClone(require(process.env.RUNNER_TEMP+'/rassegna-base/sportello/app/servizi.js').psychotherapy);
 const target=base.find(x=>x.id===id);
 assert.equal(target.source,old);
 target.source=url;target.sources[0].url=url;target.sources[0].label='Albo ufficiale';
 assert.deepEqual(rows,base);
 await p.goto(origin+'/sportello/schede/'+id+'/');
 assert.equal(await p.locator('footer a[href="'+url+'"]').innerText(),'Albo ufficiale');
 assert(!(await p.content()).includes(old));
 console.log('OK',origin,width,id,url,'old absent, 11 unchanged');await p.close();
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

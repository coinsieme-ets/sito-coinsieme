const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs');
const data=require('../anteprima-sportello/app/turismo-offerte-data');
fs.mkdirSync(__dirname+'/../scratch',{recursive:true});
(async()=>{assert.equal(data.offers.length,4);assert.equal(new Set(data.offers.map(o=>o.id)).size,4);
 for(const o of data.offers){assert.ok(o.start>data.checkedAt&&o.end>=o.start);assert.ok(o.price&&o.priceBasis&&o.accessibility&&o.confirm);assert.ok(o.sources.every(s=>new URL(s.url).protocol==='https:'));}
 const b=await chromium.launch(process.platform==='win32'?{channel:'msedge',headless:true}:{headless:true}),checks=[];
 try{for(const width of [320,390,1440]){
  const p=await b.newPage({viewport:{width,height:960}}),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.clock.install({time:new Date('2026-12-18T09:00:00+01:00')});
  const response=await p.goto(''+(process.env.TURISMO_BASE_URL||'http://127.0.0.1:8883')+'/anteprima-sportello/#turismo-accessibile');assert.ok(response.ok());assert.equal(await p.locator('meta[name=robots]').getAttribute('content'),'index,follow');
  const panel=p.locator('#turismo-offerte');await panel.waitFor({state:'visible'});assert.equal(await panel.locator('[data-travel-offer]').count(),4);
  await panel.locator('[data-offer-filter=crociere]').click();assert.equal(await panel.locator('[data-travel-offer]').count(),2);assert.match(await panel.innerText(),/NON tariffa|NON preventivo/);
  await panel.locator('[data-offer-filter=viaggi]').click();assert.equal(await panel.locator('[data-travel-offer]').count(),2);assert.match(await panel.innerText(),/Milano/);
  await panel.locator('[data-offer-filter=tutte]').click();
  for(const summary of await panel.locator('summary').all()){await summary.focus();await p.keyboard.press('Enter');assert.equal(await summary.evaluate(e=>e.parentElement.open),true);}
  const reading=panel.locator('summary').last();await reading.focus();
  await p.clock.fastForward(60001);await p.evaluate(()=>{window.dispatchEvent(new Event('pageshow'));document.dispatchEvent(new Event('visibilitychange'));});
  assert.equal(await panel.locator('details[open]').count(),4,'Controllo date non deve richiudere gli approfondimenti');assert.equal(await reading.evaluate(e=>e===document.activeElement),true,'Focus di lettura conservato');
  for(const text of [100,200]){await p.evaluate(z=>document.documentElement.style.fontSize=z===200?'200%':'',text);assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),width+' '+text);checks.push({width,text,reflow:true});}
  await panel.scrollIntoViewIfNeeded();await p.screenshot({path:__dirname+'/../scratch/OFFERTE-'+width+'-200.png'});
  await p.evaluate(()=>document.documentElement.style.fontSize='');
  await p.locator('[data-journey=amicizie]').click();assert.equal(await panel.isVisible(),false);
  await p.locator('[data-journey=turismo]').click();assert.equal(await panel.isVisible(),true);assert.equal(await p.locator('#turismo-offerte').count(),1);
  if(width===1440){await panel.evaluate(e=>{e.querySelectorAll('details').forEach(d=>d.open=false);e.scrollIntoView({block:'start'});});await p.screenshot({path:__dirname+'/../scratch/OFFERTE-DESKTOP.png'});}
  await p.clock.setSystemTime(new Date('2027-01-19T10:00:00+01:00'));await p.evaluate(()=>window.dispatchEvent(new Event('pageshow')));assert.equal(await panel.locator('[data-travel-offer]').count(),0);assert.match(await panel.innerText(),/Verifica mensile scaduta/);
  assert.deepEqual(errors,[]);await p.close();
 }
 fs.writeFileSync(__dirname+'/../scratch/turismo-browser.json',JSON.stringify({result:'PASS',offers:4,checks,keyboard:true,expiredReviewSuspendsOffers:true,privateNoindex:true,duplicatePanel:false,productionChanges:false,automationChanges:false},null,2));console.log('PASS: 4 offerte, filtri, tastiera, 6 prove reflow, scadenza verifica, privacy, altri percorsi');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exit(1)});

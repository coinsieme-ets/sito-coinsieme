const zones=Object.keys(require('./nidi-approvati.json'));
const groups=require('../content/sportello/servizi-verificati.json');
const cards=Object.assign({},...Object.values(groups).map(g=>g.cards));
const total=34+Object.keys(cards).length+Object.values(require('./nidi-approvati.json')).flatMap(Object.keys).length;
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
 for(const width of [1280,390,320]){
 const p=await browser.newPage({viewport:{width,height:900},javaScriptEnabled:false});
 const origin=process.argv[2],base=origin+'/sportello/schede/';
 await p.goto(origin+'/sportello/');
 const link=p.locator('a[href$="/sportello/schede/"]');
 assert(await link.isVisible());
 assert.equal(await link.getAttribute('href'),'https://www.coinsieme.it/sportello/schede/');
 if(origin.startsWith('https:')){
 await link.scrollIntoViewIfNeeded();
 await link.evaluate(e=>e.scrollIntoView({block:'center',behavior:'instant'}));
 const pos=await link.evaluate(e=>{
 const r=e.getClientRects()[0],x=r.left+r.width/2,y=r.top+r.height/2,b=e.getBoundingClientRect();
 if(document.elementFromPoint(x,y)!==e)throw Error('Link non raggiungibile '+JSON.stringify({x,y}));
 return {x:x-b.left,y:y-b.top};
 });
 await link.click({position:pos});
 }else await p.goto(base);
 await p.waitForURL(base);
 const rows=await p.locator('.row').evaluateAll(a=>a.map(e=>e.href));
 assert.equal(new Set(rows).size,total-1);
 await p.keyboard.press('Tab');await p.keyboard.press('Tab');
 assert.equal(await p.locator(':focus').getAttribute('href'),'#Consultori');
 await p.keyboard.press('Enter');await p.waitForURL(base+'#Consultori');
 await p.keyboard.press('Tab');assert.match(await p.locator(':focus').getAttribute('href'),/-consultorio-/);
 await p.keyboard.press('Enter');await p.waitForURL(rows[27]);
 await p.goto(base);for(const zone of [...zones,...Object.keys(groups)])await p.keyboard.press('Tab');await p.keyboard.press('Tab');await p.keyboard.press('Tab');await p.keyboard.press('Tab');await p.keyboard.press('Enter');await p.waitForURL(rows[0]);
 const js=await browser.newPage({viewport:{width,height:900}});
 await js.goto(base);
 await js.getByRole('searchbox').fill('beccadelli');
 assert.equal(await js.locator('#nidi .row:visible').count(),1);
 await js.keyboard.press('Tab');await js.keyboard.press('Enter');
 await js.waitForURL(base+'nido-v-003/');
 await js.close();
 const titles=new Set(),desc=new Set();
 for(const url of [base,...rows]){
 if(origin.startsWith('https:'))await p.waitForTimeout(170);
 let response=await p.goto(url);
 for(const ms of [3000,10000]){
  if(![502,503,504].includes(response.status()))break;
  console.log('Ripetizione GET',url,response.status());
  await p.waitForTimeout(ms);
  response=await p.goto(url);
 }
 assert.equal(response.status(),200,url);
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 titles.add(await p.title());desc.add(await p.locator('[name=description]').getAttribute('content'));
 const card=cards[url.split('/').at(-2)];
 if(card){
  assert.equal(await p.locator('h1').innerText(),card.name);
  const phone=p.locator('a[href^="tel:"]').first();
  await p.keyboard.press('Tab');await p.keyboard.press('Tab');
  assert(await phone.evaluate(e=>e===document.activeElement));
  assert.equal(await phone.getAttribute('href'),'tel:'+card.phones[0]);
  continue;
 }
 if(url.includes('/nido-')){
  const zone=url.split('/nido-')[1].split('-')[0].toUpperCase();
  assert(await p.locator('a[href="../#zona'+zone+'"]').isVisible());
  const phone=p.locator('a[href^="tel:"]').first();
  await phone.focus();assert(await phone.evaluate(e=>e===document.activeElement));
  assert((await p.locator('body').innerText()).includes('Nessuna disponibilità garantita'));
  continue;
 }
 if(url.includes('-consultorio-')){
  const phone=p.locator('a[href^="tel:"]');
  assert.equal(await phone.count(),1);
  assert.match(await phone.getAttribute('href'),/^tel:\+3906[0-9]{8}$/);
  assert((await p.locator('body').innerText()).includes('Accoglienza dalle 12:15 alle 13:15'));
  await phone.focus();assert(await phone.evaluate(e=>e===document.activeElement));
  await p.locator('a[href="../#Consultori"]').click();
  await p.waitForURL(base+'#Consultori');
  assert(await p.locator('#Consultori').isVisible());
  continue;
 }
 if(url!==base)assert.equal(await p.locator(".cta").count(),url.endsWith("/podologia-finocchio/")?2:1);
 if(url!==base)for(const a of (await p.locator(".cta").all()))assert.match(await a.getAttribute("href"),/^(tel:|https:\/\/)/);
 }
 assert.equal(titles.size,total);assert.equal(desc.size,total);console.log('Schede OK',width);
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

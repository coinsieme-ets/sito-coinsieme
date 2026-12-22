const {chromium}=require("playwright"), assert=require("node:assert/strict");
(async()=>{
const root=process.argv[2], url=root+'/casa-che-si-prende-cura/';
const b=await chromium.launch();
try{
for(const width of [1440,390,320]){
 const p=await b.newPage({viewport:{width,height:844},isMobile:width<500,hasTouch:width<500});
 await p.route('**/*',r=>r.request().url().startsWith(root+'/')?r.continue():r.abort());
 await p.goto(url+'#tutta-la-casa',{waitUntil:'domcontentloaded'});
 const h=p.locator('#catalogo-ausili'),nav=h.locator('nav button'),cards=h.locator('.card'),tog=h.locator('.switch button');
 await h.waitFor();assert.equal(await nav.count(),7);
 await p.waitForTimeout(1000);await cards.first().click();await p.keyboard.press("Escape");
 const pics=new Set(),titles=new Set();
 const cmp=new Intl.Collator('it',{sensitivity:'base',numeric:true}).compare;
 for(const [i,n] of [10,5,4,7,10,4,4].entries()){
  await nav.nth(i).press('Enter');assert.equal(await cards.count(),n);
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  for(const g of await h.locator('.group').all()){
   const t=await g.locator('.title').allTextContents();assert.deepEqual(t,[...t].sort(cmp));
  }
  for(const src of await h.locator('.pic').evaluateAll(ns=>ns.map(n=>getComputedStyle(n).backgroundImage)))pics.add(src);
  await tog.last().press('Enter');
  const t=await h.locator('.title').allTextContents();assert.equal(t.length,n);assert.deepEqual(t,[...t].sort(cmp));
  for(const title of t)titles.add(title);
  await cards.first().press('Enter');assert.equal(await p.locator('dialog[open] h3').innerText(),t[0]);await p.keyboard.press('Escape');
  await tog.first().press('Enter');
 }
 assert.equal(titles.size,44);assert.equal(pics.size,16);
 await p.evaluate(ss=>Promise.all(ss.map(async s=>{const im=new Image();im.src=JSON.parse(s.slice(4,-1));await im.decode()})),[...pics]);
 await h.locator('input').fill('telesoccorso');assert((await h.locator('.title').allTextContents()).some(t=>t.includes('telesoccorso')));
 for(const key of ['sim-blind','robot-demo','elevatori-piccoli-dislivelli']){
  await p.goto(url+'#'+key);await p.locator('dialog[open] #'+key).waitFor();await p.keyboard.press('Escape')
 }
 console.log(root,width,'OK',titles.size,pics.size);await p.close();
}
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

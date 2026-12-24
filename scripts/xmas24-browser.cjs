const {chromium}=require('playwright'),assert=require('node:assert/strict');
const origin=process.argv[2],slug='facciamoci-posto-un-natale-per-chi-abita-accanto',uri='/articoli/'+slug+'/';
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
 for(const width of [390,1280]){
 const p=await browser.newPage({viewport:{width,height:844},javaScriptEnabled:false,serviceWorkers:'block'});
 const canonical='https://www.coinsieme.it'+uri;
 await p.route('**/*',r=>{
  const url=r.request().url();
  if(new URL(url).origin===origin)return r.continue();
  if(origin==='http://127.0.0.1:8883'&&url===canonical&&r.request().isNavigationRequest())
   return r.fulfill({status:302,headers:{location:origin+uri}});
  return r.abort();
 });
 const poster=origin+'/assets/editoriale/auguri.jpg';
 const loaded=p.waitForResponse(r=>r.url()===poster&&r.ok(),{timeout:20000});
 assert((await p.goto(origin+'/')).ok());
 const bytes=await (await loaded).body();
 assert.equal(require('node:crypto').createHash('sha256').update(bytes).digest('hex'),'457daf4006d7242200fe22f0c1244704ab8ba79b75e92b8d746fb9fe698bfb6b');
 const info=await require('sharp')(bytes).metadata();
 assert.equal(info.width,768);assert.equal(info.height,720);
 for(const selector of ['[data-cover="'+slug+'"]','main']){
  const scope=p.locator(selector),v=scope.locator('video');
  assert.equal(await v.count(),1);
  assert(await v.evaluate(e=>e.controls&&e.paused&&!e.autoplay&&!e.muted&&e.poster.endsWith('/assets/editoriale/auguri.jpg')));
  assert.equal(await v.getAttribute('poster'),'/assets/editoriale/auguri.jpg');
  assert(await v.isVisible());
  const box=await v.boundingBox();assert(box.width>230&&box.x>=0&&box.x+box.width<=width+1);
  console.log('playback',width,selector);
  await v.scrollIntoViewIfNeeded();
  const press=()=>v.click({position:{x:24,y:box.height-48},timeout:5000});
  await press();
  await p.waitForTimeout(600);
  if(await v.evaluate(e=>e.paused&&!e.error)){await v.focus();await p.keyboard.press('Space');}
  console.log('media',await v.evaluate(e=>[e.paused,e.currentTime,e.readyState,e.error?.code,e.canPlayType('video/mp4')]));
  const start=await v.evaluate(e=>e.currentTime);
  for(let n=0;n<60;n++){
   await p.waitForTimeout(250);
   if(await v.evaluate((e,t)=>e.currentTime>t+0.3,start))break;
  }
  const playback=await v.evaluate(e=>({time:e.currentTime,w:e.videoWidth,h:e.videoHeight,error:e.error?.code,paused:e.paused}));
  console.log('decoded',playback);
  assert(playback.time>start+0.3&&playback.w===1280&&playback.h===720&&!playback.error&&!playback.paused);
  await v.focus();await p.keyboard.press('Space');await p.waitForTimeout(250);
  if(!await v.evaluate(e=>e.paused)){await press();await p.waitForTimeout(250);}
  assert(await v.evaluate(e=>e.paused));
  if(selector!=='main'){await scope.locator('a[href="'+canonical+'"]').first().click();await p.waitForURL(origin+uri);}
 }
 assert((await p.locator('body').innerText()).includes('Fondazione COINSIEME ETS'));
 assert((await p.goto(origin+'/articoli.html')).ok());
 for(const u of [uri,'/articoli/cerchi-un-aiuto-vicino-a-casa-coinsieme-si-costruisce-con-te/'])assert.equal(await p.locator('a[href="'+u+'"],a[href="https://www.coinsieme.it'+u+'"]').count(),1);
 console.log('OK',width,origin+uri);await p.close();
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

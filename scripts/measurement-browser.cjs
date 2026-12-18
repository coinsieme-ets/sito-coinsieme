const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch(),context=await browser.newContext(),page=await context.newPage(),requests=[],errors=[];
 const origin='https://www.coinsieme.it';
 // The candidate is served privately under its real origin; no deployment or message is sent.
 await context.route(origin+'/**',async route=>{
  const u=new URL(route.request().url()),rel=decodeURIComponent(u.pathname).slice(1)+(u.pathname.endsWith('/')?'index.html':'');
  const f=path.resolve('_site',rel);if(!f.startsWith(path.resolve('_site')+path.sep))return route.abort();
  if(fs.existsSync(f)&&fs.statSync(f).isFile())return route.fulfill({path:f});return route.abort();
 });
 page.on('request',req=>{if(/google-analytics\.com\/(?:g\/)?collect/.test(req.url()))requests.push({url:req.url(),body:req.postData()||''});});
 page.on('console',msg=>{if(msg.type()==='error'){errors.push(msg.text());console.log('BROWSER ERROR:',msg.text());}});
 page.on('requestfailed',req=>console.log('REQUEST FAILED:',req.url(),req.failure()));
 const query='?utm_source=whatsapp&utm_medium=invito&utm_campaign=inviti-dicembre&coinsieme_debug=1';
 await page.goto(origin+'/sportello/'+query,{waitUntil:'networkidle'});
 assert.equal(requests.length,0,'Nessuna raccolta prima del consenso');
 await page.screenshot({path:'scratch/measurement-before-consent.png',fullPage:false});
 const banner=page.locator('#iubenda-cs-banner');
 try{await banner.waitFor({timeout:30000});}catch(e){
  const diagnostic=await page.evaluate(()=>({scripts:[...document.scripts].map(x=>({src:x.src,type:x.type})),cmp:!!window._iub?.cs?.api,gdpr:window._iub?.cs?.api?.gdprApplies?.(),siteId:window._iub?.csConfiguration?.siteId}));
  console.log('CMP DIAGNOSTIC:',JSON.stringify(diagnostic));fs.writeFileSync('scratch/measurement-browser.json',JSON.stringify({errors,diagnostic},null,2));throw e;
 }
 await banner.getByRole('button',{name:/Accetta|Accept all/i}).click();
 await page.waitForFunction(()=>window.coinsiemeMeasurement&&typeof window.gtag==='function'&&window._iub.cs.api.getPreferences().purposes[4]===true,{timeout:30000});
 await page.waitForTimeout(3000);
 const wa=page.locator('a[href^="https://wa.me/393757869684"]:visible').first();
 await wa.evaluate(a=>a.addEventListener('click',e=>e.preventDefault()));
 await wa.click();await page.waitForTimeout(4000);
 const payload=requests.map(x=>decodeURIComponent(x.url+'\n'+x.body)).join('\n');
 assert.match(payload,/contact_whatsapp_sportello/,'Clic WhatsApp trasmesso dal browser');
 assert.match(payload,/utm_source=whatsapp/);assert.match(payload,/utm_medium=invito/);
 assert(!payload.includes('Buongiorno'),'Nessun testo WhatsApp');assert(!payload.includes('393757869684'),'Nessun numero');
 const starts=await page.locator('script[src*="googletagmanager.com/gtag/js"]').count();assert.equal(starts,1);
 const result={candidatePrivate:true,tagCount:starts,beforeConsent:0,whatsappRequest:true,utmRequest:true,requests:requests.length,consoleErrors:errors};
 fs.writeFileSync('scratch/measurement-browser.json',JSON.stringify(result,null,2));
 console.log(JSON.stringify(result));await browser.close();
})().catch(e=>{console.error(e);process.exit(1);});

const a=require('assert/strict'),{chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({channel:'chrome'}),origin=process.argv[2];
 try{for(const width of [320,390,1280]){
 const p=await b.newPage({viewport:{width,height:900},serviceWorkers:'block'});
 await p.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
 await p.goto(origin+'/sportello/',{waitUntil:'domcontentloaded'});
 const q=p.locator('#cerca-tutti');
 await q.fill('Appia Tuscolana');await q.press('Enter');
 const row=p.locator('.family-results article').filter({hasText:'Podologia esclusivamente'});
 a.equal(await row.count(),1);a((await row.innerText()).includes('non ambulatorio'));
 await row.locator('button').press('Enter');
 const card=p.locator('#risorsa-podologia-appia');
 await card.waitFor({state:'attached'});
 const closed=card.locator('xpath=ancestor::details[not(@open)]'); for(let i=0;i<8&&await closed.count();i++)await closed.first().locator(':scope > summary').press('Enter');
 if(!await card.evaluate(e=>e.open))await card.locator(':scope > summary').press('Enter');
 await card.locator('dd').filter({hasText:'centro@romatuscolano'}).waitFor({state:'visible',timeout:4000});
 await p.locator('a[href$="/sportello/schede/"]').first().focus();
 await p.goto(origin+'/sportello/schede/');
 const link=p.locator('a[href="podologia-appia/"]');
 a.equal(await link.count(),1);await link.press('Enter');await p.waitForURL(origin+'/sportello/schede/podologia-appia/');
 const text=await p.locator('main').innerText();
 for(const word of ['non ambulatorio','Prenestino','Centocelle','Appio Tuscolano','centro@romatuscolano.privatassistenza.it','non è garantita H24','supplemento di trasferta','29.12.2026','lesioni del piede','ortesici','unghie'])a(text.includes(word),word);
 a(await p.locator('a[href="tel:0676967914"]').isVisible());
 a(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 console.log('Appia OK',width);await p.close();
 }}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

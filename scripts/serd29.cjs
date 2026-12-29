const {chromium}=require('playwright'),a=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch(process.env.LOCAL_CHROME?{executablePath:'/usr/bin/chromium',args:['--no-sandbox']}:{channel:'chrome'});
 const origin=process.argv[2];
 try{for(const width of [320,390,1280])for(const javaScriptEnabled of [false,true]){
 const p=await b.newPage({viewport:{width,height:900},javaScriptEnabled});
 await p.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
 for(const [z,t] of [['v','0651007296'],['vi','0641436181'],['vii','0641436542']]){
 await p.goto(origin+'/sportello/');
 const zone=p.locator('#dp-mun a[href="#municipio-'+z+'"]');
 await zone.focus();await p.keyboard.press('Enter');await p.waitForURL(origin+'/sportello/#municipio-'+z);
 for(const hash of ['','#gioco']){
 const url='/sportello/schede/serd-'+z+'/'+hash;
 const link=p.locator('#municipio-'+z+' a[href="'+url+'"]');
 await p.waitForLoadState("load");await p.waitForTimeout(350); // let native fragment navigation settle, even without scripts
 a(await link.isVisible(),url);await link.focus();a(await link.evaluate(e=>document.activeElement===e),url);await p.keyboard.press('Enter');
 await p.waitForURL(origin+url);
 a.equal(await p.locator('link[rel=canonical]').getAttribute('href'),'https://www.coinsieme.it'+url.split('#')[0]);
 a(await p.locator('#gioco').isVisible());a.equal(await p.locator('#gioco a[href="tel:800558822"]').count(),1);
 a.equal(await p.locator('a[href="tel:800940789"]').count(),1);
 a.equal(await p.locator('#gioco a[href="tel:800940789"]').count(),0);
 a.equal(await p.locator('#gioco a[href="tel:+39'+t+'"]').count(),1);
 a(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 if(!hash)await p.goto(origin+'/sportello/#municipio-'+z);
 }
 }
 if(javaScriptEnabled){
 await p.goto(origin+'/sportello/schede/');
 const q=p.locator('#filtro-serd input');
 for(const term of ['SerD','SerT','ludopatia',"gioco d'azzardo",'tossicodipendenze','alcol','Roma VI']){
 await q.fill(term);a.equal(await p.locator('a.row[href^="serd-"]:visible').count(),term==='Roma VI'?1:3,term);
 }
 await p.keyboard.press('Tab');await p.keyboard.press('Enter');await p.waitForURL(origin+'/sportello/schede/serd-vi/');
 }
 console.log('SerD OK',width,javaScriptEnabled);await p.close()
 }}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

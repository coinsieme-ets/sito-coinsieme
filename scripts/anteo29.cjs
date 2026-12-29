const {chromium}=require('playwright'),a=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch(process.env.LOCAL_CHROME?{executablePath:'/usr/bin/chromium',args:['--no-sandbox']}:{channel:'chrome'});
 const origin=process.argv[2];
 try{for(const width of [320,390,1280])for(const javaScriptEnabled of [false,true]){
 const p=await b.newPage({viewport:{width,height:900},javaScriptEnabled});
 await p.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
 const ids=['anteo-saish','appia-riabilitazione-capodarco'];
 const root='/sportello/schede/';
 await p.goto(origin+root);
 for(const id of ids)a.equal(await p.locator('.row[href="'+id+'/"]').count(),1);
 for(const [z,count] of [['v',0],['vi',1],['vii',2]]){
 for(let i=0;i<Math.max(count,1);i++){
 await p.goto(origin+'/sportello/');
 await p.locator('#dp-mun a[href="#municipio-'+z+'"]').focus();
 await p.keyboard.press('Enter');await p.waitForURL(origin+'/sportello/#municipio-'+z);
 await p.waitForLoadState('load');await p.waitForTimeout(350);
 const links=p.locator('#municipio-'+z+' .percorso-anteo a');
 a.equal(await links.count(),count);
 if(!count)continue;
 const link=links.nth(i),url=origin+root+ids[i]+'/';
 a(await link.isVisible());await link.focus();a(await link.evaluate(e=>document.activeElement===e));
 await p.keyboard.press('Enter');await p.waitForURL(url);
 a.equal(await p.locator('link[rel=canonical]').getAttribute('href'),'https://www.coinsieme.it'+root+ids[i]+'/');
 a(await p.locator('a[href="tel:+39'+(i?'06712901202':'3457494477')+'"]').isVisible());
 a(await p.locator('a[href$="/'+ids[1-i]+'/"]').count()>0);
 a(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 }}
 console.log('Anteo OK',width,javaScriptEnabled);await p.close();
 }}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

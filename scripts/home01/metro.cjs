const {chromium}=require('playwright'),fs=require('fs'),a=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'chrome'}),origin=process.argv[2];
 try{for(const width of [320,390,1280]){
 const p=await b.newPage({viewport:{width,height:860},javaScriptEnabled:false});
 const r=await p.goto(origin+'/mobilita-fuori-casa/');
 a.equal(r.status(),200);a((await r.body()).equals(fs.readFileSync('_site/mobilita-fuori-casa/index.html')));
 await p.locator('.ways a[href="#mezzi"]').focus();await p.keyboard.press('Enter');
 a.equal(new URL(p.url()).hash,'#mezzi');
 for(const [line,count] of [['A',13],['C',24]]){
 const rows=p.locator('#line'+line+' summary');a.equal(await rows.count(),count);
 for(const row of await rows.all()){
 await row.focus();await p.keyboard.press('Enter');a(await row.evaluate(x=>x.parentElement.open));
 }
 }
 a.equal(await p.locator('#mezzi details[open]').count(),37);
 a.equal(await p.locator('#mezzi a[href$="#mobilita"]').count(),1);
 a.equal(await p.locator('#mezzi a[href$="#cerca-servizio"]').count(),1);
 a(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 await p.evaluate(()=>document.documentElement.style.fontSize='200%');
 a(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 console.log('Metro OK',width);await p.close()
 }}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

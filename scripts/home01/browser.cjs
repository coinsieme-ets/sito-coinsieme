const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
const urls=require('/tmp/browser-links.json');
let fail=0;
await Promise.all([0,1,2].map(async()=>{while(urls.length){
const u=urls.shift(),p=await browser.newPage();
try{
const r=await p.goto(u,{waitUntil:'domcontentloaded',timeout:35000});
if(u.includes('coinsieme.it/'))await p.locator('#'+u.split('#')[1]).waitFor({timeout:5000});
console.log('RESULT',r.status(),u, (await p.title()).slice(0,100));
assert.equal(r.status(),200);
if(u.startsWith('https://www.prenatal.com/store/')){
 const expected=u.includes('romanina')?['ALIMENA 21','0672670340']:['TUSCOLANA 761/A','0676907134'];
 assert.equal(p.url(),u);
 const body=(await p.locator('body').innerText()).toUpperCase().replace(/\s+/g,' ');
 assert(body.includes(expected[0])&&body.replace(/\s/g,'').includes(expected[1]),'Scheda negozio non verificata');
}
}catch(e){console.log('BLOCK',u,e.message.slice(0,85));fail++}finally{await p.close()}
}}));
await browser.close();assert.equal(fail,0)
})()

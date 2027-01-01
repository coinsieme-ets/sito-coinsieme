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
assert.equal(r.status(),200)
if(u.includes("romamobilita.it/contatti")){const t=await p.locator("body").innerText();assert.match(t,/Troiani/i);assert.match(t,/BIS/);assert(t.replace(/\D/g,"").includes("0657003"))}
}catch(e){console.log('BLOCK',u,e.message.slice(0,85));fail++}finally{await p.close()}
}}));
await browser.close();assert.equal(fail,0)
})()

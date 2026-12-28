const {chromium}=require('playwright'),fs=require('fs'),a=require('assert/strict'),{guides}=require('./guide-whatsapp');
const origin=process.argv[2];
async function open(p,slug){
 const path='/articoli/'+slug+'/';
 await p.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
 const res=await p.goto(origin+path,{waitUntil:'domcontentloaded'});
 a.equal(res.status(),200);a.equal(res.url(),origin+path);
 a.deepEqual(await res.body(),fs.readFileSync('_site'+path+'index.html'));
 a.equal(await p.locator('link[rel=canonical]').getAttribute('href'),'https://www.coinsieme.it'+path);
}
(async()=>{let b=await chromium.launch({channel:'chrome'});
try{
for(const width of [320,390,1280]){
for(const slug of guides){
 const p=await b.newPage({viewport:{width,height:850}});
 const url='https://www.coinsieme.it/articoli/'+slug+'/';
 await open(p,slug);
 await p.evaluate(()=>history.replaceState(null,'','?segreto=1#test'));
 const links=p.locator('#guide-actions a');
 a.equal(await links.count(),2);
 a.equal(await links.first().getAttribute('href'),'https://wa.me/?text='+encodeURIComponent(url));
 a.equal(await links.last().getAttribute('href'),'https://wa.me/393757869684');
 await p.evaluate(()=>{window.hits=[];window.gtag=(...v)=>hits.push(v);window.ok=false;window._iub={cs:{api:{getPreferences:()=>({purposes:{4:window.ok}})}}};document.addEventListener('click',e=>e.preventDefault(),true)});
 await p.keyboard.press('Tab');await links.first().focus();
 for(let i=0;i<2;i++){
 const l=links.nth(i);a(await l.evaluate(e=>e===document.activeElement&&getComputedStyle(e).outlineWidth==='3px'));
 const box=await l.boundingBox();a(box.x>=0&&box.x+box.width<=width+1&&box.height>=44);
 await p.keyboard.press('Enter'); await p.keyboard.press('Tab');
 }
 a.equal(await p.evaluate(()=>hits.length),0);
 await p.evaluate(()=>{window.ok=true;document.querySelectorAll('#guide-actions a').forEach(x=>x.click())});
 const hits=await p.evaluate(()=>hits);a.deepEqual(hits.map(h=>h[1]),['guide_whatsapp_share_open','guide_whatsapp_help_open']);a(!JSON.stringify(hits).includes('segreto'));
 await p.evaluate(()=>{Object.defineProperty(navigator,'clipboard',{value:{writeText:async x=>window.copied=x},configurable:true})});
 const copy=p.locator('#guide-copy button');await copy.click();a.equal(await p.evaluate(()=>window.copied),url);
 await p.evaluate(()=>{Object.defineProperty(navigator,'clipboard',{value:null})});await copy.click();a(await p.locator('#guide-copy input').isVisible());
 if(slug.startsWith('assistenza'))await p.locator('#guide-actions').screenshot({path:'/tmp/wa'+width+'.png'});
 console.log(width,slug,'OK');await p.close();
 const off=await b.newPage({javaScriptEnabled:false,viewport:{width,height:800}});
 await open(off,slug);
 a.equal(await off.locator('#guide-actions a').count(),2);
 await off.locator('#guide-copy summary').click();
 a.equal(await off.locator('#guide-copy input').inputValue(),url);
 a(await off.locator('#guide-copy input').isVisible());await off.close();
}
}
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1})

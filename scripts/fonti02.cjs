const {chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({channel:'chrome'});
 try{
 for(const u of ["https://labiperione.it/?page_id=1298"]){
 const p=await b.newPage();
 try{
 const res=await p.goto(u,{waitUntil:'domcontentloaded',timeout:40000});
 await p.waitForTimeout(4500);
 if(res.status()!==200||!/prelievi a domicilio/i.test(await p.title()))throw Error("Iperione non confermato")
 console.log(res.status(),u,p.url(),await p.title(),(await p.locator('body').innerText()).slice(0,140));
 if(u.endsWith('pdf')){
 const r=await p.request.get(u);
 console.log('PDF',r.status(),(await r.body()).slice(0,6).toString());
 }
 }catch(e){process.exitCode=1;console.log(e.message.slice(0,100))}
 }
 }finally{await b.close()}
})();

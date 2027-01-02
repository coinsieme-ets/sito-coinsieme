const {chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({channel:'chrome'});
 try{
 for(const u of ["https://www.salute.gov.it/new/it/tema/esenzioni-dal-ticket/ticket-ed-esenzioni/","https://www.salute.gov.it/new/sites/default/files/DM_tariffe_RM_signed.pdf","https://labiperione.it/?page_id=1296"]){
 const p=await b.newPage();
 try{
 const res=await p.goto(u,{waitUntil:'domcontentloaded',timeout:40000});
 await p.waitForTimeout(4500);
 console.log(res.status(),u,p.url(),await p.title(),(await p.locator('body').innerText()).slice(0,140));
 if(u.endsWith('pdf')){
 const r=await p.request.get(u);
 console.log('PDF',r.status(),(await r.body()).slice(0,6).toString());
 }
 }catch(e){console.log(e.message.slice(0,100))}
 }
 }finally{await b.close()}
})();

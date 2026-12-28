const fs=require('node:fs'),assert=require('node:assert/strict');
const {guides,enhance}=require('./guide-whatsapp');
for(const slug of guides){
 const file='articoli/'+slug+'/index.html',html=fs.readFileSync('_site/'+file,'utf8');
 const next=enhance(html,slug);
 assert.notEqual(next,html);
 assert.equal(enhance(next,slug),next);
 assert.equal(next,enhance(html,slug));
 assert.equal(enhance(html,'estraneo'),html);
 const canonical='https://www.coinsieme.it/articoli/'+slug+'/';
 const tpl=fs.readFileSync('templates/articolo-template.html','utf8').replaceAll('{{CANONICAL_URL}}',canonical);
 const block=s=>s.slice(s.indexOf('<section id="guide-actions"'),s.indexOf('<!-- Condivisione -->')).trim();
 assert(block(next).length>500);
 assert.equal(block(next),block(enhance(tpl,slug)));
 fs.writeFileSync('_site/'+file,next);
}

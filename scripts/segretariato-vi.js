'use strict';
// The VI originals are signed historical inputs. Use the current catalog for contact details.
const fs=require('fs'),path=require('path'),assert=require('assert/strict');
const pages=new Map([['bisogni-vi.html',2],['municipio-vi/sollievo.html',2],['municipio-vi/card-giver.html',1],['municipio-vi/progetto-di-vita.html',1]]);
module.exports=function update(rel,html){
 if(!pages.has(rel))return html;
 const current=fs.readFileSync(path.join(__dirname,'../content/sportello/catalogo-unico.html'),'utf8');
 const match=current.match(/Segretariato sociale del Municipio VI \(Accoglienza-PUA\)\. ([^<]+) Telefoni: (.*?)\.<\/p>/);
 assert(match,'Recapiti municipali assenti');
 const [,address,numbers]=match;
 const old='<a href="tel:062018165">06 2018165</a>';
 assert.equal(html.split(old).length-1,pages.get(rel));
 const next=html.replace(old+', via Natale Balbiani snc. Chiama prima di andare.',numbers+'. '+address)
  .replace(old+'. Sede e turni da confermare telefonicamente.',numbers+'. '+address)
  .replaceAll(old,numbers);
 assert(!next.includes('2018165')&&next.includes(address));
 return next;
}

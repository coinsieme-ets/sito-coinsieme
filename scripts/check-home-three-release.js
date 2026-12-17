'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {parse,all,attrs,slice,newsBand}=require('./news-sections');
const has=(n,cls)=>(attrs(n).class||'').split(/\s+/).includes(cls);
function verify(base,site,diff){
 const asset=require('./home-layout').ASSET;
 assert.ok(diff.added.every(n=>n===asset),'Aggiunta fuori perimetro');assert.equal(diff.removed.length,0,'Nessuna rimozione autorizzata');
 assert.ok(diff.changed.every(n=>n==='index.html'||n===asset),'Modifiche fuori dalla homepage');
 const approved=fs.readFileSync(path.join(__dirname,'../preview/home-dinamica/home-respiro.css'));
 assert.ok(fs.readFileSync(path.join(site,asset)).equals(approved),'CSS diverso dall anteprima approvata');
 const before=fs.readFileSync(path.join(base,'index.html'),'utf8'),after=fs.readFileSync(path.join(site,'index.html'),'utf8');
 const outside=html=>html.replace(newsBand(html),'').replace(/<meta name="coinsieme-public-state" content="[a-f0-9]{64}">/,'').replace(/<link\b[^>]*href="\/assets\/home-dinamica\/home-respiro\.css(?:\?[^"]*)?"[^>]*>/,'');
 assert.equal(outside(after),outside(before),'Homepage alterata fuori dalle tre sezioni');
 const old=all(parse(before),n=>has(n,'info-story'));
 const oldColumns=all(parse(before),n=>has(n,'info-column'));
 const columns=all(parse(after),n=>has(n,'info-column'));assert.equal(columns.length,3);
 const counts=[];
 for(const [index,column] of columns.entries()){
  const stories=all(column,n=>has(n,'info-story'));assert.equal(stories.length,3,'Tre notizie per sezione');
  assert.deepEqual(stories.map(n=>attrs(n)['data-news-id']),all(oldColumns[index],n=>has(n,'info-story')).slice(0,3).map(n=>attrs(n)['data-news-id']),'Selezione diversa dalle prime tre della versione approvata');
  for(const story of stories){const previous=old.find(x=>attrs(x)['data-news-id']===attrs(story)['data-news-id']);assert.ok(previous,'Notizia estranea aggiunta');assert.equal(slice(after,story),slice(before,previous),'Contenuto o copertina modificati');}
  counts.push(stories.length);
 }
 return {result:'PASS',columns:counts,changed:diff.changed,added:diff.added,removed:diff.removed,unchanged:diff.unchanged,approvedStylesheet:true,archivesUnchanged:true,retainedCardsIdentical:true};
}
module.exports={verify};
if(require.main===module){const [base,site,file]=process.argv.slice(2);const result=verify(base,site,JSON.parse(fs.readFileSync(file,'utf8')));fs.mkdirSync('scratch',{recursive:true});fs.writeFileSync('scratch/home-three-verification.json',JSON.stringify(result,null,2));console.log(JSON.stringify(result));}

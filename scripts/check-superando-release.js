'use strict';
const fs=require('node:fs'),path=require('node:path'),parse5=require('parse5'),crypto=require('node:crypto');
const {all,attrs,first}=require('./news-sections');
const grants=require('../content/rassegna/image-rights.json').authorizations;
function normalized(html){
 const doc=parse5.parse(html);
 function visit(node){
  if(node.attrs){
   const a=attrs(node);
   if(a.name==='coinsieme-public-state')node.attrs=node.attrs.filter(x=>x.name!=='content');
   const cls=(a.class||'').split(/\s+/);
   if(cls.includes('info-thumbnail')){node.childNodes=[];node.attrs=node.attrs.map(x=>x.name==='class'?{name:'class',value:'info-thumbnail'}:x);}
   else node.attrs=node.attrs.map(x=>x.name==='class'?{...x,value:x.value.replace(/\bhas-cover\b/g,'has-graphic')}:x);
  }
  node.childNodes=(node.childNodes||[]).filter(child=>{
   const a=attrs(child),cls=(a.class||'').split(/\s+/);
   return !cls.some(x=>['news-page-cover','news-page-graphic','info-photo-credit'].includes(x))&&!(child.tagName==='meta'&&/^(og:image(?::.*)?|twitter:image(?::.*)?)$/.test(a.property||a.name||''));
  });
  for(const child of node.childNodes)visit(child);
 }
 visit(doc);return parse5.serialize(doc);
}
function verify(base,site,diff){
 if(diff.removed.length)throw Error('Rimozioni non autorizzate');
 const images=new Map(grants.map(x=>[x.path.slice(1),x]));
 const digest=file=>crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
 const shared=new Set(['index.html','rassegna.html','rassegna/attualita/index.html','rassegna/notizie-utili/index.html','rassegna/domotica-e-innovazione/index.html']);
 const checked=[];
 for(const name of diff.changed){
  if(images.has(name)){if(digest(path.join(site,name))!==images.get(name).sha256)throw Error('Hash copertina diverso');continue;}
  if(diff.added.includes(name)||!name.endsWith('.html'))throw Error('File fuori perimetro: '+name);
  const before=fs.readFileSync(path.join(base,name),'utf8'),after=fs.readFileSync(path.join(site,name),'utf8');
  if(!shared.has(name)){
   if(!name.startsWith('rassegna/'))throw Error('Pagina fuori perimetro: '+name);
   const doc=parse5.parse(before),main=first(doc,n=>n.tagName==='main');
   const links=all(main||doc,n=>n.tagName==='a').map(n=>attrs(n).href);
   if(!grants.some(g=>links.includes(g.source)))throw Error('Notizia non autorizzata alla modifica: '+name);
  }
  if(normalized(before)!==normalized(after))throw Error('Contenuti o struttura estranei modificati: '+name);
  checked.push(name);
 }
 for(const grant of grants)if(!fs.existsSync(path.join(site,grant.path.slice(1)))||digest(path.join(site,grant.path.slice(1)))!==grant.sha256)throw Error('Copertina approvata assente o diversa');
 const rights=require('./check-news-rights').verify(site);
 if(rights.authorizedImages<grants.length)throw Error('Ripristino copertine incompleto');
 return {result:'PASS',authorizedSources:grants.length,changed:diff.changed,added:diff.added,removed:diff.removed,unchanged:diff.unchanged,checkedHtml:checked,rights};
}
module.exports={normalized,verify};
if(require.main===module){const [base,site,file]=process.argv.slice(2);const result=verify(base,site,JSON.parse(fs.readFileSync(file,'utf8')));fs.mkdirSync('scratch',{recursive:true});fs.writeFileSync('scratch/superando-cover-verification.json',JSON.stringify(result,null,2));console.log(JSON.stringify(result));}

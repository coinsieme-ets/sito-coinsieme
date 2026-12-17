'use strict';
const fs=require('node:fs'),path=require('node:path');
const {parse,all,first,attrs,model}=require('./news-sections'),{authorization}=require('./news-image-rights');
const ORIGIN='https://www.coinsieme.it';
function verify(root){
 const records=model(fs.readFileSync(path.join(root,'rassegna.html'),'utf8'),root),files=[];
 function walk(dir){for(const e of fs.readdirSync(dir,{withFileTypes:true})){const p=path.join(dir,e.name);if(e.isDirectory())walk(p);else if(e.isFile()&&e.name.endsWith('.html'))files.push(p);}}walk(path.join(root,'rassegna'));
 files.push(path.join(root,'rassegna.html'),path.join(root,'index.html'));
 let images=0;
 for(const file of files){
  const doc=parse(fs.readFileSync(file,'utf8')),isHome=file===path.join(root,'index.html');
  const scope=isHome?first(doc,n=>attrs(n)['data-news-sections']==='v1'):first(doc,n=>n.tagName==='main');
  if(!scope){if(isHome)throw Error('Homepage priva delle tre sezioni');continue;}
  const links=all(scope,n=>n.tagName==='a'&&attrs(n).href).map(n=>new URL(attrs(n).href,ORIGIN).href);
  const pageItem=records.find(x=>links.includes(x.sourceUrl));
  for(const image of all(scope,n=>n.tagName==='img')){
   let record=pageItem;
   for(let p=image.parentNode;p&&p!==scope;p=p.parentNode){const id=attrs(p)['data-news-id'];if(id){record=records.find(x=>x.id===id);break;}}
   const grant=record&&authorization(record.sourceUrl,root);
   if(!grant||new URL(attrs(image).src,ORIGIN).pathname!==grant.path)throw Error('Immagine news priva di autorizzazione: '+path.relative(root,file));
   images++;
  }
  if(!isHome&&!file.endsWith(path.sep+'index.html')&&all(doc,n=>n.tagName==='meta'&&/^(og:image(?::.*)?|twitter:image(?::.*)?)$/.test(attrs(n).property||attrs(n).name||'')).length&&!authorization(pageItem?.sourceUrl||'',root))throw Error('Metadati foto news privi di autorizzazione: '+file);
 }
 return {pages:files.length,records:records.length,authorizedImages:images,unverifiedImages:0};
}
module.exports={verify};
if(require.main===module)console.log(JSON.stringify(verify(path.resolve(process.argv[2]||'.'))));

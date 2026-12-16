'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
function references(html){return JSON.parse(require('node:child_process').execFileSync(process.platform==='win32'?'python':'python3',[path.join(__dirname,'home-image-links.py')],{input:html,encoding:'utf8'}));}
function repair(generated,output,allowed,selection){
 const variants=new Set();
 for(const item of [selection.cover,...selection.articles].filter(Boolean)){
  if(!item.image)continue;
  const url=new URL(item.image,'https://www.coinsieme.it/');if(url.origin!=='https://www.coinsieme.it')continue;
  const original=path.join(generated,decodeURIComponent(url.pathname).replace(/^\//,''));
  if(!fs.existsSync(original))continue;
  const key=crypto.createHash('sha256').update(fs.readFileSync(original)).digest('hex').slice(0,16);
  for(const size of [480,1120])variants.add('assets/home-dinamica/media/'+key+'-'+size+'.webp');
 }
 const refs=references(fs.readFileSync(path.join(output,'index.html'),'utf8'));
 for(const name of refs){
  if(fs.existsSync(path.join(output,name)))continue;
  if(!variants.has(name)||!fs.existsSync(path.join(generated,name)))throw Error('Immagine homepage mancante: '+name);
  fs.mkdirSync(path.dirname(path.join(output,name)),{recursive:true});fs.copyFileSync(path.join(generated,name),path.join(output,name),fs.constants.COPYFILE_EXCL);allowed.add(name);
 }
 return refs;
}
async function validate(root){
 const refs=references(fs.readFileSync(path.join(root,'index.html'),'utf8')),report=[];
 for(const name of refs){
  const file=path.join(root,name);if(!fs.existsSync(file))throw Error('Immagine homepage mancante: '+name);
  const info=await require('sharp')(fs.readFileSync(file)).metadata();if(!info.width||!info.height)throw Error('Immagine homepage non decodificabile: '+name);
  report.push({path:name,width:info.width,height:info.height});
 }
 return report;
}
module.exports={references,repair,validate};
if(require.main===module)validate(process.argv[2]).then(report=>console.log(JSON.stringify({homepageImages:report}))).catch(e=>{console.error(e.message);process.exitCode=1;});

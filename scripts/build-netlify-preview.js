'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),{parse}=require('parse5');
const ORIGIN='https://www.coinsieme.it';
const digest=b=>crypto.createHash('sha256').update(b).digest('hex');
function publicPath(input){
 let u;try{u=new URL(input,ORIGIN);}catch{return null;}
 if(u.origin!==ORIGIN)return null;
 let name;try{name=decodeURIComponent(u.pathname).replace(/^\//,'');}catch{return null;}
 if(name.startsWith('/')||name.includes(':')||name.includes('\\')||name.includes('\0')||name.split('/').some(s=>s==='..'||(s.startsWith('.')&&s!=='.c')))return null;
 if(name.split('/').includes('.c')&&!/^(?:articoli|pubblicazioni-alcuni-eroi-del-nostro-tempo)\/\.c\//.test(name))return null;
 if(/^(?:admin|content|scratch|docs|scripts|templates|preview|node_modules|netlify|release-[^/]+|_)[^/]*(?:\/|$)/i.test(name))return null;
 if(!name||name.endsWith('/'))name+='index.html';
 if(!/\.(?:html|css|js|json|xml|png|jpe?g|gif|webp|heic|heif|svg|ico|woff2?|ttf|mp3|m4a|ogg|mp4|pdf)$/i.test(name))return null;
 return name;
}
function references(bytes,name){
 const links=[];
 if(/\.(html|xml)$/i.test(name)){
  function walk(n){for(const a of n.attrs||[])if(['src','href','poster'].includes(a.name))links.push(new URL(a.value,new URL(name,ORIGIN+'/')).href);
   if(n.tagName==='loc')links.push((n.childNodes||[]).map(c=>c.value||'').join(''));
   for(const c of n.childNodes||[])walk(c);
  }
  walk(parse(bytes.toString('utf8')));
 }else if(name.endsWith('.css')){
  for(const m of bytes.toString('utf8').matchAll(/url\(\s*['"]?([^'"\s)]+)['"]?\s*\)/g))links.push(new URL(m[1],new URL(name,ORIGIN+'/')).href);
 }
 return links.map(publicPath).filter(Boolean);
}
async function download(name){
 const url=ORIGIN+'/'+name.split('/').map(encodeURIComponent).join('/');
 for(let attempt=0;attempt<4;attempt++){
  try{
   const r=await fetch(url,{headers:{'Cache-Control':'no-cache','Accept-Encoding':'identity'},redirect:'manual',signal:AbortSignal.timeout(60000)});
   if(r.status===404||r.status===410)return null;
   if([429,502,503,504].includes(r.status)&&attempt<3){await new Promise(r=>setTimeout(r,2000*(attempt+1)));continue;}
   if(!r.ok||r.status!==200)throw Error('HTTP '+r.status+' per '+name);
   const bytes=Buffer.from(await r.arrayBuffer());if(bytes.length>32*1024*1024)throw Error('File troppo grande: '+name);return bytes;
  }catch(e){if(attempt===3)throw e;await new Promise(r=>setTimeout(r,2000*(attempt+1)));}
 }
}
function approvedOverrides(root,rows){
 if(!Array.isArray(rows))throw Error('Elenco override non valido');
 const seen=new Set();return rows.map(row=>{
  if(!row||publicPath(row.path)!==row.path||seen.has(row.path)||!row.reason||!/^[a-f0-9]{64}$/.test(row.sha256||''))throw Error('Override non autorizzato');seen.add(row.path);
  // Editorial data and generated news require the production authorization chain.
  if(/^(?:articoli|rassegna|assets\/home-dinamica)\//.test(row.path)||['index.html','rassegna.html','articoli.html','sitemap.xml'].includes(row.path)||row.path.endsWith('.json'))throw Error('Contenuto editoriale non sostituibile in anteprima');
  const file=path.resolve(root,row.path);if(!file.startsWith(path.resolve(root)+path.sep)||fs.lstatSync(file).isSymbolicLink())throw Error('Percorso override non sicuro');
  let component=path.resolve(root);for(const part of row.path.split('/')){component=path.join(component,part);if(fs.lstatSync(component).isSymbolicLink())throw Error('Componente override simbolico');}
  const bytes=fs.readFileSync(file);if(digest(bytes)!==row.sha256)throw Error('Hash override diverso dall approvato: '+row.path);return {...row,bytes};
 });
}
async function build({root=path.join(__dirname,'..'),seeds,overrides,read=download,output=path.join(root,'_netlify-preview')}={}){
 if(path.resolve(output)!==path.join(path.resolve(root),'_netlify-preview'))throw Error('Output non isolato');
 const rows=approvedOverrides(root,overrides||[]);
 if(fs.existsSync(output)){if(fs.lstatSync(output).isSymbolicLink())throw Error('Output simbolico');fs.rmSync(output,{recursive:true});}
 fs.mkdirSync(output,{recursive:true});
 const queue=[...new Set(['index.html','sitemap.xml',...(seeds||[])].map(publicPath).filter(Boolean))],seen=new Set(),hashes={},missing=[];let total=0;
 // Only current public HTTP responses enter the preview; never copy the checkout.
 for(let offset=0;offset<queue.length;){
  if(queue.length>2500)throw Error('Troppe risorse pubbliche');
  const batch=[];while(offset<queue.length&&batch.length<4){const n=queue[offset++];if(!seen.has(n)){seen.add(n);batch.push(n);}}
  for(const [name,bytes] of await Promise.all(batch.map(async n=>[n,await read(n)]))){
   if(!bytes){missing.push(name);continue;}total+=bytes.length;if(total>400*1024*1024)throw Error('Anteprima troppo grande');
   hashes[name]=digest(bytes);const dest=path.join(output,name);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,bytes);
   for(const ref of references(bytes,name))if(!seen.has(ref)&&!queue.includes(ref))queue.push(ref);
  }
 }
 for(const name of ['index.html','sitemap.xml','anteprima-sportello/index.html'])if(!hashes[name])throw Error('Pagina pubblica obbligatoria assente: '+name);
 for(const row of rows){const target=path.join(output,row.path);fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,row.bytes);}
 const banner='<aside aria-label="Anteprima tecnica" style="padding:12px;background:#fff3c4;color:#252525;font:16px/1.5 sans-serif">Anteprima tecnica: contenuti dal sito pubblico. Modifiche del ramo applicate solo se elencate e verificate nel registro di anteprima.</aside>';
 for(const name of Object.keys(hashes).filter(n=>n.endsWith('.html'))){const file=path.join(output,name);fs.writeFileSync(file,fs.readFileSync(file,'utf8').replace(/(<body\b[^>]*>)/i,'$1'+banner));}
 fs.writeFileSync(path.join(output,'robots.txt'),'User-agent: *\nDisallow: /\n');
 fs.writeFileSync(path.join(output,'_headers'),"/*\n  X-Robots-Tag: noindex, nofollow, noarchive\n  Content-Security-Policy: connect-src 'self'; form-action 'none'; frame-src 'none'; script-src 'self' 'unsafe-inline'\n  Cache-Control: no-store\n");
 const result={origin:ORIGIN,generatedAt:new Date().toISOString(),publicFiles:Object.keys(hashes).length,missing,overrides:rows.map(({bytes,...r})=>r),sha256:hashes,airtableWrites:0,productionBuild:false};
 fs.mkdirSync(path.join(root,'scratch'),{recursive:true});fs.writeFileSync(path.join(root,'scratch/netlify-preview-report.json'),JSON.stringify(result,null,2));
 return result;
}
module.exports={publicPath,references,approvedOverrides,build,digest};
if(require.main===module){
 if(process.env.CONTEXT!=='deploy-preview')throw Error('Build consentita solo nel contesto Netlify deploy-preview');
 const config=require('../netlify-preview/public-paths.json');
 build({seeds:config.paths,overrides:require('../netlify-preview/overrides.json')}).then(r=>console.log('Anteprima isolata: '+r.publicFiles+' file pubblici attuali, '+r.overrides.length+' override autorizzati; zero accessi Airtable')).catch(e=>{console.error(e.message);process.exitCode=1;});
}

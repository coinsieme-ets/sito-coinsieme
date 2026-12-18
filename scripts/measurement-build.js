'use strict';
const fs=require('node:fs'),path=require('node:path'),parse5=require('parse5');
const assets=['js/measurement.js','js/measurement-start.js','js/measurement-consent.js'];
const enabled=()=>process.env.MEASUREMENT_CANDIDATE==='1'||fs.existsSync(path.join(__dirname,'../content/measurement/approved.json'));
const attr=(n,k)=>n.attrs?.find(a=>a.name===k)?.value;
function walk(n,fn){fn(n);for(const c of n.childNodes||[])walk(c,fn);}
function rewrite(html,name){
 if(!enabled())return html;
 if(!name.endsWith('.html')||/(?:^|\/)(?:preview|private|scratch|anteprima-sportello)(?:\/|$)|facsimile\.html$/.test(name))return html;
 const doc=parse5.parse(html,{sourceCodeLocationInfo:true}),edits=[];let head,canonical,blocked=false,cmp=false,installed=false;
 walk(doc,n=>{
  if(n.tagName==='head')head=n;
  if(n.tagName==='link'&&attr(n,'rel')==='canonical')canonical=attr(n,'href');
  if(n.tagName==='meta'&&((['robots','googlebot'].includes(attr(n,'name'))&&/noindex|none/i.test(attr(n,'content')||''))||attr(n,'http-equiv')?.toLowerCase()==='refresh'))blocked=true;
  if(n.tagName==='script'){
   const text=n.childNodes?.map(x=>x.value||'').join('')||'',src=attr(n,'src')||attr(n,'data-suppressedsrc')||'';
   if(src==='/js/measurement.js')installed=true;
   if(/iubenda_cs\.js/.test(src))cmp=true;
   if(/googletagmanager\.com\/gtag\/js/.test(src)||(/G-YY3TEDJ68N/.test(text)&&/gtag\s*\(/.test(text))){const l=n.sourceCodeLocation;edits.push({start:l.startOffset,end:l.endOffset,text:''});}
  }
 });
 if(installed||blocked||!head||!canonical?.startsWith('https://www.coinsieme.it/'))return html;
 walk(doc,n=>{
  if(n.tagName!=='meta'||attr(n,'http-equiv')?.toLowerCase()!=='content-security-policy')return;
  const directives=new Map((attr(n,'content')||'').split(';').map(s=>s.trim().split(/\s+/)).filter(x=>x[0]).map(([k,...v])=>[k,v]));
  const add=(key,values)=>{const current=(directives.get(key)||directives.get('default-src')||[]).filter(x=>x!=="'none'");directives.set(key,[...new Set([...current,...values])]);};
  add('script-src',["'self'",'https://cdn.iubenda.com','https://cs.iubenda.com','https://www.googletagmanager.com']);
  add('connect-src',['https://*.iubenda.com','https://*.google-analytics.com','https://*.analytics.google.com']);
  add('img-src',['data:','https://*.iubenda.com','https://*.google-analytics.com']);
  add('frame-src',['https://*.iubenda.com']);
  const l=n.sourceCodeLocation.attrs.content;
  edits.push({start:l.startOffset,end:l.endOffset,text:'content="'+[...directives].map(([k,v])=>[k,...v].join(' ')).join('; ')+'"'});
 });
 const start=head.sourceCodeLocation.startTag.endOffset,end=head.sourceCodeLocation.endTag.startOffset;
 edits.push({start,end:start,text:'<script src="/js/measurement.js"></script>'});
 let tags='';
 if(!cmp)tags+='<script src="/js/measurement-consent.js"></script><script src="https://cdn.iubenda.com/cs/gpp/stub.js"></script><script src="https://cdn.iubenda.com/cs/iubenda_cs.js" async charset="UTF-8"></script>';
 tags+='<script type="text/plain" class="_iub_cs_activate" data-iub-purposes="4" data-suppressedsrc="/js/measurement-start.js"></script>';
 edits.push({start:end,end,text:tags});
 for(const e of edits.sort((a,b)=>b.start-a.start))html=html.slice(0,e.start)+e.text+html.slice(e.end);
 return html;
}
function outputs(){return new Map(enabled()?assets.map(n=>[n,fs.readFileSync(path.join(__dirname,'..',n))]):[]);}
module.exports={rewrite,outputs,assets};

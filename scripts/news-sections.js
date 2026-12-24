'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),parse5=require('parse5');
const {card,esc}=require('./news-cards'),{authorization}=require('./news-image-rights');
const launch=require('../content/rassegna/launch-20261217.json');
const ORIGIN='https://www.coinsieme.it',STYLE='/assets/home-dinamica/news-sections.css';
const GROUPS=[['rassegna','Rassegna','Dalle fonti che seguiamo.','/rassegna/attualita/'],['news-utili','News utili','Informazioni per la vita quotidiana.','/rassegna/notizie-utili/'],['domotica-e-innovazione','Domotica e innovazione','Novità per abitare meglio, per tutti.','/rassegna/domotica-e-innovazione/']];
const attrs=n=>Object.fromEntries((n.attrs||[]).map(x=>[x.name,x.value]));
const has=(n,cls)=>(attrs(n).class||'').split(/\s+/).includes(cls);
function all(node,predicate){const found=[];function visit(n){if(predicate(n))found.push(n);for(const c of n.childNodes||[])visit(c);}visit(node);return found;}
const first=(n,p)=>all(n,p)[0];
const text=n=>!n?'':n.nodeName==='#text'?n.value:(n.childNodes||[]).map(text).join('');
const clean=n=>text(n).replace(/\s+/g,' ').trim();
const parse=s=>parse5.parse(s,{sourceCodeLocationInfo:true});
const slice=(s,n)=>s.slice(n.sourceCodeLocation.startOffset,n.sourceCodeLocation.endOffset);
function edit(s,changes){let end=s.length;for(const c of changes.sort((a,b)=>b.start-a.start)){if(c.end>end||c.start<0)throw Error('Modifiche HTML sovrapposte');s=s.slice(0,c.start)+c.value+s.slice(c.end);end=c.start;}return s;}
const replace=(node,value)=>({start:node.sourceCodeLocation.startOffset,end:node.sourceCodeLocation.endOffset,value});
const normalized=u=>require('./verify-publication').sourceUrl(u);
function section(item){return ({notizie_utili:'news-utili',domotica_innovazione:'domotica-e-innovazione',rassegna:'rassegna'})[item?.sezione]||'';}
function fileFor(root,href){const u=new URL(href,ORIGIN);if(u.origin!==ORIGIN)return null;const p=decodeURIComponent(u.pathname);const file=path.resolve(root,'.'+p+(p.endsWith('/')?'index.html':''));if(!file.startsWith(path.resolve(root)+path.sep))throw Error('Percorso news non sicuro');return file;}
function model(html,root,dataset=[]){
 const records=[];
 for(const node of all(parse(html),n=>n.tagName==='article'&&has(n,'rassegna-card'))){
  const heading=first(node,n=>/^h[1-3]$/.test(n.tagName||'')),link=first(heading||node,n=>n.tagName==='a'&&attrs(n).href);
  if(!heading||!link)throw Error('Scheda pubblica senza titolo o link');
  const href=attrs(link).href,recordId=(href.match(/rec[A-Za-z0-9]{14}/)||[])[0];
  const local=fileFor(root,href),page=local&&fs.existsSync(local)?parse(fs.readFileSync(local,'utf8')):null;
  const article=page&&(first(page,n=>n.tagName==='article')||first(page,n=>n.tagName==='main'));
  const paras=all(node,n=>n.tagName==='p'),sourceP=paras.find(n=>/^Fonte:/.test(clean(n)));
  const sourceLink=sourceP&&first(sourceP,n=>n.tagName==='a');
  const original=article&&(first(article,n=>n.tagName==='h1')||{});
  const originalLink=original&&first(original,n=>n.tagName==='a');
  const item=dataset.find(x=>recordId?[...(x.notizie||[]),...(x.segnalazioni||[])].includes(recordId):normalized(x.url_fonte)===normalized(new URL(href,ORIGIN).href));
  const sourceUrl=item?.url_fonte||(sourceLink&&attrs(sourceLink).href)||(originalLink&&attrs(originalLink).href)||new URL(href,ORIGIN).href;
  const pageSource=article&&all(article,n=>n.tagName==='p').find(n=>/^Fonte:/.test(clean(n)));
  const source=sourceP?clean(sourceP).replace(/^Fonte:\s*/,''):pageSource?clean(pageSource).replace(/^Fonte:\s*/,''):item?.fonte||clean(paras.find(n=>has(n,'meta'))).split('·')[0].trim()||'COINSIEME';
  const summary=paras.find(n=>has(n,'info-summary'))||paras.find(n=>!/^Fonte:|^A cura/.test(clean(n))&&!first(n,c=>c.tagName==='time')&&!has(n,'meta')&&!has(n,'info-nature'));
  const dates=all(article||node,n=>n.tagName==='time');
  const date=item?.data_fonte||((dates.length>1?attrs(dates[1]).datetime:attrs(first(node,n=>n.tagName==='time')||{}).datetime)||'').slice(0,10);
  const stored=attrs(first(node,n=>attrs(n)['data-section'])||{})['data-section'];
  const group=section(item)||(GROUPS.some(x=>x[0]===stored)?stored:'')||(clean(node).includes('NOTIZIA UTILE')||item?.fonte==='COINSIEME · Notizia utile'?'news-utili':'rassegna');
  const grant=authorization(sourceUrl,root);
  const image=first(node,n=>n.tagName==='img');
  const cover=grant?{src:grant.path,width:grant.width||Number(attrs(image||{}).width)||0,height:grant.height||Number(attrs(image||{}).height)||0}:null;
  const extraLinks=all(node,n=>n.tagName==='a'&&n!==link&&n!==sourceLink&&attrs(n).href&&new URL(attrs(n).href,ORIGIN).href!==new URL(sourceUrl,ORIGIN).href).filter(n=>{if(has(n,'info-thumbnail'))return false;for(let p=n.parentNode;p&&p!==node;p=p.parentNode)if(has(p,'info-photo-credit'))return false;return true;}).map(n=>({href:attrs(n).href,label:clean(n)}));
  const initial=launch.find(x=>x.source===sourceUrl);
  const storedId=attrs(first(node,n=>attrs(n)['data-news-id'])||{})['data-news-id'];
  if(initial?.houseAnchor){const href='/casa-che-si-prende-cura/#'+initial.houseAnchor;if(!extraLinks.some(x=>x.href===href))extraLinks.push({href,label:'Nella Casa che si prende cura'});}
  records.push({id:item?.id||storedId||recordId||'legacy-'+crypto.createHash('sha256').update(sourceUrl).digest('hex').slice(0,16),title:clean(heading),summary:clean(summary),source,sourceUrl,href,group,date,portalDate:item?.data_pubblicazione||attrs(dates[0]||{}).datetime?.slice(0,10)||'',cover,credit:cover?grant.credit:'',articleAuthor:grant?.articleAuthor||'',licenseUrl:grant?.licenseUrl||'',licenseLabel:grant?.licenseLabel||'',originalImage:grant?.originalImage||'',changeNotice:grant?.changeNotice||'',nature:item?.natura||initial?.nature||clean(first(node,n=>has(n,'info-nature'))),extraLinks,recordId});
 }
 if(!records.length)throw Error('Archivio pubblico vuoto');
 if(new Set(records.map(x=>x.id)).size!==records.length)throw Error('ID duplicati negli archivi');
 return records;
}
function creditMarkup(item){return '<p class="info-photo-credit">Immagine: '+esc(item.credit)+(item.licenseUrl?' · <a href="'+esc(item.licenseUrl)+'">'+esc(item.licenseLabel||'Licenza')+'</a>'+(item.originalImage?' · <a href="'+esc(item.originalImage)+'">Immagine originale</a>':''):'')+(item.changeNotice?' · '+esc(item.changeNotice):'')+(item.articleAuthor?' · Testo originale: '+esc(item.articleAuthor):'')+'</p>';}
function renderCard(item,options){const html=card(item,options);return item.cover&&item.credit?html.replace('</div></article>',creditMarkup(item)+'</div></article>'):html;}
function archiveCard(item){
 const html=renderCard(item,{heading:'h2'}).replace(/^<article /,'<div ').replace(/<\/article>$/,'</div>');
 const extras=(item.extraLinks||[]).filter(x=>x.label).map(x=>`<p><a href="${esc(x.href)}">${esc(x.label)}</a></p>`).join('');
 return `<article class="rassegna-card">${html}${extras}</article>`;
}
function addStyle(html){if(html.includes('href="'+STYLE+'"'))return html;return html.replace('</head>','<link rel="stylesheet" href="'+STYLE+'"></head>');}
function shell(title,url,body){return `<!doctype html><html lang="it"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)} | COINSIEME</title><meta name="description" content="${esc(title)}: notizie selezionate da COINSIEME con sintesi, date e collegamenti alle fonti."><link rel="canonical" href="${ORIGIN+url}"><link rel="stylesheet" href="${STYLE}"></head><body><main class="info-archive"><nav><a href="/">COINSIEME · Homepage</a> · <a href="/rassegna.html">Tutte le notizie</a></nav><h1>${esc(title)}</h1>${body}</main></body></html>`;}
function band(records,selected=[],strict=false){
 return '<section class="info-band" data-news-sections="v1" aria-label="Le tre sezioni informative"><div class="info-wrap info-columns">'+GROUPS.map(([key,title,intro,url])=>{
  const rows=records.filter(x=>x.group===key),wanted=new Map(selected.map((x,i)=>[normalized(x.url),i]));
  const preferred=rows.filter(x=>wanted.has(normalized(x.sourceUrl))||wanted.has(normalized(new URL(x.href,ORIGIN).href)));
  const rank=x=>wanted.get(normalized(x.sourceUrl))??wanted.get(normalized(new URL(x.href,ORIGIN).href));
  preferred.sort((a,b)=>rank(a)-rank(b));
  const limit=require('../preview/home-dinamica/policy.json').homeNewsLimit;
  if(!Number.isInteger(limit)||limit<1||limit>10)throw Error('Limite notizie per sezione non valido');
  const news=(strict?preferred:[...preferred,...rows.filter(x=>!preferred.includes(x))]).slice(0,limit);
  return `<section class="info-column" aria-labelledby="section-${key}"><h2 id="section-${key}">${title}</h2><p class="info-intro">${intro}</p>${news.map(x=>{const pick=selected[rank(x)];return renderCard(pick?.kind==='news'?{...x,portalDate:pick.portalDate,date:pick.missingSourceDate?'':pick.date}:x)}).join('')}<a class="info-more" href="${url}">Tutte le ${key==='news-utili'?'news utili':key==='rassegna'?'notizie della rassegna':'notizie tecnologiche'} →</a></section>`;
 }).join('')+'</div></section>';
}
function newsBand(html){const n=first(parse(html),n=>attrs(n)['data-news-sections']==='v1');return n?slice(html,n):null;}
function patchHome(html,records,selected,strict=false){
 const doc=parse(html),existing=first(doc,n=>attrs(n)['data-news-sections']==='v1'),changes=[];
 if(existing)changes.push(replace(existing,band(records,selected,strict)));
 else{
  const column=first(doc,n=>has(n,'news-column')),marker=first(doc,n=>has(n,'contribute-callout'));
  if(!column||!marker)throw Error('Struttura homepage non riconosciuta');
  changes.push(replace(column,''),{start:marker.sourceCodeLocation.startOffset,end:marker.sourceCodeLocation.startOffset,value:band(records,selected,strict)});
 }
 const output=addStyle(edit(html,changes));
 for(const cls of ['articles-column','cover']){
  const before=all(doc,n=>has(n,cls)).map(n=>slice(html,n));
  const after=all(parse(output),n=>has(n,cls)).map(n=>slice(output,n));
  if(JSON.stringify(before)!==JSON.stringify(after))throw Error('Articoli modificati fuori perimetro');
 }
 return output;
}
function sanitizePage(html,item,root){
 const grant=authorization(item.sourceUrl,root),doc=parse(html),article=first(doc,n=>n.tagName==='article')||first(doc,n=>n.tagName==='main');
 if(!article)return html;
 const changes=[],seen=new Set();let inserted=false;
 for(const img of all(article,n=>n.tagName==='img')){
  const src=attrs(img).src;if(grant&&new URL(src,ORIGIN).pathname===grant.path)continue;
  let node=img;for(let p=img.parentNode;p&&p!==article;p=p.parentNode)if(p.tagName==='figure'){node=p;break;}
  if(seen.has(node))continue;seen.add(node);
  const graphic=inserted||grant?'':card({...item,cover:null},{heading:'h2'}).match(/<a class="info-thumbnail info-graphic"[\s\S]*?<\/a>/)[0];inserted=true;
  changes.push(replace(node,graphic?`<div class="news-page-graphic" data-section="${esc(item.group)}">${graphic}</div>`:''));
 }
 const imageMeta=all(doc,n=>n.tagName==='meta'&&/^(og:image(?::.*)?|twitter:image(?::.*)?)$/.test(attrs(n).property||attrs(n).name||''));
 for(const meta of imageMeta)if(!grant||attrs(meta).content!==ORIGIN+grant.path)changes.push(replace(meta,''));
 if(grant&&!imageMeta.some(n=>attrs(n).property==='og:image'&&attrs(n).content===ORIGIN+grant.path)){
  const head=first(doc,n=>n.tagName==='head');
  if(head?.sourceCodeLocation?.endTag)changes.push({start:head.sourceCodeLocation.endTag.startOffset,end:head.sourceCodeLocation.endTag.startOffset,value:'<meta property="og:image" content="'+esc(ORIGIN+grant.path)+'">'});
 }
 const credit=first(article,n=>has(n,'info-photo-credit'));
 const permittedPhoto=grant&&all(article,n=>n.tagName==='img').some(n=>new URL(attrs(n).src,ORIGIN).pathname===grant.path);
 const existingGraphics=all(article,n=>has(n,'news-page-graphic'));
 if(grant){
  const figure='<figure class="news-page-cover" style="max-width:360px;margin:1rem auto"><img src="'+esc(grant.path)+'" alt="'+esc(grant.alt||item.title)+'"'+(grant.width&&grant.height?' width="'+Number(grant.width)+'" height="'+Number(grant.height)+'"':'')+' loading="lazy" decoding="async" style="max-width:100%;height:auto"></figure>';
  for(const [index,graphic] of existingGraphics.entries())changes.push(replace(graphic,!permittedPhoto&&index===0?figure:''));
  if(!permittedPhoto&&!existingGraphics.length){const heading=first(article,n=>n.tagName==='h1');if(!heading)throw Error('Copertina senza titolo news');changes.push({start:heading.sourceCodeLocation.endOffset,end:heading.sourceCodeLocation.endOffset,value:figure});}
  const value=creditMarkup(grant);
  if(credit&&slice(html,credit)!==value)changes.push(replace(credit,value));
  else if(!credit)changes.push({start:article.sourceCodeLocation.endTag.startOffset,end:article.sourceCodeLocation.endTag.startOffset,value});
 }else if(credit)changes.push(replace(credit,''));
 const existing=first(article,n=>has(n,'news-page-graphic'));
 if(!grant&&existing&&!changes.length){
  const graphic=card({...item,cover:null},{heading:'h2'}).match(/<a class="info-thumbnail info-graphic"[\s\S]*?<\/a>/)[0];
  const next=`<div class="news-page-graphic" data-section="${esc(item.group)}">${graphic}</div>`;
  if(slice(html,existing)!==next)changes.push(replace(existing,next));
 }
 return changes.length?addStyle(edit(html,changes)):html;
}
function removeUnusedNewsImages(root,allowed){
 const privateFolders=new Set(['node_modules','.git','scratch','content','scripts','preview','templates','data','.agents','.codex']);
 const files=[];function walk(dir){for(const e of fs.readdirSync(dir,{withFileTypes:true})){const p=path.join(dir,e.name);if(e.isDirectory()){if(dir!==root||!privateFolders.has(e.name))walk(p);}else if(e.isFile())files.push(p);}}walk(root);
 const registry=JSON.parse(fs.readFileSync(path.join(__dirname,'../content/rassegna/image-rights.json'),'utf8'));
 const permitted=new Set(registry.authorizations.map(x=>authorization(x.source,root)).filter(Boolean).map(x=>x.path.slice(1)));
 const textFiles=files.filter(p=>/\.(?:html|css|js|json|xml|svg)$/i.test(p));
 const references=textFiles.map(p=>fs.readFileSync(p,'utf8')).join('\n');
 const removed=[];
 for(const file of files){
  const name=path.relative(root,file).split(path.sep).join('/');
  if(!/^assets\/news\/(?:generated|source-cache)\/[a-f0-9]+\.(?:png|jpe?g|webp)$/i.test(name))continue;
  if(permitted.has(name))continue;
  const target=path.resolve(file),scope=path.resolve(root,'assets/news')+path.sep;
  if(!target.startsWith(scope))throw Error('Rimozione fuori dalla cartella immagini news');
  if(references.includes(path.basename(file)))continue;
  fs.unlinkSync(target);allowed.add(name);removed.push(name);
 }
 return removed;
}
function apply(root,{dataset=[],selection,allowed=new Set()}={}){
 const read=n=>fs.readFileSync(path.join(root,n),'utf8'),write=(n,s)=>{const file=path.join(root,n);fs.mkdirSync(path.dirname(file),{recursive:true});if(!fs.existsSync(file)||fs.readFileSync(file,'utf8')!==s){fs.writeFileSync(file,s);allowed.add(n);}};
 const archive=read('rassegna.html'),records=model(archive,root,dataset);
 const legacyHome=read('index.html');
 const selected=selection??all(parse(legacyHome),n=>n.tagName==='a'&&n.parentNode?.tagName==='h4').map(n=>({url:new URL(attrs(n).href,ORIGIN).href}));
 records.sort((a,b)=>(b.date||b.portalDate).localeCompare(a.date||a.portalDate)||a.id.localeCompare(b.id));
 const main=first(parse(archive),n=>n.tagName==='main');if(!main)throw Error('Archivio pubblico senza main');
 const intro='<h1>Rassegna stampa</h1><p>Le segnalazioni pubblicate da COINSIEME, con i collegamenti alle fonti.</p>';
 write('rassegna.html',addStyle(edit(archive,[{start:main.sourceCodeLocation.startTag.endOffset,end:main.sourceCodeLocation.endTag.startOffset,value:intro+records.map(archiveCard).join('\n')}])));
 for(const [key,title,,url] of GROUPS)write(url.slice(1)+'index.html',shell(title,url,records.filter(x=>x.group===key).map(archiveCard).join('\n')));
 write('index.html',patchHome(legacyHome,records,selected,Array.isArray(selection)));
 write(STYLE.slice(1),fs.readFileSync(path.join(__dirname,'../preview/home-dinamica/news-sections.css'),'utf8'));
 const pages=new Map();for(const item of records){const file=fileFor(root,item.href);if(file&&fs.existsSync(file)&&path.relative(root,file).split(path.sep).join('/').startsWith('rassegna/'))pages.set(path.relative(root,file).split(path.sep).join('/'),item);}
 const newsFiles=[];
 function discover(dir){for(const e of fs.readdirSync(dir,{withFileTypes:true})){const file=path.join(dir,e.name);if(e.isDirectory())discover(file);else if(e.isFile()&&e.name.endsWith('.html')&&e.name!=='index.html')newsFiles.push(file);}}
 discover(path.join(root,'rassegna'));
 for(const file of newsFiles){
  const name=path.relative(root,file).split(path.sep).join('/');if(pages.has(name))continue;
  const doc=parse(fs.readFileSync(file,'utf8')),main=first(doc,n=>n.tagName==='main');if(!main)continue;
  const links=all(main,n=>n.tagName==='a'&&attrs(n).href).map(n=>normalized(new URL(attrs(n).href,ORIGIN).href));
  const canonical=first(doc,n=>n.tagName==='link'&&attrs(n).rel==='canonical');
  const item=records.find(x=>links.includes(normalized(x.sourceUrl))||new URL(x.href,ORIGIN).href===attrs(canonical||{}).href);
  pages.set(name,item||require('./preserve-domotica').view(name,dataset)||{id:path.basename(file,'.html'),title:clean(first(main,n=>n.tagName==='h1')),sourceUrl:ORIGIN+'/'+name,href:'/'+name,group:'rassegna'});
 }
 for(const [name,item] of pages)write(name,sanitizePage(read(name),item,root));
 const removedImages=removeUnusedNewsImages(root,allowed);
 return {records:records.length,photos:records.filter(x=>x.cover).length,graphics:records.filter(x=>!x.cover).length,archives:GROUPS.map(x=>x[3]),removedImages,changed:[...allowed]};
}
module.exports={apply,model,patchHome,newsBand,sanitizePage,archiveCard,parse,all,attrs,first,slice};
if(require.main===module)console.log(JSON.stringify(apply(path.resolve(process.argv[2]||'.'),{dataset:JSON.parse(fs.readFileSync('content/rassegna/notizie-esterne.json','utf8'))}),null,2));

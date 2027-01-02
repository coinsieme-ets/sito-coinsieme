'use strict';
const fs=require('node:fs'),path=require('node:path'),parse5=require('parse5');
const OLD='/anteprima-sportello/',NEW='/sportello/',CSS='assets/rifiniture.css';
const attr=(n,k)=>n.attrs?.find(a=>a.name===k)?.value;
function walk(n,fn){fn(n);for(const c of n.childNodes||[])walk(c,fn);}
function files(dir){return fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?files(path.join(dir,e.name)):[path.join(dir,e.name)]);}
const doors='<section class="container rf-doors" aria-label="Tre porte per orientarti"><article><h2>Trova un servizio vicino a te</h2><p>Riferimenti, requisiti e contatti dei servizi nel territorio.</p><a href="/sportello/#cerca-servizio">Cerca un servizio</a></article><article><h2>Sportello di ascolto</h2><p>Un primo orientamento con i collaboratori della Fondazione. Solo messaggi.</p><a href="/sportello/#nota-ascolto">Scrivi allo Sportello</a></article><article><h2>La Casa che si prende cura</h2><p>Stanze, ausili e tecnologie per semplificare la vita quotidiana.</p><a href="/casa-che-si-prende-cura/">Entra nella Casa</a></article></section>';
function rewrite(html,name=''){
 const doc=parse5.parse(html,{sourceCodeLocationInfo:true}),edits=[];let tools,footer,head,csp='';
 walk(doc,n=>{if(n.tagName==='head')head=n;if(n.tagName==='footer')footer=n;if(n.tagName==='meta'&&attr(n,'http-equiv')?.toLowerCase()==='content-security-policy')csp=attr(n,'content')||'';if(name==='index.html'&&attr(n,'class')?.split(/\s+/).includes('community-tools'))tools=n;});
 const replaced=tools?.sourceCodeLocation;
 walk(doc,n=>{for(const a of n.attrs||[]){
  if(!['href','src','srcset','content'].includes(a.name)||!a.value.includes(OLD))continue;
  const internal=value=>value.startsWith(OLD)||/^https?:\/\/(?:www\.)?coinsieme\.it\/anteprima-sportello\//.test(value);
  if(a.name==='srcset'?!a.value.split(',').every(v=>internal(v.trim().split(/\s+/)[0])):!internal(a.value))continue;
  const loc=n.sourceCodeLocation?.attrs?.[a.name];if(!loc||(replaced&&loc.startOffset>=replaced.startOffset&&loc.endOffset<=replaced.endOffset))continue;
  edits.push({start:loc.startOffset,end:loc.endOffset,text:html.slice(loc.startOffset,loc.endOffset).replaceAll(OLD,NEW)});
 }});
 if(replaced)edits.push({start:replaced.startOffset,end:replaced.endOffset,text:doors});
 if(footer&&!html.includes('data-coinsieme-support-link')){const pos=footer.sourceCodeLocation.endTag.startOffset;edits.push({start:pos,end:pos,text:'<p class="container rf-support-link" data-coinsieme-support-link><a href="/sostienici/">Sostienici · 5×1000</a></p>'});}
 const stylePolicy=csp.match(/(?:^|;)\s*style-src\s+([^;]+)/)?.[1];
 if((!stylePolicy||stylePolicy.includes("'self'"))&&(footer||name==='sostienici/index.html')&&head&&!html.includes('href="/'+CSS+'"')){const pos=head.sourceCodeLocation.endTag.startOffset;edits.push({start:pos,end:pos,text:'<link rel="stylesheet" href="/'+CSS+'">'});}
 for(const e of edits.sort((a,b)=>b.start-a.start))html=html.slice(0,e.start)+e.text+html.slice(e.end);
 if(name==='index.html')html=require('./home01/build.cjs').home(html);
 if(name==='sportello/index.html')html=require('./lotti02/build.cjs').sport(html);
 return require('./measurement-build').rewrite(html,name);
}
function support(){return '<!doctype html><html lang="it"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Sostienici | Fondazione COINSIEME ETS</title><link rel="canonical" href="https://www.coinsieme.it/sostienici/"><meta name="robots" content="index,follow"><meta name="description" content="Sostieni autonomia e inclusione: codice fiscale e informazioni sul 5 per mille della Fondazione COINSIEME ETS."><link rel="stylesheet" href="/css/style.css"><link rel="stylesheet" href="/assets/rifiniture.css"></head><body><main class="container rf-support"><nav aria-label="Percorso"><a href="/">COINSIEME · Home</a> / Sostienici</nav><h1>Sostienici</h1><p>Aiutaci a rendere più semplici l’accesso ai servizi, l’autonomia e la partecipazione.</p><h2>Il 5×1000</h2><p>Codice fiscale della Fondazione COINSIEME ETS</p><p class="rf-cf">08429760583</p><p class="rf-verifica"><strong>Accreditamento annuale da verificare.</strong> Prima di indicare il beneficiario nella dichiarazione, verifica la presenza della Fondazione nell’elenco degli enti ammessi per l’anno di riferimento. Il codice fiscale, da solo, non attesta l’accreditamento.</p><h2>Come esprimere la scelta</h2><ol><li>Nella scheda per la destinazione del cinque per mille, individua il riquadro dedicato agli enti del Terzo settore.</li><li>Dopo aver verificato il beneficiario, firma nel riquadro e indica il suo codice fiscale.</li><li>Chiedi al CAF o al professionista che ti assiste se hai dubbi sulla compilazione.</li></ol><p><a href="https://infoprecompilata.agenziaentrate.gov.it/portale/scelte-8-5-e-2-per-mille">Istruzioni dell’Agenzia delle Entrate</a></p><h2>Altri modi per aiutarci</h2><p>Puoi proporre una collaborazione o mettere a disposizione una competenza.</p><a href="mailto:segreteria@coinsieme.it">Scrivi alla Fondazione</a><p>Non è attivo un pagamento online: contatta la Fondazione per informazioni sulle modalità di sostegno.</p><p><a href="/trasparenza.html">Documenti e trasparenza</a> · <a href="/sportello/">Sportello COINSIEME</a></p></main><footer><p class="container">Fondazione COINSIEME ETS · C.F. 08429760583 · <a href="https://www.iubenda.com/privacy-policy/40825462">Privacy</a></p></footer></body></html>\n';}
function apply(root){
 const changed=[];
 for(const file of files(root)){
  const name=path.relative(root,file).split(path.sep).join('/');let before,after;
  if(name.endsWith('.html')){before=fs.readFileSync(file,'utf8');after=rewrite(before,name);}
  else if(name.startsWith('assets/home-dinamica/')&&name.endsWith('.js')){before=fs.readFileSync(file,'utf8');after=before.replaceAll(OLD,NEW);}
  else continue;
  if(before!==after){fs.writeFileSync(file,after);changed.push(name);}
 }
 const page=path.join(root,'sostienici/index.html');fs.mkdirSync(path.dirname(page),{recursive:true});fs.writeFileSync(page,rewrite(support(),'sostienici/index.html'));changed.push('sostienici/index.html');
 const css=path.join(root,CSS);fs.mkdirSync(path.dirname(css),{recursive:true});fs.copyFileSync(path.join(__dirname,'../content/sportello/rifiniture.css'),css);changed.push(CSS);
 for(const [name,bytes] of require('./measurement-build').outputs()){fs.mkdirSync(path.dirname(path.join(root,name)),{recursive:true});fs.writeFileSync(path.join(root,name),bytes);}
 require('./home01/build.cjs').apply(root);
 require('./lotti02/build.cjs').apply(root);
 return changed;
}
module.exports={rewrite,support,apply,files,doors,CSS};

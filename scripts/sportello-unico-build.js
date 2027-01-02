'use strict';
const fs=require('node:fs'),path=require('node:path'),parse5=require('parse5');
const source=path.resolve(__dirname,'..');
function render(){
 const doc=parse5.parse(fs.readFileSync(path.join(source,'content/sportello/catalogo-unico.html'),'utf8'));
 const attr=(n,k)=>n.attrs?.find(a=>a.name===k)?.value;
 function walk(n){
  if(n.tagName==='meta'&&['description','og:description'].includes(attr(n,'name')||attr(n,'property')))n.attrs.find(a=>a.name==='content').value='Trova servizi e riferimenti per la tua zona, oppure scrivi ai collaboratori della Fondazione su WhatsApp. Solo messaggi.';
  if(n.tagName==='link'&&attr(n,'rel')==='canonical')n.attrs.find(a=>a.name==='href').value='https://www.coinsieme.it/sportello/';
  if(n.tagName==='meta'&&attr(n,'property')==='og:url')n.attrs.find(a=>a.name==='content').value='https://www.coinsieme.it/sportello/';
  if(attr(n,'id')==='sp-examples-note')n.childNodes=[{nodeName:'#text',value:'Esempi ispirati a richieste reali, nomi di fantasia.',parentNode:n}];
  for(const a of n.attrs||[])if(['href','src'].includes(a.name)&&a.value&&!/^(#|\/|[a-z]+:)/i.test(a.value))a.value='/anteprima-sportello/'+a.value;
  for(const c of [...(n.childNodes||[])])walk(c);
  if(n.tagName==='head')for(const c of parse5.parseFragment('<link rel="stylesheet" href="/sportello/styles/unico.css"><script src="/sportello/app/unico.js" defer></script>').childNodes){c.parentNode=n;n.childNodes.push(c);}
 }
 walk(doc);
 let html=parse5.serialize(doc);
 for(const [id,card] of Object.entries(require('../content/sportello/servizi-verificati.json').dipendenze.cards)){
  const marker='<details><summary>Come contattare il servizio del '+card.zone+'</summary>';
  if(html.split(marker).length!==2)throw Error('Zona SerD non univoca');
  const url='/sportello/schede/'+id+'/';
  html=html.replace(marker,'<h4>Servizi sociosanitari pubblici · ASL Roma 2</h4><p><a href="'+url+'">Aiuto per le dipendenze da droghe e alcol (SerD)</a></p><p><strong><a href="'+url+'#gioco">Aiuto per il gioco d’azzardo (ludopatia)</a></strong><br>Anche per i familiari</p>'+marker);
 }
 const services=require('../content/sportello/servizi-verificati.json');
 for(const [category,id,label] of [
  ['assistenza-municipale','anteo-saish','Assistenza domiciliare per persone con disabilità · Anteo SAISH'],
  ['sanita','appia-riabilitazione-capodarco','Riabilitazione in sede o a domicilio · Appia Riabilitazione Capodarco']
 ]){
  for(const zone of services[category].cards[id].zones){
   const marker='<details><summary>Come contattare il servizio del Municipio '+zone+'</summary>';
   if(html.split(marker).length!==2)throw Error('Zona Anteo non univoca');
   html=html.replace(marker,'<p class="percorso-anteo"><a href="/sportello/schede/'+id+'/">'+label+'</a></p>'+marker);
  }
 }
 return require('./public-refinements').rewrite(html.replace('</main>', '<p><a href="https://www.coinsieme.it/sportello/schede/">Podologia e psicoterapia a Roma Est · Consulta le schede</a></p></main>'),'sportello/index.html');
}
function bridge(tail=''){const target='/sportello/'+tail;return '<!doctype html><html lang="it"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Sportello COINSIEME: nuovo indirizzo</title><link rel="canonical" href="https://www.coinsieme.it'+target+'"><meta name="robots" content="noindex,follow"><meta http-equiv="Content-Security-Policy" content="default-src \'self\'; script-src \'self\'; object-src \'none\'; base-uri \'none\'"><script src="/sportello/app/redirect.js"></script><meta http-equiv="refresh" content="3;url='+target+'"></head><body><h1>Lo Sportello COINSIEME ha un indirizzo definitivo</h1><p><a href="'+target+'">Apri lo Sportello</a>. Se il passaggio non avviene automaticamente, usa questo collegamento.</p></body></html>\n';}
function outputs(){
 const out=new Map(),ref=require('./public-refinements'),base=path.join(source,'anteprima-sportello');
 for(const file of ref.files(base)){
  const rel=path.relative(base,file).split(path.sep).join('/');let bytes=fs.readFileSync(file);
  if(rel==='index.html'){out.set('sportello/index.html',Buffer.from(render()));out.set('anteprima-sportello/index.html',Buffer.from(bridge()));continue;}
  if(rel.endsWith('.html')){
   out.set('anteprima-sportello/'+rel,Buffer.from(bridge(rel.endsWith('/index.html')?rel.slice(0,-10):rel)));
   bytes=Buffer.from(ref.rewrite(require('./segretariato-vi')(rel,bytes.toString('utf8')),'sportello/'+rel));
   if(rel.endsWith('facsimile.html')&&!bytes.toString('utf8').includes('noindex'))bytes=Buffer.from(bytes.toString('utf8').replace('</head>','<meta name="robots" content="noindex,nofollow"></head>'));
  }else if(rel.endsWith('.js')||rel.endsWith('.css'))bytes=Buffer.from(bytes.toString('utf8').replaceAll('/anteprima-sportello/','/sportello/'));
  out.set('sportello/'+rel,bytes);
 }
 for(const name of ['sportello/app/unico.js','sportello/app/redirect.js','sportello/styles/unico.css'])out.set(name,fs.readFileSync(path.join(source,name)));
 out.set('assets/lotti02/menu.css',fs.readFileSync(path.join(source,'scripts/lotti02/menu.css')));
 out.set('assets/rifiniture.css',fs.readFileSync(path.join(source,'content/sportello/rifiniture.css')));
 out.set('sostienici/index.html',Buffer.from(ref.rewrite(ref.support(),'sostienici/index.html')));
 const pages=JSON.parse(require('node:child_process').execFileSync('python3',[path.join(__dirname,'sportello-schede.py')],{cwd:source,encoding:'utf8'}));
 for(const [name,html] of Object.entries(pages))out.set(name,Buffer.from(ref.rewrite(html,name)));
 for(const [name,bytes] of out)if(name.endsWith('.html'))out.set(name,Buffer.from(require('./measurement-build').rewrite(bytes.toString('utf8'),name)));
 for(const [name,bytes] of require('./measurement-build').outputs())out.set(name,bytes);
 return out;
}
function apply(root){
 for(const [name,bytes] of outputs()){fs.mkdirSync(path.dirname(path.join(root,name)),{recursive:true});fs.writeFileSync(path.join(root,name),bytes);}
 require('./public-refinements').apply(root);
 return {public:'/sportello/',redirect:'/anteprima-sportello/',anchorsPreserved:true};
}
module.exports={render,bridge,apply,outputs};
if(require.main===module)console.log(apply(path.resolve(process.argv[2]||source)));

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
  if(attr(n,'id')==='sp-examples-note')n.childNodes=[{nodeName:'#text',value:'Esempi ricostruiti da richieste ricevute, con nomi di fantasia e date esemplificative. Non sono recensioni.',parentNode:n}];
  for(const a of n.attrs||[])if(['href','src'].includes(a.name)&&a.value&&!/^(#|\/|[a-z]+:)/i.test(a.value))a.value='/anteprima-sportello/'+a.value;
  for(const c of [...(n.childNodes||[])])walk(c);
  if(n.tagName==='head')for(const c of parse5.parseFragment('<link rel="stylesheet" href="/sportello/styles/unico.css"><script src="/sportello/app/unico.js" defer></script>').childNodes){c.parentNode=n;n.childNodes.push(c);}
 }
 walk(doc);return parse5.serialize(doc);
}
function bridge(){return '<!doctype html><html lang="it"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Sportello COINSIEME: nuovo indirizzo</title><link rel="canonical" href="https://www.coinsieme.it/sportello/"><meta name="robots" content="noindex,follow"><meta http-equiv="Content-Security-Policy" content="default-src \'self\'; script-src \'self\'; object-src \'none\'; base-uri \'none\'"><script src="/sportello/app/redirect.js"></script><meta http-equiv="refresh" content="3;url=/sportello/"></head><body><h1>Lo Sportello COINSIEME ha un indirizzo definitivo</h1><p><a href="/sportello/">Apri lo Sportello</a>. Se il passaggio non avviene automaticamente, usa questo collegamento.</p></body></html>\n';}
function apply(root){
 for(const [name,text] of [['sportello/index.html',render()],['anteprima-sportello/index.html',bridge()]]){fs.mkdirSync(path.dirname(path.join(root,name)),{recursive:true});fs.writeFileSync(path.join(root,name),text);}
 for(const name of ['sportello/app/unico.js','sportello/app/redirect.js','sportello/styles/unico.css']){
  if(path.resolve(root)!==source){fs.mkdirSync(path.dirname(path.join(root,name)),{recursive:true});fs.copyFileSync(path.join(source,name),path.join(root,name));}
 }
 return {public:'/sportello/',redirect:'/anteprima-sportello/',anchorsPreserved:true};
}
module.exports={render,bridge,apply};
if(require.main===module)console.log(apply(path.resolve(process.argv[2]||source)));

'use strict';

const {createHash}=require('node:crypto');
const fs=require('node:fs');
const path=require('node:path');
const slug='roma-est-dove-ci-si-incontra';
const image='assets/editoriale/generated/'+slug+'.jpg';
// Show this transcription only alongside the exact Airtable artwork it describes.
const artwork='3e48d46b7c816aa83fa74feb8bc2dc8bd6f36c57916fa5a83aa0e64c3946cda1';
function matches(id,src,buffer){
 return id===slug&&String(src||'').replace(/^\//,'')===image&&Buffer.isBuffer(buffer)&&
  createHash('sha256').update(buffer).digest('hex')===artwork;
}
function forCover(id,src,buffer){
 if(id!==slug||String(src||'').replace(/^\//,'')!==image)return '';
 if(!buffer){
  try{buffer=fs.readFileSync(path.join(__dirname,'..',image));}
  catch(error){if(error.code==='ENOENT')return '';throw error;}
 }
 return matches(id,src,buffer)?render():'';
}
function render(){
 return `<div class="roma-infographic-mobile" style="display:none">
  <p class="roma-infographic-title"><strong>Censis: nuove solitudini e vecchie povertà</strong></p>
  <div class="roma-infographic-panel">
    <p><strong>Italia: chi dice di sentirsi solo</strong></p>
    <dl><div><dt>18–34 anni</dt><dd>31,8%</dd></div><div><dt>65 anni e più</dt><dd>17,6%</dd></div></dl>
  </div>
  <div class="roma-infographic-panel">
    <p><strong>Roma Est e Roma Capitale: anziani con meno di 11.000 € lordi l’anno</strong></p>
    <p>Tra chi ha dichiarato un reddito nel 2022.</p>
    <dl><div><dt>Municipi V, VI e VII</dt><dd>25,3%</dd></div><div><dt>Roma Capitale</dt><dd>22,7%</dd></div></dl>
  </div>
  <p>Luoghi vicini, accessibili e alla portata di tutti per potersi incontrare.</p>
  <p class="roma-infographic-source">Fonti: 60° Rapporto Censis, 2026; Roma Capitale, Annuario statistico 2024, tab. 13.14.</p>
  <p><a href="/${image}">Apri l’infografica originale</a></p>
 </div>`;
}
const stylesheet='<link rel="stylesheet" href="/css/roma-est-infographic.css?v=1">';
module.exports={forCover,render,stylesheet};

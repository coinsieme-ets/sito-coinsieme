'use strict';
// The isolated Muse release changed the public opening without changing Airtable.
// Bind the news snapshot to BOTH the generated state and the exact released article.
const {createHash}=require('node:crypto');
const {isDeepStrictEqual}=require('node:util');
const slug='cerchi-un-aiuto-vicino-a-casa-coinsieme-si-costruisce-con-te';
const digest='a244042bcdaecec5bd9c4123514e6601d8afdd255470d63510aec8b2184d1230';
const cover={id:slug,kind:'article',date:'2026-12-22',url:'/articoli/'+slug+'/',
 title:'Cerchi un aiuto vicino a casa? COINSIEME si costruisce con te',
 image:'/assets/editoriale/generated/'+slug+'.jpg'};
function exact(html){
 const blocks=html.match(/<article\b[^>]*data-cover="[^"]+"[^>]*>[\s\S]*?<\/article>/g)||[];
 return blocks.length===1 && (html.match(/\bdata-cover=/g)||[]).length===1 &&
  createHash('sha256').update(blocks[0]).digest('hex')===digest;
}
function bind(base){return require('./homepage-state').hash({base,opening:digest});}
function project({signature,selection},html){
 const old=selection.cover;
 if(!html.includes('data-cover="'+slug+'"')||old?.id!=='le-disabilita-invisibili')return {signature,selection};
 if(old.kind!=='article'||old.url!=='/articoli/le-disabilita-invisibili/'||old.date!=='2026-12-20'||
    selection.articles.some(x=>x.id===slug||x.url===cover.url)||!exact(html))throw Error('Apertura Muse non conforme al rilascio');
 return {signature:bind(signature),generatedSignature:signature,selection:{...selection,cover:{...cover}}};
}
function valid(html,state){
 return !Object.hasOwn(state,'generatedSignature') ||
  (/^[a-f0-9]{64}$/.test(state.generatedSignature)&&exact(html)&&
   isDeepStrictEqual(state.selection.cover,cover)&&state.signature===bind(state.generatedSignature));
}
function metadata(html,tag,state){
 if(!Object.hasOwn(state,'generatedSignature'))return tag;
 if(!valid(html,state)||tag!=='<meta name="coinsieme-public-state" content="'+state.generatedSignature+'">')
  throw Error('Firma generata o apertura Muse incoerente');
 return tag.replace(state.generatedSignature,state.signature);
}
module.exports={project,valid,metadata};

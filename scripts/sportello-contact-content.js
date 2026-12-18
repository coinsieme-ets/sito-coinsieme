'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),parse5=require('parse5');
const root=path.resolve(__dirname,'..');
function walk(n,fn){fn(n);for(const c of n.childNodes||[])walk(c,fn);}
const attr=(n,k)=>n.attrs?.find(a=>a.name===k)?.value;
function render(before){
 const doc=parse5.parse(before,{sourceCodeLocationInfo:true});let target,head,hero;
 walk(doc,n=>{if(attr(n,'id')==='nota-ascolto'){assert(!target);target=n;}if(attr(n,'class')?.split(/\s+/).includes('sp-home-hero')){assert(!hero);hero=n;}if(n.tagName==='head')head=n;assert(attr(n,'id')!=='sportello-esempi','Esempi gia presenti');});
 assert(target&&head&&hero);const loc=target.sourceCodeLocation;
 assert(before.slice(loc.startOffset,loc.endOffset).includes('Versione dimostrativa.'));
 const edits=[{start:loc.startOffset,end:loc.endOffset,text:fs.readFileSync(path.join(root,'content/sportello/contatto.html'),'utf8')},{start:hero.sourceCodeLocation.endOffset,end:hero.sourceCodeLocation.endOffset,text:fs.readFileSync(path.join(root,'content/sportello/esempi.html'),'utf8')},{start:head.sourceCodeLocation.endTag.startOffset,end:head.sourceCodeLocation.endTag.startOffset,text:'<link rel="stylesheet" href="/anteprima-sportello/styles/contatto.css">'}].sort((a,b)=>b.start-a.start);
 let after=before;for(const e of edits)after=after.slice(0,e.start)+e.text+after.slice(e.end);
 let rollback=after;for(const e of [...edits].reverse()){const at=rollback.indexOf(e.text);assert(at>=0);rollback=rollback.slice(0,at)+before.slice(e.start,e.end)+rollback.slice(at+e.text.length);}
 assert.equal(rollback,before,'Modifica HTML fuori perimetro');
 return after;
}
function restore(html){
 if(!html.includes('id="sportello-esempi"')&&!html.includes('class="sp-whatsapp"'))return html;
 const contact=fs.readFileSync(path.join(root,'content/sportello/contatto.html'),'utf8'),examples=fs.readFileSync(path.join(root,'content/sportello/esempi.html'),'utf8');
 const style='<link rel="stylesheet" href="/anteprima-sportello/styles/contatto.css">';
 for(const fragment of [contact,examples,style])assert.equal(html.split(fragment).length,2,'Blocco approvato assente, alterato o duplicato');
 const old='<p id="nota-ascolto" class="sp-demo"><strong>Versione dimostrativa.</strong> Nessuna richiesta viene inviata e non si attiva un servizio di assistenza.</p>';
 return html.replace(contact,old).replace(examples,'').replace(style,'');
}
module.exports={render,restore};
if(require.main===module){const file=process.argv[2];assert(file,'Percorso sorgente richiesto');const output=render(fs.readFileSync(file,'utf8'));fs.writeFileSync(file,output);console.log('Sportello: contatto ed esempi approvati, resto HTML identico');}

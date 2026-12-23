'use strict';
const {sourceUrl}=require('./verify-publication');
// Keep all records for collision checks, including those outside a requested batch.
function matches(records,item){
 const source=sourceUrl(item.url_fonte);
 const rows=records.filter(r=>sourceUrl(r.fields.url_fonte)===source);
 if(rows.length<2||!source)return rows;
 const active=rows.filter(r=>['pubblica','pubblicata'].includes(r.fields.stato));
 if(active.length!==1)return rows;
 const [owner]=active;
 if(!rows.every(r=>r===owner||['da_valutare','archiviata','approvata'].includes(r.fields.stato)))return rows;
 if(item.notizie?.length && (item.notizie.length!==1||item.notizie[0]!==owner.id))return rows;
 return active;
}
function check(records,dataset,record,source,pages){
 const existing=dataset.filter(x=>sourceUrl(x.url_fonte)===source);
 const [prev]=existing;
 const found=matches(records,prev||{url_fonte:source});
 if(found.length!==1||found[0].id!==record.id||existing.length>1)
  throw Error('URL fonte duplicato in Airtable: verifica editoriale richiesta');
 const own=prev?.notizie?.length===1&&prev.notizie[0]===record.id;
 // Legacy rows may have no Airtable link. Require the unique same editorial ID.
 const legacy=prev && !prev.notizie?.length && !prev.segnalazioni?.length &&
  record.fields.id && prev.id===record.fields.id &&
  records.filter(r=>sourceUrl(r.fields.url_fonte)===source).length===1;
 if(!own&&!legacy&&(prev||pages.some(p=>[...p.html.matchAll(/\bhref=["']([^"']+)["']/gi)].some(m=>sourceUrl(m[1])===source))))
  throw Error('Fonte già presente senza corrispondenza univoca');
}
module.exports={matches,check};

'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {project,metadata,valid}=require('./rassegna-opening');
const {verify}=require('./homepage-state');
const html="<article class=\"silvia-feature\" data-cover=\"cerchi-un-aiuto-vicino-a-casa-coinsieme-si-costruisce-con-te\" style=\"display:flex;flex-wrap:wrap;align-items:center;gap:1.25rem\"><div style=\"flex:3 1 26rem;min-width:0\"><img src=\"/assets/editoriale/generated/cerchi-un-aiuto-vicino-a-casa-coinsieme-si-costruisce-con-te.jpg\" width=\"1536\" height=\"864\" alt=\"Un ragazzo in carrozzina e una giovane donna guardano un tablet vicino a una fermata dell’autobus.\" fetchpriority=\"high\" style=\"display:block;width:100%;height:auto\"></div><div style=\"flex:2 1 18rem;min-width:0\"><p>Scelto dalla redazione</p><p><time datetime=\"2026-12-22\">22 dicembre 2026</time></p><h2><a href=\"/articoli/cerchi-un-aiuto-vicino-a-casa-coinsieme-si-costruisce-con-te/\">Cerchi un aiuto vicino a casa? COINSIEME si costruisce con te</a></h2><p>Uno Sportello per orientarsi a Roma Est. E un invito a chi vive e lavora qui: aiutaci a far trovare agli altri le informazioni che avresti voluto trovare tu.</p><a class=\"read\" href=\"/articoli/cerchi-un-aiuto-vicino-a-casa-coinsieme-si-costruisce-con-te/\">Leggi l’articolo →</a></div></article>";
const old={kind:'article',id:'le-disabilita-invisibili',url:'/articoli/le-disabilita-invisibili/',date:'2026-12-20'};
const state={signature:'a'.repeat(64),selection:{cover:old,articles:[],news:[]}};
const tag='<meta name="coinsieme-public-state" content="'+state.signature+'">';
test('Apertura isolata: firma combinata stabile e verifiche complete',()=>{
 const next=project(state,html);
 const page=metadata(html,tag,next)+'<h1 id="titolo">Di quale aiuto hai bisogno?</h1><a href="/anteprima-sportello/#esplora-servizi"></a>'+html;
 assert.notEqual(next.signature,state.signature);
 assert.deepEqual(project(state,page),next);
 assert.equal(state.selection.cover,old);
 assert.ok(verify(page,next));
 for(const fragment of ['esplora-servizi','titolo','1536',next.signature])assert.ok(!verify(page.replace(fragment,'err'),next));
 assert.throws(()=>metadata(html,tag.replace(state.signature,'b'.repeat(64)),next));
 assert.ok(!valid(html,{...next,selection:state.selection}));
 for(const key of ['articles','news'])assert.ok(!verify(page,{...next,selection:{...next.selection,[key]:[{url:'/missing',date:old.date}]}}));
});
test('Nessuna deroga per blocchi alterati, doppi o altri editoriali',()=>{
 for(const bad of [html+html,html.replace('864','863'),html.replace('Leggi','Vai')])assert.throws(()=>project(state,bad));
 for(const changed of [{date:'2026-12-21'},{url:'/altro'},{kind:'news'}])
  assert.throws(()=>project({...state,selection:{...state.selection,cover:{...old,...changed}}},html));
 assert.throws(()=>project({...state,selection:{...state.selection,articles:[project(state,html).selection.cover]}},html));
 const future={...state,selection:{...state.selection,cover:{...old,id:'altro'}}};
 assert.deepEqual(project(future,html),future);
 assert.deepEqual(project(state,''),state);
 assert.equal(metadata('',tag,state),tag);
});

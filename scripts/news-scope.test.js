const test=require('node:test'),assert=require('node:assert/strict');
const {indexFor}=require('./incremental-news'),{newsOnly}=require('./editorial-calendar');
const id='rec00000000000000',page='rassegna/'+id+'.html';
const plan={manualNews:{column:'news-utili'},news:[{recordId:id}],items:[]};
const index='rassegna/notizie-utili/index.html';
const before={[index]:'a','articoli/storia/index.html':'b'},after={...before,[index]:'c',[page]:'d'};
test('Indici reali per ogni colonna e nessun percorso arbitrario',()=>{
 assert.equal(indexFor('news-utili'),index);
 assert.equal(indexFor('rassegna'),'rassegna/attualita/index.html');
 assert.equal(indexFor('domotica-e-innovazione'),'rassegna/domotica-e-innovazione/index.html');
 assert.throws(()=>indexFor('../articoli'));
});
test('Solo una news isolata esclude conferme editoriali',()=>{
 assert(newsOnly(plan,{before,after}));
 assert.equal(newsOnly({},{}),false);
 assert.throws(()=>newsOnly({...plan,news:[...plan.news,...plan.news]},{before,after}));
 for(const change of [{'articoli/storia/index.html':'x'},{'articoli/altro/index.html':'x'},{[index]:'a'},{'rassegna/news-utili/index.html':'x'}])
  assert.throws(()=>newsOnly(plan,{before,after:{...after,...change}}));
 assert.throws(()=>newsOnly(plan,{before,after:{[page]:'d',[index]:'c'}}));
});

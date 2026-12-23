const test=require('node:test'),a=require('node:assert/strict'),{pending}=require('./scheduled-shoulder');
test('Rotazione da snapshot e istante di Roma, nessun recupero implicito',()=>{
 const date='2026-12-23',f={recordId:'recTESTART0000001',hash:'b'.repeat(64),date,programmato_il:date+'T08:00:00Z',stato:'pubblica',visible:true,rilevanza_home:'solo_archivio'};
 const x={date,id:'prova',kind:'article',url:'/articoli/prova/',prominence:'spalla'};
 const run=(ms=0,exists=false)=>pending({articles:{'prova.json':f}},{articles:[x]},new Date(Date.parse(date+'T08:00:00Z')+ms),()=>exists);
 a.deepEqual(run(-1),[]);a.equal(run().length,1);a.deepEqual(run(1,true),[]);
 x.prominence='principale';a.deepEqual(run(),[]);x.prominence='spalla';
 f.stato='bozza';a.deepEqual(run(),[]);f.stato='pubblica';
 f.visible=false;a.deepEqual(run(),[]);f.visible=true;
 f.programmato_il='';a.deepEqual(run(),[]);
});

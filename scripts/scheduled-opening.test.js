const test=require('node:test'),assert=require('node:assert/strict'),{due}=require('./scheduled-opening');
const f={visible:true,stato:'pubblica',date:'2026-12-24',programmato_il:'2026-12-24T08:00:00Z',rilevanza_home:'principale',autorizza_social:true};
test('Apertura programmata: limite Europe/Rome',()=>{
 assert(!due(f,new Date('2026-12-24T08:59:59+01:00')));
 assert(due(f,new Date('2026-12-24T09:00:00+01:00')));
});
test('Apertura programmata: rifiuta decisione o calendario variati',()=>{
 for(const change of [{visible:false},{stato:'bozza'},{programmato_il:'2026-12-24T07:00:00Z'},{rilevanza_home:'spalla'},{autorizza_social:false}])
  assert(!due({...f,...change},new Date('2026-12-24T08:07:00Z')));
});

'use strict';
const assert=require('node:assert/strict'),pub=require('../publish-rassegna');
const id='recVIhRKdQEEtoeYH',path='tblonsfQ2mnaelCAn/'+id;
const api=require('../publish-segnalazioni').createApi(process.env.AIRTABLE_PERSONAL_ACCESS_TOKEN);
const m=require('../../scratch/publication-manifest.json');
assert.deepEqual(m.news.map(x=>x.recordId),[id]);
assert.equal(m.news[0].signature,'d61a30eecec8184a2b9561b2a58618a0da59784676d50049eceeb9c0e2255d51');
pub.confirmNews((p,method='GET',body)=>{
 assert.equal(p,path);
 if(method!=='GET'){assert.equal(method,'PATCH');assert.deepEqual(body,{fields:{stato:'pubblicata'}});}
 return api(p,method,body);
},m).then(r=>{assert.equal(r[0].status,'verified');console.log('Conferma singola verificata')}).catch(()=>{process.exitCode=1});

'use strict';
const assert=require('node:assert/strict'),crypto=require('node:crypto');
const receipt=require('./turismo-receipt.json');
module.exports=function historical(additions){
 for(const [id,hash] of Object.entries(receipt.hashes)){
  const found=additions.filter(r=>r.id===id);assert.equal(found.length,1,id);
  assert.equal(crypto.createHash('sha256').update(JSON.stringify(found[0])).digest('hex'),hash,id+' changed beyond preview receipt');
 }
 return additions.filter(r=>!['social-handy-superabile','social-village-for-all'].includes(r.id)).map(r=>r.id===receipt.original.id?receipt.original:r);
};

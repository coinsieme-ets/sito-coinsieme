const {test}=require('node:test');
const assert=require('node:assert/strict');
const {spawnSync}=require('node:child_process');
const path=require('node:path');
test('Pages readback: exact identity, SHA-256, bounded transport recovery and fail-closed integrity',()=>{
 const result=spawnSync(process.platform==='win32'?'python':'python3',[path.join(__dirname,'pages-readback-tests.py')],{encoding:'utf8'});
 assert.equal(result.status,0,result.stderr||String(result.error));
 assert.match(result.stderr,/Ran 9 tests/);
});

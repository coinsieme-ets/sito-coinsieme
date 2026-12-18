const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
test('Copertina salute: URL storico riusa esattamente il file gia pubblicato',()=>{
 const root=path.resolve(__dirname,'..');assert(fs.readFileSync(path.join(root,'assets/copertina-case-comunita-roma-est.jpg')).equals(fs.readFileSync(path.join(root,'assets/uploads/salute-roma-est.jpg'))));
 const py=fs.readFileSync(path.join(__dirname,'copertina-salute-isolate.py'),'utf8');assert.match(py,/all\(after.get\(n\)==s for n,s in before.items\(\)\)/);assert.match(py,/set\(after\)-set\(before\)==\{target\}/);
});

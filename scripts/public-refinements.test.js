const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const r=require('./public-refinements'),u=require('./sportello-unico-build');
test('Rifiniture: riscrive solo URL interni e non testi o fonti esterne',()=>{
 const text='<html><head><title>Titolo editoriale</title></head><body><article>Firma e testo /anteprima-sportello/<a href="/anteprima-sportello/#zona">Vai</a><a href="https://fonte.example/anteprima-sportello/">Fonte</a></article></body></html>';
 const out=r.rewrite(text,'articoli/esempio/index.html');assert.equal(out,text.replace('href="/anteprima-sportello/#zona"','href="/sportello/#zona"'));assert.equal(r.rewrite(out),out);
});
test('Rifiniture: footer unico, privacy e assenza di moduli newsletter pubblici',()=>{
 const before='<html><head></head><body><footer><a href="/privacy.html">Privacy</a></footer></body></html>';
 const out=r.rewrite(before);assert.equal(r.rewrite(out),out);assert.equal((out.match(/data-coinsieme-support-link/g)||[]).length,1);assert.match(out,/Privacy/);assert.doesNotMatch(out,/<form|type="email"/);
});
test('Rifiniture: quattro porte senza toccare la selezione editoriale',()=>{
 const before='<html><head></head><body><section class="container community-tools"><p>Vecchi ingressi</p></section><article data-cover="immutato">Testo e firma</article></body></html>';
 const out=r.rewrite(before,'index.html');assert.match(out,/aria-label="Quattro percorsi"/);assert.equal((out.match(/<h2>/g)||[]).length,1);assert.equal((out.match(/<svg/g)||[]).length,4);assert(out.includes("id=\"scelte-difficili\""));assert(out.endsWith('<article data-cover="immutato">Testo e firma</article></body></html>'));assert.equal(r.rewrite(out,'index.html'),out);
});
test('Rifiniture: Sostienici con CF confermato, senza attestare accreditamento o pagamenti',()=>{
 const page=r.support();assert.match(page,/08429760583/);assert.match(page,/Accreditamento annuale da verificare/);assert.match(page,/Agenzia delle Entrate/);assert.match(page,/Non è attivo un pagamento online/);assert.doesNotMatch(page,/<form|paypal|stripe|type="email"/);
});
test('Rifiniture: mappa completa e sottopagine private non rese indicizzabili',()=>{
 const map=u.outputs();assert(map.has('sportello/municipio-vi/caregiver.html'));assert(map.has('sportello/municipio-vi/progetto-di-vita.html'));assert.match(map.get('anteprima-sportello/municipio-vi/caregiver.html').toString(),/canonical" href="https:\/\/www.coinsieme.it\/sportello\/municipio-vi\/caregiver.html/);
 for(const [name,bytes]of map)if(name.includes('facsimile')&&name.endsWith('.html'))assert.match(bytes.toString(),/noindex/);
 const old=fs.readFileSync(path.join(__dirname,'../anteprima-sportello/images/ascolto-480.webp'));assert(old.equals(map.get('sportello/images/ascolto-480.webp')));
});
test('Rifiniture: pagina ponte preserva sottopercorso, parametri e ancora',()=>{
 const js=fs.readFileSync(path.join(__dirname,'../sportello/app/redirect.js'),'utf8');let actual;
 vm.runInNewContext(js,{window:{location:{pathname:'/anteprima-sportello/municipio-vi/caregiver.html',search:'?x=1',hash:'#requisiti',replace:v=>actual=v}}});assert.equal(actual,'/sportello/municipio-vi/caregiver.html?x=1#requisiti');
});

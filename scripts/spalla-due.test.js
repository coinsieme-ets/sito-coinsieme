const test=require('node:test'),assert=require('node:assert/strict');
const {decision}=require('./articles-editorial');
const {publicState}=require('./homepage-state');
const {patchHome}=require('./rassegna-overlay');
for(const day of [15,17,19])test('Spalla senza news, ore 09 Roma, dicembre '+day,()=>{
 const date='2026-12-'+day,when=date+'T08:00:00.000Z';
 const article={slug:'esempio',title:'Esempio',posizione_home:'spalla',rilevanza_home:'solo_archivio',date};
 const fields={...article,data_pubblicazione:date,stato:'pubblica',programmato_il:when};
 const at=ms=>publicState([{...article,...decision(fields,date,new Date(Date.parse(when)+ms))}],[],date);
 assert.equal(at(-1).selection.articles.length,0);
 const state=at(0);assert.equal(state.selection.articles.length,1);
 assert.equal(at(60000).signature,state.signature);
 const html='<meta name="coinsieme-public-state" content="'+state.signature+'"><h1 id="titolo">Di quale aiuto hai bisogno?</h1><a href="/anteprima-sportello/#esplora-servizi"></a><ul class="news-list"></ul>';
 const ready=html+'<a href="/articoli/esempio/"><time datetime="'+date+'"></time></a>';
 assert.throws(()=>patchHome(html,ready,state),/Selezione articoli cambiata/);
 assert.equal(patchHome(ready,ready,state),ready);
});
test('Sintassi del generatore isolato',()=>require('node:child_process').execFileSync(process.execPath,['--check',require.resolve('./spalla-silvia.cjs')]));

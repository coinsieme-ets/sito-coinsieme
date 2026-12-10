const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..'),prefix='casa-che-si-prende-cura/';
const read=name=>fs.readFileSync(path.join(root,prefix+name),'utf8');
const dataFrom=source=>{const ctx={window:{}};vm.runInNewContext(source,ctx);return ctx.window.CASA_PREVIEW_DATA;};
const html=read('index.html'),data=dataFrom(read('house-data.js'));
test('Ingresso: identificatori storici, quindici hotspot e cinque schede coordinate',()=>{
 assert.match(html,/data-solution="videocitofono" aria-label="Ingresso e accessi"/);
 assert.equal(data.solutions.videocitofono.title,'Ingresso e accessi');assert.equal(data.solutions.videocitofono.room,'#ingresso');
 const room=html.split('id="ingresso"')[1].split('</section>')[0];
 for(const title of ['Vedere chi arriva e aprire senza spostarsi','Serrature intelligenti: telefono, codice e impronta','Motorizzazione della porta','Maniglioni e soglie raccordate'])assert.ok(room.includes('<h3>'+title+'</h3>'));
 assert.equal((html.match(/id="elevatori-piccoli-dislivelli"/g)||[]).length,1);
 assert.match(room,/<article class="solution" id="elevatori-piccoli-dislivelli">[^]*?<h3>Elevatori verticali per piccoli dislivelli<\/h3>/);
 assert.equal((room.match(/class="solution"/g)||[]).length,5);
 assert.equal((html.match(/class="hotspot /g)||[]).length,15);assert.equal(Object.keys(data.solutions).length,15);
 assert.equal((html.match(/class="solution(?: featured)?"/g)||[]).length,38);
 assert.doesNotMatch(html,/33 schede/);
});
test('Ingresso: immagini e percorsi seguono le nuove denominazioni',()=>{
 const item=data.solutions.videocitofono,image=data.assets.cardImages[item.imageTitle];assert.ok(image);assert.match(image.alt,/Videocitofono/);
 assert.ok(html.includes('<h3>'+item.imageTitle+'</h3>'));assert.ok(fs.existsSync(path.join(root,prefix,image.src)));
 for(const title of ['Vedere chi arriva e aprire senza spostarsi','Serrature intelligenti: telefono, codice e impronta','Motorizzazione della porta'])assert.ok(data.paths.fatica.terms.some(t=>title.includes(t)));
 assert.ok(data.paths.tranquillita.terms.some(t=>item.imageTitle.includes(t)));
});
test('Ingresso: limiti espliciti, articolo nel pannello e nella stanza senza prezzi',()=>{
 const room=html.split('id="ingresso"')[1].split('</section>')[0],s=data.solutions.videocitofono;
 assert.match(room,/accessi distinti/);assert.match(room,/senza telefono/);assert.match(room,/non sono funzioni universali/i);
 assert.match(room,/Sbloccare la serratura non significa muovere fisicamente la porta/);
 for(const term of ['batterie','modalità alternativa','raggiungibilità','Internet','privacy'])assert.ok(room.includes(term));
 assert.doesNotMatch(room,/€|\d+[,.]\d{2}/);assert.match(s.article,/aprire-senza-chiavi-rispondere-al-citofono-da-lontano/);
 assert.ok(room.includes(s.article));assert.match(html,/id="object-article-link" hidden/);
 assert.match(read('casa.js'),/const secondary = solution.article \|\| solution.secondaryLink/);
 assert.match(read('casa.js'),/articleLink.hidden = !secondary/);assert.match(read('casa.js'),/articleLink.removeAttribute\('href'\)/);
});
test('Ingresso: altri ambienti, adattamenti e simulazioni conservati',()=>{
 const sections = [...html.matchAll(/<section class="room-section(?: alt)?" id="([^"]+)"/g)].map(match => match[1]);
 assert.deepEqual(sections, ['tutta-la-casa', 'ingresso', 'soggiorno', 'cucina', 'bagno', 'passaggi', 'camera']);
 for (const target of ['sim-light', 'sim-blind', 'sim-help', 'sim-call', 'robot-demo']) {
   const panel = html.split('<details id="' + target + '"')[1].split('</article>')[0];
   assert.match(panel, /<summary>[^<]+<\/summary>/);
   assert.match(panel, /<button [^>]*type="button"/);
   assert.match(panel, /role="status"/);
   assert.match(panel, /<noscript>/);
 }
 for (const file of ['casa.js', 'robot-demo.js']) {
   assert.doesNotMatch(read(file), /getUserMedia|RTCPeerConnection|speechSynthesis|MediaRecorder|localStorage|sessionStorage|XMLHttpRequest|fetch\s*\(|sendBeacon|WebSocket/);
 }
});

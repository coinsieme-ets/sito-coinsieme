const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'casa-che-si-prende-cura/index.html'), 'utf8');
const item = JSON.parse(fs.readFileSync(path.join(root, 'content/articoli/ikea-arredamento-accessibile-autonomia-in-casa.json'), 'utf8'));
const context = {window:{}};
vm.runInNewContext(fs.readFileSync(path.join(root, 'casa-che-si-prende-cura/house-data.js'), 'utf8'), context);
const paths = Object.values(context.window.CASA_PREVIEW_DATA.paths).flatMap(p=>p.terms);
const expected = [
  {
    "id": "prodotti-doccia-seduta",
    "room": "bagno",
    "title": "Seduta da doccia: BÄSINGEN",
    "products": [
      "https://www.ikea.com/it/it/p/baesingen-sgabello-doccia-antracite-10595967/"
    ]
  },
  {
    "id": "prodotti-bagno-appoggi",
    "room": "bagno",
    "title": "Supporti nel bagno: BÄSINGEN",
    "products": [
      "https://www.ikea.com/it/it/p/baesingen-portasciugamani-antracite-20595976/",
      "https://www.ikea.com/it/it/p/baesingen-portarotolo-antracite-10595986/"
    ]
  },
  {
    "id": "prodotti-cucina-apertura",
    "room": "cucina",
    "title": "Apertura a pressione: UTRUSTA elettrico",
    "products": [
      "https://www.ikea.com/it/it/p/utrusta-sistema-apertura-pressione-elettr-70227236/"
    ]
  },
  {
    "id": "prodotti-cucina-piano-estraibile",
    "room": "cucina",
    "title": "Piano estraibile: UTRUSTA",
    "products": [
      "https://www.ikea.com/it/it/p/utrusta-superficie-di-lavoro-estraibile-00510577/"
    ]
  },
  {
    "id": "prodotti-postazione-regolabile",
    "room": "soggiorno",
    "title": "Scrivania regolabile elettricamente: TROTTEN e MITTZON",
    "products": [
      "https://www.ikea.com/it/it/p/trotten-scrivania-regolabile-in-altezza-elettrico-bianco-s49621871/",
      "https://www.ikea.com/it/it/p/mittzon-scrivania-regolabile-in-altezza-elettrico-bianco-nero-s59527552/"
    ]
  },
  {
    "id": "prodotti-guardaroba-estraibile",
    "room": "camera",
    "title": "Ripiano estraibile per il guardaroba: KOMPLEMENT",
    "products": [
      "https://www.ikea.com/it/it/p/komplement-ripiano-estraibile-bianco-70246386/"
    ]
  }
];
test('IKEA: 38 schede delle soluzioni restano distinte da 6 schede prodotto',()=>{
 assert.equal((html.match(/class="solution(?: featured)?"/g)||[]).length,38);
 assert.equal((html.match(/class="solution product-example"/g)||[]).length,6);
 for(const entry of expected){
  assert.equal(html.split('id="'+entry.id+'"').length,2);
  const roomStart=html.indexOf('id="'+entry.room+'" aria-labelledby=');
  const roomEnd=html.indexOf('</div></div></section>',roomStart);
  const cardStart=html.indexOf('id="'+entry.id+'"');
  assert.ok(cardStart>roomStart&&cardStart<roomEnd,entry.id);
  const card=html.slice(cardStart,html.indexOf('</article>',cardStart));
  assert.ok(card.includes('Cosa verificare prima di scegliere'));
  assert.ok(card.includes('22 dicembre 2026'));
  assert.ok(card.includes('/articoli/ikea-arredamento-accessibile-autonomia-in-casa/'));
  assert.ok(item.body.includes('/casa-che-si-prende-cura/#'+entry.id));
  assert.ok(paths.some(term=>entry.title.includes(term)),entry.title);
  for(const url of entry.products){assert.ok(card.includes(url));assert.ok(item.body.includes(url));}
 }
});
test('IKEA: informazione non promozionale e limiti di utilizzo espliciti',()=>{
 assert.match(item.body,/non garantisce la disponibilità/);
 assert.match(item.body,/non abbiamo effettuato prove dirette/i);
 assert.match(item.body,/né sostituiscono gli ausili specialistici/);
 assert.match(html,/Non considerarli equivalenti a maniglioni specifici/);
 assert.match(html,/Non usarla per sostenere il peso del corpo/);
 assert.match(html,/non coincide con l’altezza dichiarata/);
});

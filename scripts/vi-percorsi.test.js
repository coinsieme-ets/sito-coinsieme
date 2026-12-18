const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const root = path.join(__dirname, '..');
const approved = JSON.parse(fs.readFileSync(path.join(root, 'release-vi-percorsi/approved.json')));
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const sha = data => crypto.createHash('sha256').update(data).digest('hex');
const main = read('anteprima-sportello/index.html');
// Compare the historical content byte-for-byte, allowing only the separately
// approved SEO robots transition. Do not rewrite the historical receipt.
function historicalRobots(html){
  html=require('./turismo-imports').restore(html);
  html=require('./buoni-lazio-card').restoreHistorical(html);
  // Remove only the three separately approved dependencies, exactly once each.
  for(const tag of ['<link rel="stylesheet" href="/anteprima-sportello/styles/famiglie.css">','<script src="/anteprima-sportello/app/nidi-data.js" defer></script>','<script src="/anteprima-sportello/app/famiglie.js" defer></script>']){
    assert.equal(html.split(tag).length,2);
    html=html.replace(tag+'\n','');
  }
  const tag='<meta name="robots" content="index,follow">';
  assert.equal(html.split(tag).length,2);
  return html.replace(tag,'<meta name="robots" content="noindex,nofollow">');
}
const pairs = [['vi-caregiver','caregiver'],['vi-card','card-giver'],['vi-sollievo','sollievo'],['vi-progetto','progetto-di-vita']];

test('Sportello: modificati esclusivamente i quattro collegamenti delle scelte VI', () => {
  const nav = main.match(/<nav id="vi-scelte"[\s\S]*?<\/nav>/)[0];
  let restored = nav;
  for (const [id, file] of pairs) {
    assert(nav.includes('href="municipio-vi/'+file+'.html"'));
    restored = restored.replace('href="municipio-vi/'+file+'.html"','href="#'+id+'"');
  }
  assert.equal(sha(historicalRobots(main.replace(nav, restored))), approved.originalSportello);
});

for (const [id, file] of pairs) test(file+': leggibilita, sicurezza, costi e approfondimenti preservati', () => {
  const html = read('anteprima-sportello/municipio-vi/'+file+'.html');
  assert.equal((html.match(/<h1>/g)||[]).length, 1);
  assert(html.includes('html{font-size:18px}') && html.includes('.facts{grid-template-columns:1fr}'));
  assert(html.includes('overflow-wrap:anywhere') && html.includes('min-width:0'));
  assert(html.includes('Quanto costa') && /[Dd]a confermare/.test(html));
  assert(html.includes('href="tel:0641434767"'));
  assert(html.includes('class="skip"') && html.includes(':focus-visible'));
  assert(!/<script\b|<form\b|<input\b|<iframe\b/i.test(html));
  assert(!/<details[^>]*\sopen\b/.test(html));
  assert(!/Anteprima privata|noindex,nofollow/.test(html));
  const article = main.match(new RegExp('<article\\b[^>]*id="'+id+'"[\\s\\S]*?<\\/article>'))[0];
  for (let detail of article.matchAll(/<details\b[\s\S]*?<\/details>/g)) {
    const expected = detail[0].replace(/href="#cerca=/g,'href="https://www.coinsieme.it/anteprima-sportello/#cerca=');
    assert(html.includes(expected), 'Approfondimento originale alterato: '+id);
  }
});

test('Tutti i file approvati hanno hash fissato e link locali risolvibili', () => {
  for (const [file, digest] of Object.entries(approved.expected)) {
    const html = read(file);
    const historical=file === 'anteprima-sportello/index.html' ? historicalRobots(html)
      : html.includes('<!-- COINSIEME_SEO_V2 -->') ? require('./seo-editorial').restoreHistorical(html,file) : html;
    assert.equal(sha(historical), digest);
    if (file === 'anteprima-sportello/index.html') continue;
    for (const [, href] of html.matchAll(/href="([^"]+)"/g)) {
      if (/^(https?:|tel:|mailto:)/.test(href)) continue;
      const [local, anchor] = href.split('#');
      const target = local ? local.startsWith('/') ? path.join(root,local)
        : path.resolve(path.dirname(path.join(root, file)), local) : path.join(root, file);
      const resolved = fs.statSync(target).isDirectory() ? path.join(target, 'index.html') : target;
      assert(fs.existsSync(resolved), 'Link mancante: '+href);
      if (anchor) assert(fs.readFileSync(resolved,'utf8').includes('id="'+anchor+'"'), 'Ancora mancante: '+href);
    }
  }
});

test('Controllo editoriale: dati attuali, nessuna autorizzazione mancante o duplicata', () => {
  const {snapshot} = require('./check-vi-editorial');
  const articles = [{name:'example.json',hash:'verified-hash'}];
  const records = [{id:'recExample',fields:{id_cms:'example.json',stato:'pubblica',data_pubblicazione:'2026-01-01'}}];
  assert.equal(snapshot(articles,records).articles['example.json'].visible,true);
  assert.throws(()=>snapshot(articles,[]),/mancante/);
  assert.throws(()=>snapshot(articles,[...records,...records]),/duplicata/);
  const code = read('scripts/check-vi-editorial.js');
  assert(!code.includes('await api(editorial.TABLE,'));
  assert(!code.includes('excludeHiddenImages('));
  assert(code.includes("require('./check-editorial-privacy').check("));
});

test('Il job di deploy installa le dipendenze prima di ricontrollare le autorizzazioni', () => {
  const job = read('.github/workflows/pages-vi-percorsi.yml').split('\n  deploy:')[1];
  assert(job);
  assert(job.indexOf('actions/setup-node@v4') < job.indexOf('run: npm ci'));
  assert(job.indexOf('run: npm ci') < job.indexOf('run: python3 scripts/pages-vi-percorsi.py recheck'));
  assert(job.includes('AIRTABLE_PERSONAL_ACCESS_TOKEN: ${{ secrets.AIRTABLE_PERSONAL_ACCESS_TOKEN }}'));
});

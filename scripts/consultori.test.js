'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const build = require('./sportello-unico-build');
test('Sportello: i sei consultori persistono accanto ai 27 permalink pilota', () => {
  const prefix = 'sportello/schede/';
  const first = build.outputs();
  assert.deepEqual(build.outputs(), first);
  const index = first.get(prefix + 'index.html').toString();
  const map = first.get('sitemap-sportello.xml').toString();
  const urls = [...map.matchAll(/<loc>(.*?)<\/loc>/g)].map(m => m[1]);
  const ids = Object.values(require('./nidi-approvati.json')).flatMap(Object.keys);
  const entries=Object.values(require('../content/sportello/servizi-verificati.json')).flatMap(g=>Object.keys(g.cards));
  assert.deepEqual(urls.slice(34+ids.length),entries.map(id=>'https://www.coinsieme.it/sportello/schede/'+id+'/'));
  assert.deepEqual(urls.slice(34,34+ids.length),ids.map(id=>'https://www.coinsieme.it/sportello/schede/'+id+'/'));
  assert.equal(urls.length, 34+ids.length+entries.length);
  for(const id of ids){
    assert(!['nido-v-001','nido-v-002','nido-v-023','nido-vi-015','nido-vi-040'].includes(id));
    const h=first.get(prefix+id+'/index.html').toString();
    assert.match(h,/tel:\+39/);
    assert(h.includes('2026/27') && h.includes('Nessuna disponibilità garantita') && h.includes('.pdf#page='));
  }
  assert.equal(new Set(urls).size, 34+ids.length+entries.length);
  assert.equal(urls.filter(u => /\/(podologia|psicoterapia)-/.test(u)).length, 27);
  for (const [id, phone] of Object.entries({
    'territorio-consultorio-condottieri':'0651008553',
    'territorio-consultorio-spencer':'0651008804',
    'vi-consultorio-cambellotti':'0641436130',
    'vi-consultorio-canapiglie':'0641436121',
    'vii-consultorio-monza':'0651006518',
    'vii-consultorio-rizzieri':'0641434012'
  })) {
    const path = prefix + id + '/';
    const url = 'https://www.coinsieme.it/' + path;
    assert.ok(urls.includes(url));
    assert.equal(index.split('href="' + id + '/"').length, 2);
    const html = first.get(path + 'index.html').toString();
    for (const token of ['href="tel:+39' + phone + '"', 'rel="canonical" href="' + url + '"',
      'href="https://www.aslroma2.it/index.php/consultori-familiari"', 'content="index,follow"'])
      assert.ok(html.includes(token), id + ' ' + token);
  }
});

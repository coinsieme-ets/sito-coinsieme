'use strict';

const {test}=require('node:test');
const assert=require('node:assert/strict');
const {forCover,render}=require('./roma-est-infographic');
const image='/assets/editoriale/generated/roma-est-dove-ci-si-incontra.jpg';

test('La trascrizione non si applica a un’altra copertina o a un altro articolo',()=>{
 const changed=Buffer.from('nuova immagine');
 assert.equal(forCover('roma-est-dove-ci-si-incontra',image,changed),'');
 assert.equal(forCover('altro-articolo',image,changed),'');
 assert.equal(forCover('roma-est-dove-ci-si-incontra','/assets/altra.jpg',changed),'');
});

test('La versione mobile rende leggibili dati, ambiti e fonte e conserva l’originale',()=>{
 const html=render();
 assert.match(html,/Italia: chi dice di sentirsi solo/);
 assert.match(html,/<dt>18–34 anni<\/dt><dd>31,8%/);
 assert.match(html,/<dt>65 anni e più<\/dt><dd>17,6%/);
 assert.match(html,/11\.000 € lordi l’anno[\s\S]*reddito nel 2022/);
 assert.match(html,/<dt>Municipi V, VI e VII<\/dt><dd>25,3%/);
 assert.match(html,/<dt>Roma Capitale<\/dt><dd>22,7%/);
 assert.match(html,/60° Rapporto Censis, 2026; Roma Capitale, Annuario statistico 2024/);
 assert.ok(html.includes('href="'+image+'"'));
});

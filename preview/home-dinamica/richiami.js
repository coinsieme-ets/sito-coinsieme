'use strict';
const valenti = require('../../scripts/silvia-feste-editoriale').valenti;
const thumbnail = '<img src="/assets/copertina-case-comunita-roma-est.jpg" width="1600" height="1000" alt="Infografica delle Case della Comunità nei Municipi V, VI e VII di Roma" style="display:block;width:100%;max-width:160px;height:auto;object-fit:contain" decoding="async">';
const reminder = require('./policy.json').showLazioReminder === true ? '<li><h4><a href="https://www.coinsieme.it/anteprima-sportello/#vi-buoni-lazio-2027">Buoni Lazio 2027: domande entro il 30 dicembre</a></h4><small>Scadenza del bando: <time datetime="2026-12-30T12:00:00+01:00">30 dicembre 2026, ore 12 in Italia</time>.</small></li>' : '';
module.exports = { valenti, thumbnail, reminder };

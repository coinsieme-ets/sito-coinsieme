const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const {status,deadline}=require('../anteprima-sportello/app/appuntamenti');
const start='2026-12-17T08:30:00+01:00',end='2026-12-17T13:00:00+01:00';
test('prima del turno: data non confermata non presentata come appuntamento certo',()=>{assert.equal(status(start,end,false,Date.parse('2026-12-17T07:00:00Z')).kind,'unconfirmed');assert.equal(status(start,end,true,Date.parse('2026-12-17T07:00:00Z')).kind,'upcoming');});
test('17 dicembre: fine turno esatta alle 13 italiane, non a fine giornata',()=>{assert.equal(status(start,end,true,Date.parse('2026-12-17T11:59:59Z')).kind,'current');assert.equal(status(start,end,true,Date.parse('2026-12-17T12:00:00Z')).kind,'past');});
test('18 dicembre e dopo il 21: nessun turno passato resta futuro',()=>{for(const t of ['2026-12-18T00:00:00+01:00','2026-12-22T00:00:00+01:00'])assert.equal(status(start,end,false,Date.parse(t)).kind,'past');assert.equal(status('2026-12-21T08:30:00+01:00','2026-12-21T13:00:00+01:00',false,Date.parse('2026-12-21T12:00:00Z')).kind,'past');});
test('fusi orari: offset estivo e invernale espliciti, indipendenti dal PC',()=>{assert.equal(status('2027-07-01T08:30:00+02:00','2027-07-01T13:00:00+02:00',true,Date.parse('2027-07-01T11:00:00Z')).kind,'past');});
test('date ambigue, inesistenti, invertite o orologio invalido falliscono in sicurezza',()=>{for(const [a,b,n] of [['2026-12-17T08:30:00',end,Date.now()],['2026-02-30T08:30:00+01:00',end,Date.now()],[end,start,Date.now()],['x',end,Date.now()],[start,end,NaN]])assert.equal(status(a,b,true,n).kind,'invalid');});
test('termine online: passaggio esatto il 30 dicembre alle 12 italiane',()=>{const d='2026-12-30T12:00:00+01:00';assert.match(deadline(d,Date.parse('2026-12-30T10:59:59Z')),/non ancora trascorso/);assert.match(deadline(d,Date.parse('2026-12-30T11:00:00Z')),/^Termine trascorso/);});
test('scheda esatta approvata; nessuna modifica alle altre schede',()=>{
 const path=require('node:path'),root=path.join(__dirname,'..'),helper=require('./buoni-lazio-card'),a=JSON.parse(fs.readFileSync(path.join(root,'release-buoni-date/approved.json')));
 const current=require('./turismo-imports').restore(fs.readFileSync(path.join(root,'anteprima-sportello/index.html'),'utf8')),restored=helper.restoreHistorical(current),card=helper.extract(current),old=fs.readFileSync(path.join(root,'release-buoni-date/original-card.html'),'utf8');
 assert.equal(helper.sha(current),a.pageAfter);assert.equal(helper.sha(restored),a.pageBefore);
 assert.equal(card.slice(0,card.indexOf('<h5>')),old.slice(0,old.indexOf('<h5>')));
 assert.doesNotMatch(card,/10 dicembre|8 dicembre|prossimo turno/);assert.match(card,/lunedì e mercoledì/);assert.match(card,/non confermata come ultimo turno/);
 const code=fs.readFileSync(path.join(root,'anteprima-sportello/app/appuntamenti.js'),'utf8');assert.equal(helper.sha(code),a.script);assert.doesNotMatch(code,/fetch\(|localStorage|sessionStorage/);assert.match(code,/pageshow/);assert.match(code,/visibilitychange/);
 assert.throws(()=>helper.restoreHistorical(current.replace('Turni finali e pausa natalizia','Dato arbitrario')),/diversa/);
});

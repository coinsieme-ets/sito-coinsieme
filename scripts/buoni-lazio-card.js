'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const {parse,all,attrs,slice}=require('./news-sections');
const root=path.join(__dirname,'..'),folder=path.join(root,'release-buoni-date');
const sha=x=>crypto.createHash('sha256').update(x).digest('hex');
function extract(html){const matches=all(parse(html),n=>n.tagName==='section'&&attrs(n).id==='vi-buoni-lazio-2027');assert.equal(matches.length,1,'Scheda Buoni assente o duplicata');return slice(html,matches[0]);}
function restoreHistorical(html){const a=JSON.parse(fs.readFileSync(path.join(folder,'approved.json'),'utf8')),card=extract(html),old=fs.readFileSync(path.join(folder,'original-card.html'),'utf8');assert.equal(sha(card),a.card,'Scheda diversa dalla versione approvata');assert.equal(sha(old),a.original,'Ricevuta storica alterata');return html.replace(card,old);}
module.exports={sha,extract,restoreHistorical};

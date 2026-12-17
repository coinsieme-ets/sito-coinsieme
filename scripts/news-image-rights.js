'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
function authorization(source,root=path.join(__dirname,'..'),registry){
 registry=registry||JSON.parse(fs.readFileSync(path.join(__dirname,'../content/rassegna/image-rights.json'),'utf8'));
 if(registry.policy!=='deny-unless-documented'||!Array.isArray(registry.authorizations))throw Error('Registro diritti immagini non valido');
 const matches=registry.authorizations.filter(x=>x.source===source);
 if(matches.length>1)throw Error('Autorizzazione immagine ambigua: '+source);
 const grant=matches[0];if(!grant)return null;
 if(!grant.evidenceReference||!grant.reviewedBy||!/^\d{4}-\d{2}-\d{2}$/.test(grant.reviewedAt||'')||!grant.credit||!['permission','license','owned'].includes(grant.basis))throw Error('Autorizzazione immagine incompleta');
 if(grant.expiresAt&&grant.expiresAt<new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Rome'}).format(new Date()))return null;
 if(grant.basis==='license'&&!/^https:\/\//.test(grant.licenseUrl||''))throw Error('Riferimento licenza mancante');
 if(!/^\/assets\/[a-zA-Z0-9_./-]+\.(?:png|jpe?g|webp)$/i.test(grant.path)||grant.path.includes('..')||!/^\w{64}$/.test(grant.sha256||''))throw Error('Risorsa autorizzata non valida');
 const file=path.join(root,grant.path.slice(1));if(!fs.existsSync(file))return null;
 const actual=crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
 if(actual!==grant.sha256)throw Error('Foto diversa da quella autorizzata: '+grant.path);
 return grant;
}
function fingerprint(today){
 const registry=JSON.parse(fs.readFileSync(path.join(__dirname,'../content/rassegna/image-rights.json'),'utf8'));
 const effective={...registry,authorizations:registry.authorizations.map(x=>({...x,active:!x.expiresAt||x.expiresAt>=today}))};
 return crypto.createHash('sha256').update(JSON.stringify(effective)).digest('hex');
}
module.exports={authorization,fingerprint};

// Standalone Sportello fixtures also need the destinations of the shared navigation.
module.exports=(site)=>{
 const fs=require('fs'),path=require('path'),root=path.resolve(__dirname,'../..');
 for(const name of ['chi-siamo.html','cosa-facciamo.html','formazione.html','articoli.html','trasparenza.html','contatti.html']){
  const target=path.join(site,name);
  if(!fs.existsSync(target))fs.copyFileSync(path.join(root,name),target);
 }
 fs.mkdirSync(path.join(site,'content/rassegna'),{recursive:true});fs.copyFileSync(path.join(root,'content/rassegna/notizie-esterne.json'),path.join(site,'content/rassegna/notizie-esterne.json'));
 fs.cpSync(path.join(root,'rassegna'),path.join(site,'rassegna'),{recursive:true});
 require('../build-segnalazioni-pages').build(site);
 fs.mkdirSync(path.join(site,'scelte-difficili'),{recursive:true});
 fs.copyFileSync(path.join(root,'scripts/lotti02/rubrica.html'),path.join(site,'scelte-difficili/index.html'));
};

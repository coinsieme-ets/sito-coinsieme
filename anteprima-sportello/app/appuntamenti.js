(function(root){
  'use strict';
  function instant(value){
    const m=typeof value==='string'&&value.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(Z|[+-]\d{2}:\d{2})$/);
    if(!m)return NaN;
    const [,year,month,day,hour,minute,second]=m.map((v,i)=>i>0&&i<7?Number(v):v);
    if(year<1000||month<1||month>12||day<1||day>new Date(Date.UTC(year,month,0)).getUTCDate()||hour>23||minute>59||second>59)return NaN;
    return Date.parse(value);
  }
  function status(start,end,confirmed,now=Date.now()){
    const a=instant(start),b=instant(end);
    if(!Number.isFinite(now)||!Number.isFinite(a)||!Number.isFinite(b)||b<=a)return {kind:'invalid',text:'Data o orario da verificare con l’URP.'};
    if(now>=b)return {kind:'past',text:'Fascia oraria trascorsa. Per altri turni, contatta l’URP.'};
    if(!confirmed)return {kind:'unconfirmed',text:'Data e disponibilità da confermare con l’URP; nessuna apertura garantita.'};
    if(now<a)return {kind:'upcoming',text:'Appuntamento previsto dal calendario verificato; riconferma eventuali variazioni con l’URP.'};
    return {kind:'current',text:'Fascia oraria indicata per oggi; l’apertura effettiva non è verificata in tempo reale.'};
  }
  function deadline(value,now=Date.now()){
    const d=instant(value);
    if(!Number.isFinite(d)||!Number.isFinite(now))return 'Scadenza da verificare nell’avviso ufficiale.';
    return now>=d?'Termine trascorso secondo l’avviso consultato. Verifica eventuali proroghe sul portale regionale.':'Termine online non ancora trascorso secondo l’avviso consultato; verifica eventuali aggiornamenti regionali.';
  }
  function mount(section,win){
    if(!section)return;
    let timer;
    function update(){
      win.clearTimeout(timer);const now=Date.now(),boundaries=[];
      for(const node of section.querySelectorAll('[data-appuntamento-inizio]')){
        const d=node.dataset,s=status(d.appuntamentoInizio,d.appuntamentoFine,d.appuntamentoConfermato==='true',now);node.textContent=s.text;node.dataset.temporalState=s.kind;
        boundaries.push(instant(d.appuntamentoInizio),instant(d.appuntamentoFine));
      }
      for(const node of section.querySelectorAll('[data-scadenza]')){node.textContent=deadline(node.dataset.scadenza,now);boundaries.push(instant(node.dataset.scadenza));}
      const next=Math.min(...boundaries.filter(n=>Number.isFinite(n)&&n>now));
      if(Number.isFinite(next))timer=win.setTimeout(update,Math.min(2147483647,next-now+25));
    }
    win.addEventListener('pageshow',update);win.addEventListener('focus',update);
    win.document.addEventListener('visibilitychange',()=>{if(!win.document.hidden)update();});update();
  }
  if(typeof module==='object'&&module.exports)module.exports={instant,status,deadline,mount};
  else mount(root.document.getElementById('vi-buoni-lazio-2027'),root);
})(typeof window==='undefined'?globalThis:window);

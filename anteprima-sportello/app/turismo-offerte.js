(()=>{'use strict';
 const data=window.CoinsiemeTourismOffers;if(!data)return;
 const make=(tag,text)=>{const el=document.createElement(tag);if(text)el.textContent=text;return el;};
 const today=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Rome'}).format(new Date());
 const dateLabel=value=>new Intl.DateTimeFormat('it-IT',{dateStyle:'long',timeZone:'Europe/Rome'}).format(new Date(value+'T12:00:00+01:00'));
 function mount(){
  const intro=document.querySelector('.sp-social-intro');if(!intro)return false;
  const panel=make('section');panel.id='turismo-offerte';panel.className='travel-offers';panel.tabIndex=-1;panel.setAttribute('aria-labelledby','travel-offers-title');
  panel.append(make('p','Selezione del '+dateLabel(data.checkedAt)));
  const title=make('h3','Viaggi e crociere: proposte da valutare');title.id='travel-offers-title';panel.append(title);
  panel.append(make('p','Priorità Roma e Civitavecchia. Offerte pubblicate dagli operatori: disponibilità dei posti e adeguatezza alle tue esigenze richiedono conferma. COINSIEME non vende viaggi e non ha effettuato prenotazioni.'));
  const warning=make('p','Prima di prenotare: il prezzo di una cabina ordinaria non dimostra né il costo né la disponibilità di una cabina accessibile. Chiedi conferma scritta di trasporto, camera o cabina, bagno, ausili, escursioni e assistenza.');warning.className='travel-warning';panel.append(warning);
  const filters=make('div');filters.className='travel-filters';filters.setAttribute('role','group');filters.setAttribute('aria-label','Tipo di proposta');
  const status=make('p');status.setAttribute('role','status');const list=make('div');let selected='tutte';const buttons=[];
  for(const [id,label]of [['tutte','Tutte le proposte'],['crociere','Crociere da Civitavecchia'],['viaggi','Viaggi con possibilità da Roma']]){
   const button=make('button',label);button.type='button';button.className='btn btn-outline';button.dataset.offerFilter=id;button.addEventListener('click',()=>{selected=id;draw();});buttons.push(button);filters.append(button);
  }
  const review=make('p');review.className='travel-review';panel.append(filters,review,status,list);intro.before(panel);
  function draw(){
   const day=today(),stale=day>data.reviewBy;
   review.textContent=stale?'Verifica mensile scaduta: le proposte sono sospese in attesa di un nuovo controllo.':'Fonti consultate il '+dateLabel(data.checkedAt)+' · nuova verifica entro il '+dateLabel(data.reviewBy)+'. Controllo mensile programmato; nuove proposte soggette a verifica editoriale.';
   buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.offerFilter===selected)));
   const offers=stale?[]:data.offers.filter(o=>o.start>=day&&(selected==='tutte'||o.kind===selected));
   status.textContent=offers.length+' proposte con dati da confermare';list.replaceChildren();
   if(!offers.length)list.append(make('p','Nessuna proposta aggiornata in questa selezione. Non significa che manchino offerte sul mercato.'));
   for(const offer of offers){
    const article=make('article');article.className='travel-offer';article.dataset.travelOffer=offer.id;
    article.append(make('p',offer.kind==='crociere'?'CIVITAVECCHIA · CROCIERA':'ROMA POSSIBILE · VIAGGIO DI GRUPPO'),make('h4',offer.title),make('p',offer.product),make('p',offer.dates));
    const price=make('p',offer.price);price.className='travel-price';article.append(price,make('p',offer.priceBasis));
    const alert=make('p',offer.kind==='crociere'?'DA CONFERMARE · cabina accessibile, prezzo e posti':'DA CONFERMARE · partenza da Roma, gruppo e quota finale');alert.className='travel-warning';article.append(alert);
    const details=make('details'),summary=make('summary','Costi, accessibilità e condizioni');details.append(summary);
    const dl=make('dl');for(const [label,value]of [['Partenza e rientro',offer.departure],['Operatore e fonte commerciale',offer.operator],['Inclusioni e costi aggiuntivi',offer.included],['Accessibilità dichiarata dalla fonte',offer.accessibility],['Da confermare direttamente',offer.confirm]])dl.append(make('dt',label),make('dd',value));details.append(dl);
    for(const source of offer.sources){const p=make('p'),a=make('a',source.label);a.href=source.url;a.rel='noopener noreferrer';p.append(a);details.append(p);}
    details.append(make('p','Consultazione web: '+data.checkedAt+'. Prezzi variabili, non preventivi vincolanti; nessun contatto diretto con l’operatore effettuato.'));article.append(details);list.append(article);
   }
  }
  let wasVisible=false;
  function visibility(){const shown=!!document.querySelector('[data-journey="turismo"][aria-pressed="true"]');panel.hidden=!shown;if(shown&&!wasVisible&&location.hash==='#turismo-accessibile')requestAnimationFrame(()=>{panel.focus({preventScroll:true});panel.scrollIntoView({block:'start'});});wasVisible=shown;}
  new MutationObserver(visibility).observe(intro.closest('.sp-social-catalog')||intro.parentElement,{subtree:true,attributes:true,attributeFilter:['aria-pressed']});
  let lastDay;
  function refreshDate(){const day=today();if(day!==lastDay){lastDay=day;draw();}}
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshDate();});window.addEventListener('pageshow',refreshDate);setInterval(refreshDate,60000);refreshDate();visibility();return true;
 }
 if(!mount()){const observer=new MutationObserver(()=>{if(mount())observer.disconnect();});observer.observe(document.body,{childList:true,subtree:true});}
})();

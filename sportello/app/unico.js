(() => {
 'use strict';
 const main=document.querySelector('main'),contact=document.getElementById('nota-ascolto');
 const welcome=document.querySelector('.coinsieme-welcome-audio');
 document.getElementById('dp-ufficio').after(contact);
 document.querySelector('.sp-home-lead').textContent='Cerca un servizio oppure scegli la tua zona. Se hai bisogno di orientarti, puoi scriverci.';
 document.querySelector('.sp-preview-notice').hidden=true;
 contact.querySelector('h2').textContent='Una domanda? Scrivici su WhatsApp';
 const make=(tag,text)=>{const e=document.createElement(tag);if(text)e.textContent=text;return e;};
 function fold(node,label,id){const d=make('details');d.id=id;d.className='unico-fold';const s=make('summary',label);node.before(d);d.append(s,node);return d;}
 const examples=document.getElementById('sportello-esempi');
 document.getElementById('sp-examples-note').textContent='Esempi ispirati a richieste reali, nomi di fantasia.';
 const stories=fold(examples,'Hai una domanda simile? Sei esempi quotidiani','unico-storie');
 const catalog=fold(document.getElementById('esplora-servizi'),'Esplora i servizi per argomento','unico-catalogo');
 const hero=document.querySelector('.sp-home-hero');
 const emergency=hero.querySelector('.sp-emergency');
 if(emergency)main.append(emergency);
 const photo=hero.querySelector('img');if(photo){photo.loading='lazy';examples.append(photo);photo.classList.add('unico-stories-photo');}
 hero.hidden=true;
 document.querySelector('.vi-environments').hidden=true;
 const nav=document.querySelector('.dp-ingressi');nav.hidden=true;
 const shortcuts=make('nav');shortcuts.className='unico-shortcuts';shortcuts.setAttribute('aria-label','Altri modi per orientarti');
 for(const [text,href] of [['Esplora per argomento','#esplora-servizi'],['Bambini e famiglie','#bambini-famiglie'],['Domande della vita quotidiana','#sportello-esempi']]){const a=make('a',text);a.href=href;shortcuts.append(a);}
 document.getElementById('dp-ufficio').after(shortcuts);
 document.getElementById('dp-ufficio').after(contact);
 const sticky=make('aside');sticky.className='unico-whatsapp';sticky.setAttribute('aria-label','Contatta lo Sportello');
 const wa=make('a','Scrivici su WhatsApp');wa.href='https://wa.me/393757869684?text='+encodeURIComponent('Buongiorno, vi scrivo dallo Sportello COINSIEME…');wa.target='_blank';wa.rel='noopener noreferrer';
 for(const a of document.querySelectorAll('#nota-ascolto a[href^="https://wa.me/"],.sp-examples-button'))a.href=wa.href;
 const small=make('span','Solo messaggi · 375 786 9684');wa.append(small);sticky.append(wa);document.body.append(sticky);
 function route(){
  let id;try{id=decodeURIComponent(location.hash.slice(1));}catch{return;}
  const target=document.getElementById(id);
  if(target){for(let n=target.parentElement;n;n=n.parentElement)if(n.tagName==='DETAILS')n.open=true;}
  if(id.startsWith('cerca=')||id==='famiglia-quartieri')catalog.open=true;
  if(id==='sportello-esempi')stories.open=true;
  if(target)requestAnimationFrame(()=>target.scrollIntoView({block:'start'}));
 }
 window.addEventListener('hashchange',route);route();
})();

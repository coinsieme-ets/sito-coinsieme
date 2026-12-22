(() => {
  const toggle = document.querySelector('.nav-toggle');
  const menu = document.getElementById('nav-menu');

  if (toggle && menu) {
    const closeMenu = () => {
      menu.classList.remove('open');
      toggle.setAttribute('aria-expanded', 'false');
      toggle.setAttribute('aria-label', 'Apri menu di navigazione');
    };

    toggle.addEventListener('click', (event) => {
      event.stopPropagation();
      const opening = !menu.classList.contains('open');
      menu.classList.toggle('open', opening);
      toggle.setAttribute('aria-expanded', String(opening));
      toggle.setAttribute('aria-label', opening ? 'Chiudi menu di navigazione' : 'Apri menu di navigazione');
    });

    menu.addEventListener('click', (event) => event.stopPropagation());
    menu.querySelectorAll('a').forEach((link) => link.addEventListener('click', closeMenu));
    document.addEventListener('click', closeMenu);
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && menu.classList.contains('open')) {
        closeMenu();
        toggle.focus();
      }
    });
  }

  const data = window.CASA_PREVIEW_DATA || { solutions: {}, paths: {} };
  const roomLabels = {
    panoramica: 'Panoramica della casa',
    ingresso: 'Ingresso',
    soggiorno: 'Soggiorno',
    cucina: 'Cucina',
    bagno: 'Bagno',
    passaggi: 'Corridoio e passaggi',
    camera: 'Camera da letto',
    'tutta-la-casa': 'Soluzioni per tutta la casa'
  };

  const stage = document.getElementById('house-stage');
  const housePlanImage = document.getElementById('house-plan-image');
  const housePlanPlaceholder = document.getElementById('house-plan-placeholder');
  const roomStatus = document.getElementById('room-selection-status');
  const roomButtons = [...document.querySelectorAll('.house-room-selector button')];
  const hotspots = [...document.querySelectorAll('.hotspot')];

  if (data.assets?.housePlan && housePlanImage && housePlanPlaceholder) {
    housePlanImage.src = data.assets.housePlan;
    housePlanImage.alt = data.assets.housePlanAlt || 'Illustrazione della casa interattiva';
    housePlanImage.hidden = false;
    housePlanPlaceholder.hidden = true;
  }

  const selectRoom = (room) => {
    if (!stage || !roomLabels[room]) return;
    stage.dataset.activeRoom = room;
    roomButtons.forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.room === room)));
    hotspots.forEach((button) => {
      const relevant = room === 'panoramica' || button.dataset.room === room || (room !== 'tutta-la-casa' && button.dataset.room === 'tutta-la-casa');
      button.classList.toggle('is-room-active', room !== 'panoramica' && relevant);
      button.classList.toggle('is-room-muted', !relevant);
    });
    if (roomStatus) {
      roomStatus.textContent = room === 'panoramica'
        ? 'Panoramica della casa: scegli una stanza o uno degli oggetti.'
        : `${roomLabels[room]} in evidenza. Gli altri ambienti restano disponibili.`;
    }
  };

  roomButtons.forEach((button) => button.addEventListener('click', () => selectRoom(button.dataset.room)));

  const media = document.getElementById('object-media');
  const title = document.getElementById('object-title');
  const benefit = document.getElementById('object-benefit');
  const how = document.getElementById('object-how');
  const advantages = document.getElementById('object-advantages');
  const limits = document.getElementById('object-limits');
  const requirements = document.getElementById('object-requirements');
  const detailPanel = document.getElementById('object-detail-panel');
  const discoverButton = document.getElementById('discover-solution');
  const roomLink = document.getElementById('object-room-link');
  const articleLink = document.getElementById('object-article-link');

  const closeObjectDetails = () => {
    if (!detailPanel || !discoverButton) return;
    detailPanel.hidden = true;
    discoverButton.setAttribute('aria-expanded', 'false');
    discoverButton.textContent = 'Scopri come funziona';
  };

  hotspots.forEach((button) => {
    button.addEventListener('click', (event) => {
      const solution = data.solutions[button.dataset.solution];
      if (!solution || !media || !title || !benefit || !how || !advantages || !limits || !requirements || !roomLink || !discoverButton) return;

      hotspots.forEach((item) => item.removeAttribute('aria-pressed'));
      button.setAttribute('aria-pressed', 'true');
      selectRoom(button.dataset.room);
      title.textContent = solution.title;
      benefit.textContent = solution.benefit;
      how.textContent = solution.how;
      advantages.textContent = solution.advantages;
      limits.textContent = solution.limits;
      requirements.textContent = solution.requirements;
      roomLink.href = solution.room;
      roomLink.hidden = false;
      roomLink.textContent = ({'#sim-light':'Illumina il corridoio','#sim-help':'Simula un avviso','#sim-blind':'Apri la tapparella','#robot-demo':'Avvia il robot'})[solution.room] || 'Vai alle schede';
      if (articleLink) {
        const secondary = solution.article || solution.secondaryLink;
        articleLink.hidden = !secondary;
        articleLink.textContent = solution.secondaryLabel || 'Approfondisci: aprire senza chiavi e rispondere al citofono da lontano';
        if (secondary) articleLink.href = secondary;
        else articleLink.removeAttribute('href');
      }
      discoverButton.disabled = false;
      closeObjectDetails();

      media.replaceChildren();
      const illustration = data.assets?.cardImages?.[solution.imageTitle || solution.title];
      const imageData = illustration || (solution.image ? {
        src: solution.image,
        alt: solution.alt,
        width: 640,
        height: 420
      } : null);
      if (imageData) {
        const image = document.createElement('img');
        image.src = imageData.src;
        image.alt = imageData.alt;
        image.width = imageData.width;
        image.height = imageData.height;
        image.loading = 'lazy';
        image.decoding = 'async';
        media.append(image);
        const imageNote = illustration ? data.assets.solutionImageNote : solution.imageNote;
        if (imageNote) {
          const note = document.createElement('span');
          note.className = 'object-image-note';
          note.textContent = imageNote;
          media.append(note);
        }
      } else {
        const placeholder = document.createElement('div');
        placeholder.className = 'image-placeholder';
        placeholder.setAttribute('role', 'img');
        placeholder.setAttribute('aria-label', `Immagine definitiva da inserire per ${solution.title}`);
        const label = document.createElement('span');
        label.textContent = 'Immagine del dispositivo da inserire';
        placeholder.append(label);
        media.append(placeholder);
      }

      if (event.detail > 0 && window.matchMedia('(max-width: 900px)').matches) {
        const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        document.querySelector('.object-preview')?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
      }
    });
  });

  document.querySelectorAll('.solution').forEach((card) => {
    const heading = card.querySelector('h3')?.textContent.trim();
    const illustration = heading && data.assets?.cardImages?.[heading];
    if (!illustration || card.querySelector('.solution-media')) return;

    const figure = document.createElement('figure');
    figure.className = 'solution-media';
    const image = document.createElement('img');
    image.src = illustration.src;
    image.alt = illustration.alt;
    image.width = illustration.width;
    image.height = illustration.height;
    image.loading = 'lazy';
    image.decoding = 'async';
    const caption = document.createElement('figcaption');
    caption.textContent = data.assets.solutionImageNote;
    figure.append(image, caption);
    card.prepend(figure);
  });

  discoverButton?.addEventListener('click', () => {
    if (!detailPanel) return;
    const opening = detailPanel.hidden;
    detailPanel.hidden = !opening;
    discoverButton.setAttribute('aria-expanded', String(opening));
    discoverButton.textContent = opening ? 'Nascondi i dettagli' : 'Scopri come funziona';
  });

  const cards = [...document.querySelectorAll('.solution')];
  const status = document.getElementById('path-status');
  const statusText = document.getElementById('path-status-text');
  const clearPath = document.getElementById('clear-path');

  const resetPath = () => {
    cards.forEach((card) => card.classList.remove('is-recommended', 'is-muted'));
    document.querySelectorAll('.path-action').forEach((button) => button.removeAttribute('aria-pressed'));
    if (status) status.hidden = true;
  };

  document.querySelectorAll('.path-action').forEach((button) => {
    button.addEventListener('click', () => {
      const path = data.paths[button.dataset.path];
      if (!path) return;

      resetPath();
      let matches = 0;
      cards.forEach((card) => {
        const heading = card.querySelector('h3')?.textContent || '';
        const relevant = path.terms.some((term) => heading.includes(term));
        card.classList.add(relevant ? 'is-recommended' : 'is-muted');
        if (relevant) matches += 1;
      });
      button.setAttribute('aria-pressed', 'true');
      if (status && statusText) {
        statusText.textContent = `${path.label}: ${matches} soluzioni evidenziate. Tutte le altre restano disponibili.`;
        status.hidden = false;
        status.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    });
  });

  clearPath?.addEventListener('click', resetPath);

})();


for (const panel of document.querySelectorAll('[data-kind]')) {
  const kind=panel.dataset.kind;
  const status=panel.querySelector('[role=status]');
  if (!status) continue;
  const original=status.textContent;
  const controls=panel.querySelectorAll('[data-cmd]');
  let on=false;
  function callState(state) {
    const next={incoming:'answer', active:'end', ended:'retry'}[state];
    for (const button of controls) button.disabled=button.dataset.cmd!==next;
    return panel.querySelector('[data-cmd="'+next+'"]');
  }
  if(kind==='call') callState('incoming');
  panel.querySelectorAll('.trial-controls').forEach(el=>el.hidden=false);
  panel.addEventListener('click',event=>{
    const button=event.target.closest('[data-cmd]');
    if(!button) return;
    const cmd=button.dataset.cmd;
    if(kind==='call'){
      const state={answer:'active',end:'ended',retry:'incoming'}[cmd];
      status.textContent={incoming:original,active:'Chiamata simulata',ended:'Chiamata terminata'}[state];
      callState(state).focus();
    } else if(kind==='help'){
      status.textContent={retry:original,event:'Avviso di prova destinato alla persona concordata. Nessun intervento confermato.',outside:'Fuori copertura: nessun avviso. Se possibile usa la chiamata manuale o segui il piano concordato.',unanswered:'Nessuna risposta. Segui il piano concordato, per esempio chiama il secondo contatto.'}[cmd];
    } else {
      on=cmd==='enter'||cmd==='up'||(cmd==='switch'&&!on);
      panel.querySelector('.demo-scene').classList.toggle('is-on',on);
      status.textContent=kind==='light'?(on?'Luce accesa.':'Luce spenta.'):(on?'Tapparella alzata. Entra luce.':'Tapparella abbassata.');
    }
  });
}


function openTrial(){
 const panel=document.getElementById(location.hash.slice(1));
 if(panel?.matches('details.trial,#robot-demo')){panel.open=true;panel.querySelector('summary').focus({preventScroll:true});panel.scrollIntoView({block:'start'});}
}
document.addEventListener('click',event=>{const a=event.target.closest('a');if(a && a.hash===location.hash && a.getAttribute('href')===a.hash)openTrial();});
window.addEventListener('hashchange',openTrial);openTrial();

;(() => {
if(typeof HTMLDialogElement==='undefined'||!Element.prototype.attachShadow)return;
const sections=[...document.querySelectorAll('.room-section')];
const originals=sections.flatMap(s=>[...s.querySelectorAll('article.solution')]);
const data=[[0, "Tapparelle elettriche e tende motorizzate", "Alza e abbassa le tapparelle con un pulsante, un telecomando o la voce.", "tapparelle-motorizzate", "", "", ""], [0, "Controllo del clima", "Regola la temperatura senza dover raggiungere il termostato.", "s0", "background-size:306% 306%;background-position:1% 1%", "", ""], [0, "Robot per la pulizia dei pavimenti", "Riduci la fatica di passare l’aspirapolvere o lavare il pavimento.", "s0", "background-size:306% 306%;background-position:50% 1%", "", ""], [0, "Comandi vocali e pulsanti semplificati", "Accendi la luce o aziona una tapparella anche senza usare le mani.", "s0", "background-size:306% 306%;background-position:99% 1%", "", ""], [0, "Chiamata di aiuto e telesoccorso", "Chiedi aiuto con un pulsante e scopri chi riceve la chiamata.", "chiamata-aiuto", "", "", ""], [0, "Rilevatori di fumo, gas e acqua", "Scegli il sensore adatto al rischio che vuoi rilevare.", "s0", "background-size:306% 306%;background-position:1% 50%", "", ""], [0, "Prevenzione delle cadute", "Rendi più sicuri i passaggi con luci, appoggi e superfici antiscivolo.", "s0", "background-size:306% 306%;background-position:50% 50%", "", ""], [0, "Pinza prensile", "Raccogli oggetti leggeri senza chinarti.", "pinza-prensile", "", "", ""], [0, "Carrello domestico", "Sposta oggetti fra le stanze senza tenerli in mano.", "s0", "background-size:306% 306%;background-position:99% 50%", "", ""], [0, "Deambulatore per interni", "Valuta un sostegno per camminare negli spazi di casa.", "s0", "background-size:306% 306%;background-position:1% 99%", "", ""], [1, "Vedere chi arriva e aprire senza spostarsi", "Guarda chi suona e rispondi anche dal divano.", "videocitofono", "", "", ""], [1, "Serrature intelligenti: telefono, codice e impronta", "Apri la porta senza dover girare una chiave.", "s0", "background-size:306% 306%;background-position:50% 99%", "", ""], [1, "Motorizzazione della porta", "Muovi il battente quando la porta è troppo pesante da spingere.", "s0", "background-size:306% 306%;background-position:99% 99%", "", ""], [1, "Elevatori verticali per piccoli dislivelli", "Supera pochi gradini anche restando in carrozzina.", "s1", "background-size:306% 306%;background-position:1% 1%", "", ""], [1, "Maniglioni e soglie raccordate", "Valuta un appoggio e una soglia più facile da attraversare.", "s1", "background-size:306% 306%;background-position:50% 1%", "", ""], [2, "Videocomunicazione semplificata", "Parla con una persona cara con pochi comandi.", "s1", "background-size:306% 306%;background-position:99% 1%", "", ""], [2, "Poltrona con alzata assistita", "Trova un aiuto per passare dalla posizione seduta a quella in piedi.", "poltrona-alzata-assistita", "", "", ""], [2, "Telecomando semplificato", "Gestisci la TV con pochi tasti grandi e riconoscibili.", "telecomando-semplificato", "", "", ""], [2, "Scrivania regolabile elettricamente: TROTTEN e MITTZON", "Adatta il piano di lavoro all’altezza della seduta.", "s1", "background-size:306% 306%;background-position:1% 50%", "", ""], [3, "Piani di lavoro accessibili", "Prepara i pasti con spazio per le gambe sotto il piano.", "s1", "background-size:306% 306%;background-position:50% 50%", "", ""], [3, "Induzione e spegnimento automatico", "Imposta la durata della cottura e verifica le funzioni del piano.", "piano-induzione", "", "", ""], [3, "Utensili con presa facilitata", "Impugna le posate con meno sforzo.", "s1", "background-size:306% 306%;background-position:99% 50%", "", ""], [3, "Apribarattoli e apribottiglie", "Apri tappi e coperchi anche con poca forza nelle mani.", "s1", "background-size:306% 306%;background-position:1% 99%", "", ""], [3, "Vassoio e stoviglie adattate", "Scegli bordi e appoggi per rendere più semplice il pasto.", "s1", "background-size:306% 306%;background-position:50% 99%", "", ""], [3, "Apertura a pressione: UTRUSTA elettrico", "Apri un cassetto con una leggera pressione.", "s1", "background-size:306% 306%;background-position:99% 99%", "", ""], [3, "Piano estraibile: UTRUSTA", "Avvicina il piano di lavoro quando serve.", "s2", "background-size:306% 306%;background-position:1% 1%", "", ""], [4, "Maniglioni correttamente fissati", "Individua i punti in cui ti serve un appoggio stabile.", "maniglioni-sostegno", "", "", ""], [4, "Doccia accessibile", "Riduci gli ostacoli all’ingresso della doccia.", "s2", "background-size:306% 306%;background-position:50% 1%", "", ""], [4, "Sollevatore per trasferimenti", "Valuta gli spazi e l’assistenza necessari per un trasferimento.", "s2", "background-size:306% 306%;background-position:99% 1%", "", ""], [4, "Sedia o sgabello da doccia", "Lavati da seduto con un sostegno adatto allo spazio.", "seduta-doccia", "", "", ""], [4, "Doccetta e rubinetto a leva", "Raggiungi il getto e regola l’acqua con meno movimenti.", "s2", "background-size:306% 306%;background-position:1% 50%", "", ""], [4, "Rialzo WC o telaio", "Valuta un supporto per sederti e rialzarti dal WC.", "s2", "background-size:306% 306%;background-position:50% 50%", "", ""], [4, "Vasca con sportello", "Valuta l’ingresso laterale e lo spazio necessario per entrare.", "s2", "background-size:306% 306%;background-position:99% 50%", "", ""], [4, "WC con bidet integrato e sedili attrezzati", "Scopri le funzioni per l’igiene da seduti.", "s2", "background-size:306% 306%;background-position:1% 99%", "", ""], [4, "Seduta da doccia: BÄSINGEN", "Confronta le caratteristiche di una seduta per la doccia.", "s2", "background-size:306% 306%;background-position:50% 99%", "", ""], [4, "Supporti nel bagno: BÄSINGEN", "Distingui gli accessori da bagno dagli appoggi per la persona.", "s2", "background-size:306% 306%;background-position:99% 99%", "", ""], [5, "Luci accessibili e automatizzate", "Illumina il percorso senza cercare l’interruttore al buio.", "illuminazione-notturna", "", "", ""], [5, "Rimozione di ostacoli e soglie", "Controlla dislivelli e ostacoli tra una stanza e l’altra.", "s3", "background-size:306% 306%;background-position:1% 1%", "", ""], [5, "Porte scorrevoli o alleggerite", "Riduci l’ingombro di una porta aperta.", "s3", "background-size:306% 306%;background-position:50% 1%", "", ""], [5, "Corrimano continui", "Trova un appoggio lungo i percorsi più usati.", "s3", "background-size:306% 306%;background-position:99% 1%", "", ""], [6, "Letto regolabile elettricamente", "Cambia posizione a letto con un comando.", "letto-regolabile", "", "", ""], [6, "Oggetti a portata di mano", "Organizza il comodino per raggiungere ciò che serve.", "comodino-organizzato", "", "", ""], [6, "Ausili per vestirsi", "Scopri gli strumenti per infilare calze e scarpe.", "s3", "background-size:306% 306%;background-position:1% 50%", "", ""], [6, "Ripiano estraibile per il guardaroba: KOMPLEMENT", "Porta i vestiti verso di te senza allungarti nell’armadio.", "s3", "background-size:306% 306%;background-position:50% 50%", "", ""]], rooms=["Tutta la casa", "Ingresso", "Soggiorno", "Cucina", "Bagno", "Corridoi e passaggi", "Camera da letto"];
if(sections.length!==7||originals.length!==data.length||originals.some((a,i)=>a.querySelector('h3')?.textContent.trim()!==data[i][1]||a.closest('.room-section')!==sections[data[i][0]]))return;
const host=document.createElement('div'), root=host.attachShadow({mode:'open'});
host.id='catalogo-ausili';
root.innerHTML="<style>\n*{box-sizing:border-box}:host{display:block;scroll-margin-top:110px;padding:32px 0;margin:0;background:#f8f7f2;color:#193e35;font:17px/1.48 Arial,sans-serif}.catalog{width:min(1200px,93%);margin:auto}header,nav,.row,form{display:flex;align-items:center;gap:12px}header{padding:18px 0;font-weight:bold}header img{width:42px}header span{font-size:21px;letter-spacing:1px}header b{border-left:1px solid #becbc6;padding-left:16px}small{margin-left:auto;font-size:14px;color:#52655e}nav{gap:4px;flex-wrap:wrap;border-block:1px solid #cbd6cf;padding:10px 0}button,input,a{font:inherit;color:inherit}button{cursor:pointer;border:none;background:none;text-align:left}nav button{padding:10px 15px;border-radius:7px;font-size:16px;font-weight:bold}nav button[aria-pressed=true]{background:#184e3e;color:white}button:hover{background:#e2eee7}:focus-visible{outline:3px solid #b64400;outline-offset:3px}.row{justify-content:space-between;margin:28px 0 18px;flex-wrap:wrap}h2{font: bold 43px Georgia;margin:0;letter-spacing:-1px}h2 span{font:normal 16px Arial;letter-spacing:0;color:#52655e;margin-left:12px}input{width:100%;border:1px solid #97ada4;padding:12px 16px;border-radius:9px;background:white}form{width:min(100%,345px)}#grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:20px}.card{border-radius:16px;background:white;border:1px solid #dedfd6;display:grid;grid-template-columns:39% 61%;overflow:hidden;box-shadow:0 3px 8px #18352d07;padding:0}.card:hover{background:white;border-color:#397260;box-shadow:0 5px 16px #163a3015}.pic{aspect-ratio:1;align-self:center;background-size:cover;background-position:center;width:100%;border-radius:10px}.text{display:flex;flex-direction:column;padding:22px;gap:11px}.title{font-size:23px;line-height:1.15;letter-spacing:-.55px;color:#213932}.summary{color:#46544e;line-height:1.4}.cta{font-weight:bold;font-size:16px;color:#146049;margin-top:auto;padding-top:5px}.cta i{color:#ab4009;font-style:normal;margin-left:8px;font-size:20px}footer{margin:30px 0 60px}dialog{border:none;border-radius:18px;max-width:min(94%,610px);color:inherit;padding:26px;font-size:18px}dialog::backdrop{background:#102a25aa}dialog button{float:right;padding:8px}dialog .pic{width:200px;margin:auto}dialog a{display:block;color:#126346;font-weight:bold;margin:20px 0}dialog h2{line-height:1.15}#note{font-size:15px;color:#53645d;margin:0 0 20px} @media(max-width:1100px){#grid{grid-template-columns:1fr}.card{grid-template-columns:min(32%,220px) auto}}@media(max-width:650px){header b{display:none}header span{font-size:16px}nav button{font-size:15px;padding:8px}.card{grid-template-columns:1fr}.pic{width:80%;margin:12px auto 0}.text{padding:18px}h2{font-size:33px}h2 span{display:block;margin:6px 0}}.s1{background-image:url(\"assets/ausili/s1.webp\")}.letto-regolabile{background-image:url(\"assets/ausili/letto-regolabile.webp\")}.illuminazione-notturna{background-image:url(\"assets/ausili/illuminazione-notturna.webp\")}.s0{background-image:url(\"assets/ausili/s0.webp\")}.maniglioni-sostegno{background-image:url(\"assets/ausili/maniglioni-sostegno.webp\")}.seduta-doccia{background-image:url(\"assets/ausili/seduta-doccia.webp\")}.chiamata-aiuto{background-image:url(\"assets/ausili/chiamata-aiuto.webp\")}.pinza-prensile{background-image:url(\"assets/ausili/pinza-prensile.webp\")}.s3{background-image:url(\"assets/ausili/s3.webp\")}.comodino-organizzato{background-image:url(\"assets/ausili/comodino-organizzato.webp\")}.piano-induzione{background-image:url(\"assets/ausili/piano-induzione.webp\")}.tapparelle-motorizzate{background-image:url(\"assets/ausili/tapparelle-motorizzate.webp\")}.s2{background-image:url(\"assets/ausili/s2.webp\")}.poltrona-alzata-assistita{background-image:url(\"assets/ausili/poltrona-alzata-assistita.webp\")}.videocitofono{background-image:url(\"assets/ausili/videocitofono.webp\")}.telecomando-semplificato{background-image:url(\"assets/ausili/telecomando-semplificato.webp\")}\n\n.tools{display:flex;align-items:center;gap:14px;justify-content:space-between;flex-wrap:wrap;margin-bottom:24px}\n.switch{display:flex;gap:3px;border-radius:10px;padding:4px;background:#e4eae3}\n.switch button{padding:10px 16px;border-radius:7px;font-size:16px;font-weight:bold}\n.switch [aria-pressed=true]{background:#194f40;color:white}\n#note{margin:0;max-width:640px}#grid{display:block}\n.group+.group{margin-top:34px}\n.group h2{display:flex;align-items:center;gap:14px;font-size:23px;margin:0 0 15px;line-height:1.25}\n.group h2:before{content:\"\";height:24px;width:5px;background:#bf531c;border-radius:3px;flex:none}\n.group h2:after{content:\"\";height:1px;background:#c8d3c9;flex:auto}\n.cards{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:18px}\n.card{grid-template-columns:34% 66%}.text{padding:18px 20px;gap:8px}.title{font-size:22px}\n.loc{color:#875020;font-weight:bold;font-size:14px}\n@media(min-width:1101px){\n.cards>.card:last-child:nth-child(odd){grid-column:1/-1;grid-template-columns:calc(17% - 3px) 1fr}\n.cards>.card:last-child:nth-child(odd) .text{display:grid;grid-template-columns:1fr auto;align-content:center;column-gap:35px;padding-right:36px}\n.cards>.card:last-child:nth-child(odd) .text>*{grid-column:1}\n.cards>.card:last-child:nth-child(odd) .text .cta{grid-column:2;grid-row:1/4;align-self:center;margin:0}\n}\n@media(max-width:1100px){.cards{grid-template-columns:1fr}.card{grid-template-columns:min(32%,210px) auto}}\n@media(max-width:650px){.card{grid-template-columns:1fr}.switch{width:100%}.switch button{flex:auto;text-align:center;padding:11px 6px;font-size:15px}.group h2{font-size:21px}}\n .group h2{font-family:Arial,sans-serif} #intro{margin:28px 0} #back{padding:10px} .recommended{outline:3px solid #aa480e}.recommended .title:before{content:\"In evidenza · \";color:#963e00}</style><div class=\"catalog\"><nav aria-label=\"Ambienti\"></nav><div class=row><h2 aria-live=\"polite\"></h2><form><input type=search aria-label=\"Cerca in tutta la casa\" placeholder=\"Cerca in tutti gli ambienti…\"></form></div><div class=\"tools\"><div class=\"switch\" role=\"group\" aria-label=\"Ordina le schede\"><button aria-pressed=\"true\">Per tipologia</button><button aria-pressed=\"false\">Dalla A alla Z</button></div><p id=note>Le immagini sono illustrazioni di esempio. Per i modelli citati, consulta le fonti nella scheda originale.</p></div><div id=grid></div><div id=\"intro\"></div><button id=\"back\">↑ Torna agli ambienti</button></div>";
let room=0;
const el=s=>root.querySelector(s),field=el('input');
function pic(a){return '<div class="pic '+a[3]+'" style="'+a[4]+'" aria-hidden="true"></div>'}
rooms.forEach((v,i)=>{let b=document.createElement('button');b.textContent=v;b.onclick=()=>{room=i;field.value='';show()};el('nav').append(b)})
const groups={
'Automazione e comfort':[0,1,3],
'Mobilità e autonomia':[7,8,9],
'Pulizia e gestione domestica':[2],
'Sicurezza e prevenzione':[4,5,6],
'Apertura e controllo degli accessi':[10,11,12],
'Appoggi e dislivelli':[13,14],
'Comunicazione e comandi':[15,17],
'Sedute e postazioni di lavoro':[16,18],
'Arredi e piani di lavoro':[19,24,25],
'Cottura e preparazione dei pasti':[20,21,22],
'Stoviglie e accessori per la tavola':[23],
'Appoggi e trasferimenti':[26,28,35],
'Doccia e vasca':[27,29,30,32,34],
'WC e igiene personale':[31,33],
'Illuminazione e appoggi':[36,39],
'Porte e soglie':[37,38],
'Abbigliamento e guardaroba':[42,43],
'Letto e comodino':[40,41]};
const cmp=new Intl.Collator('it',{sensitivity:'base',numeric:true}).compare;
for(const [name,ids] of Object.entries(groups))for(const i of ids)data[i][7]=name;
let az=false;
const modes=root.querySelectorAll('.switch button');
modes.forEach((b,i)=>b.onclick=()=>{az=!!i;show()});
function show(){modes.forEach((b,i)=>b.setAttribute('aria-pressed',!!i===az));let q=field.value.trim().toLowerCase();root.querySelectorAll('nav button').forEach((b,i)=>b.setAttribute('aria-pressed',!q&&i===room));let list=data.filter(a=>q?[rooms[a[0]],a[1],a[2],originals[data.indexOf(a)].textContent,a[7]].join(' ').toLowerCase().includes(q):a[0]===room);el('h2').innerHTML=(q?'Risultati':rooms[room])+'<span>'+list.length+(list.length===1?' scheda':' schede')+'</span>';el('#intro').innerHTML=q?'':'<details><summary>Approfondisci · '+rooms[room]+'</summary><slot name="intro'+room+'"></slot></details>';
let g=el('#grid');g.innerHTML=list.length?'':'Prova un’altra parola, ad esempio “doccia”.';list.sort((a,b)=>cmp(a[1],b[1]));
for(const name of az&&list.length?['']:[...new Set(list.map(a=>a[7]))].sort(cmp)){
const wrap=document.createElement('div');wrap.className='group';
if(name){let h=document.createElement('h2');h.textContent=name;wrap.append(h)}
const cards=document.createElement('div');cards.className='cards';wrap.append(cards);g.append(wrap);
list.filter(a=>!name||a[7]===name).forEach(a=>{let b=document.createElement('button');b.className='card';b.innerHTML=pic(a)+'<div class=text>'+(q?'<span class="loc">'+rooms[a[0]]+'</span>':'')+'<strong class=title>'+a[1]+'</strong><span class=summary>'+a[2]+'</span><span class=cta>Apri la scheda <i>→</i></span></div>';const item=originals[data.indexOf(a)];
if(item.classList.contains('is-recommended'))b.classList.add('recommended');
b.onclick=()=>display(item);
cards.append(b)})}}
field.oninput=show;el('form').onsubmit=e=>e.preventDefault();

const styles=document.createElement('style');
styles.textContent=`
.room-section.catalog-source{display:contents}
.catalog-source .room-layout,.catalog-source .solution-grid{display:contents}
.catalog-source dialog{border:0;border-radius:16px;padding:0;width:min(680px,95vw);max-height:88dvh;overflow:auto;overscroll-behavior:contain;color:#203e34;margin:auto}
.catalog-source dialog:not([open]){display:none}
.catalog-source dialog::backdrop{background:#102a25aa}
.catalog-source dialog .solution{width:100%;margin:0;max-width:none;opacity:1;overflow-wrap:anywhere}
.catalog-source .close-card{position:sticky;top:0;background:#174e40;color:white;border:0;padding:12px 20px;width:100%;font:bold 17px Arial;text-align:right;cursor:pointer;z-index:5}
#catalogo-ausili .room-intro{position:static;margin:18px auto;max-width:760px}
#catalogo-ausili .room-intro img{max-width:320px}
.catalog-source .example-image{width:min(100%,320px);aspect-ratio:1;margin:0 auto 15px;background-position:center}
`;
const fold=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
function display(item,target){
 const d=item.closest('dialog');
 if(!d.open){d.showModal();d.scrollTop=0}
 if(target&&target!==item){if(target.matches('details'))target.open=true;
 requestAnimationFrame(()=>{target.scrollIntoView({block:'center'});target.querySelector('summary')?.focus({preventScroll:true})})}
}
function route(){
 const key=location.hash.slice(1),target=document.getElementById(key);
 const item=key.startsWith('scheda-')?originals.find(a=>fold(a.querySelector('h3').textContent)===key.slice(7)):target?.closest('article.solution');
 const i=sections.indexOf((item||target)?.closest('.room-section'));
 if(i<0)return;
 room=i;field.value='';show();host.scrollIntoView({block:'start'});
 if(item)display(item,target);else el('nav button[aria-pressed=true]').focus({preventScroll:true})
}
show();
document.head.append(styles);
sections[0].before(host);
sections.forEach((s,i)=>{
 const intro=s.querySelector('.room-intro');
 intro.slot='intro'+i;host.append(intro);s.classList.add('catalog-source');
});
originals.forEach((a,i)=>{
 const d=document.createElement('dialog'),close=document.createElement('button');
 d.setAttribute('aria-label',data[i][1]);close.className='close-card';close.textContent='Chiudi ×';close.onclick=()=>d.close();
 a.before(d);d.append(close,a);
 if(!a.querySelector('figure, .solution-media')&&/^s[0-3]$/.test(data[i][3])){
 const f=document.createElement('figure');f.innerHTML='<div class="example-image" style="background-image:url(assets/ausili/'+data[i][3]+'.webp);'+data[i][4]+'"></div><figcaption>Illustrazione di esempio. Non raffigura un modello verificato.</figcaption>';a.prepend(f)}
});
el('#back').onclick=()=>{host.scrollIntoView();el('nav button').focus({preventScroll:true})};
document.querySelectorAll('.path-action,#clear-path').forEach(b=>b.addEventListener('click',()=>{
 field.value='';const hit=originals.find(a=>a.classList.contains('is-recommended'));
 if(hit)room=data[originals.indexOf(hit)][0];show();
}));
window.addEventListener('hashchange',route);
document.addEventListener('click',e=>{const a=e.target.closest('a[href^="#"]');if(a&&a.hash===location.hash){e.preventDefault();route()}});
route();
})();

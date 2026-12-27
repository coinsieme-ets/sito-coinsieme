/* Interessi soltanto in memoria; nessuna lettura del racconto. */
(() => {
  'use strict';
  const root=document.getElementById('esplora-servizi');
  const catalog=window.SportelloServizi,engine=window.SportelloOrientamento;
  const choices=root.querySelector('#servizi-scelte'),results=root.querySelector('#servizi-risultati'),status=root.querySelector('#servizi-stato');
  const make=(tag,text,className)=>{const el=document.createElement(tag);if(text)el.textContent=text;if(className)el.className=className;return el;};
  // Simple line icons supplement the visible labels; they carry no information alone.
  const paths={house:'M3 10 12 3l9 7M5 9v12h14V9M9 21v-8h6v8',people:'M8 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8M2 21v-3a6 6 0 0 1 12 0v3M17 4a4 4 0 0 1 0 8M18 15a5 5 0 0 1 4 5',heart:'M20 5c-3-3-6 0-8 2-2-2-5-5-8-2-5 5 3 11 8 15 5-4 13-10 8-15',chat:'M3 3h18v14H9l-6 4V3M7 8h10M7 12h7',bag:'M4 7h16v14H4V7M8 7V5a4 4 0 0 1 8 0v2',phone:'M6 2h12v20H6V2M10 18h4',route:'M5 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6M19 22a3 3 0 1 0 0-6 3 3 0 0 0 0 6M5 8v6h14v2',building:'M2 8 12 2l10 6H2M4 21h16M6 10v8M12 10v8M18 10v8'};
  const az=new Intl.Collator('it',{sensitivity:'base',numeric:true}).compare;
  const menu=[...catalog.areas].sort((a,b)=>az(a.title,b.title));
  for(const area of menu){
    const label=make('label',null,'sp-service-choice'),input=make('input');input.type='checkbox';input.value=area.id;input.id='servizio-'+area.id;
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');
    const path=document.createElementNS('http://www.w3.org/2000/svg','path');path.setAttribute('d',area.icon==='health'?'M9 3h6v6h6v6h-6v6H9v-6H3V9h6V3':paths[area.icon]);svg.append(path);
    const copy=make('span');copy.append(make('strong',area.title),make('span',area.id==='abitare'&&window.SportelloCoabitazione?'Cohousing e coabitazione solidale.':area.text));label.append(input,svg,copy);choices.append(label);
  }
  function selected(){// L’ordine di attribuzione delle schede condivise resta quello del catalogo.
    const active=new Set([...choices.querySelectorAll('input:checked')].map(input=>input.value));
    return catalog.areas.filter(a=>active.has(a.id)).map(a=>a.id);}
  const homeControls=make('fieldset',null,'sp-home-filters');
  homeControls.append(make('legend','Assistenza a domicilio: affina la ricerca'));
  function selectControl(id,label,items){
    const wrapper=make('label',label),select=make('select');select.id=id;
    for(const [value,text] of items){const option=make('option',text);option.value=value;select.append(option);}
    wrapper.append(select);homeControls.append(wrapper);select.addEventListener('change',render);return select;
  }
  const homeKind=selectControl('domicilio-tipo','Che cosa cerchi?',[['tutti','Tutte le tipologie'],['badante','Cerco una badante o un assistente familiare'],['cooperativa','Cerco una cooperativa di assistenza domiciliare'],['pubblico','Cerco i servizi sociali del Municipio'],['ausili','Assistenza tecnica per ausili domestici'],['podologia','Podologi a domicilio e in studio'],['psicoterapia','Psicoterapeuti a domicilio e in studio'],['psicologia','Sostegno psicologico online'],['fisioterapia','Fisioterapia e riabilitazione a domicilio'],['infermieristica','Infermieri a domicilio']]);
  const homeTerritory=selectControl('domicilio-territorio','Territorio',[['tutti','Tutti gli operatori censiti'],['v','Municipio Roma V'],['vi','Municipio Roma VI delle Torri'],['est','Roma Est · Municipi IV, V, VI e VII'],['roma','Tutta Roma · solo copertura espressamente dichiarata']].filter(([value])=>value!=='roma'||engine.hasDocumentedRomeCoverage(catalog)));
  const national=make('option','Copertura nazionale dichiarata · intervento locale da concordare');national.value='nazionale';homeTerritory.append(national);
  const searchLabel=make('label','Cerca per nome, servizio o ausilio'),homeName=make('input');homeName.type='search';homeName.id='domicilio-nome';searchLabel.append(homeName);homeControls.append(searchLabel);homeName.addEventListener('input',render);
  homeControls.append(make('p','I filtri riguardano soltanto Assistenza a domicilio. Municipio V e Roma Est includono sedi accertate o territori documentati, non disponibilità garantita. Una sede a Roma non prova copertura in tutta la città. I Municipi non accertati restano da verificare. Nessun operatore è presentato come partner COINSIEME.'));
  results.before(homeControls);
  const accessibility=window.SportelloAccessibilita.mount(root,catalog,render);
  function render(){
    const openGroups=new Set([...results.querySelectorAll('.sp-result-group[open]')].map(group=>group.dataset.group));
    searchLabel.hidden=homeKind.value==='fisioterapia';
    if(searchLabel.hidden)homeName.value='';
    const ids=selected();homeControls.hidden=!ids.includes('domicilio');
    if(window.SportelloSocialita)window.SportelloSocialita.render(ids);
    const resources=engine.chooseHomeResources(ids,catalog,{kind:homeKind.value,territory:homeTerritory.value,name:homeName.value}).filter(r=>(r.category!=='socialita'||!window.SportelloSocialita?.available)&&(r.category!=='mobilita'||!window.SportelloMobilita)&&(r.category!=='consegne'||!window.SportelloConsegne)).filter(r=>!catalog.sharedResources?.some(shared=>shared.id===r.id)||!ids.includes('mobilita')||ids.includes('digitale')||!window.SportelloMobilita||window.SportelloMobilita.matchesShared(r));
    if(window.SportelloMobilita)for(const item of window.SportelloMobilita.choose(ids))if(!resources.some(r=>r.id===item.id))resources.push(item);
    if(window.SportelloConsegne)resources.push(...window.SportelloConsegne.choose(ids));
    resources.splice(0,resources.length,...accessibility.select(resources,ids));
    results.replaceChildren();
    if(ids.includes('vicinato')){
      const family=make('section',null,'sp-family-path');
      family.append(make('h4','Bambini e famiglie'),make('p','Nidi comunali e privati della rete capitolina nei Municipi V, VI e VII: sedi, orari, requisiti e rette, con i dati da confermare in evidenza.'));
      const entry=make('a','Esplora i nidi e le informazioni per le famiglie');entry.href='#bambini-famiglie';family.append(entry);results.append(family);
    }
    root.querySelector('#servizi-empty').hidden=ids.length>0;
    root.querySelector('.sp-results-shortcut').hidden=!ids.length;
    const hasSocialRepertoire=ids.some(id=>['socialita','vicinato'].includes(id))&&window.SportelloSocialita?.available;
    root.querySelector('#servizi-vai-risultati').textContent=hasSocialRepertoire?'Vedi le opportunità': 'Vedi le opportunità ('+resources.length+')';
    root.querySelector('#servizi-riepilogo').textContent=ids.length?menu.filter(a=>ids.includes(a.id)).map(a=>a.title).join(' · '):'Nessun interesse selezionato';
    const verified=resources.filter(catalog.isVerifiedResource).length;
    const orientative=resources.length-verified;
    status.textContent=ids.length?ids.length+(ids.length===1?' interesse selezionato. ':' interessi selezionati. ')+resources.length+(resources.length===1?' scheda: ':' schede: ')+verified+(verified===1?' risorsa con presenza documentata; ':' risorse con presenza documentata; ')+orientative+(orientative===1?' informazione orientativa.':' informazioni orientative.'):'Scegli liberamente uno o più interessi. Non occorre raccontare la tua situazione.';
    if(hasSocialRepertoire)status.textContent='Consulta i percorsi delle categorie selezionate e il loro conteggio filtrato. Altre opportunità selezionate: '+resources.length+'.';
    if(ids.length&&!resources.length&&!hasSocialRepertoire)results.append(make('p','Nessuna risorsa documentata per questi filtri. La mancata inclusione non prova assenza del servizio: copertura o municipio possono richiedere conferma.'));
    const destinations=new Map(),healthTargets=new Map();
    if(ids.includes('salute'))results.append(make('p','Emergenze sanitarie: 112. Per cure non urgenti e orientamento sanitario: 116117. ReCUP serve a prenotare visite ed esami, non a gestire emergenze.','sp-health-notice'));
    const groups=engine.organizeServiceGroups(engine.groupServiceResources(resources,ids,catalog));
    // Le sezioni sono unità indivisibili. Udito è una voce autonoma.
    const title=g=>g.healthSection?.title||g.label;
    const hearingGroup={label:hearingTitle.textContent,resources:[]};
    if(ids.includes('salute'))groups.push(hearingGroup);
    groups.sort((a,b)=>az(title(a),title(b))||az(a.label,b.label));
    for(const group of groups){
      if(group===hearingGroup){results.append(hearing);continue;}
      let target=results;
      if(group.healthSection){
        const info=group.healthSection;
        if(!healthTargets.has(info.id)){
          const band=make('section',null,'sp-health-section'),heading=make('h3',info.title);heading.id='salute-bisogno-'+info.id;band.setAttribute('aria-labelledby',heading.id);band.append(heading);
          if(info.id==='domicilio'){
            const link=make('button','Vai a Fisioterapia e riabilitazione a domicilio','sp-health-related');link.type='button';
            link.addEventListener('click',()=>{choices.querySelector('input[value="domicilio"]').checked=true;render();const destination=results.querySelector('[data-group="domicilio:fisioterapia"]');if(destination){destination.open=true;destination.querySelector(':scope > summary').focus();destination.scrollIntoView({block:'start',behavior:'auto'});}});band.append(link);
          }
          healthTargets.set(info.id,band);results.append(band);
        }
        target=healthTargets.get(info.id);
      }
      if(group.collapsible){
        const nursingCount=group.resources.filter(r=>r.homeKind==='infermieristica').length;
        const nursingPrivate=group.resources.filter(r=>r.homeKind==='infermieristica'&&r.privatePaid).length;
        const caption=group.id==='domicilio:infermieristica'?nursingPrivate+' servizi privati · '+(nursingCount-nursingPrivate)+' percorsi ASL':window.SportelloFisioterapia?.groupCaption(group);
        const section=make('details',null,'sp-result-group'),summary=make('summary',group.label+(caption?' · '+caption:group.healthSection?'':' ('+group.resources.length+')'));
        section.dataset.group=group.id;
        section.open=openGroups.has(group.id)||Boolean(homeName.value.trim()&&group.id.startsWith('domicilio:'));
        const hint=make('span','Esplora questo ambito','sp-service-invite');summary.append(hint);
        const parent=target;section.append(summary);target=make('div',null,'sp-result-group-content');section.append(target);parent.append(section);
        if(group.id==='domicilio:badante'){const p=make('p'),a=make('a','Prima di scegliere: fiducia, costo complessivo, notti e assistenza condivisa');a.href='/articoli/badante-condominio-fiducia-costi-assistenza-condivisa/';p.append(a);target.append(p);}
        if(group.id==='domicilio:pubblico')target.append(make('p','PUA e uffici sociali orientano e valutano l’accesso: non sono prestazioni domiciliari. L’ADI è invece assistenza sanitaria, distinta dalla badante. Nessuna richiesta viene attivata qui.'));
        if(nursingCount){
          target.append(make('p','Servizi privati a preventivo e percorsi ASL su valutazione. Conferma zona, disponibilità e prestazioni direttamente con il servizio. Per emergenze: 112.'));
          const guidance=make('details');guidance.append(make('summary','Accesso, prestazioni e verifica dei professionisti'),make('p','Infermieri, non assistenti familiari né sportelli informativi. I servizi privati richiedono un preventivo; i percorsi ADI richiedono valutazione e piano della ASL. Le prestazioni sono dichiarate, non garantite: conferma quartiere, disponibilità e prescrizione quando necessaria. Alcuni riferimenti indicano Roma senza dettagliare Roma Est. Per emergenze chiama il 112.'),make('p','Gli enti ADI sono riscontrati nell’elenco ASL Roma 2 del 15 maggio 2025: il documento non prova contratto attuale, posti disponibili o copertura di tutto il quadrante est.'));
          const p=make('p'),a=make('a','Verifica l’iscrizione del singolo infermiere all’Albo FNOPI');a.href='https://www.fnopi.it/gli-ordini-provinciali/ricerca-albo/';a.rel='noopener noreferrer';p.append(a,document.createTextNode(' · L’Albo non è un erogatore domiciliare e non è incluso nel conteggio.'));guidance.append(p);target.append(guidance);
        }
        section.addEventListener('toggle',()=>{hint.textContent=section.open?'Chiudi questo ambito':'Esplora questo ambito';});
      }
      for(const resource of group.resources)destinations.set(resource.id,{target,group});
    }
    const inStudio=r=>r.studioOnly||r.homePending;
    const therapySection=r=>inStudio(r)?'Studi · Municipio '+r.seatMunicipio:'Anche a domicilio';
    function therapyOrder(a,b){
      const section=r=>inStudio(r)?['V','VI','VII'].indexOf(r.seatMunicipio)+1:0;
      if(!inStudio(a)&&!inStudio(b))return a.name.localeCompare(b.name,'it');
      return section(a)-section(b)||(a.surname||a.name.split(' ').at(-1)).localeCompare(b.surname||b.name.split(' ').at(-1),'it');
    }
    let previousTherapySection;
    for(const current of groups)for(const resource of ['domicilio:psicoterapia','domicilio:podologia'].includes(current.id)?current.resources.slice().sort(therapyOrder):window.SportelloOrdine.show(destinations.get(current.resources[0]?.id)?.target||results,current.resources)){
      const {target,group}=destinations.get(resource.id),presentation=engine.servicePresentation(resource,group,catalog);
      if(['domicilio:psicoterapia','domicilio:podologia'].includes(current.id)&&current.id+therapySection(resource)!==previousTherapySection){
        previousTherapySection=current.id+therapySection(resource);
        target.append(make('h4',therapySection(resource)));
      }
      const details=make(presentation.inline?'div':'details',null,'sp-service-result'+(presentation.inline?' sp-service-intro':''));
      details.setAttribute('data-resource-id',resource.id);
      details.id='risorsa-'+resource.id;
      if(window.SportelloCoabitazione&&resource.id==='info-abitare'){
        window.SportelloCoabitazione.decorate(resource,details);target.append(details);continue;
      }
      if(window.SportelloFisioterapia&&resource.id===window.SportelloFisioterapia.introId){
        window.SportelloFisioterapia.decorate(resource,details,catalog);target.append(details);continue;
      }
      if(presentation.inline){
        if(presentation.showHeading)details.append(make('h4',resource.name));
      }else{
        const summary=make('summary',resource.name);summary.append(make('span','Approfondisci','sp-service-invite'));details.append(summary);
        if(['psicoterapia','podologia'].includes(resource.homeKind))summary.append(make('span',resource.studioOnly?'In studio · '+resource.zone:resource.homePending?'Disponibilità a domicilio da confermare':'Anche a domicilio · zona da concordare','sp-service-badge'));
        if(resource.privatePaid)summary.append(make('span','Servizio professionale privato a pagamento','sp-service-badge'));
        if(resource.verificationScope==='psicologia-online'){
          details.classList.add('sp-psychology-'+resource.funding);
          summary.append(make('span',resource.funding==='public'?'Opportunità finanziata pubblicamente':'Servizio privato a pagamento','sp-psychology-kind'));
        }
        details.addEventListener('toggle',()=>{summary.querySelector('.sp-service-invite').textContent=details.open?'Chiudi i dettagli':'Approfondisci';});
      }
      const isVerified=catalog.isVerifiedResource(resource);
      const badge=resource.verificationScope==='psicologia-online'?'Servizio da remoto documentato · Condizioni e credenziali individuali da verificare':isVerified?(resource.verificationScope==='consegne'?'Consegna dichiarata · Copertura e disponibilità da verificare':resource.verificationScope==='mobilita'?'Trasporto documentato · Condizioni e disponibilità da confermare':resource.verificationScope==='operatore'?'Operatore censito · Servizi e copertura dichiarati, disponibilità non verificata':resource.verificationScope==='riferimento'?'Riferimento istituzionale · Accesso specifico da verificare':resource.verificationScope==='servizio'?'Servizio documentato · Disponibilità non verificata':'Sede documentata · Disponibilità delle prestazioni non verificata'):resource.status==='in_preparazione'?'Progetto in preparazione · Non è un servizio attivabile':'Informazione orientativa';
      details.append(make('p',badge,'sp-service-badge'),make('p',resource.description));
      if(isVerified){
      const dl=make('dl');
      const fields=[['Indirizzo documentato',resource.address],['Indirizzo da confermare',resource.addressNote],['Ente o operatore',resource.entity],['Tipologia',resource.providerType],['Territorio di riferimento',resource.zone],['Servizi citati nella fonte, non disponibilità in tempo reale',(resource.services||[]).join('; ')],['Destinatari',resource.recipients],['Requisiti documentati',resource.requirements],['Accesso',resource.access||'Consultare il sito ufficiale o contattare la struttura; nessuna richiesta viene inviata da questa pagina.'],['Orari documentati',resource.hours],['Costi',resource.costs||'Non verificati: la presenza della sede non attesta gratuità.']];
      if(resource.verificationScope==='mobilita')fields.splice(5,0,['Tipo di mezzo',resource.vehicle],['Accessibilità del trasporto',resource.accessibility],['Accompagnamento personale distinto dal mezzo',resource.personalAssistance]);
      if(resource.verificationScope==='consegne')fields.splice(5,0,['Canali documentati',resource.orderingChannels]);
      if(resource.homeKind&&resource.verificationScope!=='psicologia-online')fields.splice(2,0,['Municipio della sede',resource.seatMunicipio||'Non accertato in questa ricognizione'],['Territorio dichiarato dall’operatore',resource.declaredCoverage],['Municipi con iscrizione RUC documentata',resource.publicMunicipi&&resource.verificationScope==='operatore'?(resource.publicMunicipi.length?resource.publicMunicipi.join(', ')+' · iscrizione, non contratto attivo o disponibilità garantiti':'Non documentati in questa ricognizione'):null],['Stato della verifica territoriale',resource.coverageStatus]);
      for(const [label,value] of fields){if(value){
        if(resource.homeKind==='infermieristica'&&label==='Servizi citati nella fonte, non disponibilità in tempo reale'){
          const dd=make('dd'),list=make('ul');for(const service of resource.services)list.append(make('li',service));dd.append(list);dl.append(make('dt','Prestazioni dichiarate dall’operatore · da concordare'),dd);
        }else dl.append(make('dt',label),make('dd',value));
      }}details.append(dl);
      details.append(make('p',resource.availability));
      for(const note of resource.notes||[])details.append(make('p',note,'sp-service-caution'));
      for(const phone of resource.phones||[]){const p=make('p'),a=make('a',phone.label+': '+phone.number);a.href='tel:'+phone.number;p.append(a);details.append(p);}
      for(const email of resource.emails||[]){const p=make('p'),a=make('a',email.label+': '+email.address);a.href='mailto:'+email.address;p.append(a);details.append(p);}
      for(const source of resource.sources||[]){const p=make('p'),a=make('a',source.label);a.href=source.url;a.rel='noopener noreferrer';p.append(a,make('span',' · Consultata il '+source.checkedAt));details.append(p);}
      }else if(resource.access){details.append(make('p',resource.access));}
      for(const link of resource.links){const a=make('a',link.label);a.href=link.url;details.append(a);}
      if(['info-vicinato','info-domicilio'].includes(resource.id)){
        const p=make('p'),a=make('a','Badante: fiducia, costi complessivi e assistenza condivisa · Guida COINSIEME');
        a.href='/articoli/badante-condominio-fiducia-costi-assistenza-condivisa/';p.append(a);details.append(p);
      }
      if(window.SportelloMedici)window.SportelloMedici.decorate(resource,details,catalog);
      if(window.SportelloContinuita)window.SportelloContinuita.decorate(resource,details,catalog);
      if(window.SportelloTelevisite)window.SportelloTelevisite.decorate(resource,details,catalog);
      if(window.SportelloPsicologia)window.SportelloPsicologia.decorate(resource,details);
      if(window.SportelloDiagnostica)window.SportelloDiagnostica.decorate(resource,details);
      if(window.SportelloFarmacie)window.SportelloFarmacie.decorate(resource,details,catalog,resources);
      if(window.SportelloResidenziali)window.SportelloResidenziali.decorate(resource,details);
      target.append(details);
    }
    // Ordina soltanto i tipi di servizio. Conserva la prima opzione e la scelta.
    for(const id of ['domicilio-tipo','mobilita-tipo','consegne-tipo','consegne-canale','farmacie-mode','diagnostica-tipo','residenziali-tipo','residenziali-accesso','coabitazione-tipo','medici-type','continuita-profile']){
      const select=root.querySelector('#'+id);
      if(!select||select.dataset.az)continue;
      const value=select.value;
      select.append(...Array.from(select.options).slice(1).sort((a,b)=>az(a.text,b.text)));
      select.value=value;select.dataset.az='1';
    }
    const physioCaption=window.SportelloFisioterapia?.selectionCaption(resources);
    if(physioCaption){status.textContent=physioCaption;root.querySelector('#servizi-vai-risultati').textContent='Vedi i percorsi di fisioterapia';}
    const coabCaption=window.SportelloCoabitazione?.selectionCaption(resources);
    if(coabCaption){status.textContent=coabCaption;root.querySelector('#servizi-vai-risultati').textContent='Vedi la coabitazione solidale';}
    root.querySelector('#servizi-azzera').disabled=!ids.length;
  }
  choices.addEventListener('change',render);
  function reach(target){target.focus({preventScroll:true});target.scrollIntoView({block:'start',behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});}
  root.querySelector('#servizi-vai-risultati').addEventListener('click',event=>{event.preventDefault();reach(root.querySelector('#servizi-risultati-titolo'));});
  root.querySelector('.sp-edit-choices').addEventListener('click',event=>{event.preventDefault();reach(choices.querySelector('input'));});
  root.querySelector('#servizi-azzera').addEventListener('click',()=>{clear();choices.querySelector('input').focus();});
  function clear(){choices.querySelectorAll('input').forEach(i=>{i.checked=false;});homeKind.value='tutti';homeTerritory.value='tutti';homeName.value='';render();}
  window.addEventListener('pagehide',clear);
  window.addEventListener('pageshow',event=>{if(event.persisted)clear();});
  const hearing=make('details',null,'sp-service-result');
  const hearingTitle=make('summary','Udito e sordità');
  hearing.id='udito';
  hearing.append(hearingTitle);
  const sources=[
    "https://www.aslroma2.it/index.php/servizi-8d/uoc-assistenza-protesica-e-riabilitativa",
    "https://www.segnidiintegrazione.it/CGS/",
    "https://www.udisky.it/chi-siamo/",
    "https://www.amplifon.com/it/cerca-centro-amplifon/apparecchi-acustici-roma/amplifon-via-di-tor-sapienza-s570",
    "https://www.prontoudito.it/contatti/",
    "https://www.amplifon.com/it/cerca-centro-amplifon/apparecchi-acustici-roma/amplifon-viale-paolo-ferdinando-quaglia-s651",
    "https://www.audika.it/apparecchi-acustici-centri/lazio/roma-tuscolana",
    "https://www.amplifon.com/it/cerca-centro-amplifon/apparecchi-acustici-roma/amplifon-via-tuscolana-s177",
    "https://www.grandvision.it/ottici/roma/ottica-grandvision-by-optissimo-romaest-roma",
    "https://www.grandvision.it/ottici/roma/ottica-grandvision-by-optissimo-via-tuscolana-roma",
    "https://media.nuanceaudio.com/static-website/2026/doc/IFU_Glasses_IT_REV_2.pdf"
];
  const d5=window.SportelloTerritorio?.find(r=>r.id==='territorio-protesica-d5');
  const offices=[
    ...(d5?[['d5','V','Casilina','ASL Roma 2 · Distretto 5',d5.address,d5.phones[0].number,0,d5.emails[0].address]]:[]),
    ['d6','VI','Tor Bella Monaca','ASL Roma 2 · Distretto 6','Via Duilio Cambellotti 11','0641436269',0,'assistenzaprotesicad6@aslroma2.it'],
    ['d7','VII','Cinecittà Est','ASL Roma 2 · Distretto 7','Viale Bruno Rizzieri 226','0641434057',0,'assistenzaprotesicad7@aslroma2.it'],
    ['quaglia','VI','Tor Bella Monaca','Amplifon','Viale Paolo Ferdinando Quaglia 30','800046385',5],
    ['tor-sapienza','V','Tor Sapienza','Amplifon','Via di Tor Sapienza 72/72A','800046385',3],
    ['tuscolana','VII','Tuscolana · Giulio Agricola','Amplifon','Via Tuscolana 1140','800046385',7],
    ['audika','VII','Appio Claudio · Don Bosco','Audika','Via Tuscolana 951–953','800240911',6,'info@audika.it'],
    ['torrenova','VI','Torrenova · Tor Vergata','Pronto Udito','Via del Torraccio di Torrenova 43','0620430077',4,'torvergata@prontoudito.it'],
    ['centocelle','V','Centocelle','Udisky','Via Filippo Smaldone 24','0623484670',2,'udisky1@gmail.com'],
    ['romaest','VI','Lunghezza','GrandVision Romaest','Via Collatina km 12,800','0622510913',8],
    ['agricola','VII','Tuscolana · Giulio Agricola','GrandVision Tuscolana','Via Tuscolana 1148–1150','0686764028',9]
  ];
  const pathsAudio={lis:'Comunicare in LIS o per iscritto',apparecchi:'Visita, apparecchi acustici e pratica ASL',nuance:'Dove provare gli occhiali Nuance Audio'};
  function audioLink(label,url){
    const a=make('a',label);a.href=url;return a;
  }
  const panel=make('div');
  for(const [key,title] of Object.entries(pathsAudio).sort((a,b)=>az(a[1],b[1]))){
    const p=make('p');p.append(audioLink(title,'#udito/'+key));hearing.append(p);
  }
  hearing.append(panel);
  function openAudio(){
    const [,key,slug]=location.hash.split('/');
    if(location.hash.split('/')[0]!=='#udito'||(key&&!Object.hasOwn(pathsAudio,key)))return;
    const box=choices.querySelector('#servizio-salute');
    if(!box.checked)box.click();
    hearing.open=true;panel.replaceChildren();
    if(!key){reach(hearingTitle);return;}
    const heading=make('h3',pathsAudio[key]);heading.tabIndex=-1;
    panel.append(heading,make('small','Fonti consultate il 15 dicembre 2026'));
    if(key==='lis'){
      panel.append(make('h4','CGS · Servizio gratuito di Roma Capitale'),
        make('p','Per le persone sorde residenti a Roma. Per comunicare per iscritto scegli «Avvia una Chat con il CGS». Per la videointerpretazione in lingua dei segni italiana scegli «Prenota il Servizio». Controlla orari e limiti settimanali sul sito.'),
        audioLink('Apri il CGS e scegli chat o prenotazione',sources[1]));
      reach(heading);return;
    }
    const demo=key==='nuance';
    if(demo)panel.append(make('p','Gli occhiali sono destinati agli adulti dai 18 anni con perdita uditiva percepita da lieve a moderata. Non sono indicati per tutte le forme di sordità. Le sedi dichiarano la demo. Prima di partire chiedi conferma della prova, prezzo e condizioni. Il rimborso non è garantito.'),audioLink('Manuale italiano del fabbricante (PDF)',sources[10]));
    else panel.append(make('p','Per una visita o un esame clinico chiedi al medico quale prescrizione serve. Prima di acquistare un apparecchio scrivi al tuo distretto per verificare requisiti, documenti e autorizzazione. Non allegare referti al primo contatto. La sede più vicina non determina il diritto alla fornitura.'));
    const filters=make('fieldset',null,'sp-home-filters'),mun=make('select'),q=make('input'),count=make('p'),list=make('div');
    q.type='search';count.setAttribute('role','status');
    for(const value of ['','V','VI','VII'])mun.add(new Option(value||'Tutti',value));
    filters.append(make('legend','Cerca una sede'));
    for(const [label,input] of [['Municipio',mun],['Zona, via o nome',q]]){
      const l=make('label',label);l.append(input);filters.append(l);
    }
    panel.append(filters,count,list);
    function draw(){
      list.replaceChildren();let section='',n=0;
      for(const [id,m,zone,name,address,tel,i,email] of [...offices].sort((a,b)=>Number(!!a[6])-Number(!!b[6])||a[3].localeCompare(b[3],'it')||a[2].localeCompare(b[2],'it'))){
        if((i>=8)!==demo||(mun.value&&mun.value!==m)||![zone,name,address].join(' ').toLowerCase().includes(q.value.trim().toLowerCase()))continue;
        const group=demo?'Servizi privati · prove in negozio':i?'Servizi privati · centri acustici':'Assistenza protesica pubblica · Municipio '+m;
        if(section!==group){
          section=group;list.append(make('h4',group));
          if(i&&!demo)list.append(make('p','Un controllo commerciale non sostituisce una visita o un esame clinico. Chiedi disponibilità, costo totale e assistenza inclusa. Elenco senza preferenze commerciali.'));
        }
        const card=make('article',null,'sp-service-result');
        card.dataset.udito=id;card.tabIndex=-1;n++;
        card.append(make('strong',name+' · '+m+' · '+zone),make('p',address),audioLink((tel.startsWith('800')?'Numero verde centrale ':'Chiama ')+tel,'tel:'+(tel.startsWith('800')?'':'+39')+tel));
        if(email){const p=make('p');p.append(audioLink('Scrivi a '+name,'mailto:'+email));card.append(p);}
        if(i===2)card.append(audioLink('WhatsApp Udisky','https://wa.me/393347474167'));
        const p=make('p');p.append(audioLink(i===0?'Verifica la procedura ASL':name==='Amplifon'?'Scheda e prenotazione online':'Consulta la scheda del gestore',sources[i]));
        card.append(p,audioLink('Link diretto · '+zone,'#udito/'+key+'/'+id));list.append(card);
      }
      count.textContent=n?'Sedi trovate · '+n:'Nessuna sede documentata con questi filtri. Prova con tutti i Municipi o cancella la ricerca.';
    }
    mun.addEventListener('change',draw);q.addEventListener('input',draw);draw();
    reach([...list.children].find(el=>slug&&el.dataset.udito===slug)||heading);
  }
  hearing.addEventListener('click',event=>{
    if(event.target.closest('a')?.getAttribute('href')===location.hash)openAudio();
  });
  window.addEventListener('hashchange',openAudio);
  root.querySelector('#servizi-controls').hidden=false;render();
  openAudio();
  if(location.hash==='#esplora-servizi')root.querySelector('h2').focus();
})();

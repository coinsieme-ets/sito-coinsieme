/* Catalogo editoriale orientativo: nessuna disponibilita territoriale attestata. */
(function(root){
  const areas=[
    {id:'abitare',title:'Abitare insieme',text:'Cohousing e soluzioni abitative condivise.',icon:'house',description:'Abitare collaborativo e cohousing possono unire spazi privati e luoghi condivisi. Sono modelli da conoscere, non offerte abitative disponibili in questa prova.',recipients:'Persone interessate a condividere spazi e alcune attivita della vita quotidiana.',access:'Informarsi sul progetto, sui criteri di ingresso, sugli accordi e sulla gestione degli spazi.',link:'/articoli.html'},
    {id:'vicinato',title:'Famiglia e quartieri',text:'Bambini e famiglie, nidi, reti solidali e aiuti di prossimità.',icon:'people',description:'Bambini e famiglie: consulta il percorso sui nidi comunali e della rete capitolina nei Municipi V, VI e VII. Restano disponibili le reti di vicinato, il volontariato e gli aiuti condivisi. La cosiddetta badante di condominio richiede ruoli, responsabilità e accordi chiari.',recipients:'Bambini, famiglie, abitanti e gruppi condominiali interessati ai servizi e alla collaborazione.',access:'Per i nidi verificare bando, requisiti, rette e posti con il Municipio. Per le reti solidali verificare chi coordina, limiti degli aiuti, responsabilità e continuità.',link:'/persone-famiglie.html'},
    {id:'domicilio',title:'Assistenza a domicilio',text:'Assistenti familiari e sostegno quotidiano.',icon:'heart',description:'Aiuto domestico e assistenza personale vanno concordati con la persona e distinti dalle prestazioni sanitarie. Questa pagina non presenta assistenti o imprese selezionati.',recipients:'Persone e famiglie che desiderano approfondire un sostegno a casa.',access:'Chiarire mansioni, requisiti, rapporto contrattuale, orari e gestione delle sostituzioni.',link:'/persone-famiglie.html'},
    {id:'socialita',title:'Socialità e partecipazione',text:'Incontri, cultura, sport e opportunità di relazione',icon:'chat',description:'Centri di incontro, associazioni e attivita culturali possono offrire occasioni per partecipare alla vita del territorio. Le opportunita locali devono ancora essere censite.',recipients:'Chi desidera incontrare persone o partecipare ad attivita condivise.',access:'Controllare accessibilita, calendario, iscrizione ed eventuale accompagnamento.',link:'/articoli.html'},
    {id:'consegne',title:'Consegne a domicilio',text:'Spesa, pasti e beni di uso quotidiano.',icon:'bag',description:'Le consegne possono riguardare alimenti, pasti e altri beni quotidiani. Per i farmaci occorre rivolgersi a canali autorizzati e rispettare prescrizioni e regole applicabili.',recipients:'Chi vuole conoscere modalita alternative per ricevere beni a casa.',access:'Verificare copertura, ordine minimo, costi, pagamenti e gestione delle consegne; per i farmaci confrontarsi con la farmacia.',link:'/persone-famiglie.html'},
    {id:'digitale',title:'Accessibilità e barriere',text:'Superare gli ostacoli negli spazi, nei servizi, nella comunicazione e nelle tecnologie.',icon:'phone',description:'L’accessibilità non riguarda soltanto l’eliminazione dei gradini. Significa poter entrare in un luogo, muoversi, orientarsi, comprendere le informazioni e utilizzare i servizi, anche digitali, con la maggiore autonomia possibile. Qui raccogliamo organizzazioni, servizi e strumenti che possono contribuire a rimuovere queste barriere.',recipients:'Persone, famiglie, imprese ed enti che cercano orientamento sull’accessibilità e sull’uso degli strumenti digitali.',access:'Scegli un ambito e verifica nella singola scheda destinatari, attività documentate e modalità di accesso. Non condividere password o codici di accesso.',link:'/casa-che-si-prende-cura/'},
    {id:'mobilita',title:'Accompagnamento e mobilità',text:'Spostamenti per visite, commissioni e relazioni.',icon:'route',description:'Accompagnamento personale e trasporto sono attivita diverse. Accessibilita, assistenza necessaria e condizioni devono essere verificate per ciascun servizio.',recipients:'Chi desidera informarsi sulle possibilita di muoversi nel territorio.',access:'Chiarire percorso, accessibilita del mezzo, presenza di accompagnatori, prenotazione e condizioni.',link:'/persone-famiglie.html'},
    {id:'diritti',title:'Servizi pubblici e diritti',text:'Servizi sociali, PUA e orientamento amministrativo.',icon:'building',description:'Servizi sociali municipali e Punto Unico di Accesso possono essere riferimenti istituzionali da approfondire. Questa prova non verifica sedi, requisiti o tempi di accesso nel Municipio Roma V.',recipients:'Chi cerca informazioni su sostegni, agevolazioni e percorsi pubblici.',access:'Consultare le fonti ufficiali aggiornate del Municipio e della ASL competente prima di presentare una richiesta.',link:'/contatti.html'}
  ];
  areas.push({id:'salute',title:'Salute e servizi sanitari di prossimità',text:'Medici, Case della Comunità, ambulatori, ospedali, assistenza domiciliare e prevenzione',icon:'health'});
  const subcategories=[
    {id:'diagnostica-domicilio',category:'salute',name:'Analisi, radiografie ed esami diagnostici a domicilio',description:'Prestazioni private a pagamento: esami domiciliari dichiarati, recapiti e condizioni da confermare direttamente con l’operatore.'},
    {id:'residenziali',category:'salute',name:'Strutture residenziali per anziani e persone con disabilità',description:'RSA, case di riposo e residenze socioassistenziali: percorsi di accesso e sedi documentate, senza disponibilità di posti accertate.'},
    {id:'medici-pediatri',category:'salute',name:'Medici di famiglia e pediatri',description:'Orientamento regionale e sportelli ASL per la scelta e revoca. Nessun elenco nominativo o posto disponibile verificato nelle fonti pubbliche consultate.'},
    {id:'visite-private-televisite',category:'salute',name:'Visite specialistiche e televisite, anche da casa',description:'Orientamento alle piattaforme di prenotazione privata: prezzi, collegamento in video e limiti da verificare con lo specialista. Non è un servizio di urgenza.'},
    {id:'case-ambulatori',category:'salute',name:'Case della Comunità e poliambulatori',description:'Informazioni da raccogliere sulle strutture di prossimità e sui relativi servizi. Questa scheda non attesta sedi aperte o prestazioni disponibili.'},
    {id:'ospedali',category:'salute',name:'Ospedali e presidi sanitari',description:'Un riferimento per il futuro elenco dei presidi del territorio. Nessuna struttura, disponibilità o modalità di prenotazione è verificata in questa anteprima.'},
    {id:'domiciliare-sanitaria',category:'salute',name:'Assistenza domiciliare sanitaria e infermieristica',description:'Percorsi pubblici ADI e servizi infermieristici privati sono distinti. Le schede riportano copertura dichiarata, recapiti e limiti della verifica: non disponibilità in tempo reale.'},
    {id:'continuita-assistenziale',category:'salute',name:'Continuità assistenziale',description:'116117 per cure non urgenti e accesso telefonico alla guardia medica; AmbuFest per cure primarie ad accesso diretto. Per emergenze sanitarie chiama il 112.'},
    {id:'farmacie',category:'salute',name:'Farmacie e servizi territoriali',description:'Farmacie notturne e H24, aperture domenicali e festive, consegne e spedizioni documentate. I turni giornalieri vanno consultati sul sito dell’Ordine.'},
    {id:'prevenzione',category:'salute',name:'Consultori, screening e prevenzione',description:'Informazioni orientative sui percorsi di consultorio, screening e prevenzione. Destinatari, sedi e modalità di accesso richiedono verifica prima della pubblicazione di schede territoriali.'}
  ];
  const resources=areas.filter(area=>area.id!=='salute').map(area=>({id:'info-'+area.id,category:area.id,name:area.title,description:area.description,recipients:area.recipients,access:area.access,zone:null,entity:null,providerType:null,requirements:null,contacts:null,costs:null,status:'informazione_orientativa',source:null,verifiedAt:null,links:[{url:area.link,label:area.id==='digitale'?'Esplora le tecnologie nella Casa':area.id==='diritti'?'Contatti della Fondazione (non uno sportello pubblico)':'Approfondisci sul sito COINSIEME'}]}));
  const psychology=typeof module==='object'&&module.exports?require('./psicologia.js'):root.SportelloPsicologia;
  const digitalSource='https://www.comune.roma.it/web/it/notizia/facilitazione-digitale-municipi-calendario-2026.page';
  resources.push({id:'coinsieme-barriere-digitali',category:'digitale',name:'COINSIEME — Superamento delle barriere digitali',entity:'Fondazione COINSIEME ETS',providerType:'Fondazione ETS',zone:'Modalità da concordare con la Fondazione',status:'presenza_documentata',source:'https://servizi.coinsieme.it/',verifiedAt:'2026-11-11',description:'Affiancamento nell’uso di smartphone, email, PEC e servizi online come SPID, CIE e fascicolo sanitario elettronico, secondo le attività presentate dalla Fondazione.',access:'Contatta la segreteria per conoscere modalità e disponibilità. Non sono confermati in questa scheda orari, tariffe o un servizio a domicilio.',costs:'Da verificare direttamente con la Fondazione.',links:[{url:'https://servizi.coinsieme.it/',label:'Il servizio digitale COINSIEME'},{url:'/contatti.html',label:'Contatta la Fondazione'},{url:'/assistenza-digitale.html#coinsieme',label:'Aiuto digitale e risorse del territorio'}]});
  for(const place of [{municipio:'IV',address:'Via Rivisondoli 2',days:'Lunedì e mercoledì'},{municipio:'V',address:'Via Torre Annunziata 1',days:'Lunedì e mercoledì'},{municipio:'VI',address:'Viale Duilio Cambellotti 11',days:'Martedì e giovedì'}])resources.push({id:'facilitazione-roma-'+place.municipio.toLowerCase(),category:'digitale',name:'Facilitazione digitale — Municipio '+place.municipio,entity:'Roma Capitale; Fondazione Mondo Digitale attraverso Zètema',providerType:'Servizio pubblico',zone:'Municipio Roma '+place.municipio,municipio:place.municipio,address:place.address+', Roma',status:'presenza_documentata',verificationScope:'calendario pubblico 2026',source:digitalSource,verifiedAt:'2026-11-11',description:'Aiuto gratuito per utilizzare i servizi online della Pubblica Amministrazione e acquisire autonomia digitale.',hours:place.days+', 8:30–13:00, secondo il calendario 2026 di Roma Capitale.',access:'Prima di recarti alla sede controlla eventuali variazioni e modalità di accesso nella fonte ufficiale. Nessuna disponibilità in tempo reale verificata.',costs:'Gratuito secondo Roma Capitale.',notes:['Servizio esterno a COINSIEME.','Accessibilità fisica e assistenza a domicilio non documentate nelle fonti consultate.'],links:[{url:digitalSource,label:'Roma Capitale: sedi, orari e aggiornamenti'},{url:'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(place.address+', Roma'),label:'Mappa della sede'}]});
  resources.find(r=>r.id==='info-digitale').links.push({url:'/assistenza-digitale.html',label:'Aiuto digitale COINSIEME e sportelli a Roma Est'});
  resources.push(...psychology.resources);
  const physiotherapy=typeof module==='object'&&module.exports?require('./fisioterapia-data.js'):root.SportelloFisioterapiaData;
  resources.push(physiotherapy.intro);
  for(const subcategory of subcategories)resources.push({id:'info-salute-'+subcategory.id,category:'salute',subcategory:subcategory.id,name:subcategory.name,description:subcategory.description,recipients:null,access:null,zone:null,entity:null,providerType:null,requirements:null,contacts:null,costs:null,status:'informazione_orientativa',source:null,verifiedAt:null,links:[]});
  function isVerifiedResource(resource){
    return ['attivo_verificato','presenza_documentata'].includes(resource.status)&&Boolean(resource.entity&&resource.zone&&resource.source&&/^https:\/\//.test(resource.source)&&/^\d{4}-\d{2}-\d{2}$/.test(resource.verifiedAt||'')&&Number.isFinite(Date.parse(resource.verifiedAt)));
  }
  const territorial=typeof module==='object'&&module.exports?require('./territorio.js'):root.SportelloTerritorio;
  resources.push(...territorial);
  resources.push({id:'recup-lazio',category:'salute',subcategory:'prenotazioni',kind:'territoriale',name:'ReCUP Lazio — Prenotare visite ed esami',entity:'Regione Lazio',providerType:'Pubblico',zone:'Roma e Lazio',status:'presenza_documentata',verificationScope:'servizio',source:'https://www.regione.lazio.it/cittadini/salute/recup',verifiedAt:'2026-11-07',description:'Chiama il CUP regionale per prenotare visite ed esami diagnostici e specialistici presso le strutture del servizio sanitario di Roma e del Lazio. Il servizio consente anche di modificare o annullare appuntamenti.',requirements:'Per prenotare al telefono occorrono richiesta medica e codice fiscale.',access:'Contatta direttamente ReCUP al numero 06 9939. COINSIEME non gestisce prenotazioni e non raccoglie dati sanitari.',hours:'Lunedì–venerdì 7:30–19:30; sabato 7:30–13:00.',costs:'Non viene indicata gratuità della chiamata. Eventuale ticket o esenzione della prestazione da verificare con il servizio sanitario.',availability:'Non sono garantiti posti o tempi di attesa per una specifica prestazione.',notes:['ReCUP è il CUP regionale: è distinto da CupMedico, piattaforma utilizzata soltanto dagli studi medici aderenti.','Non è un servizio di emergenza sanitaria: per le emergenze chiama il 112.'],phones:[{number:'069939',label:'Chiama ReCUP Lazio · 06 9939'}],emails:[],links:[],keywords:['CUP','ReCUP','prenotazioni','visite','esami','069939','06 9939'],sources:[{url:'https://www.regione.lazio.it/cittadini/salute/recup',label:'Regione Lazio · ReCUP (pagina aggiornata il 12 agosto 2021)',checkedAt:'2026-11-07'},{url:'https://salutelazio.it/it/salute-lazio-comunica/cambia-la-validita-delle-prescrizioni-per-visite-ed-esami',label:'Salute Lazio · Conferma di numero e orari (17 luglio 2026)',checkedAt:'2026-11-07'}]});
  const resultGroups=[
    {id:'salute:prenotazioni',category:'salute',label:'Prenotare visite ed esami'},
    {id:'salute:sostegno-psicologico-online',category:'salute',label:'Sostegno psicologico online'},
    {id:'domicilio:sostegno-psicologico-online',category:'domicilio',label:'Sostegno psicologico online'},
    ...subcategories.map(s=>({id:s.category+':'+s.id,category:s.category,label:s.name})),
    {id:'salute:protesica',category:'salute',label:'Ausili e assistenza protesica'},
    {id:'diritti:anagrafe-documenti',category:'diritti',label:'Anagrafe e documenti'},
    {id:'diritti:urp',category:'diritti',label:'URP e informazioni municipali'},
    {id:'diritti:servizi-sociali',category:'diritti',label:'Servizi sociali'},
    {id:'diritti:sostegni-diritti',category:'diritti',label:'Sostegni e diritti'},
    {id:'diritti:generale',category:'diritti',label:'Orientamento generale sui diritti'}
  ];
  const homeOperators=typeof module==='object'&&module.exports?require('./operatori-domicilio.js'):root.SportelloOperatoriDomicilio;
  resultGroups.push({id:'domicilio:podologia',category:'domicilio',label:'Podologi a domicilio e in studio'});
  const podiatry=[
    ['torrespaccata','Centro Medico Torrespaccata','Centro','VI','Torre Spaccata','Via Augusto Lupi 32–34','3518054271','https://www.centromedicotorrespaccata.com/services/podologo-roma-casilino/','Il centro indica il trattamento podologico anche a domicilio.'],
    ['finocchio','Cura del Piede 2','Cura','VI','Finocchio','Via Casilina 2191/B','0689111599','https://www.curadelpiede2.it/','Visite in studio e a domicilio principalmente nel Municipio VI. Per i Municipi V e VII chiedi allo studio se raggiunge il tuo indirizzo. Conferma diretta dello studio del 28 dicembre 2026.'],
    ['fallo','Emanuele Fallo','Fallo','V','Centocelle','Via Tor de’ Schiavi 218/A','0664771459','https://podologodiroma.it/contatti','Prestazioni a domicilio per persone allettate o fisicamente impossibilitate a raggiungere lo studio.'],
    ['tuscolana','Podologia Tuscolana','Podologia','VII','Tuscolano','Via Tuscolana 695','0676964113','https://www.podologiatuscolana.it/podologo-a-domicilio-roma','Visita podologica a domicilio su appuntamento.'],
    ['palocci','Alberto Palocci','Palocci','V','Pigneto','Via Prenestina 94, ingresso da via Bartolomeo d’Alviano 2','06290502','https://www.romaquovadis.com/Dott._Alberto_Palocci/'],
    ['arcidiacono','Centro Medico Arcidiacono','Centro','VI','Borghesiana','Via di Prataporci 52','062070889','https://arcidiacono.care/visite-specialistiche/podologia/'],
    ['di-vasta','Nicola Di Vasta','Di Vasta','VII','San Giovanni','Via Taranto 132 B/C','0670307249','https://www.podologoroma.com/contatti/']
  ].map(([key,name,surname,seatMunicipio,zone,address,phone,source,home])=>({
    id:'podologia-'+key,name,surname,entity:name,seatMunicipio,zone,address:address+', Roma',coverageMunicipi:[],
    homePending:!home,studioOnly:!home,category:'domicilio',subcategory:'podologia',homeKind:'podologia',
    kind:'territoriale',providerType:'Servizio privato',status:'presenza_documentata',source,verifiedAt:'2026-12-24',
    sources:[{url:source,label:key==='palocci'?'Scheda Roma Quo Vadis':'Sito dello studio',checkedAt:'2026-12-24'}],
    keywords:['podologo','podologa','podologia','piede',zone,address,phone,home||''],links:[],phones:[{number:phone,label:'Studio'}],
    description:home||'Podologia in studio. Prestazioni a domicilio da confermare.',
    services:home?['Podologia in studio e a domicilio']:['Podologia in studio'],
    access:home?'Telefonare per verificare se il proprio indirizzo è coperto, quali prestazioni sono disponibili e il costo con trasferta. Il Municipio indica la sede dello studio.':'Telefonare per confermare sede, accessibilità, prestazioni e costi.',
    availability:'Da concordare con lo studio.'
  }));
  {
    const studio=podiatry.find(x=>x.id==='podologia-finocchio');
    const prestazioni=['Visita podologica','Ipercheratosi','Onicopatie','Ricostruzione e rieducazione ungueale (ortonixia)','Onicocriptosi','Onicomicosi','Gestione e prevenzione del piede diabetico','Verruche plantari','Ortoplastia siliconica su misura','Assistenza domiciliare','Esame baropodometrico'];
    studio.phones.push({number:'3930727024',label:'Cellulare dello studio'});
    studio.keywords.push('3930727024',...prestazioni);
    studio.coverageMunicipi=['VI'];
    studio.verifiedAt='2026-12-28';
    studio.access='Prenota per telefono indicando che chiedi una visita a domicilio e comunicando l’indirizzo. Il costo è maggiore rispetto alla visita in studio. Chiedi l’importo e quali prestazioni sono disponibili a casa.';
    studio.availability='Lo studio dichiara di trovarsi al piano terra, senza barriere architettoniche, con un ampio parcheggio e due posti auto riservati davanti all’ingresso. COINSIEME non ha effettuato una verifica sul posto.';
    studio.services=prestazioni;
    studio.costs='Visita domiciliare con maggiorazione rispetto allo studio. Importo da chiedere al momento della prenotazione.';
  }
  // La sede di ricevimento non prova la copertura domiciliare.
  for(const [key,name,zone,address,seatMunicipio,coverageMunicipi,phone,source,channel,description,extra] of [
    ['zappala','Gloria Zappalà','Casilina e Appio Latino','Via Casilina 1011 (Sanimed) e via Alfredo Baccarini 54, Roma',null,[],'0694358250','https://www.zappalapodologia.com/','Sanimed · centralino','Per chi non può raggiungere lo studio, la podologa indica la possibilità di richiedere telefonicamente una visita a casa. Chiedere al centro come contattarla.','https://www.sanimedroma.it/area-medica/podologia/'],
    ['prosperini','Marco Prosperini','Statuario','Via Polia 47, Roma','VII',[],null,'https://www.doctolib.it/podologo/roma/marco-prosperini','Doctolib','Il profilo indica visite domiciliari su prenotazione. Il costo può variare in base al tragitto.'],
    ['codispoti','Rebecca Codispoti','Roma',null,null,[],'3203942609','https://www.doctolib.it/podologo/roma/rebecca-codispoti','Visite domiciliari','Visite podologiche a domicilio a Roma, da confermare dopo la richiesta. Verificare che sia raggiunto il proprio quartiere.'],
    ['leoni','Edoardo Leoni','Tutta Roma',null,null,['IV','V','VI','VII'],null,'https://www.medelit.com/it/chi-siamo/professionisti/leoni/','Medelit','Il profilo indica visite e trattamenti podologici a domicilio in tutta Roma. Controllare la disponibilità per indirizzo su Medelit.'],
    ['colombo','Vincenzo Colombo','Roma',null,null,[],null,'https://www.medelit.com/it/chi-siamo/professionisti/colombo-podologo-roma/','Medelit','Il profilo indica assistenza podologica domiciliare a Roma. Controllare su Medelit se il proprio indirizzo è servito.'],
    ['papi','Giulia Papi','Roma · viale Palmiro Togliatti','Viale Palmiro Togliatti 1575, Roma',null,[],null,'https://www.doctolib.it/podologo/roma/giulia-papi-roma','Doctolib','Il profilo dello studio Siravo indica visite a domicilio. I quartieri raggiunti sono da confermare.'],
    ['appia','PrivatAssistenza Appia Tuscolana','Prenestino e Centocelle (Municipio V) · Appio Tuscolano (Municipio VII)','Sede amministrativa, non ambulatorio · Via Assisi 97, 00181 Roma','VII',['V','VII'],'0676967914','https://www.privatassistenza.it/roma/centro-roma-tuscolano/podologo-a-domicilio/','Centro Appia Tuscolana','Podologia esclusivamente a domicilio a Prenestino, Centocelle e Appio Tuscolano. Trattamenti delle unghie, delle lesioni del piede e trattamenti ortesici.'],
    ['cinecitta','PrivatAssistenza Cinecittà','Cinecittà, Don Bosco, Giardinetti e Morena','Viale Spartaco 87, Roma','VII',['VI','VII'],'0689938137','https://www.privatassistenza.it/roma/centro-roma-cinecitta/podologo-a-domicilio/','Centro Cinecittà','Il centro organizza servizi di podologia a domicilio nelle zone indicate. Chiedere il nominativo del podologo.','https://www.privatassistenza.it/podologo-a-domicilio/roma/roma-morena/']
  ]){
    podiatry.push({
      id:'podologia-'+key,name,entity:name,zone,address,seatMunicipio,coverageMunicipi,allRomeDeclared:key==='leoni',
      category:'domicilio',subcategory:'podologia',homeKind:'podologia',kind:'territoriale',providerType:'Servizio privato',
      status:'presenza_documentata',verificationScope:'servizio',source,verifiedAt:'2026-12-24',
      sources:[source,extra].filter(Boolean).map((url,i)=>({url,label:i?(key==='zappala'?'Sanimed · podologia':'Servizio a Morena'):'Consulta la scheda · '+(key==='zappala'?name:channel),checkedAt:'2026-12-24'})),
      phones:phone?[{number:phone,label:channel}]:[],links:[],keywords:['podologo','podologa','podologia','piede',zone,address,phone,channel,description].filter(Boolean),
      description,services:['Podologia a domicilio'],access:'Contattare il servizio tramite '+channel+' per confermare indirizzo, prestazione e costo comprensivo di trasferta.',
      availability:'Su richiesta, da concordare. La sede dello studio non determina la zona coperta.'
    });
    if(key==='appia'){
      const record=podiatry.at(-1);
      const date='2026-12-29';
      Object.assign(record,{
        verifiedAt:date,verificationStatus:'conferma_diretta',
        access:'Prenota al 06 7696 7914 o scrivi a centro@romatuscolano.privatassistenza.it. Il centro dichiara reperibilità 24 ore su 24, 7 giorni su 7. La prestazione non è garantita H24.',
        availability:'Il centro dichiara di operare in tutta Roma, inclusi i Municipi V, VI e VII. Verifica per il tuo indirizzo la disponibilità del podologo, il nominativo del professionista, il costo e il supplemento di trasferta. Conferma diretta del centro del 29 dicembre 2026.',
        sources:[{url:source,label:'Podologo a domicilio · Appia Tuscolana',checkedAt:date},
          {url:'https://www.privatassistenza.it/roma/centro-roma-tuscolano/',label:'Centro Appia Tuscolana',checkedAt:date}]
      });
      record.keywords.push('unghie','lesioni del piede','ortesici','Appia Tuscolana');
    }
  }
  resultGroups.push({id:'domicilio:psicoterapia',category:'domicilio',label:'Psicoterapeuti a domicilio e in studio'});
  const psychotherapy=[
    ['domus-salus','Domus Salus','','https://www.medicoadomicilioroma.it/servizi/psicologo-a-domicilio-roma/','3356891092'],
    ['giordano','Gaetano Giordano','Piazza dei Re di Roma 52','https://www.miodottore.it/profilo/gaetano-giordano-3',''],
    ['canuleio','Studio Canuleio – Giulio de Felice','Via Caio Canuleio 81','https://www.miodottore.it/profilo/studio-canuleio-giulio-de-felice','']
  ].map(([key,name,address,source,phone])=>{
    const coverageStatus=address?'Studio nel VII. Zone delle visite da confermare.':'Copertura dichiarata in tutta Roma, inclusi Centocelle, Borghesiana e Tuscolana.';
    return {id:'psicoterapia-'+key,name,entity:name,address,zone:address?'Roma · Municipio VII':'Roma e provincia',verificationScope:'servizio',source,declaredCoverage:coverageStatus,sources:[{url:source,checkedAt:'2026-12-24',label:phone?'Domus Salus — servizio a domicilio':'MioDottore — profilo e contatti'}],phone,phones:phone?[{number:phone,label:'Domus Salus'}]:[],emails:[],links:[],
      category:'domicilio',subcategory:'psicoterapia',homeKind:'psicoterapia',kind:'territoriale',status:'presenza_documentata',providerType:'Servizio privato',
      coverageStatus,seatMunicipio:address?'VII':null,coverageMunicipi:address?[]:['V','VI','VII'],publicMunicipi:[],allRomeDeclared:!address,
      keywords:['psicoterapeuta','psicoterapia',address||'Centocelle Borghesiana Tuscolana'],verifiedAt:'2026-12-24',
      description:(address?'Colloquio psicoterapeutico domiciliare indicato su MioDottore. Verificare se sono possibili sedute continuative. ':'Psicoterapia a domicilio dichiarata dal servizio. ')+coverageStatus,
      services:[address?'Colloquio psicoterapeutico domiciliare':'Psicoterapia a domicilio'],access:phone?'Telefonare al servizio.':'Contattare tramite il profilo indicato nella fonte.',
      costs:'Chiedere il costo comprensivo di trasferta.',availability:'Da concordare',notes:['Confermare zona, disponibilità e nominativo dello psicoterapeuta prima di prenotare.']};
  });
  const annaSource='https://www.miodottore.it/profilo/anna-paolantonio';
  psychotherapy.push({
    id:'psicoterapia-anna-paolantonio',name:'Anna Paolantonio',entity:'Dott.ssa Anna Paolantonio',
    address:'Via Mario Ugo Guattari 60, Roma',zone:'Roma Est',seatMunicipio:'V',coverageMunicipi:[],
    category:'domicilio',subcategory:'psicoterapia',homeKind:'psicoterapia',kind:'territoriale',providerType:'Studio privato',
    status:'presenza_documentata',source:annaSource,verifiedAt:'2026-12-24',sources:[{url:annaSource,label:'MioDottore — profilo e contatti',checkedAt:'2026-12-24'}],
    keywords:['psicoterapia','psicoterapeuta','Guattari','bioenergetica'],links:[],homePending:true,
    description:'Psicologa e psicoterapeuta bioenergetica. Il profilo indica lo studio, ma non conferma sedute a domicilio.',
    services:['Psicoterapia in studio'],access:'Scrivere tramite il profilo per verificare modalità, costi e zone raggiunte.',availability:'Disponibilità a domicilio da confermare.'
  });
  const studios=[
  [
    "Antonio Malena",
    "Malena",
    "V",
    "Centocelle",
    "Via Giuseppe Lusina 22",
    "3510259324",
    "https://ordinepsicologilazio.it/albo/antonio-malena"
  ],
  [
    "Oriana Perna",
    "Perna",
    "V",
    "Centocelle",
    "Via dei Pampini 6A",
    "3398435038",
    "https://orianaperna.it/"
  ],
  [
    "Andrea Bragalone",
    "Bragalone",
    "VI",
    "Giardinetti",
    "Via Caprolano 36",
    "3397402899",
    "https://www.psicologoromasud.it/contatti/"
  ],
  [
    "Silvia Clausi",
    "Clausi",
    "VI",
    "Colle degli Abeti",
    "Largo Monsignor Raffaele Dimiccoli 15",
    "3283332266",
    "https://www.silviaclausi.net/contatti/"
  ],
  [
    "Catia Del Monte",
    "Del Monte",
    "VI",
    "Torre Angela",
    "Via del Torraccio di Torrenova 198",
    "336783131",
    "https://catiadelmonte.com/servizi/"
  ],
  [
    "Olga Donato",
    "Donato",
    "VI",
    "Giardinetti",
    "Via Caprolano 36",
    "3391069762",
    "https://www.psicologoromasud.it/contatti/"
  ],
  [
    "Vittorio Mendicino",
    "Mendicino",
    "VII",
    "Tuscolano",
    "Via Marco Decumio 15",
    "3495760842",
    "https://psicologiaeterapia.it/"
  ],
  [
    "Adila Salman",
    "Salman",
    "VII",
    "Tuscolano",
    "Via Tuscolana 1000",
    "3514044008",
    "https://adilasalman.com/"
  ]
];
  for(const [name,surname,seatMunicipio,zone,address,phone,source] of studios){
    psychotherapy.push({
      id:'psicoterapia-'+name.toLowerCase().replaceAll(' ','-'),name,surname,entity:name,
      seatMunicipio,zone,address:address+', Roma',coverageMunicipi:[],homePending:true,studioOnly:true,
      category:'domicilio',subcategory:'psicoterapia',homeKind:'psicoterapia',kind:'territoriale',providerType:'Studio privato',
      status:'presenza_documentata',source,verifiedAt:'2026-12-24',sources:[{url:source,label:name==='Antonio Malena'?'Albo ufficiale':'Sito professionale',checkedAt:'2026-12-24'}],
      keywords:['psicoterapia','psicoterapeuta',zone,address,phone],links:[],phones:[{number:phone,label:'Contatto professionale'}],
      description:'Psicoterapia in studio a '+zone+'. Le prestazioni a domicilio non sono confermate.',
      services:['Psicoterapia in studio'],access:'Contattare lo studio per modalità, costi e accessibilità della sede.',
      availability:'Su appuntamento, da concordare con il professionista.',
      ...(name==='Catia Del Monte'?{
        homePending:false,verifiedAt:'2026-12-26',
        description:'Psicoterapia in studio e online per adolescenti, adulti e coppie. Non effettua visite a domicilio.',
        declaredCoverage:'Municipi V, VI e VII · territorio indicato dalla professionista per le attività in studio e online, senza visite domiciliari.',
        services:['Psicoterapia in studio','Psicoterapia online'],recipients:'Adolescenti, adulti e coppie',
        access:'All’ingresso dello studio ci sono tre gradini. Contattare la professionista per appuntamenti e costi.',
        notes:['Servizi, territorio, ingresso e telefono confermati dalla professionista il 26/12/2026. Indirizzo dello studio tratto dall’Albo.'],
        sources:[{url:source,label:'Sito professionale',checkedAt:'2026-12-24'},
          {url:'https://ordinepsicologilazio.it/albo/catiadelmonte',label:'Ordine degli Psicologi del Lazio · indirizzo e recapito',checkedAt:'2026-12-27'}]
      }:{})
    });
  }
  const nursingResources=typeof module==='object'&&module.exports?require('./infermieri-data.js'):root.SportelloInfermieriData;
  resultGroups.push({id:'domicilio:infermieristica',category:'domicilio',label:'Infermieri a domicilio'});
  resultGroups.push({id:'domicilio:badante',label:'Badanti e assistenti familiari'},{id:'domicilio:cooperativa',label:'Cooperative di assistenza domiciliare'},{id:'domicilio:pubblico',label:'Servizi pubblici e orientamento all’assistenza'});
  const technicalResources=[typeof module==='object'&&module.exports?require('./ecomoby.js'):root.SportelloEcoMoby,typeof module==='object'&&module.exports?require('./ortopedia24ore.js'):root.SportelloOrtopedia24ore];
  resultGroups.push({id:'domicilio:ausili',label:'Noleggio e assistenza tecnica per ausili domestici'});
  resultGroups.push({id:'domicilio:fisioterapia',category:'domicilio',label:'Fisioterapia e riabilitazione a domicilio'});
  const sharedResources=typeof module==='object'&&module.exports?require('./accessibilita-spazi.js'):root.SportelloAccessibilitaSpazi;
  resultGroups.push({id:'mobilita:accessibilita-spazi',label:'Accessibilità degli spazi e dei servizi'});
  const accessibility=typeof module==='object'&&module.exports?require('./accessibilita.js'):root.SportelloAccessibilita;
  for(const group of accessibility.groups)resultGroups.push({id:'digitale:'+group.id,label:group.name});
  resources.push({id:'avi-vita-indipendente-anemoni',name:'Agenzia per la Vita Indipendente APS — Supporto per assistenti familiari',category:'domicilio',categories:['domicilio'],seatMunicipio:'V',subcategory:'badante',homeKind:'badante',groups:['badante'],entity:'Agenzia per la Vita Indipendente APS',providerType:'Associazione · orientamento e supporto nel lavoro domestico',address:'Via degli Anemoni 19, 00172 Roma',zone:'Sede nel Municipio V; copertura e disponibilità da concordare',municipio:'V',description:'Associazione per i diritti e l’autodeterminazione delle persone con disabilità. La sede di via degli Anemoni è anche indicata da DOMINA come punto di riferimento per le famiglie datori di lavoro domestico.',access:'Contattare l’associazione per chiarire ricerca di assistenti familiari, supporto amministrativo, appuntamenti e condizioni. Non è garantita la disponibilità di una badante né un’assunzione gestita da COINSIEME.',costs:'Quote associative, tariffe e condizioni dei singoli servizi da verificare direttamente.',phones:[{number:'0687930332',label:'Telefono riportato sui siti attuali AVI e DOMINA'}],emails:[{address:'info@vitaindipendente.org',label:'Email associativa pubblicata'}],status:'presenza_documentata',verificationScope:'fonti pubbliche; in attesa di conferma diretta',verifiedAt:'2026-11-24',source:'https://vitaindipendente.org/',notes:['In attesa di conferma dati da parte dell’associazione.','Il sito associativo indica Dino Barlaam come presidente; la conoscenza personale segnalata dal Presidente COINSIEME non costituisce una conferma dei singoli servizi. Non viene ripubblicata alcuna informazione personale sanitaria.','Il numero 06 88544572 compare in un PDF DOMINA, mentre le pagine attuali riportano 06 87930332: il primo resta da riconfermare.','Distinguere il servizio associativo per la vita indipendente dal supporto DOMINA per il lavoro domestico. Ricerca e selezione, gestione del contratto e prestazione domiciliare non sono automaticamente lo stesso servizio.','La presenza della sede in un complesso ASL non attesta convenzioni sanitarie o gratuità. Accessibilità specifica e assistenza necessaria da verificare prima dell’appuntamento.'],links:[{url:'https://vitaindipendente.org/',label:'Sito ufficiale dell’associazione'},{url:'https://www.vitaindipendenteroma.it/contatti/',label:'Sedi e contatti del servizio per la vita indipendente'},{url:'https://associazionedomina.it/dove-siamo/lazio/roma-5/',label:'DOMINA · punto di via degli Anemoni'}],sources:[{url:'https://vitaindipendente.org/',label:'AVI · denominazione, sede e contatti',checkedAt:'2026-11-24'},{url:'https://associazionedomina.it/dove-siamo/lazio/roma-5/',label:'DOMINA · punto operativo e recapito attuale',checkedAt:'2026-11-24'}]});
  const data={version:5,pilot:'Municipio Roma V',territoryPriorities:['Municipio Roma V','ASL Roma 2'],areas,subcategories,resultGroups,resources,homeOperators,psychotherapy,podiatry,nursingResources,technicalResources,sharedResources,isVerifiedResource};
  if(typeof module==='object'&&module.exports)module.exports=data;else root.SportelloServizi=data;
})(typeof window==='undefined'?globalThis:window);

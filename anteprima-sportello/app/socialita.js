(function () {
  'use strict';
  const groups={enti:'Associazioni, fondazioni ed ETS',volontariato:'Volontariato e solidarietà',comitati:'Comitati di quartiere e cittadinanza attiva',csaq:'Case sociali delle persone anziane e del quartiere'};
  const journeys=[
    {id:'amicizie',name:'Incontrarsi e fare amicizia',text:'Attività sul territorio, app e gruppi per conoscere persone.'},
    {id:'centri',name:'Centri anziani e luoghi di incontro',text:'Case sociali delle persone anziane e del quartiere.'},
    {id:'sport',name:'Sport, palestre e movimento',text:'Palestre, attività organizzate e sport libero nei parchi.'},
    {id:'cultura',name:'Cultura, musei e monumenti',text:'Visite e attività culturali nel territorio.'},
    {id:'parchi',name:'Ville e parchi',text:'Passeggiate e luoghi per stare all’aperto.'},
    {id:'ballo',name:'Ballo e danza',text:'Scuole e circoli per ballare insieme.'},
    {id:'giochi',name:'Giochi di carte, di società e ludoteche',text:'Luoghi di Roma Est e giochi online: scegli in presenza o da casa.'},
    {id:'turismo',name:'Turismo, gite e viaggi',text:'Viaggiare in compagnia e orientarsi al turismo senza barriere.'},
    {id:'solidarieta',name:'Volontariato e solidarietà',text:'Partecipazione solidale e riferimenti per ricevere ascolto.'},
    {id:'quartiere',name:'Comitati di quartiere e cittadinanza attiva',text:'Conoscere le realtà che partecipano alla vita del territorio.'}
  ];
  const neighborhoodJourneys=[
    {id:'quartiere',name:'Comitati e partecipazione nel quartiere',text:'Realtà civiche e partecipazione alla vita del territorio.'},
    {id:'spazi',name:'Prendersi cura degli spazi comuni',text:'Associazioni con attività documentate sul verde e sugli spazi urbani.'},
    {id:'reti',name:'Reti e solidarietà di prossimità',text:'Realtà territoriali e volontariato: chiedi quali attività siano disponibili.'},
    {id:'ascolto',name:'Trovare ascolto',text:'Riferimenti documentati per il sostegno emotivo.'}
  ];
  function neighborhoodRecord(r){return neighborhoodJourneys.some(j=>inJourney(r,j.id));}
  function visibleJourneys(ids){return [...(ids.includes('socialita')?journeys.filter(j=>j.id!=='quartiere'):[]),...(ids.includes('vicinato')?neighborhoodJourneys:[])];}
  const checked='2026-11-07';
  const parkSports={
    'social-parco-centocelle':{
      fields:['Basket','Street basket','Ping pong','Pickleball','Pallavolo','Fitness all’aperto','Yoga e Pilates all’aperto','Cricket'],
      details:['Playground inaugurato il 22 settembre 2026 sull’ex pista dell’aeroporto: un campo da basket, due da street basket, quattro tavoli da ping pong, due campi da pickleball e uno da pallavolo. Due aree fitness con vogatore, ellittiche e attrezzi per spalle e pettorali; due spazi per Pilates e uno per yoga. Riqualificata anche l’area cricket vicina. Gli spazi per esercizi non implicano corsi o istruttori.','Riferimento per il playground: via Casilina 730, secondo Turismo Roma. I progetti preliminari non attestano da soli l’attuale presenza di tennis o pista di atletica. Accessi, condizioni d’uso e orari dei cancelli vanno controllati sul posto; non viene garantita illuminazione serale.'],
      sources:[{url:'https://www.comune.roma.it/web/it/notizia/parco-centocelle-inaugurato-playground-piazza-alberata.page',label:'Roma Capitale · inaugurazione e dotazioni realizzate (22 settembre 2026)',checkedAt:'2026-11-11'},{url:'https://turismoroma.it/it/luoghi/playground-parco-archeologico-di-centocelle',label:'Turismo Roma · ubicazione del playground',checkedAt:'2026-11-11'}]
    },
    'social-villa-de-sanctis':{
      fields:['Fitness all’aperto','Ping pong'],
      details:['La scheda comunale 060608 documenta attrezzi fitness e tavoli da ping pong nel parco a ingresso libero. Numero dei tavoli, modelli degli attrezzi e posizione delle singole postazioni non sono precisati. Non viene attribuito un campo pubblico da basket.','Tennis, calcetto e piscina della Polisportiva Villa De Sanctis sono impianti gestiti con condizioni proprie, non attrezzature automaticamente libere o gratuite del parco. La presenza del parco non equivale a una prenotazione di tali impianti.'],
      sources:[{url:'https://060608.comune.roma.it/green-and-sport/giardini-ville-e-parchi-urbani/villa-de-sanctis-parco-casilino-labicano-3429',label:'Roma Capitale · 060608, fitness e ping pong nel parco',checkedAt:'2026-11-11'},{url:'https://www.turismoroma.it/it/luoghi/villa-de-sanctis-polisportiva',label:'Turismo Roma · polisportiva distinta dal parco',checkedAt:'2026-11-11'}]
    }
  };
  function withParkSports(r){
    const sport=parkSports[r.id];if(!sport)return r;
    return {...r,fields:[...r.fields,...sport.fields],outdoorSport:true,details:[...r.details,...sport.details,'Attrezzature esistenti e funzionanti secondo la testimonianza diretta del Presidente della Fondazione, ricevuta l’11 novembre 2026. Questa conferma è distinta dalla verifica delle fonti comunali e non attesta apertura o disponibilità in tempo reale.','Accessibilità delle singole postazioni, eventuali limitazioni, regole d’uso e disponibilità di palloni, racchette e palline restano da verificare. Non sono garantiti assistenza o accompagnamento.'],sources:[...(r.sources||[{url:r.website,label:r.name+' · fonte ufficiale',checkedAt:checked}]),...sport.sources]};
  }
  const heritage = [
    ["catacombe-marcellino-pietro","V","Tor Pignattara","Catacombe dei Santi Marcellino e Pietro","Area archeologica sotterranea","Via Casilina 641","Visita guidata con prenotazione obbligatoria. Il portale è lo stesso del Mausoleo di Sant’Elena. Per il solo museo del Mausoleo non occorre prenotare. Prima di scendere nelle Catacombe chiedi al gestore se il percorso è adatto alle tue esigenze di mobilità. L’accessibilità indicata per l’Antiquarium riguarda il museo.","https://www.santimarcellinoepietro.it/prenota/"],
    ["villa-gordiani","V","Villa Gordiani","Area archeologica di Villa Gordiani","Resti visibili dall’esterno","Parco di Villa dei Gordiani, via Prenestina / via Rovigno d’Istria","Il parco è aperto al pubblico. Dal parco puoi vedere i resti del mausoleo e della basilica paleocristiana. I monumenti sono recintati e non accessibili. Per raggiungerli usa i riferimenti del parco.","https://www.comune.roma.it/web/it/scheda-servizi.page?contentId=INF75702"],
    ["apr","VI","Tor Vergata","Museo APR – Archeologia per Roma","Museo","Villa Gentile, via Columbia","Museo didattico e interattivo. L’Ateneo indica ingresso gratuito. Chiama per confermare il giorno di apertura e l’accesso a Villa Gentile.","https://web.uniroma2.it/it/percorso/campus/sezione/museo_apr_archeologia_per_roma-95593","062024732"],
    ["gabii","VI","Osa","Parco archeologico di Gabii","Area archeologica","Via Prenestina Nuova, km 19,300","Ordinariamente chiuso. Gruppi organizzati e scuole possono chiedere una prenotazione. Per una visita individuale attendi una nuova apertura straordinaria pubblicata dal gestore.","https://cultura.gov.it/luogo/musei-e-parchi-archeologici-di-praeneste-e-gabii-area-archeologica-di-gabii","","mupa-prae-gabi.prenotazionigabii@cultura.gov.it"],
    ["lunghezza","VI","Lunghezza","Castello di Lunghezza","Monumento","Via della Tenuta del Cavaliere 230","Visita ordinaria degli interni non confermata. Chiedi alla segreteria se è possibile visitare il castello nella data desiderata.","https://www.castellodilunghezza.it/contatti-e-info/","062262880","segreteria@castellodilunghezza.it"],
    ["corcolle","VI","Corcolle","Castello di Corcolle","Monumento","Via Zagarolese","Non visitabile. Il Municipio indica la strada senza un civico di ingresso. Consulta la scheda storica online.","https://www.comune.roma.it/web/it/patrimonio-culturale-archeologico-e-naturalistico.page"],
    ["cinecitta","VII","Cinecittà","Cinecittà si Mostra","Museo e percorso espositivo","Via Tuscolana 1055","Visita con biglietto. Verifica il calendario e quali set sono inclusi prima di acquistare.","https://www.turismoroma.it/it/luoghi/cinecitt%C3%A0-si-mostra","","visit@cinecitta.it"],
    ["antiquarium","VII","Lucrezia Romana","Antiquarium di Lucrezia Romana","Museo","Via Lucrezia Romana 62","Aperto da martedì a domenica con orari stagionali. Consulta la biglietteria del Parco per la visita alle collezioni archeologiche.","https://www.parcoarcheologicoappiaantica.it/luoghi/antiquarium-di-lucrezia-romana/","","pa-appia.antiquariumlucreziaromana@cultura.gov.it"],
    ["sette-bassi","VII","Appio Claudio","Villa di Sette Bassi","Area archeologica","Via Tuscolana 1700","Visita accompagnata su prenotazione. Scegli una fascia disponibile su Musei Italiani prima di partire.","https://www.parcoarcheologicoappiaantica.it/luoghi/villa-di-sette-bassi/","","pa-appia.settebassi@cultura.gov.it"],
    ["via-latina","VII","Arco di Travertino","Tombe della via Latina","Area archeologica","Via dell’Arco di Travertino 151","Per le tombe occorre prenotare la visita accompagnata. Controlla le fasce disponibili sul portale del Parco.","https://www.parcoarcheologicoappiaantica.it/il-parco/informazioni-del-parco/"],
    ["monte-del-grano","VII","Quadraro","Mausoleo di Monte del Grano","Monumento","Piazza dei Tribuni","Prenota allo 060608. Per i singoli le date seguono un calendario specifico. I gruppi devono avere una guida propria.","https://www.turismoroma.it/it/luoghi/mausoleo-di-monte-del-grano","060608"],
    ["colombari","VII","San Giovanni","Colombari di via Taranto (via Pescara)","Monumento","Via Pescara 2","Non visitabili secondo la Sovrintendenza. La pagina ufficiale propone un video in lingua dei segni italiana.","https://sovraintendenzaroma.it/i_luoghi/roma_antica/monumenti/colombari_di_via_taranto"],
    ["acquedotti","VII","Appio Claudio","Parco degli Acquedotti","Area archeologica all’aperto","Via Lemonia 256","Percorso esterno fra gli acquedotti, aperto dall’alba al tramonto. Prima di partire verifica le condizioni dei sentieri.","https://www.turismoroma.it/it/luoghi/parco-degli-acquedotti"]
  ].map(([slug,m,neighborhood,name,legalStatus,address,description,url,phone,email])=>({
    id:'patrimonio-'+slug,groups:[],categories:['socialita'],caution:'Prima della visita verifica costi, orari e accessibilità del percorso con il gestore.', journey:'cultura', mode:'musei', name, legalStatus, description,
    municipalities:[m], neighborhood, territoryBasis:'Municipio '+m+' · '+neighborhood,
    operationalAddress:address+', Roma', phone,email,website:url,fields:['Patrimonio culturale'],
    sources:[{label:'Fonte ufficiale',url,checkedAt:'2026-12-15'}]
  }));
  heritage[0].links=[
    {label:'Scheda del Mausoleo di Sant’Elena',url:'#musei/sant-elena'},
    {label:'Informazioni del gestore sulla visita',url:'https://www.santimarcellinoepietro.it/info-biglietti/'},
    {label:'Pontificia Commissione di Archeologia Sacra',url:'https://www.catacombeditalia.va/content/archeologiasacra/it/visita-catacombe/per-regione/roma/catacomba-dei-ss-marcellino-e-pietro.html'}
  ];
  heritage[0].sources[0].label='Prenota la visita con il gestore';
  heritage[1].links=[
    {label:'Apri Villa dei Gordiani in Ville e parchi',url:'#parchi/villa-gordiani'},
    {label:'Mausoleo e basilica su Turismo Roma',url:'https://www.turismoroma.it/it/luoghi/mausoleo-dei-gordiani-e-basilica-paleocristiana'}
  ];
  const additions=[
    {id:'social-cidp-italia',name:'CIDP Italia APS',description:'Associazione italiana dei pazienti di neuropatie disimmuni: risorsa nazionale di tutela, informazione e sostegno delle persone con patologie neurologiche e disabilità e delle loro famiglie.',website:'https://www.cidp.it/',email:'info@cidp.it',phone:null,operationalAddress:null,fields:['Tutela dei diritti','Informazione sulle neuropatie disimmuni','Sostegno alle persone e alle famiglie','Sensibilizzazione e formazione','Promozione della ricerca'],groups:['enti'],journey:'solidarieta',legalStatus:'Associazione di promozione sociale, secondo il sito ufficiale',territoryBasis:'Ambito nazionale. Nessuna sede o copertura operativa specifica a Roma Est verificata.',details:['In attesa di conferma dati. Informazioni riscontrate su fonti pubbliche il 24 novembre 2026, non ancora confermate direttamente dall’associazione a COINSIEME.','Riferimento per persone interessate da CIDP e altre neuropatie disimmuni. Non è un centro clinico né un servizio sanitario prenotabile nello Sportello. Modalità di sostegno, orientamento e disponibilità vanno concordate direttamente.','Il Portale nazionale delle Malattie Rare riporta il telefono 389 1475719 e WhatsApp 380 8639556, ma la scheda risulta aggiornata al 9 aprile 2020: recapiti da riconfermare, non presentati come operativi verificati.','Non sono documentati orari, tariffe, sede aperta al pubblico o condizioni di accessibilità. L’eventuale collaborazione con COINSIEME è soltanto un’opportunità da approfondire, non un accordo concluso.'],links:[{url:'https://www.cidp.it/contattaci/',label:'Modulo ufficiale di contatto CIDP Italia'},{url:'https://www.ansa.it/lazio/notizie/2026/11/23/a-tor-bella-monaca-un-campo-di-calcio-restituito-al-quartiere_389ca2fd-00d9-4c18-9346-8440509c40d3.html',label:'Fai Luce sulla CIDP a Tor Bella Monaca · notizia ANSA del 23 novembre 2026'}],sources:[{url:'https://www.cidp.it/',label:'CIDP Italia APS · sito ufficiale',checkedAt:'2026-11-24'},{url:'https://www.malattierare.gov.it/associazioni/dettaglio/380',label:'Portale nazionale Malattie Rare · scheda storica con denominazione Onlus e recapiti da riconfermare',checkedAt:'2026-11-24'}]},
    {id:'social-scuola-popolare-scacchi',name:'Scuola Popolare di Scacchi',description:'Corsi di scacchi per bambini, ragazzi e adulti, gioco libero, tornei e iniziative didattiche. Il circolo promuove l’incontro e la socializzazione attraverso il gioco, con percorsi per principianti e persone già esperte.',website:'https://www.scuolapopolarediscacchi.it/',email:'info@scuolapopolarediscacchi.it',phone:null,operationalAddress:'Viale Irpinia 34, 00177 Roma',fields:['Scacchi','Attività culturali e artistiche','Educazione, istruzione, formazione'],groups:['enti'],journey:'giochi',mode:'presenza',legalStatus:'ASD Scuola Popolare di Scacchi, secondo il sito ufficiale',territoryBasis:'Sede del circolo documentata in Viale Irpinia 34, Roma. La sede non attesta accessibilità o disponibilità dei corsi.',details:['Sede, email e attività sono ricavate dal sito ufficiale consultato il 13 novembre 2026, non da una conferma diretta del circolo a COINSIEME.','Il sito riserva l’iscrizione ai corsi ai soci con tessera ordinaria o junior e consiglia un confronto con un docente per scegliere il percorso. Sono previste quote per tessera e corsi: chiedere importi e condizioni aggiornati, senza presumere gratuità.','Le pagine consultate riportano orari settimanali e programmi non uniformi: la pagina intitolata Ripresa attività 2026-2027 conserva nel testo riferimenti al 2025-2026. Calendario corrente, posti e modalità di gioco libero vanno riconfermati al circolo. Accessibilità di ingresso, spazi e servizi igienici non verificata.'],links:[{url:'https://www.scuolapopolarediscacchi.it/iscrizione-corsi/',label:'Modalità di iscrizione ai corsi sul sito del circolo'}],sources:[{url:'https://www.scuolapopolarediscacchi.it/contatti/',label:'Scuola Popolare di Scacchi · sede e recapiti',checkedAt:'2026-11-13'},{url:'https://www.scuolapopolarediscacchi.it/didattica/',label:'Scuola Popolare di Scacchi · corsi e attività',checkedAt:'2026-11-13'},{url:'https://www.scuolapopolarediscacchi.it/iscrizione-corsi/',label:'Scuola Popolare di Scacchi · tessera e quote previste per i corsi',checkedAt:'2026-11-13'},{url:'https://www.scuolapopolarediscacchi.it/ripresa-attivita-2025-2026/',label:'Scuola Popolare di Scacchi · programma con riferimenti di stagione discordanti',checkedAt:'2026-11-13'}]},
    {id:'social-universita-popolare-torpignattara',name:'Università Popolare di Torpignattara',description:'Progetto comunitario di formazione permanente e partecipazione culturale. Il sito presenta corsi, seminari, laboratori ed eventi come occasioni di apprendimento e incontro fra persone di diverse età e provenienze.',website:'https://uptp.it/',email:'info@uptp.it',phone:null,operationalAddress:null,neighborhood:'Tor Pignattara',fields:['Attività culturali e artistiche','Educazione, istruzione, formazione','Formazione permanente'],groups:['enti'],journey:'cultura',mode:'presenza',legalStatus:'Associazione Università Popolare di Torpignattara, secondo il sito ufficiale',territoryBasis:'Iniziative nel quartiere Tor Pignattara. Il sito descrive l’utilizzo di diversi spazi: il luogo di ogni attività va confermato; nessun indirizzo operativo unico verificato.',details:['Finalità e attività sono ricavate dal sito ufficiale UPTP consultato il 13 novembre 2026. L’email info@uptp.it è riportata anche nella pagina istituzionale della Sapienza dedicata all’associazione. Non sono dati confermati direttamente dall’organizzazione a COINSIEME.','Le pagine Corsi ed Eventi sono raggiungibili, ma nella consultazione non è stato acquisito un calendario aggiornato utilizzabile. Chiedere direttamente programmi, date, sede dell’incontro, modalità di iscrizione e disponibilità.','Quote, eventuali agevolazioni, requisiti e condizioni di accessibilità delle singole sedi non verificati. La scheda non attesta gratuità, accesso senza barriere o iscrizioni aperte.'],links:[{url:'https://uptp.it/contatto/',label:'Contatto diretto sul sito UPTP'},{url:'https://uptp.it/corsi/',label:'Corsi sul sito UPTP'},{url:'https://uptp.it/eventi/',label:'Eventi sul sito UPTP'}],sources:[{url:'https://uptp.it/chi-siamo/',label:'UPTP · progetto, attività e spazi utilizzati',checkedAt:'2026-11-13'},{url:'https://uptp.it/contatto/',label:'UPTP · canale di contatto',checkedAt:'2026-11-13'},{url:'https://www.uniroma1.it/it/pagina/universita-popolare-di-torpignattara',label:'Sapienza Università di Roma · riferimento UPTP ed email istituzionale',checkedAt:'2026-11-13'}]},
    {id:'social-auser-prenestino',name:'Auser Prenestino',description:'Circolo Auser con occasioni di socialità e partecipazione, iniziative di solidarietà e attività culturali. Il sito presenta anche laboratori di teatro sociale e di espressione attraverso movimento e narrazione.',website:'https://www.auserprenestino.it/',email:'auserprenestino@gmail.com',phone:'3514858856',operationalAddress:'Viale Irpinia 70, 00177 Roma',fields:['Attività culturali e artistiche','Socialità e partecipazione','Solidarietà'],groups:['enti','volontariato'],journey:'cultura',mode:'presenza',legalStatus:'Circolo Auser; qualificazione riportata dal sito del circolo',territoryBasis:'Sede nel quartiere Prenestino, documentata sul sito ufficiale; nessuna copertura domiciliare presunta.',details:['Sede, email e telefono sono ricavati dal sito ufficiale consultato il 13 novembre 2026, non da una conferma diretta dell’associazione.','Calendario, adesione, eventuali quote e disponibilità delle attività vanno richiesti al circolo. Orari e condizioni di accessibilità della sede non verificati.'],sources:[{url:'https://www.auserprenestino.it/',label:'Auser Prenestino · sede, recapiti e attività pubblicate',checkedAt:'2026-11-13'},{url:'https://www.auserprenestino.it/index.php/attivita-culturali/manifestazioni-culturali/manifestazioni-culturali-2026/testro-sensibile',label:'Auser Prenestino · laboratorio Teatro Sensibile',checkedAt:'2026-11-13'}]},
    {id:'social-ecomuseo-casilino',name:'Ecomuseo Casilino ad Duas Lauros',description:'Esplorazioni urbane e laboratori partecipativi per conoscere il patrimonio culturale e la memoria di Roma Est. L’associazione propone anche percorsi educativi e attività con scuole, bambini, ragazzi e giovani adulti.',website:'https://www.ecomuseocasilino.it/site/',email:'info@ecomuseocasilino.it',operationalAddress:'Via Gabrio Serbelloni 57/b, Roma · Centro d’interpretazione di Tor Pignattara',neighborhood:'Tor Pignattara',fields:['Attività culturali e artistiche','Educazione, istruzione, formazione','Patrimonio culturale e memoria del territorio'],groups:['enti'],journey:'cultura',mode:'presenza',legalStatus:'Associazione per l’Ecomuseo Casilino ad Duas Lauros APS, secondo il sito ufficiale',territoryBasis:'Patrimonio e percorsi di Roma Est; la sede del centro d’interpretazione è distinta dai luoghi delle singole attività.',details:['Informazioni ricavate dalla carta dei servizi, dalla pagina Contatti e dal progetto educativo Ecomuseo 0-25, consultati il 13 novembre 2026. Non sono dati confermati direttamente dall’associazione a COINSIEME.','Per le attività educative il sito indica segreteria@ecomuseocasilino.it. Chiedere programma, luogo, modalità di partecipazione, eventuali costi e accessibilità del percorso specifico; nessuna disponibilità o condizione di accessibilità è garantita da questa scheda.'],links:[{url:'mailto:segreteria@ecomuseocasilino.it',label:'Informazioni sulle attività educative · segreteria@ecomuseocasilino.it'}],sources:[{url:'https://www.ecomuseocasilino.it/site/contatti/',label:'Ecomuseo Casilino · centro d’interpretazione e recapito',checkedAt:'2026-11-13'},{url:'https://www.ecomuseocasilino.it/site/cose-lecomuseo-casilino/carta-dei-servizi-dellecomuseo-casilino/',label:'Ecomuseo Casilino · carta dei servizi',checkedAt:'2026-11-13'},{url:'https://www.ecomuseocasilino.it/site/ecomuseo-0-25/',label:'Ecomuseo Casilino · attività educative e scuole',checkedAt:'2026-11-13'}]},
    {id:'social-angeli-noonan',name:'Angeli Noonan — Associazione Italiana Sindrome di Noonan',description:'Associazione dedicata alle persone interessate dalla sindrome di Noonan e alle famiglie. Il Portale Malattie Rare ne descrive le attività di informazione, ascolto, sensibilizzazione e sostegno sociale.',website:null,email:null,phone:null,operationalAddress:null,fields:['Informazione sulle malattie rare','Ascolto e sostegno emotivo','Sostegno alle famiglie'],groups:['enti','volontariato'],journey:'solidarieta',legalStatus:'Associazione indicata nel Portale Malattie Rare; qualifica giuridica attuale non verificata',territoryBasis:'Il riferimento istituzionale riporta Roma; sede e attuale ambito operativo non riconfermati.',details:['La fonte è il Portale Malattie Rare del Ministero della Salute e dell’Istituto Superiore di Sanità, con ultimo aggiornamento indicato al 21 aprile 2022. Non è una conferma diretta o attuale dell’associazione.','Il sito dell’associazione restituisce errore HTTP 500 alla verifica del 13 novembre 2026. Sede, email e telefoni della fonte datata non sono riproposti come recapiti operativi riconfermati.','Attività effettivamente disponibili e modalità di contatto restano da verificare. La scheda non offre diagnosi, prestazioni sanitarie o sostegno psicologico professionale garantito; non inviare informazioni sanitarie tramite COINSIEME.'],sources:[{url:'https://www.malattierare.gov.it/associazioni/dettaglio/265',label:'Ministero della Salute / ISS · scheda Angeli Noonan (aggiornamento della fonte: 21/04/2022)',checkedAt:'2026-11-13'}]},
    ...[
      {id:'social-palestra-fitness-dream',name:'Fitness Dream',neighborhood:'Centocelle',operationalAddress:'Via Ausonia 9, Roma',phone:'0644235443',website:'https://www.fitnessdream.it/',fields:['Ginnastica dolce','Yoga posturale','Pilates','Sala pesi'],description:'Palestra di quartiere che presenta ginnastica dolce, yoga posturale, Pilates e sala pesi.',links:[{url:'https://wa.me/393515619804',label:'WhatsApp pubblicato · 351 5619804'}],details:['La pagina del gestore sulla ginnastica dolce descrive esercizi di mobilità, allungamento ed equilibrio. Non viene riproposto un orario come appuntamento attualmente garantito.'],sourceUrls:['https://www.fitnessdream.it/','https://www.fitnessdream.it/ginnastica-dolce-a-centocelle-cose-davvero-e-perche-non-e-solo-per-anziani/']},
      {id:'social-palestra-movimento-benessere',name:'ASD Movimento & Benessere',neighborhood:'Centocelle',operationalAddress:'Viale della Primavera 64, Roma',phone:'3482436708',email:'movimentobenessere@yahoo.com',website:'https://movimentobenessere.it/',fields:['Posturale','Pilates'],description:'Associazione sportiva che presenta corsi di posturale e Pilates e lezioni individuali preparatorie ai gruppi.',legalStatus:'Associazione sportiva dilettantistica secondo il sito del gestore',details:['La sede coincide con quella di una realtà di ballo già censita: questa scheda riguarda Movimento & Benessere, non attribuisce automaticamente corsi o contatti di altri operatori nella stessa sede.']},
      {id:'social-palestra-mandingo',name:'Mandingo Sporting Club',neighborhood:'Centocelle',operationalAddress:'Via delle Robinie 69, Roma',phone:'0669334941',website:'https://www.scmandingo.it/attivita/',fields:['Ginnastica dolce','Postural Pilates','Yoga','Acquagym','Nuoto'],description:'Centro sportivo con palestra e piscina: il catalogo del gestore comprende ginnastica dolce, Postural Pilates, yoga, acquagym e nuoto.',details:['Attività in acqua e accesso alla piscina richiedono verifiche specifiche su ingresso in vasca, spogliatoi, ausili e assistenza. Non si presume una piscina accessibile o una prestazione riabilitativa.']},
      {id:'social-palestra-pro-fighting',name:'Pro Fighting Roma',neighborhood:'Tor Pignattara',operationalAddress:'Via Muzio Attendolo 75, Roma',phone:'3661703884',website:'https://www.profightingroma.com/it/fitness-torpignattara/',fields:['Pilates','Ginnastica posturale','Fitness'],description:'Palestra che presenta attività fitness, Pilates e ginnastica posturale, oltre agli sport da combattimento.',legalStatus:'New Pro Fighting Roma ASD secondo il sito del gestore',details:['La pagina fitness non riporta una stagione aggiornata: chiedere quali corsi siano effettivamente attivi. Non sono documentati corsi specifici per anziani o persone con disabilità.']},
      {id:'social-palestra-fusolab',name:'Fusolab Sport Zone · progetto Socrates',neighborhood:'Casilino-Alessandrino',operationalAddress:'Viale della Bella Villa 94, Roma',phone:'3892921601',email:'info@fusolab.net',website:'https://fusolab.net/sport-popolare',fields:['Posturale','Pilates','Yoga','Palestra popolare'],description:'Palestra popolare nel Fusolab: il catalogo presenta posturale, Pilates, yoga e altre attività motorie.',legalStatus:'Progetto sportivo associativo del Fusolab secondo il gestore',links:[{url:'tel:3515770444',label:'Secondo recapito pubblicato · 351 5770444'},{url:'https://fusolab.net/chi-siamo/contatti',label:'Fusolab · contatti ufficiali'}],details:['La pagina presenta anche informazioni sulla stagione 2025–2026: calendario e condizioni correnti vanno riconfermati. Socrates e Fusolab Sport Zone sono riuniti in un unico record, non due palestre distinte.','La definizione di palestra popolare non significa accesso gratuito. Quote associative, certificazione richiesta e attivazione del corso devono essere verificate con la segreteria.']},
      {id:'social-palestra-yoga-pause',name:'Yoga Pause · attività a Centocelle',neighborhood:'Centocelle',operationalAddress:'Centro Culturale La Resede, via delle Resede 7, Roma',phone:'3207770618',email:'mariachiara@yogapause.it',website:'https://www.yogapause.it/corsi-yoga-centocelle/',fields:['Yoga','Gentle yoga argento'],description:'Attività yoga in piccoli gruppi presso un centro culturale, non una palestra tradizionale. Il gestore presenta anche gentle yoga argento.',legalStatus:'Attività yoga presso un centro culturale secondo il sito del gestore',details:['La pagina indica orari autunnali 2026 in aggiornamento e prenotazione anticipata per le lezioni in presenza. Confermare il calendario attuale. Le attività online non equivalgono a una lezione in sede.']}
    ].map(({sourceUrls,...r})=>({...r,journey:'cultura',mode:'palestre',territoryBasis:'Roma Est · sede e quartiere indicati dal gestore; non si deduce copertura domiciliare.',legalStatus:r.legalStatus||'Centro sportivo privato secondo il sito del gestore',details:[...r.details,'Calendario, posti, costi, tessera, eventuale prova e certificato richiesto da confermare direttamente. Accessibilità di ingresso, sale, spogliatoi e bagni e supporto per disabilità non verificati. Le attività motorie non sono presentate come riabilitazione sanitaria; in presenza di esigenze cliniche concordare il percorso con il professionista sanitario.'],sources:(sourceUrls||[r.website]).map(url=>({url,label:r.name+' · fonte del gestore',checkedAt:'2026-11-11'}))})),
    {id:'social-giochi-ludica-romana',name:'Associazione Ludica Romana — Giochi da tavolo',description:'Associazione per incontrarsi e giocare a giochi di società nel quartiere Prenestino-Labicano.',website:'https://www.ludicaromana.it/dove-siamo/',email:'info@ludicaromana.it',operationalAddress:'Sala Santa Maria, complesso dell’asilo della parrocchia Santa Maria Madre della Misericordia, via dei Gordiani 365, Roma',neighborhood:'Prenestino-Labicano',territoryBasis:'Roma Est · ritrovo abituale dichiarato dall’associazione, distinto dalle sedi di singoli eventi.',legalStatus:'Associazione ludica secondo il sito ufficiale',groups:['enti'],fields:['Giochi da tavolo e di società'],journey:'giochi',mode:'presenza',details:['Chiedi calendario attuale, possibilità di partecipare per la prima volta, età, tessera e costi. Gli eventi pubblicati non sono appuntamenti garantiti oggi.','Non sono documentati in questa ricognizione tavoli di burraco, scopa, tressette o briscola. Accessibilità di ingresso, sala e servizi igienici da confermare.'],links:[{url:'https://www.ludicaromana.it/appuntamenti/eventi/',label:'Consulta gli eventi dell’associazione · verifica le date'}],sources:[{url:'https://www.ludicaromana.it/dove-siamo/',label:'Associazione Ludica Romana · Dove siamo',checkedAt:'2026-11-08'}]},
    {id:'social-giochi-galactus',name:'Galactus Tiburtina — Giochi da tavolo e carte collezionabili',description:'Negozio e spazio per attività ludiche che presenta giochi da tavolo, giochi di ruolo e tornei di carte collezionabili.',website:'https://galactus.it/tiburtina/',email:'tiburtina@galactus.it',operationalAddress:'Via Alessandro Malladra 16, Roma',territoryBasis:'Roma Est · sede Tiburtina; non si attribuiscono a questa sede le attività degli altri negozi.',legalStatus:'Operatore commerciale · negozio e attività ludiche',fields:['Giochi da tavolo e di società','Carte collezionabili'],journey:'giochi',mode:'presenza',details:['Le carte collezionabili non coincidono con i giochi tradizionali come burraco o scopa. Calendario, età, iscrizioni, quote e possibilità di usare i tavoli vanno confermati con il negozio.','Non vengono riproposti orari o recapiti telefonici discordanti. Accessibilità fisica e possibilità di partecipare con accompagnatore non verificate.'],sources:[{url:'https://galactus.it/tiburtina/',label:'Galactus · Sede Tiburtina',checkedAt:'2026-11-08'},{url:'https://www.galactus.it/tiburtina/giochi-da-tavolo',label:'Galactus · Giochi da tavolo e indirizzo della sede',checkedAt:'2026-11-08'}]},
    {id:'social-giochi-cemea',name:'Casa delle Arti e del Gioco — Ludoteca per bambini',description:'Ludoteca di CEMEA del Mezzogiorno APS per bambini da 4 a 11 anni: gioco e attività espressive, non un circolo di carte per adulti.',website:'https://cemeadelmezzogiorno.it/attivita/casa-delle-arti-e-del-gioco/',email:'info@cemeadelmezzogiorno.it',operationalAddress:'Via Policastro 34, Roma',neighborhood:'Tor Pignattara-Marranella',municipalities:['V'],territoryBasis:'Municipio V · Tor Pignattara-Marranella, secondo la pagina del gestore.',legalStatus:'CEMEA del Mezzogiorno APS · servizio ludico per bambini',groups:['enti'],fields:['Ludoteche per bambini e famiglie'],journey:'giochi',mode:'ludoteche',details:['Il gestore descrive attività inclusive e supporti per bambini con disabilità: ammissioni, eventuale presa in carico e disponibilità attuale vanno concordate. Non si garantiscono posti o assistenza individuale.','Contatta il gestore per calendario aggiornato, iscrizione, costi e accessibilità fisica. Il recapito email è dell’associazione, non una prenotazione gestita da COINSIEME.'],sources:[{url:'https://cemeadelmezzogiorno.it/attivita/casa-delle-arti-e-del-gioco/',label:'CEMEA del Mezzogiorno · Casa delle Arti e del Gioco',checkedAt:'2026-11-08'}]},
    {id:'social-giochi-online',name:'GiochiPiù — Burraco, scopa, tressette e briscola online',description:'Piattaforma di Spaghetti Interactive per giochi di carte ricreativi online: burraco, scopa, tressette (anche cercato come tresette) e briscola.',website:'https://www.giochipiu.it/',territoryBasis:'Servizio online, non una sede o un gruppo di incontro a Roma Est.',legalStatus:'Piattaforma commerciale di giochi digitali',fields:['Giochi di carte online'],journey:'giochi',mode:'online',details:['Le condizioni richiedono almeno 16 anni. Il gioco di base è gratuito con pubblicità; sono previsti acquisti, valuta virtuale e abbonamenti, che possono rinnovarsi automaticamente. Non tutte le funzioni sono gratuite.','Per il multiplayer e il salvataggio dei progressi è richiesto un account. Verifica privacy, chat e impostazioni prima di registrarti; non condividere dati riservati. La valuta virtuale non è convertibile in denaro: questa segnalazione non propone scommesse o guadagni.','Consulta le istruzioni del singolo gioco e verifica compatibilità e accessibilità sul tuo dispositivo. Lo Sportello non incorpora giochi, chat o registrazioni e non raccoglie dati dei giocatori.'],links:[{url:'https://www.burracopiu.it/',label:'Burraco · pagina ufficiale'},{url:'https://www.scopapiu.it/',label:'Scopa · pagina ufficiale'},{url:'https://www.tressettepiu.it/',label:'Tressette · pagina ufficiale'},{url:'https://www.briscolapiu.it/',label:'Briscola · pagina ufficiale'}],sources:[{url:'https://www.giochipiu.it/',label:'GiochiPiù · Catalogo ufficiale',checkedAt:'2026-11-08'},{url:'https://www.giochipiu.it/terms-of-service',label:'GiochiPiù · Condizioni del servizio (aggiornate il 10 settembre 2026)',checkedAt:'2026-11-08'}]},
    {id:'social-parco-centocelle',name:'Parco archeologico di Centocelle — Verde e patrimonio storico',description:'Grande area verde lungo la Casilina con testimonianze archeologiche e dell’ex aeroporto, distinta dalle sole aree attrezzate.',website:'https://www.turismoroma.it/it/luoghi/parco-archeologico-di-centocelle',operationalAddress:'Via Casilina, Roma · verificare l’ingresso pertinente',territoryBasis:'Roma Est · area del Parco archeologico di Centocelle, a sud dell’omonimo quartiere.',legalStatus:'Parco archeologico urbano · fonte Turismo Roma',fields:['Ville e parchi'],journey:'cultura',mode:'parchi',details:['Il parco comprende testimonianze di ville romane e dell’antico aeroporto. La presenza di resti archeologici non implica la visita interna di ogni sito.','Aree fruibili, ingressi, eventuali lavori o limitazioni vanno controllati prima della visita. La pagina comunale sul risanamento ambientale raccoglie atti e informazioni: non viene dedotta da essi una chiusura o un’apertura dell’intero parco.','Fondo dei percorsi, attraversamenti, servizi igienici, ausili e accompagnamento da verificare per le esigenze personali. Nessuna apertura in tempo reale attestata.'],sources:[{url:'https://www.turismoroma.it/it/luoghi/parco-archeologico-di-centocelle',label:'Turismo Roma · Parco archeologico di Centocelle',checkedAt:checked},{url:'https://www.comune.roma.it/web/it/scheda-servizi.page?contentId=INF245912&stem=inquinamento',label:'Roma Capitale · Interventi di risanamento ambientale',checkedAt:checked}]},
    {id:'social-mistica-territorio',name:'Tenuta della Mistica — Area verde e progetto di parco',description:'Un territorio con attività agricole e spazi distinti. Il Comune descrive il progetto per un parco pubblico unitario ancora da realizzare pienamente.',website:'https://www.comune.roma.it/web/it/attivita-progetto.page?contentId=PRG1597977',operationalAddress:'Area di via della Tenuta della Mistica, Roma · accessi da verificare',territoryBasis:'Roma Est · Tenuta della Mistica. L’intera tenuta non coincide con il Parco Tutti Insieme o con la sede di Agricoltura Capodarco.',legalStatus:'Area pubblica interessata da un percorso partecipativo · fonte Roma Capitale',fields:['Ville e parchi'],journey:'cultura',mode:'parchi',details:['La fonte comunale precisa che la Tenuta non costituisce ancora un parco pubblico unitario e pienamente accessibile. Non viene proposta come area interamente percorribile senza limitazioni.','Parco Tutti Insieme e Agricoltura Capodarco hanno schede proprie: accessi, orari e servizi non sono automaticamente quelli dell’intera tenuta. Il percorso partecipativo e i progetti futuri non sono presentati come opere già completate.']},
    {id:'social-mistica-capodarco',name:'Agricoltura Capodarco alla Mistica — Ristorante e Agrishop',description:'Ristorazione e punto vendita di prodotti agricoli nella sede della cooperativa sociale alla Tenuta della Mistica.',website:'https://www.agricolturacapodarco.com/contattaci/',phone:'3282612548',operationalAddress:'Via della Tenuta della Mistica snc, Roma',territoryBasis:'Roma Est · sede della Mistica, distinta da Grottaferrata e dal Parco Tutti Insieme.',legalStatus:'Cooperativa sociale Agricoltura Capodarco · ristorante e punto vendita',fields:['Ristoro e agricoltura sociale'],journey:'cultura',mode:'ristoro',links:[{url:'tel:062252489',label:'Agrishop della Mistica · 06 2252489'}],details:['Il sito del gestore distingue il ristorante della Mistica, telefono 328 2612548, dall’Agrishop della Mistica, telefono 06 2252489. La scheda riunisce i due servizi nella stessa sede senza duplicare l’operatore.','Chiedi direttamente aperture, prenotazione del ristorante, prezzi, prodotti disponibili, eventuali eventi e condizioni di accesso. Gli orari presenti in materiali storici non sono riproposti come attuali.','Accessibilità di ingresso, tavoli, percorsi e servizi igienici non verificata. Non si trasferiscono alla Mistica servizi, fattoria didattica o caratteristiche documentati soltanto per Grottaferrata. COINSIEME non gestisce prenotazioni né vendite.']},
    {id:'social-mistica-tutti-insieme',name:'Parco Tutti Insieme — Giochi e socialità alla Mistica',description:'Spazio ricreativo documentato da Turismo Roma con giochi, area picnic e attività all’aperto, distinto dal futuro parco pubblico unitario della Mistica.',website:'https://www.turismoroma.it/it/luoghi/parco-tutti-insieme-parco-della-mistica',phone:'3669574004',operationalAddress:'Via della Tenuta della Mistica, Roma · ingresso da confermare',territoryBasis:'Roma Est · Parco Tutti Insieme, nell’area della Mistica; non l’intera tenuta.',legalStatus:'Parco ricreativo · riferimento istituzionale Turismo Roma',fields:['Ville e parchi'],journey:'cultura',mode:'parchi',details:['Turismo Roma collega la realizzazione del parco all’Associazione Nazionale Italiana Cantanti e ai fondi della Partita del Cuore. Una notizia della Nazionale Cantanti del 2017 ne indicava la gestione diretta: è un riferimento storico, non una verifica della gestione attuale.','La scheda istituzionale descrive giochi, picnic con gazebo e barbecue, minigolf e biolago. Per organizzare una festa all’aperto chiedi al gestore disponibilità e condizioni di prenotazione o noleggio dei gazebo e delle postazioni barbecue: tariffe, dotazioni, uso della brace e regole non sono confermati in questa scheda. Non sono confermati fontane o giochi d’acqua attivi.','La fonte presenta una finalità inclusiva e attrezzature accessibili: conferma oggi ingressi, percorsi, bagni, attrezzature utilizzabili e assistenza necessaria. Le attività o strutture indicate in realizzazione non sono presentate come completate.'],sources:[{url:'https://www.turismoroma.it/it/luoghi/parco-tutti-insieme-parco-della-mistica',label:'Turismo Roma · Parco Tutti Insieme',checkedAt:checked},{url:'https://www.nazionalecantanti.it/2017/05/30/la-partita-del-cuore/',label:'Nazionale Italiana Cantanti · Notizia storica del 30 maggio 2017',checkedAt:checked}]},
    {id:'social-museo-casal-pazzi',name:'Museo di Casal de’ Pazzi — Scoprire la preistoria a Roma Est',description:'Museo civico dedicato alle testimonianze preistoriche dell’area di Casal de’ Pazzi, per una visita culturale nel territorio.',website:'https://www.museiincomuneroma.it/it/orari-indirizzi/museo-di-casal-de-pazzi',phone:'060608',email:'info@museocasaldepazzi.it',operationalAddress:'Via Egidio Galbani 6, Roma',territoryBasis:'Roma Est · Casal de’ Pazzi. L’indirizzo è quello pubblicato nel portale Musei in Comune.',legalStatus:'Museo civico · riferimento istituzionale Musei in Comune',fields:['Musei e monumenti'],journey:'cultura',mode:'musei',details:['La fonte indica prenotazione obbligatoria tramite 060608. Il numero è un servizio informativo e di prenotazione, non il recapito esclusivo del museo.','Consulta orari, avvisi, biglietti ed eventuali attività guidate sul sito prima di recarti in sede. Non viene presentata una visita di gruppo organizzata da COINSIEME.','Per accessibilità, servizi igienici, necessità sensoriali o cognitive e accompagnamento chiedi informazioni specifiche al museo. Non si presume l’adeguatezza di tutti i servizi.']},
    {id:'social-mausoleo-elena',name:'Mausoleo di Sant’Elena e Antiquarium — Via Casilina',description:'Monumento e spazio museale lungo la Casilina, per conoscere il patrimonio archeologico di Roma Est.',website:'https://soprintendenzaspecialeroma.it/luoghi/mausoleo-di-santelena/',operationalAddress:'Via Casilina 641, Roma',territoryBasis:'Roma Est · area Casilina / Tor Pignattara; nessun accesso automatico alle aree vicine presunto.',legalStatus:'Luogo della cultura · fonte Soprintendenza Speciale di Roma',fields:['Musei e monumenti'],journey:'cultura',mode:'musei',details:['La fonte istituzionale pubblica il calendario e rinvia al gestore della bigliettazione. Verifica apertura, prenotazione, tariffa ed eventuale visita guidata direttamente tramite i collegamenti ufficiali.','Il Mausoleo e l’Antiquarium non coincidono con la visita alle catacombe: condizioni e percorsi possono essere diversi. Non viene attribuito lo stesso biglietto o la stessa accessibilità a tutte le aree.','La fonte istituzionale segnala accessibilità: conferma le condizioni del percorso desiderato, gli ausili necessari e i servizi disponibili per le tue esigenze.']},
    {id:'social-villa-gordiani',name:'Villa dei Gordiani — Parco e patrimonio archeologico',description:'Parco lungo la Prenestina con testimonianze archeologiche, per passeggiate e conoscenza del territorio.',website:'https://www.turismoroma.it/it/luoghi/villa-dei-gordiani',operationalAddress:'Via Rovigno d’Istria / via Prenestina, Roma',territoryBasis:'Roma Est · area Prenestina. Il parco si sviluppa su due lati della strada; scegliere l’accesso appropriato.',legalStatus:'Parco e sito archeologico · fonte Turismo Roma',fields:['Ville e parchi'],journey:'cultura',mode:'parchi',details:['La presenza del parco non implica che i singoli monumenti siano visitabili all’interno o che siano disponibili visite guidate. Consulta la fonte ufficiale e gli eventuali avvisi prima di organizzare la visita.','Ingresso utilizzabile, fondo dei percorsi, attraversamenti stradali, panchine, bagni e accessibilità per ausili non verificati in questa ricognizione. Non viene dichiarata apertura in tempo reale.']},
    {id:'social-villa-de-sanctis',name:'Villa De Sanctis — Parco Casilino-Labicano',description:'Area verde di Roma Est, come luogo per passeggiare e trascorrere tempo all’aperto.',website:'https://www.turismoroma.it/it/luoghi/villa-de-sanctis-%E2%80%93-parco-casilino-labicano',operationalAddress:'Via dei Gordiani 5, Roma · riferimento pubblicato da Turismo Roma',territoryBasis:'Roma Est · area Casilino-Labicano. Verificare l’ingresso adatto al percorso desiderato.',legalStatus:'Parco urbano · fonte Turismo Roma',fields:['Ville e parchi'],journey:'cultura',mode:'parchi',details:['Questa scheda riguarda il parco, non un’iscrizione alla polisportiva né l’accesso automatico al vicino Mausoleo di Sant’Elena, documentato separatamente. Attività organizzate e visite guidate vanno verificate con i promotori.','Orari e chiusure temporanee, percorsi senza gradini, condizioni del fondo, servizi igienici e assistenza non confermati. La presenza di un’area verde non garantisce accessibilità universale.']},
    {id:'social-ballo-flabart',name:'FlaBArt Artechedanza — Ballo e danza a Centocelle',description:'Associazione culturale e sportiva che presenta corsi di ballo e danza presso il circolo U.S. Centocelle.',website:'https://flabart.wixsite.com/flabart',phone:'3481158797',email:null,operationalAddress:'Presso U.S. Centocelle, viale della Primavera 64, Roma',neighborhood:'Centocelle',territoryBasis:'Sede a Centocelle dichiarata sul sito dell’associazione; Municipio non attestato in questa scheda.',legalStatus:'Associazione culturale e sportiva secondo il sito; iscrizioni a registri non verificate.',links:[{url:'https://www.facebook.com/flabartartechedanzaacsdroma/',label:'Pagina Facebook indicata dal sito · Contatti e aggiornamenti da verificare'}],fields:['Ballo e danza'],journey:'cultura',mode:'ballo',sources:[{url:'https://flabart.wixsite.com/flabart',label:'FlaBArt · telefono e sito ricontrollati il 13/11/2026; email esclusa dopo mancato recapito',checkedAt:'2026-11-13'}],details:['La casella email precedentemente pubblicata ha prodotto una notifica di mancata consegna il 13 novembre 2026 (utente sconosciuto): non viene proposta come recapito utilizzabile. Non è stata individuata una email alternativa verificata. Il telefono e il sito restano riferimenti tratti da fonti pubbliche, non confermati direttamente.','Il sito descrive danza classica e moderna, swing, salsa, bachata, balli di gruppo e social dance. Sono attività dichiarate, non corsi o serate attualmente confermati.','Contatta l’associazione per sapere quali corsi siano attivi, destinatari, livello iniziale, possibilità di partecipare senza partner, lezioni di prova, tessera, costi ed eventuale documentazione richiesta. La fonte non indica una stagione di corso aggiornata.','Accessibilità fisica della sala e dei servizi, attività adattate e assistenza per persone con disabilità non documentate. Non si tratta di una prestazione sanitaria o riabilitativa.']},
    {id:'social-ballo-swinginup',name:'Swingin’ up — Boogie Woogie e Lindy Hop a Centocelle',description:'Scuola che pubblica corsi di ballo swing presso GAD Dance Studio, nella sede di Centocelle.',website:'https://www.swinginup.it/wp/portfolio/roma/',operationalAddress:'Presso GAD Dance Studio, via Tor de’ Schiavi 222, Roma',neighborhood:'Centocelle',territoryBasis:'Sede Centocelle indicata dalla scuola; non si attribuiscono a questa sede le attività delle altre sedi di Roma.',legalStatus:'Scuola di ballo secondo il sito; forma giuridica e iscrizioni a registri non verificate.',fields:['Ballo e danza'],journey:'cultura',mode:'ballo',details:['La pagina della sede Roma presenta Boogie Woogie e Lindy Hop a Centocelle. L’orario pubblicato non riporta una stagione aggiornata: corsi, livelli e calendario devono essere riconfermati.','Per informazioni usa il sito ufficiale e la sua pagina Contatti. Chiedi età e livello richiesti, ammissione di principianti, partecipazione senza partner, eventuali prove, quote e tessere. Non sono indicati prezzi o posti disponibili.','Accessibilità fisica e possibilità di percorsi adattati non verificate. Il ballo è presentato come attività ricreativa, non come trattamento sanitario o riabilitativo.']},
    {id:'viaggio-arezzo-20261129',name:'Arezzo e Villaggio Tirolese — 29 novembre 2026',description:'Gita organizzata in pullman da Roma, con rientro in giornata.',website:'https://crosslands.eu/prodotto/arezzo-villaggio-tirolese/',phone:'3493541864',fields:['Gite e viaggi da Roma'],journey:'turismo',mode:'gite',trip:{start:'2026-11-29',end:'2026-11-29',duration:'1 giorno',organizer:'Cross Lands · organizzatore indicato nel programma',departure:'Roma: PalaEur 7:15, Anagnina 7:30, Rebibbia 7:50; rientro indicativo 21:30.',price:'59 € a persona; formula con pranzo 84 €. Prezzi pubblicati, non preventivo aggiornato.',included:'Pullman A/R, accompagnatrice e visita guidata. Nella formula base pranzo escluso; extra e ingressi indicati nel programma non compresi.',accessibility:'Accessibilità di pullman e percorso non documentata: confermare gradini, distanze, servizi e necessità di assistenza prima di prenotare.'},details:['Chiedi conferma di partenza, posti, quota finale, condizioni di annullamento ed eventuali coperture assicurative direttamente all’organizzatore tramite il programma ufficiale o il telefono pubblicato.']},
    {id:'viaggio-salerno-20261212',name:'Salerno, Luci d’Artista e Agropoli — 12–13 dicembre 2026',description:'Weekend organizzato da Roma in pullman, con pernottamento e accompagnatrice.',website:'https://crosslands.eu/prodotto/salerno-in-luceweekend-tra-le-luci-dartista/',phone:'3493541864',fields:['Gite e viaggi da Roma'],journey:'turismo',mode:'soggiorni',trip:{start:'2026-12-12',end:'2026-12-13',duration:'2 giorni / 1 notte',organizer:'Cross Lands · organizzatore indicato nel programma',departure:'Roma, ore 8:30 del sabato; punto di ritrovo da confermare. Rientro domenica.',price:'190 € a persona pubblicati; quota finale ed eventuali supplementi da confermare.',included:'Pullman A/R, hotel 3 stelle zona Paestum, accompagnatrice, visite guidate a Salerno e Agropoli, pasti elencati nel programma. Cena del sabato, bevande extra e spese personali escluse.',accessibility:'Accessibilità di bus, hotel e percorsi non documentata. Il programma comprende visite a piedi: chiedere condizioni adeguate alle proprie esigenze.'},details:['Contatta l’organizzatore dal programma ufficiale o al telefono per confermare disponibilità, camera, supplementi, assicurazione e condizioni contrattuali. Non si riprende la formula promozionale “tutto incluso”: la pagina elenca alcune esclusioni.']},
    {id:'viaggio-perugia-20261115',name:'Perugia, Eurochocolate — 15 novembre 2026',description:'Gita di gruppo in pullman da Roma con visita guidata e accompagnatore.',website:'https://www.playviaggi.com/gite/eurochocolate-2026-perugia-viaggi-di-gruppo',phone:'0621117951',fields:['Gite e viaggi da Roma'],journey:'turismo',mode:'gite',trip:{start:'2026-11-15',end:'2026-11-15',duration:'1 giorno',organizer:'Play Group S.R.L. · marchio Play Viaggi',departure:'Roma: Piazzale dei Partigiani 6:45, Piazza San Giovanni Bosco 7:10, Salaria 7:40. Orari modificabili dall’organizzatore.',price:'39 € a persona, prezzo online pubblicato. Non è il costo complessivo: sono indicati ulteriori oneri.',included:'Bus A/R, guida e accompagnatore, auricolari. Esclusi pranzo, mance 2 €, iscrizione 15 € o tessera giornaliera 2 € per non iscritti; possibili altri supplementi nel programma.',accessibility:'Accessibilità non verificata: la visita prevede passeggiate nel centro storico. Confermare bus, distanze, dislivelli e supporto necessario.'},details:['Prenotazione e informazioni esclusivamente sul sito dell’organizzatore o al recapito pubblicato. Conferma quota complessiva, posti, fermata e condizioni prima di pagare.']},
    {id:'viaggio-gubbio-arezzo-20261212',name:'Gubbio e Arezzo, weekend natalizio — 12–13 dicembre 2026',description:'Viaggio di gruppo da Roma con una notte in hotel. Il gestore segnala limiti per chi ha difficoltà motorie.',website:'https://www.playviaggi.com/gite/weekend-natalizio-tra-gubbio-e-arezzo',phone:'0621117951',fields:['Gite e viaggi da Roma'],journey:'turismo',mode:'soggiorni',trip:{start:'2026-12-12',end:'2026-12-13',duration:'2 giorni / 1 notte',organizer:'Play Group S.R.L. · marchio Play Viaggi',departure:'Roma: Piazza San Giovanni Bosco 6:45, Piazzale dei Partigiani 7:15, Salaria–Settebagni 7:40. Orari da riconfermare.',price:'220 € a persona, prezzo online pubblicato; supplementi e quota finale da confermare.',included:'Pullman, hotel 4 stelle a Città di Castello, mezza pensione, visite guidate e accompagnatore. Esclusi pranzi, eventuale tassa di soggiorno, mance 4 €, iscrizione 15 € per non iscritti e ulteriori extra specificati nel programma.',accessibility:'Il gestore dichiara il tour non adatto a persone con difficoltà motorie, per gli spostamenti e i gradini del pullman. Non classificato come turismo senza barriere.'},details:['Verifica direttamente disponibilità, condizioni economiche e penali tramite la pagina ufficiale o il telefono. L’accompagnatore del gruppo non equivale a un assistente personale.']},
    {id:'social-volontariato-cri',name:'Croce Rossa Italiana — Come diventare volontario',description:'Percorso per offrire tempo e competenze nelle attività della Croce Rossa, rivolgendosi ai canali ufficiali e al comitato competente.',website:'https://cri.it/cosa-facciamo/volontariato/',fields:['Volontariato e solidarietà'],groups:['volontariato'],journey:'solidarieta',details:['La pagina ufficiale rimanda al portale Gaia per diventare volontario. Contatta il comitato di interesse per conoscere percorsi di ingresso, formazione e attività effettivamente disponibili.','Non tutte le attività sono sanitarie e l’adesione non abilita automaticamente al soccorso. Requisiti, impegno, eventuali quote e condizioni vanno verificati direttamente; non sono indicati corsi o posti attualmente disponibili.']},
    {id:'social-volontariato-protezione-civile',name:'Protezione civile — Orientamento al volontariato organizzato',description:'Informazioni istituzionali per scegliere un’organizzazione riconosciuta e chiedere come partecipare al volontariato di protezione civile.',website:'https://volontariato.protezionecivile.gov.it/it/diventa-volontario/',fields:['Volontariato e solidarietà'],groups:['volontariato'],journey:'solidarieta',details:['Il Dipartimento indica di iscriversi a un’organizzazione appartenente all’Elenco nazionale, che comprende gli elenchi centrale e territoriali. La fonte collega gli elenchi per individuare l’organizzazione da contattare.','Chiedi al referente requisiti, formazione, attività e disponibilità nel territorio. Non si tratta di un arruolamento diretto presso il Dipartimento; non intervenire autonomamente in emergenza. Non sono documentati posti o corsi aperti nella tua zona.']},
    {id:'social-volontariato-caritas',name:'Caritas Roma — Offrire il proprio tempo',description:'Orientamento al volontariato nei servizi e nei percorsi solidali promossi dalla Caritas diocesana di Roma.',website:'https://www.caritasroma.it/cosa-puoi-fare/aiutaci-come-volontario/',phone:'0688815150',fields:['Volontariato e solidarietà'],groups:['volontariato'],journey:'solidarieta',details:['La fonte ufficiale presenta percorsi formativi e di orientamento e indica il numero 06 88815150 per chi desidera diventare volontario.','Contatta Caritas per conoscere opportunità attuali, sedi, colloqui, formazione e impegno richiesto. Non viene attribuita una sede nel Municipio V né garantita l’assegnazione a un servizio.']},
    {id:'social-volontariato-santegidio',name:'Comunità di Sant’Egidio — Informarsi sul volontariato',description:'Riferimento ufficiale per chiedere come offrire il proprio tempo nelle attività solidali della Comunità.',website:'https://www.santegidio.org/pageID/30016/langID/it/CONTATTI.html',fields:['Volontariato e solidarietà'],groups:['volontariato'],journey:'solidarieta',details:['La pagina ufficiale dei contatti rimanda al percorso “Offri il tuo tempo - Volontariato”. Rivolgiti direttamente alla Comunità per concordare attività e modalità di partecipazione a Roma.','Attività disponibili, referenti locali, requisiti, formazione e impegno non sono confermati da questa ricognizione. La pagina dedicata al volontariato non è risultata consultabile durante il controllo: viene mantenuto il riferimento ai contatti ufficiali, non presentato come iscrizione già disponibile.']},
    {id:'social-meetup',name:'Meetup — Gruppi ed eventi per interessi condivisi',description:'Piattaforma per cercare gruppi ed eventi e conoscere persone attraverso interessi comuni.',website:'https://www.meetup.com/it-IT/about/',fields:['App e piattaforme per amicizie'],journey:'amicizie',mode:'app',details:['Cerca la città e un interesse sul sito ufficiale; controlla chi organizza, data, luogo e condizioni prima di aderire.','La presenza di una piattaforma non garantisce eventi a Roma Est. Costi, eventuali abbonamenti, requisiti di età e accessibilità dell’attività vanno verificati sul servizio.']},
    {id:'social-tablo',name:'Tablo — Tavolate per conoscere nuove persone',description:'App che propone incontri conviviali attraverso tavoli e interessi condivisi.',website:'https://www.tabloapp.com/it',fields:['App e piattaforme per amicizie'],journey:'amicizie',mode:'app',details:['Dal sito ufficiale puoi raggiungere gli store e consultare come funziona il servizio. Verifica le iniziative effettivamente presenti nella tua città.','Controlla costi del locale, eventuali condizioni dell’app, requisiti di età e modalità di partecipazione. Accessibilità del locale e assistenza personale non sono garantite da questa scheda.']},
    {id:'social-bumble-bff',name:'Bumble BFF — Modalità dedicata alle amicizie',description:'Modalità per cercare nuove amicizie, distinta dagli appuntamenti sentimentali.',website:'https://support.bumble.com/hc/it/articles/31890526572829-Passare-alla-modalit%C3%A0-BFF',fields:['App e piattaforme per amicizie'],journey:'amicizie',mode:'app',details:['La guida ufficiale distingue le versioni disponibili nei diversi Paesi. Per gli utenti fuori da Stati Uniti, Canada e Messico descrive la modalità BFF nell’app Bumble. Consulta la guida aggiornata prima di registrarti.','Disponibilità di persone nella propria zona, costi, requisiti di età e accessibilità digitale non verificati. Non confondere BFF con la modalità Date; prima di cambiare modalità leggi le conseguenze sui collegamenti esistenti.']},
    {id:'social-turismo-accessibile',name:'Italia.it — Orientamento al turismo accessibile',description:'Risorsa informativa nazionale per conoscere guide e strumenti di pianificazione del turismo accessibile. Non è un’offerta di viaggio né un servizio di accompagnamento.',website:'https://www.italia.it/it/italia/cosa-fare/turismo-accessibile',fields:['Turismo senza barriere'],journey:'turismo',mode:'senza-barriere',territoryBasis:'Informazioni sulle destinazioni italiane; consultazione online.',sources:[{url:'https://www.italia.it/it/italia/cosa-fare/turismo-accessibile',label:'Italia.it · turismo accessibile',checkedAt:'2026-12-17'}],details:['Le informazioni sui servizi e sulle strutture vanno confrontate con le proprie esigenze, anche contattando direttamente il gestore.','Prima di prenotare chiedi dettagli su trasporto, percorso senza gradini, ascensore, bagno e camera, accessibilità sensoriale e cognitiva, ausili e assistenza eventualmente necessaria. Verifica misure, condizioni, costi e data delle informazioni: un’etichetta “accessibile” non garantisce l’adeguatezza per ogni persona.']},
    {id:'social-handy-superabile',name:'Handy Superabile — Strutture e informazioni di accessibilità',description:'Repertorio dell’associazione per cercare alloggi, stabilimenti balneari e luoghi da visitare. Il portale presenta informazioni di accessibilità e visite virtuali; non attesta qui camere o viaggi disponibili.',website:'https://www.handysuperabile.org/',fields:['Turismo senza barriere'],journey:'turismo',mode:'senza-barriere',legalStatus:'Associazione · repertorio informativo sul turismo accessibile',territoryBasis:'Strutture in diverse destinazioni, da cercare sul portale esterno.',sources:[{url:'https://www.handysuperabile.org/',label:'Handy Superabile · portale ufficiale',checkedAt:'2026-12-17'}],details:['Usa la ricerca del portale per scegliere destinazione e tipologia di struttura, poi confronta le informazioni con il gestore.','Verifica data dei rilievi, misure dei passaggi, bagno e camera, trasporto, ausili e assistenza effettivamente disponibili. Tariffe, eventuali costi aggiuntivi e posti richiedono conferma diretta. Non è una proposta di pacchetto acquistabile su COINSIEME.']},
    {id:'social-village-for-all',name:'Village for All — Ospitalità accessibile e servizi',description:'Portale privato con ricerca di strutture, destinazioni, ausili e servizi per le vacanze. Consente di confrontare caratteristiche dichiarate; disponibilità e adeguatezza personale vanno confermate.',website:'https://www.villageforall.net/',fields:['Turismo senza barriere'],journey:'turismo',mode:'senza-barriere',legalStatus:'Portale privato di ospitalità accessibile',territoryBasis:'Destinazioni e strutture presentate dal portale; comprende guide su Italia e Croazia.',sources:[{url:'https://www.villageforall.net/',label:'Village for All · portale ufficiale',checkedAt:'2026-12-17'}],details:['Sul sito esterno puoi cercare caratteristiche come bagno attrezzato, sollevatore piscina, transfer attrezzato e servizi per vista o udito. La presenza di un filtro non prova che ogni struttura offra quel servizio.','Prima di prenotare chiedi conferma scritta delle dotazioni per le tue esigenze, dei costi complessivi, degli eventuali supplementi e delle condizioni. Non sono verificate qui disponibilità in tempo reale, tariffe o pacchetti di viaggio.']}
  ].map(withParkSports).map(r=>({...r,categories:['socialita'],groups:r.groups||[],municipalities:r.municipalities||[],neighborhood:r.neighborhood||null,legalStatus:r.legalStatus||(r.trip?'Viaggio privato organizzato a pagamento':r.journey==='turismo'?'Portale informativo nazionale':r.journey==='solidarieta'?'Orientamento al volontariato tramite l’ente':'Piattaforma digitale esterna'),territoryBasis:r.territoryBasis||(r.trip?'Partenza da Roma documentata nel programma; nessuna sede o fermata nel Municipio V presunta.':'Risorsa online: non equivale a una sede o a un’attività verificata nei Municipi di Roma Est.'),sources:r.sources||[{url:r.website,label:r.name+' · fonte ufficiale',checkedAt:checked}],caution:'COINSIEME segnala a scopo informativo: nessuna partnership, iscrizione o prenotazione gestita dalla Fondazione. Nessun profilo, annuncio o recensione viene raccolto nello Sportello.'}));
  function localDay(){const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');}
  function tripStatus(r,today=localDay()){
    if(!r.trip)return '';
    if(r.trip.end<today)return 'Data trascorsa: questa partenza non è presentata come prenotabile.';
    if(r.trip.start<today)return 'Viaggio già iniziato: questa partenza non è presentata come prenotabile.';
    return 'Programma pubblicato: conferma della partenza e disponibilità dei posti da chiedere all’organizzatore.';
  }
  // Ricognizione 15 dicembre 2026. Le zone senza una scheda non generano risultati.
  const localAreas = ["Pigneto", "Prenestino Labicano", "Tor Pignattara", "Certosa", "Quadraro Vecchio", "Nuova Gordiani", "Villa Gordiani", "Tor de’ Schiavi", "Villini Santa Maria", "Villa De Sanctis", "Centocelle", "Collatino", "Prampolini", "Casale Rosso", "Quarticciolo", "Alessandrino", "Tor Sapienza", "Tor Tre Teste", "Longoni Maggiolino", "La Rustica", "Casale Caletto", "Torre Maura", "Giardinetti", "Torre Angela", "Arcacci", "Colle Prenestino", "Torrenova", "Tor Bella Monaca", "Torre Gaia Due Torri", "Villaggio Breda", "Villa Verde", "Fontana Candida", "Borghesiana", "Belvedere", "Valle Fiorita", "Due Leoni", "Grotte Celoni", "Valle Borghesiana", "Prato Fiorito", "Nuova Ponte di Nona", "Colle degli Abeti", "Villaggio Falcone", "Colle del Sole Tavernelle", "Rocca Cencia", "Villaggio Prenestino", "Castelverde", "Lunghezza", "Fosso San Giuliano", "Osteria dell’Osa Valle Castiglione", "Corcolle", "San Vittorino", "Finocchio", "Pantano Borghese", "Torre Jacova", "Colle Mattia", "Carcaricola", "Tor Vergata", "Colle Monfortani", "Appio San Giovanni", "Appio Latino", "Tuscolano San Giovanni", "Casilina Vecchia", "Alberone", "Furio Camillo", "Colli Albani", "Arco di Travertino", "Tuscolano Lais", "Tor Fiscale", "Quadraro", "Cecafumo", "Appio Claudio", "Lamaro Cinecittà", "Don Bosco", "Torre Spaccata", "Cinecittà Est", "Osteria del Curato", "Villaggio Appio", "Capannelle", "Statuario", "Quarto Miglio", "Gregna Sant’Andrea", "Tor di Mezzavia", "Romanina", "Campo Romano", "Morena", "Centroni", "Nuova Tor Vergata", "Ponte Linari Barcaccia", "Vermicino", "Valle Marciana"];
  const civicDirectory = [
  [
    "cdq-tor-pignattara",
    "V",
    "Tor Pignattara",
    "Comitato di quartiere Tor Pignattara",
    "stampa.cdqtorpignattara@gmail.com",
    "https://ilovetorpigna.it/il-comitato/il-network/"
  ],
  [
    "albo-16",
    "VI",
    "Villaggio Prenestino",
    "Associazione CdQ Villaggio Prenestino",
    "associazione@villaggioprenestino.it",
    "https://villaggioprenestino.it/contatti/"
  ],
  [
    "cdq-colle-prenestino",
    "VI",
    "Colle Prenestino",
    "Comitato di quartiere Colle Prenestino",
    "cdqcolleprenestino@gmail.com",
    "https://colleprenestino.it/il-comitato"
  ],
  [
    "cdq-castelverde",
    "VI",
    "Castelverde",
    "Comitato di quartiere Castelverde",
    "cdqcastelverderoma@gmail.com",
    "https://cdqcastelverde.it/"
  ],
  [
    "cdq-colle-degli-abeti",
    "VI",
    "Colle degli Abeti",
    "Comitato di quartiere CATT Colle degli Abeti",
    "",
    "https://colledegliabeticatt.altervista.org/contatti/"
  ],
  [
    "cdq-appio-alberone",
    "VII",
    "Appio Alberone",
    "Comitato di quartiere Appio Alberone",
    "cdqappioalberone@gmail.com",
    "municipale"
  ],
  [
    "cdq-appio-claudio",
    "VII",
    "Appio Claudio",
    "Comitato di quartiere Appio Claudio - Tuscolana",
    "cdqappioclaudiotuscolana@gmail.com",
    "municipale"
  ],
  [
    "cdq-arco-di-travertino",
    "VII",
    "Arco di Travertino",
    "Comitato di quartiere Arco di Travertino",
    "comitatoarcoditravertino.rm@gmail.com",
    "municipale"
  ],
  [
    "cdq-campo-romano",
    "VII",
    "Campo Romano",
    "Comitato di quartiere Campo Romano - Casalotto",
    "cdqcamporomano@gmail.com",
    "municipale"
  ],
  [
    "cdq-cavalieri-del-lavoro",
    "VII",
    "Cavalieri del Lavoro",
    "Comitato di quartiere Cavalieri del Lavoro",
    "cavalieridellavoro.cdq@gmail.com",
    "municipale"
  ],
  [
    "cdq-centroni",
    "VII",
    "Centroni",
    "Comitato di quartiere Centroni - Villa Senni - Valle Marciana",
    "cdq@centronisennimarciana.it",
    "municipale"
  ],
  [
    "cdq-cinecitta-est",
    "VII",
    "Cinecittà Est",
    "Comitato di quartiere Cinecittà Est",
    "comitatodiquartiere.cinest@gmail.com",
    "municipale"
  ],
  [
    "cdq-don-bosco",
    "VII",
    "Don Bosco",
    "Comitato di quartiere Don Bosco",
    "comitatodonboscoviimunicipio@gmail.com",
    "municipale"
  ],
  [
    "cdq-gregna-sant-andrea",
    "VII",
    "Gregna Sant'Andrea",
    "Comitato di quartiere Gregna Sant'Andrea",
    "cdqgregnasantandrea@gmail.com",
    "municipale"
  ],
  [
    "cdq-ina-cecafumo",
    "VII",
    "INA Cecafumo",
    "Comitato di quartiere INA Cecafumo",
    "inacecafumocomitato@libero.it",
    "municipale"
  ],
  [
    "cdq-la-romanina",
    "VII",
    "La Romanina",
    "Comitato di quartiere La Romanina",
    "cdqlaromanina@pec.it",
    "municipale"
  ],
  [
    "cdq-morena",
    "VII",
    "Morena",
    "Comitato di quartiere Morena",
    "cdqmorena@cdqmorena.it",
    "municipale"
  ],
  [
    "cdq-nuova-tor-vergata",
    "VII",
    "Nuova Tor Vergata",
    "Comitato di quartiere Nuova Tor Vergata",
    "nuovatorvergata@gmail.com",
    "municipale"
  ],
  [
    "cdq-osteria-del-curato",
    "VII",
    "Osteria del Curato",
    "Comitato di quartiere Osteria del Curato",
    "",
    "municipale"
  ],
  [
    "cdq-piscine-di-torre-spaccata",
    "VII",
    "Piscine di Torre Spaccata",
    "Comitato di quartiere Piscine di Torre Spaccata",
    "cquartierepts@gmail.com",
    "municipale"
  ],
  [
    "cdq-quadraro",
    "VII",
    "Quadraro",
    "Comitato di quartiere Quadraro",
    "comitatodiquartierequadraro@gmail.com",
    "municipale"
  ],
  [
    "cdq-quarto-miglio",
    "VII",
    "Quarto Miglio",
    "Comitato di quartiere Quarto Miglio - Appia Pignatelli",
    "cdqquartomiglio@pec.it",
    "municipale"
  ],
  [
    "cdq-statuario",
    "VII",
    "Statuario",
    "Comitato di quartiere Statuario / Capannelle",
    "comitato.statuariocapannelle@gmail.com",
    "municipale"
  ],
  [
    "cdq-tor-di-mezzavia",
    "VII",
    "Tor di Mezzavia",
    "Comitato di quartiere Tor di Mezzavia",
    "cdqtordimezzavia@gmail.com",
    "municipale"
  ],
  [
    "cdq-tribuni-consoli",
    "VII",
    "Tribuni Consoli",
    "Comitato di quartiere Tribuni – Consoli",
    "tribuniconsoli@gmail.com",
    "municipale"
  ],
  [
    "cdq-tuscolano-lais",
    "VII",
    "Tuscolano Lais",
    "Comitato di quartiere Tuscolano – Lais",
    "cdqtuscolanolais@gmail.com",
    "municipale"
  ],
  [
    "cdq-tuscolano-villa-fiorelli",
    "VII",
    "Tuscolano Villa Fiorelli",
    "Comitato di quartiere Tuscolano – Villa Fiorelli",
    "consdircdq@gmail.com",
    "municipale"
  ],
  [
    "cdq-vermicino",
    "VII",
    "Vermicino",
    "Comitato di quartiere Vermicino",
    "comitatodiquartierevermicino@gmail.com",
    "municipale"
  ],
  [
    "cdq-villaggio-appio",
    "VII",
    "Villaggio Appio",
    "Comitato di quartiere Villaggio Appio",
    "info@villaggioappio.it",
    "municipale"
  ],
  [
    "albo-58",
    "VII",
    "Mura Latine",
    "Comitato di quartiere Mura Latine",
    "comitato.muralatine@gmail.com",
    "https://www.muralatine.it/contatti/"
  ]
];
  // CSAQ VI e VII: ricognizione istituzionale 21 dicembre 2026.
  // Non confondere recapiti degli uffici municipali con quelli delle singole sedi.
  const csaqTerritoriali=[
    ["VI","ai-pini","Ai Pini","Via Vico Viganò 10","Ai Pini APS"],
    ["VI","aristide-staroccia","Aristide Staroccia","Via Avella 31","Aristide Staroccia APS"],
    ["VI","borghesiana","Borghesiana","Via Antonio Puccinelli 11","Centro Anziani Borghesiana APS"],
    ["VI","corcolle","Corcolle","Via Frontone 239","Centro Anziani Corcolle APS"],
    ["VI","giardinetti","Giardinetti","Via Casilina 1312","Centro Sociale Anziani Nuova Età Aneta Giardinetti APS"],
    ["VI","giovanni-xxiii","Giovanni XXIII","Via di Torrenova 160/A","Centro Anziani Giovanni XXIII APS"],
    ["VI","nuova-ponte-di-nona","Nuova Ponte di Nona","Via Raoul Chiodelli 246","Centro Anziani Nuova Ponte di Nona APS"],
    ["VI","pierino-emili","Pierino Emili","Via Bompietro 16","Amici di Pierino APS"],
    ["VI","san-vittorino","San Vittorino","Via di San Vittorino 305","San Vittorino APS"],
    ["VI","torrenova-tor-vergata","Torrenova Tor Vergata","Via della Tenuta di Torrenova 124/126","Torrenova-Tor Vergata APS"],
    ["VI","villaggio-breda","Villaggio Breda","Via Grotte Celoni 27","Villaggio Breda APS"],
    ["VII","villa-lais","Villa Lais","Via G. Cagliero 20","Associazione Viviamo la Vita APS","067851951"],
    ["VII","san-giovanni","San Giovanni","Via La Spezia 30","San Giovanni APS","0677206030"],
    ["VII","via-iberia","Via Iberia","Via Iberia 71","Iberiasettantuno APS","067000540"],
    ["VII","villa-fiorelli","Villa Fiorelli","Piazza di Villa Fiorelli 15","Villa Fiorelli APS","0670304645"],
    ["VII","largo-spartaco","Largo Spartaco","Largo Spartaco 13","Largo Spartaco APS","0676961602"],
    ["VII","cinecitta-est","Cinecittà Est","Largo Zappalà 2","Centro Anziani Cinecittà Est APS","067223535"],
    ["VII","iv-miglio","IV Miglio","Via di Quarto Miglio 39","IV Miglio APS","067188054"],
    ["VII","centroni","Centroni","Via del Fosso di Sant’Andrea 81","Centroni APS","0679819625"],
    ["VII","romanina","Romanina","Via Gregoracci 140","Romanina APS","067230618"],
    ["VII","morena","Morena","Via Stazione di Ciampino 31","Morenamici APS","0679819987"],
    ["VII","torre-spaccata","Torre Spaccata","Via di Torre Spaccata 157","Centro Anziani Luigi Petroselli-Torre Spaccata APS"],
    ["VII","via-siderno","Via Siderno","Via Siderno 1/3","Terzo Millennio APS"],
    ["VII","villa-lazzaroni","Villa Lazzaroni","Via Appia Nuova 522/A","Oasi APS"],
    ["VII","la-torretta","La Torretta","Piazza dei Consoli 1","La Torretta APS"]
  ].map(([m,slug,n,address,gestore,phone])=>({
    id:'csaq-'+m.toLowerCase()+'-'+slug,name:'CSAQ '+n,groups:['csaq'],
    legalAddress:null,operationalAddress:address+', Roma',seatMunicipio:m,
    municipalities:[m],neighborhood:null,
    territoryBasis:'Sede nel Municipio '+m+' indicata nell’elenco capitolino',
    fields:['Socialità e partecipazione'],
    description:'Casa sociale delle persone anziane e del quartiere. Gestore riportato da Roma Capitale: '+gestore+'.',
    legalStatus:'Centro municipale; iscrizione RUNTS del gestore non verificata',
    runts:null,website:null,email:null,phone:phone||null,
    sources:[
      {url:'https://www.comune.roma.it/web/it/scheda-servizi.page?contentId=INF36003&pagina=5',label:'Roma Capitale · elenco CSAQ, sede e gestore',checkedAt:'2026-12-21'},
      ...(phone?[{url:'https://www.comune.roma.it/web/it/municipio-vii-uffici-e-contatti.page?contentId=UFF24175',label:'Municipio VII · telefono pubblicato, da riconfermare',checkedAt:'2026-12-21'}]:[])
    ],
    links:[{label:'Ufficio municipale di riferimento (non recapito diretto del centro)',url:m==='VI'?'https://www.comune.roma.it/web/it/rubrica-uffici.page?mun=municipio_vi&pagina=5':'https://www.comune.roma.it/web/it/municipio-vii-uffici-e-contatti.page?contentId=UFF24175'}],
    caution:'Presenza e sede documentate dalla fonte istituzionale; orari, accessibilità, recapiti e operatività da riconfermare. Nessuna conferma diretta del gestore né partnership con COINSIEME attestata.'+(phone?'':' Recapito diretto non verificato.')
  }));
  function integrateDirectory(records){
    const map=new Map(records.map(r=>[r.id,r]));
    for(const r of csaqTerritoriali)if(!map.has(r.id))map.set(r.id,r);
    for(const [id,m,zone,name,email,ref] of civicDirectory){
      const existing=map.get(id);
      const municipal=ref==='municipale';
      const source={label:municipal?'Municipio VII · elenco dei comitati 2025–2026':'Sito della realtà territoriale',checkedAt:'2026-12-15',url:municipal?'https://www.comune.roma.it/web/it/attivita-progetto.page?contentId=PRG1506858':ref};
      const description=municipal?'Partecipazione alla vita di quartiere. Per informazioni sulle iniziative e su come partecipare, '+(email?'scrivi al comitato.':'consulta la voce Osteria del Curato nell’elenco del Municipio.'):'Per conoscere le iniziative locali e proporre attività consulta il sito del comitato.';
      const r=existing||{id,name,description,email,groups:[],fields:['Attivismo civico e partecipazione'],sources:[],journey:'quartiere',legalStatus:'Comitato di quartiere',territoryBasis:'Municipio '+m+' · '+zone,caution:'Verifica direttamente le prossime iniziative.'};
      map.set(id,{...r,civic:true,neighborhood:zone,aliases:id==='cdq-cinecitta-est'?'Cinest':'',groups:[...new Set([...r.groups,'comitati'])],sources:[source,...r.sources]});
      if(!existing)map.get(id).municipalities=[m];
    }
    const elena=map.get('social-mausoleo-elena');
    if(elena)map.set(elena.id,{...elena,municipalities:['V'],neighborhood:'Tor Pignattara'});
    return [...map.values()];
  }
  function inJourney(r,id,mode=''){
    if(!id||id==='tutte')return true;
    const fields=r.fields||[],g=r.groups||[];
    const activities=['ballo','palestre'].includes(r.mode)||fields.some(f=>/Attività culturali e artistiche|Sport e tempo libero|Sport e socialità/.test(f));
    const culture=activities||['musei','parchi','ristoro'].includes(r.mode);
    if(id==='amicizie')return mode==='social'?false:mode==='app'?r.mode==='app':mode==='territorio'?g.includes('csaq')||activities:r.journey==='amicizie'||g.includes('csaq')||activities;
    if(id==='centri')return g.includes('csaq');
    if(id==='sport')return mode==='libero'?r.outdoorSport===true:mode==='palestre'?r.mode==='palestre':mode==='organizzato'?fields.some(f=>/Sport e tempo libero|Sport e socialità/.test(f)):r.mode==='palestre'||r.outdoorSport===true||fields.some(f=>/Sport e tempo libero|Sport e socialità/.test(f));
    if(id==='parchi')return ['parchi','ristoro'].includes(r.mode);
    if(id==='ballo')return r.mode==='ballo';
    if(id==='cultura')return mode?culture&&(mode==='altre'?!['ballo','palestre','musei','parchi','ristoro'].includes(r.mode):r.mode===mode):r.mode==='musei'||(!['ballo','palestre','parchi','ristoro'].includes(r.mode)&&fields.includes('Attività culturali e artistiche'));
    if(id==='giochi')return r.journey==='giochi'&&(!mode||r.mode===mode);
    if(id==='turismo')return r.journey==='turismo'&&(!mode||r.mode===mode);
    if(id==='solidarieta')return g.includes('volontariato')||r.id==='social-cidp-italia';
    if(id==='quartiere')return g.includes('comitati')||fields.includes('Attivismo civico e partecipazione');
    if(id==='spazi')return fields.includes('Rigenerazione spazi urbani e cura del verde pubblico')||fields.includes('Orti urbani e agricoltura sociale');
    if(id==='reti')return g.includes('volontariato')||fields.includes('Reti di prossimità');
    if(id==='ascolto')return fields.includes('Ascolto e sostegno emotivo');
    return false;
  }
  function filter(records, options={}) {
    if(options.journey==='turismo')options={...options,municipio:'',neighborhood:'',field:'',group:''};
    const term=(options.name||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('it');
    return records.filter(r=>inJourney(r,options.journey,options.mode)&&(!(options.journey==='turismo'&&r.trip&&!options.past)||r.trip.start>=(options.today||localDay()))&&(!options.group||r.groups.includes(options.group))&&(!options.municipio||(options.journey==='quartiere'&&r.id==='albo-58'?options.municipio==='VII':r.municipalities.includes(options.municipio)))&&(!options.neighborhood||r.neighborhood===options.neighborhood||(options.journey==='quartiere'&&r.civic&&r.name.replaceAll(' – ',' ').replaceAll('’',"'").includes(options.neighborhood.replaceAll('’',"'"))))&&(!options.field||r.fields.includes(options.field))&&[r.name,r.description,...r.fields,...(r.mode==='musei'?[r.neighborhood,r.legalStatus,r.operationalAddress]:[]),...(options.journey==='quartiere'?[r.aliases,r.neighborhood]:[])].join(' ').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('it').includes(term)).sort((a,b)=>a.name.localeCompare(b.name,'it'));
  }
  function forCategories(records,ids){return records.filter(r=>(ids.includes('socialita')&&(journeys.some(j=>!['quartiere','solidarieta'].includes(j.id)&&inJourney(r,j.id))||inJourney(r,'solidarieta')||!neighborhoodRecord(r)))||(ids.includes('vicinato')&&neighborhoodRecord(r)));}
  if(typeof module==='object'&&module.exports){module.exports={heritage,integrateDirectory,filter,groups,forCategories,journeys,neighborhoodJourneys,visibleJourneys,additions,csaqTerritoriali,inJourney,tripStatus};return;}
  const root=document.getElementById('esplora-servizi');
  if(!root)return;
  const make=(tag,text)=>{const el=document.createElement(tag);if(text)el.textContent=text;return el;};
  const section=make('section');section.className='sp-social-catalog sp-social-pathways';section.hidden=true;
  section.setAttribute('aria-labelledby','socialita-titolo');
  const heading=make('h3','Come vorresti trascorrere il tuo tempo?');heading.id='socialita-titolo';section.append(heading);
  const introduction=make('p');section.append(introduction);
  let journey='inizio';
  function selectJourney(id,selectedMode=''){
    if(journey==='quartiere'&&id!=='quartiere'&&inputs.neighborhood.selectedOptions[0]?.dataset.local)inputs.neighborhood.value='';
    journey=id;inputs.group.value='';inputs.field.value='';inputs.mode.value='';past.checked=false;limit=12;draw();
    if(selectedMode||id==='turismo'){inputs.mode.value=selectedMode||'senza-barriere';draw();if(selectedMode){intro.focus({preventScroll:true});intro.scrollIntoView({block:'start',behavior:'auto'});}}
  }
  const shortcuts=make('div');shortcuts.className='sp-social-paths';shortcuts.setAttribute('role','group');shortcuts.setAttribute('aria-label','Luoghi di Roma Est');
  const byTitle=(a,b)=>a[1].localeCompare(b[1],'it');
  const shortcutButtons=[];
  for(const [value,title,text]of [['parchi','Ville e parchi','De Sanctis, Gordiani, Centocelle e Mistica.'],['musei','Musei e monumenti','Musei, monumenti e aree archeologiche nei Municipi IV, V, VI e VII.']].sort(byTitle)){
    const button=make('button');button.type='button';button.dataset.socialShortcut=value;button.setAttribute('aria-pressed','false');button.append(make('strong',title),make('span',text));button.addEventListener('click',()=>value==='parchi'?selectJourney('parchi'):selectJourney('cultura',value));shortcuts.append(button);shortcutButtons.push(button);
  }
  section.append(shortcuts);
  const paths=make('div');paths.className='sp-social-paths';paths.setAttribute('role','group');paths.setAttribute('aria-label','Percorsi di socialità');
  const pathButtons=[];
  for(const item of [...journeys.filter(j=>j.id!=='quartiere'),...neighborhoodJourneys,{id:'tutte',name:'Tutte le risorse di questa categoria',text:'Solo le categorie selezionate, in ordine alfabetico.'}].sort((a,b)=>a.name.localeCompare(b.name,'it'))){
    const button=make('button');button.type='button';button.dataset.journey=item.id;button.setAttribute('aria-pressed','false');button.append(make('strong',item.name),make('span',item.text));
    button.addEventListener('click',()=>{selectJourney(item.id);if(item.id==='quartiere'){intro.focus();intro.scrollIntoView();}});paths.append(button);pathButtons.push(button);
  }
  section.append(paths);
  const intro=make('div');intro.className='sp-social-intro';intro.tabIndex=-1;section.append(intro);
  const controls=make('fieldset'),legend=make('legend','Affina le risorse di socialità');controls.append(legend);section.append(controls);
  const inputs={};let records=[],limit=12,loaded=false,failed=false,activeCategories=[];
  function control(key,label,options){const wrap=make('label',label),input=make(options?'select':'input');input.id='socialita-'+key;
    if(options)for(const [value,text] of options){const opt=make('option',text);opt.value=value;input.append(opt);}else input.type='search';
    wrap.append(input);controls.append(wrap);inputs[key]=input;input.addEventListener(options?'change':'input',()=>{limit=12;draw();});return input;
  }
  control('group','Ambito',[['','Tutti gli ambiti'],...Object.entries(groups).sort(byTitle)]);
  const mode=control('mode','Tipo di opportunità',[['','Tutte le modalità']]);
  const pastLabel=make('label'),past=make('input');past.type='checkbox';pastLabel.append(past,document.createTextNode('Mostra anche le partenze trascorse o già iniziate'));controls.append(pastLabel);past.addEventListener('change',()=>{limit=12;draw();});
  control('municipio','Municipio · sede o attività documentate',[['','Tutti i territori censiti'],...['V','IV','VI','VII'].map(m=>[m,'Municipio '+m])]);
  control('neighborhood','Quartiere verificato',[['','Tutti · quartieri non ancora accertati']]);inputs.neighborhood.disabled=true;
  control('field','Campo di intervento',[['','Tutti i campi']]);control('name','Cerca nome o attività');
  const reset=make('button','Azzera i filtri');reset.type='button';reset.className='btn btn-outline';reset.addEventListener('click',()=>{for(const input of Object.values(inputs))input.value='';past.checked=false;limit=12;draw();});controls.append(reset);
  const count=make('p');count.setAttribute('role','status');const list=make('div');
  const more=make('button','Mostra altre risorse');more.type='button';more.className='btn btn-outline';more.addEventListener('click',()=>{const previous=limit;limit+=12;draw();const next=list.querySelectorAll('[data-social-resource]')[previous];if(next)next.querySelector('summary').focus();});
  section.append(count,list,more);root.querySelector('#servizi-risultati').before(section);
  function draw(){
    const neighborhoodOnly=activeCategories.includes('vicinato')&&!activeCategories.includes('socialita');
    heading.textContent=neighborhoodOnly?'Partecipare e trovare sostegno nel quartiere':activeCategories.includes('vicinato')?'Socialità e reti di quartiere':'Come vorresti trascorrere il tuo tempo?';
    introduction.textContent=neighborhoodOnly?'Scegli tra partecipazione civica, cura degli spazi, reti territoriali e ascolto. Le schede descrivono attività documentate, non garantiscono aiuti o interventi disponibili oggi.':'Scegli un’attività per incontrare persone e trascorrere il tempo libero. Calendari, costi, iscrizioni e condizioni di accesso vanno confermati direttamente.';
    legend.textContent=neighborhoodOnly?'Affina le risorse di vicinato':'Affina le risorse delle categorie selezionate';
    paths.setAttribute('aria-label',neighborhoodOnly?'Percorsi di vicinato e solidarietà':'Percorsi delle categorie selezionate');
    shortcuts.hidden=!activeCategories.includes('socialita');
    const visible=new Set(visibleJourneys(activeCategories).map(j=>j.id));
    for(const button of pathButtons)button.hidden=button.dataset.journey!=='tutte'&&!visible.has(button.dataset.journey);
    for(const button of pathButtons)button.setAttribute('aria-pressed',String(button.dataset.journey===journey));
    for(const button of shortcutButtons)button.setAttribute('aria-pressed',String(button.dataset.socialShortcut==='parchi'?journey==='parchi':journey==='cultura'&&inputs.mode.value===button.dataset.socialShortcut));
    controls.hidden=journey==='inizio';list.hidden=journey==='inizio';intro.replaceChildren();
    const travel=journey==='turismo';
    for(const key of ['group','municipio','neighborhood','field','name']){inputs[key].parentElement.hidden=travel;if(travel)inputs[key].value='';}
    legend.textContent=travel?'Che cosa cerchi per il viaggio?':legend.textContent;
    const civic=journey==='quartiere';
    if(civic){
      const categoryLink=make('a','Link diretto alla categoria');categoryLink.href='#comitati';intro.append(categoryLink);
    }
    for(const opt of inputs.neighborhood.options)if(opt.dataset.local)opt.hidden=!civic;
    if(civic){
      intro.append(make('h4','Comitati e partecipazione nel quartiere'),make('p','Ricognizione parziale di comitati, associazioni e reti. Cerca per nome o quartiere e scegli il Municipio.'));
      const report=make('a','Segnala un comitato mancante o un aggiornamento');
      report.href='/contribuisci.html';intro.append(report);
    }
    const modeOptions=journey==='giochi'?[['','Tutti i giochi'],['presenza','Circoli e giochi da tavolo'],['ludoteche','Ludoteche per bambini'],['online','Giochi di carte online']]:journey==='turismo'?[['','Tutto il turismo'],['gite','Gite di un giorno da Roma'],['soggiorni','Viaggi e soggiorni di gruppo da Roma'],['senza-barriere','Turismo senza barriere']]:journey==='cultura'?[['','Tutte le attività e i luoghi'],['ballo','Ballo e danza'],['palestre','Palestre e attività motorie'],['musei','Musei e monumenti di Roma Est'],['parchi','Ville e parchi di Roma Est'],['ristoro','Ristoro e agricoltura sociale'],['altre','Altre attività culturali e sportive']]:[['','Tutte le modalità'],['territorio','Attività sul territorio'],['app','App e piattaforme per amicizie'],['social','Gruppi social locali']];
    const categoryModes=journey==='sport'?[['','Tutte le attività sportive'],['palestre','Palestre e attività motorie'],['organizzato','Altre attività sportive organizzate'],['libero','Sport libero nei parchi']]:journey==='cultura'?[['','Tutta la cultura'],['musei','Musei e monumenti']]:modeOptions;
    const signature=['turismo','cultura','giochi','sport'].includes(journey)?journey:'amicizie';if(mode.dataset.options!==signature){mode.replaceChildren();for(const [value,label]of [categoryModes[0],...categoryModes.slice(1).sort(byTitle)]){const option=make('option',label);option.value=value;mode.append(option);}mode.dataset.options=signature;}
    mode.parentElement.hidden=!['amicizie','turismo','cultura','giochi','sport'].includes(journey);
    pastLabel.hidden=journey!=='turismo'||inputs.mode.value==='senza-barriere';
    if(journey==='sport'){
      intro.append(make('h4',inputs.mode.value==='libero'?'Sport libero nei parchi':'Sport, palestre e movimento'),make('p',inputs.mode.value==='libero'?'Campi e attrezzi all’aperto a Centocelle e Villa De Sanctis: dotazioni documentate dalle fonti comunali e funzionamento confermato dal Presidente l’11 novembre 2026. Verifica sul posto condizioni d’uso, eventuali limitazioni e accessibilità delle singole postazioni. Non sono corsi o servizi di assistenza gestiti da COINSIEME.':'Scegli una palestra, un’attività organizzata oppure lo sport libero nei parchi. Corsi, costi e disponibilità vanno confermati direttamente. Ginnastica dolce, Pilates e yoga non equivalgono a riabilitazione sanitaria.'));
    }else if(journey==='parchi'){
      intro.append(make('h4','Ville e parchi'),make('p','Luoghi per passeggiare e stare all’aperto. Le stesse schede dei parchi attrezzati sono raggiungibili anche da Sport libero nei parchi, senza duplicare le risorse. Ristorazione e impianti gestiti hanno condizioni proprie.'));
    }else if(journey==='ballo'){
      intro.append(make('h4','Ballo e danza'),make('p','Contatta le scuole e i circoli per corsi attivi, livelli, partecipazione senza partner, quote e accessibilità. Non sono prestazioni riabilitative.'));
    }else if(journey==='turismo'){
      const accessible=inputs.mode.value==='senza-barriere';
      intro.append(make('h4',accessible?'Viaggi e turismo accessibili':'Gite e viaggi di gruppo'),make('p',accessible?'Qui trovi riferimenti per cercare strutture, destinazioni e servizi adatti alle tue esigenze, in Italia e altrove. Non sono offerte con prezzi o posti confermati. Apri una scheda e prosegui sul sito della fonte.':'Programmi di gite e soggiorni da Roma censiti nello Sportello, non una ricerca in tempo reale sul mercato. Date e quote dei programmi storici risalgono alla ricognizione del 7 novembre 2026. Non sono tutti viaggi accessibili: verifica le condizioni del singolo programma.'));
      intro.append(make('p','Per il turismo senza barriere verifica l’intero percorso: trasporto, spazi, servizi, ausili e assistenza. Accessibilità documentata e disponibilità attuale sono verifiche distinte. COINSIEME non organizza né vende viaggi.'));
    }else if(journey==='cultura'){
      intro.append(make('h4',inputs.mode.value==='musei'?'Musei e monumenti di Roma Est':'Cultura, musei e monumenti'),make('p','Scegli un luogo da visitare o una realtà culturale. Visite guidate, prenotazioni, biglietti, calendari e accessibilità richiedono controlli specifici: un museo non equivale a un incontro di gruppo organizzato.'));
    }else if(journey==='giochi'){
      intro.append(make('h4','Giocare insieme, sul territorio o da casa'),make('p','Scegli circoli e giochi da tavolo, una ludoteca per bambini oppure i giochi di carte online. Le carte collezionabili sono diverse da burraco, scopa, tressette e briscola. Per questi giochi tradizionali in presenza puoi anche chiedere ai centri anziani quali tavoli siano effettivamente attivi.'));
      intro.append(make('p','Calendari, quote, età e accessibilità dei luoghi vanno confermati. Online verifica pubblicità, acquisti, abbonamenti, requisiti di età e privacy della chat. Proponiamo gioco ricreativo, non scommesse: COINSIEME non gestisce partite o iscrizioni.'));
    }else if(journey==='amicizie'){
      intro.append(make('h4','Incontrarsi e fare amicizia'),make('p','Puoi partire da un’attività sul territorio o da una piattaforma digitale. I gruppi social locali saranno inseriti soltanto dopo la verifica di organizzatori e attività.'));
      intro.append(make('p','Le app richiedono di verificare età minima, costi, privacy e condizioni. Non garantiscono amicizie o incontri sicuri. Per un primo incontro scegli un luogo pubblico, avvisa una persona di fiducia e non condividere denaro, documenti o informazioni riservate. Usa gli strumenti di blocco e segnalazione del servizio.'));
    }else if(journey==='solidarieta')intro.append(make('p','Per offrire il tuo tempo consulta l’ente: corsi, selezioni e opportunità attuali vanno confermati. Per ricevere ascolto scegli il percorso dedicato in Vicinato e solidarietà.'));
    else if(journey==='reti')intro.append(make('p','Reti e associazioni con attività solidali documentate. Contatta direttamente la realtà per conoscere iniziative, destinatari e possibilità di partecipare: non si presumono assistenza domiciliare o aiuti individuali.'));
    else if(journey==='ascolto')intro.append(make('p','Riferimenti per parlare e ricevere ascolto. Consulta orari e condizioni nella scheda. Non sono servizi di emergenza né sostituiscono l’assistenza sanitaria.'));
    else if(!civic&&journey!=='inizio')intro.append(make('p','Le attività sono quelle descritte nelle fonti, non appuntamenti garantiti. Il filtro Municipio comprende sedi o ambiti dichiarati: non prova la presenza di un’attività aperta oggi.'));
    if(journey==='cultura'&&inputs.mode.value==='musei'){
      const share=make('a','Link diretto a Musei e monumenti');share.href='#musei';
      intro.append(share,make('p','Prima di partire verifica con il gestore orari, biglietti e accessibilità del percorso che ti interessa.'));
    }
    list.replaceChildren();const options={...Object.fromEntries(Object.entries(inputs).map(([k,v])=>[k,v.value])),journey,past:past.checked,mode:['amicizie','turismo','cultura','giochi','sport'].includes(journey)?inputs.mode.value:''};const matches=filter(forCategories(records,activeCategories),options);
    count.textContent=failed?'Catalogo non caricato. Restano disponibili le altre opportunità e le fonti nel rapporto.':!loaded?'Caricamento del catalogo…':journey==='turismo'&&inputs.mode.value==='senza-barriere'?matches.length+' riferimenti informativi · non offerte prenotabili':matches.length+' risorse · '+Math.min(limit,matches.length)+' mostrate';
    more.hidden=limit>=matches.length;
    if(journey==='inizio'){count.textContent=loaded?forCategories(records,activeCategories).length+' risorse nel repertorio. Scegli un percorso per iniziare.':count.textContent;more.hidden=true;return;}
    if(loaded&&!matches.length)list.append(make('p',journey==='turismo'?'Non abbiamo programmi futuri verificati per questa selezione nel nostro catalogo. Non significa che manchino offerte sul mercato. Puoi consultare i riferimenti di Turismo senza barriere oppure mostrare i programmi trascorsi come archivio, non come partenze prenotabili.':civic?'Non abbiamo ancora riferimenti verificati per questa zona':'Nessuna risorsa documentata per questa selezione. Prova ad azzerare i filtri; la mancata inclusione non indica assenza di opportunità.'));
    for(const r of window.SportelloOrdine.show(list,matches,'social',limit)){
      const details=make('details'),summary=make('summary',r.name);details.className='sp-service-result';details.dataset.socialResource=r.id;summary.append(make('span',' · Approfondisci'));details.append(summary,make('p',r.description));
      if(civic){
        details.style.overflowWrap='anywhere';
        const direct=make('a','Link alla scheda');
        direct.href='#comitati/'+r.id;details.append(direct);
        if(['albo-68','albo-161','albo-12'].includes(r.id))details.append(make('p','Scheda di repertorio. Attività e recapiti da riconfermare.'));
      }
      if(r.id.startsWith('patrimonio-')){
        summary.lastChild.textContent=' · '+r.territoryBasis+' · '+r.legalStatus;
        details.style.overflowWrap='anywhere';
        const share=make('a','Link alla scheda');share.href='#musei/'+r.id.slice(11);details.append(share);
      }
      if(r.trip){
        details.append(make('p',tripStatus(r)));
        const tripInfo=make('dl');for(const [label,value]of [['Date del programma',r.trip.start+' — '+r.trip.end],['Durata',r.trip.duration],['Organizzatore',r.trip.organizer],['Partenza',r.trip.departure],['Quota pubblicata',r.trip.price],['Inclusioni ed esclusioni',r.trip.included],['Accessibilità',r.trip.accessibility]])tripInfo.append(make('dt',label),make('dd',value));details.append(tripInfo);
      }
      for(const paragraph of r.details||[])details.append(make('p',paragraph));
      const dl=make('dl');const rows=r.journey?[['Tipo di risorsa',r.legalStatus],['Ambito territoriale',r.territoryBasis],['Attività',r.fields.join('; ')]]:[['Qualificazione',r.legalStatus],['Sede legale',r.legalAddress||'Non verificata in questa ricognizione'],['Sede / presidio operativo riportato',r.operationalAddress],['Municipio della sede',r.seatMunicipio||'Non accertato; non dedotto dal CAP'],['Ambito territoriale',r.territoryBasis],['Municipi riferiti all’ambito',r.municipalities.join(', ')||'Da verificare'],['Quartiere',r.neighborhood||'Da verificare'],[r.editorialSource?'Ambito di intervento dichiarato':'Campi documentati',r.fields.join('; ')]];
      if(['ballo','palestre','musei','parchi','ristoro','presenza','ludoteche'].includes(r.mode)){rows.unshift(['Indirizzo di riferimento',r.operationalAddress]);if(r.neighborhood)rows.unshift(['Quartiere dichiarato',r.neighborhood]);}
      if(r.runts)rows.push(['Codice fiscale',r.runts.taxCode],['Sezione RUNTS',r.runts.section],['Repertorio e iscrizione',r.runts.number+' · '+r.runts.registeredAt]);
      for(const [label,value] of rows)if(value)dl.append(make('dt',label),make('dd',value));details.append(dl,make('p',r.caution));
      function link(label,url){const p=make('p'),a=make('a',label);a.href=url;p.append(a);details.append(p);}
      if(r.phone)link('Telefono pubblicato: '+r.phone,'tel:'+r.phone);
      if(r.email)link((r.email.includes('@pec.')?'PEC: ':'Email pubblicata: ')+r.email,'mailto:'+r.email);
      if(r.website&&!r.id.startsWith('patrimonio-'))link(r.journey?'Apri il riferimento ufficiale':'Sito indicato nella fonte · apertura da verificare',r.website);
      for(const item of r.links||[])link(item.label,item.url);
      if(['ballo','palestre','musei','parchi','ristoro','presenza','ludoteche'].includes(r.mode)&&r.operationalAddress&&!['patrimonio-corcolle','patrimonio-villa-gordiani'].includes(r.id))link('Cerca il luogo sulla mappa','https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(r.operationalAddress));
      for(const source of r.sources)link(source.label+' · consultata '+source.checkedAt,source.url);
      if(r.editorialSource)details.append(make('p',r.editorialSource));
      list.append(details);
    }
  }
  window.SportelloSocialita={get available(){return loaded;},render(ids){const changed=activeCategories.filter(id=>['socialita','vicinato'].includes(id)).join(',')!==ids.filter(id=>['socialita','vicinato'].includes(id)).join(',');activeCategories=[...ids];section.hidden=!ids.some(id=>['socialita','vicinato'].includes(id));if(section.hidden||changed){for(const input of Object.values(inputs))input.value='';past.checked=false;journey='inizio';limit=12;}draw();}};
  try {
    records=integrateDirectory([...window.SportelloSocialitaData.records,...additions,...heritage]);loaded=true;
    const neighborhoods=[...new Set(records.map(r=>r.neighborhood).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'it'));
    inputs.neighborhood.firstElementChild.textContent='Tutti i quartieri · alcune sedi non ancora accertate';inputs.neighborhood.disabled=!neighborhoods.length;
    for(const name of neighborhoods){const option=make('option',name);option.value=name;inputs.neighborhood.append(option);}
    for(const name of localAreas.filter(n=>!neighborhoods.includes(n)).sort()){
      const opt=make('option',name);opt.value=name;opt.dataset.local='1';inputs.neighborhood.append(opt);
    }
    for(const field of [...new Set(records.flatMap(r=>r.fields))].sort()){const opt=make('option',field);opt.value=field;inputs.field.append(opt);}
    draw();
    function openDirectory(){
      if(location.hash==='#turismo-accessibile'){
        const box=document.getElementById('servizio-socialita');if(!box)return;
        if(!box.checked)box.click();selectJourney('turismo','senza-barriere');return;
      }
      const museum=/^#musei(?:\/([a-z0-9-]+))?$/.exec(location.hash);
      const park=location.hash==='#parchi/villa-gordiani';
      if(museum||park){
        const box=document.getElementById('servizio-socialita');
        if(!box)return;
        if(!box.checked)box.click();
        for(const input of Object.values(inputs))input.value='';
        if(park)selectJourney('parchi');
        else selectJourney('cultura','musei');
        limit=records.length;draw();
        const id=park?'social-villa-gordiani':museum[1]==='sant-elena'?'social-mausoleo-elena':museum[1]&&'patrimonio-'+museum[1];
        const card=id&&list.querySelector('[data-social-resource="'+id+'"]');
        if(card)card.open=true;
        const target=card?card.querySelector('summary'):intro;
        target.focus({preventScroll:true});target.scrollIntoView({block:'start'});return;
      }
      const match=/^#comitati(?:\/([a-z0-9-]+))?$/.exec(location.hash);
      if(!match)return;
      const box=document.getElementById('servizio-vicinato');
      if(!box)return;
      if(!box.checked)box.click();
      for(const input of Object.values(inputs))input.value='';
      selectJourney('quartiere');
      if(match[1]){limit=records.length;draw();}
      const card=match[1]&&list.querySelector('[data-social-resource="'+match[1]+'"]');
      if(card)card.open=true;
      const target=card?card.querySelector('summary'):intro;
      target.focus({preventScroll:true});target.scrollIntoView({block:'start'});
    }
    window.addEventListener('hashchange',openDirectory);
    window.addEventListener('load',openDirectory);
  } catch {failed=true;draw();}
})();

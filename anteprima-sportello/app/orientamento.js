/* Catalogo editoriale: usa solo le aree scelte, mai il racconto. */
(function(root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.SportelloOrientamento = api;
})(typeof window === 'undefined' ? globalThis : window, () => {
  'use strict';
  const {areas,resources} = typeof module === 'object' && module.exports ? require('./risorse') : window.SportelloRisorse;
  const selectAreas = ids => areas.filter(area => ids.includes(area.id)).sort((a,b) => a.order-b.order).slice(0,3);
  function chooseResources(ids, isAvailable = url => Boolean(resources[url])) {
    const selected = selectAreas(ids), result = new Map();
    const valid = url => Boolean(resources[url]) && isAvailable(url);
    const add = url => { if (valid(url) && !result.has(url) && result.size < 4) result.set(url, {url,...resources[url],areas:[]}); };
    // Prima tutte le destinazioni principali, poi le alternative (max 2 per area).
    // Nessuna chiamata di rete: disponibilita' verificata nei test del sito.
    for (const area of selected) add(valid(area.link) ? area.link : area.fallback);
    for (const area of selected) add(area.fallback);
    if (!selected.length) ['/persone-famiglie.html','/articoli.html'].forEach(add);
    for (const resource of result.values()) {
      resource.areas = selected.filter(area => [area.link,area.fallback].includes(resource.url)).map(area => area.title);
    }
    return [...result.values()];
  }
  function chooseServiceResources(ids,catalog){
    const allowed=new Set(catalog.areas.filter(area=>ids.includes(area.id)).map(area=>area.id));
    const selected=[...catalog.resources,...(catalog.sharedResources||[]),...(catalog.nursingResources||[])].filter(resource=>(resource.categories||[resource.category]).some(id=>allowed.has(id)));
    const covered=new Set(selected.filter(resource=>resource.kind==='territoriale'&&catalog.isVerifiedResource(resource)).filter(resource=>resource.subcategory).map(resource=>resource.category+':'+resource.subcategory));
    return [...new Map(selected.filter(resource=>resource.kind==='territoriale'||!covered.has(resource.category+':'+resource.subcategory)).map(resource=>[resource.id,resource])).values()];
  }
  function groupServiceResources(items,ids,catalog){
    const groups=new Map();
    for(const item of items){
      const category=(item.categories||[item.category]).find(id=>ids.includes(id));
      const key=category+':'+((item.groupByCategory||{})[category]||item.subcategory||'generale');
      const definition=(catalog.resultGroups||[]).find(group=>group.id===key);
      if(!groups.has(key))groups.set(key,{id:key,label:definition?definition.label:catalog.areas.find(a=>a.id===category).title,collapsible:Boolean(definition),resources:[]});
      groups.get(key).resources.push(item);
    }
    return [...groups.values()];
  }
  function homeTerritoryMatches(resource,territory){
    if(!territory||territory==='tutti')return true;
    if(resource.status==='informazione_orientativa'&&resource.territorialScope==='generale')return true;
    if(resource.remoteItaly&&['v','vi','vii','est','roma','nazionale'].includes(territory))return true;
    if(['vi','vii'].includes(territory)&&resource.allRomeDeclared===true)return true;
    if(territory==='nazionale')return resource.coverageClass==='nazionale_dichiarata';
    if(territory==='roma')return resource.allRomeDeclared===true;
    if(territory==='est'&&resource.homeKind==='infermieristica'&&(resource.coverageBasis==='roma-est'||resource.allRomeDeclared===true))return true;
    const municipi=[resource.seatMunicipio,...(resource.coverageMunicipi||[])];
    if(territory==='v')return municipi.includes('V');
    if(territory==='vi')return municipi.includes('VI');
    if(territory==='vii')return municipi.includes('VII');
    if(territory==='est')return municipi.some(m=>['IV','V','VI','VII'].includes(m));
    return false;
  }
  function chooseHomeResources(ids,catalog,options={}){
    if(!ids.includes('domicilio'))return chooseServiceResources(ids,catalog);
    const other=chooseServiceResources(ids.filter(id=>id!=='domicilio'),catalog);
    const publicIds=['territorio-adi-d5','territorio-pua-forteguerri','territorio-pua-togliatti','territorio-sociale-anziani','territorio-sociale-disabilita','territorio-sociale-minori','territorio-sociale-adulti','territorio-sociale-poverta-abitare'];
    // Projections leave the original 25 records and their category selection untouched.
    const publicItems=catalog.resources.filter(r=>publicIds.includes(r.id)).map(r=>({...r,category:'domicilio',categories:['domicilio'],subcategory:'pubblico',homeKind:'pubblico',coverageMunicipi:['V'],publicMunicipi:['V'],allRomeDeclared:false,coverageStatus:'Percorso competente nel Municipio V; accesso individuale da valutare'}));
    const fold=value=>String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('it');
    const shared=catalog.resources.filter(r=>r.homeKind&&r.categories?.includes('domicilio'));
    const home=[...(catalog.homeOperators||[]),...publicItems,...(catalog.technicalResources||[]),...shared,...(catalog.nursingResources||[])].filter(r=>(!options.kind||options.kind==='tutti'||r.homeKind===options.kind)&&homeTerritoryMatches(r,options.territory)&&fold([r.name,...(r.keywords||[])].join(' ')).includes(fold(options.name))).map(r=>r.categories?.includes('domicilio')?{...r,category:'domicilio',categories:['domicilio']}:r);
    if(home.some(r=>r.verificationScope==='psicologia-online')&&!home.some(r=>r.id==='info-sostegno-psicologico-online'))home.unshift({...shared[0],category:'domicilio',categories:['domicilio']});
    return [...new Map([...home,...other].map(r=>[r.id,r])).values()];
  }
  function hasDocumentedRomeCoverage(catalog){
    return [...(catalog.homeOperators||[]),...(catalog.technicalResources||[]),...(catalog.nursingResources||[])].some(r=>r.allRomeDeclared===true&&catalog.isVerifiedResource(r));
  }
  function servicePresentation(resource,group,catalog){
    const inline=resource.id.startsWith('info-')&&resource.status==='informazione_orientativa'&&!catalog.isVerifiedResource(resource);
    const sameTitle=String(group.label).trim().toLocaleLowerCase('it')===String(resource.name).trim().toLocaleLowerCase('it');
    return {inline,showHeading:inline&&!(group.collapsible&&sameTitle)};
  }
  const healthSections=[
    {id:'scelta',title:'Scegliere il medico e prenotare',groups:['medici-pediatri','prenotazioni']},
    {id:'non-urgenti',title:'Cure non urgenti e farmacie',groups:['continuita-assistenziale','farmacie']},
    {id:'territorio',title:'Servizi sanitari del territorio',groups:['case-ambulatori','ospedali','prevenzione','protesica']},
    {id:'domicilio',title:'Ricevere cure a domicilio',groups:['domiciliare-sanitaria','diagnostica-domicilio']},
    {id:'specialisti',title:'Specialisti e sostegno psicologico',groups:['visite-private-televisite','sostegno-psicologico-online']},
    {id:'residenze',title:'Valutare una struttura residenziale',groups:['residenziali']}
  ];
  function organizeServiceGroups(groups){
    const health=groups.filter(g=>g.id.startsWith('salute:')).map(group=>{
      const section=healthSections.find(s=>s.groups.includes(group.id.slice(7)))||healthSections[2];
      const resources=[...group.resources].sort((a,b)=>Number(b.id.startsWith('info-'))-Number(a.id.startsWith('info-'))||Number(b.providerType==='Pubblico')-Number(a.providerType==='Pubblico')||a.name.localeCompare(b.name,'it'));
      return {...group,resources,healthSection:section};
    }).sort((a,b)=>healthSections.indexOf(a.healthSection)-healthSections.indexOf(b.healthSection)||a.healthSection.groups.indexOf(a.id.slice(7))-b.healthSection.groups.indexOf(b.id.slice(7)));
    let inserted=false;
    return groups.flatMap(g=>{if(!g.id.startsWith('salute:'))return[g];if(inserted)return[];inserted=true;return health;});
  }
  return {areas,resources,selectAreas,chooseResources,chooseServiceResources,groupServiceResources,homeTerritoryMatches,chooseHomeResources,hasDocumentedRomeCoverage,servicePresentation,healthSections,organizeServiceGroups};
});

// Ordine di presentazione. Non modifica i record, i filtri o le priorità delle istruzioni.
if(typeof window!=='undefined')window.SportelloOrdine=(()=>{
  const it=new Intl.Collator('it',{sensitivity:'base',numeric:true});
  const labels=['Servizi pubblici · Municipio V','Servizi pubblici · Municipio VI','Servizi pubblici · Municipio VII',
    'Servizi pubblici · città, più territori o altre sedi','Servizi privati','Associazioni, comitati e reti','Altre realtà e gestioni da verificare'];
  function area(m){
    const n=['V','VI','VII'].indexOf(m);
    return n<0?3:n;
  }
  function classify(r,scope){
    const status=r.legalStatus||'', type=r.providerType||'',id=r.id;
    if(scope==='ambufest')return ['forteguerri','eucalipti'].includes(id)?0:id==='torrenova'?1:3;
    if(scope==='medici')return area(r.municipio);
    if(scope==='farmacie')return id==='farmacia-torraccio'?1:r.network==='FARMACAP'?3:6;
    if(scope==='televisite'||scope==='fisio')return 4;
    if(scope==='coab')return id==='tor-vergata'?3:['coab','housinglab'].includes(id)?5:6;
    if(scope==='residenze')return /^(Privata|Struttura privata)/.test(r.management)?4:/cooperativa sociale|impresa sociale/i.test(r.management)?5:6;
    if(scope==='social'){
      // Gestione del servizio culturale documentata dalle schede del gestore.
      if(['patrimonio-apr','patrimonio-gabii','patrimonio-antiquarium','patrimonio-sette-bassi','patrimonio-via-latina','patrimonio-colombari','patrimonio-villa-gordiani'].includes(id))return area(r.municipalities[0]);
      if(/^(Centro municipale|Museo civico|Area pubblica)/i.test(status)){
        return area(r.municipalities?.length>1?null:r.seatMunicipio||r.municipalities?.[0]);
      }
      if(/commerciale|sportivo privato|viaggio privato/i.test(status))return 4;
      if(/associativ|associazion|comitato|cooperativa sociale|\b(APS|ASD|ETS)\b|iscrizione RUNTS riscontrata|circolo auser/i.test(status)||r.groups.includes('comitati'))return 5;
      return 6;
    }
    if(id.startsWith('info-'))return -1;
    if(['mobilita-chiamataxi','mobilita-stid','mobilita-asl-dialisi'].includes(id))return 3;
    if(r.category==='consegne'&&id!=='consegne-castelforte'&&r.groups?.some(g=>['piattaforme','supermercati','pasti','ristorazione','botteghe'].includes(g)))return 4;
    if(r.funding==='public'||/^(Pubblico|Servizio pubblico|Percorso pubblico)/i.test(type)){
      if(r.allRome||r.coverageMunicipi?.length>1)return 3;
      return area(r.municipio||r.seatMunicipio||/^Municipio Roma (VII|VI|V)\b/.exec(r.zone||'')?.[1]);
    }
    if(/associazione|cooperativa sociale|fondazione ETS/i.test(type))return 5;
    if(r.regime==='adi')return 3.5;
    if(r.privatePaid||r.funding==='private'||/privat[oa]/i.test(type)||r.groups?.includes('sanitario-privato'))return 4;
    return 6;
  }
  function* show(parent,rows,scope='',max=Infinity){
    const items=rows.map(r=>({r,k:classify(r,scope),name:scope==='ambufest'?r.address:r.name||r.address||''}));
    // Le partenze conservano le posizioni cronologiche.
    const sorted=items.filter(x=>!x.r.trip).sort((a,b)=>a.k-b.k||(a.k<0?0:it.compare(a.name,b.name)||it.compare(a.r.id,b.r.id)));
    let index=0,last;
    for(const item of items.slice(0,max)){
      if(item.r.trip){last=undefined;yield item.r;continue;}
      const {r,k}=sorted[index++];
      if(k!==last&&k>=0){
        const heading=document.createElement('h4');
        heading.className='sp-order-title';
        heading.textContent=k===3.5?'Erogatori ADI · accesso tramite ASL':k===6&&scope==='farmacie'?'Altre farmacie · gestione da verificare':k===6&&scope==='diagnostica'?'Operatori · regime da verificare':labels[k];parent.append(heading);
      }
      last=k;yield r;
    }
  }
  return {show,classify};
})();

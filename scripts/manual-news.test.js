const test=require('node:test'),a=require('node:assert/strict');
const state=require('./homepage-state'),manual=require('./manual-news');
const today='2026-12-28',now=new Date(today+'T08:00:00Z');
const article=(slug,date)=>({slug,title:slug,visible:true,date:'2026-12-'+date,stato:'pubblica',posizione_home:'spalla',rilevanza_home:'solo_archivio'});
const old=[{...article('ikea',26),posizione_home:'principale',rilevanza_home:'principale'},article('cup',24),article('autismo',22),article('memoria',20)];
const due={...article('alzheimer',28),programmato_il:now.toISOString()};
const all=[...old,due];
const news=['bticino','muse','home-assistant','mantova'].map((id,i)=>({id,stato:'pubblicata',titolo_editoriale:id,fonte:'Fonte',url_fonte:'https://example.org/'+id,posizione_sito:'home_normale',sezione:'domotica_innovazione',data_fonte:id==='mantova'?'2026-12-21':today,data_pubblicazione:'2026-12-'+[24,27,28,28][i]}));
const prior=news.slice(0,3),existing=new Set(prior.map(x=>x.id));
const make=(arts,n)=>state.publicState(arts,n,today);
const tag=s=>'<meta name="coinsieme-public-state" content="'+s.signature+'">';
const links=xs=>xs.map(x=>'<a href="'+x.url+'"><time datetime="'+x.date+'"></time></a>').join('');
const html=s=>tag(s)+'<h1 id="titolo">Di quale aiuto hai bisogno?</h1><a href="/anteprima-sportello/#esplora-servizi"></a>'+links([s.selection.cover,...s.selection.articles])+'<div data-news-sections="v1"><section aria-labelledby="section-domotica-e-innovazione">'+links(s.selection.news)+'</section></div>';
function run(base=make(old,prior),arts=all,time=now){
 const m={dynamicHome:make(arts,news)};
 manual.project(m,arts,news,today,html(base),existing,time);
 return m;
}
test('Mantova prima, poi Alzheimer, nessuna perdita',()=>{
 const raw=make(all,news),base=make(old,prior);
 a(!state.verify(html(make(old,news)),raw));
 const m=run(),next=m.dynamicHome;
 a.equal(next.signature,make(old,news).signature);
 a.deepEqual(next.selection.articles.map(x=>x.id),['cup','autismo','memoria']);
 a.deepEqual(next.selection.news.map(x=>x.id),['mantova','home-assistant','muse']);
 a.equal(manual.metadata(m.manualNews,html(base),tag(raw),next),tag(next));
 manual.invariant(html(base),html(next),m.manualNews.column);a(state.verify(html(next),next));
 a(!state.verify(html(next),raw));a(state.verify(html(raw),raw));
 a.deepEqual(raw.selection.articles.map(x=>x.id),['alzheimer','cup','autismo']);
 a.deepEqual(raw.selection.news,next.selection.news);
});
test('Alzheimer già online, poi Mantova',()=>{const m=run(make(all,prior));a(!m.manualNews);a.deepEqual(m.dynamicHome,make(all,news))});
test('prima delle 9 e ritardo',()=>{
 a.throws(()=>run(undefined,all,new Date(+now-1)));
 a(!run(undefined,old).manualNews);
 a.equal(run(undefined,all,new Date(+now+7200000)).dynamicHome.signature,run().dynamicHome.signature);
});
test('snapshot e base alterati',()=>{
 const m=run(),base=html(make(old,prior)),s=make(all,news);
 a.throws(()=>manual.metadata(m.manualNews,base+' ',tag(s),m.dynamicHome));
 a.throws(()=>manual.metadata(m.manualNews,base,tag(m.dynamicHome),m.dynamicHome));
 a.throws(()=>run({...make(old,prior),signature:'f'.repeat(64)}));
 a.throws(()=>run(undefined,[...old,{...due,verificato_online_il:now.toISOString()}]));
});
test('modifiche estranee vietate',()=>{
 const base=html(make(old,prior));for(const x of ['cup','ikea','<h1'])a.throws(()=>manual.invariant(base,base.replace(x,'altro'),'domotica-e-innovazione'));
});
test('rotazione effettiva senza perdere la news, archivio e retry',t=>{
 const fs=require('node:fs'),path=require('node:path'),op=require('./scheduled-shoulder');
 const dir=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'rotation28-'));
 t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
 const gen=dir+'/gen',out=dir+'/out';
 fs.mkdirSync(gen+'/articoli/alzheimer',{recursive:true});fs.mkdirSync(out);
 const s=make(all,news).selection,before=make(old,news).selection;
 const row=x=>'<article class="editorial-row">'+links([x])+'<p class="meta">'+x.source+'</p></article>';
 const card=x=>'<a href="'+x.url+'" class="archivio-card archivio-card-link" data-title="'+x.title+'"></a>';
 const home='<article data-cover="ikea"></article><div class="articles-column"><h3>Le riflessioni di COINSIEME</h3>'+before.articles.map(row).join('')+'</div>'+links(before.news);
 fs.writeFileSync(gen+'/articoli/alzheimer/index.html','<link rel="canonical" href="https://www.coinsieme.it/articoli/alzheimer/"><h1>alzheimer</h1>');
 fs.writeFileSync(gen+'/index.html',row(s.articles[0]));
 fs.writeFileSync(gen+'/articoli.html',card(s.articles[0]));
 fs.writeFileSync(out+'/articoli.html','<span id="archivio-stats-count">3</span>'+before.articles.map(card).join(''));
 const snap={articles:{'alzheimer.json':{...due,recordId:'rec7ZL6jQeYnMfdFV',hash:'b'.repeat(64)}}};
 const pending=time=>op.pending(snap,s,time,k=>fs.existsSync(out+'/'+k));
 a.deepEqual(pending(new Date(+now-1)),[]);
 const result=op.insert(home,gen,out,new Set(),s,pending(now));
 a(result.endsWith(links(before.news)));a(result.includes(s.articles.map(row).join('')));
 a(fs.readFileSync(out+'/articoli.html','utf8').includes('/memoria/'));
 a.deepEqual(pending(now),[]);
 a.equal(op.insert(result,gen,out,new Set(),s,pending(now)),result);
});
test('Firma spalla: confronto HTML esatto, anche per URL e caratteri riservati',()=>{
 const {verifyByline}=require('./scheduled-shoulder');
 const source='L’acqua & "L\'aria" <ETS> https://example.org/?a=1&b=2';
 const line='<p class="meta">L’acqua &amp; &quot;L&#39;aria&quot; &lt;ETS&gt; https://example.org/?a=1&amp;b=2</p>';
 verifyByline(line,source);
 for(const bad of [line+line,line.replaceAll('&amp;','&amp;amp;'),line.replace('ETS','altro'),line.replace('meta','abstract'),'<a href="https://example.org/">Nome</a>'])a.throws(()=>verifyByline(bad,source));
 a.throws(()=>verifyByline('<p class="meta"></p>',''));
});

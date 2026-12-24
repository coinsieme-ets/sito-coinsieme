'use strict';
const icons=require('./news-icons.json');
const esc=x=>String(x||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function cover(item){
 const image=item.cover;
 if(!image||!image.src||/placeholder|illustrat|default[-_]?image/i.test(image.src))return '';
 const url=new URL(image.src,'https://www.coinsieme.it');
 if(url.protocol!=='https:'||url.username||url.password)return '';
 return url.href;
}
function topic(item){
 const title=String(item.title||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 const topics=[[/\b104\b/,'Legge 104'],[/progetto di vita|sisda/,'Progetto di vita'],[/caregiver/,'Caregiver'],[/dopo di noi|112\/16/,'Dopo di noi'],[/\btv\b|televisor/,'TV accessibile'],[/qualita dell.aria|\bco2\b/,'Qualità aria'],[/comandare.*voce|speaker/,'Comandi vocali'],[/intelligenza artificiale|\bxiaoai\b/,'Intelligenza artificiale'],[/\bmatter\b|interoperabil/,'Reti domotiche'],[/energi|consum|risparmio/,'Energia'],[/robot|rasaerba/,'Robotica'],[/truff/,'Truffe'],[/sicurezz|protezione/,'Sicurezza'],[/bucato|lavatrice|asciugatric/,'Bucato'],[/telecomand|infraross/,'Telecomandi'],[/cancell|garage|serratur/,'Accessi'],[/influenza|vaccin/,'Vaccini'],[/salute mentale|psichic/,'Salute mentale'],[/demenza/,'Demenza'],[/case di riposo/,'Case di riposo'],[/invecch|anzian/,'Invecchiare'],[/badant/,'Assistenza'],[/permess|conged|contrassegno/,'Diritti'],[/finanza|titoli di solidarieta/,'Finanza sociale'],[/economia sociale/,'Economia sociale'],[/assunzion|lavoro/,'Lavoro'],[/cinque per mille|5 per mille/,'5 per mille'],[/runts/,'Registro ETS'],[/accessibil/,'Accessibilità'],[/sport/,'Sport inclusivo'],[/digitale/,'Innovazione sociale'],[/terzo settore/,'Terzo settore'],[/\binps\b/,'Previdenza']];
 const compact={'TV accessibile':'TV e suoni','Intelligenza artificiale':'IA in casa','Telecomandi':'Comandi','Sicurezza':'Casa sicura','Invecchiare':'Età anziana','Accessibilità':'Accesso per tutti','Innovazione sociale':'Vita digitale'};
 for(const [pattern,label] of topics)if(pattern.test(title))return compact[label]||label;
 return ({'news-utili':'Servizi','domotica-e-innovazione':'Domotica'})[item.group]||'Attualità';
}
function topicIcon(item){
 const name=({'Legge 104':'FileCheck','Progetto di vita':'ClipboardList','Caregiver':'HandHeart','Dopo di noi':'HeartHandshake','TV e suoni':'Tv','Qualità aria':'Wind','Comandi vocali':'Mic','IA in casa':'Cpu','Reti domotiche':'Network','Energia':'Lightbulb','Robotica':'Bot','Truffe':'ShieldCheck','Casa sicura':'ShieldCheck','Bucato':'WashingMachine','Comandi':'SlidersHorizontal','Accessi':'DoorOpen','Vaccini':'ShieldPlus','Salute mentale':'Brain','Demenza':'Brain','Case di riposo':'House','Età anziana':'Users','Assistenza':'HandHeart','Diritti':'Scale','Finanza sociale':'Landmark','Economia sociale':'HeartHandshake','Lavoro':'BriefcaseBusiness','5 per mille':'Coins','Registro ETS':'FileCheck','Accesso per tutti':'Accessibility','Sport inclusivo':'Dumbbell','Vita digitale':'Monitor','Terzo settore':'HeartHandshake','Previdenza':'FileCheck','Servizi':'ClipboardList','Domotica':'House'})[topic(item)]||'Newspaper';
 const nodes=icons[name];if(!nodes)throw Error('Icona Lucide non disponibile: '+name);
 return `<svg class="info-topic-icon" data-topic-icon="${name}" xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${nodes.map(([tag,attributes])=>`<${tag} ${Object.entries(attributes).map(([key,value])=>`${key}="${esc(value)}"`).join(' ')}></${tag}>`).join('')}</svg>`;
}
function graphic(item){
 return `<a class="info-thumbnail info-graphic" href="${esc(item.href)}" aria-label="Apri: ${esc(item.title)}">${topicIcon(item)}<span class="info-topic" aria-hidden="true">${esc(topic(item))}</span></a>`;
}
function card(item,{heading='h3'}={}){
 if(!['h2','h3'].includes(heading))throw Error('Livello titolo non valido');
 const image=cover(item),date=item.date||'';
 const formatted=/^\d{4}-\d{2}-\d{2}$/.test(date)?new Date(date+'T12:00:00Z').toLocaleDateString('it-IT',{day:'numeric',month:'long',year:'numeric',timeZone:'Europe/Rome'}):'';
 return `<article class="info-story ${image?'has-cover':'has-graphic'}" data-section="${esc(item.group||'rassegna')}" data-news-id="${esc(item.id)}">${image?`<a class="info-thumbnail" href="${esc(item.href)}" aria-label="Apri: ${esc(item.title)}"><img src="${esc(image)}" alt="" loading="lazy" decoding="async"${item.cover.width&&item.cover.height?` width="${Number(item.cover.width)}" height="${Number(item.cover.height)}"`:''}></a>`:graphic(item)}<div class="info-copy"><${heading}><a href="${esc(item.href)}">${esc(item.title)}</a></${heading}><p class="info-meta">${formatted?`<time datetime="${esc(date)}">${esc(formatted)}</time>`:'Data della fonte non disponibile'}${item.portalDate&&item.portalDate!==date?` · Su COINSIEME dal ${date?esc(item.portalDate):'<time datetime="'+esc(item.portalDate)+'">'+esc(item.portalDate)+'</time>'}`:''}</p><p class="info-summary">${esc(item.summary)}</p><p class="info-source">Fonte: <a href="${esc(item.sourceUrl)}">${esc(item.source)}</a></p>${item.nature?`<p class="info-nature">${esc(item.nature)}</p>`:''}</div></article>`;
}
module.exports={card,cover,esc,topic,topicIcon};

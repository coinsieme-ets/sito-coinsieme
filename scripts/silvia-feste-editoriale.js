'use strict';
const slug='feste-in-famiglia-che-cosa-ti-farebbe-piacere-quest-anno';
const valenti='la-salute-vicino-a-casa-dove-andare-a-roma-est';
const image='/assets/copertina-feste-in-famiglia.webp';
const alt='Una donna anziana tiene in mano la sua tazza e sceglie una decorazione natalizia, mentre una familiare la ascolta.';
function article(item){
 if(item.slug===slug)return {...item,image,image_alt:alt,rilevanza_home:'principale',posizione_home:'principale'};
 if(item.slug===valenti)return {...item,image:'/assets/copertina-case-comunita-roma-est.jpg',image_alt:'Case della Comunità nei Municipi V, VI e VII: sedi e indirizzi, riportati anche nel testo.',image_caption:'Foto della Casa della Comunità Santa Caterina: Il Giornale dei Castelli Romani. Riuso autorizzato dalla Presidenza. Elaborazione grafica COINSIEME.',rilevanza_home:'solo_archivio',posizione_home:'spalla'};
 return item;
}
function cover(item,escape){
 return `<article class="silvia-feature" data-cover="${slug}" style="display:flex;flex-wrap:wrap;align-items:center;gap:1.25rem"><div style="flex:3 1 26rem;min-width:0"><img src="${image}" width="1536" height="1024" alt="${escape(alt)}" fetchpriority="high" style="display:block;width:100%;height:auto"></div><div style="flex:2 1 18rem;min-width:0"><p>Scelto dalla redazione</p><p>${escape(item.source)} · <time datetime="2026-12-14">14 dicembre 2026</time></p><h2><a href="${escape(item.url)}">${escape(item.title)}</a></h2><p>${escape(item.summary)}</p><a class="read" href="${escape(item.url)}">Leggi l’articolo →</a></div></article>`;
}
module.exports={slug,valenti,image,alt,article,cover};

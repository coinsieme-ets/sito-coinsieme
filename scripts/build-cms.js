
const monthsMap = {
  gennaio: '01', febbraio: '02', marzo: '03', aprile: '04', maggio: '05', giugno: '06',
  luglio: '07', agosto: '08', settembre: '09', ottobre: '10', novembre: '11', dicembre: '12'
};

function parseArticleDate(item) {
  if (item.date && /^\d{4}-\d{2}-\d{2}/.test(String(item.date).trim())) {
    return String(item.date).trim().slice(0, 10);
  }
  if (item.data && /^\d{4}-\d{2}-\d{2}/.test(String(item.data).trim())) {
    return String(item.data).trim().slice(0, 10);
  }
  const text = (item.sintesi || '') + ' ' + (item.corpoHtml || '');
  const match = text.match(/\b(\d{1,2})\s+(gennaio|febbraio|marzo|aprile|maggio|giugno|luglio|agosto|settembre|ottobre|novembre|dicembre)\s+(\d{4})\b/i);
  if (match) {
    const day = match[1].padStart(2, '0');
    const month = monthsMap[match[2].toLowerCase()];
    const year = match[3];
    if (month) return year + '-' + month + '-' + day;
  }
  return '2024-01-01';
}

const fs = require('fs');
const {rubricaBadge} = require('./article-rubrica');
const path = require('path');
const sharp = require('sharp');
const heicConvert = require('heic-convert');

const root = path.join(__dirname, '..');
const newArticlesDir = path.join(root, 'content', 'articoli');
const rassegnaFile = path.join(root, 'content', 'rassegna', 'notizie-esterne.json');
const articlesDir = path.join(root, 'articoli');
const uploadsDir = path.join(root, 'assets', 'uploads');

function webpPathFor(imagePath) {
  return imagePath.replace(/\.(heic|heif)$/i, '.webp');
}

async function convertHeicUploads() {
  if (!fs.existsSync(uploadsDir)) return 0;
  const files = fs.readdirSync(uploadsDir).filter((name) => /\.(heic|heif)$/i.test(name));
  let converted = 0;
  for (const name of files) {
    const source = path.join(uploadsDir, name);
    const destination = path.join(uploadsDir, webpPathFor(name));
    if (fs.existsSync(destination)) continue;
    const jpegBuffer = await heicConvert({
      buffer: fs.readFileSync(source),
      format: 'JPEG',
      quality: 0.92
    });
    await sharp(jpegBuffer)
      .rotate()
      .webp({ quality: 82, effort: 4 })
      .toFile(destination);
    converted++;
  }
  return converted;
}

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
}

function escapeHtml(value = '') {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function renderInline(value) {
  let text = escapeHtml(value);
  text = text.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
  text = text.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  text = text.replace(/\*([^*]+)\*/g, '<em>$1</em>');
  return text;
}

function markdownToHtml(markdown = '') {
  const trimmed = String(markdown).trim();
  if (/^<[a-z0-9]+/i.test(trimmed)) {
    return trimmed;
  }

  const lines = trimmed.replace(/\r\n?/g, '\n').split('\n');
  const out = [];
  let list = null;

  const closeList = () => {
    if (list) out.push(`</${list}>`);
    list = null;
  };

  for (const raw of lines) {
    const line = raw.trim();
    if (!line) {
      closeList();
      continue;
    }

    const heading = line.match(/^(#{2,4})\s+(.+)$/);
    if (heading) {
      closeList();
      const level = heading[1].length;
      out.push(`<h${level}>${renderInline(heading[2])}</h${level}>`);
      continue;
    }

    const unordered = line.match(/^[-*]\s+(.+)$/);
    if (unordered) {
      if (list !== 'ul') {
        closeList();
        list = 'ul';
        out.push('<ul>');
      }
      out.push(`<li>${renderInline(unordered[1])}</li>`);
      continue;
    }

    const ordered = line.match(/^\d+\.\s+(.+)$/);
    if (ordered) {
      if (list !== 'ol') {
        closeList();
        list = 'ol';
        out.push('<ol>');
      }
      out.push(`<li>${renderInline(ordered[1])}</li>`);
      continue;
    }

    const quote = line.match(/^>\s+(.+)$/);
    if (quote) {
      closeList();
      out.push(`<blockquote>${renderInline(quote[1])}</blockquote>`);
      continue;
    }

    closeList();
    out.push(`<p>${renderInline(line)}</p>`);
  }

  closeList();
  return out.join('\n');
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function loadAllArticles() {
  const editorial=require("./articles-editorial");
  const snapshot=editorial.readSnapshot();
  if (!fs.existsSync(newArticlesDir)) return [];
  const files = editorial.inventory();
  const seen = new Set();

  return files.map(({name,item:source}) => {
    const item = require("./silvia-feste-editoriale").article(editorial.apply(source,name,snapshot));
    assert(item.title && item.title.trim(), `${name}: titolo mancante`);
    
    // Auto-generate slug from title if omitted or empty
    let slug = item.slug ? item.slug.trim() : '';
    if (!slug) {
      slug = item.title.toLowerCase()
        .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
    }
    assert(slug && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug), `${name}: slug non valido (${slug})`);
    assert(item.summary && item.summary.trim(), `${name}: sintesi mancante`);
    assert(item.body && item.body.trim(), `${name}: testo mancante`);
    assert(!seen.has(slug), `${name}: slug duplicato (${slug})`);
    seen.add(slug);

    let image = '';
    let imageIsExternal = false;
    if (item.image) {
      const rawImage = String(item.image).trim();
      const previewOrigin = 'https://coinsieme-ets-preview.netlify.app/';
      if (rawImage.startsWith(previewOrigin)) {
        image = webpPathFor(rawImage.slice(previewOrigin.length).replace(/^\//, ''));
      } else if (/^https?:\/\//i.test(rawImage)) {
        image = rawImage;
        imageIsExternal = true;
      } else {
        image = webpPathFor(rawImage.replace(/^\//, '').replace(/\\/g, '/'));
      }
      if (!imageIsExternal && !fs.existsSync(path.join(root, image))) {
        image = '';
      }
    }

    const articleDate = parseArticleDate(item);

    return {
      ...require("./article-home").editorialFields(item),
      visible: item.visible !== false,
      title: item.title.trim(),
      slug,
      rubrica: item.rubrica || '',
      category: item.category ? String(item.category).trim() : 'Articolo',
      contentType: item.content_type ? String(item.content_type).trim() : 'approfondimento',
      summary: item.summary.trim(),
      body: item.body,
      related_articles: item.related_articles,
      author: item.author ? String(item.author).trim() : '',
      date: articleDate,
      date_verified: item.date_verified,
      updated_at: item.updated_at || '',
      image,
      imageIsExternal,
      imageAlt: item.image_alt ? String(item.image_alt).trim() : (image ? `Immagine per: ${item.title.trim()}` : ''),
      imageCaption: item.image_caption ? String(item.image_caption).trim() : '',
      image_position: item.image_position ? String(item.image_position).trim() : (item.imagePosition ? String(item.imagePosition).trim() : ''),
      social_title: item.social_title ? String(item.social_title).trim() : '',
      social_description: item.social_description ? String(item.social_description).trim() : '',
      home_summary: item.home_summary ? String(item.home_summary).trim() : ''
    };
  });
}

function renderArticle(item, template, published = []) {
  const related = require('./article-related').relatedArticles(item, published);
  const relatedHtml = related.length ? `<nav aria-label="Leggi anche"><h2>Leggi anche</h2><ul>${related.map(a=>`<li><a href="https://www.coinsieme.it/articoli/${encodeURIComponent(a.slug)}/">${escapeHtml(a.title)}</a></li>`).join('')}</ul></nav>` : '';
  const bodyHtml = markdownToHtml(item.body) + relatedHtml;
  const words = bodyHtml.replace(/<[^>]*>/g, ' ').trim().split(/\s+/).length;
  const readingMinutes = Math.max(1, Math.ceil(words / 220));
  const authorHtml = item.author
    ? `<span>di <strong style="color:var(--marrone);">${escapeHtml(item.author)}</strong></span><span aria-hidden="true">·</span>`
    : '';
  const displayDate = require('./article-date').displayDate(item);
  const dateHtml = displayDate.date
    ? `<time datetime="${escapeHtml(displayDate.date)}">${escapeHtml(displayDate.label)}</time><span aria-hidden="true">·</span>`
    : '';
  const imageSrc = item.imageIsExternal ? item.image : `../../${item.image}`;
  const infographic = require('./roma-est-infographic');
  const mobileCover = item.imageIsExternal ? '' : infographic.forCover(item.slug, item.image);
  const imageHtml = item.image
    ? `${mobileCover}<figure${mobileCover ? ' class="roma-infographic-original"' : ''} style="margin:0 0 40px;"><img src="${escapeHtml(imageSrc)}" alt="${escapeHtml(item.imageAlt)}" style="width:100%; height:auto; border-radius:var(--radius-lg);" loading="lazy">${item.imageCaption ? `<figcaption style="margin-top:12px;line-height:1.6;">${escapeHtml(item.imageCaption)}</figcaption>` : ''}</figure>`
    : '';

  const canonicalUrl = `https://www.coinsieme.it/articoli/${item.slug}/`;
  const ogTitle = item.social_title || `${item.title} — Fondazione COINSIEME ETS`;
  const ogDescription = item.social_description || item.summary;
  const ogImage = item.image
    ? (item.imageIsExternal ? item.image : `https://www.coinsieme.it/${item.image.replace(/^\/+/, '')}`)
    : 'https://www.coinsieme.it/assets/hero_inclusion.jpg';
  const encodedCanonicalUrl = encodeURIComponent(canonicalUrl);
  const encodedTitle = encodeURIComponent(`Articolo COINSIEME: ${item.title}`);
  const encodedBody = encodeURIComponent(`Ti condivido questo articolo di Fondazione COINSIEME ETS:\n"${item.title}"\n\n${canonicalUrl}`);

  let html = template
    .replace(/\{\{RUBRICA_HTML\}\}/g, rubricaBadge(item.rubrica))
    .replace(/\{\{TITOLO\}\}/g, escapeHtml(item.title))
    .replace(/\{\{META_DESCRIPTION\}\}/g, escapeHtml(item.summary))
    .replace(/\{\{OG_TITLE\}\}/g, escapeHtml(ogTitle))
    .replace(/\{\{OG_DESCRIPTION\}\}/g, escapeHtml(ogDescription))
    .replace(/\{\{CANONICAL_URL\}\}/g, canonicalUrl)
    .replace(/\{\{OG_IMAGE\}\}/g, escapeHtml(ogImage))
    .replace(/\{\{ENCODED_CANONICAL_URL\}\}/g, encodedCanonicalUrl)
    .replace(/\{\{ENCODED_TITLE\}\}/g, encodedTitle)
    .replace(/\{\{ENCODED_BODY\}\}/g, encodedBody)
    .replace(/\{\{AUTORE_HTML\}\}/g, authorHtml)
    .replace(/\{\{DATA_HTML\}\}/g, dateHtml)
    .replace(/\{\{TEMPO_LETTURA\}\}/g, String(readingMinutes))
    .replace(/\{\{IMMAGINE_HTML\}\}/g, imageHtml)
    .replace(/\{\{CORPO_HTML\}\}/g, bodyHtml)
    .replace(/\{\{SCHEMA_AUTORE\}\}/g, item.author ? `"author": { "@type": "Person", "name": ${JSON.stringify(item.author)} },` : '')
    .replace(/\{\{SCHEMA_DATA\}\}/g, require('./article-date').schemaDates(item));

  if (mobileCover) html = html.replace('</head>', infographic.stylesheet + '</head>');
  html = require("./guide-whatsapp").enhance(html,item.slug);
  assert(!/\{\{[A-Z_]+\}\}/.test(html), `${item.slug}: segnaposto template residuo`);
  return html;
}

function buildCard(item) {
  const title = escapeHtml(item.title);
  const category = escapeHtml(item.category || 'Articolo');
  const imageType = item.imageType || (item.image ? 'photo' : 'text');
  const imageAvailable = item.image && (item.imageIsExternal || fs.existsSync(path.join(root, item.image)));
  const cardImageSrc = item.imageIsExternal ? item.image : `/${item.image}`;

  let topVisual = '';
  if (imageType === 'document' && imageAvailable) {
    topVisual = `<div class="archivio-card-image-wrap archivio-card-doc-wrap">
      <img src="${escapeHtml(cardImageSrc)}" alt="${title}" class="archivio-card-image-doc" loading="lazy" width="600" height="337">
    </div>`;
  } else if (imageType === 'photo' && imageAvailable) {
    topVisual = `<div class="archivio-card-image-wrap">
      <img src="${escapeHtml(cardImageSrc)}" alt="${title}" class="archivio-card-image" loading="lazy" width="600" height="337">
    </div>`;
  } else if (imageType === 'graphic') {
    topVisual = `<div class="archivio-card-graphic-wrap" aria-hidden="true">
      <div class="archivio-card-graphic-circle">
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>
      </div>
    </div>`;
  }

  const wrapperClass = topVisual ? 'archivio-card-content' : 'archivio-card-text-only';
  return `<a href="/articoli/${escapeHtml(item.slug)}/" class="archivio-card archivio-card-link" data-rubrica="${escapeHtml(item.rubrica || '')}" data-title="${escapeHtml(item.title.toLowerCase())}">
    ${topVisual}
    <div class="${wrapperClass}">
      <div class="archivio-card-meta">${category}</div>${rubricaBadge(item.rubrica)}
      <h2 class="archivio-card-title">${title}</h2>
      <div class="archivio-card-action">Leggi l'articolo <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M12 5l7 7-7 7"/></svg></div>
    </div>
  </a>`;
}

// Homepage-only derivatives: originals and article/social metadata remain untouched.
async function prepareHomeImages(items) {
  const output = path.join(root, 'assets', 'home', 'generated');
  for (const item of items) {
    if (!item.image || item.imageIsExternal) continue;
    const source = path.resolve(root, item.image.replace(/^\//, ''));
    if (!source.startsWith(root + path.sep) || !fs.existsSync(source)) continue;
    try {
      const buffer = fs.readFileSync(source);
      const hash = require('crypto').createHash('sha256').update(buffer).digest('hex').slice(0, 16);
      fs.mkdirSync(output, { recursive: true });
      const variants = [];
      for (const width of [320, 640, 1120]) {
        const filename = `${hash}-${width}.webp`;
        const destination = path.join(output, filename);
        if (!fs.existsSync(destination)) {
          await sharp(buffer).rotate().resize({width}).webp({quality: 80}).toFile(destination);
        }
        variants.push(`/assets/home/generated/${filename} ${width}w`);
      }
      item.home_image_src = `/assets/home/generated/${hash}-640.webp`;
      item.home_image_srcset = variants.join(', ');
    } catch (error) {
      console.warn(`Homepage image fallback for ${item.slug}: ${error.message}`);
    }
  }
}

function buildHomeSection(items) {
  if (!items?.length) return '<p>Nessun articolo disponibile.</p>';
  const card = (item, featured) => {
    const title = escapeHtml(item.title);
    const url = `/articoli/${escapeHtml(item.slug)}/`;
    const src = item.home_image_src || (item.image ? (item.imageIsExternal ? item.image : `/${item.image.replace(/^\//, '')}`) : '');
    const responsive = item.home_image_srcset ? ` srcset="${escapeHtml(item.home_image_srcset)}" sizes="${featured ? '(max-width: 600px) calc(100vw - 32px), (max-width: 1120px) calc((100vw - 60px) / 2), 526px' : '(max-width: 600px) 100px, (max-width: 1000px) calc((100vw - 56px) / 2), 252px'}"` : '';
    const image = src ? `<img src="${escapeHtml(src)}" alt="${escapeHtml(item.imageAlt || '')}" width="800" height="450"${responsive} loading="lazy" decoding="async" style="object-position:${escapeHtml(item.image_position || 'center center')}">` : '<span class="home-editorial-no-image" aria-hidden="true">COINSIEME</span>';
    const badge = rubricaBadge(item.rubrica) || `<span class="badge">${escapeHtml(item.category || 'Approfondimento')}</span>`;
    const shownDate = require('./article-date').displayDate(item);
    const date = shownDate.date ? `<time datetime="${escapeHtml(shownDate.date)}">${escapeHtml(shownDate.label)}</time>` : '';
    return `<article class="${featured ? 'conoscenza-featured-card' : 'conoscenza-compact-card'}">
      <div class="home-editorial-image">${image}</div>
      <div class="home-editorial-body">
        <div class="home-editorial-badge">${badge}</div>
        <h3><a href="${url}">${title}</a></h3>
        ${featured ? `<p class="home-editorial-summary">${escapeHtml(item.home_summary || item.summary || '')}</p><div class="article-card-meta">${date}${item.author ? `<span>di ${escapeHtml(item.author)}</span>` : ''}</div>` : ''}
        <a class="home-editorial-link" href="${url}" aria-label="Leggi: ${title}">Leggi l’articolo <span aria-hidden="true">→</span></a>
      </div>
    </article>`;
  };
  return `<div class="home-editorial-primary">${items.slice(0, 2).map(x => card(x, true)).join('\n')}</div>
    ${items.length > 2 ? `<div class="home-editorial-secondary">${items.slice(2, 6).map(x => card(x, false)).join('\n')}</div>` : ''}`;
}

const ALLOWED_RASSEGNA_STATI = new Set(['segnalata', 'da_verificare', 'da_valutare', 'approvata', 'pubblica', 'pubblicata', 'scartata', 'archiviata']);

function formatDateIt(dateStr) {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}/.test(String(dateStr).trim())) {
    return dateStr || '';
  }
  const clean = String(dateStr).trim().slice(0, 10);
  return new Date(`${clean}T12:00:00Z`).toLocaleDateString('it-IT', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC'
  });
}

function loadRassegnaNews() {
  if (!fs.existsSync(rassegnaFile)) return [];
  const raw = readJson(rassegnaFile);
  assert(Array.isArray(raw), 'content/rassegna/notizie-esterne.json deve contenere un array.');

  return raw.map((item, idx) => {
    const stato = (item.stato || 'da_valutare').trim().toLowerCase();
    assert(ALLOWED_RASSEGNA_STATI.has(stato), `Notizia rassegna #${idx + 1} (${item.id || item.titolo_editoriale || 'senza id'}): stato "${stato}" non valido. Valori ammessi: ${[...ALLOWED_RASSEGNA_STATI].join(', ')}`);

    const data_fonte = item.data_fonte ? String(item.data_fonte).trim() : '';
    const data_pubblicazione = item.data_pubblicazione ? String(item.data_pubblicazione).trim() : data_fonte;
    const priorita = (item.priorita || 'media').trim().toLowerCase();
    const posizione_sito = (item.posizione_sito || 'home_normale').trim().toLowerCase();
    const ordine_editoriale = typeof item.ordine_editoriale === 'number' ? item.ordine_editoriale : (parseInt(item.ordine_editoriale, 10) || 999);
    const mantieni_in_evidenza_fino_al = item.mantieni_in_evidenza_fino_al ? String(item.mantieni_in_evidenza_fino_al).trim() : '';
    const immagine_in_evidenza = (item.immagine_in_evidenza || item.immagine_news || item.image_url || item.thumbnail || '').trim();

    return {
      id: item.id ? String(item.id).trim() : `notizia-${idx + 1}`,
      categoria: item.categoria ? String(item.categoria).trim() : 'Welfare',
      // Keep the same section and record links used by the incremental news overlay.
      sezione: item.sezione || '',
      notizie: Array.isArray(item.notizie) ? item.notizie : [],
      segnalazioni: Array.isArray(item.segnalazioni) ? item.segnalazioni : [],
      data_fonte,
      data_pubblicazione,
      titolo_originale: item.titolo_originale ? String(item.titolo_originale).trim() : '',
      titolo_editoriale: item.titolo_editoriale ? String(item.titolo_editoriale).trim() : (item.titolo_originale ? String(item.titolo_originale).trim() : ''),
      fonte: item.fonte ? String(item.fonte).trim() : 'Fonte esterna',
      url_fonte: item.url_fonte ? String(item.url_fonte).trim() : '#',
      sintesi_editoriale: item.sintesi_editoriale ? String(item.sintesi_editoriale).trim() : '',
      rilevanza_coinsieme: item.rilevanza_coinsieme ? String(item.rilevanza_coinsieme).trim() : '',
      immagine_in_evidenza,
      immagine_news: immagine_in_evidenza,
      stato,
      priorita,
      posizione_sito,
      ordine_editoriale,
      mantieni_in_evidenza_fino_al
    };
  });
}

function getSortedApprovedItems(items) {
  const todayIso = new Date().toISOString().slice(0, 10);
  const posWeight = {
    'home_principale': 1,
    'home_evidenza': 2,
    'home_normale': 3,
    'solo_rassegna': 4
  };
  const prioWeight = {
    'alta': 1,
    'media': 2,
    'bassa': 3
  };

  return (items || [])
    .map((item, idx) => ({ item, idx }))
    .filter(({ item }) => {
      if(require('./news-editorial-guard').needsReview(item))return false;
      // Solo record pubblicabili ('pubblicata' o 'pubblica'; 'approvata' non va online fino ad autorizzazione esplicita)
      if (item.stato !== 'pubblicata' && item.stato !== 'pubblica') return false;
      // Programmazione futura: non mostrare prima della data_pubblicazione
      if (item.data_pubblicazione && item.data_pubblicazione > todayIso) return false;
      // Campi minimi
      if (!item.url_fonte || !/^https?:\/\//i.test(String(item.url_fonte).trim())) return false;
      if (!item.titolo_editoriale && !item.titolo_originale) return false;
      if (!item.fonte) return false;
      return true;
    })
    .sort((a, b) => {
      const itemA = a.item;
      const itemB = b.item;

      // 1. Posizione sito
      const posA = posWeight[itemA.posizione_sito] || 3;
      const posB = posWeight[itemB.posizione_sito] || 3;
      if (posA !== posB) return posA - posB;

      // 2. Pin attivo (mantieni_in_evidenza_fino_al >= today per posizioni home)
      const aPinned = (itemA.mantieni_in_evidenza_fino_al && itemA.mantieni_in_evidenza_fino_al >= todayIso && (itemA.posizione_sito === 'home_principale' || itemA.posizione_sito === 'home_evidenza')) ? 0 : 1;
      const bPinned = (itemB.mantieni_in_evidenza_fino_al && itemB.mantieni_in_evidenza_fino_al >= todayIso && (itemB.posizione_sito === 'home_principale' || itemB.posizione_sito === 'home_evidenza')) ? 0 : 1;
      if (aPinned !== bPinned) return aPinned - bPinned;

      // 3. Ordine editoriale manuale
      const ordA = typeof itemA.ordine_editoriale === 'number' ? itemA.ordine_editoriale : 999;
      const ordB = typeof itemB.ordine_editoriale === 'number' ? itemB.ordine_editoriale : 999;
      if (ordA !== ordB) return ordA - ordB;

      // 4. Priorità editoriale
      const pA = prioWeight[itemA.priorita] || 2;
      const pB = prioWeight[itemB.priorita] || 2;
      if (pA !== pB) return pA - pB;

      // 5. Data pubblicazione o data fonte decrescente
      const dateA = itemA.data_pubblicazione || itemA.data_fonte || '';
      const dateB = itemB.data_pubblicazione || itemB.data_fonte || '';
      const dateDiff = dateB.localeCompare(dateA);
      if (dateDiff !== 0) return dateDiff;

      return a.idx - b.idx;
    })
    .map(({ item }) => item);
}

function getHomeHeroItem(items) {
  const approved = getSortedApprovedItems(items);
  // Filtra solo le notizie ammissibili in Homepage (esclude categoricamente 'solo_rassegna')
  const homeEligible = approved.filter(i => i.posizione_sito !== 'solo_rassegna');
  if (homeEligible.length === 0) return null;

  // Cerca la prima 'home_principale', altrimenti prende la prima notizia per gerarchia
  const principale = homeEligible.find(i => i.posizione_sito === 'home_principale');
  return principale || homeEligible[0];
}

function buildRassegnaSection(items) {
  const {renderHomeNews,selectHomeNews}=require('./home-news');
  return renderHomeNews(selectHomeNews(require('./home-feature').loadHomeItems(items)));
}

function buildTopNewsBar(items) {
  const todayDateIt = getTodayDateIt();
  const todayIso = new Date().toISOString().slice(0, 10);

  return `<aside id="top-news-bar" class="top-news-bar" aria-label="Aggiornamento in tempo reale e data odierna">
  <div class="container">
    <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:10px;">
      <div style="display:inline-flex; align-items:center; gap:10px; font-size:0.86rem;">
        <span class="top-news-live-tag">
          <span class="pulse-dot" aria-hidden="true"></span>
          <span>OGGI</span>
        </span>
        <span class="top-news-divider" aria-hidden="true">·</span>
        <time class="top-news-date" id="top-news-live-date" datetime="${todayIso}">${todayDateIt}</time>
        <span class="top-news-divider" aria-hidden="true">·</span>
        <span class="top-news-clock" id="top-news-live-clock" aria-label="Ora corrente">10:20</span>
      </div>
      <div style="font-size:0.80rem; color:var(--grigio-testo); display:inline-flex; align-items:center; gap:6px;">
        <span style="display:inline-block; width:6px; height:6px; border-radius:50%; background:var(--terracotta);" aria-hidden="true"></span>
        <span>Aggiornato in tempo reale</span>
      </div>
    </div>
  </div>
</aside>
<script>
  (function() {
    function updateTopClock() {
      var clockEl = document.getElementById('top-news-live-clock');
      var dateEl = document.getElementById('top-news-live-date');
      if (!clockEl && !dateEl) return;
      var now = new Date();
      if (clockEl) {
        var h = String(now.getHours()).padStart(2, '0');
        var m = String(now.getMinutes()).padStart(2, '0');
        clockEl.textContent = h + ':' + m;
      }
      if (dateEl) {
        try {
          var options = { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' };
          var dStr = now.toLocaleDateString('it-IT', options);
          dateEl.textContent = dStr.charAt(0).toUpperCase() + dStr.slice(1);
        } catch(e) {}
      }
    }
    updateTopClock();
    setInterval(updateTopClock, 30000);
  })();
</script>`;
}

function getTodayDateIt() {
  const now = new Date();
  const options = { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Rome' };
  const str = now.toLocaleDateString('it-IT', options);
  return str.charAt(0).toUpperCase() + str.slice(1);
}

function buildHeroImage(items) {
  return `<img src="assets/hero_inclusion.jpg?v=20260907e" alt="Gruppo di lavoro, accoglienza e cooperazione sociale Fondazione COINSIEME ETS" width="1376" height="768" class="hero-main-photo" loading="eager">`;
}

function resolveNewsImage(item) { return require("./news-images").resolveNewsImage(item); }

function buildDailyNewsCard(items) {
  const {selectHomeFeature,loadHomeItems}=require("./home-feature");
  const latest = selectHomeFeature(loadHomeItems(items));
  if (!latest) {
    return `<section id="focus-news" class="news-highlight-section" style="display:none;" aria-hidden="true"></section>`;
  }

  const title = escapeHtml(latest.titolo_editoriale || latest.titolo_originale);
  const summary = escapeHtml(latest.sintesi_editoriale || '');
  const url = escapeHtml(latest.url_fonte || '#');
  const source = escapeHtml(latest.fonte || 'Fonte ufficiale');
  const formattedDate = formatDateIt(latest.data_pubblicazione || latest.data_fonte);
  const catText = `${latest.categoria || ''} ${latest.titolo_editoriale || ''}`.toLowerCase();

  const thumbSrc = escapeHtml(resolveNewsImage(latest));

  let badgeLabel = 'Welfare & Diritti';
  if (/domotic/i.test(catText)) {
    badgeLabel = 'Domotica Sociale';
  } else if (/software|caa|digit|sintesi|inps|riforma/i.test(catText)) {
    badgeLabel = 'Tecnologie & Diritti';
  } else if (/lavoro|scuola|cooperaz|metide/i.test(catText)) {
    badgeLabel = 'Inclusione & Lavoro';
  } else if (/duchenne|ricerca|cura|malatt/i.test(catText)) {
    badgeLabel = 'Ricerca & Famiglie';
  }

  const tagLabel = 'Primo Piano';

  return `<section id="focus-news" class="news-highlight-section" aria-label="Notizia in evidenza del giorno">
  <div class="container">
    <div class="news-highlight-card">
      
      <div class="news-thumb-wrap">
        <img src="${thumbSrc}" class="news-thumb-img" alt="${title}" loading="lazy">
        <span class="news-thumb-badge">${badgeLabel}</span>
      </div>

      <div class="news-content-body">
        <div class="news-top-meta">
          <span class="news-source-tag">${tagLabel}</span>
          <span aria-hidden="true">·</span>
          <span>Fonte: <strong>${source}</strong></span>
          ${formattedDate ? `<span aria-hidden="true">·</span><time datetime="${escapeHtml(latest.data_pubblicazione || latest.data_fonte)}">${escapeHtml(formattedDate)}</time>` : ''}
        </div>
        <h2 class="news-title-rich">
          <a href="${url}" target="_blank" rel="noopener noreferrer">${title}</a>
        </h2>
        <p class="news-desc-rich">
          ${summary}
        </p>
        <div class="news-cta-row">
          <a href="${url}" target="_blank" rel="noopener noreferrer" class="news-cta-btn">
            Leggi l'aggiornamento completo sulla fonte ufficiale <span aria-hidden="true">→</span>
            <span class="sr-only">(apre in una nuova scheda)</span>
          </a>
        </div>
      </div>

    </div>
  </div>
</section>`;
}

async function main() {
  const convertedImages = await convertHeicUploads();
  const loadedArticles = loadAllArticles();
  // Never withdraw an existing generated page implicitly.
  for(const item of loadedArticles.filter(a=>!a.visible)){
    if(fs.existsSync(path.join(articlesDir,item.slug,"index.html")))
      throw Error("Ritiro articolo gia pubblicato non supportato: "+item.slug);
  }
  const allArticles = loadedArticles.filter(a=>a.visible);
  const articleTemplate = fs.readFileSync(path.join(root, 'templates', 'articolo-template.html'), 'utf8');

  for (const item of allArticles) {
    const outputDir = path.join(articlesDir, item.slug);
    fs.mkdirSync(outputDir, { recursive: true });
    fs.writeFileSync(path.join(outputDir, 'index.html'), renderArticle(item, articleTemplate, allArticles), 'utf8');
  }

  const allForIndex = allArticles.map((item) => ({
    title: item.title,
    slug: item.slug,
    rubrica: item.rubrica || '',
    category: item.category || 'Articolo',
    image: item.image ? String(item.image).replace(/^\//, '') : '',
    imageType: item.image ? 'photo' : 'text'
  })).sort((a, b) => a.title.localeCompare(b.title, 'it'));

  const archiveTemplate = fs.readFileSync(path.join(root, 'templates', 'archivio-articoli-template.html'), 'utf8');
  const archiveHtml = archiveTemplate
    .replace('{{COUNT}}', String(allForIndex.length))
    .replace('{{CARDS}}', allForIndex.map(buildCard).join('\n'));
  fs.writeFileSync(path.join(root, 'articoli.html'), archiveHtml, 'utf8');

  // Article pages, archive and withdrawal protection above remain unchanged.
  const rassegnaItems = loadRassegnaNews();
  const imageItems = process.env.RASSEGNA_TARGETED_BUILD === '1'
    ? require('./rassegna-overlay').imageItems(rassegnaItems, readJson(path.join(root, 'scratch/publication-manifest.json')))
    : rassegnaItems;
  await require("./news-images").refreshNewsImages(imageItems);
  const approvedRassegna = getSortedApprovedItems(rassegnaItems);
  // Validates the same Airtable snapshot, rendered links and privacy block.
  const homepage=await require('./build-homepage').build();
  require('./build-segnalazioni-pages').build(root);
  require('./build-assistenza-digitale').build();
  await require('./editorial-calendar').build();
  assert(fs.existsSync(path.join(root,'content/seo-priorita.json')), 'Configurazione SEO persistente mancante');
  console.log('SEO:', require('./build-seo').build(root, allArticles));
  console.log('Sezioni news e diritti:',require('./news-sections').apply(root,{selection:homepage.state.selection.news,dataset:require('./home-feature').loadHomeItems(rassegnaItems)}));
  console.log('Impaginazione homepage:',require('./home-layout').apply(root));
  console.log('Controllo diritti news:',require('./check-news-rights').verify(root));
  require('node:child_process').execFileSync(process.platform==='win32'?'python':'python3',[path.join(__dirname,'sitemap-public.py'),root]);

  console.log(`Build CMS completata: ${allArticles.length} articoli interni, ${allForIndex.length} card nell'archivio, homepage dinamica, ${rassegnaItems.length} notizie (${approvedRassegna.length} approvate/online), ${convertedImages} HEIC/HEIF convertiti in WebP.`);
}

module.exports={buildCard,renderArticle,parseArticleDate,loadAllArticles,buildHomeSection,main};
if(require.main===module)main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});

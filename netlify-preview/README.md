# Anteprime Netlify separate dalla produzione

Netlify non deve eseguire il generatore CMS di produzione, ricevere credenziali Airtable o distribuire la radice del repository.

La build scarica esclusivamente risposte HTTP pubbliche correnti da https://www.coinsieme.it, partendo dall'inventario dell'ultimo rilascio verificato e seguendo sitemap e riferimenti pubblici. I file ritirati con 404/410 non vengono recuperati dal checkout. Una risposta transitoria viene ritentata, non sostituita con contenuti locali potenzialmente superati. Non vengono lette le bozze del CMS.

Output isolato: `_netlify-preview`. Nessun contenuto di `content`, `scratch`, `docs`, `preview`, `admin`, `.git`, `node_modules` o dei pacchetti di rilascio viene copiato. Il rapporto con hash delle risposte resta in `scratch/netlify-preview-report.json`, fuori dal sito.

`overrides.json` e inizialmente vuoto: pertanto una Deploy Preview di questo intervento mostra la copia corrente del sito pubblico, non pretende di rappresentare automaticamente tutte le modifiche della pull request. Per una successiva prova UI, aggiungere solo i file espressamente approvati con oggetti `{ "path": "css/esempio.css", "sha256": "64 caratteri esadecimali", "reason": "approvazione e motivo" }`. Il contenuto deve corrispondere esattamente all'hash. Homepage, articoli, rassegna e dati JSON non sono sostituibili: richiedono il normale collaudo editoriale protetto. Se occorre un'anteprima editoriale privata, usare il percorso privato concordato, non questa copia Netlify.

L'URL Netlify non e una protezione di accesso. Noindex e robots non equivalgono a una password: per questo si usano solo contenuti gia pubblici ed eventuali override UI esplicitamente autorizzati per tale visibilita. Un avviso distingue l'anteprima dal sito ufficiale. Le intestazioni bloccano indicizzazione, invio dei moduli, frame e connessioni di rete esterne degli script; non vengono inviati eventi ai sistemi analitici della produzione.

La configurazione ignora i contesti Netlify production e branch-deploy; solo deploy-preview puo costruire. Anche se un hook ignorasse il comando ignore, lo script rifiuta i contesti diversi da deploy-preview. Le sincronizzazioni e i workflow GitHub Pages non sono modificati.

Verifiche: `node --test scripts/netlify-preview.test.js`; suite completa senza esclusioni con il comando gia in uso nel repository. Build reale locale: impostare `CONTEXT=deploy-preview` ed eseguire `node scripts/build-netlify-preview.js`.

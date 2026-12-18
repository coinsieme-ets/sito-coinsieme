# Turismo accessibile: pubblicazione e manutenzione

## Perimetro approvato

- Ricerca Turismo senza filtri locali, con tre riferimenti informativi.
- Quattro proposte commerciali del 18 dicembre 2026: MSC Fantasia, MSC Splendida, Portogallo e Marocco LP Tour. Priorita Roma e Civitavecchia.
- Prezzi pubblicati indicativi, cabine ordinarie distinte dalle adattate; dati da confermare evidenziati. Nessun posto o servizio assistenziale garantito.
- Nessuna immagine di terzi e nessuna prenotazione o trasmissione di dati personali.

## Rilascio

Il workflow Turismo accessibile - rilascio isolato acquisisce l'ultimo artefatto pubblicato, ne confronta ogni file online e sovrappone soltanto i cinque file vincolati in approved.json. L'HTML puo cambiare solo per tre import esatti; socialita.js deve corrispondere alla versione di base prevista. Non si rigenerano homepage, news, articoli o altri contenuti.

Prima del deploy: suite completa, snapshot editoriale in sola lettura, confronto base, collaudo browser 320/390/1440 al 100/200%, verifica privacy, recupero artefatto esatto e SHA-256, ulteriore confronto di freschezza, identita dell'albero con main e con la richiesta convalidata. Concorrenza nel gruppo pages esistente, senza cancellare esecuzioni. Dopo il deploy verifica byte per byte dell'intero sito. Qualsiasi difformita interrompe il processo.

L'artefatto precedente rimane identificato nella ricevuta rassegna-base.json, con ID, digest e inventario per un eventuale ripristino controllato. Non riutilizzare uno ZIP vecchio senza preservare le news successive.

## Verifiche periodiche

1. Cloud GitHub: workflow Controllo mensile Turismo accessibile, giorno 15 alle 07:20 UTC (08:20 inverno, 09:20 estate italiana), soggetto ai normali ritardi del pianificatore GitHub. Funziona a PC spento. Controlla raggiungibilita delle fonti, date e scadenza della revisione; apre una sola issue di revisione per mese, aggiornandola senza duplicarla. Conserva il rapporto JSON per 90 giorni. Non dispone di permessi Pages o di scrittura del codice e non pubblica nulla.
2. Revisione editoriale: cercare nuove proposte concrete; ricontrollare programmi, prezzi totali, disponibilita adattata, trasporti, ausili, assistenza, sbarchi, condizioni e penali. Priorita Roma/Civitavecchia. Preparare aggiornamenti per approvazione della Presidenza. HTTP 200 non prova questi elementi.
3. E stato predisposto anche un richiamo editoriale in questa conversazione il 15 del mese alle 09:00 italiane. Il pianificatore lo ha registrato come device-only: questa ricerca assistita dipende quindi dal dispositivo e NON sostituisce il controllo cloud.
4. Sul sito, le proposte con giorno di partenza trascorso vengono escluse; superata reviewBy l'intera selezione e sospesa in attesa di revisione. Aggiornamento al ritorno sulla pagina e ogni minuto. Il primo termine di revisione e il 18 gennaio 2027, con controllo programmato tre giorni prima. Non rinnovare checkedAt/reviewBy sulla sola base della raggiungibilita tecnica.

## Autorizzazioni e invarianti

Nessuna modifica ad Airtable, selezione/briefing, sincronizzazioni news o Metricool. I tre workflow nuovi sono limitati al rilascio approvato e alla verifica mensile. Non attivano servizi a pagamento. Le notifiche delle issue e dei fallimenti dipendono dalle preferenze GitHub dell'account; non e stata attivata una nuova mailing list.

## Controlli storici

Restano invariati i digest delle vecchie schede. L'adattatore turismo-history valida i tre record turistici modificati/aggiunti e ricostruisce solo per i test la vista precedente, mantenendo i vincoli sui record non coinvolti. I conteggi attuali passano da 83 a 85, senza eliminazioni. I tre import approvati vengono sottratti soltanto nei confronti storici HTML; i cinque file correnti hanno hash espliciti. La normalizzazione LF del checkout non altera i digest canonici dei rilasci precedenti.

# Briefing unificato

## Attivazione

Il workflow `daily-briefing-mail.yml` usa un solo selettore per candidati RSS,
Notizie pendenti e Segnalazioni Maurizio con metadati verificabili. Un semplice
link senza data, fonte e sintesi non diventa una notizia verificata per deduzione.
Le categorie ammesse sono quelle concordate; anomalie e motivi di esclusione
rimangono nel report privato. La futura sezione `domotica_innovazione` e esclusa
per default: nessun campo o contenuto della terza spalla viene attivato.

`simulate` legge soltanto: non crea record, non cambia stati o gruppi e non invia.
`preview` prepara un batch reale, marcando solo data_briefing/gruppo_briefing dei
record scelti e creando in da_valutare solo fonti effettivamente nuove.
`send` richiede il manifest privato gia caricato come artifact, lo rilegge e
confronta tutti i campi editoriali prima dell'invio. I tre entry point CLI
briefing-mail, daily-briefing e ingest-candidati convergono sul flusso unificato.
Le funzioni legacy esportate rimangono per test e compatibilita, non sono il
percorso CLI di produzione.

## Sicurezza

- Mai modificare id originali, fonti, decisioni o stato dei record riutilizzati.
- Le proposte non scelte restano disponibili, rivalutate finche attuali.
- Una decisione precedente sulla stessa notizia prevale su un nuovo duplicato.
- Nessuna selezione autorizza pubblicazione o attiva il relativo trigger.
- Massimo cinque, soglia 45, date valide entro sette giorni e deduplica per
  URL canonico, alias e titolo; conservati i veti editoriali esistenti.
- Il controllo orario usa Europe/Rome: nessuna email prima delle 06:30,
  inclusa l'ora legale; sono ammessi recuperi piu tardi nella stessa data.
- Tutti gli avvii del workflow condividono `concurrency: daily-briefing`.
- Il manifest congelato risiede negli artifact privati (35 giorni), non in Pages.
  Un errore di preparazione/artifact, una decisione cambiata o un hash diverso
  bloccano l'invio, senza ricostruire silenziosamente un'altra mail.
- Provider: chiave giornaliera `coinsieme-briefing-DATA` e payload congelato.
  Resend conserva le chiavi per 24 ore; tutti i recuperi consentiti di un giorno
  sono entro tale periodo. Non si ritenta un batch di ieri il giorno successivo.
- Una risposta persa si recupera con lo stesso payload e la stessa chiave;
  mai cambiare mittente automaticamente nel nuovo percorso.
- La ricevuta viene scritta atomicamente. Il gruppo corrente si aggiorna solo
  dopo accettazione, e la rotazione dei metadati e ripetibile dopo un errore.
- Accettazione del provider non significa consegna in casella. In caso di stato
  incerto o artifact mancante il job fallisce: serve riconciliazione, non un
  invio aggiuntivo. Le notifiche di errore GitHub restano operative.

## Ripristino

Baseline precedente all'intervento: `7ac75302c48b96c9852d78aab2524f40a83ecfba`.
Un ripristino va eseguito come revert mirato dei soli file di questo intervento,
preservando le pubblicazioni e i commit editoriali successivi. Non sovrascrivere
main con una vecchia copia del sito e non cancellare i marker preparato/corrente
se un invio e incerto. Prima riconciliare il manifest, la ricevuta e il provider.

Gli stati Airtable non richiedono rollback: il selettore non li promuove.
L'eventuale ripristino della vista Da decidere usa l'azione reversibile registrata
nel rapporto privato di rilascio, non una modifica massiva dei record.

## Collaudo

Suite completa:
`node -r ./scripts/test-support/offline.js --test scripts/*.test.js preview/home-dinamica/selection.test.js`

Il workflow `briefing-unified-validation.yml` esegue la suite e una simulazione
online con sole letture Airtable. Non riceve la credenziale Resend e non ha
permessi di deploy o di scrittura del repository.

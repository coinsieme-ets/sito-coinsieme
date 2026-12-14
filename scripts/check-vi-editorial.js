'use strict';
const editorial = require('./articles-editorial');

function snapshot(articles, records) {
  const result = {generatedAt:new Date().toISOString(), articles:{}};
  for (const article of articles) {
    const matches = records.filter(record => record.fields.id_cms === article.name);
    if (matches.length !== 1) throw Error('Autorizzazione mancante o duplicata: '+article.name);
    result.articles[article.name] = {hash:article.hash, recordId:matches[0].id, ...editorial.decision(matches[0].fields)};
  }
  return result;
}

async function check(site) {
  const token = process.env.AIRTABLE_PERSONAL_ACCESS_TOKEN;
  if (!token) throw Error('Credenziale Airtable mancante per la verifica in sola lettura');
  const api = require('./publish-segnalazioni').createApi(token);
  const records = [];
  let offset;
  do {
    // GET only: do not call sync(), which can update metadata in Airtable.
    const page = await api(editorial.TABLE+'?pageSize=100'+(offset?'&offset='+encodeURIComponent(offset):''));
    if (!Array.isArray(page.records)) throw Error('Risposta editoriale incompleta');
    records.push(...page.records);
    offset = page.offset;
  } while (offset);
  require('./editorial-calendar').cachePrivate(records);
  const articles = editorial.inventory();
  const current = snapshot(articles, records);
  // Read-only validation: never remove images or modify the isolated package.
  require('./check-editorial-privacy').check(require('node:path').resolve(site), articles, current);
  console.log('Riservatezza editoriale verificata tramite sola lettura Airtable; pacchetto invariato.');
}

module.exports = {snapshot};
if (require.main === module) check(process.argv[2]).catch(error => {console.error(error.message);process.exitCode=1;});

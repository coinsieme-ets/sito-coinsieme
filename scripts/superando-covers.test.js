const {test}=require('node:test'),assert=require('node:assert/strict');
const {normalized}=require('./check-superando-release');
test('collaudo differenziale copertine: ignora solo presentazione e crediti, non contenuti o link',()=>{
 const before='<head><title>SEO invariato</title></head><body><main><h1>Titolo</h1><div class="news-page-graphic"><svg></svg></div><p>Sintesi</p><a href="https://source.example">Fonte</a></main></body>';
 const after=before.replace('<div class="news-page-graphic"><svg></svg></div>','<figure class="news-page-cover"><img src="/assets/approved.png"></figure><p class="info-photo-credit">Immagine: Superando.it</p>');
 assert.equal(normalized(before),normalized(after));
 assert.notEqual(normalized(before),normalized(after.replace('Sintesi','ALTERATA')));
 assert.notEqual(normalized(before),normalized(after.replace('https://source.example','https://other.example')));
 assert.notEqual(normalized(before),normalized(after.replace('SEO invariato','SEO alterato')));
});

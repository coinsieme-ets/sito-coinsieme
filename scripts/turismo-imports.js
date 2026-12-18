'use strict';
const assert=require('node:assert/strict'),{tags}=require('../release-turismo/imports.json');
exports.restore=html=>{html=require('./sportello-contact-content').restore(html);assert.equal(html.split(tags).length,2,'Import Turismo assenti, duplicati o alterati');return html.replace(tags,'');};

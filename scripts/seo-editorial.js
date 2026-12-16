'use strict';
const path=require('node:path'),{execFileSync}=require('node:child_process');
function restoreHistorical(html,file){
 return execFileSync(process.platform==='win32'?'python':'python3',[
  path.join(__dirname,'seo-editorial.py'),path.join(__dirname,'..'),'--restore',file
 ],{input:html,encoding:'utf8'});
}
module.exports={restoreHistorical};

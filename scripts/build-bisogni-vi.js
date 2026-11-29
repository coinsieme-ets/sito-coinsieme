const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),file=path.join(root,'anteprima-sportello/index.html');
let html=fs.readFileSync(file,'utf8');
const fragment=fs.readFileSync(path.join(root,'anteprima-sportello/bisogni-vi.html'),'utf8');
html=html.replace(/<!-- VI_START -->[\s\S]*?<!-- VI_END -->\s*/,'');
html=html.replace('<section id="esplora-servizi"','<!-- VI_START -->'+fragment+'<!-- VI_END -->\n<section id="esplora-servizi"');
if(!html.includes('styles/bisogni-vi.css'))html=html.replace('</head>','<link rel="stylesheet" href="/anteprima-sportello/styles/bisogni-vi.css">\n</head>');
html=html.replace('class="btn btn-primary" href="#esplora-servizi">Esplora i servizi</a>','class="btn btn-primary" href="#bisogni-vi">Esplora i servizi</a>');
fs.writeFileSync(file,html);

import fs from 'fs';import {execSync} from 'child_process';
const uni='U+0020-007E,U+00B0,U+00B7,U+2014';for(const w of [400,600])if(!fs.existsSync(`f${w}.woff2`))execSync(`pyftsubset node_modules/@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-${w}-normal.woff2 --unicodes=${uni} --flavor=woff2 --output-file=f${w}.woff2`);
const files=fs.readdirSync('src').filter(f=>f.endsWith('.js')).sort();const src=files.map(f=>fs.readFileSync('src/'+f,'utf8')).join('\n');
let h=fs.readFileSync('src/index.html','utf8');const put=(k,v)=>{h=h.split(k).join(v)};put('__F400__',fs.readFileSync('f400.woff2').toString('base64'));put('__F600__',fs.readFileSync('f600.woff2').toString('base64'));put('__THREE__',fs.readFileSync('node_modules/three/build/three.min.js','utf8').replace(/<\/script/g,'<\\/script'));put('__SRC__',src);
fs.mkdirSync('dist',{recursive:true});fs.writeFileSync('dist/clause43_iditarod_scion.html',h);console.log((h.length/1024|0)+'KB');

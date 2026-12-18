// Node fixture for an unregistered mount. Pass the make-photo root as argument.
// Optionally pass a specific checkout of regions.js as the second argument.
import fs from 'node:fs';
import vm from 'node:vm';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
const directory=new URL('index.html',import.meta.url);
const read=p=>fs.readFileSync(p,'utf8');
const fileModule=url=>import('data:text/javascript;base64,'+Buffer.from(read(url)).toString('base64'));
const checkout=resolve(process.argv[2]||'../../..');
const T=await fileModule(checkout+'/highland-exposure/motion-lab/vendor/three/three.module.js');
let report={},button={};
globalThis.window=globalThis;globalThis.location={href:directory.href};
globalThis.fetch=async url=>({ok:true,json:()=>JSON.parse(read(new URL(url,directory)))});
globalThis.document={getElementById:id=>id=='go'?button:report,createElement:()=>({}),head:{append(s){document.currentScript=s;
 const src=read(new URL(s.src)).replace('import(new URL(\'./packets/\'+name+\'.js\',base).href)',"fileModule(new URL('./packets/'+name+'.js',base))");
 vm.runInThisContext(src);s.onload();
}}};
globalThis.fileModule=fileModule;
let text=read(directory);vm.runInThisContext(text.split('<script>')[1].split('</script>')[0]);
vm.runInThisContext(read(process.argv[3]||checkout+'/atlas/regions.js'));
new Function('T',text.split('<script type="module">')[1].split('</script>')[0].replace(/import \* as T.*;/,''))(T);
await button.onclick();
console.log(report.textContent);
if(window.result!=='pass')process.exit(1);

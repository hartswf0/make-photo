import fs from'fs';const r=new URL('..',import.meta.url).pathname,f=JSON.parse(fs.readFileSync(r+'src/manifest.json'));
const js=s=>s.replace(/<\/script/gi,'<\\/script');let h=fs.readFileSync(r+'src/shell.html','utf8');const css=fs.existsSync(r+'src/style.css')?'<style>'+fs.readFileSync(r+'src/style.css','utf8')+'</style>':'';
const parts=['<script>'+js(fs.readFileSync(r+'vendor/three.min.js','utf8'))+'</script>',...f.map(n=>`<script>/* ==== ${n} ==== */\n`+js(fs.readFileSync(r+'src/'+n,'utf8'))+'\n</script>')];
h=h.replace('<!--STYLE-->',()=>css).replace('<!--SCRIPTS-->',()=>parts.join('\n'));const out=process.argv[2]||r+'index.html';fs.mkdirSync(out.replace(/[^/]*$/,''),{recursive:true});fs.writeFileSync(out,h);console.log(out,(h.length/1024|0)+' KB');

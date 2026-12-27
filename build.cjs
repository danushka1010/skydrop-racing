const fs=require('fs'),esbuild=require('esbuild')
const read=file=>fs.readFileSync(file,'utf8')
const result=esbuild.buildSync({entryPoints:['src/main.js'],bundle:true,loader:{'.jpg':'dataurl','.glb':'binary'},minify:true,legalComments:'none',write:false})
const code=result.outputFiles[0].text.replaceAll('</script','<\\/script')
const credits='<!-- Three.js\n'+read('node_modules/three/LICENSE')+'\nCC0 textures and sky by Poly Haven, see README.md -->'
const html=read('src/ui.html').replace('</style>',()=>read('src/newhud.css')+'</style>').replace('/*APP*/',()=>code).replace('<head>',()=>'<head>'+credits)
fs.writeFileSync('index.html',html)

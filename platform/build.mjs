import {build} from 'esbuild'
import {mkdirSync,copyFileSync} from 'node:fs'
mkdirSync('school-web',{recursive:true})
await build({entryPoints:['platform/main.jsx'],outfile:'school-web/app.js',bundle:true,external:['/scene.svg'],minify:true,jsx:'automatic',define:{'process.env.NODE_ENV':'"production"'},legalComments:'eof'})
for(const name of ['scene.svg','favicon.svg','chess-license.txt'])copyFileSync('public/'+name,'school-web/'+name)
for(const name of ['sw.js','manifest.webmanifest','index.html'])copyFileSync('platform/'+name,'school-web/'+name)
for(const ext of ['js','wasm'])copyFileSync('node_modules/stockfish/src/stockfish-17.1-lite-single-03e3232.'+ext,'school-web/stockfish.'+ext)
for(const name of ['Copying.txt','AUTHORS'])copyFileSync('node_modules/stockfish/'+name,'school-web/'+(name==='AUTHORS'?'AUTHORS.txt':name))

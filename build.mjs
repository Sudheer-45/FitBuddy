import fs from 'node:fs'
import {build} from 'esbuild'
import {createHash} from 'node:crypto'
await build({entryPoints:['main.tsx'],bundle:true,minify:true,outfile:'dist/app.js',jsx:'automatic'})
fs.cpSync('public','dist',{recursive:true})
fs.writeFileSync('dist/index.html',fs.readFileSync('index.html','utf8').replace('./main.tsx','./app.js').replace('</head>','<link rel="stylesheet" href="./app.css"></head>'))
const files=['index.html','app.js','app.css','manifest.webmanifest','mark.svg','icon-192.png','icon-512.png','maskable-512.png','apple-touch-icon.png']
files.push('cloud.json')
const hash=createHash('sha256').update('fitbuddy-5.3.1')
for(const f of files)hash.update(fs.readFileSync('dist/'+f))
fs.writeFileSync('dist/sw.js',`const key='fitbuddy-${hash.digest('hex').slice(0,12)}'
self.oninstall=e=>e.waitUntil(caches.open(key).then(c=>c.addAll(${JSON.stringify(files)})).then(()=>self.skipWaiting()))
self.onmessage=e=>{if(e.data==='activate')e.waitUntil(self.skipWaiting())}
self.onactivate=e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('fitbuddy-')&&k!==key).map(k=>caches.delete(k)))).then(()=>clients.claim()))
self.onfetch=e=>{
 // Let the browser handle live Pages navigations. Keep the cached shell for offline launches.
 if(e.request.mode==='navigate'&&location.hostname.endsWith('.pages.dev')&&navigator.onLine)return
 if(new URL(e.request.url).origin===location.origin&&e.request.method==='GET')
 e.respondWith(caches.open(key).then(c=>c.match(e.request.mode==='navigate'?'index.html':e.request)).then(r=>r||fetch(e.request)))
}`)

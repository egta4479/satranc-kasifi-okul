const cache='kasif-static-v2'
const paths=['/','/app.js','/app.css','/favicon.svg','/scene.svg','/manifest.webmanifest']
self.addEventListener('install',e=>e.waitUntil(caches.open(cache).then(c=>c.addAll(paths))))
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url)
 if(e.request.method==='GET'&&u.origin===location.origin&&paths.includes(u.pathname)&&!u.search)
  e.respondWith(fetch(e.request).then(async res=>{if(res.ok)await (await caches.open(cache)).put(e.request,res.clone());return res}).catch(()=>caches.match(e.request)))
})

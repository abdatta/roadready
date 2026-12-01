const CACHE='roadready-learning-2026-12-01-v1';
const ROOT=new URL('./',self.location.href);
const CORE=['./','index.html','learn.js','learn.css','course-data.js','page-text.json','pwa.js','manifest.webmanifest','icons/icon-192.png','icons/icon-512.png','icons/maskable-512.png','icons/apple-touch-icon.png','practice/','practice/index.html','practice/questions.js','practice/app.js','practice/style.css'];
self.addEventListener('install',event=>event.waitUntil((async()=>{const cache=await caches.open(CACHE);await cache.addAll(CORE.map(p=>new URL(p,ROOT).href));await self.skipWaiting();})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{for(const key of await caches.keys())if(key.startsWith('roadready-learning-')&&key!==CACHE)await caches.delete(key);await self.clients.claim();})()));
self.addEventListener('fetch',event=>{
 const req=event.request,url=new URL(req.url);
 if(req.method!=='GET'||url.origin!==ROOT.origin||!url.pathname.startsWith(ROOT.pathname))return;
 event.respondWith((async()=>{
  const cache=await caches.open(CACHE),saved=await cache.match(req);
  const network=fetch(req).then(response=>{if(response.ok&&response.status===200){const copy=response.clone();event.waitUntil(cache.put(req,copy));}return response;});
  if(req.mode==='navigate'){try{const res=await network;if(res.ok)return res;return saved||res;}catch{return saved||await cache.match(new URL('index.html',ROOT))||Response.error();}}
  if(saved){event.waitUntil(network.catch(()=>{}));return saved;}
  try{return await network;}catch{return Response.error();}
 })());
});

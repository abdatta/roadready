const CACHE='roadready-learning-2026-12-02-v5';
const ROOT=new URL('./',self.location.href);
const CORE=["./", "index.html", "learn.js?v=5", "learn.css?v=5", "pwa.js?v=5", "study-extras.js?v=5", "study-extras.css?v=5", "handbook-deck.js?v=5", "learn.js", "learn.css", "study-extras.js", "study-extras.css", "course-data.js", "handbook-deck.js", "study-tools.js", "coverage.json", "diagram-placement-audit.json", "page-text.json", "pwa.js", "manifest.webmanifest", "icons/icon-192.png", "icons/icon-512.png", "icons/maskable-512.png", "icons/apple-touch-icon.png", "practice/", "practice/index.html", "practice/questions.js", "practice/app.js", "practice/style.css", "figures/16-0.webp", "figures/19-0.webp", "figures/20-0.webp", "figures/20-1.webp", "figures/21-0.webp", "figures/22-0.webp", "figures/24-0.webp", "figures/25-0.webp", "figures/25-1.webp", "figures/27-0.webp", "figures/27-1.webp", "figures/27-2.webp", "figures/28-0.webp", "figures/28-1.webp", "figures/28-2.webp", "figures/32-0.webp", "figures/32-1.webp", "figures/32-2.webp", "figures/33-0.webp", "figures/34-0.webp", "figures/42-0.webp", "figures/42-1.webp", "figures/42-2.webp", "figures/42-3.webp", "figures/42-4.webp", "figures/42-5.webp", "figures/43-0.webp", "figures/43-1.webp", "figures/43-2.webp", "figures/43-3.webp", "figures/44-0.webp", "figures/44-1.webp", "figures/44-2.webp", "figures/44-3.webp", "figures/44-4.webp", "figures/46-0.webp", "figures/46-1.webp", "figures/46-2.webp", "figures/46-3.webp", "figures/48-0.webp", "figures/50-0.webp", "figures/51-0.webp", "figures/53-0.webp", "figures/54-0.webp", "figures/54-1.webp", "figures/56-0.webp", "figures/56-1.webp", "figures/63-0.webp", "figures/64-0.webp", "figures/71-0.webp", "figures/76-0.webp", "figures/79-0.webp", "figures/87-0.webp"];
self.addEventListener('install',event=>event.waitUntil((async()=>{const cache=await caches.open(CACHE);await cache.addAll(CORE.map(p=>new URL(p,ROOT).href));await self.skipWaiting();})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 const fresh=await caches.open(CACHE);
 for(const key of await caches.keys())if(key.startsWith('roadready-learning-')&&key!==CACHE){
  const old=await caches.open(key);
  for(const request of await old.keys()){
   const url=new URL(request.url),relative=url.pathname.slice(ROOT.pathname.length);
   if(url.origin===ROOT.origin&&url.pathname.startsWith(ROOT.pathname)&&(relative==='practice/handbook.pdf'||relative.startsWith('practice/pages/'))&&!await fresh.match(request)){
    const response=await old.match(request);if(response)await fresh.put(request,response);
   }
  }
  await caches.delete(key);
 }
 await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
 const req=event.request,url=new URL(req.url);
 if(req.method!=='GET'||url.origin!==ROOT.origin||!url.pathname.startsWith(ROOT.pathname))return;
 event.respondWith((async()=>{
  const cache=await caches.open(CACHE),saved=await cache.match(req,{ignoreSearch:true});
  const network=fetch(req).then(response=>{if(response.ok&&response.status===200){const copy=response.clone();event.waitUntil(cache.put(req,copy));}return response;});
  if(req.mode==='navigate'){try{const res=await network;if(res.ok)return res;return saved||res;}catch{return saved||await cache.match(new URL('index.html',ROOT))||Response.error();}}
  if(saved){event.waitUntil(network.catch(()=>{}));return saved;}
  try{return await network;}catch{return Response.error();}
 })());
});

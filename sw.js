// Only cache this board. API data remains under the page's local fallback logic.
const PREFIX='mcsr-board:'+self.registration.scope+':';
const CACHE=PREFIX+'37';
const INDEX=new URL('./index.html',self.registration.scope).href;

self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    const cache=await caches.open(CACHE);
    // Keep the installed version available if preloading the replacement fails.
    await cache.add(new Request(INDEX,{cache:'reload'}));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    const keys=await caches.keys();
    await Promise.all(keys.filter(key=>key.startsWith(PREFIX)&&key!==CACHE).map(key=>caches.delete(key)));
    // Only remove the legacy cache if every entry belongs to this scope.
    if(keys.includes('board-v36')){
      const legacy=await caches.open('board-v36');
      const old=await legacy.keys();
      if(old.length&&old.every(req=>req.url.startsWith(self.registration.scope)))await caches.delete('board-v36');
    }
    await self.clients.claim();
  })());
});
self.addEventListener('fetch',event=>{
  const req=event.request;
  if(req.method!=='GET'||req.mode!=='navigate')return;
  const url=new URL(req.url);
  url.search='';url.hash='';
  if(url.href!==self.registration.scope&&url.href!==INDEX)return;
  event.respondWith((async()=>{
    try{
      const res=await fetch(req);
      if(res.ok){
        try{await (await caches.open(CACHE)).put(INDEX,res.clone())}catch(e){}
        return res;
      }
      return (await caches.match(INDEX,{cacheName:CACHE}))||res;
    }catch(e){
      return (await caches.match(INDEX,{cacheName:CACHE}))||Response.error();
    }
  })());
});

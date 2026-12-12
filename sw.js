/* Offline support + reliable install. The page is loaded fresh when online (saved copy when offline);
   icons come from the cache. Bump VERSION when publishing a change to force a refresh. */
const VERSION='fractals-v110';
const FILES=['./','./index.html','./manifest.webmanifest','./icon-180.png','./icon-192.png','./icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(VERSION).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==VERSION).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
  const page=e.request.mode==='navigate'||e.request.destination==='document';
  e.respondWith(caches.open(VERSION).then(async c=>{
    const hit=await c.match(page?'./index.html':e.request,{ignoreSearch:true});
    const net=fetch(e.request).then(r=>{if(r.ok&&r.type==='basic')c.put(page?'./index.html':e.request,r.clone());return r;});
    if(!page)return hit||net.catch(()=>hit);         // icons etc: cached copy at once
    // the page itself: always the newest version when online (so updates and shared links work right away);
    // the saved copy only when offline or the network is very slow
    return Promise.race([net,new Promise((ok,no)=>setTimeout(()=>hit?ok(hit):no(),3500))]).catch(()=>hit||net);
  }));
});

/* SW V7 MINIMAL OFFLINE A VIE - STOCK - comme Releve/Maintenance mais ne plante jamais */
const CACHE='stock-v7-minimal';
const CORE=['./','./index.html'];
self.addEventListener('install',e=>{
  e.waitUntil(caches.open(CACHE).then(async c=>{
    for(const f of CORE){ try{ await c.add(f); }catch(err){} }
  }).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',e=>{
  e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET') return;
  var url=new URL(e.request.url);
  if(url.hostname.includes('firestore.googleapis.com')) return;
  if(url.hostname.includes('firebase')||url.hostname.includes('gstatic')||url.hostname.includes('googleapis')){
    e.respondWith(fetch(e.request).catch(()=>caches.match(e.request)));
    return;
  }
  e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(hit=>{
    var net=fetch(e.request).then(res=>{
      if(res&&res.ok&&url.origin===self.location.origin){ var cp=res.clone(); caches.open(CACHE).then(c=>c.put(e.request,cp)); }
      return res;
    }).catch(()=>hit||caches.match('./index.html'));
    return hit||net;
  }));
});

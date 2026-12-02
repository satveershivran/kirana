const V='ssk-v12';
const SHELL=['./','index.html','style.css','app.js','lang.js','manifest.json','icon-192.png','brand.png'];
const OK=['www.gstatic.com','cdn.jsdelivr.net','fonts.googleapis.com','fonts.gstatic.com'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const r=e.request,u=new URL(r.url);
  if(r.method!=='GET'||!(u.origin===location.origin||OK.includes(u.hostname)))return;
  e.respondWith((async()=>{
    const net=fetch(r).then(res=>{if(res.ok||res.type==='opaque'){const cp=res.clone();caches.open(V).then(c=>c.put(r,cp))}return res});
    net.catch(()=>{});
    try{return await Promise.race([net,new Promise((_,j)=>setTimeout(j,4500))])}
    catch(err){
      const m=await caches.match(r,{ignoreSearch:true});if(m)return m;
      try{return await net}catch(e2){return r.mode==='navigate'?((await caches.match('index.html'))||Response.error()):Response.error()}
    }
  })());
});

const V='e39-3',F=['./','index.html','lokal.js','titel.jpg','geist.woff2','manifest.webmanifest','icon-180.png','icon-512.png'];
addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(F)).then(()=>skipWaiting())));
addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('e39-')&&x!=V).map(x=>caches.delete(x)))).then(()=>clients.claim())));
// Erst Netz (damit Updates ankommen), ohne Verbindung aus dem Speicher
addEventListener('fetch',e=>{const r=e.request;if(r.method!='GET'||new URL(r.url).origin!=location.origin||r.url.includes('/d/'))return;
 e.respondWith((async()=>{const c=await caches.open(V);try{const a=await fetch(r.url,{cache:'no-cache',signal:AbortSignal.timeout(4000)});if(a.ok)c.put(r,a.clone());return a}catch{return await c.match(r,{ignoreSearch:true})||(r.mode=='navigate'?c.match('index.html'):Response.error())}})())});

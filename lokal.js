// Speicher auf dem Gerät (IndexedDB). Bietet dieselbe Schnittstelle, die index.html über claude.use() erwartet.
{
const offen=new Promise((ja,nein)=>{const r=indexedDB.open('e39',1);r.onupgradeneeded=()=>{r.result.createObjectStore('docs');r.result.createObjectStore('bilder')};r.onsuccess=()=>ja(r.result);r.onerror=()=>nein(r.error)});
const tx=async(st,m,f)=>{const d=await offen;return new Promise((ja,nein)=>{const t=d.transaction(st,m),e=f(t);t.oncomplete=()=>ja(e?.result);t.onerror=t.onabort=()=>nein(t.error?.name=='QuotaExceededError'?{code:'quota_exceeded'}:t.error)})};
const docs=new Map,urls=new Map,hoerer=new Set,neueId=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
const klon=x=>JSON.parse(JSON.stringify(x)),melden=()=>hoerer.forEach(f=>f());
const bereit=(async()=>{const d=await offen;await new Promise((ja,nein)=>{const t=d.transaction(['docs','bilder']);for(const [n,z] of [['docs',(k,v)=>docs.set(k,v)],['bilder',(k,v)=>urls.set(k,URL.createObjectURL(new Blob([v.b],{type:v.t})))]])t.objectStore(n).openCursor().onsuccess=e=>{const c=e.target.result;if(c){z(c.key,c.value);c.continue()}};t.oncomplete=ja;t.onerror=()=>nein(t.error)})})();
const schreib=async(p,d,t=Date.now())=>{const v={d:klon(d),t};await tx('docs','readwrite',x=>x.objectStore('docs').put(v,p));docs.set(p,v);melden();navigator.storage?.persist?.().catch(()=>{})};
const schnapp=p=>({id:p.split('/').pop(),exists:docs.has(p),data:()=>docs.has(p)?klon(docs.get(p).d):undefined,metadata:{fromCache:false}});
const abo=(f,mach,err)=>{const g=()=>f(mach());bereit.then(()=>{hoerer.add(g);g()},err);return()=>hoerer.delete(g)};
const doc=p=>({id:p.split('/').pop(),set:d=>schreib(p,d),update:d=>docs.has(p)?schreib(p,{...docs.get(p).d,...klon(d)}):Promise.reject({code:'invalid_argument'}),
 async delete(){await tx('docs','readwrite',x=>x.objectStore('docs').delete(p));docs.delete(p);melden()},onSnapshot:(f,e)=>abo(f,()=>schnapp(p),e)});
const db={doc,collection:c=>({doc:i=>doc(c+'/'+(i||neueId())),onSnapshot:(f,e)=>abo(f,()=>({docs:[...docs.keys()].filter(k=>k.startsWith(c+'/')).map(schnapp),metadata:{fromCache:false}}),e)})};
const legBild=async(id,blob)=>{const b=await blob.arrayBuffer(),t=blob.type||'image/jpeg';await tx('bilder','readwrite',x=>x.objectStore('bilder').put({b,t},id));urls.set(id,URL.createObjectURL(new Blob([b],{type:t})))};
const assets={async upload(b){const id=neueId();await legBild(id,b);return{id}},async delete(id){await tx('bilder','readwrite',x=>x.objectStore('bilder').delete(id));URL.revokeObjectURL(urls.get(id));urls.delete(id)}};
self.claude={use:async n=>n=='db'?db:n=='assets'?assets:null};
const b64=b=>new Promise((ja,nein)=>{const r=new FileReader;r.onload=()=>ja(r.result.split(',')[1]);r.onerror=()=>nein(r.error);r.readAsDataURL(b)});
self.lokal={url:id=>urls.get(id)||'',
 async export(){await bereit;const b={};for(const [id,u] of urls)b[id]=await b64(await(await fetch(u)).blob());return new Blob([JSON.stringify({app:'mein-e39',v:1,docs:Object.fromEntries(docs),bilder:b})],{type:'application/json'})},
 // Neuere Fassung gewinnt, nichts wird gelöscht
 async import(text){await bereit;const j=JSON.parse(text);if(j?.app!='mein-e39'||typeof j.docs!='object')throw 0;let n=0;
  for(const [p,v] of Object.entries(j.docs)){if(!/^(teile|arbeiten|auto)\/[\w.-]+$/.test(p)||typeof v?.d!='object'||!(+v.t>0))continue;if(docs.has(p)&&docs.get(p).t>=v.t)continue;
   for(const i of Array.isArray(v.d.bilder)?v.d.bilder:[])if(!urls.has(i)&&typeof j.bilder?.[i]=='string')await legBild(i,new Blob([Uint8Array.from(atob(j.bilder[i]),c=>c.charCodeAt(0))],{type:'image/jpeg'}));
   await schreib(p,v.d,+v.t);n++}
  return n}};
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
}

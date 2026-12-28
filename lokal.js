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
 async export(){await bereit;const b={};for(const [id,u] of urls)b[id]=await b64(await(await fetch(u)).blob());return new Blob([JSON.stringify({app:'mein-e39',v:1,docs:Object.fromEntries([...docs].filter(([k])=>!k.startsWith('sync/'))),bilder:b,sync:docs.get('sync/stand')?.d})],{type:'application/json'})},
 // Neuere Fassung gewinnt, nichts wird gelöscht
 async import(text){await bereit;const j=JSON.parse(text);if(j?.app!='mein-e39'||typeof j.docs!='object')throw 0;let n=0;
  for(const [p,v] of Object.entries(j.docs)){if(!/^(teile|arbeiten|auto)\/[\w.-]+$/.test(p)||typeof v?.d!='object'||!(+v.t>0))continue;if(docs.has(p)&&docs.get(p).t>=v.t)continue;
   for(const i of Array.isArray(v.d.bilder)?v.d.bilder:[])if(!urls.has(i)&&typeof j.bilder?.[i]=='string')await legBild(i,new Blob([Uint8Array.from(atob(j.bilder[i]),c=>c.charCodeAt(0))],{type:'image/jpeg'}));
   await schreib(p,v.d,+v.t);n++}
  if(j.sync?.code&&!docs.has('sync/stand'))await schreib('sync/stand',j.sync);
  return n}};
// Abgleich: holt verschlüsselte Einträge aus d/. Eigene Änderungen und Löschungen auf dem Gerät bleiben erhalten.
const holen=async(name,k,o)=>{const r=await fetch('d/'+name,o);if(!r.ok)throw{code:'netz'};const b=new Uint8Array(await r.arrayBuffer());
 try{return await crypto.subtle.decrypt({name:'AES-GCM',iv:b.slice(0,12)},k,b.slice(12))}catch{throw{code:'code'}}};
let lauf;const gleich=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const abgleich=async neu=>{await bereit;const st=klon(docs.get('sync/stand')?.d||{gesehen:{}});if(neu)st.code=neu;if(!st.code)return 0;
 let roh;try{roh=Uint8Array.from(atob(st.code.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0))}catch{throw{code:'code'}}if(roh.length!=16)throw{code:'code'};
 const k=await crypto.subtle.importKey('raw',roh,'AES-GCM',false,['decrypt']);
 const j=JSON.parse(new TextDecoder().decode(await holen('index.bin',k,{cache:'no-cache'})));let n=0,offen=0;
 for(const [p,v] of Object.entries(j.docs)){const alt=st.gesehen[p];if(alt&&alt.t>=v.t)continue;
  if(!alt||docs.has(p)){try{for(const i of v.d.bilder||[])if(!urls.has(i))await legBild(i,new Blob([await holen(i+'.bin',k)],{type:'image/jpeg'}))}catch{offen++;continue}
   // 1798499534243: Zeitstempel der Startdatei, also auf dem Gerät noch unverändert
   const da=docs.get(p)?.d,roh0=!alt&&docs.get(p)?.t==1798499534243,d={...da};for(const f in v.d)if(!da||roh0||(alt?!gleich(alt.d[f],v.d[f]):da[f]===undefined))d[f]=v.d[f];
   if(!da||!gleich(da,d)){await schreib(p,d);n++}}
  st.gesehen[p]=v}
 await schreib('sync/stand',st);if(offen&&!n)throw{code:'netz'};return n};
self.lokal.verbunden=()=>!!docs.get('sync/stand')?.d.code;
self.lokal.abgleich=neu=>lauf||=abgleich(neu).finally(()=>lauf=null);
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
}

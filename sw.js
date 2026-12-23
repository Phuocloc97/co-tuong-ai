const name='cotuong-pl-recognition', previous='cotuong-pl-v6-share';
const shell=['./','index.html','app.js?v=9','rules.js?v=6','detect.js?v=9','style.css?v=6','manifest.json','icon.png','sample.jpg','ung-ho.png','templates.json','templates.json?v=9','engine2026/worker.js?v=6','engine2026/pikafish.js','engine2026/pikafish.wasm','engine2026/pikafish-mt.js','engine2026/pikafish-mt.wasm'];
const net=Array.from({length:6},(_,i)=>'engine2026/pikafish.nnue.part'+String(i+1).padStart(3,'0'));
let downloading;
async function cacheEngine(){if(downloading)return downloading;downloading=(async()=>{let cache=await caches.open(name);try{let old=await caches.open(previous);for(const path of net){if(!await cache.match(path)){let hit=await old.match(path);if(hit)await cache.put(path,hit);else await cache.add(path)}}await caches.delete(previous);for(let c of await clients.matchAll())c.postMessage('offline-ready')}catch(e){for(let c of await clients.matchAll())c.postMessage('offline-failed')}finally{downloading=null}})();return downloading;}
self.addEventListener('install',e=>e.waitUntil(caches.open(name).then(c=>c.addAll(shell.map(path=>new Request(path,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(clients.claim().then(cacheEngine)));
self.addEventListener('message',e=>{if(e.data==='cache-engine')e.waitUntil(cacheEngine())});
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;e.respondWith((async()=>{let c=await caches.open(name);
 // A visit to the ordinary URL gets the current page when online; offline keeps the saved page.
 if(e.request.mode==='navigate'){
  try{const latest=await fetch(e.request,{cache:'no-cache'});if(latest.ok){await c.put('index.html',latest.clone());return isolated(latest)}}catch(err){}
  const saved=await c.match('index.html')||await c.match('./');if(saved)return isolated(saved);return Response.error()
 }
 const hit=await c.match(e.request);if(hit)return isolated(hit);const r=await fetch(e.request);if(r.ok&&net.some(p=>new URL(p,self.registration.scope).href===e.request.url))await c.put(e.request,r.clone());return isolated(r)})())});

function isolated(r){if(!r||r.type==='opaque'||r.status===0)return r;let h=new Headers(r.headers);h.set('Cross-Origin-Opener-Policy','same-origin');h.set('Cross-Origin-Embedder-Policy','require-corp');h.set('Cross-Origin-Resource-Policy','same-origin');return new Response(r.body,{status:r.status,statusText:r.statusText,headers:h})}


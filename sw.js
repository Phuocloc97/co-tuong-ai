const name='cotuong-pl-v5', previous='cotuong-pl-v4';
const shell=['./','index.html','app.js','rules.js','detect.js','style.css','manifest.json','icon.png','sample.jpg','templates.json','engine2026/worker.js','engine2026/pikafish.js','engine2026/pikafish.wasm'];
const net=Array.from({length:6},(_,i)=>'engine2026/pikafish.nnue.part'+String(i+1).padStart(3,'0'));
let downloading;
async function cacheEngine(){if(downloading)return downloading;downloading=(async()=>{let cache=await caches.open(name);try{let old=await caches.open(previous);for(const path of net){if(!await cache.match(path)){let hit=await old.match(path);if(hit)await cache.put(path,hit);else await cache.add(path)}}await caches.delete(previous);for(let c of await clients.matchAll())c.postMessage('offline-ready')}catch(e){for(let c of await clients.matchAll())c.postMessage('offline-failed')}finally{downloading=null}})();return downloading;}
self.addEventListener('install',e=>e.waitUntil(caches.open(name).then(c=>c.addAll(shell.map(path=>new Request(path,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(clients.claim().then(cacheEngine)));
self.addEventListener('message',e=>{if(e.data==='cache-engine')e.waitUntil(cacheEngine())});
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;e.respondWith((async()=>{let c=await caches.open(name);const hit=await c.match(e.request);if(hit)return hit;const r=await fetch(e.request);if(r.ok&&net.some(p=>new URL(p,self.registration.scope).href===e.request.url))await c.put(e.request,r.clone());return r})())});

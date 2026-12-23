const name='cotuong-pl-recognition', engineCache='cotuong-pl-engine-data-2026';
const shell=['./','index.html','app.js?v=10','rules.js?v=6','detect.js?v=9','style.css?v=6','manifest.json','icon.png','sample.jpg','ung-ho.png','templates.json','templates.json?v=9','engine2026/worker.js?v=6','engine2026/pikafish.js','engine2026/pikafish.wasm','engine2026/pikafish-mt.js','engine2026/pikafish-mt.wasm'];
const net=Array.from({length:6},(_,i)=>'engine2026/pikafish.nnue.part'+String(i+1).padStart(3,'0'));
const canonical=p=>new URL(p,self.registration.scope).href;
const raw='https://raw.githubusercontent.com/Phuocloc97/co-tuong-ai/62daab8f5f9a046750fc8120027b94d9b5fc72a1/engine2026/';
const pending=new Map();let downloading;
async function loadNet(url){
 let cached=await caches.match(url);if(cached)return cached;
 if(!pending.has(url)){
  const task=(async()=>{
   let response;
   try{response=await fetch(url);if(!response.ok)throw Error('NNUE '+response.status)}
   catch(e){response=await fetch(raw+url.split('/').pop(),{mode:'cors',credentials:'omit'});if(!response.ok)throw Error('NNUE '+response.status)}
   // A storage limit must not prevent online play. Reuse unchanged weights from any older cache.
   try{let cache=await caches.open(engineCache);await cache.put(url,response.clone())}catch(e){}
   return response;
  })();pending.set(url,task);
  task.then(()=>pending.delete(url),()=>pending.delete(url));
 }
 return (await pending.get(url)).clone();
}
async function cacheEngine(){
 if(downloading)return downloading;
 downloading=(async()=>{try{
  for(const path of net)if(!await caches.match(canonical(path)))await loadNet(canonical(path));
  let complete=(await Promise.all(net.map(p=>caches.match(canonical(p))))).every(Boolean);
  for(let c of await clients.matchAll())c.postMessage(complete?'offline-ready':'offline-failed');
 }catch(e){for(let c of await clients.matchAll())c.postMessage('offline-failed')}finally{downloading=null}})();return downloading;
}
self.addEventListener('install',e=>e.waitUntil(caches.open(name).then(c=>c.addAll(shell.map(path=>new Request(canonical(path),{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(clients.claim().then(cacheEngine)));
self.addEventListener('message',e=>{if(e.data==='cache-engine')e.waitUntil(cacheEngine())});
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
 e.respondWith((async()=>{
  let c=await caches.open(name);
  if(e.request.mode==='navigate'){
   try{const latest=await fetch(e.request,{cache:'no-cache'});if(latest.ok){try{await c.put(canonical('index.html'),latest.clone())}catch(err){}return isolated(latest)}}catch(err){}
   const saved=await c.match(canonical('index.html'))||await c.match(canonical('./'));if(saved)return isolated(saved);return Response.error()
  }
  if(net.some(p=>canonical(p)===e.request.url))return isolated(await loadNet(e.request.url));
  const hit=await c.match(e.request);if(hit)return isolated(hit);
  return isolated(await fetch(e.request))
 })());
});
function isolated(r){if(!r||r.type==='opaque'||r.status===0)return r;let h=new Headers(r.headers);h.set('Cross-Origin-Opener-Policy','same-origin');h.set('Cross-Origin-Embedder-Policy','require-corp');h.set('Cross-Origin-Resource-Policy','same-origin');return new Response(r.body,{status:r.status,statusText:r.statusText,headers:h})}

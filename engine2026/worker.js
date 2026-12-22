let engine,threads=1,kind='single';
const parts=Array.from({length:6},(_,i)=>'pikafish.nnue.part'+String(i+1).padStart(3,'0')), expected='071aefc0730e124876a97609a4a75624d62fa5d3155858c9646a1a8272e9e458';
async function initialize(wanted){
  threads=Math.max(1,Math.min(4,wanted||1));kind=(self.crossOriginIsolated && typeof SharedArrayBuffer!=='undefined' && threads>1)?'multi':'single';if(kind==='single')threads=1;
  importScripts(kind==='multi'?'pikafish-mt.js':'pikafish.js');
  let net=new Uint8Array(50308806),offset=0;
  for(let i=0;i<parts.length;i++){let r=await fetch(new URL(parts[i],self.location.href));if(!r.ok)throw Error('Không tải được mạng NNUE phần '+(i+1));let b=new Uint8Array(await r.arrayBuffer());net.set(b,offset);offset+=b.length;postMessage({progress:i+1,total:6});}
  if(offset!==net.length)throw Error('Kích thước NNUE không đúng');
  let hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',net)),b=>b.toString(16).padStart(2,'0')).join('');if(hash!==expected)throw Error('Mạng NNUE bị sai checksum');
  let config={pthreadMainJs:new URL('pikafish-mt.js',self.location.href).href,locateFile:f=>new URL(f,self.location.href).href,preRun:[m=>{(m||config).FS.writeFile('/pikafish.nnue',net)}]};
  engine=await FishEngine(config);net=null;
  engine.addMessageListener(line=>postMessage({line:String(line)}));engine.postMessage('uci');engine.postMessage('setoption name Threads value '+threads);engine.postMessage('setoption name Hash value '+(threads>1?64:48));engine.postMessage('isready');
  postMessage({ready:true,threads,version:'Pikafish dev 2026-12-02'});
}
onmessage=e=>{if(e.data.init){initialize(e.data.threads).catch(err=>postMessage({fatal:String(err),kind}));return}try{if(!engine)throw Error('Engine chưa sẵn sàng');for(let cmd of e.data.commands||[])engine.postMessage(cmd)}catch(err){postMessage({fatal:String(err),kind})}};

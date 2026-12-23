'use strict';
const $=id=>document.getElementById(id), board=$('board'), ctx=board.getContext('2d'), W=720,H=800, step=78,ox=48,oy=49;
const initial='rnbakabnr/9/1c5c1/p1p1p1p1p/9/9/P1P1P1P1P/1C5C1/9/RNBAKABNR';
const glyph={K:'帥',A:'仕',B:'相',N:'馬',R:'車',C:'炮',P:'兵',k:'將',a:'士',b:'象',n:'馬',r:'車',c:'砲',p:'卒'};
const names={K:'Tướng',A:'Sĩ',B:'Tượng',N:'Mã',R:'Xe',C:'Pháo',P:'Tốt'};
let state=parse(initial),side='w',flip=false,mode='move',selected=-1,history=[],best=null,pv=[],origin=null,originSide='w',worker=null,ready=false,busy=false,job=null,timeout=null,engineThreads=1,engineVersion='2026',deepest=0,stopping=false;
function parse(f){let rows=f.trim().split(/\s+/)[0].split('/');if(rows.length!==10)throw Error('FEN phải có 10 hàng.');return rows.flatMap(row=>{let a=[];for(let c of row){if(/[1-9]/.test(c))a.push(...Array(+c).fill(''));else if(glyph[c])a.push(c);else throw Error('Ký hiệu quân không hợp lệ: '+c)}if(a.length!==9)throw Error('Mỗi hàng phải có 9 vị trí.');return a})}
function fen(){return Array.from({length:10},(_,y)=>{let line='',n=0;for(let p of state.slice(y*9,y*9+9)){if(!p)n++;else{if(n)line+=n;n=0;line+=p}}return line+(n||'')}).join('/')+' '+side+' - - 0 1'}
function xy(i){let x=i%9,y=Math.floor(i/9);return [ox+(flip?8-x:x)*step,oy+(flip?9-y:y)*step]}
function draw(){updateTurn();ctx.clearRect(0,0,W,H);let grad=ctx.createLinearGradient(0,0,W,H);grad.addColorStop(0,'#f2d6a1');grad.addColorStop(1,'#d6a66f');ctx.fillStyle=grad;ctx.fillRect(0,0,W,H);ctx.strokeStyle='#88603a';ctx.lineWidth=2;function line(a,b,c,d){ctx.beginPath();ctx.moveTo(a,b);ctx.lineTo(c,d);ctx.stroke()}for(let y=0;y<10;y++)line(ox,oy+y*step,ox+8*step,oy+y*step);for(let x=0;x<9;x++){let X=ox+x*step;if(x===0||x===8)line(X,oy,X,oy+9*step);else{line(X,oy,X,oy+4*step);line(X,oy+5*step,X,oy+9*step)}}for(let y of [0,7]){line(ox+3*step,oy+y*step,ox+5*step,oy+(y+2)*step);line(ox+5*step,oy+y*step,ox+3*step,oy+(y+2)*step)}ctx.fillStyle='#936d45';ctx.font='bold 31px serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('楚 河',ox+2*step,oy+4.5*step);ctx.fillText('漢 界',ox+6*step,oy+4.5*step);ctx.font='17px system-ui';for(let x=0;x<9;x++){ctx.fillText(String(flip?x+1:9-x),ox+x*step,H-13)}for(let i=0;i<90;i++){let p=state[i];if(!p)continue;let [x,y]=xy(i);ctx.beginPath();ctx.arc(x,y,34,0,2*Math.PI);ctx.fillStyle='#6b482d44';ctx.fill();ctx.beginPath();ctx.arc(x,y-2,32,0,2*Math.PI);ctx.fillStyle='#fff0cd';ctx.fill();ctx.strokeStyle=p===p.toUpperCase()?'#b13929':'#3b4036';ctx.lineWidth=3;ctx.stroke();ctx.beginPath();ctx.arc(x,y-2,27,0,2*Math.PI);ctx.lineWidth=1;ctx.stroke();ctx.fillStyle=ctx.strokeStyle;ctx.font='bold 42px "Songti SC","Noto Serif CJK SC",serif';ctx.fillText(glyph[p],x,y-1)}if(selected>=0){let [x,y]=xy(selected);ctx.beginPath();ctx.arc(x,y,37,0,2*Math.PI);ctx.strokeStyle='#21794a';ctx.lineWidth=5;ctx.stroke()}if(best||lastMove){const m=coords(playMode&&!analysisOn?lastMove:best||lastMove);if(m){let [a,b]=m.map(xy);let ang=Math.atan2(b[1]-a[1],b[0]-a[0]);ctx.strokeStyle='#138149';ctx.fillStyle='#138149';ctx.lineWidth=10;ctx.lineCap='round';line(a[0],a[1],b[0],b[1]);ctx.beginPath();ctx.moveTo(b[0],b[1]);ctx.lineTo(b[0]-24*Math.cos(ang-.55),b[1]-24*Math.sin(ang-.55));ctx.lineTo(b[0]-24*Math.cos(ang+.55),b[1]-24*Math.sin(ang+.55));ctx.fill();ctx.lineCap='butt'}}if((!playMode||analysisOn)&&pv.length>1&&best===pv[0]){let q=coords(pv[1]);if(q){let [a,b]=q.map(xy),ang=Math.atan2(b[1]-a[1],b[0]-a[0]);ctx.save();ctx.strokeStyle='#b56824';ctx.fillStyle='#b56824';ctx.lineWidth=6;ctx.setLineDash([12,7]);line(a[0],a[1],b[0],b[1]);ctx.setLineDash([]);ctx.beginPath();ctx.moveTo(b[0],b[1]);ctx.lineTo(b[0]-19*Math.cos(ang-.5),b[1]-19*Math.sin(ang-.5));ctx.lineTo(b[0]-19*Math.cos(ang+.5),b[1]-19*Math.sin(ang+.5));ctx.fill();ctx.restore()}}$('fen').value=fen()}
function coords(s){if(!/^[a-i][0-9][a-i][0-9]$/.test(s||''))return null;return [(9-Number(s[1]))*9+s.charCodeAt(0)-97,(9-Number(s[3]))*9+s.charCodeAt(2)-97]}
function save(){history.push({state:state.slice(),side});if(history.length>80)history.shift()}
function resetAnalysis(){$('liveStat').hidden=true;if(busy)cancel();best=null;pv=[];origin=null;$('result').hidden=true;$('status').textContent='Sẵn sàng phân tích bàn cờ hiện tại.'}
function change(){resetAnalysis();selected=-1;draw()}
function setSide(s){side=s;$('red').classList.toggle('chosen',s==='w');$('black').classList.toggle('chosen',s==='b');change()}
function selectMode(m){mode=m;selected=-1;document.querySelectorAll('.piece-button').forEach(b=>b.classList.toggle('selected',b.dataset.p===m));$('moveMode').classList.toggle('active',m==='move');$('erase').classList.toggle('active',m==='erase');$('editTip').textContent=m==='move'?'Chạm quân rồi chạm ô đích.':m==='erase'?'Chạm quân cần xóa.':'Chạm vị trí muốn đặt '+names[m.toUpperCase()]+'.';draw()}
for(let p of 'KABNRCPkabnrcp'){let b=document.createElement('button');b.className='piece-button '+(p===p.toUpperCase()?'red':'');b.dataset.p=p;b.textContent=glyph[p];b.title=names[p.toUpperCase()]+' '+(p===p.toUpperCase()?'đỏ':'đen');b.setAttribute('aria-label',b.title);b.onclick=()=>selectMode(p);$('palette').append(b)}
board.onclick=e=>{let r=board.getBoundingClientRect(),x=Math.round(((e.clientX-r.left)*W/r.width-ox)/step),y=Math.round(((e.clientY-r.top)*H/r.height-oy)/step);if(x<0||x>8||y<0||y>9)return;if(flip){x=8-x;y=9-y}let i=y*9+x;if(playMode){playClick(i);return}if(mode==='move'){if(selected<0){if(state[i])selected=i;draw();return}if(selected===i){selected=-1;draw();return}save();state[i]=state[selected];state[selected]='';}else{save();state[i]=mode==='erase'?'':mode}change()};
$('flip').onclick=()=>{flip=!flip;draw()};$('moveMode').onclick=()=>selectMode('move');$('erase').onclick=()=>selectMode('erase');$('start').onclick=()=>{save();state=parse(initial);setSide('w')};$('clear').onclick=()=>{save();state=Array(90).fill('');change()};$('undo').onclick=()=>{let h=history.pop();if(h){state=h.state;setSide(h.side)}};$('red').onclick=()=>setSide('w');$('black').onclick=()=>setSide('b');$('help').onclick=()=>$('guide').showModal();$('closeHelp').onclick=()=>$('guide').close();
$('loadFen').onclick=()=>{try{let f=$('fen').value.trim(),n=parse(f);save();state=n;setSide(f.split(/\s+/)[1]==='b'?'b':'w')}catch(e){$('status').textContent=e.message}};$('copyFen').onclick=async()=>{try{await navigator.clipboard.writeText(fen());$('status').textContent='Đã sao chép FEN.'}catch{ $('fen').select();}};
function validate(){for(let i=0;i<90;i++)if(state[i]&&!placementOK(state[i],i))throw Error('Quân '+names[state[i].toUpperCase()]+' đặt sai vị trí. Kiểm tra bàn cờ.');for(let p of 'Kk'){if(state.filter(x=>x===p).length!==1)throw Error('Cần đúng một Tướng mỗi bên.');let i=state.indexOf(p),y=Math.floor(i/9),x=i%9;if(x<3||x>5||(p==='K'?y<7:y>2))throw Error('Tướng phải ở trong cung.')}for(let p of 'ABNRCPabnrcp'){let limit=p.toUpperCase()==='P'?5:2;if(state.filter(x=>x===p).length>limit)throw Error('Quá số quân '+names[p.toUpperCase()]+'.')}let a=state.indexOf('K'),b=state.indexOf('k');if(a%9===b%9&&!state.some((p,i)=>p&&i>b&&i<a&&i%9===a%9))throw Error('Hai Tướng đang đối mặt trực tiếp.')}
function cancel(){wantMoveNow=false;if(playMode)$('retryMachine').hidden=!ai[side]||gameOver;clearTimeout(timeout);if(worker)worker.terminate();worker=null;ready=false;busy=false;job=null;$('analyse').disabled=false;$('stop').hidden=true;$('status').textContent='Đã dừng phân tích.'}
function finish(){clearTimeout(timeout);busy=false;$('analyse').disabled=false;$('stop').hidden=true;job=null;updateMoveButton()}
function showInfo(line){let d=line.match(/\bdepth (\d+)/),s=line.match(/\bscore (cp|mate) (-?\d+)/),v=line.match(/\bpv (.+)/);if(!d||!s||!v)return;let moves=v[1].split(/\s+/).filter(x=>coords(x));if(!moves.length)return;pv=moves;best=moves[0];let n=Number(s[2])*(originSide==='w'?1:-1);$('score').textContent=s[1]==='mate'?(n>0?'Đỏ thắng sau '+n:'Đen thắng sau '+Math.abs(n)):(n>=0?'+':'')+(n/100).toFixed(2);$('depth').textContent='Độ sâu '+d[1]+' · '+(s[1]==='mate'?'Engine tìm thấy chuỗi chiếu bí':'Điểm theo góc nhìn Đỏ');$('liveStat').textContent=(s[1]==='mate'?'':'Đỏ ')+$('score').textContent+' · D'+d[1]+' · '+describe(best,origin);$('liveStat').hidden=false;$('best').textContent=describe(best,origin);$('result').hidden=false;let tmp=origin.slice();$('pv').replaceChildren();pv.forEach((m,i)=>{let b=document.createElement('button');b.textContent=(i+1)+'. '+describe(m,tmp);b.onclick=()=>showStep(i+1);b.disabled=playMode;$('pv').append(b);let [a,z]=coords(m);tmp[z]=tmp[a];tmp[a]=''});draw()}
function describe(m,pos){let q=coords(m);if(!q)return m;let p=pos?.[q[0]];return (p?names[p.toUpperCase()]+' ':'')+m.slice(0,2)+' → '+m.slice(2)}
function startJob(){if(!job)return;clearTimeout(timeout);if(job.play){let count=state.filter(Boolean).length;job.time=engineThreads>1?(count>24?3000:2400):(count>24?3800:3000)}$('status').textContent='Pikafish '+engineVersion+' · '+engineThreads+' luồng · đang tính…';let cmd=job.continuous?(engineThreads>1?'go infinite':'go movetime 15000'):'go movetime '+job.time;if(!job.continuous)timeout=setTimeout(()=>{cancel();$('status').textContent='Engine quá thời gian. Thử lại.'},job.time+30000);worker.postMessage({commands:[job.play?'position fen '+gameRoot+(playMoves.length?' moves '+playMoves.join(' '):''):'position fen '+job.fen,cmd]})}
let forceSingleSession=false,attemptedThreads=1;
function attachEngine(forceSingle=false){
 if(worker)worker.terminate();ready=false;engineVersion='2026';
 let mobile=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
 let threads=forceSingle||forceSingleSession||!window.crossOriginIsolated||typeof SharedArrayBuffer==='undefined'?1:Math.min(mobile?2:4,Math.max(1,navigator.hardwareConcurrency||2));
 attemptedThreads=threads;engineThreads=1;worker=new Worker('engine2026/worker.js?v=6');
 $('status').textContent=threads>1?'Đang bật Pikafish '+threads+' luồng…':'Đang tải Pikafish…';
 let thisWorker=worker;
 function failure(message){if(worker!==thisWorker)return;if(threads>1){forceSingleSession=true;attachEngine(true);return}cancel();$('status').textContent='Không khởi động được Pikafish: '+message}
 worker.onmessage=e=>{
  if(worker!==thisWorker)return;let m=e.data;
  if(m.progress)$('status').textContent='Đang nạp NNUE '+m.progress+'/'+m.total+'…';
  if(m.ready){ready=true;engineThreads=m.threads||1;$('engineSpeed').textContent='Pikafish · '+engineThreads+' luồng';if(job)startJob();else $('status').textContent='AI đã sẵn sàng.';return}
  if(m.fatal){failure(m.fatal);return}
  if(!m.line||!busy)return;
  if(m.line.startsWith('info ')){
   let depth=+(m.line.match(/\bdepth (\d+)/)?.[1]||0);
   if(depth>=deepest){deepest=depth;
    if(!job?.play)showInfo(m.line);else{
     let v=m.line.match(/\bpv ([a-i][0-9][a-i][0-9])/);
     if(v){machineCandidate=v[1];$('status').textContent='AI '+sideName(side)+' · D'+depth+' · '+describe(machineCandidate,state);updateMoveButton();if(wantMoveNow){let mv=machineCandidate,one=job.oneShot;cancel();machineMove(mv,one);return}}
    }
   }
  }
  if(m.line.startsWith('bestmove')){
   let mv=m.line.split(' ')[1];
   if(job?.play){let one=job.oneShot;finish();machineMove(mv,one);return}
   if(coords(mv)){if(!pv.length){pv=[mv];best=mv;}best=mv;$('best').textContent=describe(mv,origin);$('result').hidden=false;$('status').textContent='Đã phân tích xong · Pikafish '+engineThreads+' luồng.';draw();finish()}
   else{$('status').textContent='Engine không tìm thấy nước đi hợp lệ.';finish()}
  }
 };
 worker.onerror=e=>failure(e.message||'Lỗi tải dữ liệu');
 worker.postMessage({init:true,threads});
}
$('analyse').onclick=()=>{try{validate()}catch(e){$('status').textContent=e.message;return}resetAnalysis();deepest=0;stopping=false;origin=state.slice();originSide=side;replayStep=0;busy=true;$('analyse').disabled=true;$('stop').hidden=false;let strength='30000';job={fen:fen(),time:Number(strength)||15000,continuous:strength==='continuous'};timeout=setTimeout(()=>{cancel();$('status').textContent='Hết thời gian tải engine. Kiểm tra mạng và thử lại.'},180000);if(!worker)attachEngine();else if(ready)startJob()};
$('stop').onclick=()=>{if(!busy)return;if(engineThreads>1&&ready&&job?.continuous){stopping=true;worker.postMessage({commands:['stop']});$('status').textContent='Đang dừng…';setTimeout(()=>{if(stopping&&busy)cancel()},3000)}else{cancel();$('status').textContent=best?'Đã dừng · giữ kết quả gần nhất.':'Đã dừng phân tích.'}};
function showStep(n){if(playMode)return;if(busy){$('status').textContent='Hãy dừng phân tích trước khi xem chuỗi nước.';return}if(!origin||!pv.length)return;state=origin.slice();for(let m of pv.slice(0,n)){let [a,b]=coords(m);state[b]=state[a];state[a]=''}best=pv[n]||null;side=n%2?(originSide==='w'?'b':'w'):originSide;$('red').classList.toggle('chosen',side==='w');$('black').classList.toggle('chosen',side==='b');draw();$('status').textContent='Đang xem nước '+n+'/'+pv.length+' (bấm Phân tích để tính lại).'}
$('apply').onclick=()=>{if(busy){$('status').textContent='Hãy dừng phân tích trước khi thực hiện nước đi.';return}if(!pv.length||!origin)return;save();state=origin.slice();let [a,b]=coords(pv[0]);state[b]=state[a];state[a]='';setSide(originSide==='w'?'b':'w')};let replayStep=0;$('replay').onclick=()=>{if(pv.length){replayStep=(replayStep+1)%(pv.length+1);showStep(replayStep)}};
// Calibrated perspective scan. Compare normalized glyphs against real font templates.
let img=null,corners=[],templates=null;const photo=$('photo'),pc=photo.getContext('2d',{willReadFrequently:true});
let candidates=[],scanGeneration=0;
async function loadPhoto(file){
 if(!file)return;let token=++scanGeneration; if(playMode)switchMode(false);if(busy)cancel();
 $('scanArea').hidden=false;$('scanResult').textContent='Đang tìm bàn cờ và nhận quân…';$('scanHint').textContent='';$('scan').disabled=true;corners=[];candidates=[];$('photoFlip').checked=false;
 let url=URL.createObjectURL(file),next=new Image();
 next.onload=async()=>{URL.revokeObjectURL(url);if(token!==scanGeneration)return;img=next;let scale=Math.min(1,1440/Math.max(img.width,img.height));photo.width=Math.round(img.width*scale);photo.height=Math.round(img.height*scale);await autoRead(token)};
 next.onerror=()=>{URL.revokeObjectURL(url);$('scanResult').textContent='Ảnh không đọc được. Thử JPG hoặc PNG.'};next.src=url;
}
for(let id of ['camera','upload','quickCamera','quickUpload'])$(id).onchange=e=>{let f=e.target.files[0];e.target.value='';loadPhoto(f)};
$('sample').onclick=async()=>{let r=await fetch('sample.jpg');loadPhoto(await r.blob())};
async function autoRead(token=scanGeneration){
 $('scanResult').textContent='Đang tự dò đường kẻ và góc bàn…';await new Promise(r=>setTimeout(r,40));
 try{pc.drawImage(img,0,0,photo.width,photo.height);let data=pc.getImageData(0,0,photo.width,photo.height);
 candidates=axisBoards(data);if(!candidates.length)candidates=detectBoards(data);
 if(token!==scanGeneration)return;
 if(!candidates.length){$('scanResult').textContent='Chưa tìm thấy bàn cờ rõ ràng. Hãy thử ảnh chụp đầy đủ bàn, ít nghiêng và rõ chữ.';corners=[];paintPhoto();return}
 corners=candidates[0];await readBoard(true,token)
 }catch(e){$('scanResult').textContent='Không đọc được bàn cờ: '+e.message}
}
$('autoCorners').onclick=()=>autoRead();
function paintPhoto(){if(!img)return;pc.drawImage(img,0,0,photo.width,photo.height);pc.strokeStyle='#19dca0';pc.fillStyle='#19dca0';pc.lineWidth=3;corners.forEach(([x,y],i)=>{pc.beginPath();pc.arc(x,y,7,0,Math.PI*2);pc.fill();pc.font='bold 23px sans-serif';pc.fillText(i+1,x+10,y-9)});if(corners.length===4){pc.beginPath();corners.forEach(([x,y],i)=>i?pc.lineTo(x,y):pc.moveTo(x,y));pc.closePath();pc.stroke()}$('scanHint').textContent=corners.length===4?'Đã căn 4 góc. Bấm nhận diện.':'Chạm giao điểm '+['trên trái','trên phải','dưới phải','dưới trái'][corners.length]+' của bàn cờ.';$('scan').disabled=corners.length!==4}
photo.onclick=e=>{if(corners.length===4)return;let r=photo.getBoundingClientRect();corners.push([(e.clientX-r.left)*photo.width/r.width,(e.clientY-r.top)*photo.height/r.height]);paintPhoto()};$('resetCorners').onclick=()=>{corners=[];paintPhoto()};
function homography(q){let A=[],uv=[[0,0],[8,0],[8,9],[0,9]];uv.forEach(([u,v],i)=>{let [x,y]=q[i];A.push([u,v,1,0,0,0,-u*x,-v*x,x],[0,0,0,u,v,1,-u*y,-v*y,y])});for(let i=0;i<8;i++){let m=i;for(let j=i+1;j<8;j++)if(Math.abs(A[j][i])>Math.abs(A[m][i]))m=j;[A[i],A[m]]=[A[m],A[i]];let n=A[i][i];if(Math.abs(n)<1e-7)throw Error('Bốn góc không hợp lệ.');A[i]=A[i].map(x=>x/n);for(let j=0;j<8;j++)if(j!==i){let v=A[j][i];A[j]=A[j].map((x,k)=>x-v*A[i][k])}}let h=A.map(r=>r[8]);return (u,v)=>{let d=h[6]*u+h[7]*v+1;return [(h[0]*u+h[1]*v+h[2])/d,(h[3]*u+h[4]*v+h[5])/d]}}
function normalize(mask,N){let x0=N,y0=N,x1=-1,y1=-1,count=0;for(let y=0;y<N;y++)for(let x=0;x<N;x++)if(mask[y*N+x]){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);count++}if(x1-x0<5||y1-y0<5||count<22)return null;let arr=[];for(let y=0;y<20;y++)for(let x=0;x<20;x++){let xx=x0+(x1-x0)*x/19,yy=y0+(y1-y0)*y/19;arr.push(mask[Math.round(yy)*N+Math.round(xx)]?255:0)}return arr}
const norms=new WeakMap();function norm(a){if(!norms.has(a)){let v=0;for(let i=0;i<a.length;i++)v+=a[i]*a[i];norms.set(a,Math.sqrt(v)||1)}return norms.get(a)}function match(arr,t){let dot=0;for(let i=0;i<400;i++)dot+=arr[i]*t[i];return dot/(norm(arr)*norm(t))}
function extractGlyph(data,map,x,y,dx=0,dy=0){
 const N=40;
 function sample(u,v){let [x,y]=map(u,v);x=Math.max(0,Math.min(data.width-1,Math.round(x)));y=Math.max(0,Math.min(data.height-1,Math.round(y)));let i=(y*data.width+x)*4;return [data.data[i],data.data[i+1],data.data[i+2]]}
 function lumAt(u,v){let [x,y]=map(u,v);x=Math.max(0,Math.min(data.width-1,Math.round(x)));y=Math.max(0,Math.min(data.height-1,Math.round(y)));let i=(y*data.width+x)*4;return (data.data[i]+data.data[i+1]+data.data[i+2])/3}
 function ringAt(u,v){
  const counts=[0,0,0,0,0],strength=[0,0,0,0,0],quadrants=Array.from({length:5},()=>[0,0,0,0]);
  for(let i=0;i<24;i++){let t=i*Math.PI/12,co=Math.cos(t),si=Math.sin(t),lum=r=>lumAt(u+r*co,v+r*si);
   let ls=Array.from({length:15},(_,j)=>lum(.21+j*.02));
   for(let j=0;j<5;j++){let k=5+j,inner=Math.max(ls[k-3],ls[k-2]),dark=Math.min(ls[k-1],ls[k],ls[k+1]),outer=Math.max(ls[k+2],ls[k+3]),di=inner-dark,doo=outer-dark;
    if(di>23&&doo>8){counts[j]++;quadrants[j][Math.floor(i/6)]++;strength[j]+=Math.min(70,di)+Math.min(40,doo)}
   }
  }
  let best={score:0,old:0,wide:0,radius:.38};
  for(let j=0;j<5;j++){let q=quadrants[j],floor=Math.min(...q),score=counts[j]+strength[j]/160+floor*1.2; if(floor===0)score*=.65;if(score>best.score)best={score,old:counts[j],wide:floor,radius:.31+j*.02};}
  return best;
 }
 let cx=x+dx,cy=y+dy;
 let hint=0;for(let i=0;i<12;i++){let a=i*Math.PI/6,c=Math.cos(a),s=Math.sin(a),l=k=>lumAt(cx+k*c,cy+k*s);if(Math.max(l(.20),l(.29),l(.32))-Math.min(l(.31),l(.35),l(.40),l(.46))>23)hint++}
 if(hint<2)return null;
 let r=ringAt(cx,cy),rank=r.score;
 if(r.old<20||r.wide<4){for(let ox of [-.16,-.08,0,.08,.16])for(let oy of [-.22,-.11,0,.11,.22]){if(!ox&&!oy)continue;let z=ringAt(x+dx+ox,y+dy+oy),v=z.score-2*Math.hypot(ox,oy);if(v>rank){rank=v;r=z;cx=x+dx+ox;cy=y+dy+oy}}}
 let bx=cx,by=cy;for(let ox of [-.035,0,.035])for(let oy of [-.035,0,.035]){if(!ox&&!oy)continue;let z=ringAt(bx+ox,by+oy),v=z.score-2*Math.hypot(bx+ox-x-dx,by+oy-y-dy);if(v>rank){rank=v;r=z;cx=bx+ox;cy=by+oy}}
 if(r.old<13||r.wide<2||r.score<31)return null;
 let pixels=[],reds=0;
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){let [r,g,b]=sample(cx+(i-(N-1)/2)*.60/N,cy+(j-(N-1)/2)*.60/N);let l=(r+g+b)/3;pixels.push({l,red:r-g>38&&r-b>28&&g<140})}
 let a=pixels.map(p=>p.l).sort((a,b)=>a-b),lo=a[Math.floor(a.length*.12)],hi=a[Math.floor(a.length*.85)];if(hi-lo<26)return null;
 let threshold=lo+(hi-lo)*.47,mask=pixels.map((p,i)=>{let dx=i%N-(N-1)/2,dy=Math.floor(i/N)-(N-1)/2;let ink=(p.l<threshold||p.red)&&Math.hypot(dx,dy)<N*.46;if(ink&&p.red)reds++;return ink?1:0});
 let ink=mask.reduce((s,v)=>s+v,0);if(ink<45||ink>850)return null;
 let off=mask.filter((v,i)=>v&&Math.abs(i%N-19.5)>4&&Math.abs(Math.floor(i/N)-19.5)>4).length;if(off<22)return null;
 let arr=normalize(mask,N);if(!arr)return null;return {arr,red:reds/ink>.22,ring:r.score,cx,cy};
}
function recognize(data,q){
 let map=homography(q),found=Array(90).fill(''),uncertain=0,confidence=0;
 for(let y=0;y<10;y++)for(let x=0;x<9;x++){
  let f=extractGlyph(data,map,x,y);if(!f)continue;let best=null,byLabel={};
  for(let [p,t] of templates)if((p===p.toUpperCase())===f.red){let score=match(f.arr,t);if(!best||score>best[1])best=[p,score];byLabel[p]=Math.max(byLabel[p]||0,score)}
  if(!best||best[1]<.52||(f.ring<22&&best[1]<.73))continue;let [p,score]=best;found[y*9+x]=p;confidence+=score;if(score<.65||Object.entries(byLabel).some(([key,v])=>key!==p&&v>score-.025))uncertain++;
 }
 let reversed=found.indexOf('K')>=0&&found.indexOf('k')>=0&&found.indexOf('K')<found.indexOf('k');
 if(reversed)found.reverse();
 let count=found.filter(Boolean).length,valid=true,penalty=0;
 for(let i=0;i<90;i++)if(found[i]&&!placementOK(found[i],i)){valid=false;penalty+=4}
 for(let king of ['K','k']){let idx=found.indexOf(king),x=idx%9,y=Math.floor(idx/9);if(found.filter(p=>p===king).length!==1||x<3||x>5||(king==='K'?y<7:y>2)){valid=false;penalty+=6}}
 for(let p of 'ABNRCPabnrcp'){let max=p.toUpperCase()==='P'?5:2,n=found.filter(x=>x===p).length;if(n>max){penalty+=n-max;valid=false}}
 if(valid){let a=found.indexOf('K'),b=found.indexOf('k');if(a%9===b%9&&!found.some((p,i)=>p&&i>b&&i<a&&i%9===a%9)){valid=false;penalty+=5}}
 return {found,count,valid,uncertain,confidence,reversed,quality:confidence-penalty*3+(valid?5:0)};
}
async function readBoard(automatic=false,token=scanGeneration){
 try{
 $('scan').disabled=true;$('scanResult').textContent='Đang nhận diện quân cờ…';
 if(!templates)templates=await fetch('templates.json?v=9').then(r=>r.json()).then(ts=>ts.concat(ts.map(([p,t])=>[p,t.slice().reverse()])));
 if(token!==scanGeneration)return;
 pc.drawImage(img,0,0,photo.width,photo.height);let data=pc.getImageData(0,0,photo.width,photo.height),options=automatic?candidates:[corners];
 let best=null;
 for(let q of options){
  let r=recognize(data,q);if(!best||r.quality>best.quality)best={...r,q};
  if(r.valid&&r.count===32&&r.uncertain<=3)break;
 }
 if(automatic&&(!best||!best.valid||(best.count<32&&best.uncertain>2))){
 for(let q of detectBoards(data)){let r=recognize(data,q);if(!best||r.quality>best.quality)best={...r,q};if(r.valid&&r.count===32&&r.uncertain<=1)break}
 }
 if(automatic&&(!best||!best.valid||(best.count<32&&best.uncertain>2))){
 for(let q of surfaceBoards(data)){let r=recognize(data,q);if(!best||r.quality>best.quality)best={...r,q};if(r.valid&&r.count===32&&r.uncertain<=1)break}
 }
 if(automatic&&(!best||!best.valid||(best.count<32&&best.uncertain>2))){
 for(let q of perspectiveBoards(data,options)){let r=recognize(data,q);if(!best||r.quality>best.quality)best={...r,q}}
 }
 if(!best||best.count<2)throw Error('Không nhận ra quân cờ. Hãy thử ảnh rõ hơn.');
 if(!automatic&&$('photoFlip').checked!==best.reversed){best.found.reverse();best.reversed=$('photoFlip').checked}
 corners=best.q;$('photoFlip').checked=best.reversed;save();state=best.found;flip=best.reversed;
 let suggested=best.reversed?'b':'w';if(best.valid&&checked(state,other(suggested))&&!checked(state,suggested))suggested=other(suggested);setSide(suggested);paintPhoto();
 const summary='Nhận diện '+best.count+' quân'+(best.uncertain?', '+best.uncertain+' quân cần kiểm tra':'')+'.';
 $('scanResult').textContent=summary;
 // Import immediately when plausible. The side to move can be corrected with a single tap.
 if(automatic&&best.valid&&best.uncertain<=Math.max(2,Math.floor(best.count*.18))&&!checked(state,other(side))){
  let root=fen();boardBackup=null;playMode=true;ai.w=ai.b=false;analysisOn=true;newGame(root);$('recognitionStatus').textContent=summary+' Kiểm tra lại quân và bên tới lượt.';$('recognitionStatus').hidden=false;$('fixRecognition').hidden=false;
 }else{
  $('recognitionStatus').hidden=true;$('fixRecognition').hidden=true;$('editor').open=true;
  $('scanResult').textContent=summary+' Kiểm tra và sửa quân nếu cần, rồi bấm “Dùng thế cờ”.';
  $('analyse').click();
 }
 }catch(e){$('scanResult').textContent='Không thể nhận diện: '+e.message}finally{$('scan').disabled=corners.length!==4}
}
$('scan').onclick=()=>readBoard(false);
// Board workspace and game history
let playMode=false,gameOver=false,playMoves=[],playHistory=[],lastMove=null;
let ai={w:false,b:true},analysisOn=false,gameRoot=initial+' w - - 0 1',review=null,replayTimer=null,machineCandidate=null,wantMoveNow=false;
const sideName=s=>s==='w'?'Đỏ':'Đen';
function updateTurn(){
 $('turnText').textContent=gameOver&&playMode?'Ván cờ kết thúc':sideName(side)+' tới lượt'+(playMode&&checked(state,side)?' · bị chiếu':'')+(playMode&&ai[side]&&review===null?' · AI':'');
}
function syncMode(){
 document.body.classList.toggle('play',playMode);if(!playMode){$('recognitionStatus').hidden=true;$('fixRecognition').hidden=true}
 for(let id of ['scanPanel','editor','clear','analysisControls','fenPanel'])$(id).hidden=playMode;
 for(let id of ['playControls','timeline','saveGame','savedPanel'])$(id).hidden=!playMode;
 $('playTab').classList.toggle('active',playMode);$('scanTab').classList.toggle('active',!playMode);
 for(let [id,on] of [['playRed',ai.w],['playBlack',ai.b],['analysisToggle',analysisOn]]){$(id).classList.toggle('chosen',on);$(id).setAttribute('aria-pressed',on)}
 $('retryMachine').hidden=true;updateMoveButton();
}
function updateMoveButton(){$('moveNow').disabled=!playMode||gameOver||review!==null;$('moveNow').textContent=busy&&job?.play?'Đi ngay':'Máy đi';}
function clearReplay(){if(replayTimer){clearInterval(replayTimer);replayTimer=null}$('autoReplay').textContent='Tự xem'}
function currentPly(){return review===null?playMoves.length:review}
function renderHistory(){$('swapTurn').hidden=!playMode||playMoves.length!==0;
 let list=$('moveList'),current=currentPly();list.replaceChildren();
 for(let [i,m] of ['Khai cuộc',...playMoves].entries()){let b=document.createElement('button');b.textContent=i?i+'. '+m:m;b.classList.toggle('chosen',i===current);b.onclick=()=>seek(i);list.append(b)}
 let active=list.children[current];if(active)list.scrollLeft=Math.max(0,active.offsetLeft-list.offsetLeft-list.clientWidth/2);
 $('firstMove').disabled=$('prevMove').disabled=current===0;
 $('nextMove').disabled=current===playMoves.length;$('lastMove').disabled=current===playMoves.length&&review===null;
}
function newGame(root=initial+' w - - 0 1'){$('recognitionStatus').hidden=true;$('fixRecognition').hidden=true;
 if(busy)cancel();clearReplay();review=null;playMoves=[];playHistory=[];gameOver=false;lastMove=null;gameRoot=root;state=parse(root);side=root.split(/\s+/)[1]==='b'?'b':'w';selected=-1;resetAnalysis();syncMode();renderHistory();draw();advance();
}
let boardBackup=null;
function switchMode(want){
 if(want===playMode)return;if(busy)cancel();clearReplay();
 if(!want){boardBackup={state:state.slice(),side,flip,gameRoot,playMoves:playMoves.slice(),playHistory:playHistory.slice(),lastMove,review,gameOver};playMode=false;lastMove=null;selected=-1;history=[];selectMode('move');setSide(side);syncMode();return}
 playMode=true;selected=-1;resetAnalysis();syncMode();
 if(boardBackup){({state,side,flip,gameRoot,playMoves,playHistory,lastMove,review,gameOver}=boardBackup);boardBackup=null;draw();renderHistory();advance()}else newGame();
}
function startAnalysis(){if(!busy){$('analyse').click()}}
function advance(){
 draw();renderHistory();$('retryMachine').hidden=true;updateMoveButton();
 if(!hasLegal(state,side)){gameOver=true;updateTurn();updateMoveButton();$('status').textContent=sideName(other(side))+' thắng — '+sideName(side)+' hết nước đi.';return}
 if(review!==null){$('status').textContent='Đang xem nước '+review+'/'+playMoves.length;if(analysisOn)startAnalysis();return}
 if(ai[side]){machineThink();return}
 $('status').textContent=checked(state,side)?'Đang bị chiếu. Hãy đỡ chiếu.':'Chạm quân rồi chọn điểm đến.';
 if(analysisOn)startAnalysis();
}
function playClick(i){
 if(gameOver||review===null&&ai[side]||busy&&job?.play)return;
 if(colour(state[i])===side){selected=selected===i?-1:i;draw();return}
 if(selected<0)return;
 if(!legalMove(state,selected,i,side)){$('status').textContent='Nước đi không hợp lệ.';return}
 if(busy)cancel();clearReplay();
 if(review!==null){playMoves.length=review;playHistory.length=review;review=null}
 commitMove(selected,i);advance();
}
function commitMove(a,b){
 playHistory.push({state:state.slice(),side,lastMove});
 lastMove=moveCode(a,b);playMoves.push(lastMove);state[b]=state[a];state[a]='';side=other(side);selected=-1;best=null;pv=[];origin=null;$('result').hidden=true;$('liveStat').hidden=true;draw();
}
function machineThink(oneShot=false){
 if(!playMode||gameOver||(!oneShot&&!ai[side])||busy||review!==null)return;
 $('retryMachine').hidden=true;deepest=0;origin=state.slice();originSide=side;busy=true;machineCandidate=null;wantMoveNow=false;$('stop').hidden=false;$('analyse').disabled=true;
 job={fen:fen(),time:3000,continuous:false,play:true,oneShot};updateMoveButton();$('status').textContent='Máy đang suy nghĩ…';
 timeout=setTimeout(()=>{cancel();$('status').textContent='Tải engine quá lâu. Bấm Máy đi tiếp.'},180000);
 if(!worker)attachEngine();else if(ready)startJob();
}
function machineMove(m,oneShot=false){
 machineCandidate=null;wantMoveNow=false;
 if(!playMode||(!oneShot&&!ai[side])||review!==null)return;
 const ij=coords(m);
 if(!ij||!legalMove(state,ij[0],ij[1],side)){
 if(!hasLegal(state,side)){advance();return}
 $('status').textContent='Engine chưa trả về nước hợp lệ. Thử lại.';$('retryMachine').hidden=false;return}
 commitMove(ij[0],ij[1]);advance();
}
function seek(n,auto=false){
 if(!auto)clearReplay();if(busy)cancel();n=Math.max(0,Math.min(n,playMoves.length));
 let p=gameRoot.split(/\s+/);state=parse(p[0]);side=p[1]==='b'?'b':'w';
 for(let m of playMoves.slice(0,n)){let [a,b]=coords(m);state[b]=state[a];state[a]='';side=other(side)}
 lastMove=playMoves[n-1]||null;review=n;gameOver=false;selected=-1;resetAnalysis();draw();renderHistory();$('status').textContent='Đang xem nước '+n+'/'+playMoves.length;
 if(analysisOn&&!auto)startAnalysis();
}
function resume(){
 if(busy)cancel();clearReplay();review=null;gameOver=false;advance();
}
function toggleAi(s){
 let candidate=!ai[s]&&s===side&&review===null&&deepest>=15?usableBest():null;if(busy)cancel();clearReplay();ai[s]=!ai[s];if(ai[s])analysisOn=false;if(!ai.w&&!ai.b)machineCandidate=null;syncMode();
 if(review!==null&&review===playMoves.length)review=null;if(candidate&&ai[side]){machineMove(candidate);return}advance();
}
function toggleAnalysis(){
 if(busy)cancel();analysisOn=!analysisOn;if(analysisOn){ai.w=ai.b=false}else resetAnalysis();syncMode();advance();
}
const editStart=$('start').onclick,editUndo=$('undo').onclick;
$('start').onclick=()=>playMode?newGame():editStart();
$('undo').onclick=()=>{if(!playMode){editUndo();return}let i=currentPly()-1;if(i<0)return;if(ai.w!==ai.b&&i>0){let h=playHistory[i];if(h&&ai[h.side])i--}seek(i);playMoves.length=i;playHistory.length=i;review=null;advance()};
$('playTab').onclick=()=>switchMode(true);$('scanTab').onclick=()=>switchMode(false);$('fixRecognition').onclick=()=>{switchMode(false);$('editor').open=true;};
$('playRed').onclick=()=>toggleAi('w');$('playBlack').onclick=()=>toggleAi('b');$('analysisToggle').onclick=toggleAnalysis;
function usableBest(){return best&&origin&&originSide===side&&origin.every((p,i)=>p===state[i])&&coords(best)&&legalMove(state,...coords(best),side)?best:null}
$('moveNow').onclick=()=>{
 if(!playMode||gameOver||review!==null)return;
 if(busy&&job?.play){
  if(machineCandidate&&deepest>=5){let m=machineCandidate,one=job.oneShot;cancel();machineMove(m,one)}else{wantMoveNow=true;$('status').textContent='Máy sẽ đi ngay khi có kết quả.'}
  return;
 }
 let m=usableBest();
 if(m&&deepest>=8){if(busy)cancel();machineMove(m,true);return}
 if(busy)cancel();machineThink(true);
};
$('retryMachine').onclick=()=>{if(review!==null&&review===playMoves.length)resume();else machineThink()};
$('firstMove').onclick=()=>seek(0);$('prevMove').onclick=()=>seek(currentPly()-1);$('nextMove').onclick=()=>seek(currentPly()+1);$('lastMove').onclick=()=>{seek(playMoves.length);resume()};
$('autoReplay').onclick=()=>{if(replayTimer){clearReplay();return}if(currentPly()===playMoves.length)seek(0);$('autoReplay').textContent='Dừng xem';replayTimer=setInterval(()=>{if(currentPly()>=playMoves.length){clearReplay();return}seek(currentPly()+1,true)},900)};
$('swapTurn').onclick=()=>{if(!playMode||playMoves.length)return;if(busy)cancel();side=other(side);if(checked(state,other(side))){side=other(side);$('status').textContent='Không thể đổi lượt vì bên kia đang bị chiếu.';return}gameRoot=fen();gameOver=false;advance()};
$('usePosition').onclick=()=>{try{validate();if(checked(state,other(side)))throw Error('Bên chưa tới lượt đang bị chiếu. Kiểm tra thế cờ.');let root=fen();boardBackup=null;playMode=true;ai.w=ai.b=false;analysisOn=true;newGame(root)}catch(e){$('status').textContent=e.message}};
function gameData(){return {root:gameRoot,moves:playMoves.slice(),name:new Date().toLocaleString('vi-VN')}}
function readSaves(){try{return JSON.parse(localStorage.getItem('pl-cotuong-games')||'[]')}catch{return []}}
function storeSaves(g){localStorage.setItem('pl-cotuong-games',JSON.stringify(g));renderSaves()}
function loadGame(g){
 if(typeof g.root!=='string'||!Array.isArray(g.moves)||g.moves.length>2000)throw Error('Tệp ván cờ không hợp lệ');
 let pos=parse(g.root),turn=g.root.split(/\s+/)[1]==='b'?'b':'w',rootSide=turn,ph=[],prev=null;
 for(let k of ['K','k'])if(pos.filter(p=>p===k).length!==1)throw Error('Thiếu Tướng');
 for(let m of g.moves){let ij=coords(m);if(!ij||!legalMove(pos,ij[0],ij[1],turn))throw Error('Tệp có nước đi không hợp lệ');ph.push({state:pos.slice(),side:turn,lastMove:prev});let [a,b]=ij;pos[b]=pos[a];pos[a]='';turn=other(turn);prev=m}
 if(busy)cancel();clearReplay();ai.w=ai.b=false;analysisOn=false;playMode=true;gameRoot=g.root;playHistory=ph;playMoves=g.moves.slice();state=pos;side=turn;review=null;lastMove=prev;gameOver=false;selected=-1;boardBackup=null;resetAnalysis();syncMode();advance();
}
function renderSaves(){let list=$('savedList');list.replaceChildren();readSaves().forEach((g,i)=>{let row=document.createElement('div');row.className='row';let b=document.createElement('button');b.className='ghost';b.textContent=g.name+' · '+g.moves.length+' nước';b.onclick=()=>{try{loadGame(g)}catch(e){$('status').textContent=e.message}};let d=document.createElement('button');d.className='ghost';d.textContent='Xóa';d.onclick=()=>{if(confirm('Xóa ván này?')){let a=readSaves();a.splice(i,1);storeSaves(a)}};row.append(b,d);list.append(row)});if(!list.children.length)list.textContent='Chưa có ván đã lưu.'}
$('saveGame').onclick=()=>{try{let a=readSaves();a.unshift(gameData());storeSaves(a.slice(0,40));$('status').textContent='Đã lưu ván cờ trên thiết bị.'}catch(e){$('status').textContent='Không lưu được ván cờ.'}};
$('exportGame').onclick=()=>{let u=URL.createObjectURL(new Blob([JSON.stringify(gameData())],{type:'application/json'})),a=document.createElement('a');a.href=u;a.download='van-co.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),10000)};
$('importGame').onchange=async e=>{try{let f=e.target.files[0];if(f)loadGame(JSON.parse(await f.text()))}catch(err){$('status').textContent=err.message}finally{e.target.value=''}};
renderSaves();switchMode(true);
for(let [id,colour] of [['red','w'],['black','b']])$(id).onclick=()=>{if(side!==colour){setSide(colour);$('analyse').click()}};
if('serviceWorker' in navigator){
 let interacted=false;for(let ev of ['pointerdown','keydown','change'])document.addEventListener(ev,()=>{interacted=true},{capture:true,once:true});
 function optimize(){if(!crossOriginIsolated&&!interacted&&!busy&&!sessionStorage.getItem('pl-v6-isolation')){sessionStorage.setItem('pl-v6-isolation','1');location.reload();return true}return false}
 function warm(){if(!worker&&!busy&&!interacted&&playMode)attachEngine()}
 navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(()=>navigator.serviceWorker.ready).then(async()=>{
  if(navigator.serviceWorker.controller&&optimize())return;
  if((await Promise.all(Array.from({length:6},(_,i)=>caches.match(new URL('engine2026/pikafish.nnue.part'+String(i+1).padStart(3,'0'),location.href).href)))).every(Boolean)){$('offline').textContent='Đã lưu dữ liệu offline';warm()}else $('offline').textContent='Đang lưu dữ liệu offline…';
  navigator.serviceWorker.addEventListener('message',e=>{if(e.data==='offline-ready'){$('offline').textContent='Đã lưu dữ liệu offline';if(!optimize())warm()}if(e.data==='offline-failed')$('offline').textContent='Chưa lưu đủ dữ liệu, cần kết nối mạng';});
  navigator.serviceWorker.controller?.postMessage('cache-engine');
 }).catch(()=>{$('offline').textContent='Offline chưa sẵn sàng'});
 navigator.serviceWorker.addEventListener('controllerchange',()=>{if(optimize())return;if(!interacted&&!busy&&!sessionStorage.getItem('pl-recognition-reload')){sessionStorage.setItem('pl-recognition-reload','1');location.reload();return}navigator.serviceWorker.controller?.postMessage('cache-engine')});
}


// Local grid detection: estimate projected lattice at several rotations and refine its
// four corners against the actual grid lines. No image leaves the device.
function detectBoards(data){
 const W=data.width,H=data.height,D=data.data,k=Math.min(1,680/Math.max(W,H)),w=Math.round(W*k),h=Math.round(H*k);
 const g=new Float32Array(w*h);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){let i=(Math.min(H-1,Math.round(y/k))*W+Math.min(W-1,Math.round(x/k)))*4;g[y*w+x]=(D[i]+D[i+1]+D[i+2])/3}
 const angles=[0,-4,4,-8,8,-13,13,-18,18],all=[];
 function fits(p,n,minStep,maxStep){
  let smooth=Array.from(p,(_,i)=>Math.max(p[i],p[i-1]||0,p[i+1]||0));
  let max=Math.max(...smooth)||1,peak=smooth.map(v=>v/max);
  let out=[];
  for(let s=minStep;s<=maxStep;s+=.5){
   let best=[];
   for(let a=0;a+(n-1)*s<p.length;a++){
    let sum=0,floor=1;
    for(let j=0;j<n;j++){let z=peak[Math.round(a+j*s)]||0;sum+=z;floor=Math.min(floor,z)}
    let v=sum/n*.85+floor*.15;
    if(best.length<3||v>best[best.length-1].v){if(best.some(b=>Math.abs(b.a-a)<3&&b.v>=v))continue;best=best.filter(b=>Math.abs(b.a-a)>=3);best.push({a,s,v});best.sort((a,b)=>b.v-a.v);best=best.slice(0,3)}
   }out.push(...best);
  }return out;
 }
 // Coordinates are rotated around the image centre; projection padding retains all edges.
 const pad=Math.ceil(Math.hypot(w,h)),mid=pad/2;
 for(let deg of angles){
  let t=deg*Math.PI/180,c=Math.cos(t),s=Math.sin(t),px=new Float64Array(pad),py=new Float64Array(pad);
  for(let y=1;y<h-1;y+=2)for(let x=1;x<w-1;x+=2){
   const gx=g[y*w+x+1]-g[y*w+x-1],gy=g[(y+1)*w+x]-g[(y-1)*w+x],u=gx*c+gy*s,v=-gx*s+gy*c;
   const X=Math.round((x-w/2)*c+(y-h/2)*s+mid),Y=Math.round(-(x-w/2)*s+(y-h/2)*c+mid);
   px[X]+=Math.max(0,Math.abs(u)-Math.abs(v)*.45);py[Y]+=Math.max(0,Math.abs(v)-Math.abs(u)*.45);
  }
  let lo=Math.max(9,Math.min(w,h)*.055),hi=Math.min(w/7,h/8)*1.12;
  let xs=fits(px,9,lo,hi),ys=fits(py,10,lo,hi);
  const byStep=new Map();for(let y of ys){let v=Math.round(y.s*2);if(!byStep.has(v))byStep.set(v,[]);byStep.get(v).push(y)}
  function un(x,y){return [(w/2+(x-mid)*c-(y-mid)*s)/k,(h/2+(x-mid)*s+(y-mid)*c)/k]}
  let local=[];
  for(let x of xs)for(let j=Math.round(x.s*2*.89);j<=Math.round(x.s*2*1.12);j++)for(let y of byStep.get(j)||[]){
   let q=[un(x.a,y.a),un(x.a+8*x.s,y.a),un(x.a+8*x.s,y.a+9*y.s),un(x.a,y.a+9*y.s)];
   if(q.some(([a,b])=>a<0||b<0||a>=W||b>=H))continue;
   let v=(x.v+y.v)/2-.11*Math.abs(Math.log(x.s/y.s))+.30*Math.min(x.s,y.s)/hi;
   local.push({q,v});
  }
  local.sort((a,b)=>b.v-a.v);for(let x of local){if(all.length&&local.filter(z=>z.v>x.v).length>40)break;if(all.some(z=>z.angle===deg&&distance(z.q,x.q)<Math.min(W,H)*.018))continue;all.push({...x,angle:deg});if(all.filter(z=>z.angle===deg).length>=6)break}
 }
 function distance(a,b){return a.reduce((s,p,i)=>s+Math.hypot(p[0]-b[i][0],p[1]-b[i][1]),0)/4}
 function lum(x,y){let X=x*k,Y=y*k,ix=Math.floor(X),iy=Math.floor(Y);if(ix<0||iy<0||ix>=w-1||iy>=h-1)return 128;let dx=X-ix,dy=Y-iy,i=iy*w+ix;return (g[i]*(1-dx)+g[i+1]*dx)*(1-dy)+(g[i+w]*(1-dx)+g[i+w+1]*dx)*dy}
 function quality(q){
  let f;try{f=homography(q)}catch{return -1}
  let total=0,n=0;
  function at(u,v,du,dv){
   let a=f(u,v),b=f(u+du,v+dv),c=f(u-du,v-dv);
   const l=lum(...a),l1=lum(...b),l2=lum(...c);
   return Math.min(85,Math.abs(l-(l1+l2)/2));
  }
  // Samples between intersections to avoid most glyph centres.
  for(let x=0;x<=8;x++)for(let y=0;y<9;y++)if(y!==4||x===0||x===8)for(let t of [.39,.5,.61]){total+=at(x,y+t,.075,0);n++}
  for(let y=0;y<=9;y++)for(let x=0;x<8;x++)for(let t of [.39,.5,.61]){total+=at(x+t,y,0,.075);n++}
  return total/n;
 }
 all.sort((a,b)=>b.v-a.v);let short=all.slice(0,22);
 // Preserve one or more proposals from every angle; the line quality rejects spurious UI grids.
 for(let angle of angles){let a=all.find(z=>z.angle===angle);if(a&&!short.includes(a))short.push(a)}
 for(let a of short){
  let q=a.q.map(p=>p.slice()),cell=(Math.hypot(q[0][0]-q[1][0],q[0][1]-q[1][1])/8+Math.hypot(q[0][0]-q[3][0],q[0][1]-q[3][1])/9)/2;
  let best=quality(q);
  for(let delta of [cell*.10,cell*.05,cell*.025,Math.max(.45,cell*.0125)]){
   for(let iter=0;iter<2;iter++)for(let j=0;j<4;j++)for(let axis=0;axis<2;axis++){
    let orig=q[j][axis],xbest=orig;
    for(let sign of [-1,1]){q[j][axis]=orig+sign*delta;let m=quality(q);if(m>best){best=m;xbest=q[j][axis]}}
    q[j][axis]=xbest;
   }
  }
  a.refined=q;a.score=best+18*cell*8/Math.min(W,H);a.cell=cell;
 }
 short.sort((a,b)=>b.score-a.score);let result=[];
 for(let a of short){if(!result.some(z=>distance(z,a.refined)<a.cell*.035))result.push(a.refined);if(!result.some(z=>distance(z,a.q)<a.cell*.035))result.push(a.q);if(result.length>=14)break}
 return result;
}
// Screenshots ordinarily have a straight, square-spaced grid. Fit both axes at
// the same pitch, using line-centre contrast instead of picking the ring edges.
function axisBoards(data){
 const w=data.width,h=data.height,d=data.data,g=new Float32Array(w*h);
 for(let i=0;i<g.length;i++)g[i]=(d[i*4]+d[i*4+1]+d[i*4+2])/3;
 let px=new Float64Array(w),py=new Float64Array(h);
 for(let y=3;y<h-3;y++)for(let x=3;x<w-3;x++){
  const i=y*w+x,l=g[i];
  if(!(y%2))px[x]+=Math.max(0,(g[i-2]+g[i+2])/2-l)+.35*Math.abs(l-(g[i-3]+g[i+3])/2);
  if(!(x%2))py[y]+=Math.max(0,(g[i-2*w]+g[i+2*w])/2-l)+.35*Math.abs(l-(g[i-3*w]+g[i+3*w])/2);
 }
 function smooth(p){let mx=Math.max(...p)||1;return Array.from(p,(z,i)=>Math.max(z,(p[i-1]||0)*.88,(p[i+1]||0)*.88)/mx)}
 let X=smooth(px),Y=smooth(py),all=[];
 function at(p,a){let j=Math.floor(a),f=a-j;return (p[j]||0)*(1-f)+(p[j+1]||0)*f}
 function fits(p,step,n){
  let q=[];
  for(let a=0;a+(n-1)*step<p.length-1;a++){
   let v=0,m=1;
   for(let j=0;j<n;j++){let z=at(p,a+j*step);v+=z;m=Math.min(m,z)}
   v=v/n*.85+m*.15;
   if(q.length<3||v>q[q.length-1].v){if(q.some(b=>Math.abs(a-b.a)<3&&b.v>=v))continue;q=q.filter(b=>Math.abs(a-b.a)>=3);q.push({a,v});q.sort((a,b)=>b.v-a.v);q=q.slice(0,3)}
  }return q;
 }
 let hiX=(w-2)/8,hiY=(h-2)/9,hi=Math.min(hiX,hiY);
 // Independent pitch matters for camera perspective and folded boards; retain square proposals.
 function proposals(p,n,max,min){let best=[];for(let step=min;step<=max;step+=.5)for(let f of fits(p,step,n))best.push({...f,step,v:f.v+.035*step/max});best.sort((a,b)=>b.v-a.v);
 let unique=[];for(let a of best){if(unique.some(b=>Math.abs(a.a-b.a)<3&&Math.abs(a.step-b.step)<.9))continue;unique.push(a);if(unique.length>=28)break}return unique;}
 let xx=proposals(X,9,hiX,Math.max(12,hi*.55)),yy=proposals(Y,10,hiY,Math.max(12,hi*.55));
 for(let x of xx)for(let y of yy){let ratio=x.step/y.step;if(ratio>.78&&ratio<1.28)all.push({x:x.a,y:y.a,sx:x.step,sy:y.step,v:(x.v+y.v)/2-.09*Math.abs(Math.log(ratio))})}
 for(let step=Math.max(12,hi*.44);step<=hi;step+=.5){let xs=fits(X,step,9),ys=fits(Y,step,10);for(let x of xs)for(let y of ys)all.push({x:x.a,y:y.a,sx:step,sy:step,v:(x.v+y.v)/2+.025*step/hi})}
 all.sort((a,b)=>b.v-a.v);let out=[];
 for(let a of all){if(out.some(b=>Math.hypot(a.x-b.x,a.y-b.y)<3&&Math.abs(a.sx-b.sx)<.9&&Math.abs(a.sy-b.sy)<.9))continue;out.push(a);if(out.length>=18)break;}
 return out.map(a=>[[a.x,a.y],[a.x+8*a.sx,a.y],[a.x+8*a.sx,a.y+9*a.sy],[a.x,a.y+9*a.sy]]);
}
// When the photo is keystoned, refine a straight estimate using progressively
// narrower bands around the horizontal and vertical lattice lines.
function perspectiveBoards(data,seeds){
 const W=data.width,H=data.height,D=data.data,k=Math.min(1,850/Math.max(W,H)),w=Math.round(W*k),h=Math.round(H*k);
 let g=new Float32Array(w*h);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){let i=(Math.min(H-1,Math.round(y/k))*W+Math.min(W-1,Math.round(x/k)))*4;g[y*w+x]=(D[i]+D[i+1]+D[i+2])/3}
 function lum(p){let X=p[0]*k,Y=p[1]*k,x=Math.floor(X),y=Math.floor(Y);if(x<0||x>=w-1||y<0||y>=h-1)return 128;let i=y*w+x,a=X-x,b=Y-y;return (g[i]*(1-a)+g[i+1]*a)*(1-b)+(g[i+w]*(1-a)+g[i+w+1]*a)*b}
 function qscore(q,band){
  let f;try{f=homography(q)}catch{return -1}let n=0,total=0;
  function evidence(u,v,vertical){
   let m=0;
   for(let t=-2;t<=2;t++){let U=u+(vertical?t*band/2:0),V=v+(vertical?0:t*band/2);
    let a=lum(f(U,V)),l=lum(f(U+(vertical?.06:0),V+(vertical?0:.06))),r=lum(f(U-(vertical?.06:0),V-(vertical?0:.06)));
    m=Math.max(m,Math.min(90,Math.abs((l+r)/2-a))*(1-.075*Math.abs(t)))
   }return m;
  }
  for(let x=0;x<=8;x++)for(let y=0;y<9;y++)if(y!==4||x===0||x===8){total+=evidence(x,y+.5,true);n++}
  for(let y=0;y<=9;y++)for(let x=0;x<8;x++){total+=evidence(x+.5,y,false);n++}
  return total/n;
 }
 const out=[];
 function edgeCandidates(a,b,cell,vertical){
  let out=[];
  for(let u=-1.15;u<=1.16;u+=.075)for(let v=-1.15;v<=1.16;v+=.075){
   let A=a.slice(),B=b.slice(),n=vertical?0:1;A[n]+=u*cell;B[n]+=v*cell;
   let val=0;
   for(let j=1;j<100;j++){let t=j/100,x=A[0]*(1-t)+B[0]*t,y=A[1]*(1-t)+B[1]*t,p=[x,y],l=p.slice(),r=p.slice();l[n]-=cell*.055;r[n]+=cell*.055;
    let z=lum(p),a1=lum(l),a2=lum(r);val+=Math.max(0,Math.min(100,Math.abs((a1+a2)/2-z)));}
   val/=99;val-=.12*(Math.abs(u)+Math.abs(v));
   if(out.length<7||val>out[out.length-1].val){if(out.some(o=>Math.abs(o.u-u)<.14&&Math.abs(o.v-v)<.14&&o.val>=val))continue;out=out.filter(o=>Math.abs(o.u-u)>=.14||Math.abs(o.v-v)>=.14);out.push({A,B,u,v,val});out.sort((a,b)=>b.val-a.val);out=out.slice(0,7)}
  }return out;
 }
 function intersect(a,b){let [x,y]=a.A,[u,v]=b.A,dx=a.B[0]-x,dy=a.B[1]-y,du=b.B[0]-u,dv=b.B[1]-v,den=dx*dv-dy*du;if(Math.abs(den)<.01)return null;let t=((u-x)*dv-(v-y)*du)/den;return [x+t*dx,y+t*dy]}
 // Refine by independently detecting the outer four straight lines.
 for(let q of seeds.slice(0,2)){
  let cell=(Math.hypot(q[0][0]-q[1][0],q[0][1]-q[1][1])/8+Math.hypot(q[0][0]-q[3][0],q[0][1]-q[3][1])/9)/2;
  let top=edgeCandidates(q[0],q[1],cell,false),bot=edgeCandidates(q[3],q[2],cell,false),left=edgeCandidates(q[0],q[3],cell,true),right=edgeCandidates(q[1],q[2],cell,true);
  let ranked=[];
  for(let T of top.slice(0,5))for(let B of bot.slice(0,5))for(let L of left.slice(0,5))for(let R of right.slice(0,5)){
   let v=[intersect(T,L),intersect(T,R),intersect(B,R),intersect(B,L)];if(v.some(p=>!p||p[0]<0||p[1]<0||p[0]>W||p[1]>H))continue;
   let score=qscore(v,.045);ranked.push({v,score})
  }ranked.sort((a,b)=>b.score-a.score);
  out.push(...ranked.slice(0,5).map(a=>a.v));
 }
 // Try the best straight estimates, plus the best rotated estimates.
 for(let seed of seeds.slice(0,6)){
  let q=seed.map(p=>p.slice()),cell=(Math.hypot(q[0][0]-q[1][0],q[0][1]-q[1][1])/8+Math.hypot(q[0][0]-q[3][0],q[0][1]-q[3][1])/9)/2;
  for(let [delta,band] of [[.35,.25],[.18,.18],[.09,.10],[.045,.045],[.02,.025],[.01,.008]]){
   let best=qscore(q,band);
   for(let iter=0;iter<3;iter++)for(let j=0;j<4;j++)for(let axis=0;axis<2;axis++){
    let old=q[j][axis],value=old;
    for(let t of [-2,-1,1,2]){q[j][axis]=old+t*cell*delta;if(q[j][axis]<0||q[j][axis]>(axis?H:W))continue;let score=qscore(q,band);if(score>best){best=score;value=q[j][axis]}}
    q[j][axis]=value;
   }
  }
  out.push(q)
 }
 return out.sort((a,b)=>qscore(b,.01)-qscore(a,.01));
}
// A contrasting tabletop/background often reveals the board's outer quadrilateral.
// Try inset grids when a dominant coloured surface spans most of the board.
function surfaceBoards(data){
 const W=data.width,H=data.height,D=data.data,k=Math.min(1,420/Math.max(W,H)),w=Math.round(W*k),h=Math.round(H*k),bins=new Map(),pixels=[];
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){let i=(Math.min(H-1,Math.round(y/k))*W+Math.min(W-1,Math.round(x/k)))*4,r=D[i],g=D[i+1],b=D[i+2];let key=(r>>4)*256+(g>>4)*16+(b>>4);bins.set(key,(bins.get(key)||0)+1);pixels.push([r,g,b])}
 const colors=[...bins].sort((a,b)=>b[1]-a[1]).slice(0,6);
 let out=[];
 for(let [key,count] of colors){
  let rgb=[(key>>8)*16+8,((key>>4)&15)*16+8,(key&15)*16+8];
  if(count<w*h*.035)continue;
  let extrema=[null,null,null,null],val=[Infinity,-Infinity,-Infinity,Infinity],n=0;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){let c=pixels[y*w+x];if(c.some((v,i)=>Math.abs(v-rgb[i])>22))continue;n++;
   let p=[x/k,y/k],z=[x+y,x-y,x+y,x-y];
   for(let j=0;j<4;j++)if((j===0||j===3)?z[j]<val[j]:z[j]>val[j]){val[j]=z[j];extrema[j]=p}
  }
  if(n<w*h*.15||extrema.some(p=>!p))continue;
  let area=0;for(let i=0;i<4;i++){let a=extrema[i],b=extrema[(i+1)%4];area+=a[0]*b[1]-a[1]*b[0]}
  if(Math.abs(area)/2<W*H*.15||Math.abs(area)/2>W*H*.99)continue;
  let f;try{f=homography(extrema)}catch{continue}
  // Grid intersection insets, with dimensions expressed in the board coordinate system.
  for(let a of [.04,.05,.06,.066,.075,.085,.10])for(let b of [.04,.05,.06,.066,.075,.085,.10]){
   out.push([f(8*a,9*b),f(8*(1-a),9*b),f(8*(1-a),9*(1-b)),f(8*a,9*(1-b))])
  }
 }
 return out;
}


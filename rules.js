const colour=p=>p?(p===p.toUpperCase()?'w':'b'):null;
const other=s=>s==='w'?'b':'w';
function pseudo(pos,a,b){
 if(a===b||a<0||b<0||a>=90||b>=90||!pos[a]||colour(pos[a])===colour(pos[b]))return false;
 const p=pos[a],s=colour(p),x=a%9,y=Math.floor(a/9),X=b%9,Y=Math.floor(b/9),dx=X-x,dy=Y-y,u=Math.abs(dx),v=Math.abs(dy);
 const palace=X>=3&&X<=5&&(s==='w'?Y>=7:Y<=2);
 let screens=0;if(!dx||!dy){let d=dx?Math.sign(dx):9*Math.sign(dy);for(let i=a+d;i!==b;i+=d)if(pos[i])screens++}
 switch(p.toUpperCase()){
 case 'K':return (palace&&u+v===1)||(!dx&&screens===0&&pos[b]?.toUpperCase()==='K');
 case 'A':return palace&&u===1&&v===1;
 case 'B':return u===2&&v===2&&(s==='w'?Y>=5:Y<=4)&&!pos[(y+dy/2)*9+x+dx/2];
 case 'N':return (u===2&&v===1&&!pos[y*9+x+Math.sign(dx)])||(u===1&&v===2&&!pos[(y+Math.sign(dy))*9+x]);
 case 'R':return (!dx||!dy)&&screens===0;
 case 'C':return (!dx||!dy)&&screens===(pos[b]?1:0);
 case 'P':return (dx===0&&dy===(s==='w'?-1:1))||(dy===0&&u===1&&(s==='w'?y<=4:y>=5));
 default:return false;
 }
}
function checked(pos,s){const k=pos.indexOf(s==='w'?'K':'k');return k<0||pos.some((p,i)=>colour(p)===other(s)&&pseudo(pos,i,k))}
function legalMove(pos,a,b,s){if(colour(pos[a])!==s||!pseudo(pos,a,b)||pos[b]?.toUpperCase()==='K')return false;let n=pos.slice();n[b]=n[a];n[a]='';return !checked(n,s)}
function hasLegal(pos,s){return pos.some((p,a)=>colour(p)===s&&pos.some((_,b)=>legalMove(pos,a,b,s)))}
function moveCode(a,b){return [a,b].map(i=>String.fromCharCode(97+i%9)+(9-Math.floor(i/9))).join('')}
// Piece squares that are reachable under Xiangqi geometry.
function placementOK(p,i){
 let x=i%9,y=Math.floor(i/9);if(colour(p)==='w')y=9-y;
 switch(p.toUpperCase()){
 case 'A':return (y===1&&x===4)||((y===0||y===2)&&(x===3||x===5));
 case 'B':return (y===0&&(x===2||x===6))||(y===2&&(x===0||x===4||x===8))||(y===4&&(x===2||x===6));
 case 'P':return y>=3&&(y>=5||x%2===0);
 default:return true;
 }
}

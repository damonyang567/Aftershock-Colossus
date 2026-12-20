// Bentwood chairs, turned table bases and sprung shop awnings. All use
// the same destructible furniture, fabric bands and structural supports.
// A saw through one strip must not refit an adjacent damaged piece.
import {cell} from '../solid/runs.js';
import {mountTitle} from '../solid/clockwork.js';
import {turned} from './furniture.js';
import {yAt} from './plan.js';

const linen=new Map(),chairs=new Map();
const c=[1,0,-1,0],s=[0,1,0,-1];
function form(){
 const points=[],faces=[];
 const at=(x,y,z,a,b,d)=>{
  const v=127/Math.hypot(a,b,d);
  return points.push([x,y,z,Math.round(v*a),Math.round(v*b),Math.round(v*d)])-1;
 };
 return {points,faces,at,shape:{points,faces}};
}
function stripe(span,m){
 const key=span*64+m;
 if(linen.has(key))return linen.get(key);
 const d=form(),sides=6;
 // The long pitch ends in a rolled leading edge. Carry the same
 // stitches over the hem and up the underside with its own normals.
 const path=[
  [0,3.097,.98,.23,0,0],[.84,2.795,.954,.307,0,0],
  [1.622,2.585,.978,.227,0,0],[1.671,2.561,.592,.805,0,0],
  [1.682,2.523,.09,1,0,0],[1.681,2.367,0,1,1,0],
  [1.69,2.349,-.26,.97,1,1],[1.661,2.347,-.88,-.43,1,1],
  [1.649,2.364,0,-1,1,0],[1.65,2.532,-.404,-.92,0,0],
  [1.618,2.55,-.96,-.259,0,0],[.84,2.765,-.937,-.312,0,0],
  [0,3.066,-.981,-.237,0,0]];
 let previous;
 const edge=[];
 for(const [z,y,ny,nz,curtain,bound] of path){
  const row=[];
  for(let i=0;i<=sides;i++){
   const v=i*2/sides-1;
   const gathered=Math.max(0,1-v*v);
   const reach=z/1.69;
   const scallop=.079*Math.sqrt(gathered)*curtain;
   const billow=.013*gathered*reach;
   const fold=-v*reach*(.15+.057*curtain);
   row.push(d.at(v*span/160,y-scallop-billow,z+.011*curtain*gathered,fold*(ny-nz),ny,nz));
   if(i&&previous)d.faces.push([previous[i-1],row[i-1],row[i],previous[i],m,bound?0x646:0x645]);
  }
  edge.push(row);
  previous=row;
 }
 // Narrow selvedges at the two ends of a run. Opening one stripe
 // exposes the original cut swatches and a thin sewn edge either side.
 for(const hand of [-1,1]){
  const hem=edge.map(row=>{
   const q=d.points[row[hand<0?0:sides]];
   return d.at(q[0]-hand*.00037,q[1],q[2],hand,0,0);
  });
  for(const [a,b,k,l] of [[0,1,11,12],[1,2,10,11],[2,3,9,10],[3,4,5,9],[5,6,7,8]]){
   const face=hand>0?[hem[a],hem[b],hem[k],hem[l]]:[hem[l],hem[k],hem[b],hem[a]];
   d.faces.push([...face,m,0x646]);
  }
 }
 linen.set(key,d.shape);
 return d.shape;
}
export function dress(scenery,node,f,x,width){
 const side=f.side,ss=s[side],cc=c[side],Z=f.b;
 const bins=Array.from({length:13},()=>[]);
 for(const a of node.peek()){
  if(a[6]===55)continue;
  const station=cc*((a[0]+a[3])/160-f.x)-ss*((a[2]+a[5])/160-f.z);
  const k=Math.floor(((station-x)/width+.5)*13);
  if(k>=0&&k<13)bins[k].push(a);
 }
 const pieces=bins.map((rows,i)=>{
  if(!rows.length)return null;
  const l=cell(x+width*(i/13-.5)),r=cell(x+width*((i+1)/13-.5));
  const u=(l+r)/160;
  return {x:f.x+cc*u+ss*Z,y:yAt(0),z:f.z-ss*u+cc*Z,stock:rows,marine:stripe(r-l,rows[0][6])};
 }).filter(Boolean);
 mountTitle(scenery,node,side,[],pieces);
}
const marble=turned(24,[[.453,.695,-69,55],[.486,.704,-27,55],
 [.488,.717,0,28],[.488,.745,5,28],[.479,.757,47,28],[.459,.762,88,28]]);
const column=turned(10,[[.239,0,-11,29],[.242,.031,13,29],[.218,.052,56,29],
 [.107,.076,74,55],[.064,.119,45,55],[.041,.179,7,55],[.037,.629,0,55],
 [.076,.676,-42,55],[.157,.696,-61,29]]);
function fit(scenery,node,f,i,turn,u,v,pieces){
 const side=(f.side+turn)%4;
 const x=f.x+c[side]*u+s[side]*v,z=f.z-s[side]*u+c[side]*v;
 mountTitle(scenery,node,side,[],pieces.map(([stock,marine])=>({x,y:yAt(i),z,stock,marine})));
}
export function bistro(scenery,node,f,i,u,v){
 const h=cell(yAt(i)+.762),rows=node.peek();
 const base=rows.filter(a=>a[4]<=h&&a[6]!==28),top=rows.filter(a=>a[6]===28);
 fit(scenery,node,f,i,0,u,v,[[base,column],[top,marble]]);
}
function bow(r,tone){
 const d=form(),p=[],rail=.018;
 // A continuous bent beech hoop, swept about the tangent. The two
 // ends meet the rear legs, and the blond cane bows away at the back.
 for(let e=0;e<=12;e++){
  const t=e*Math.PI/12;
  p.push([r*Math.cos(t),.798+.142*Math.sin(t),-.212-.036*Math.sin(t),Math.cos(t),Math.sin(t)]);
 }
 p.unshift([r,.478,-.2,1,0]);p.push([-r,.478,-.2,-1,0]);
 let last;
 for(const [x,y,z,a,b] of p){
  const row=[];
  for(let k=0;k<8;k++){
   const u=k*Math.PI/4,v=Math.cos(u),w=Math.sin(u);
   row.push(d.at(x+rail*a*v,y+rail*b*v,z-rail*w,a*v,b*v,-w));
  }
  if(last)for(let k=0;k<8;k++){
   const l=(k+1)%8;
   d.faces.push([last[k],last[l],row[l],row[k],tone]);
  }
  last=row;
 }
 // A curved insert with a low beech rail. Both faces remain visible
 // at table height. The cane pattern is filtered by its pixel size.
 for(const e of [-1,1]){
  let prior;
  for(let i=0;i<=10;i++){
   const t=i*.2-1,g=Math.sqrt(1-t*t),u=t*(r-.01),v=-.212-.036*g+e*.01;
   const row=[.604+.009*t*t,.637+.009*t*t,.8+.134*g].map(y=>d.at(u,y,v,-.24*t*e,0,e));
   if(prior)for(let k=0;k<2;k++){
    const face=[prior[k],row[k],row[k+1],prior[k+1]];
    if(e<0)face.reverse();
    d.faces.push([...face,k?39:tone,k?0x647:0]);
   }
   prior=row;
  }
 }
 return d.shape;
}
function chair(w,cloth){
 const key=cloth*128+Math.round(w*80);
 if(chairs.has(key))return chairs.get(key);
 const tone=cloth===39?40:8,r=w*.5-.055;
 const foot=turned(8,[[.018,0,0,55],[.021,.069,0,tone],[.019,.219,2,tone],[.023,.428,-3,tone]]);
 const legs=form();
 for(const a of [-1,1])for(const b of [-1,1]){
  const start=legs.points.length;
  for(const [x,y,z,...normal] of foot.points)legs.points.push([x+a*(r+.013-.03*y),y,z+b*(.212-.028*y),...normal]);
  for(const [i,j,k,l,m,code] of foot.faces)legs.faces.push([start+i,start+j,start+k,start+l,m,code]);
 }
 const seat=turned(12,[[.103,.421,-39,tone],[.12,.435,-15,tone],[.12,.467,0,cloth],
  [.114,.49,35,cloth],[.104,.503,72,cloth]],w*.5-.12,.127);
 const parts=[legs.shape,seat,bow(r,tone)];
 chairs.set(key,parts);return parts;
}
export function cane(scenery,node,f,i,turn,u,v,w,cloth){
 const pieces=chair(w,cloth).map(p=>[[],p]);
 const foot=cell(yAt(i)+.425),back=cell(yAt(i)+.505);
 for(const a of node.peek()){
  if(a[4]<=foot&&a[6]===9)continue;
  pieces[a[4]<=foot?0:a[1]>=back?2:1][0].push(a);
 }
 fit(scenery,node,f,i,turn,u,v,pieces);
}

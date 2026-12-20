import {pen,gauges,stock} from '../solid/kit.js';
import {greeting,portal} from './river.js';
import {sunrise} from './sunrise.js';
import {streets,xRoad,zRoad,keys,parcels} from './plan.js';
import {newIslands,metro,links} from './metroPlan.js';
import {box,subtract} from '../solid/runs.js';
import {hash} from '../solid/matter.js';
import {valve} from '../solid/reservoir.js';
import {mountTitle} from '../solid/clockwork.js';

export const islands=[
 [-54,-166,69,146,xRoad,zRoad,'Beach'],
 [-128,-126,-94,126,[[-125,-119]],zRoad.slice(1),'Port'],
 [-246,-166,-164,148,[[-240,-230],[-202,-192]],zRoad.slice(1),'Downtown'],
 ...keys.map(x=>[x-17,-222,x+17,-186,x===59?[[42,50]]:[],[[-196,-188]],'Villa'])
];
// Lobby and promenade share a slab. Cut the finish at the outer wall
// in exact lattice units, retaining the same height, support and mass.
const entries=[...parcels,...metro].map(f=>box(f.x-f.b,-.0875,f.z-f.a,f.x+f.b,.15,f.z+f.a,21));
function inlay(rows,p,start){
 for(let i=start;i<entries.length;i++){
  const b=entries[i];
  if(b[0]>=p[3]||p[0]>=b[3]||b[2]>=p[5]||p[2]>=b[5])continue;
  const outside=[],inside=[];
  subtract(p,b,outside,inside);
  inside[0][10]=5;
  rows.push(inside[0]);
  for(const a of outside)inlay(rows,a,i+1);
  return;
 }
 rows.push(p);
}
const paved=(s,d,tag='',surface=null)=>{
 const rows=d.take();
 if(surface)inlay(rows,surface,0);
 const n=s.add('road',rows,null,0,{pinned:true,tag});
 if(n)n.paving=true;
 return n;
};
function split(start,end,roads,span=14){
 const edges=[start,...roads.flat().filter(v=>start<v&&v<end),end];
 const cells=[];
 for(let i=0;i<edges.length-1;i++){
  const a=edges[i],b=edges[i+1];
  const width=b-a,n=Math.ceil(width/span);
  const road=roads.some(([l,h])=>a>=l&&b<=h);
  for(let j=0;j<n;j++)cells.push([a+width*j/n,a+width*(j+1)/n,road]);
 }
 return cells;
}
function island(s,x0,z0,x1,z1,xs,zs,area){
 const d=pen();
 for(const [x,X,street] of split(x0,x1,xs))for(const [z,Z,avenue] of split(z0,z1,zs)){
  const road=street||avenue&&(area!=='Beach'||x<50);
  const turf=!road&&(area==='Beach'&&x>=50&&!(z< -47&&Z> -83)||area==='Downtown'&&X<=-216||area==='Villa'&&z< -201&&x>=x0+20);
  // Bedrock does not protrude under the bridges. Short piles at the
  // outside of each island retain the fill between them.
  const skin=turf?3:road?4:21;
  d(x,-2.48,z,X,-.5,Z,1);
  d(x,-.5,z,X,-.25,Z,2);
  d(x,-.25,z,X,-.0875,Z,16);
  // Lane paint and crossings are printed on this face by atlanticInk.
  // A cut through the asphalt takes the paint with it. No loose strips.
  if(road)d(x,-.0875,z,X,0,Z,skin);
  if(x===x0)d(x0,-3.41,z,x0+.153,-2.48,Z,1);
  if(X===x1)d(x1-.15,-3.41,z,x1,-2.48,Z,1);
  if(z===z0)d(x,-3.41,z0,X,-2.48,z0+.15,1);
  if(Z===z1)d(x,-3.41,z1-.15,X,-2.48,z1,1);
  paved(s,d,road?'Street':'Block',road?null:box(x,-.0875,z,X,.15,Z,skin));
 }
}
// The collision lattice falls 10 cm every 80 cm, in two metre
// courses. Loft just its exposed sand. The dry slab, the deep apron
// and all the material touched by a cut remain the original stock.
// Match the actual packed ends, including rounding at each course.
function strand(s,node){
 const rows=node.peek();
 if(rows.length!==22)return;
 const floor=rows[1][1]/80;
 const left=rows[1][0]/80,right=rows[20][3]/80;
 const high=rows[6][0]/80,low=rows[12][0]/80;
 function line(z){
  const lip=92+2.8*Math.sin(z*.069)+1.63*Math.sin(z*.121);
  const turn=.1932*Math.cos(z*.069)+.19723*Math.cos(z*.121);
  // Both two-metre neighbours evaluate this same section at their
  // shared Z. In the central run the height is a single straight line
  // through the tread centres, even where their end stations differ.
  const plane=x=>[x,-.9-.125*(x-lip),.125];
  const end=rows[21][4]/80;
  return [
   [left,.15,0],[lip-7.54,.15,0],plane(lip-5.6),
   plane(high),plane(low),plane(lip+6.46),[lip+7.54,end,0],[right,end,0]
  ].map(([x,y,fall])=>[x,y,z,fall,1,-fall*turn]);
 }
 const front=line(rows[1][2]/80),back=line(rows[1][5]/80);
 function section(lo,hi,start,stop){
  const points=[],faces=[],m=rows[start][6];
  const put=([x,y,z,u,v,w])=>{
   const r=127/Math.hypot(u,v,w);
   return points.push([x,y,z,Math.round(r*u),Math.round(r*v),Math.round(r*w)])-1;
  };
  // Close the sides and base too. Exposing a neighbour with a drill
  // or looking back through a crater must never reveal a hollow sheet.
  const flat=(a,b,c,d,u,v,w)=>{
   const corner=p=>put([p[0],p[1],p[2],u,v,w]);
   faces.push([corner(a),corner(b),corner(c),corner(d),m]);
  };
  const foot=p=>[p[0],floor,p[2]];
  let l=put(front[lo]),r=put(back[lo]);
  for(let i=lo;i<hi;i++){
   const a=front[i],b=back[i],c=back[i+1],d=front[i+1];
   const L=put(d),R=put(c);
   // A trough can uncover the top of the submerged fill. Carry the
   // same sand over that joint. Its exposed sides keep their own stock.
   faces.push([l,r,R,L,44]);
   flat(a,d,foot(d),foot(a),0,0,-1);
   flat(b,foot(b),foot(c),c,0,0,1);
   l=L;r=R;
  }
  const a=front[lo],b=back[lo],c=back[hi],d=front[hi];
  flat(a,foot(a),foot(b),b,-1,0,0);
  flat(d,c,foot(c),foot(d),1,0,0);
  flat(foot(a),foot(d),foot(c),foot(b),0,-1,0);
  return {stock:rows.slice(start,stop),x:0,y:0,z:0,die:{points,faces,planar:true}};
 }
 // The three bands fracture independently. A damaged band no longer
 // matches its complete stock and the fitter draws the exact cut.
 mountTitle(s,node,0,[],[section(0,3,1,6),section(3,4,6,12),section(4,7,12,21)]);
}
function coastline(s){
 const d=pen();
 // A continuous gentle shore, narrower at the headland. The same arc
 // is used for shoaling, foam and the wet part of the beach.
 for(let j=-166;j<146;j+=2){
  const z=j+1,lip=92+2.8*Math.sin(z*.069)+1.63*Math.sin(z*.121);
  d(69,-2.4,j,lip-8,.15,j+2,44);
  for(let n=0;n<20;n++){
   const x=lip-8+n*.8;
   d(x,-2.4,j,x+.8,.15-.1*(n+1),j+2,n<11?44:16);
  }
  d(lip+8,-3.51,j,lip+14,-1.94,j+2,16);
  strand(s,paved(s,d,'Sandbar'));
 }
 for(let j=-166;j<146;j+=8){
  d(63,.15,j,67,.198,j+8,28);
  for(let e of [63,66.89])d(e,.198,j,e+.108,.214,j+8,13);
  d(56,.15,j,58.4,.203,j+8,27);
  if(j>=-82&&j<=-54)d.take();
  else paved(s,d,'Promenade');
 }
 for(const z of [-132,-100,-42,-4,16,49,74,106,129]){
  d(50,.15,z-1.65,63,.175,z+1.65,28);
  for(let j=0;j<54;j++){
   const x=67+j*.246;
   d(x,.15,z-1.207,x+.232,.221,z+1.207,j%7?9:8);
  }
  paved(s,d,'Beach access');
 }
}
// Four bearings per arch make a severed pier a local failure. A vehicle
// can cross the adjacent spans until their own seats have gone.
export function crossing(s,name,x,z,length,width,turn=0){
 if(name==='Northwest'&&turn===1)return sunrise(s,name,x,z,length,width);
 const spans=Math.max(1,Math.round(length/14)),pitch=length/spans;
 for(let j=0;j<spans;j++){
  const at=-length/2+(j+.5)*pitch;
  const d=pen(x+(turn?0:at),0,z+(turn?-at:0),turn);
  const f=s.frame(name+' '+(j+1)),l=pitch/2,h=width/2;
  for(const side of [-1,1])for(const sign of [-1,1]){
   const a=(l-1.625)*side,b=(h-1.82)*sign;
   d(a-.414,-3.81,b-.414,a+.414,-.51,b+.414,6);
   d.send(s,'post',f,0,0,{strength:14e6,tag:'Sea pier'});
  }
  d(-l,-.51,-h,l,-.086,h,6);
  d(-l,-.086,-h,l,0,h,4);
  const slab=d.send(s,'slab',f,1,0,{tag:'Causeway deck'});slab.girder=1.2;slab.roadDeck=true;
  const title=greeting(name,j,spans);
  if(title)portal(s,d,f,title,h);
  for(const e of [-1,1]){
   const a=e*(h-.43);
   // Leave a real gate socket, even when the stone arch is gone.
   for(const [u,v] of (title?[[-l,-.85],[.85,l]]:[[-l,l]])){
    d(u,0,a-.25,v,.17,a+.25,28);
    d(u,.17,a-.11,v,.425,a+.11,28);
    const bars=title?5:12;
    for(let k=0;k<bars;k++){
     const t=u+(k+.5)*(v-u)/bars;
     d(t-.049,.425,a-.097,t+.049,.947,a+.097,34);
    }
    d(u,.947,a-.139,v,1.05,a+.139,28);
   }
   for(let k=0;k<18;k++){
    const u=-l+k*pitch/18;
    const dip=.085+.875*Math.pow(Math.abs(k-8.5)/8.5,3);
    d(u,-.51-dip,a-.165,u+pitch/18,-.51,a+.165,28);
   }
   if(!title&&j%2===0){
    d(-.064,1.05,a-.061,.064,4.69,a+.061,35);
    d(-.297,4.69,a-.297,.297,4.832,a+.297,55);
    d(-.203,4.832,a-.203,.203,5.25,a+.203,18);
    d(-.276,5.25,a-.276,.276,5.34,a+.276,35);
   }
  }
  d.send(s,'trim',f,1,0,{tag:'Bridge rail'});
 }
}
export function terrain(s){
 for(const data of islands)island(s,...data);
 coastline(s);
 for(const [i,z] of [-42,16,74].entries()){
  const name=['Venetian','Biscayne','Seaport'][i];
  crossing(s,name+' East',-74,z,40,12);
  crossing(s,name+' West',-146,z,36,12);
 }
 for(let i=0;i<keys.length-1;i++)crossing(s,'Key '+(i+1),keys[i]+22.5,-192,11,8);
 crossing(s,'Palm Cut',46,-176,20,7.95,1);
}

export function extendCoast(s){
 for(const islandData of newIslands)island(s,...islandData);
 for(const link of links)crossing(s,...link);
}

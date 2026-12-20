// node runtime/test_campus_finishes.mjs
// Independent decoder of the RGBA32Uint data sent to WebGPU. Exercise the
// same rest-space positions emitted by standingFace and by a rotating body.
import assert from 'node:assert/strict';
import {pose} from '../aftershock-src/solid/mechanics.js';
import {features,byKey} from './campus/records.mjs';
import {buildFinishes,originalPaint} from './campus/finishes.mjs';
import {build} from './campus/build.mjs';
import {floorTint} from './campus/roomArt.mjs';
import {useOf,baseY} from './campus/spaces.mjs';
const table=buildFinishes(),{gridWidth:W,gridHeight:H,tile,data}=table;
const check=(name,ok,stat)=>{assert.ok(ok,name+' '+JSON.stringify(stat));console.log('[PASS]',name,JSON.stringify(stat));};
const lo=v=>(v&65535)-32768,hi=v=>(v>>>16)-32768;
const address=new Map();
let start=W*H;
for(const f of features)if(!f.collar){address.set(start,f.id);start+=2+f.floors;}
check('The map of finishes fits the WebGPU upload and uses aligned rows',
  data.length===table.width*table.height*4&&table.width%16===0&&data.byteLength<2*1024*1024,{bytes:data.byteLength});
function at(x,y,z,axis,m){
 const wall=(axis===2||axis===0)&&[7,25,27].includes(m),roof=m===35||m===36;
 if(!roof&&!wall&&!(axis===1&&(m===6||m===45)))return null;
 const cell=(p,max)=>Math.min(max-1,Math.max(0,Math.floor(p/tile)+max/2));
 const k=4*(cell(x,W)+W*cell(z,H))+(wall?2:0),base=data[k],end=base+data[k+1];
 assert.ok(end<=data.length/4);
 for(let a=base;a<end;a++){
   const i=a*4,A=data[i],B=data[i+1],side=data[i+3];
   if(x<lo(A)-.092||x>lo(B)+.092||z<hi(A)-.092||z>hi(B)+.092)continue;
   const key=data[i+2],id=address.get(key),p=key*4,Y=hi(data[p+2]);
   assert.ok(id);
   if(roof){
     if(y+.092<Y||y>Y+data[p+6]+.092)continue;
     const upper=data[p+7],split=(upper>>>24)*4;
     return [id,upper&&y>Y+split?upper&0xffffff:data[p]];
   }
   if(y<lo(data[p+2])-.092||y>Y+.092)continue;
   if(wall){
     const face=side===0?hi(B):side===1?lo(B):side===2?hi(A):lo(A);
     if(axis===(side%2?0:2)&&Math.abs((axis?z:x)-face)<.092)return [id,data[p+1]];
   }else{
     const height=y+32768,approx=(height-data[p+4])*256/data[p+5];
     const j=Math.max(0,Math.min(data[p+3]-1,Math.floor(approx+.015))),row=p+8+4*j;
     if(Math.abs(height-data[row])<.092)return [id,data[row+2]];
     if(Math.abs(height-data[row+1])<.092)return [id,data[row+3]];
   }
 }
 return null;
}
const site=build();
let roofs=0,samples=0,walls=0,decks=0,ceilings=0,cuts=0;
const fresh=new Set(),fail=[];
for(const f of features)if(!f.collar){
 const nodes=site.frames[f.index].nodes,stock=nodes.find(n=>n.kind==='roof');
 const finish=originalPaint(f),top=Math.round((f.top+f.height)*40);
 const expect=(a,b)=>{if((!a||a[0]!==f.id||a[1]!==b)&&fail.length<10)fail.push([f.id,a,b]);};
 assert.ok(stock,f.id);
 for(const a of stock.peek()){
   const colour=finish.upper&&a[4]-top>finish.split*40?finish.upper:finish.roof;
   fresh.add(colour);roofs++;
   for(const t of [.005,.5,.995]){
     const x=a[0]*(1-t)+a[3]*t,z=a[2]*(1-t)+a[5]*t;
     expect(at(x,a[4],z,1,a[6]),colour);samples++;
   }
 }
 for(let i=0;i<f.walls.length;i+=5){
   const [x,z,X,Z,dir]=f.walls.slice(i,i+5),midX=(x+X)/2,midZ=(z+Z)/2;
   const u=dir%2?(dir<2?X:x):midX,v=dir%2?midZ:(dir<2?Z:z),axis=dir%2?0:2;
   const y=(f.top+.65)*40;
   expect(at(u,y,v,axis,7),finish.wall);walls++;
   if(!at(midX,y,midZ,axis,7))cuts++;
 }
 for(const n of nodes)if(n.kind==='slab')for(const a of n.peek()){
   const x=(a[0]+a[3])*.5,z=(a[2]+a[5])*.5;
   const j=Math.round((a[4]/40-f.top)/f.rise);
   if(j<f.floors&&a[4]===Math.round(baseY(f,j)*40)){
      expect(at(x,a[4],z,1,a[6]),floorTint(useOf(f,j)));decks++;
   }
   if(a[6]===6){expect(at(x,a[1],z,1,6),0xe6e3d9);ceilings++;}
 }
}
check('Original colour at roof faces, exterior boundaries and each floor height',
 !fail.length&&address.size===354&&roofs>35000&&walls>29000&&decks>44000&&ceilings>44000&&fresh.size>10,
 {buildings:address.size,roofs,samples,colours:fresh.size,walls,decks,ceilings,fail});
check('Newly exposed sections do not inherit the outer wall finish',
 cuts===walls&&at(0,5,0,1,3)===null&&at(0,5,0,0,9)===null,{cuts,walls});
const east=byKey.get('161'),unit=site.frames[east.index].nodes.find(n=>n.kind==='roof').peek()[0];
const origin=[0,1,2].map(i=>(unit[i]+unit[i+3])/160);
const mat=new Float32Array(16);
for(const angle of [0,.18,1.41,2.07,Math.PI]){
 const C=Math.cos(angle),S=Math.sin(angle);
 const block={cx:origin[0],cy:origin[1],cz:origin[2],x:-180,y:4,z:230,r:[C,S,0,-S,C,0,0,0,1]};
 pose(block,mat,0);
 const world=[0,1,2].map(i=>Math.fround(mat[i]*origin[0]+mat[4+i]*(unit[4]/80)+mat[8+i]*origin[2]+mat[12+i]));
 const rest=[0,1,2].map(k=>80*world.reduce((v,p,i)=>v+mat[4*k+i]*(p-mat[12+i]),0));
 assert.deepEqual(at(...rest,1,unit[6]),['161',0xaa9f8b]);
}
check('A3 retains its warm flat roofs even after a half turn. Original green tiles stay green',
 originalPaint(byKey.get('162')).roof===0xaa9f8b&&originalPaint(byKey.get('492')).upper===0x325542&&
 originalPaint(byKey.get('369')).upper===0x37564a,{rotations:5});

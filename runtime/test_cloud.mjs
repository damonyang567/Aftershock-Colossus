import assert from 'node:assert/strict';
import {plumeProfile,visibleCloud,CLOUD_END,elevatedFocus} from './colossus/cloudProfile.mjs';
let checks=0;
const pass=(name,value,metrics={})=>{assert.ok(value,name);console.log('[PASS]',name,JSON.stringify(metrics));checks++;};
const world=[0,0,0];
function camera(x,y,z,a,e,f=1.14,aspect=1.6){
 const s=Math.sin(a),c=Math.cos(a),u=Math.sin(e),v=Math.cos(e);
 return {at:[x,y,z],forward:[s*v,u,c*v],up:[-s*u,v,-c*u],right:[-c,0,s],fov:f,aspect};
}
pass('No residue outside the thermal event',!plumeProfile(0)&&!plumeProfile(CLOUD_END)&&!plumeProfile(NaN)&&!plumeProfile(-.001));
const high=plumeProfile(8.7);
pass('Buoyant cap clears the 60 m player, stays within its projection bounds',
 high.base>150&&high.top<480&&high.height>high.base&&high.height<high.top&&high.cap<high.radius,{high});
pass('The same location culls from the down view and draws on looking up',
 !visibleCloud(camera(0,56,0,0,-.76),world,high)&&visibleCloud(camera(0,56,0,0,1.26),world,high));
pass('Distant skyline still sees high smoke despite downward camera pitch',
 visibleCloud(camera(0,64,-882,0,-.28,1.33),world,high)&&!visibleCloud(camera(0,47,-882,Math.PI,-.14,1.33),world,high));
let n=0,previous=null,dx=0,jumps=0;
for(let i=1;i<=628;i++){
 const t=i/50,p=plumeProfile(t);
 assert.ok(p&&Object.values(p).every(Number.isFinite));
 if(previous){
   if(p.height<previous.height||p.dx<previous.dx||p.cap<previous.cap)jumps++;
   dx=Math.max(dx,p.dx-previous.dx);
 }
 previous=p;
 for(const a of [-2.27,.1,1.87])for(const e of [-1.37,-.12,.33,.89]){
   const cam=camera(0,0,0,a,e,.93,i%2?.48:2.21);
   const pt=[p.dx,p.height,p.dz];
   cam.at=pt.map((v,j)=>v-cam.forward[j]*463);
   assert.ok(visibleCloud(cam,world,p));n++;
 }
}
pass('All centred views survive clipping in portrait and landscape',n===7536,{n});
pass('Ascending smoke drifts continuously until it dissipates',dx<.241&&jumps===0,{dx,jumps});
for(const h of [0,25,96,105]){
 let prev=elevatedFocus(h,0),increases=0,worst=0;
 for(let k=0;k<204;k++){
   const u=elevatedFocus(h,k/60);
   if(u>prev+1e-9)increases++;
   worst=Math.max(worst,prev-u);prev=u;
 }
 const slab=plumeProfile(.46,h);
 pass('Fireball has a rounded lower hemisphere at '+h+' m',Math.abs(h+slab.base+8)<.00001&&slab.clearance===h);
 pass('Airburst shot settles before the first stride at '+h+' m',!increases&&worst<1.6&&prev===0,{increases,worst});
}
pass('Low blast and late cloud retain the surface launch bounds',
  plumeProfile(.4,-13).base===plumeProfile(.4).base&&plumeProfile(4,105).base===plumeProfile(4).base);
console.log('Cloud checks passed:',checks);

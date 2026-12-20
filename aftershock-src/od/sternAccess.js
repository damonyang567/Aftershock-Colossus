// Open the starboard edge of the sun deck beside the helipad. The old
// 12 m stock grid had four panels across this opening. Keep one shoulder
// at each original index and add the narrow fore and aft returns last.
export const well=[18.5,137,21.5,153];
export function sunPanel(solid,x,z,w,d,returns){
 const [left,front,right,back]=well;
 function plank(l,r,a,b){solid((l+r)*.5,43.82,(a+b)*.5,r-l,.36,b-a,9,'Sun deck');}
 if(x>=right||x+w<=left||z>=back||z+d<=front){plank(x,x+w,z,z+d);return;}
 if(x<left)plank(x,left,z,z+d);
 if(x+w>right)plank(right,x+w,z,z+d);
 const l=Math.max(left,x),r=Math.min(right,x+w);
 if(z<front)returns.push(()=>plank(l,r,z,front));
 if(z+d>back)returns.push(()=>plank(l,r,back,z+d));
}

// Insert after the existing fixtures. The old slide, door, vehicle and
// floor IDs remain valid for damage replay, including the bay's gantry.
export function sternAccess(g){
 function block(l,r,b,t,a,z,paint,tag='Companionway',mat=11){
  const x=(l+r)*.5,y=(b+t)*.5,c=(a+z)*.5;
  g.box(x,y,c,r-l,t-b,z-a,paint,0,0,0,0);
  g.solid(x,y,c,r-l,t-b,z-a,mat,tag);
 }
 function band(l,r,a,z,y,c){g.quad([l,y,a],[r,y,a],[r,y,z],[l,y,z],c);}
 // Round each edge once, as in the other flights, for watertight treads.
 // Enter at the front of the well, descend aft, then turn back to port
 // on the landing to pick up the existing flight at x=16.
 function steps(l,r,z,Z,y,Y,n,paint,tag,metal){
  let a=z;
  for(let i=1;i<=n;i++){
   const t=Math.round((y+(Y-y)*i/n)*80)/80,b=Math.round((z+(Z-z)*i/n)*80)/80;
   block(l,r,t-.2,t,Math.min(a,b),Math.max(a,b),paint,tag,metal?11:9);
   const lip=a+Math.sign(b-a)*.035;
   band(l+.06,r-.06,lip-.025,lip+.025,t+.004,i%4?metal?'orange':'brass':'light');
   a=b;
  }
 }
 const [l,a,r,z]=well;
 steps(l,r,z,a,37,44,35,'oak','Helipad stairs',false);
 for(const x of [l-.075,r+.075]){
  block(x-.075,x+.075,37,45.05,a,z,'navy');
  band(x-.078,x+.078,a,z,45.055,'brass');
  const u=x+(x<20?.08:-.08),v=x+(x<20?.115:-.115);
  for(const h of [.2,.98])g.quad([u,44+h,a],[u,37+h,z],[v,37+h+.055,z],[v,44+h+.055,a],h>.5?'brass':'light');
 }
 block(l-.15,r+.15,44,45.05,z,z+.15,'navy');
 band(l-.15,r+.15,z,z+.15,45.055,'brass');
 for(let j=0;j<3;j++)for(const sign of [-1,1]){
  const p=a-1.05-j*.66,x=20+sign*1.1;
  g.quad([20,44.012,p],[x,44.012,p-.44],[x,44.012,p-.25],[20,44.012,p+.19],'light');
 }
 // The raised freight shutter looks onto the 4.65 m gallery. A half
 // step carries a walking player across the 35 cm difference in floors.
 block(4.5,19.9,5,9.97,86.8,87,'#dae5e5','Garage bulkhead');
 block(-4.5,4.5,8,9.97,86.8,87,'#dae5e5','Garage lintel');
 block(-4.5,4.5,4.65,4.825,87,87.55,'steel','Garage sill');
 band(-4.48,4.48,87.42,87.52,4.83,'orange');
 // The port hatch opens into a protected run from the machinery space
 // to the bottom of the tower, tucked below the car deck.
 block(-8.95,17,-5,4.26,76.68,77,'#b6ac98:9','Engine bulkhead');
 block(-11.85,-8.95,-1.45,4.26,76.68,77,'#b6ac98:9','Engine lintel');
 steps(-11.85,-8.95,77,87,-5,.65,29,'#44525c:2','Engine stairs',true);
 for(const x of [-11.95,-8.85]){
  block(x-.1,x+.1,-5.2,3.4,77,87,'#285567:9');
  const u=x+(x< -10?.107:-.107);
  for(const h of [.32,1.08])g.quad([u,-5+h,77],[u,.65+h,87],[u,.73+h,87],[u,-4.92+h,77],h>.5?'orange':'light');
 }
 block(-12.05,-8.75,3.4,3.6,77,87,'navy');
 for(const t of [78,81,84,86.5])band(-11.6,-9.2,t-.09,t+.09,3.393,'light');
 // Bare edges previously looked straight into the hollow hull. Keep
 // both approaches to each flight open and guard the unused end. The
 // two light-well bridges are still accessible from either gallery.
 function rail(l,r,a,b,y){
  block(l,r,y,y+1.025,a,b,'navy','Gallery rail');
  band(l,r,a,b,y+1.03,'brass');
 }
 const floors=[.65,4.65,9.3,15,22,29,37];
 for(const [i,y] of floors.entries()){
  rail(-22,22,165.85,166,y);
  rail(-22,-21.85,87,165.85,y);
  if(i<2){
   rail(21.85,22,87,95,y);rail(21.85,22,132,165.85,y);
  }else rail(21.85,22,87,165.85,y);
  if(i===0){
   rail(-21.85,-11.85,87,87.15,y);rail(-8.95,21.85,87,87.15,y);
  }else if(i===1){
   rail(-21.85,-20,87,87.15,y);rail(20,21.85,87,87.15,y);
   rail(-14.15,-14,137,145,y);rail(-10,-9.85,137,145,y);
   rail(-14.15,-9.85,145,145.15,y);
  }else{
   rail(-21.85,21.85,87,87.15,y);
   if(i%2)rail(10,18,153,153.15,y);else rail(10,18,136.85,137,y);
   if(y===37)rail(10,14,153,153.15,y);
   rail(-6,6,101.85,102,y);rail(-6,6,126,126.15,y);
   for(const x of [-6.15,6]){
    if(i%2){rail(x,x+.15,102,112,y);rail(x,x+.15,116,126,y);}
    else rail(x,x+.15,102,126,y);
   }
   if(i%2){rail(-6,6,112,112.15,y);rail(-6,6,115.85,116,y);}
  }
 }
}

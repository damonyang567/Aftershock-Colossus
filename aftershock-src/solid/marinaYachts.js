// The three stern-to berths share a boarding elevation. The full beam
// falls away towards the stem, leaving a pair of narrow side decks.
import {pen,letters,cylinder,gauges,stock} from './kit.js';

// Only pieces overlapping along the keel can trim one another. Find
// breaks using the actual rounded ends, including the handrails. Keep
// every fragment in drawing order and send the hull as a single part.
function hullStock(runs){
 const near=new Float64Array(runs.length);
 let low=Infinity;
 for(let i=runs.length-1;i>=0;i--)near[i]=low=Math.min(low,runs[i][2]);
 let first=0,high=-Infinity;
 const out=[];
 for(let i=0;i<runs.length;i++){
  high=Math.max(high,runs[i][5]);
  if(i+1===runs.length||i+1-first>=32&&high<=near[i+1]){
   for(const a of stock(runs.slice(first,i+1)))out.push(a);
   first=i+1;
  }
 }
 return out;
}

function yacht(s,x,name,colour,canvas,beam,bow,fly){
 const d=pen(x,0,107);
 function send(label,p=d){
  const raw=gauges(p.take(),'prop');
  const runs=label==='hull'?hullStock(raw):stock(raw);
  for(const a of runs)if(a[6]===34||a[6]===41||a[6]===colour)a[8]=Math.min(a[8]??1,.035/(.0125*Math.min(a[3]-a[0],a[4]-a[1],a[5]-a[2])));
  // The hull is a hollow displacement envelope. Its hidden volume
  // must not turn the vessel into hundreds of tonnes of solid enamel.
  if(label==='hull')for(const a of runs)if(a[1]<20)a[8]=.044;
  s.add('prop',runs,null,0,{tag:name+' '+label});
 }
 const width=v=>{
  const t=Math.max(0,(v-1.2)/(bow-1.2)),u=Math.max(0,-v-4.5);
  return beam*(1-.98*t*t-.0065*u*u);
 };
 const both=[-1,1];
 // Split the sheer line from the handrails. The broad aft panels
 // need few sections, freeing most of the stations for the curved
 // topsides. All three surfaces meet on the same longitudinal seams.
 const riseAt=v=>Math.max(0,(v-3)/(bow-3));
 const sheerAt=v=>.31*riseAt(v)**2;
 const rail=(v,h,i)=>{
  const rise=riseAt(v),sheer=sheerAt(v);
  for(const sign of both){
   const u=sign*(width(v)-.08),r=sign*(width(h)-.08);
   const a=Math.min(u,r),b=Math.max(u,r);
   const divisions=v>=3?2:1;
   for(let j=0;j<divisions;j++){
    const z=v+(h-v)*j/divisions,e=v+(h-v)*(j+1)/divisions;
    const edge=sign*(width((z+e)*.5)-.08);
    d(edge-.077,.51+sheer,z,edge+.077,.67+.57*riseAt(z),e,34);
   }
   for(const y of [.91,1.31]){
    d(a-.026,y+.4*rise,v,b+.026,y+.044+.4*riseAt(h),h,54);
   }
   if(i%5===0||h>=bow-.001)d(u-.032,.67+.57*rise,v,u+.032,1.35+.4*rise,v+.057,54);
  }
 };
 for(let group=0;group<4;group++){
  const start=[-9.2,-3.1,3,3+(bow-3)*.5][group];
  const end=[-3.1,3,3+(bow-3)*.5,bow][group];
  const fore=group>1,N=fore?24:20,step=(end-start)/N;
  for(let k=0;k<N;k++){
   const i=group*N+k,v=start+k*step,h=v+step,w=width((v+h)*.5);
   const rise=riseAt(v),sheer=sheerAt(v);
   const keel=Math.max(0,w-.94*rise**2)*.66;
   d(-keel,-2.37+1.13*rise,v,keel,-1.15,h,56);
   if(!fore){
    d(-w*.91,-1.15,v,w*.91,-1.02,h,colour);
    d(-w*.96,-1.02,v,w*.96,-.62,h,34);
    d(-w,-.62,v,w,-.274,h,i>=6&&i%7<4?33:34);
    d(-w,-.274,v,w,.25,h,34);
    d(-w-.04,.25,v,w+.04,.34,h,colour);
    d(-w,.34,v,w,.51,h,41);
   }else{
    // Sample the stem much more finely than the guardrails. Flatten
    // the aft tangent and pull in the waterline below the bow roller.
    const n=group===2?5:7;
    for(let j=0;j<n;j++){
     const z=v+j*step/n,e=v+(j+1)*step/n,t=(z+e)*.5;
     const b=width(t),r=riseAt(t)**2,s=sheerAt(t);
     const low=Math.max(0,b-.92*r)*.91;
     const mid=Math.max(0,b-.61*r)*.96;
     const main=Math.max(0,b-.26*r);
     d(-low,-1.15,z,low,-1.02,e,colour);
     d(-mid,-1.02,z,mid,-.62,e,34);
     d(-main,-.62,z,main,.25+s,e,34);
     d(-b-.04,.25+s,z,b+.04,.34+s,e,colour);
     d(-b,.34+s,z,b,.51+sheer,e,41);
    }
   }
   if(w>.19)d(.18-w,.51+sheer,v,w-.18,.55+sheer,h,9);
   rail(v,h,k);
  }
  send('hull');
 }
 // Teak swim platform and two steps through an open transom.
 d(-2.25,-.08,-10.5,2.25,.09,-9.2,34);
 for(let j=0;j<25;j++)d(-2.25+j*.18,.09,-10.5,-2.081+j*.18,.15,-9.2,9);
 d(-1.03,.15,-9.91,1.03,.35,-9.2,41);
 d(-1.03,.35,-9.56,1.03,.54,-9.2,9);
 for(const sign of both){
  const a=sign*1.72;
  d(a-.61,.15,-9.65,a+.61,1.14,-9.2,34);
  d(a-.59,1.14,-9.65,a+.59,1.19,-9.2,9);
  d(a-.15,.42,-9.69,a+.15,.48,-9.65,18);
  for(const z of [-6,-3,.25,2.9]){
   const b=sign*(width(z)+.195);
   d(Math.min(b,sign*(width(z)-.12)),1.29,z-.035,Math.max(b,sign*(width(z)-.12)),1.33,z+.035,54);
   d(b-.022,.78,z-.022,b+.022,1.29,z+.022,40);
   cylinder(d,b,-.11,z,.122,.89,39,8);
   for(const y of [-.08,.65])cylinder(d,b,y,z,.131,.065,colour,8,.12);
  }
 }
 // A teak ensign staff with a rippled swallowtail. Set to port,
 // clear of the gangway, with a pale cross on the coloured field.
 const staff=1.77;
 d(staff-.031,1.19,-9.57,staff+.031,3.23,-9.506,9);
 d(staff-.057,3.23,-9.585,staff+.057,3.325,-9.489,55);
 for(let j=0;j<19;j++){
  const z=-9.56-j*.069,a=staff+.105*Math.sin(j*.47)+.026*j;
  const b=staff+.105*Math.sin((j+1)*.47)+.026*(j+1);
  const lo=Math.min(a,b)-.015,hi=Math.max(a,b)+.015;
  const t=2.753+.048*Math.sin(j*.36),slit=Math.max(0,j-12)*.035;
  const field=name==='ALBA'?38:name==='SOLSTICE'?33:62;
  if(j===5||j===6)d(lo,t-.382,z-.069,hi,t+.382,z,41);
  else{
   d(lo,t-.382,z-.069,hi,t-Math.max(.065,slit),z,field);
   if(slit<.065)d(lo,t-.065,z-.069,hi,t+.065,z,41);
   d(lo,t+Math.max(.065,slit),z-.069,hi,t+.382,z,field);
  }
 }
 send('boarding deck');
 const cabin=beam-1.07;
 for(const sign of both){
  const a=sign*cabin;
  d(a-.078,.55,-4.5,a+.078,1.21,3.16,34);
  d(a-.09,1.21,-4.55,a+.09,1.32,3.21,colour);
  for(let j=0;j<5;j++){
   const v=-4.5+j*1.25;
   d(a-.066,1.32,v,a+.066,2.66,v+.089,56);
   d(a-.037,1.32,v+.089,a+.037,2.66,v+1.25,47);
  }
  d(a-.073,2.66,-4.52,a+.073,2.79,2.44,56);
  // Sweep each side window into the front screen. A second curved
  // mullion at the aft quarter frames the continuous dark glass.
  for(let j=0;j<13;j++){
   const z=3.18-.062*j,y=1.32+.113*j,r=-4.52+.68*(j/13)**2;
   d(a-.04,y,1.75,a+.04,y+.113,z-.16,47);
   d(a-.095,y,z-.16,a+.095,y+.113,z+.018,34);
   const inset=sign*(cabin-.128);
   d(inset-.033,y,z-.19,inset+.033,y+.113,z,56);
   const q=sign*(cabin+.102);
   d(q-.034,y,-4.54,q+.034,y+.113,r+.17,34);
  }
  const b=sign*(cabin+.67)*.5;
  d(b-(cabin-.67)*.5,.55,-4.53,b+(cabin-.67)*.5,2.79,-4.47,47);
  d(sign*.67-.045,.55,-4.59,sign*.67+.045,2.79,-4.41,54);
  // Upholstered aft seats and lacquered cockpit tables.
  // Swept aft pillars carry the cantilevered saloon roof.
  const post=sign*(cabin+.205);
  for(let j=0;j<12;j++){
   const v=-6.48+j*.104,y=.55+j*.187;
   d(post-.09,y,v,post+.09,y+.187,v+.23,34);
  }
  const c=sign*(beam-1.39);
  d(c-.34,.55,-8.61,c+.34,.86,-6.04,40);
  d(c-.4,.86,-8.62,c+.4,1.03,-6.03,39);
  d(c-.36,1.03,-8.63,c+.36,1.41,-8.46,canvas);
  d(c-.31,1.03,-8.45,c+.31,1.17,-8.13,39);
  const u=sign*(cabin-.51);
  d(u-.35,.55,-3.87,u+.35,.88,.45,40);
  for(let j=0;j<5;j++){
   const v=-3.85+.85*j;
   d(u-.39,.88,v,u+.39,1.08,v+.825,39);
   d(u+sign*.34-.08,1.08,v,u+sign*.34+.08,1.54,v+.825,canvas);
  }
  d(a-.11,.55,3,a+.11,1.32,3.17,34);
  d(a-.1,2.75,2.28,a+.1,2.79,2.44,sign===1?53:52);
  send('saloon');
 }
 d(-cabin,.55,3,cabin,1.34,3.18,34);
 for(let k=0;k<13;k++){
  const y=1.34+.112*k,z=3.18-.062*k;
  d(-cabin+.1,y,z-.085,cabin-.1,y+.112,z,47);
  for(const a of [0,cabin-.14,.14-cabin])d(a-.039,y,z-.113,a+.039,y+.112,z+.025,56);
 }
 for(const a of [-.73,.73]){
  cylinder(d,a,.55,1.21,.105,.435,54,8);
  d(a-.29,.985,.91,a+.29,1.12,1.51,39);
  d(a-.29,1.12,.92,a+.29,1.71,1.035,colour);
  d(a-.4,.55,1.91,a+.4,1.45,2.49,40);
  d(a-.33,1.45,1.94,a+.33,1.63,2.07,56);
  d(a-.29,1.48,1.91,a+.29,1.6,1.94,62);
 }
 d(-.31,.55,-2.58,.31,1.01,-1.42,54);
 d(-.49,1.01,-2.9,.49,1.085,-1.11,9);
 for(const y of [-3.5,-1.3,1.5])d(-.72,2.735,y,.72,2.79,y+.09,18);
 send('helm');
 // Long curved brow over the raked windscreen.
 for(let j=0;j<20;j++){
  const v=-5.97+j*.48,w=cabin+.41-.97*Math.max(0,(j-14)/5)**2-.48*Math.max(0,(3-j)/3)**2;
  d(-w,2.79,v,w,2.95,v+.48,34);
  d(-w+.045,2.95,v,w-.045,3,v+.48,colour);
  d(-w+.12,3,v,w-.12,3.07,v+.48,41);
 }
 send('coachroof');
 const tag=pen(x,0,101.03,2);
 tag(-1.28,2.65,0,1.28,3.07,.08,colour);
 letters(tag,name,0,2.729,.08,.036,41);
 send('transom',tag);
 for(const sign of both){
  const u=sign*.66;
  d(u-.58,.55,4.21,u+.58,.79,6.63,34);
  // Piped sunpads, raised headrests and striped folded towels.
  d(u-.55,.79,4.25,u+.55,.818,6.6,canvas);
  for(let j=0;j<4;j++){
   const z=4.25+.585*j;
   d(u-.55,.818,z,u+.55,.955,z+.571,39);
  }
  for(let j=0;j<6;j++){
   const z=4.335+.084*j,r=Math.sin(Math.PI*(j+.5)/6);
   d(u-.455-r*.058,.955,z,u+.455+r*.058,1.046+.127*r,z+.084,canvas);
  }
  for(let j=0;j<8;j++){
   const z=5.893+j*.064;
   d(u-.49,.955,z,u+.49,.997,z+.064,j===1||j===6?41:canvas);
  }
  const a=sign*1.33;
  for(let j=0;j<14;j++){
   const v=-1.84-j*.059;
   d(a-.083,3.07+j*.13,v,a+.083,3.2+j*.13,v+.41,34);
  }
 }
 // A stainless bow roller and twin drums just ahead of the sunpads.
 const winch=bow-1.88,base=.55+.31*((winch-3)/(bow-3))**2;
 d(-.42,base-.065,winch-.33,.42,base+.05,winch+.33,41);
 for(const a of [-.215,.215]){
  cylinder(d,a,base+.05,winch,.137,.18,54,8);
  cylinder(d,a,base+.23,winch,.154,.04,56,8);
 }
 d(-.095,base+.05,winch,.095,base+.12,bow-.17,54);
 if(fly){
  // Laminated hardtop and a raked, wraparound windbreak.
  for(let j=0;j<12;j++){
   const z=-3.95+j*.39,w=1.65-.59*Math.max(0,(j-7)/4)**2-.2*Math.max(0,(2-j)/2)**2;
   d(-w,4.89,z,w,5.035,z+.39,41);
   d(.09-w,5.035,z,w-.09,5.1,z+.39,34);
  }
  d(-1.44,3.07,-.35,1.44,3.41,1.07,34);
  for(let j=0;j<6;j++){
   const z=1.07-.109*j,y=3.41+.092*j;
   d(-1.44,y,z-.125,1.44,y+.092,z,j===5?56:47);
   for(const h of both){
    const a=1.394*h;
    d(a-.046,y,-2.7+.24*j,a+.046,y+.092,z-.125,j===5?56:47);
   }
  }
  for(const h of both){
   const a=h*1.39;
   d(a-.055,3.07,-3.91,a+.055,3.41,-.35,41);
   for(const z of [-3.91,-3.28,-2.72])d(a-.03,3.41,z,a+.03,3.94,z+.06,54);
   d(a-.033,3.94,-3.91,a+.033,3.986,-1.4,54);
   d(a-.08,3.07,-3.78,a+.08,3.92,-3.68,34);
  }
  d(-1.34,3.07,-3.79,1.34,3.46,-3.19,39);
  d(-1.34,3.46,-3.79,1.34,3.75,-3.67,canvas);
  for(const sign of both)d(.7*sign-.49,3.07,-1.53,.7*sign+.49,3.53,-.91,39);
 }else{
  d(-1.45,4.89,-2.69,1.45,5.02,-2.16,34);
  for(const a of [-.72,.72]){
   d(a-.66,3.07,-.64,a+.66,3.125,2.31,56);
   for(let j=0;j<3;j++)d(a-.58,3.125,-.56+.95*j,a+.58,3.16,.315+.95*j,33);
  }
 }
 const y=fly?5.1:5.02;
 for(const a of [-.84,.84]){
  for(let k=0;k<7;k++)cylinder(d,a,y+.086*k,-2.39,.32*Math.sqrt(1-(k/7)**2),.086,34,11);
 }
 cylinder(d,0,y,-2.39,.067,1.75,54,8);
 d(-.64,y+.57,-2.48,.64,y+.69,-2.31,41);
 d(-.06,y+1.75,-2.45,.06,y+1.87,-2.33,18);
 // A tapered pennant and VHF whips break up the skyline.
 for(let j=0;j<12;j++){
  const a=-.057*j+.13*Math.sin(j*.5),b=-.057*(j+1)+.13*Math.sin((j+1)*.5);
  const z=-2.44-j*.137,h=.368-j*.029;
  d(Math.min(a,b)-.017,y+1.31-h,z-.137,Math.max(a,b)+.017,y+1.31+h,z,j<3?canvas:j<5?41:colour);
 }
 for(const sign of both){
  const a=sign*1.225;
  d(a-.04,y,-2.49,a+.04,y+.195,-2.34,56);
  d(a-.017,y+.195,-2.43,a+.017,y+(sign>0?1.44:1.05),-2.39,54);
 }
 send('radar arch');
}
export function yachts(s){
 yacht(s,23,'ALBA',33,62,3.04,9.8,true);
 yacht(s,36,'SOLSTICE',56,38,3.47,10.9,true);
 yacht(s,49,'LIDO',35,63,2.94,8.95,false);
}

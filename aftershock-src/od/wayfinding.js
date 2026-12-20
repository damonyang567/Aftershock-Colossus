// Brass-edged enamel plates follow the ship, including heels and local cuts.
// One declaration per turn, made once with the rest of the ship. The open
// face of a stairwell is often on the other side of its visible guardrail.
const ink='#a4a398:5', amber='#be7829:5', sea='#36aaa5:5', blue='#5095c8:5';
const type={
 A:'003860 1252', B:'00085867655404 5463615000', C:'681807011060',
 D:'00084866624000', E:'68080060 0454', F:'000868 0454', G:'6818070110606333',
 I:'3038', J:'6861501001', K:'0008 0368 2360', L:'080060', M:'0008336860',
 N:'00086068', O:'105061675818070110', P:'00085867655404', R:'00085867655404 3460',
 S:'681807051453615000', T:'0868 3830', U:'080110506168', W:'0810345068', '/':'0068'
};
// A compact geometric alphabet. Each segment is a flat strip, with a
// little overrun at the joins. Use proportional widths for I and space.
const forward=[0,-1],aft=[0,1],port=[-1,0],starboard=[1,0];
export function draw(g){
 function plaque(x,y,z,dir,text,turn,colour,w,wall=false){
  const [dx,dz]=dir,ratio=wall?1:1.82;
  const face=(u,v,t)=>[x-dz*u+dx*(wall?-t:v*ratio),y+(wall?v:t),z+dx*u+dz*(wall?-t:v*ratio)];
  const rect=(l,b,r,h,d,m)=>g.quad(face(l,b,d),face(r,b,d),face(r,h,d),face(l,h,d),m);
  const half=w*.5,H=Math.min(.36,w*.119);
  rect(-half,-H,half,H,.003,'brass');
  rect(.032-half,.032-H,half-.032,H-.032,.009,'#082636:9');
  const mark=turn>0?1:-1,ax=mark*(half-H-.053);
  rect(ax-mark*H*1.04-.008,-H*.63,ax-mark*H*1.04+.008,H*.63,.013,'brass');
  function stroke(a,b,c,d,r,m){
   const l=Math.hypot(c-a,d-b),u=(c-a)*r/l,v=(d-b)*r/l;
   const p=(s,t,k,j)=>face(s+u*k-v*j,t+v*k+u*j,.018);
   g.quad(p(a,b,-.54,-1),p(c,d,.54,-1),p(c,d,.54,1),p(a,b,-.54,1),m);
  }
  const angle=turn*Math.PI/4,cs=Math.cos(angle)*H,sn=Math.sin(angle)*H;
  const arrow=(u,v,s,t)=>stroke(ax+cs*u+sn*v,cs*v-sn*u,ax+cs*s+sn*t,cs*t-sn*s,H*.108,colour);
  arrow(0,-.55,0,.54);arrow(-.47,.085,0,.55);arrow(.47,.085,0,.55);
  let n=-3;
  const advance=c=>c==='I'?3.7:c===' '?4.7:9;
  for(const c of text)n+=advance(c);
  const size=Math.min(H*.117,(w-H*2.19-.44)/n);
  let h=-mark*(H+.04)-n*size*.5;
  for(const c of text){
   if(c==='I')h-=3*size;
   if(c!==' ')for(const line of type[c].split(' ')){
    for(let i=2;i<line.length;i+=2)stroke(h+line[i-2]*size,(line[i-1]-4)*size,h+line[i]*size,(line[i+1]-4)*size,.72*size,ink);
   }
   if(c==='I')h+=3*size;
   h+=size*advance(c);
  }
 }
 // At the pool landing, the entrance to the forward stairs is behind
 // the player. Aft, follow the open sidewalk outside the orange tube.
 plaque(15.35,44.011,-15.45,aft,'CASINO',3,amber,3.13);
 plaque(15.35,44.011,-13.99,aft,'JET SKIS',0,sea,3.13);
 plaque(8.75,44.014,-22.27,port,'CASINO',0,amber,3.2);
 plaque(-11.82,44.016,-24.2,port,'CASINO',2,amber,3.4);
 plaque(-19,44.63,-46.78,forward,'SUITES / CASINO',1,amber,5.72,true);
 plaque(-15.80,44.63,-62.86,port,'CASINO',2,amber,3.58,true);
 plaque(-19,44.012,-66.43,aft,'CASINO',0,amber,3.72);
 // The walnut lintel at the foot of the first flight is a fork. The
 // apartment lies to the left, the music hall stair straight ahead.
 plaque(-19,41.27,-40.26,aft,'SUITES',-2,blue,4.16,true);
 plaque(-19,40.53,-40.26,aft,'CASINO',0,amber,4.16,true);
 plaque(-21.71,38.82,-43.18,port,'POOL',2,blue,3.07,true);
 plaque(-18.8,37.50,-30.226,aft,'CASINO',-2,amber,3.74,true);
 plaque(3.79,30.513,-37.12,starboard,'CASINO',2,amber,3.04);
 plaque(-15.85,24.011,-34.42,port,'CASINO',-2,amber,3.04);
 // The long gallery has a single opening, in the middle of the ship.
 plaque(-15.78,24.012,-31.53,aft,'CASINO',-2,amber,3.18);
 plaque(-10.34,24.535,-32.76,forward,'POOL',-2,blue,3.26,true);
 plaque(-3.94,25.72,-30.028,aft,'CASINO',-2,amber,3.38,true);
 plaque(0,27.91,-30.027,aft,'PROMENADE',0,blue,3.9,true);
 plaque(-4.66,24.041,-20.05,aft,'CASINO',2,amber,3.14);
 plaque(0,27.91,-29.71,forward,'POOL',0,blue,3.5,true);
 plaque(3.66,2.13,-41.93,forward,'LOUNGE',-2,blue,3.12);
 plaque(-11,2.13,-42,port,'LOUNGE',2,blue,3.08);
 plaque(-15.71,2.13,-67.46,forward,'LOUNGE',2,blue,3.12);
 // The atrium route passes the concert grand on the port side.
 plaque(-5.375,34.028,-112.66,forward,'BRIDGE',0,blue,3.28);
 plaque(-13,29.027,-138.9,forward,'BOW',0,blue,2.58);
 // Each landing on the aft staircase switches to the neighbouring
 // flight. The final turn splits the jet ski dock from the car deck.
 plaque(16.6,44.015,40.3,aft,'JET SKIS',0,sea,3.62);
 plaque(18.35,44.015,103.5,aft,'JET SKIS',0,sea,3.5);
 plaque(19.97,44.015,133.21,aft,'JET SKIS',0,sea,3.36);
 for(const [x,y,z,d] of [[20,37,154.52,aft],[16,29,135.4,forward],[12,22,154.52,aft],[16,15,135.4,forward],[12,9.3,154.52,aft]]){
  plaque(x,y+.012,z,d,'DOCK',x===20?2:-2,sea,2.87);
 }
 plaque(15.95,7.99,132.02,forward,'JET SKIS',0,sea,2.81,true);
 plaque(15.95,4.66,134.86,forward,'CARS',-2,sea,2.86);
 plaque(-9.63,4.66,135.1,port,'CARS',2,sea,2.85);
 plaque(-11.78,4.66,135.1,port,'ENGINE',-2,sea,3.03);
 plaque(-10.42,4.66,90.6,forward,'CARS',2,sea,2.85);
 plaque(0,4.66,88.82,forward,'GARAGE',0,sea,3.72);
 plaque(-10.4,.666,88.82,forward,'ENGINE',0,sea,3.39);
}

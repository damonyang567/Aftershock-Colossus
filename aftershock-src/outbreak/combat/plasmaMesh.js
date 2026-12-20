// The shared plasma draw reads 60 vertices per pose. It clips the first
// pose to six and the last at vertex 330. All offsets are in vertices.
export const glow=0,shard=6,ring=66,arcA=126,arcB=186,coil=246,flare=306;
export const energyMesh=new Float32Array(330*4);

function build(){
 let cursor=0;
 function point(p){
  energyMesh[cursor++]=p[0];energyMesh[cursor++]=p[1];
  energyMesh[cursor++]=p[2];energyMesh[cursor++]=1;
 }
 function tri(a,b,c){point(a);point(b);point(c);}
 function strip(a,b,c,d){tri(a,b,c);tri(c,b,d);}
 const tau=Math.PI*2;
 strip([-.5,-.5,0],[.5,-.5,0],[-.5,.5,0],[.5,.5,0]);

 // A long tail and short bevel meet at the hot shoulder. Both poles
 // are on the flight axis so even a grazing shot ends at its real tip.
 function shoulder(i,y,r){
  const a=tau*i/5;
  return [r*Math.cos(a),y,r*Math.sin(a)];
 }
 for(let i=0;i<5;i++){
  const a=shoulder(i,-.37,.53),b=shoulder(i+1,-.37,.53);
  const c=shoulder(i+.5,.61,1),d=shoulder(i+1.5,.61,1);
  tri([0,-1,0],a,b);
  tri(a,c,b);tri(b,c,d);
  tri(c,[0,1,0],d);
 }

 // Use the same quadrant four times. Outbreak's .975 inner edge
 // swells into a short crest, then draws down to a fine wire again.
 function rim(i,r){
  const a=tau*i/40;
  return [r*Math.cos(a),r*Math.sin(a),0];
 }
 function edge(i){return .975-.049*Math.max(0,1-Math.abs(i-7)*.4);}
 for(let i=0;i<10;i++)strip(rim(i,edge(i)),rim(i,1),rim(i+1,edge(i+1)),rim(i+1,1));

 // X is lateral displacement, Y is travel, Z is signed width. Keep Y
 // increasing even down the forks so the entire strip faces the eye.
 // Seven spans and two tapering forks fit in the same 20 triangles.
 function discharge(path,forks){
  function span([x,y,r],[u,v,s]){
   strip([x,y,-r],[x,y,r],[u,v,-s],[u,v,s]);
  }
  for(let j=1;j<path.length;j++)span(path[j-1],path[j]);
  for(const [j,x,y,u,v] of forks){
   const a=path[j];
   span([a[0],a[1],.76],[x,y,.39]);
   tri([x,y,-.39],[x,y,.39],[u,v,0]);
  }
 }
 // A stepped leader with long barbs and a tighter, late-breaking return.
 discharge([[0,0,.82],[.54,.16,1.18],[.13,.21,.73],[.98,.39,1.12],
            [-.52,.54,1.04],[-.22,.58,.68],[-.77,.78,.92],[0,1,.54]],
           [[1,1.42,.24,1.19,.42],[4,-1.48,.65,-1.21,.82]]);
 discharge([[0,0,.82],[-.43,.12,1.09],[.68,.34,.85],[.24,.38,1.16],
            [.61,.56,.74],[-.82,.71,1.09],[.14,.78,.69],[0,1,.54]],
           [[2,1.42,.39,.98,.59],[5,-1.07,.84,-1.56,.91]]);

 // A twisted strip, beveled towards the rear so its turn is visible
 // from both a firing player's sight and the side of the flight.
 function winding(i,side){
  const t=i/10,a=1.82*Math.PI*t,s=Math.sin(Math.PI*t);
  const bevel=side*(.002+.082*s),r=.045+.63*(1-t)+.54*s+bevel;
  return [r*Math.cos(a),1.99*t-.995+.58*bevel,r*Math.sin(a)];
 }
 for(let i=0;i<10;i++)strip(winding(i,-1),winding(i,1),winding(i+1,-1),winding(i+1,1));

 // The final eight triangles form a pinprick with a long horizontal ray.
 for(let i=0;i<8;i++){
  const a=tau*i/8,x=Math.cos(a),y=Math.sin(a);
  const r=i%4===0?1:i%2?.225:.43;
  tri([-.056*y,.056*x,0],[.056*y,-.056*x,0],[x*r,y*r,0]);
 }
}
build();

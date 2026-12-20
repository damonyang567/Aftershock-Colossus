import {sharedGeometry} from "./load.js";
// One instanced draw per occupied style. Both borrow the existing cotton
// and rib-knit yardage, including its weave, lighting and wear. The low
// winding of the band goes inside the scalp, so the inside of the crown
// never shows when a head turns sharply away.
function hat(knit){
  const {sin,cos,PI,sqrt}=Math;
  // Count the grids before sampling so positions, attributes and indices
  // go straight into their final typed arrays.
  const grids=[];
  let vertices=0,corners=0;
  function grid(cols,rows,sample){
    grids.push({cols,rows,sample});
    vertices+=(cols+1)*(rows+1);
    corners+=cols*rows*6;
  }
  // Height above the eyes, half widths across and fore/aft, amount
  // of tilt at the brow, ambient visibility. Double back over the
  // turned-up welt of the watch cap, with a dark recess under the lip.
  const rings=knit?[
    [166,.1,.1,0,.72],[162,34,43,0,.9],[151,54,62,.21,1.06],
    [133,73,82,.37,.94],[102,84,99,.65,.87],[71,89,104,.84,.8],
    [55,90,106,1,.39],[64,91,108,1,.46],[66,95,114,1,.89],
    [62,99,117,1,1.1],[53,100,118,1,.89],[24,98,116,1,.95],
    [18,95,112,1,.79],[18,87,104,1,.27],[23,69,87,1,.14]
  ]:[
    [143,1,1,0,.71],[143,24,27,.03,.94],[138,43,51,.13,.99],
    [127,61,72,.34,.96],[107,78,91,.68,1.1],[83,86,101,.88,.9],
    [58,91,106,.96,.84],[35,92,109,1,.62],[29,93,110,1,1.04],
    [26,91,108,1,.74],[26,84,102,1,.34],[28,67,80,1,.12]
  ];
  // On the compact mesh retain the band and outer silhouette. The
  // extra topstitch and turned edge rows would be smaller than a pixel.
  const levels=knit?[0,2,3,4,6,8,9,11,12,14]:[0,2,3,4,5,7,9,11];
  function rim(a,level){
    const [h,r,d,tilt,shade]=level,b=sin(a),c=cos(a),front=Math.max(0,c);
    const bend=sin(3*a+.6)+.47*sin(9*a-1.7)+.23*sin(19*a+.43);
    const wrinkle=sin(a*11+1.63*sin(a*3)+.033*h);
    const dip=knit?2.83*bend:1.16*bend;
    // Soft cotton dents between the six stitched gores. The back
    // panels collapse over the strap while the front pair holds its
    // shape. The visor follows the same rim as the front panels.
    const pocket=knit?0:Math.max(0,1-((h-82)/47)**2);
    const slack=pocket*(1-.72*front)*(.5-.5*cos(6*a));
    const pinch=slack*(1.1+2.3*sin(4*a+h*.066)+1.27*wrinkle);
    const roll=(dip+.91*wrinkle-pinch)*Math.min(1,r/67);
    const x=(r+roll)*b+(knit?6:1)*(1-tilt);
    const z=(d+roll)*c-12-(knit?16:4)*(1-tilt);
    const y=h+tilt*(19*front*front+4*c+dip+2*b)+knit*wrinkle*2.1-2.3*slack;
    return [x,y,z,shade*(1+.061*wrinkle-.038*pinch)];
  }
  if(knit){
    grid(16,levels.length-1,(s,t,i,j)=>{
      const [x,y,z,ao]=rim((s-.5)*2*PI,rings[levels[j]]);
      return [x,y,z,s,t,ao];
    });
  }else{
    // Cut six gores from different parts of the plain cloth. Narrow
    // the pattern towards the button. The grain density at the brim
    // stays close to that of the shirt instead of spanning the head.
    const angles=(gore,t)=>(gore+t-3)*PI/3;
    const lengths=[0,.116,.227,.341,.459,.589,.729,.864,.914,.929,.965,1];
    for(let gore=0;gore<6;gore++){
      const side=gore===1||gore===4,flip=gore===2||gore===5;
      const center=(side?1513:169)+12*sin(gore*2.76);
      grid(4,levels.length-1,(q,t,i,j)=>{
        const level=rings[levels[j]];
        const [x,y,z,ao]=rim(angles(gore,q),level);
        const u=center+(side?-1:1)*(q-.5)*(11+1.33*level[1]);
        const length=lengths[levels[j]];
        const v=(flip?180-149*length:19+148*length)+13*sin(.82*gore+q);
        // Exposed front panels bleach first. The band and the
        // bill are cut from the darker, unworn side of the cloth.
        const sun=gore===2||gore===3?1.36:gore===0||gore===5?.83:1;
        return [x,y,z,u,v,(side?.628:.613)*ao*sun];
      });
    }
    // Sew the visor into the bottom of the same two front gores.
    // Start inside the turned band and follow its height and tilt
    // all the way around both temples before curling down at the edge.
    const bill=[[0,0,.28],[.115,0,.66],[.38,0,.89],[.634,0,.98],
      [.735,-.32,.71],[.758,.19,1.18],[.856,-.26,.74],[.881,.23,1.23],
      [.972,.1,.94],[.994,-.28,1.31],[1,-1.14,1.03],[1,-3.58,.74],
      [.987,-4.49,.36],[.745,-4.17,.55],[.31,-4.19,.37],[0,-4.23,.158]];
    const edge=[0,2,8,10,11,13,15].map(i=>bill[i]);
    function brim(s,[f,drop,shade]){
      const q=s*2-1,a=q*PI/3;
      const [base,height,join]=rim(a,rings[8]);
      const w=sqrt(Math.max(0,1-q*q));
      const x=(1-f)*base*.954+f*73*q+3.1*q*sin(PI*f);
      const z=(1-f)*(join-6)+f*(93+73*w);
      const y=(1-f)*(height+2)+f*(42.6-22.5*q*q+3.1*sin(2.6*q+.78))-
        (2.8+1.31*q)*sin(PI*f)+drop;
      return [x,y,z,1423+107*(1-f)+.15*z,26+176*s,shade*(.37+.119*w)];
    }
    grid(14,edge.length-1,(s,t,i,j)=>brim(s,edge[j]));
    // Close the two short sides against the actual sampled edges.
    // The underside uses fewer rows than the stitched face of the
    // bill. Follow those chords so gaps cannot open under the visor.
    const turn=edge.findIndex(row=>row[0]===1)+1;
    const top=edge.slice(0,turn),bottom=edge.slice(turn).reverse();
    const stations=[...new Set(edge.map(row=>row[0]))].sort((a,b)=>a-b);
    function onEdge(side,f,rows){
      const j=Math.max(1,rows.findIndex(row=>row[0]>=f)),a=rows[j-1],b=rows[j];
      const v=(f-a[0])/(b[0]-a[0]),next=brim(side,b);
      return brim(side,a).map((x,k)=>x+(next[k]-x)*v);
    }
    for(const side of [0,1])grid(2,stations.length-1,(s,t,i,j)=>{
      const fold=side?s:1-s,f=stations[j];
      const a=onEdge(side,f,top),b=onEdge(side,f,bottom);
      const p=a.map((x,k)=>x+(b[k]-x)*fold);
      p[0]+=(side*2-1)*.57*sin(PI*s);p[3]+=4*fold;
      p[5]=.72+.22*sin(PI*s);
      return p;
    });
  }
  const position=new Float32Array(vertices*3),normal=new Float32Array(vertices*3);
  const uv=new Float32Array(vertices*2),color=new Float32Array(vertices*3),indices=new Uint16Array(corners);
  let vertex=0,corner=0;
  for(const {cols,rows,sample} of grids){
    for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++,vertex++){
      const [x,y,z,u,v,ao]=sample(i/cols,j/rows,i,j),p=vertex*3;
      position[p]=x*.001;position[p+1]=y*.001;position[p+2]=z*.001;
      uv[vertex*2]=knit?.764+.208*u:u/2508;
      uv[vertex*2+1]=knit?.439-.304*v:1-v/1254;
      color[p]=color[p+1]=color[p+2]=ao;
      if(i&&j){
        const d=vertex,c=d-1,b=c-cols,a=b-1;
        indices[corner++]=a;indices[corner++]=c;indices[corner++]=b;
        indices[corner++]=b;indices[corner++]=c;indices[corner++]=d;
      }
    }
  }
  for(let i=0;i<indices.length;i+=3){
    const a=3*indices[i],b=3*indices[i+1],c=3*indices[i+2];
    const ax=position[a]-position[b],ay=position[a+1]-position[b+1],az=position[a+2]-position[b+2];
    const cx=position[c]-position[b],cy=position[c+1]-position[b+1],cz=position[c+2]-position[b+2];
    const x=cy*az-cz*ay,y=cz*ax-cx*az,z=cx*ay-cy*ax;
    for(let j=i;j<i+3;j++){
      const k=3*indices[j];
      normal[k]+=x;normal[k+1]+=y;normal[k+2]+=z;
    }
  }
  for(let i=0;i<normal.length;i+=3){
    const x=normal[i],y=normal[i+1],z=normal[i+2],inv=1/(sqrt(x*x+y*y+z*z)||1);
    normal[i]=x*inv;normal[i+1]=y*inv;normal[i+2]=z*inv;
  }
  return {position,normal,uv,color,index:indices};
}

// Reuse the two original material slots, including their contact geometry.
// A profile switch changes only the prefix occupied by the hats. The high
// detail models are restored byte for byte on Max, with no asset reload.
// Keep only the inactive cut of each overwritten span. The active cut
// already lives in the mesh. One scratch plane serves both styles.
const capSets=new WeakMap();
function prepareCaps(channels,mesh){
 const spans=[],counts=[];
 let largest=0;
 for(let i=0;i<2;i++){
  const model=hat(i===1);
  counts.push({vertices:model.position.length/3,corners:model.index.length});
  for(const [name,array] of Object.entries(model)){
   const [offset,type,,,length]=channels[i][name];
   if(array.length>length||type!==array.constructor.name)throw Error("Headwear layout changed");
   const target=new Uint8Array(mesh.buffer,mesh.byteOffset+offset,array.byteLength);
   spans.push({target,other:new Uint8Array(array.buffer)});
   largest=Math.max(largest,array.byteLength);
  }
 }
 const scratch=new Uint8Array(largest);
 for(const span of spans)span.temp=scratch.subarray(0,span.target.byteLength);
 const set={spans,counts,compact:false};
 capSets.set(mesh,set);
 return set;
}
function swapCaps(spans){
 for(const {target,other,temp} of spans){
  temp.set(target);target.set(other);other.set(temp);
 }
}
export function fitHeadwear(rows,channels,mesh){
 // A new room needs its own counts even if the mesh is still on Auto.
 let caps=capSets.get(mesh),fitted=caps?.compact?null:false;
 const end=channels[2].position[0];
 function apply(compact){
  if(compact===fitted)return;
  caps??=prepareCaps(channels,mesh);
  if(compact!==caps.compact){
   swapCaps(caps.spans);
   try{gpu.writeBuffer(sharedGeometry(),0,end)}
   catch(error){swapCaps(caps.spans);throw error}
   caps.compact=compact;
  }
  for(let i=0;i<2;i++){
   const g=rows[i].geometry,table=channels[i],counts=caps.counts[i];
   g.attributes.position.count=compact?counts.vertices:table.position[4]/3;
   g.index.count=g.drawRange.count=compact?counts.corners:table.index[4];
   g.index.version=(g.index.version||0)+1;
   g.boundingBox=null;
  }
  fitted=compact;
 }
 return apply;
}

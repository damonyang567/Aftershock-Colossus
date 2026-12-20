// Ground positions in metres. Find a clear sight line to a facade without
// moving scenery or granting the player passage through an intact wall.
import {trees} from './groves.mjs';
import {inBlock} from './records.mjs';

const crown=trees.map(t=>({
  x:t.x,z:t.z,y:t.y+t.h*(t.k===2 ? .86 : .69),
  r:t.r*1.025,ry:t.h*(t.k===2 ? .236 : .39),trunk:t.thick+.29
}));
// A survey line is an exterior wall. The nearby mesh includes balconies,
// projecting roofs and the stair cores of the dormitory blocks.
export function wallClearance(o,x,y,z){
 if(y>=o.h+3.41||x<o.x-5||x>o.X+5||z<o.z-5||z>o.Z+5)return true;
 if(inBlock(o.f,x,z))return false;
 const r=o.f.id==='YXB'?.96:o.f.style==='garden'||o.f.id==='109'?4.96:3.84;
 for(const ring of o.f.rings)for(let i=0,j=ring.length-2;i<ring.length;j=i,i+=2){
   const a=ring[i]-ring[j],b=ring[i+1]-ring[j+1],u=x-ring[j],v=z-ring[j+1];
   const k=Math.min(1,Math.max(0,(u*a+v*b)/(a*a+b*b||1)));
   if((u-k*a)**2+(v-k*b)**2<r*r)return false;
 }
 return true;
}
function canopyHit(t,x,y,z,vx,vy,vz){
 const px=x-t.x,py=y-t.y,pz=z-t.z;
 const weight=(t.r/t.ry)**2;
 // A short near-plane clearance also rejects cameras inside a tree.
 const d=Math.min(1,Math.max(0,-(px*vx+weight*py*vy+pz*vz)/(vx*vx+weight*vy*vy+vz*vz+.00001)));
 const dx=px+d*vx,dy=py+d*vy,dz=pz+d*vz;
 if(dx*dx+dz*dz+weight*dy*dy<t.r*t.r)return true;
 const c=Math.min(1,Math.max(0,-(px*vx+pz*vz)/(vx*vx+vz*vz+.00001)));
 return py+c*vy<0&&(px+c*vx)**2+(pz+c*vz)**2<t.trunk*t.trunk;
}
function structureHit(o,x,y,z,X,Y,Z){
 // Clip the viewing segment to the occupied height, then test the
 // actual footprint instead of an enclosing box for the whole block.
 if(Y>=o.h&&y>=o.h)return false;
 if(o.X<Math.min(x,X)||o.x>Math.max(x,X)||o.Z<Math.min(z,Z)||o.z>Math.max(z,Z))return false;
 if(y>o.h){
    const q=(y-o.h)/(y-Y);
    x+=q*(X-x);z+=q*(Z-z);
 }else if(Y>o.h){
    const q=(o.h-y)/(Y-y);
    X=x+(X-x)*q;Z=z+(Z-z)*q;
 }
 if(inBlock(o.f,x,z))return true;
 const u=X-x,v=Z-z;
 for(const p of o.f.rings){
   for(let i=0,j=p.length-2;i<p.length;j=i,i+=2){
     const s=p[i]-p[j],t=p[i+1]-p[j+1],k=u*t-v*s;
     if(Math.abs(k)<1e-7)continue;
     const dx=p[j]-x,dz=p[j+1]-z,q=(dx*t-dz*s)/k;
     if(q<0||q>=.998)continue;
     const a=(dx*v-dz*u)/k;
     if(a>=0&&a<=1)return true;
   }
 }
 return false;
}
// Face-to-camera intersections across five strips of the projected facade.
// Each strip has targets near the entrance, mid-storeys and eaves.
const strips=[.11,.3,.5,.7,.89];
const rows=[.13,.54,.93];
function frontage(f,a){
 const c=Math.cos(a),s=Math.sin(a),p=f.rings[0],r=[];
 let left=Infinity,right=-Infinity,front=Infinity,back=-Infinity;
 for(let i=0;i<p.length;i+=2){
   const x=p[i]-f.x,z=p[i+1]-f.z;
   const u=x*c-z*s,v=x*s+z*c;
   left=Math.min(left,u);right=Math.max(right,u);
   front=Math.min(front,v);back=Math.max(back,v);
   r.push(u,v);
 }
 const span=right-left,reach=back-front,cx=(right+left)*.5,cz=front+.432*reach;
 const h=f.height+f.ridge;
 const targets=[];
 for(const k of strips){
   const q=left+span*k;let d=Infinity;
   for(let i=0,j=r.length-2;i<r.length;j=i,i+=2){
     if((q<r[i])===(q<r[j]))continue;
     d=Math.min(d,r[j+1]+(q-r[j])*(r[i+1]-r[j+1])/(r[i]-r[j]));
   }
   if(!Number.isFinite(d))continue;
   for(const l of rows){
     const weight=(k===.5?1.5:k===.3||k===.7?1:.61)*(l===.54?1:l>.6?.69:.75);
     targets.push({x:f.x+c*q+s*d,z:f.z-s*q+c*d,y:f.top+l*f.height,weight});
   }
 }
 for(let j=0;j<r.length;j+=2){r[j]-=cx;r[j+1]-=cz;}
 return {a,c,s,u:f.x+c*cx+s*cz,v:f.z-s*cx+c*cz,h,
   center:f.top+.456*h,span,reach,ring:r,targets};
}
const slopes=[.397,.545,.703,.865,1.036,1.229,1.407,.258,.162];
export function evaluateView(f,extent,prefer,entrance=false){
 const e=extent[f.index];
 const range=Math.max(62,Math.min(233,1.97*Math.hypot(e.X-e.x,e.Z-e.z,e.h)+19));
 const buildings=extent.filter(o=>o.f!==f&&o.X>=f.x-range&&o.x<=f.x+range&&o.Z>=f.z-range&&o.z<=f.z+range);
 const plants=crown.filter(t=>Math.abs(t.x-f.x)<range+10&&Math.abs(t.z-f.z)<range+10);
 const base=prefer??(f.z>576?-.16:Math.PI-.16);
 let winner=null,best=Infinity,doorView=null,doorScore=Infinity;
 for(let j=0;j<48;j++){
   // Split the 15° intervals once if the first sweep did not find a
   // clear, gently inclined approach (common in a planted quadrangle).
   if(!entrance&&j===24&&winner&&winner.walls+winner.foliage===0&&best<.78)break;
   const d0=j%24;
   const delta=(j%2?-1:1)*(j<24?Math.ceil(j/2):Math.floor(d0/2)+.5)*Math.PI/12;
   const yaw=base+delta;
   const {s,c,h,span,reach,ring,targets,u,v,center}=frontage(f,yaw);
   const narrow=reach>span?Math.min(1,(reach-span)/Math.max(5,reach))*.845:0;
   const pref=(prefer==null ? .182 : .595)*Math.abs(delta)+narrow;
   const heightLow=f.low-center,heightHigh=f.top+h-center;
   for(const angle of slopes){
     let score=pref+1.25*Math.abs(angle-.44)+Math.max(0,angle-.76)**2*5.4;
     const front=entrance&&Math.abs(delta)<1.173;
     const excess=front?Math.max(0,Math.abs(delta)-.258)*1.03+Math.max(0,angle-.57)*1.82:0;
     if(score>best&&(!front||score+excess>doorScore))continue;
     const S=Math.sin(angle),C=Math.cos(angle);
     // Fit both roof and ground in the lens. Panoramic buildings stay
     // wide in frame while towers leave room at their foundations.
     let length=14.85;
     for(let i=0;i<ring.length;i+=2){
       const a=Math.abs(ring[i]),b=ring[i+1];
       for(const yy of [heightLow,heightHigh]){
         const z=b*C-yy*S;
         length=Math.max(length,Math.max(a/.788,Math.abs(b*S+yy*C)/.424)-z+1.8);
       }
     }
     // Keep a search arrival below the human transformation ceiling.
     length=Math.max(length,((angle<.32?5.92:9.85)-center)/S);
     const y=center+length*S;
     if(y>100)continue;
     const d=length*C;
     const x=u-s*d,z=v-c*d;
     if(Math.abs(x)>443||Math.abs(z)>715)continue;
     if(!wallClearance(e,x,y,z)||buildings.some(o=>!wallClearance(o,x,y,z)))continue;
     if(y<28&&plants.some(t=>((x-t.x)**2+(z-t.z)**2)/(t.r+1.2)**2+((y-t.y)/(t.ry+1.48))**2<1))continue;
     const l=Math.min(f.x,x,e.x)-1,r=Math.max(f.x,x,e.X)+1,t=Math.min(f.z,z,e.z)-1,b=Math.max(f.z,z,e.Z)+1;
     const tall=buildings.filter(o=>o.X>=l&&o.x<=r&&o.Z>=t&&o.z<=b);
     const leaves=plants.filter(o=>o.x+o.r>=l&&o.x-o.r<=r&&o.z+o.r>=t&&o.z-o.r<=b);
     let walls=0,foliage=0;
     for(const a of targets){
       const vx=a.x-x,vy=a.y-y,vz=a.z-z;
       if(tall.some(o=>structureHit(o,x,y,z,a.x,a.y,a.z))){
         score+=1.43*a.weight;walls++;
       }else if(leaves.some(o=>canopyHit(o,x,y,z,vx,vy,vz))){
         score+=.538*a.weight;foliage++;
       }
       if(score>best&&(!front||score+excess>doorScore))break;
     }
     if(foliage>4||walls>0)score+=10;
     const candidate={view:[f.name,'飞行观察 · F 落地',x,y,z,yaw,-angle],walls,foliage,total:targets.length,score};
     if(front&&walls===0&&foliage<=4&&score+excess<doorScore){
       doorScore=score+excess;doorView=candidate;
     }
     if(score<best){best=score;winner=candidate;}
   }
 }
 if(!winner){
   return {view:[f.name,'俯瞰',f.x,Math.min(100,e.h+37),f.z,Math.PI,-1.545],fallback:true};
 }
 return doorView||winner;
}

// Close-up search aims for a readable door below the canopy. Score the
// centre and both jambs at eye level and at the lintel. Move only the
// camera, never the trees. An inaccessible façade keeps its overview.
export function streetView(f,extent,faces){
 const adjacent=extent.filter(o=>o.X>=f.x-132&&o.x<=f.x+132&&o.Z>=f.z-132&&o.z<=f.z+132);
 const canopy=crown.filter(t=>Math.hypot(t.x-f.x,t.z-f.z)<135);
 let best=Infinity,winner;
 for(const [i,{x:X,z:Z,nx,nz,width,h,clearance=0,focus=0}] of faces.entries()){
   const yaw0=Math.atan2(-nx,-nz);
   const aim=f.top+(focus||Math.max(2.4,Math.min(5.03,h*.357)));
   const range=clearance+Math.max(9,Math.min(26,h*1.09,width*.82+9));
   for(const del of [0,.185,-.185,.376,-.376,.577,-.577,.805,-.805,.981,-.981]){
     const yaw=yaw0+del;
     for(const r of [1,.823,.62,1.26,.497,.413,.335,.279,.209]){
       const d=range*r;
       if(d<4.72+clearance*.51)continue;
       const x=X-Math.sin(yaw)*d,z=Z-Math.cos(yaw)*d;
       if(Math.abs(x)>443||Math.abs(z)>714)continue;
       for(const b of [2.32,4.4,8.81,12.24,16.95,22.6]){
         const y=Math.max(1.1,f.top+b);
         const pitch=Math.atan2(aim-y,d);
         let score=i*7.3+Math.abs(del-.13)*1.09+Math.abs(Math.log(r))*1.67+Math.abs(pitch-.165)*1.9+Math.abs(b-3)*.042;
         if(score>=best||Math.abs(pitch)>.92)continue;
         if(adjacent.some(o=>!wallClearance(o,x,y,z)))continue;
         if(canopy.some(t=>((x-t.x)**2+(z-t.z)**2)/(t.r+1.31)**2+((y-t.y)/(t.ry+1.56))**2<1))continue;
         for(let k=0;k<9;k++){
           const j=[0,-1,1][k%3],offset=j*Math.min(3.42,width*.346);
           const tx=X+nx*clearance-nz*offset,tz=Z+nz*clearance+nx*offset;
           const ty=[f.top+2.137,aim,aim+Math.min(3.83,h*.25)][Math.floor(k/3)];
           if(adjacent.some(o=>structureHit(o,x,y,z,tx,ty,tz)))score+=j?4.4:14;
           if(canopy.some(t=>canopyHit(t,x,y,z,tx-x,ty-y,tz-z)))score+=k>5?.32:j?.74:3.4;
           if(score>=best)break;
         }
         if(score<best&&score<18){
           winner=[f.name,'近看立面 · F 落地',x,y,z,yaw,pitch];
           best=score;
         }
       }
     }
   }
 }
 return winner;
}

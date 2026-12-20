// Power runs up two service risers in each building. A riser follows
// the same column sockets on successive floors. Losing its section
// breaks that feed and every branch above it, never the other wing.
import {S} from '../solid/runs.js';
export const circuits=40;
export function services(w){
 const rows=[];
 for(const frame of w.solver.frames){
  if(w.game?.id===102&&!frame.floors)continue;
  if(!frame.sockets||!frame.levels[0]?.posts.length||rows.length>=circuits)continue;
  const b=frame.sockets,x0=b[0]*S,x1=b[3]*S,z0=b[2]*S,z1=b[5]*S;
  const mid=(x0+x1)*.5;
  if(x1-x0<1.65||z1-z0<1.65)continue;
  // Choose street-side chases just inside each half of the frontage.
  // In a stepped building a wing may terminate before the roof.
  const street=Math.abs(z0)>Math.abs(z1)?z1:z0;
  for(let side=0;side<2;side++){
   const at=mid+(side?1:-1)*(x1-x0)*.136,posts=[];
   for(const floor of frame.levels){
    if(!floor)break;
    let best=null,r=Infinity;
    for(const n of floor.posts){
     if(side?n.x<mid:n.x>=mid)continue;
     const d=(n.x-at)**2+(n.z-street)**2;
     if(d<r){r=d;best=n;}
    }
    if(!best)break;
    posts.push(best);
   }
   if(!posts.length||rows.length===circuits)continue;
   // Projecting signs and canopies sit beyond the exterior wall. A
   // separate branch takes the whole fixture off at its support level.
   const branches=[];
   for(const n of frame.nodes){
    if(n.tag!=='illuminated sign'&&n.tag!=='brass canopy')continue;
    if((n.data.x<mid?0:1)!==side)continue;
    const a=n.bounds;
    branches.push({seat:n.seat,box:[a[0]*S-.021,a[2]*S-.021,a[3]*S+.021,a[5]*S+.021,a[1]*S-.021,a[4]*S+.021]});
   }
   rows.push({frame,posts,branches,served:posts.length,stamp:-1,
    bounds:[side?mid:x0-.68,z0-.68,side?x1+.68:mid,z1+.68],
    top:posts[posts.length-1].high+1.2});
  }
 }
 w.state.services=rows;
}
export function trips(w){
 let changed=false;
 const rows=w.state.services;
 for(const g of rows){
  if(!g.served||g.stamp===g.frame.revision&&g.failed===g.frame.failed)continue;
  g.stamp=g.frame.revision;g.failed=g.frame.failed;
  for(let j=0;j<g.served;j++){
   const post=g.posts[j];
   if(!post.failed&&!post.loose&&post.area>post.initial*.32)continue;
   // Emit once at the newly broken socket, even if a later floor
   // fractures in the same update. Never replay a trip each frame.
   const end=g.served;
   g.served=j;changed=true;
   w.solver.emit(48,post.x,post.low+.67,post.z,Math.min(1,.44+.13*(end-j)),j);
   break;
  }
 }
 if(changed){
  // Immutable records can travel through replay and late arrival.
  const loss=[];
  for(const g of rows)if(g.served<g.posts.length)loss.push(...g.bounds,g.posts[g.served].low-.04,g.top);
  for(const g of rows)if(g.served<g.posts.length)for(const branch of g.branches){
   if(branch.seat>=g.served&&loss.length<circuits*6)loss.push(...branch.box);
  }
  w.state.outages=loss;
 }
}
export function powered(loss,x,y,z){
 if(!loss)return true;
 for(let i=0;i<loss.length;i+=6){
  if(x>=loss[i]&&z>=loss[i+1]&&x<loss[i+2]&&z<loss[i+3]&&y>=loss[i+4]&&y<loss[i+5])return false;
 }
 return true;
}

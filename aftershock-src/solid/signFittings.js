// Fit a machined letter over the existing seven-course sign stock.
// The builder keeps the same rows in the same order for aiming, mass
// and fracture. Retain the measured extents of each original blank.
import {letters} from './kit.js';
import {widths} from './signmaker.js';
import {mountTitle} from './clockwork.js';
import {count,dims,writeRun} from './runs.js';

export function sign(d,text,x,y,z,pitch,mat,spacing=1,depth=.0375){
 const advance=(5+spacing)*pitch,first=x-advance*(text.length-1)*.5;
 const pieces=[];
 letters((l,b,k,r,t,f,m)=>{
  const row=d(l,b,k,r,t,f,m),i=Math.round(((l+r)*.5-first)/advance);
  if(row&&widths[text[i]])(pieces[i]??=[]).push(row);
 },text,x,y,z,pitch,mat,spacing,depth);
 const line=[];
 pieces.forEach((rows,i)=>{
  const c=text[i],key=c==='0'?'o':c.toLowerCase();
  line.push({key,width:widths[c==='0'?'O':c],m:mat,box:dims(rows),volume:rows.reduce((v,a)=>v+count(a),0)});
 });
 return line;
}

export function hang(site,node,side,...lines){
 const rows=node.peek(),title=[],u=side&1?2:0,reverse=side===1||side===2;
 for(const line of lines)for(const {key,width,m,box:p,volume} of line){
  // The shop may merge strips or notch them around a fixing. Accept
  // only a complete, disjoint casting inside its original register.
  let cells=0;const stock=[];
  for(const a of rows)if(a[6]===m&&a[0]>=p[0]&&a[1]>=p[1]&&a[2]>=p[2]&&
    a[3]<=p[3]&&a[4]<=p[4]&&a[5]<=p[5]){stock.push(a);cells+=count(a);}
  if(!stock.length)continue;
  // A backing can trim the rear of a whole letter by one cell. Keep
  // the true reduced depth only if the complete front survived.
  const axis=2-u,front=axis+(side<2?3:0),first=stock[0];
  if(cells*(p[axis+3]-p[axis])!==volume*(first[axis+3]-first[axis])||
     first[front]!==p[front]||stock.some(a=>a[axis]!==first[axis]||a[axis+3]!==first[axis+3]))continue;
  const q=stock[0],a=reverse?p[u+3]-q[u+3]:q[u]-p[u];
  title.push({key,width,w:p[u+3]-p[u],h:p[4]-p[1],a,b:q[1]-p[1],stock});
 }
 if(!title.length)return node;
 mountTitle(site,node,side,title);
 const bank=site.dials,model=bank.fixed.get(node.id);
 // The exact union of adjoining courses is also the shadow caster.
 model.press=true;
 // A detached fascia often starts and ends with its trim. Register
 // both ends as owner hints. The full per-letter match is still required.
 const q=new Uint32Array(4);
 for(const row of [rows[0],rows[rows.length-1]]){
  writeRun(q,0,row);
  const key=(q[0]&65535)*4294967296+(q[1]&65535)*65536+(q[2]&65535);
  if(!bank.loose.has(key))bank.loose.set(key,model);
 }
 return node;
}

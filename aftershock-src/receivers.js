// A sheet is a potential reader only if one of its faces can actually
// sample the chosen plane in reflectedStreet, small chips too. A tilted pane can cease to read
// one mirror and then start reading it again when it lands.
import {sheltered} from './shelter.js';
import {decodeRun} from './solid/runs.js';
// Pair a half-metre strip with its 8 m block. Two sets of sixteen
// masks use the same space as one set of 32, but an unrelated wall
// repeats every 128 m instead of every 16 m. A wrap, a stale bit or
// a match across different faces can only add a geometric test.
const strips=32;
export const stripAt=(side,v,stride)=>(side*strips+(Math.floor(v*2)&15))*stride;
export const blockAt=(side,v,stride)=>(side*strips+16+(Math.floor(v*.125)&15))*stride;
function mark(bands,base,stride,bit,v){
 const a=Math.floor((v-.126)*2),b=Math.floor((v+.126)*2);
 bands[base+stride*(a&15)]|=bit;
 bands[base+stride*(16+((a>>>4)&15))]|=bit;
 if(a!==b){
  bands[base+stride*(b&15)]|=bit;
  if(!(b&15))bands[base+stride*(16+((b>>>4)&15))]|=bit;
 }
}
export class Receivers{
 constructor(lines=[new Map(),new Map()]){
  // This device's glass storage and the reverse index into its planes.
  // A recreated reader on a running page starts with no valid rows.
  this.arena=null;this.planesAt=[];this.lines=lines;this.invalid=false;
  this.active=new Uint32Array(0);this.rect=new Float32Array(0);
  this.words=new Uint32Array(0);this.frames=null;this.n=0;
 }
 newView(arena,round,game,targets){
  const changed=this.arena!==arena||this.round!==round||this.game!==game||this.targets!==targets;
  this.round=round;this.game=game;this.targets=targets;
  return changed;
 }
 invalidate(){this.invalid=true;}
 clearIndex(){
  for(const line of this.lines)line.clear();
  this.planesAt.length=0;this.invalid=false;
 }
 track(count,arena,reset,frames,standing=null,sort=null){
  this.arena=arena;this.standing=standing;this.owner=arena.room.owner;this.span=arena.span;
  this.frames=frames;this.n=count;
  if(reset||!this.bands||this.words.length<count){
   // Room for twice as many, so that a facade that comes down in a
   // hundred shots is not read again a hundred times.
   const most=32*Math.ceil(count/16);
   this.words=new Uint32Array(most);this.rect=new Float32Array(6*most);
   this.active=new Uint32Array(most/32);reset=true;
   this.dynamic=false;
   this.bands=new Uint32Array(2*strips*this.active.length);
   this.loose=new Uint32Array(this.active.length);
  }
  const v=this.rect,bits=this.active,words=this.words;
  const read=(lo,hi)=>arena.each(lo,hi,(i,src,at)=>{
    const word=words[i]=src[at+3],rake=word>>>29;
    // Formed windshields use their own environment. Four inclined
    // glass profiles have neither horizontal normal in the static pose.
    // Both reflection tests need the same bounds for stationary
    // glass. A moving piece can receive a reflection but never sets
    // the street mirror plane. Padding belongs to neither list.
    const moving=word&0x1fff00;
    const receive=word&&!(word&128)&&(moving||!rake||rake>=5);
    const q=receive||!moving&&(word||src[at]||src[at+1]||src[at+2])?decodeRun(src,at):null;
    if(sort)sort(i,moving?null:q);
    const block=i>>>5,bit=1<<(i&31);
    this.loose[block]&=~bit;
    if(!receive){bits[block]&=~bit;return;}
    bits[i>>>5]|=1<<(i&31);
    for(let a=0;a<3;a++){
     v[i*6+a]=(q[a+3]+q[a])*.00625;
     v[i*6+a+3]=(q[a+3]-q[a])*.00625;
    }
    // Track inclined roofs and free shards through every strip.
    if(moving)this.dynamic=true;
    if(moving||((word&0xe7e000ff)>>>0)===0xe7e0000a)this.loose[block]|=bit;
    else for(let a=0;a<=2;a+=2){
     const centre=v[i*6+a],r=v[i*6+a+3],stride=bits.length;
     const base=block+a*16*stride,bank=this.bands;
     mark(bank,base,stride,bit,centre-r);
     mark(bank,base,stride,bit,centre+r);
     mark(bank,base,stride,bit,centre);
    }
  });
  if(reset)read(0,count);
  else if(arena.dirty)arena.changes(read);
 }
 mayRead(view,cam,side,plane,aspect){
  if(!this.frames||!(cam.fov>0))return true;
  const words=this.words,v=this.rect,bits=this.active,R=this.frames;
  const a=side*2;
  const yaw=cam.rotation.y,pitch=cam.rotation.x;
  const cx=Math.cos(yaw),sx=Math.sin(yaw),cy=Math.cos(pitch),sy=Math.sin(pitch);
  // Include the reflected ray's angular spread, filtering and the
  // full 119 mm offset of a recessed pane from the chosen plane.
  const half=Math.tan(cam.fov*.5);
  const fy=1.054*half+.04,fx=1.054*half*aspect+.04;
  const n=this.n,stride=bits.length,bank=this.bands,free=this.loose;
  const eye=side?view.at.z:view.at.x;
  const line=stripAt(side,plane,stride),block=blockAt(side,plane,stride);
  const eyeBand=stripAt(side,eye,stride),eyeBlock=blockAt(side,eye,stride);
  for(let b=0;b*32<n;b++){
   let mask=bits[b]&(free[b]|(bank[line+b]&bank[block+b])|(bank[eyeBand+b]&bank[eyeBlock+b]));
   while(mask){
    const i=b*32+31-Math.clz32(mask&-mask);mask&=mask-1;
    if(i>=n)break;
    const k=i*6,word=words[i],id=(word>>>8)&8191;
    let u,h,r,w;
    if(!id){
     // Of the two opposing parallel faces, only the one facing
     // the actual eye can be emitted. Both share the same normal axis.
     const mid=v[k+a];
     if(Math.abs(eye-mid)<.002)return true;
     if(Math.abs(mid+(eye>mid?v[k+a+3]:-v[k+a+3])-plane)>.124)continue;
     u=v[k+2-a];h=v[k+1];r=v[k+5-a];w=v[k+4];
    }else{
     const j=16*id;
     if(!(R[j+15]>.5))return true;
     const x=v[k],y=v[k+1],z=v[k+2],rx=v[k+3],ry=v[k+4],rz=v[k+5];
     const m=j+a,A=R[m],B=R[m+4],C=R[m+8];
     const limit=Math.abs(A)*rx+Math.abs(B)*ry+Math.abs(C)*rz;
     if(Math.abs(A*x+B*y+C*z+R[m+12]-plane)>limit+.125)continue;
     // Use a wider cone than the fragment's .999 cutoff. Measure
     // against each displayed column, even during pose interpolation.
     const rake=word>>>29;
     if(!(rake>0&&rake<5)){
      let axial=false;
      for(let f=j;f<j+12;f+=4){
       const q=R[f+a];
       if(q*q>=.994*(R[f]*R[f]+R[f+1]*R[f+1]+R[f+2]*R[f+2])){axial=true;break;}
      }
      if(!axial)continue;
     }
     const l=j+2-a;
     u=R[l]*x+R[l+4]*y+R[l+8]*z+R[l+12];
     r=Math.abs(R[l])*rx+Math.abs(R[l+4])*ry+Math.abs(R[l+8])*rz;
     h=R[j+1]*x+R[j+5]*y+R[j+9]*z+R[j+13];
     w=Math.abs(R[j+1])*rx+Math.abs(R[j+5])*ry+Math.abs(R[j+9])*rz;
    }
    // Project the entire rectangle, never just its centre. Separating
    // numerator and denominator also covers a sheet that crosses the eye.
    const x=(side?u:plane)-cam.at.x,y=h-cam.at.y,z=(side?plane:u)-cam.at.z;
    const along=x*sx+z*cx,horizontal=x*cx-z*sx;
    const depth=Math.abs(-cy*along+sy*y),vertical=sy*along+cy*y;
    const hSpan=r*Math.abs(side?cx:sx),fSpan=r*Math.abs(side?sx:cx);
    const far=depth+Math.abs(cy)*fSpan+Math.abs(sy)*w+.15;
    if(Math.abs(horizontal)>far*fx+hSpan+.15)continue;
    if(Math.abs(vertical)>far*fy+Math.abs(sy)*fSpan+Math.abs(cy)*w+.15)continue;
    if(!id&&this.standing){
     const row=this.standing.get(this.owner[Math.floor(i/this.span)]);
     const face=v[k+a]+((side?view.at.z:view.at.x)>v[k+a]?v[k+a+3]:-v[k+a+3]);
     if(sheltered(row,view.at,side,face,u,h,r,w))continue;
    }
    return true;
   }
  }
  return false;
 }
}

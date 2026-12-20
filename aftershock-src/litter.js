// The loose grains in the order the display lists them. The solver, the
// film and the interpolation go by each grain's own number. Here a grain
// that lies still keeps its row for as long as it lies there, so what goes
// to the GPU is what moves. The street is cut in areas of 16 m, and quiet
// ones that follow each other share a plot: one run of rows, its resting
// grains first and behind them those that move. A grain rests
// from its second display in one place.
import {Mirror} from './mirror.js';
const areas=256,wisp=256,still=0x80000000;
const areaOf=a=>((a>>>12)&15)|((a>>>24)&240);
export class Litter{
 // 'most' grains in twice as many rows: what is free lies in the plots,
 // for what falls there next.
 // 'stream' holds them by their numbers.
 constructor(table,most,stream){
  this.stream=stream;
  // The module counts and places moving grains directly in these same
  // arrays. The display and loose footing both read the finished rows.
  this.rows=new Mirror(table,stream.rows);this.room=2*most;
  this.shiftZ=0;
  // The rows with a grain, 128 at a time: the first and how many.
  this.blocks=new Uint32Array(this.room/128);this.held=0;this.told=false;
  // Of a grain: its row, and its place in the list of those that move.
  // Of a resting row: whose it is.
  this.seat=stream.seat.fill(-1);this.turn=new Int32Array(most).fill(-1);
  this.whose=new Int32Array(this.room);
  this.moving=stream.moving;this.active=0;
  this.landed=new Int32Array(most);this.fallen=0;
  // Of a plot: its first row, its rows, its grains that rest and move.
  this.plots=this.planned=this.lifted=0;this.start=new Int32Array(areas);this.size=new Int32Array(areas);
  this.rest=new Int32Array(areas);this.live=stream.live;this.want=stream.next;
  // Of an area: its plot, its grains.
  this.plot=stream.plot;this.kept=new Int32Array(areas);this.stir=stream.stir;
  this.last=0;this.revision=0;
 }
 get data(){return this.rows.data;}
 // 'slots': the grains that may differ from the last display, or null
 // where any may.
 lay(n,slots){
  const last=this.last,known=slots?Math.min(last,n):0;
  this.lifted=0;
  for(let i=n;i<last;i++)if(this.turn[i]>=0){this.stop(i);this.seat[i]=-1;}else this.lift(i);
  if(slots){
   const {found,grit}=this.stream,count=this.stream.arrivals(this.active);
   for(let j=0;j<count;j++){const i=found[j];this.stop(i);this.landed[this.fallen++]=i;}
   // A second visit to a moving grain already has the exact new position.
   for(let j=0;j<slots.length;j++){
    const i=slots[j];if(i>=known)continue;
    if(this.turn[i]<0)this.sweep(i,i+1);
    else if(grit[3*i+2]&still){this.stop(i);this.landed[this.fallen++]=i;}
   }
  }
  // In a full pass, a known grain without a resting row is already
  // moving. Only a second still display can change its membership.
  this.sweep(known,n,slots?0:Math.min(last,n));this.last=n;
  // Where much of what lay still is elsewhere, the solver has merged
  // grains and numbered the rest anew.
  if(this.lifted>last>>>3||n>2*this.planned+2*wisp||!this.fits()){
   this.plan(n);this.sweep(0,n);this.fits();
  }
  this.settle();this.show();
 }
 // Most grains lie where they lay, and cost no more than to tell so.
 sweep(at,end,known=0){
  const {found,grit}=this.stream,n=this.stream.sweep(at,end,known);
  for(let j=0;j<n;j++){const i=found[j]&0x7fffffff;this.look(i,(found[j]&still)!==0,(grit[3*i+2]&still)!==0);}
 }
 look(i,same,rests){
  if(this.turn[i]>=0){if(!same||!rests)return;this.stop(i);}
  else if(this.seat[i]>=0){if(!same){this.lift(i);this.join(i);}return;}
  if(rests)this.landed[this.fallen++]=i;else this.join(i);
 }
 join(i){this.turn[i]=this.active;this.moving[this.active++]=i;}
 stop(i){
  const at=this.turn[i],j=this.moving[--this.active];
  this.moving[at]=j;this.turn[j]=at;this.turn[i]=-1;
 }
 // The plot's last resting grain takes the row.
 lift(i){
  const p=this.seat[i],d=this.data,k=areaOf(d[3*p]),r=this.plot[k],q=this.start[r]+--this.rest[r];
  this.kept[k]--;
  this.seat[i]=-1;this.stream.rests[i]=0;this.lifted++;this.revision++;
  if(q===p)return;
  const j=this.whose[q];
  this.rows.put(d,3*q,3*p,3);this.whose[p]=j;this.seat[j]=p;
 }
 // Whether each plot has rows for what came to it, counted on the way.
 fits(){
  const src=this.stream.grit;
  const {want,live,stir,plot,plots,rest,size}=this;
  if(!plots)return !this.last;
  live.fill(0);stir.fill(0);want.set(rest);
  for(let j=0;j<this.fallen;j++)want[plot[areaOf(src[3*this.landed[j]])]]++;
  this.stream.tally(this.active);
  for(let r=0;r<plots;r++)if(want[r]+live[r]>size[r])return false;
  return true;
 }
 // Plots anew, for the grains there are: each has rows to spare by what
 // lies in it.
 plan(n){
  const src=this.stream.grit;
  const {start,size,plot,stir}=this;
  stir.fill(0);for(let i=0;i<n;i++)stir[areaOf(src[3*i])]++;
  let r=-1,full=false;size.fill(0);
  for(let k=0;k<areas;k++){
   const c=stir[k];
   if(r<0||c&&size[r]&&(full||c>=wisp)){r++;full=false;}
   plot[k]=r;size[r]+=c;full=full||c>=wisp||size[r]>=2*wisp;
  }
  this.plots=r+1;this.planned=n;
  const share=(this.room-n)/(n+2*wisp*this.plots);let at=0;
  for(let i=0;i<=r;i++){
   start[i]=at;size[i]=(size[i]+Math.floor((size[i]+2*wisp)*share))&~127;at+=size[i];
  }
  this.seat.fill(-1);this.turn.fill(-1);this.stream.rests.fill(0);this.active=this.fallen=0;
  this.rest.fill(0);this.kept.fill(0);
 }
 settle(){
  const {grit:src,rests}=this.stream;
  const {start,rest,live,plot,kept,seat,whose,landed,rows,data:d}=this;
  for(let j=0;j<this.fallen;j++){
   const i=landed[j],o=3*i,k=areaOf(src[o]),r=plot[k],p=start[r]+rest[r]++;
   d[3*p]=src[o];d[3*p+1]=src[o+1];d[3*p+2]=src[o+2];rows.mark(3*p,3);
   seat[i]=p;rests[i]=1;whose[p]=i;kept[k]++;
  }
  if(this.fallen)this.revision++;
  this.fallen=0;
  const next=this.want;
  for(let r=0;r<this.plots;r++){
   next[r]=start[r]+rest[r];if(live[r])rows.mark(3*next[r],3*live[r]);
  }
  this.stream.scatter(this.active);
 }
 // The rows that hold a grain, for what finds those in sight (coverage.js).
 show(){
  const {start,rest,live,blocks}=this;let n=0;
  for(let r=0;r<this.plots;r++)for(let i=0,m=rest[r]+live[r];i<m;i+=128,n++){
   const word=(start[r]+i|Math.min(128,m-i)<<24)>>>0;
   if(blocks[n]!==word){blocks[n]=word;this.told=true;}
  }
  this.held=n;
 }
 upload(){this.rows.upload();}
}

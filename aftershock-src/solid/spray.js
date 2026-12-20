import {fineBlock,U} from './runs.js';
import {transparent,plant} from './matter.js';
// Stock on its way to become chips. A break sheds more spans than it
// leaves standing, and a chip needs only its source's bounds, material
// and share of solid, so each is written down as numbers and no row is
// made for it. A block of spans finer than the lattice rides as it is.
export const lane=9,sheet=1024;
// Sheets that nobody writes on. Enough for an ordinary blast are kept, and
// what a great one took beyond them is let go.
const blank=[],kept=32;
export class Spray{
 constructor(){this.n=0;this.sheets=[];this.held=[];}
 // The sheet of the next span. Its place there is the low bits of its number.
 next(){
  const i=this.n++,k=i>>>10;
  if(k===this.sheets.length)this.sheets.push(blank.pop()||new Float64Array(lane*sheet));
  return this.sheets[k];
 }
 push(a){
  const j=(this.n&sheet-1)*lane,at=this.next(),block=a[fineBlock];
  at[j]=a[0];at[j+1]=a[1];at[j+2]=a[2];at[j+3]=a[3];at[j+4]=a[4];at[j+5]=a[5];
  at[j+6]=a[6];at[j+7]=a.length>8?a[8]??1:1;at[j+8]=block?this.held.push(block):0;
 }
 // Other bounds of the same stock as a row.
 part(a,l,b,u,r,t,v,solid=a.length>8?a[8]??1:1){
  const j=(this.n&sheet-1)*lane,at=this.next();
  at[j]=l;at[j+1]=b;at[j+2]=u;at[j+3]=r;at[j+4]=t;at[j+5]=v;at[j+6]=a[6];at[j+7]=solid;at[j+8]=0;
 }
 // The span that another spray holds as number i.
 copy(q,i){
  const j=(this.n&sheet-1)*lane,at=this.next(),k=(i&sheet-1)*lane,from=q.sheets[i>>>10];
  for(let c=0;c<lane;c++)at[j+c]=from[k+c];
 }
 // Back to what it held before a split that came to nothing.
 back(n){this.n=n;}
 load(runs){this.clear();for(let i=0;i<runs.length;i++)this.push(runs[i]);return this;}
 clear(){
  this.n=0;this.held.length=0;
  while(this.sheets.length){const q=this.sheets.pop();if(blank.length<kept)blank.push(q);}
 }
}
// A break can set off another before its own chips have left.
const idle=[];
export const shedding=()=>idle.pop()||new Spray;
export function settled(q){q.clear();idle.push(q);}
// What becomes chips at once where a blast has cut it: the small, the
// brittle, and all but the great spans near its middle. The rest of it
// flies as shards, and stays rows.
export class Core{
 constructor(point,radius,small){
  this.x=point[0]*U;this.y=point[1]*U;this.z=point[2]*U;
  this.reach=(radius*U*.39)**2;this.small=small;
 }
 crushes(m,l,b,u,r,t,v){
  const n=(r-l)*(t-b)*(v-u);
  if(n<290||this.small||transparent(m)||plant(m))return true;
  return n<7000&&((l+r)*.5-this.x)**2+((b+t)*.5-this.y)**2+((u+v)*.5-this.z)**2<this.reach;
 }
}
// The spans of one blast that were crushed as they were cut. In its list of
// cut stock such a span stands as its number here.
export class Chaff{
 constructor(point,radius,small){this.core=new Core(point,radius,small);this.spray=shedding();}
 material(a){return typeof a==='number'?this.spray.sheets[a>>>10][(a&sheet-1)*lane+6]:a[6];}
}

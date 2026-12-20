// A fresh district contains thousands of thin pieces. Sending one
// buffer and one record per piece costs another frame on the player.
// Preserve the original ordered spans in a single transferable parcel.
// Exceptional records keep their own fitted skin or rigid-body mass.
const detail=p=>p.surface||p.skin||p.strikeMass;
export function wrap(packet,give){
 const rows=packet.patches,first=rows.length*4,other=[];
 let size=first;
 for(const p of rows)if(!detail(p)&&p.data)size+=p.data.length;
 const words=new Uint32Array(size);
 let offset=first,j=0;
 for(const p of rows){
  if(detail(p)){
   other.push(p);words[j+3]=0xffffffff;
   if(p.data)give.push(p.data.buffer);
  }else{
   words[j]=p.id;words[j+1]=p.n;words[j+2]=p.foliage||0;
   if(p.data){
    words[j+3]=p.data.length;words.set(p.data,offset);offset+=p.data.length;
   }
  }
  j+=4;
 }
 packet.patches=other;packet.parcelSize=first;packet.street=words;
 give.push(words.buffer);
}
export function openStreet(packet){
 const end=packet.parcelSize;
 if(!end)return;
 const rows=new Array(end/4),words=packet.street;
 let k=0,offset=end;
 for(let j=0;j<end;j+=4){
  const n=words[j+3];
  if(n===0xffffffff){rows[j/4]=packet.patches[k++];continue;}
  const id=words[j];
  rows[j/4]=n?{id,n:words[j+1],data:words.subarray(offset,offset+n),foliage:words[j+2]}:{id,n:0,data:null};
  offset+=n;
 }
 packet.street=null;packet.parcelSize=0;packet.patches=rows;
}

// One cache per worker boot. Ship impacts are immutable objects, and each
// snapshot has its own array of them. Reuse a received snapshot only when
// every object is still in the same slot, never merely the same count.
// The ordered worker channel keeps this independent of the display queue.
export class HitHistory{
 constructor(tails=false){this.mark=0;this.hits=null;this.tails=tails;}
 pack(packet){
  const ship=packet.status?.ship,hits=ship?.hits;
  if(!hits)return;
  const n=this.hits?.length;
  if(!packet.boot&&!packet.caught&&this.mark&&n>=4&&(n===hits.length||this.tails&&n<hits.length)){
   let j=0;
   while(j<n&&this.hits[j]===hits[j])j++;
   if(j===hits.length){ship.hits=this.mark;return;}
   // A burst normally appends one hole. Only send the new entries
   // after proving the entire old prefix is still intact. Replacements,
   // resets and rollovers always carry the complete current array.
   if(j===n)ship.hits={from:this.mark,added:hits.slice(n)};
  }
  this.mark=packet.sample||0;this.hits=hits;
 }
 open(packet){
  const ship=packet.status?.ship;
  if(!ship)return true;
  if(typeof ship.hits==='number'){
   if(!this.hits||ship.hits!==this.mark)return false;
   ship.hits=this.hits;
  }else{
   if(ship.hits&&!Array.isArray(ship.hits)){
    if(!this.tails||!this.hits||ship.hits.from!==this.mark||!Array.isArray(ship.hits.added))return false;
    // Pending frames and the replay tape still own the previous array.
    ship.hits=this.hits.concat(ship.hits.added);
   }
   this.mark=packet.sample||0;this.hits=ship.hits;
  }
  return true;
 }
}

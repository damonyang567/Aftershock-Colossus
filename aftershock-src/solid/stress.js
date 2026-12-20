// Read-only instrument. These are the current reactions in the plate
// solve, sampled only on a revision. No command changes the solver from
// the readout and a replay keeps the old measurements.
export function stressPacket(s,boot){
 let key=0,count=0;
 for(const f of s.frames){key+=f.revision;for(const a of f.levels)count+=a.posts.length;}
 // Only the load view (survey.js) reads them, and a person reads that: some
 // seven times a second does, where fifty kilobytes a step filled a phone.
 if(!boot&&(s.supportStamp===key||s.f>=s.supportStep&&s.f<s.supportStep+8))return null;
 s.supportStamp=key;s.supportStep=s.f;
 const data=new Float32Array(count*12);let j=0;
 for(let i=0;i<s.frames.length;i++){
  const f=s.frames[i];
  for(const l of f.levels)if(l.support){
   for(const p of l.posts){
    if(p.loose||p.failed||p.area<.0008)continue;
    const size=Math.sqrt(p.initial);
    data[j++]=p.x;data[j++]=p.low;data[j++]=p.z;data[j++]=p.high;
    data[j++]=size;data[j++]=p.ratio;data[j++]=p.force/9810;data[j++]=p.area/p.initial;
    data[j++]=i;data[j++]=p.id;data[j++]=p.seat;data[j++]=p.notch??p.low;
   }
  }
 }
 return data.subarray(0,j);
}

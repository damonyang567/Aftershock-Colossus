// Each record replaces a consecutive run after a span of unchanged
// words. Header nibbles hold short row counts. Longer runs follow the
// header as complete word counts. Both directions use the same storage.
let buffered=new Uint32Array(0);
export function exchangeBank(image,rows,back){
 const old=back?rows[0]:rows[2],size=back?rows[2]:rows[0];
 const bank=image.length>=old&&image.length>=size?image:new Uint32Array(image.buffer);
 if(buffered.length<old)buffered=new Uint32Array(old+(old>>>2));
 const copy=buffered;
 // No read or write can reach the identical prefix, in either direction.
 const first=rows[3]>>>8;
 copy.set(bank.subarray(first,old),first);
 let src=0,dst=0,p=3;
 while(p<rows.length){
  const head=rows[p++],skip=head>>>8,oldRows=head>>>4&15,newRows=head&15;
  const x=oldRows===15?rows[p++]:oldRows*3,y=newRows===15?rows[p++]:newRows*3;
  const take=back?y:x,put=back?x:y;
  if(src!==dst){
   if(skip>128)bank.set(copy.subarray(src,src+skip),dst);
   else for(let k=0;k<skip;k++)bank[dst+k]=copy[src+k];
  }
  src+=skip;dst+=skip;
  for(let k=0;k<put;k++)bank[dst++]=rows[p+k];
  for(let k=0;k<take;k++)rows[p+k]=copy[src++];
  p+=Math.max(take,put);
 }
 if(src!==dst&&src<old)bank.set(copy.subarray(src,old),dst);
}

// Displayed centres can come from a replay or an interpolated pose.
// An escaped fragment must not stop the rest of a draw from updating.
// Keep the ordinary padding and use the map envelope on a bad axis.
export function fitDraw(t,key,lo,hi,pad=3){
 const a=Math.floor(lo)-pad,b=Math.ceil(hi)+pad;
 let mid=(a+b)*.5,size=b-a;
 if(!(mid>=-8388608&&mid<8388608&&size>0&&size<8388608)){
  mid=0;size=1100+2*pad;
 }
 if(t.at[key]!==mid)t.at[key]=mid;
 if(t.size[key]!==size)t.size[key]=size;
}

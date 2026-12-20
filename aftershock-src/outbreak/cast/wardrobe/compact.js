import {parcels,sharedBytes} from "./atlas.js";

// Auto is the same set of compressed channels concatenated without Max.
// Only the Auto download job owns this temporary offset table. Release it
// with the job, leaving the original parcel rows intact for a Max upgrade.
function compactRows(){
 const rows=[];
 let cursor=0;
 for(const parcel of parcels){
  for(const row of parcel.rows){
   if(row[0]>=sharedBytes)continue;
   rows.push([row[0],row[1],row[2],cursor,row[4]]);
   cursor+=row[4];
  }
 }
 return rows;
}
export const compact={
 index:2,name:"value.1acff96527912834f551d4f29eb4f112a6651268414e7fee368660c0945e4c96.zip",
 stored:612928,offset:45,length:612800,
 sha:"1acff96527912834f551d4f29eb4f112a6651268414e7fee368660c0945e4c96",hash:1896585610,
 get rows(){return compactRows()}
};

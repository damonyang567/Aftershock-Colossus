export const maxOwners=1536,maxCharges=320,maxLinks=4096,maxInputs=24576;
export const item=5,link=12,shot=6,row=12,span=9;
// The table of records is the helper's, which makes it for each answer.
export function sliceData(){
 return {table:new Int32Array(0),space:new Int32Array(16),owners:new Int32Array(maxOwners*item),
  stock:new Float64Array(maxInputs*row),shots:new Float64Array(maxCharges*shot),links:new Int32Array(maxLinks*link),
  amount:new Float64Array(maxLinks),hardness:new Float64Array(64),fuel:new Float64Array(64)};
}
export function transferCuts(data){
 return data?Object.values(data).map(a=>a.buffer):[];
}

// City faces use 25 bits for 4*row + side + 1. Every lens reads
// the same split. Leave space for the separate 1,048,576 shadow
// rows and a whole work group below 2^23. The mobile patch table
// stays below 64 MiB. Neither limit is an opening allocation.
export const standingRows=393216,initialLoose=262144,maxLoose=6914048,maxTouch=4161536;
export const spanLimit=standingRows+maxLoose;
// Wind and shadow shaders share a single texture size on every device.
export const canopyRows=114688;

// The first reservations double. Keep the former upper tier so
// ordinary rounds don't pay for the emergency space in large ones.
// A very large update or a late join can skip any number of tiers.
export function looseCapacity(bound,rows,limit){
 const n=bound||initialLoose;
 if(n>=limit||rows<=n*.8)return n;
 const tier=limit===maxTouch?3801088:5898240;
 const next=n<tier?Math.min(n*2,tier):limit;
 return Math.min(limit,Math.max(next,Math.ceil(rows/32768)*32768));
}

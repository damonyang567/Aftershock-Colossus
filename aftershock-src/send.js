// A table in the GPU's memory alone: 'table' is an array of no length,
// named in a file's buffers, and as long as what was handed to it. It is
// handed the numbers that changed and nobody keeps them a second time.
// A table that a script keeps too stands four times: here, in the record
// of what was drawn, with the drawing thread, and on the GPU.
// 'at' is where in the table the data's first number stands.
export function send(table,data,first,n,at=0){
 let step=n;
 for(;;){
  let words;
  try{words=data.slice(first,first+step);}
  catch(error){
   // A large transfer copy can fail while there is room for smaller
   // ones. Keep the smaller size for the rest of this span, down to
   // 4 KiB. Never retry a write already passed to the renderer.
   if(!(error instanceof RangeError)||step<=1024)throw error;
   step=Math.max(1024,Math.ceil(step/4));continue;
  }
  gpu.writeBuffer(table,at+first,step,words);
  if(!(step<n))return;
  first+=step;n-=step;
  step=Math.min(n,step);
 }
}

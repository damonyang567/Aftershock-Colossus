// A room transition can retire the local thing while its reference
// survives. Probe only its placement, before touching or removing it.
export function placement(thing){
 if(!thing)return null;
 try{return thing.at;}
 catch(error){
  if(error?.name==='RangeError'||String(error).includes('thing has ended'))return null;
  throw error;
 }
}

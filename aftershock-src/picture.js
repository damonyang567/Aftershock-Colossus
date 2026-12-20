// The passes of a picture each ask, in the engine's order, and have one answer
// between them: a list and its drawing, a mirror and what it sees. Who asks
// again opens the next picture.
export function onePicture(decide){
 const asked=new Set();
 return who=>{if(!asked.size||asked.has(who)){asked.clear();decide();}asked.add(who);};
}

// A Rain Check ticket uses 15 bits. The two paid gates are a separate
// shared rule. A race, its used attempts and its free ticket stay solo.
function valid(a){
 const {used,claimed,left,leg,direction}=a;
 return (used===0||used===1||used===2)&&(claimed===0||claimed===1)&&
  Number.isInteger(left)&&left>=0&&left<=(used===1?380:320)&&
  Number.isInteger(leg)&&leg>=0&&leg<=3&&(!left||used)&&(!leg||left)&&
  (leg?direction===1||direction===-1:direction===0);
}
export function saveRain(a){
 if(!valid(a))return -1;
 return a.used|(a.claimed<<2)|(a.left<<3)|(a.leg<<12)|((a.direction<0)<<14);
}
export function loadRain(n){
 if(!Number.isInteger(n)||n<0||n>32767)return null;
 const leg=n>>>12&3;
 const a={used:n&3,claimed:n>>>2&1,left:n>>>3&511,leg,direction:n&16384?-1:leg?1:0};
 return valid(a)?a:null;
}

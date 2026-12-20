// Comparative dry contact coefficients. The friction cone is set by
// both touching materials. A resting joint can sustain a larger lateral
// load than a sliding one. Rubber returns more normal energy than mortar.
export const grip=new Float64Array(64).fill(.61);
export const rebound=new Float64Array(64).fill(.118);
function finish(ids,mu,e){
 for(const i of ids){grip[i]=mu;rebound[i]=e;}
}
finish([1,4,5,6,7,16,21,25,26,28,44],.714,.089);
finish([2,3,14,42,58],.91,.049);
finish([8,9,15,40,41],.488,.167);
finish([10,47],.263,.191);
finish([11,24,29,30,36,54,55,56],.364,.209);
finish([31,32,33,34,35,45],.41,.133);
finish([37],1.06,.482);
finish([38,39,46,48,57,60],.893,.051);
export const friction=new Float64Array(4096);
export const elasticity=new Float64Array(4096);
for(let i=0;i<64;i++)for(let j=0;j<64;j++){
 const k=64*i+j;
 friction[k]=Math.sqrt(grip[i]*grip[j]);
 elasticity[k]=Math.max(rebound[i],rebound[j])*.76+Math.min(rebound[i],rebound[j])*.24;
}

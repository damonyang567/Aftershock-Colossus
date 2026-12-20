// A room replays the same inputs on every player's machine. A last-bit
// difference in drag or a launch angle can change a later contact. Keep
// these reductions in ordinary IEEE arithmetic so gameplay does not
// depend on a particular browser's transcendental library. All inputs
// here are bounded finite quantities in metres, kg and seconds.
export function norm(x,y,z=0){return Math.sqrt(x*x+y*y+z*z);}

const f=new Float32Array(1),u=new Uint32Array(f.buffer);
export function cubeRoot(x){
 if(x===0)return 0;
 // Seed with one third of the biased binary exponent. Four Newton
 // iterations for the positive, normal values used for volume and drag.
 f[0]=x;u[0]=Math.floor(u[0]/3)+709921077;
 let r=f[0];
 for(let i=0;i<4;i++)r=(2*r+x/(r*r))/3;
 return r;
}
const ln2=.6931471805599453;
function two(i){u[0]=(i+127)<<23;return f[0];}
export function logPositive(x){
 f[0]=x;let i=(u[0]>>>23)-127;
 let m=x/two(i);
 if(m>1.4142135623730951){m*=.5;i++;}
 const a=(m-1)/(m+1),t=a*a;
 let y=1/19;
 for(let k=17;k>=3;k-=2)y=1/k+t*y;
 return i*ln2+2*a*(1+t*y);
}
export function exponential(x){
 const k=Math.round(x/ln2),t=x-k*ln2;
 let y=1;
 for(let j=13;j>=1;j--)y=1+t*y/j;
 return two(k)*y;
}
export function powPositive(x,y){return x===0?0:exponential(y*logPositive(x));}
function phase(x,shift){
 const k=Math.round(x*.6366197723675814);
 // Split the quadrant into leading and trailing bits to keep accuracy
 // over many revolutions of a wheel or emission of a spiral of spray.
 const t=(x-k*1.5707963267341256)-k*6.077100506506192e-11;
 const q=(k+shift)&3,v=t*t;
 const z=q&1?1-v*(.5-v*(1/24-v*(1/720-v*(1/40320-v*(1/3628800-v*(1/479001600-v*(1/87178291200-v/20922789888000))))))):
 t*(1-v*(1/6-v*(1/120-v*(1/5040-v*(1/362880-v*(1/39916800-v*(1/6227020800-v*(1/1307674368000-v/355687428096000))))))));
 return q>1?-z:z;
}
export const sine=x=>phase(x,0);
export const cosine=x=>phase(x,1);
export function azimuth(y,x){
 if(!x&&!y)return 0;
 const a=Math.abs(y),b=Math.abs(x);
 let t=a>b?b/a:a/b;
 const reduce=t>.4142135623730951;
 if(reduce)t=(t-1)/(t+1);
 const v=t*t;
 let p=1/37;
 for(let k=35;k>0;k-=2)p=1/k-v*p;
 let angle=t*p+(reduce?.7853981633974483:0);
 if(a>b)angle=Math.PI/2-angle;
 if(x<0)angle=Math.PI-angle;
 return y<0?-angle:angle;
}

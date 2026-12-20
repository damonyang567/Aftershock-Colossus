// The buildings on the bluff are exterior shells. Every change in
// section has a ledge. No floors are buried inside the next storey.
const zinc=[.211,.239,.259],lead=[.059,.084,.108],
 stone=[.511,.458,.37],tile=[.365,.352,.322],green=[.074,.232,.209],
 copper=[.134,.314,.262],beacon=[.899,.041,.018,2],brass=[.641,.407,.128];
function footprint(x,y,z,w,d){
 const a=w*.5,b=d*.5;
 return [[x-a,y,z+b],[x+a,y,z+b],[x+a,y,z-b],[x-a,y,z-b]];
}
function cap(d,ring,c){d.face(...ring,c);}
function crown(d,x,y,z,w,b,rise,c){
 const foot=footprint(x,y,z,w,b);
 const peak=footprint(x,y+rise,z,.23*w,.196*b);
 d.join(foot,peak,c);cap(d,peak,zinc);
}
function mast({box,rail},x,y,z,h){
 rail([x,y,z],[x,h,z],.437,lead);
 box(x,h+.25,z,.653,.594,.656,beacon);
}
// A louvred penthouse is open only against the roof. The long sides
// of some buildings step back on a single street rather than four.
function penthouse(d,x,z,y,w,b,h,col){
 const foot=footprint(x,y,z,w,b),top=footprint(x,y+h,z,w,b);
 d.join(foot,top,col);cap(d,top,tile);
}
export function office(d,x,z,w,b,h,color,plan,step,mastHeight=0){
 const classic=plan===0||plan===3||plan===5;
 const glass=plan===1||plan===2;
 const tower=h>82;
 const capStyle=classic?tile:zinc;
 const base=footprint(x,-6,z,w,b);
 let y=h,u=x,v=z,a=w,c=b;
 const sail=glass&&tower;
 // Two glass fins with an inclined crown face opposite ends of
 // the shipping lane. The actual curtain wall ends on the rake.
 if(sail){
  const sign=plan===1?1:-1;
  const rise=Math.min(16.39,w*.57);
  const rake=footprint(x,h,z,w,b).map(([p,y,q])=>[p,y+rise*((p-x)*sign/w+.5),q]);
  const rim=rake.map(([p,y,q])=>[p,y+1.097,q]);
  d.join(base,rake,color);d.join(rake,rim,zinc);cap(d,rim,lead);
  const i=sign>0?1:0;
  for(const j of [i,3-i]){
   const [p,t,q]=rim[j];
   d.steel([p,-.19,q],[p,t+2.118,q],1.188,tile,1.089);
  }
  if(mastHeight)mast(d,rim[i][0],rim[i][1]+2.118,rim[i][2],rim[i][1]+mastHeight);
  return;
 }
 let band=base;
 if(step){
  const rise=3.381*(tower?(classic?5:4):2);
  const waist=footprint(x,h-rise,z,w,b);
  a=w*(classic?.723:.694);c=b*(classic?.743:.894);
  if(!classic)u=x+(w-a)*(plan>4?.34:-.33);
  band=footprint(u,h-rise+.07,v,a,c);
  d.join(base,waist,color);d.join(waist,band,capStyle);
 }
 const top=footprint(u,y,v,a,c);
 d.join(band,top,color);
 const roof=footprint(u,y+.743,v,a+.148,c+.143);
 d.join(top,roof,capStyle);cap(d,roof,lead);y+=.743;
 if(classic&&tower&&plan===0){
  const cw=a*.77,cb=c*.714;
  penthouse(d,u,v,y,cw,cb,5.189,stone);
  crown(d,u,y+5.189,v,cw,cb,8.456,lead);
  y+=13.645;
 }else if(!classic&&plan===4){
  for(const s of [-1,1])penthouse(d,u+.192*a*s,v,y,a*.276,c*.687,s===1?4.218:3.441,zinc);
  u-=.192*a;y+=3.441;
 }else{
  u-=a*.054;v+=c*.115;
  const lift=glass?2.157:3.461;
  penthouse(d,u,v,y,a*(tower?.478:.559),c*(classic?.457:.576),lift,zinc);
  y+=lift;
 }
 if(mastHeight)mast(d,u,y,v,y+mastHeight);
}
// Keel House. Brass mullions, four glazed clock faces under one
// oxidised copper cap, lantern, lightning finial and warning light.
// All four dials, including those seen in reflections, share one time.
export function keelHouse(d){
 const x=178,z=-536;
 const patina=[.067,.201,.183,22],flashing=[.11,.293,.251,22];
 const limestone=[.542,.448,.312,17],clock=[.563,.507,.414,21];
 const level=(h,w,b=w)=>footprint(x,h,z,w,b);
 let base=level(-6,38.46,34.1);
 function add(h,w,b,m){
  const next=level(h,w,b);d.join(base,next,m);base=next;
 }
 add(84.521,38.46,34.1,limestone);
 add(85.768,30.168,26.077,tile);
 add(105.634,30.168,26.077,limestone);
 add(106.971,20.86,20.86,green);
 add(122.044,20.86,20.86,limestone);
 add(123.431,18.733,18.733,stone);
 add(139.224,18.733,18.733,clock);
 add(140.191,20.017,20.017,stone);
 add(141.525,20.017,20.017,patina);
 add(143.717,15.831,15.831,flashing);
 add(156.63,6.917,6.917,patina);
 add(157.77,7.341,7.341,brass);
 add(162.27,5.962,5.962,zinc);
 add(166.843,.964,.964,flashing);cap(d,base,brass);
 for(const i of [-1,1])for(const j of [-1,1]){
  d.box(x+i*9.292,124.628,z+j*9.292,1.187,35.214,1.126,stone);
  d.tube([x+i*9.292,142.235,z+j*9.292],[x+i*9.292,146.357,z+j*9.292],.869,green,4,.119,false,true);
 }
 mast(d,x,166.843,z,178.36);
}

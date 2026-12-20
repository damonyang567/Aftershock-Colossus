// Street-light standards. A steel shell and breakaway attachment have
// a very different response to a solid cast-iron prism of the same size.
import {pen,cylinder,letters} from './kit.js';
import {legend} from './streetworks.js';
import {merge,mass} from './runs.js';
import {sine,cosine} from './scalar.js';
function section(runs,part,kg){
 let dry=0;
 for(const a of runs)dry+=mass(a);
 const f=Math.min(1,kg/dry);
 for(const a of runs){a[7]=0;a[8]=f;a[9]=part;}
 return merge(runs);
}
function blade(d,name,height){
 const lower=height,width=1.475;
 const sign=(a,b,z,c,e,Z,m)=>d(a,b+lower,z,c,e+lower,Z,m);
 // Two saddle clamps and returned edges on the street blade.
 d(-.029,lower+.068,.05,.031,lower+.23,.077,29);
 for(const h of [.034,.23]){
  d(-.1875,lower+h,.077,.1875,lower+h+.023,.1125,54);
  d(-.1,lower+h,-.0875,.1,lower+h+.034,.075,36);
 }
 sign(-width*.5,0,.1125,width*.5,.3,.1375,35);
 sign(-.725,.0125,.1375,.725,.025,.15,41);
 sign(-.725,.275,.1375,.725,.2875,.15,41);
 for(const x of [-.725,.7125])sign(x,.025,.1375,x+.0125,.275,.15,41);
 if(name==='8 AVE'){
  legend(sign,'8',-26,3,.1375,13,18,41,3);
  legend(sign,'AVE',4,6,.1375,8,12,41,2);
  sign(.05,.05,.1375,.4,.0625,.15,41);
 }else if(name==='KING ST'){
  legend(sign,'KING',-38,4,.1375,10,16,41,3);
  legend(sign,'ST',21,7,.1375,8,12,41,2);
  sign(.2625,.0625,.1375,.4875,.075,.15,41);
 }else if(name)letters(sign,name,0,.0625,.1375,Math.min(.025,1.24/(name.length*6-1)),41,1,.0125);
 for(const x of [-.65,.65])sign(x-.0125,.1375,.1375,x+.0125,.1625,.15,54);
}
function lens(d,x,y,z,r,mat,phase){
 const n=Math.round(2*r*80);
 for(let j=0;j<n;j++){
  const b=(2*j/n-1)*r,t=(2*(j+1)/n-1)*r;
  const w=Math.sqrt(Math.max(0,r*r-(b+t)*(b+t)*.25));
  const a=d(x-w,y+b,z,x+w,y+t,z+.019,mat);
  a[10]=phase;
 }
}
function signal(d,phase){
 // Three nested bezels sit behind individual weather hoods.
 const x=-.3;
 d(-.34,2.68,-.075,.075,2.746,.075,29);
 d(-.34,3.45,-.075,.075,3.517,.075,29);
 d(x-.066,2.68,.022,x+.066,3.518,.123,29);
 // A yellow painted box behind black front plates, with a rolled
 // rain cowl and exposed latch at the side of each glass lens.
 d(x-.16,2.575,.0875,x+.16,3.6125,.25,63);
 d(x-.175,2.6,.1125,x-.16,3.5875,.2375,31);
 d(x+.16,2.6,.1125,x+.175,3.5875,.2375,31);
 d(x-.15,2.6,.25,x+.15,3.5875,.275,29);
 for(let i=0;i<3;i++){
  const y=2.775+i*.325;
  d(x-.15,y-.15,.275,x+.15,y+.15,.3125,56);
  for(let k=-8;k<=8;k++){
   const h=k*.178;
   const u=x+.131*sine(h),v=y+.131*cosine(h);
   d(u-.013,v-.013,.3125,u+.013,v+.013,.398+.123*cosine(h),29);
  }
  for(const s of [-1,1]){
   d(x+s*.131-.0125,y-.05,.3125,x+s*.131+.0125,y+.038,.413,29);
   d(x+s*.15-.0125,y-.1,.25,x+s*.15+.0125,y-.05,.2875,54);
  }
  lens(d,x,y,.3125,.1125,i===0?53:i===1?18:52,phase);
 }
 // Pedestrian display. Both indications are part of the breakable
 // assembly and follow the same phase as the cross street.
 const cx=.246;
 d(-.0875,2.193,-.0875,cx+.018,2.268,.0875,29);
 d(.074,2.002,-.013,.453,2.418,.188,63);
 d(.095,2.022,.185,.434,2.399,.221,56);
 d(.075,2.384,.201,.453,2.417,.339,56);
 const icon=(offset,mat,pattern)=>{
  for(let j=0;j<pattern.length;j++){
   for(let k=0;k<pattern[j].length;k++){
    if(pattern[j][k]!=='+')continue;
    const x=offset+k*.018,y=2.306-j*.019;
    const t=d(x,y,.221,x+.018,y+.019,.234,mat);
    t[10]=phase;
   }
  }
 };
 icon(.112,52,['  + +  ','+ + + +','+ + + +','+ + + +','+++++++','+++++++','+++++++',' +++++ ','  +++  ']);
 icon(.275,50,['   ++  ','   ++  ','  ++   ',' +++++ ','+ ++  +','  ++   ',' +  +  ',' +   + ','+    + ']);
 // Two-tone galvanized clamping straps and pushbutton boss.
 for(const y of [1.04,1.256])cylinder(d,0,y,0,.088,.025,54,9);
 d(-.061,1.04,.0875,.061,1.29,.135,29);
 d(-.044,1.079,.136,.044,1.215,.158,54);
 d(-.031,1.115,.158,.031,1.177,.183,56);
 d(-.01875,1.1275,.183,.01875,1.165,.1955,31);
}
function lantern(d,side){
 // Curved gooseneck with a gusset stiffening the knee.
 let prev=5.768;
 for(let i=0;i<42;i++){
  const t=i/42,z=.018+2.568*t;
  const y=5.77+1.081*(1-(1-t)**3)+t*.061;
  const r=i<14?.045:.035;
  // Keep the original tube cells and identify each bent strip for
  // the visual die. No part is joined to the next after it breaks.
  d(-r,prev-r,z,r,y+r,z+.062,11)[10]=2048+32*(i&31)+side*2+(i>>5);
  prev=y;
 }
 d(-.044,6.873,2.571,.044,6.959,2.673,11);
 d(-.094,6.856,2.673,.094,6.977,2.773,29);
 // Shallow cast head, cooling fins, inset luminous diffuser.
 for(let j=0;j<20;j++){
  const t=(j+.5)*.1-1,z=2.773+j*.0375;
  const w=.123*Math.sqrt(1-t*t)+.056;
  const y=6.93+.073*(1-t*t);
  d(-w,6.833,z,w,y,z+.0375,11);
  if(j>5&&j<18)d(-w+.029,6.813,z,w-.029,6.834,z+.0375,50);
  if(j<8&&j%2===0)d(-w*.81,y,z,w*.81,y+.022,z+.018,29);
 }
}
export function lamp(s,x,z,side,lights=false,name=''){
 const d=pen(x,.15,z,side);
 let runs=[];
 const take=(part,kg)=>runs.push(...section(d.take(),part,kg));
 const ring=(h,r,H,m=29,k=12)=>cylinder(d,0,h,0,r,H,m,k);
 // A grouted shoe stays with the paving if its studs tear out.
 ring(0,.214,.036,20,14);ring(.036,.183,.051,29,14);
 for(const a of [-.122,.122])for(const b of [-.122,.122])d(a-.019,.087,b-.019,a+.019,.126,b+.019,54);
 take(21,26.4);
 ring(.087,.136,.069);ring(.156,.117,.422,29,14);
 ring(.578,.124,.056);ring(.634,.109,.047);ring(.681,.096,.059);
 d(-.073,.228,.117,.073,.52,.142,11);
 d(-.055,.255,.142,.055,.491,.1545,29);
 take(22,29.3);
 for(let i=0;i<10;i++){
  const r=.0715-.00325*i;
  ring(.74+i*.51,r,.51,11,Math.max(6,Math.round(r*146)));
 }
 for(const h of [2.66,3.427,4.01,5.665])ring(h,.076,.048,29);
 ring(5.839,.069,.126,29);
 ring(5.965,.081,.0375,29);
 ring(6.0025,.05,.05,29);
 ring(6.0525,.025,.0375,36);
 take(22,49.6);
 lantern(d,side);take(23,21.3);
 if(lights){
  signal(d,side%2?6:5);take(24,24.6);
  blade(d,name,3.848);take(25,3.9);
 }
 const n=s.add('mast',runs);
 n.pole={x,z,y:.2375,side,lights,blade:name,axis:side%2,broken:false,tube:78.9};
 return n;
}

// A narrow, independently breakable corner standard just beyond
// the elevated track. Its cast foot bears on the far sidewalk.
export function kingPost(s){
 const x=-27.365,z=-35.9,d=pen(x,.15,z),runs=[];
 const add=(part,kg)=>runs.push(...section(d.take(),part,kg));
 const ring=(y,r,h,m=29)=>cylinder(d,0,y,0,r,h,m,Math.round(160*r));
 ring(0,.15,.0375,20);ring(.0375,.125,.05);
 for(const a of [-.075,.075])for(const b of [-.075,.075])d(a-.0125,.0875,b-.0125,a+.0125,.1125,b+.0125,54);
 add(21,13.2);
 ring(.0875,.09,.0625);ring(.15,.075,.4);ring(.55,.0875,.05);
 ring(.6,.05,2.75);ring(3.35,.0625,.0625);
 ring(3.4125,.05,1.3,11);ring(4.7125,.04375,1.225,11);
 ring(5.9375,.05625,.075);ring(6.0125,.0375,.1625,11);
 ring(6.175,.05625,.0625,36);ring(6.2375,.0375,.0375,36);
 add(22,47.2);
 // The light reaches out over traffic. Its nameplate still faces the
 // crossing, allowing either fitting to shear from the upright.
 const arm=pen(x,.15,z,3);
 lantern(arm,3);runs.push(...section(arm.take(),23,21.3));
 blade(d,'KING ST',2.9875);add(25,3.9);
 const n=s.add('mast',runs);
 n.pole={x,z,y:.2375,side:3,lights:false,blade:'KING ST',axis:1,broken:false,tube:47.2};
}

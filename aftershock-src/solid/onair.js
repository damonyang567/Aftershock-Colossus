import {pier} from './relay-grid.js';
import {pen,cylinder} from './kit.js';

// The console, equipment rack and chair have independent loads on
// the floor. Keep the back of the rooms clear for the service route.
export const suites=[
 [2,1],[3,2],[4,0],[4,3],[5,1],[6,3],[7,0],
 [8,1],[8,2],[9,0],[9,3],[10,2],[11,2],[12,1],[12,3]
];
export function studioPoint(level,i){
 const hand=(level+i)&1?1:-1;
 return [pier.cx+(i-1.5)*pier.bay-.475*hand,
  pier.pavement+pier.lobby+(level-1)*pier.rise,
  pier.cz+1.5*pier.bay-2.775,hand];
}
function suite(site,frame,level,i){
 const [x,y,z,hand]=studioPoint(level,i);
 const d=pen(x,y,z);
 const put=tag=>d.send(site,'furniture',frame,level,8+i,{tag});
 // The metal cabinets are sheet stock. Cutting a slot out of a
 // mixing desk must not release a solid block of cast aluminium.
 function part(l,b,k,r,t,f,m,fill=1,face=false){
  const a=d(l,b,k,r,t,f,m);
  a[8]=fill;
  if(face)a[10]=4;
 }
 for(const h of [-1.175,.85]){
  part(h,0,-.3625,h+.325,.075,.4125,56,.047);
  part(h,.075,-.3125,h+.325,.75,.3625,40,.158);
  part(h+.025,.1125,.3625,h+.3,.71,.3875,33,.08);
 }
 part(-1.375,.75,-.475,1.375,.8125,.5375,9,.59);
 part(-1.3375,.75,.5375,1.3375,.825,.6125,37,.42);
 part(-.8625,.8125,-.1125,.8625,.9,.4875,56,.055);
 part(-.8625,.9,-.1125,.8625,.9125,.4875,35,.097,true);
 for(let channel=0;channel<24;channel++){
  const u=(channel-11.5)*1.725/24,k=.16875+.175*((channel*7+i*3)%13)/12;
  part(u-.025,.9125,k-.01875,u+.025,.9375,k+.01875,54,.091);
 }
 for(const v of [-.925,.8625])part(v,.8125,-.15,v+.0625,.9375,.5125,40,.54);
 part(-.8125,.9125,-.1125,.8125,1.025,-.05,33,.076);
 part(-.8,.925,-.05,.8,1.0125,-.0375,35,.074,true);
 for(const u of [-.425,.425]){
  part(u-.0625,.8125,-.3875,u+.0625,1.3375,-.325,54,.107);
  part(u-.4125,1.075,-.325,u+.4125,1.5625,-.25,56,.05);
  part(u-.3875,1.1,-.25,u+.3875,1.5375,-.2375,33,.052,true);
 }
 for(const u of [-1.1125,1.1125]){
  part(u-.1375,.8125,-.2625,u+.1375,1.1125,-.0625,40,.25);
  part(u-.175,1.1125,-.3625,u+.175,1.65,-.0375,56,.058);
  part(u-.1625,1.125,-.0375,u+.1625,1.6375,-.025,37,.34,true);
 }
 // An overhead microphone on a stepped desk boom, clear of the
 // screen and its glass. The arm can be severed on either side.
 const h=hand*.9625,a=.3875*hand;
 part(h-.03125,.8125,.325,h+.03125,1.5875,.3875,29,.076);
 part(Math.min(h,a)-.0375,1.5875,.325,Math.max(h,a)+.0375,1.6375,.3875,29,.08);
 part(a-.0125,1.4875,.35,a+.0125,1.5875,.375,54,.25);
 function can(rad,bottom,height,m){
  cylinder((...v)=>{const q=d(...v);q[8]=.17;},a,bottom,.3625,rad,height,m,8);
 }
 can(.05,1.40625,.08125,56);
 can(.0625,1.3,.10625,level%3===0?38:37);
 can(.05,1.275,.025,37);
 put('broadcast console').onair=1+8*(level-1)+2*i;
 // Hinged equipment door, cooling slots, side stiles and an
 // illuminated warning lens above the programme rack.
 const r=hand*2.5;
 part(r-.3,0,-.975,r+.3,.1125,-.225,29,.035);
 part(r-.325,.1125,-1.025,r+.325,1.95,-.225,56,.011);
 for(const u of [r-.325,r+.275])part(u,.1125,-.225,u+.05,1.95,-.1625,54,.113);
 part(r-.275,.1125,-.225,r+.275,1.95,-.1875,56,.118,true);
 part(r-.325,1.95,-1.025,r+.325,2,-.1625,36,.083);
 part(r-.275,2,-.3375,r+.275,2.1875,-.2375,29,.051);
 part(r-.25,2.025,-.2375,r+.25,2.1625,-.2125,32,.09,true);
 put('programme rack').onair=2+8*(level-1)+2*i;
 // Felt backing, fluted timber diffuser and a replaceable fabric
 // station banner. Keep the movable screen off the partition and
 // leave both ends open for a performer to walk behind the desk.
 for(const u of [-1.25,1.1875]){
  part(u,0,-2.425,u+.0625,.075,-1.7375,29,.072);
  part(u,.075,-2.1375,u+.0625,.375,-2.075,54,.156);
 }
 part(-1.5625,.375,-2.1625,1.5625,2.8625,-2.0625,46,.147,true);
 part(-1.5625,2.8625,-2.175,1.5625,2.925,-2.025,40,.42);
 for(let m=0;m<2;m++){
  const u=m?1.5:-1.5625;
  part(u,.375,-2.0625,u+.0625,2.8625,-2.025,9);
 }
 part(-.95,1.875,-2.0625,.95,2.675,-2.025,40,.53);
 part(-.9125,1.9125,-2.025,.9125,2.6375,-2,41,.074,true);
 put('acoustic screen');
 const chair=hand*(level%3===0?-.425:.1625),back=level%4===0?.2125:0;
 const c=pen(x+chair,y,z+1.0875+back);
 function seat(l,b,k,r,t,f,m,fill){c(l,b,k,r,t,f,m)[8]=fill;}
 seat(-.3125,0,-.05,.3125,.0625,.05,56,.075);
 for(const u of [-.2875,.05])seat(-.05,0,u,.05,.0625,u+.2375,56,.075);
 seat(-.0375,.0625,-.0375,.0375,.4,.0375,54,.19);
 seat(-.275,.4,-.275,.275,.4875,.2375,48,.58);
 seat(-.2625,.4125,.2375,.2625,1.2125,.3125,level%3===0?38:46,.52);
 seat(-.175,.45,.3125,.175,1.1625,.3375,56,.125);
 for(const u of [-.3,.275]){
  seat(u,.375,-.025,u+.025,.65,.0375,54,.123);
  const w=u<0?u-.025:u;
  seat(w,.65,-.1875,w+.05,.7125,.2125,37,.457);
 }
 c.send(site,'furniture',frame,level,8+i,{tag:'studio chair'});
}
export function studios(site,station){
 for(const [level,i] of suites)suite(site,station,level,i);
}

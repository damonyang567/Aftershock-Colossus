// Last Ride Out retail/upgrades.js. One clock per presentation.
const progress=(v,a,b)=>{const k=Math.min(1,Math.max(0,(v-a)/(b-a)));return k*k*(3-2*k)};
const local={raised:null};
export function resetPress(){local.raised=null;}
export function pressBearing(a,nav,w){
 const home=w.landing||nav?.landing||nav?.home;
 const x=(home?.x??a.x)-a.x,z=(home?.z??a.z+1)-a.z;
 return x||z?Math.atan2(x,z):0;
}
function setFlag(g,d,clock){
 const offer=(g.state==="wave"||g.state==="break")&&!g.bot&&!g.runStats?.demo&&!g.benchmark&&
  !g.ride&&!g.cycle&&!g.coop?.localDown&&!g.coop?.waiting&&!g.coop?.paused&&
  g.nearVesper&&g.upgrade?.price>1500&&g.garage?.marker;
 if(!offer?.price||offer.claimed){d[15]=0;clock.raised=null;return}
 if(clock.raised===null||g.time<clock.raised)clock.raised=g.time;
 d[11]=-Math.PI/2+(Math.PI/2-.2)*progress(g.time-clock.raised,0,.26);
 d[15]=g.points>=offer.price?1:.48;
}
export function controls(g,d,dusk,time,clock=local){
 const e=g.cycle?2.8-g.cycle:0;
 const power=progress(e,.45,1.2)*(1-progress(e,2,2.57));
 const tier=g.weapon.tier,next=g.upgrade;
 d[0]=time;d[1]=power;d[2]=dusk;
 d[3]=1.83-3.72*power+.025*Math.sin(time*17+1.3);
 d[4]=tier;d[5]=next?tier+1:tier;d[6]=next?.price??0;
 const tray=.235*(progress(e,0,.28)-progress(e,.43,.86)+progress(e,2,2.34)-progress(e,2.53,2.8));
 d[7]=tray;
 d[8]=progress(e,.83,2.03)-.5;d[9]=0;d[10]=0;
 const {normal}=g.world.vesper;
 d[12]=normal[0];d[13]=0;d[14]=normal[1];
 setFlag(g,d,clock);
 if(e<=.22||e>=2.62)return false;
 d[9]=g.frame?.00095:.00084;d[10]=g.frame?.123:.222;
 d[16]=g.frame?.858:.862;d[17]=.262+tray;
 d[18]=progress(e,.22,.42)*(1-progress(e,2.44,2.62));
 d[19]=.09*Math.sin(e*6)*power;
 if(g.weapon.id===2){d[10]=0;d[9]=.00086;}
 return true;
}

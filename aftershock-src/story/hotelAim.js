// Real contacts on the Meridian's door wings, stone posts, transom and
// enamel panel. Keep the existing assist angle for every individual shot.
const jambs=[
 [1.3,1.4,-8.46],[.625,1.35,-7.52],[-.825,1.35,-7.52],[-1.5,1.72,-8.46],
 [2,.72,-8.1],[1.4,3,-8.4],[2.8,1.45,-8.46]
];
const letters=[[6.2,13.9,-7.075],[6.2,18.7,-7.075]];

export function hotelAim(s,q,c,look,press,focus){
 const o=q.obj,h=q.hotelSurvey,e=q.extra,range=s.status?.hotelRange;
 if(q.mission.id!==1||q.step>1||o.kind!=='hit'||q.remix||q.shift||q.practice||q.study)return null;
 e.hotelBlocked=false;
 if(!h||h.epoch!==q.epoch||!range||(q.step?h.sign:h.door)==null||
    h.grid.parts?.size===0||focus||q.aim)return null;
 const t=o.at,cone=q.step?.923:.885;
 const k=Math.cos(look.tilt),dx=-Math.sin(look.turn)*k,dy=Math.sin(look.tilt),dz=-Math.cos(look.turn)*k;
 const facing=(u,v,w,d)=>(u*dx+v*dy+w*dz)/d;
 const x=t[0]-c.x,y=t[1]-c.y,z=t[2]-c.z,d=Math.hypot(x,y,z);
 const face=facing(x,y,z,d);
 // Keep the actual objective in front of the player as well. Focus
 // remains the only way to turn deliberately back to an off-screen goal.
 if(!(face>.6&&d<=40&&d>=1))return null;
 const previous=e.frontage;
 // A static view needs only five checks per second. Refresh on the next
 // trigger press, a meaningful movement or a change of aim.
 if(!press&&previous&&q.activeTime<previous.until&&previous.lock===(face>=cone)&&
    Math.abs(c.x-previous.x)+Math.abs(c.y-previous.y)+Math.abs(c.z-previous.z)<.32&&
    Math.abs(look.turn-previous.turn)+Math.abs(look.tilt-previous.tilt)<.012){
  e.hotelBlocked=previous.blocked;
  return previous.point;
 }
 function visible(at){
  const u=at[0]-c.x,v=at[1]-c.y,w=at[2]-c.z,r=Math.hypot(u,v,w);
  if(!(r>.35&&facing(u,v,w,r)>=cone))return false;
  const b=h.aim(c.x,c.y,c.z,u/r,v/r,w/r,r+.45),id=b?.owner?.id??b?.owner;
  // A clear original shot takes priority. Any replacement must strike
  // fixed hotel material first, inside the unchanged scoring volume.
  if(!b||at!==t&&(b.id!=null||!(id>=range[0]&&id<range[1])))return false;
  const f=b.d/r;
  return Math.hypot(u*f-x,v*f-y,w*f-z)<=o.r-(at===t?0:.18);
 }
 let point=null,blocked=false;
 if(!visible(t)){
  for(const a of q.step?letters:jambs)if(visible(a)){point=a;break;}
  blocked=face>=cone&&!point;
 }
 e.hotelBlocked=blocked;
 e.frontage={point,blocked,until:q.activeTime+.2,lock:face>=cone,
  x:c.x,y:c.y,z:c.z,turn:look.turn,tilt:look.tilt};
 return point;
}

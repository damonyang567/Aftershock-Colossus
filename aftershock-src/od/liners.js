// Inside faces of the ship's outer galleries. Every panel starts outside
// the floor edge. The perimeter ends at real doorways and the marina.
// Append the solids last so existing hit, ride and checkpoint IDs survive.
export function liners(g,solid){
 function wall(side,p,inward,a,b,y,t,aft=false){
  const span=b-a,d=.125,n=Math.ceil(span/12);
  if(solid){
   for(let i=0;i<n;i++){
    const l=a+Math.round(span*80*i/n)/80,r=a+Math.round(span*80*(i+1)/n)/80;
    const center=(l+r)/2,c=p-inward*d/2;
    solid(side?c:center,(y+t)/2,side?center:c,side?d:r-l,t-y,side?r-l:d,9,'Gallery lining');
   }
   return;
  }
  const point=(u,h,r)=>side?[p+inward*r,h,u]:[u,h,p+inward*r];
  function band(l,r,b,h,s,m){
   g.quad(point(l,b,s),point(r,b,s),point(r,h,s),point(l,h,s),m);
  }
  const h=t-y;
  // Closed outside skin and end returns. Leave no unsupported face
  // where a shot can cross from the hollow side of the hull.
  band(a,b,y,t,-d,'#394451:9');
  for(const u of [a,b])g.quad(point(u,y,-d),point(u,t,-d),point(u,t,0),point(u,y,0),'brass');
  if(h<1.8){band(a,b,y,t,0,'#345262:9');return;}
  const trim=y+Math.min(h*.38,1.24),top=t-.245;
  band(a,b,y,trim,0,aft?'#214557:9':'walnut');
  band(a,b,trim,top,0,aft?'#d1d9d4:9':'#ebdcc4:9');
  band(a,b,top,t,0,aft?'#153448:9':'#3c2820:4');
  band(a,b,trim-.052,trim+.022,.006,'brass');
  band(a,b,top-.04,top+.025,.006,'#ae8c55:5');
  // Inset bronze stiles and shaded sconces break up the long runs.
  const bays=Math.max(1,Math.round(span/5.5)),step=span/bays;
  if(step<2)return;
  for(let i=0;i<bays;i++){
   const u=a+step*(i+.5);
   band(u-.075,u+.075,trim+.022,top-.04,.007,aft?'#294755:9':'#82563a:4');
   if(h<3||step<3)continue;
   const z=trim+Math.min(1.25,(top-trim)*.43);
   band(u-.16,u+.16,z-.61,z+.61,.013,'brass');
   band(u-.103,u+.103,z-.495,z+.495,.020,'#ad8c60:5');
  }
 }
 const across=(z,d,l,r,y,t,f)=>wall(false,z,d,l,r,y,t,f);
 const along=(x,d,l,r,y,t,f)=>wall(true,x,d,l,r,y,t,f);
 // Port and starboard music galleries meet the doors of the promenade.
 // At the penthouse the starboard face is an open furnished veranda.
 const gallery=[1.8125,9,16,24,30.5,36.675,43.6375];
 for(let i=1;i<gallery.length;i++){
  const y=gallery[i-1],t=gallery[i];
  along(-24,1,-73,-30,y,t);
  along(24,-1,-73,i===6?-67:-30,y,t);
  if(y<33.5625)across(-73,1,-24,24,y,Math.min(33.5625,t));
  if(t<=24)across(-30,-1,-24,24,y,Math.min(23.725,t));
  else if(y<34.4){
   across(-30,-1,-24,-8,y===24?23.725:y,Math.min(t,34.4));
   across(-30,-1,17.6,24,y===24?23.725:y,Math.min(t,34.4));
  }
 }
 across(-30,-1,-24,24,34.4,36.675);
 across(-30,-1,-24,3,36.675,43.6375);
 // Aft tower. The two lowest levels open to the boat bay on starboard.
 const decks=[.35,4.65,9.3,15,22,29,37,43.6375];
 for(let i=1;i<decks.length;i++){
  const y=decks[i-1],t=decks[i];
  along(-22,1,87,166,y,t,true);
  if(i<3){
   along(22,-1,87,95,y,t,true);
   along(22,-1,132,166,y,t,true);
  }else along(22,-1,87,166,y,t,true);
  across(166,-1,-22,22,y,t,true);
  if(i>=3)across(87,1,-22,22,Math.max(y,10.1875),t,true);
 }
 // Leave the engine hatch, overhead clearance and garage shutter open.
 across(87,1,-22,-12.05,.35,4.65,true);
 across(87,1,-8.75,22,.35,4.65,true);
 across(87,1,-12.05,-8.75,3.6,4.65,true);
 across(87,1,-20.1,20.1,4.65,4.775,true);
 for(const s of [-1,1])across(87,1,s<0?-22:20.1,s<0?-20.1:22,4.65,10.1875,true);
}

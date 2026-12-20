// Borrow the live camera for the guide. Entering a destination uses the
// same clearance and return logic as Next view. Browsing moves no body.
import {card} from './card.js';
const items=[
 [13,'Brickell','FINANCIAL DISTRICT','Drop to the waterfront. The red drums on the fuel pier sit within reach of the sailboats.'],
 [14,'Bank Street','BRICKELL AVENUE','Follow the double yellow line to the towers. Cut the columns at street level to bring an office down.'],
 [15,'Wynwood','ARTS DISTRICT','Look for the neon flamingo. Cut both pedestals to bring the marquee down across the street.'],
 [16,'Surfside','NORTH BEACH','Head through the hotel district to the northern channels. Take the long crossing back to the islands.'],
 [17,'The Grove','COCONUT GROVE','Walk from the storefronts to the garden courts. Two bridges to the east lead to Key Biscayne.'],
 [18,'Key Biscayne','THE CHANNEL','Follow the palms to the end of the island. Turn around to find the Key arch and the road to the Grove.'],
 [19,'Crandon','CRANDON BOULEVARD','Drop a ramp between the palms and send a car down the length of the boulevard.'],
 [20,'Skyline','THE MAGIC CITY','Come in high over the river. Line up a shot through the first tower and into the next.'],
 [21,'Sunrise','NORTH CUT','Aim below the road at the four sea piers. Each half of the bridge carries its own pair of towers and twenty cables.'],
 [4,'South Beach','ATLANTIC SHORE','Walk the waterline past the parasols. Take a swim, or pull a beach chair into the surf.'],
 [1,'Sail Club','THE SKY POOL','Fire into the glass between the towers to drain the pool onto the street below.'],
 [0,'Ocean Drive','THE SOLANA','The convertible is parked by the entrance. Get in, build speed and drop a ramp at the crossing.']
];
export const miamiTour=items.map(([spot,title,place,copy])=>({
 id:'miami-'+spot,spot,title,place,copy,verb:'Go here',key:'M    Next view',view:card.views[spot]
}));
export function guideLens(cam,c,look){
 const [x,y,z,yaw,pitch]=miamiTour[cam.index].view;
 // Keep a street lens on the same pavement throughout its take. A
 // small pan centres the subject clear of the text on wide screens.
 const portrait=canvas.width<canvas.height*.91;
 const air=y>2,dt=me?.reduceMotion?0:Math.min(1,Math.max(0,(time.now-cam.time)/13));
 const pan=dt*dt*(3.-2.*dt);
 const reach=air?Math.min(6,y*.156)*pan:0;
 c.x=x-reach*Math.sin(yaw);c.y=y+1.61+(air?.33*pan:0);c.z=z-reach*Math.cos(yaw);
 look.turn=yaw+(portrait?0:.115)+.042*pan;
 look.tilt=pitch-(portrait?.096:0)+.012*pan;
 look.locked=false;
 return portrait?1.22:1.014;
}
// The complete chart uses a small stack of inert overlays. No image transfers,
// extra world geometry or work while walking or shooting. Coordinates
// are metres, north up, relative to the same stops as the real camera.
const islands=[[-54,-166,123,312],[-128,-126,34,252],[-246,-166,82,314],[-138,-222,34,36],[-93,-222,34,36],[-48,-222,34,36],[-3,-222,34,36],[42,-222,34,36],[-399,-230,130,428],[-270,-394,371,145],[-302,214,377,153],[111,207,168,160]];
const connections=[[-94,-48,40,12],[-164,-48,36,12],[-94,10,40,12],[-164,10,36,12],[-94,68,40,12],[-164,68,36,12],[-104,-196,11,8],[-59,-196,11,8],[-14,-196,11,8],[31,-196,11,8],[42.025,-186,7.95,20],[-269,-47,23,10],[-269,11,23,10],[-269,69,23,10],[-297,198,10,16],[-240,-249,10,83],[-202,-249,10,83],[42.025,-249,7.95,27],[-240,148,10,66],[-202,148,10,66],[6,146,10,68],[39,146,10,68],[75,245,36,10],[75,307,36,10]];
const streets=[[-33,-166,10,312],[6,-166,10,312],[38,-166,12,312],[-54,-106,123,12],[-54,-48,123,12],[-54,10,123,12],[-54,68,123,12],[-125,-126,6,252],[-128,-48,34,12],[-128,10,34,12],[-128,68,34,12],[-240,-166,10,314],[-202,-166,10,314],[-246,-48,82,12],[-246,10,82,12],[-246,68,82,12],[-138,-196,34,8],[-93,-196,34,8],[-48,-196,34,8],[-3,-196,34,8],[42,-222,8,36],[42,-196,34,8],[-373,-230,10,428],[-336,-230,10,428],[-297,-230,10,428],[-399,-195,130,10],[-399,-137,130,10],[-399,-47,130,10],[-399,11,130,10],[-399,69,130,10],[-399,133,130,10],[-240,-394,10,145],[-202,-394,10,145],[-127,-394,10,145],[-65,-394,10,145],[-33,-394,10,145],[6,-394,10,145],[41,-394,10,145],[71,-394,10,145],[-270,-361,371,10],[-270,-297,371,10],[-297,214,10,153],[-240,214,10,153],[-202,214,10,153],[-127,214,10,153],[-65,214,10,153],[-33,214,10,153],[6,214,10,153],[39,214,10,153],[-302,245,377,10],[-302,307,377,10],[140,207,10,160],[197,207,10,160],[244,207,10,160],[111,245,168,10],[111,307,168,10]];
// Host compositors can discard backgrounds beyond the first 16.
// Separate the shoreline, spans and roads in small groups. The layers
// are shared by every stop until the visitor resizes or closes the map.
const pieces=12;
export const chartLayers=Math.ceil((islands.length+connections.length+streets.length+1)/pieces);
export function guideChart(index,width,cache={}){
 const k=width/740,h=Math.round(833*k);
 const sx=x=>Math.round((430+x)*k),sz=z=>Math.round((430+z)*k);
 if(cache.width!==width){
  const bars=[];
  const block=([x,z,w,d],ink)=>bars.push('linear-gradient('+ink+','+ink+') '+sx(x)+'px '+sz(z)+'px / '+
    Math.max(1,sx(x+w)-sx(x))+'px '+Math.max(1,sz(z+d)-sz(z))+'px no-repeat');
  for(let j=0;j<islands.length;j++)block(islands[j],j<8?'#b7c4b0':'#52a59f');
  block([66,-165,25,310],'#f6d89c');
  for(const b of connections)block(b,'#efe6cd');
  for(const r of streets)block(r,'#f3f3d886');
  cache.parts=[];
  for(let i=0;i<bars.length;i+=pieces){
   cache.parts.push('background:'+bars.slice(i,i+pieces).reverse().join(',')+';');
  }
  cache.width=width;
 }
 const dot=miamiTour[index].view,radius=Math.max(3,Math.round(width*.023));
 return {
  shell:'width:'+width+'px;height:'+h+'px;box-shadow:0 4px 24px #081f2745;border:1px solid #e0fff646;border-radius:6px;overflow:hidden;background:#0a2d3ae6;',
  parts:cache.parts,
  spot:'background:radial-gradient(circle at '+sx(dot[0])+'px '+sz(dot[2])+'px,#ffb840 '+radius+'px,#fff9e8 '+(radius+1)+'px '+(radius+2)+'px,#083042cc '+(radius+3)+'px '+(radius+5)+'px,#09364900 '+(radius+6)+'px);'
 };
}

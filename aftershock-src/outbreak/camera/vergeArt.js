import {fixedSign} from '../cast/signPress.js';
const paints=[];
function sharedPaint(draw){
 if(typeof OffscreenCanvas==='undefined')return null;
 const page=new OffscreenCanvas(1,1);
 paints.push(fixedSign(page,128,128,false,draw));
 return page;
}
// Keep partySmoke.js's 47 seeds and two 128 px paints. Stretch each
// lobe along the curl, interleaving narrow silver edges with blue haze.
function vapor(){
 return sharedPaint(pen=>{
  for(let i=0;i<47;i++){
   const u=i/46,a=1.25+7.1*u,r=5+32*u,j=i*2.4;
   const c=Math.cos(a),s=Math.sin(a),x=64+r*c+8*Math.cos(j),y=64+r*s+8*Math.sin(j);
   const radius=25-9*u+5*Math.cos(i*.37),width=i%4 ? .72 : .37;
   pen.setTransform(width*c,width*s,-1.35*s,1.35*c,x,y);
   const g=pen.createRadialGradient(0,0,0,0,0,radius);
   g.addColorStop(0,i%4?'#adc3ce4c':'#dbe8e876');
   g.addColorStop(.48,'#9fb4c725');
   g.addColorStop(1,'#768aa900');
   pen.fillStyle=g;
   pen.fillRect(-radius,-radius,2*radius,2*radius);
  }
  pen.setTransform(1,0,0,1,0,0);
 });
}
function ember(){
 return sharedPaint(pen=>{
  const r=pen.createRadialGradient(64,64,0,64,64,64);
  for(const [x,a] of [[0,1],[.055,.93],[.12,.53],[.23,.19],[.46,.058],[.74,.014],[1,0]])
   r.addColorStop(x,'rgba(255,255,255,'+a+')');
  pen.fillStyle=r;pen.fillRect(0,0,128,128);
 });
}
export const textures={bwVergeCloud:{source:vapor()},bwVergeGlow:{source:ember()}};
export function warmMist(){
 for(const update of paints)update();
 return paints.length===2&&textures.bwVergeCloud.source.width===128&&textures.bwVergeGlow.source.width===128;
}

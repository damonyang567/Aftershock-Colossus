import {sternAccess} from './sternAccess.js';
import {musicHall} from './musicHall.js';
// Aft companionway. Use the same quantised edges for the draw stream,
// collision stock and both faces of every cut. All dimensions in metres.
export function quarterdeck(g){
 const levels=[4.65,9.3,15,22,29,37],guards=[];
 function block(l,r,b,t,a,z,paint,mat=11,tag='Gallery',bevel=0){
  const x=(l+r)/2,y=(b+t)/2,c=(a+z)/2;
  g.box(x,y,c,r-l,t-b,z-a,paint,0,0,0,bevel);
  g.solid(x,y,c,r-l,t-b,z-a,mat,tag);
 }
 // Return from the service stair. Leave the water access, lift and
 // clear height of the bay alone, including its full roof at 9.3 m.
 block(17.4,29,.35,9.05,131.7,132,'pearl');
 block(14.5,17.4,.35,4.35,131.7,132,'pearl');
 block(14.5,17.4,7.65,9.05,131.7,132,'pearl');
 block(14.5,17.4,4.35,4.65,131.55,132,'teak',9);
 const finishes=['teak','#367b84:10','oak','#375f78:10','teak','#aa5145:10'];
 for(let i=-1;i<levels.length;i++){
  const y=i<0?.65:levels[i],next=levels[i+1],end=next?next-.3:43.6375;
  // Subdivide the solid so a small breach never rebuilds a whole storey.
  function floor(l,r,a,b,m=finishes[i]||'steel'){
   g.box((l+r)/2,y-.15,(a+b)/2,r-l,.3,b-a,m,0,0,0,0);
   for(let z=a;z<b;z+=12)for(let x=l;x<r;x+=12){
    const d=Math.min(b-z,12),w=Math.min(r-x,12);
    g.solid(x+w/2,y-.15,z+d/2,w,.3,d,9,'Aft deck');
   }
  }
  floor(-22,22,87,95,'stone');
  if(i<=0)floor(-22,7,95,132);
  else{
   floor(-22,-6,95,132);
   floor(6,i===1?7:22,95,132);
   floor(-6,6,95,102,'stone');
   floor(-6,6,126,132,'stone');
   // The central light well is crossed on alternating decks.
   if(i%2===0)floor(-6,6,112,116,'oak');
  }
  floor(-22,22,132,137,'stone');
  if(i<0)floor(-22,22,137,153);
  else if(i===0){
   floor(-22,-14,137,153);floor(-10,22,137,153);
   floor(-14,-10,145,153);
  }
  else{
   floor(-22,10,137,153);
   floor(18,22,137,153);
  }
  floor(-22,22,153,166,'stone');
  // Lit jambs repeat up the stair tower and frame the light well.
  // Leave uninterrupted crosswalks at both ends of each flight.
  function pier(x,z){
   block(x-.25,x+.25,y,end,z-.25,z+.25,'navy');
   const face=x+(x>0?-.254:.254);
   g.quad([face,y+.46,z-.085],[face,y+.46,z+.085],
    [face,end-.46,z+.085],[face,end-.46,z-.085],'light');
  }
  for(const side of [-1,1]){
   const x=side*6.5;
   pier(x,101.5);pier(x,126.5);
   pier(side*9.5,136.5);pier(side*9.5,153.5);
   // A rib along each stair opening, with an inset brass cap.
   if(i>0){
    const edge=side>0?18.15:9.85;
    block(edge-.15,edge+.15,y,y+.9,137,153,'navy');
    g.quad([edge-.15,y+.904,137],[edge+.15,y+.904,137],
     [edge+.15,y+.904,153],[edge-.15,y+.904,153],'brass');
   }
  }
  // Two opposing booths give the port gallery cover and a sightline
  // across the bridges. Individual backs and seats take separate hits.
  const fabric=i%2?'#c05e43:11':'#187a7f:10';
  for(const z of [106,122,159]){
   const x=z===159?0:-18;
   for(const side of [-1,1]){
    const a=z+1.7*side;
    block(x-2.5,x+2.5,y,y+.475,a-.5,a+.5,fabric,11,'Gallery seat',z===159?.05:0);
    const rear=a+.625*side;
    block(x-2.5,x+2.5,y,y+1.125,rear-.125,rear+.125,fabric);
    const lip=a+side*.496;
    for(const dx of [-1.25,0,1.25])g.quad([x+dx-.018,y+.49,lip],[x+dx+.018,y+.49,lip],
     [x+dx+.018,y+1.115,lip],[x+dx-.018,y+1.115,lip],'sand');
   }
   block(x-.65,x+.65,y,y+.65,z-.375,z+.375,'walnut');
   block(x-1.8,x+1.8,y+.65,y+.85,z-.55,z+.55,'ivory');
   // Recessed ceiling strips have no suspension or hidden collision.
   for(const side of [-1,1]){
    const u=x+side*2.45,v=end-.006;
    g.quad([u-.1,v,z-2.6],[u+.1,v,z-2.6],[u+.1,v,z+2.6],[u-.1,v,z+2.6],'light');
   }
  }
  if(next){
   // One rising run per level. The landing changes sides at each turn.
   const steps=Math.ceil((next-y)/.2),dir=i%2?-1:1,x=i<0?-12:dir>0?16:12;
   const length=i<0?8:16;
   let z=dir>0?137:137+length,guardStart=z;
   for(let k=1;k<=steps;k++){
    const top=Math.round((y+(next-y)*k/steps)*80)/80;
    const edge=Math.round((dir>0?137+length*k/steps:137+length*(1-k/steps))*80)/80;
    block(x-2,x+2,top-.2,top,Math.min(z,edge),Math.max(z,edge),'oak',9,'Aft stairs');
    const front=z-dir*.004;
    g.quad([x-1.91,top-.024,front],[x+1.91,top-.024,front],
     [x+1.91,top-.063,front],[x-1.91,top-.063,front],k%4?'brass':'light');
    // The horizontal balcony rails leave the sides of each sloping
    // run open. Two treads share a guard with a clear toe under the
    // lower half. Reuse the rounded endpoints of the actual steps.
    if(k%2===0||k===steps){
     guards.push([x,top,Math.min(guardStart,edge),Math.max(guardStart,edge)]);
     guardStart=edge;
    }
    z=edge;
   }
  }
 }
 musicHall(g);
 sternAccess(g);
 // Append the guards so existing treads, vehicles and gates keep their
 // damage IDs. Each pair is inset into its own side of the common seam.
 for(const [x,y,a,b] of guards)for(const side of [-1,1]){
  const l=x+(side<0?-2:1.875),r=l+.125,h=y+.95;
  block(l,r,y,h,a,b,'navy',11,'Stair guard');
  g.quad([l,h+.004,a],[r,h+.004,a],[r,h+.004,b],[l,h+.004,b],'brass');
 }
}

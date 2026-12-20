// Forward music hall, between the glass salon and the promenade.
// One set of edges for the ship mesh and its breakable construction.
const levels=[2.1125,9,16,24,30.5,37];
export function musicHall(g){
 musicGuards(g);
 const hues=['#9e3e3b:10','#116366:10','#274970:10','#ab4c39:10','#24686e:10'];
 function part(l,r,a,b,y,h,c,m=11,name='Music hall'){
  const x=(l+r)/2,z=(a+b)/2,v=y+h/2;
  g.box(x,v,z,r-l,h,b-a,c,0,0,0,0);
  g.solid(x,v,z,r-l,h,b-a,m,name);
 }
 function inlay(l,r,a,b,y,c){
  g.quad([l,y,a],[r,y,a],[r,y,b],[l,y,b],c);
 }
 function plate(l,r,a,b,y,c){
  // Small stock sections keep an isolated cut local.
  g.box((l+r)/2,y-.15,(a+b)/2,r-l,.3,b-a,c,0,0,0,0);
  for(let x=l;x<r;x+=12)for(let z=a;z<b;z+=12){
   const w=Math.min(12,r-x),d=Math.min(12,b-z);
   g.solid(x+w/2,y-.15,z+d/2,w,.3,d,9,'Music deck');
  }
 }
 // The first floor rests on the roof of the undersea lounge. At
 // the other end the stair comes out on the penthouse landing.
 for(const [i,y] of levels.entries()){
  const next=levels[i+1],finish=hues[i];
  if(!next){
   plate(-24,-14,-40,-30,y,'stone');
   part(-24,-14,-30.2,-30,y,.95,'walnut');
   part(-24,-23.8,-40,-30.2,y,.95,'walnut');
   part(-14.2,-14,-40,-39,y,.95,'walnut');
   inlay(-24,-14,-30.2,-30,y+.955,'brass');
   part(-14.2,-14,-36,-30.2,y,.95,'walnut');
   inlay(-20.7,-17.3,-40,-32,y+.005,'#274970:10');
   break;
  }
  if(i)plate(-24,24,-73,-65,y,'oak');
  else{
   // Leave the stairwell open in both the finish and the deck. Keep the
   // four original plate slots so no later stair or railing changes ID.
   plate(-24,-14,-73,-65,y,'oak');
   part(-14,0,-73,-69,y-.3,.3,'oak',9,'Music deck');
   plate(0,24,-73,-65,y,'oak');
  }
  plate(-24,-7,-65,-48,y,finish);
  plate(7,24,-65,-48,y,finish);
  plate(-24,24,-48,-39,y,'oak');
  plate(-24,-14,-39,-33,y,'stone');
  plate(2,24,-39,-33,y,'stone');
  plate(-24,24,-33,-30,y,'stone');
  if(!i)plate(-14,2,-39,-33,y,'stone');
  const lip=i===2||i===4?-52:-48;
  if(lip<-48)plate(-7,7,lip,-48,y,'oak');
  if(i){
   for(const x of [-7.25,7]){
    part(x,x+.25,-65,lip,y,.9375,'walnut');
    inlay(x,x+.25,-65,lip,y+.942,'brass');
   }
   for(const z of [-65.25,lip]){
    part(-7,7,z,z+.25,y,.9375,'walnut');
    inlay(-7,7,z,z+.25,y+.942,'brass');
   }
  }else{
   plate(-7,7,-65,-48,y,'teak');
   // A sunburst in the parquet, in the sightline of all four balconies.
   const arc=(r,t)=>[r*Math.cos(t),y+.005,-55+r*Math.sin(t)];
   if(g.tri)for(let k=0;k<32;k++){
    const a=k*Math.PI/16,b=(k+1)*Math.PI/16;
    g.tri(arc(0,a),arc(5.7,a),arc(5.7,b),k%2?'oak':'walnut');
    g.quad(arc(5.7,a),arc(6,a),arc(6,b),arc(5.7,b),'brass');
   }
   for(let j=-6;j<=6;j++){
    const x=j*.95,h=4.5-Math.abs(j)*.45;
    part(x-.45,x+.45,-64,-63,y,h,'#84323b:10');
    part(x-.1875,x+.1875,-63,-62.75,y,h-.3,'brass');
   }
  }
  // Framed bays give the long side galleries cover without blocking
  // the loop around the centre. Lamps sit on the inboard faces.
  for(const side of [-1,1]){
   for(const z of [-65.5,-47.5]){
    const x=side*7.75,u=x-side*.38;
    const top=i===4?(side>0?36.675:43.6375):next-.3;
    part(x-.375,x+.375,z-.375,z+.375,y,top-y,'navy');
    g.quad([u,y+.65,z-.1],[u,y+.65,z+.1],[u,top-.65,z+.1],[u,top-.65,z-.1],'light');
   }
   for(const z of [-61,-52]){
    const x=side*18,w=x+side*.75;
    part(x-3,x+3,z-.55,z+.55,y,.475,'#d5ab73:11');
    part(x-3,x+3,z-.55,z-.3,y+.475,.65,finish);
    inlay(x-3,x+3,z-.55,z-.3,y+1.13,'brass');
    part(w-.2,w+.2,z-3.75,z-.55,y,1.55,'navy');
   }
  }
  // Enter each run from a landing, never through its open side.
  // The centre partition separates the up and down flights.
  part(-14,2,-36.1,-35.9,y,next-y,'navy');
  if(i){
   for(const z of [-39.2,-33]){
    part(-14,2,z,z+.2,y,1.025,'ivory');
    inlay(-14,2,z,z+.2,y+1.03,'brass');
    for(let j=0;j<8;j++){
     const x=-13.5+2*j;
     inlay(x,x+1,z+.04,z+.16,y+1.035,'light');
    }
   }
  }
  // Alternate sides on each landing. Round independent tread edges
  // once to the construction grid so adjoining risers meet exactly.
  const n=Math.ceil((next-y)/.2),dir=i%2?1:-1,a=i%2?-35.9:-39;
  let x=dir<0?2:-14;
  for(let k=1;k<=n;k++){
   const u=Math.round((-14+16*(dir>0?k:n-k)/n)*80)/80;
   const top=Math.round((y+(next-y)*k/n)*80)/80;
   part(Math.min(x,u),Math.max(x,u),a,a+2.9,top-.2,.2,'oak',9,'Music stairs');
   const front=x-dir*.004;
   g.quad([front,top-.02,a+.09],[front,top-.02,a+2.81],
    [front,top-.055,a+2.81],[front,top-.055,a+.09],k%4?'brass':'light');
   x=u;
  }
 }
 // Follow the centre of the lounge carpet under the organ gallery.
 // The retaining walls, landing and lintel enclose this passage inside
 // the hull. Draw the stair treads from their exact collision edges.
 const top=levels[0],low=-4,mid=-67.5,teal='#12343e:10';
 part(-14,0,-66,-65,top-.3,.3,'oak',9,'Music deck');
 part(-14,-.4375,-69,-66,low-.5,.3,'navy');
 part(-.4375,4,-69,-66,low-.3,.3,'walnut',9,'Lounge landing');
 part(-14.2,-14,-69,-66,low,top-.3-low,'navy');
 part(4,4.275,-69,-66,1.075,.475,'navy');
 inlay(-.4375,4,-69,-66,low+.007,teal);
 for(const side of [-1,1]){
  const z=mid+1.5*side,a=z+Math.min(0,.125*side),b=a+.125;
  part(-14,4,a,b,low,top-.3-low,'#144250:9');
  part(-14,0,a,b,top,1,'walnut');
  inlay(-14,0,a,b,top+1.006,'brass');
  const edge=z-.012*side;
  // Recessed line of light slopes with the stair, then levels off at
  // the landing. Only the trim is decorative, never the supporting wall.
  const band=(l,r,h,H,c,w)=>g.quad([l,h,edge],[r,H,edge],[r,H+w,edge],[l,h+w,edge],c);
  for(const [h,c,w] of [[.87,'brass',.08],[.8,'light',.033]]){
   band(-14,0,top+h,low+h,c,w);
   band(0,4,low+h,low+h,c,w);
  }
  // Short tapered lamps sit in bronze reveals on the stair bulkheads.
  // Leave an unbroken sightline to the observation pane at the foot.
  for(let j=0;j<5;j++){
   const x=-10.5+3.5*j,h=low+1.77+Math.max(0,-x/14)*(top-low);
   for(const [r,t,c,d] of [[.138,.44,'brass',.014],[.083,.35,'light',.029]]){
    const face=edge-side*d;
    g.quad([x-r,h-t,face],[x+r,h-t,face],[x+r*.6,h+t,face],[x-r*.6,h+t,face],c);
   }
  }
 }
 part(0,.125,-69.125,-65.875,top,1,'walnut');
 inlay(0,.125,-69.125,-65.875,top+1.006,'brass');
 for(let k=0;k<31;k++){
  const x=-14+k*.4375,y=Math.round((top+(low-top)*(k+1)/32)*80)/80;
  part(x,x+.4375,-69,-66,y-.2,.2,'oak',9,'Lounge stairs');
  inlay(x,x+.4375,-68.53,-66.47,y+.006,teal);
  const tip=x+.4415,finish=k%4===3?'light':'brass';
  inlay(x+.385,x+.425,-68.9,-66.1,y+.011,finish);
  g.quad([tip,y-.018,-68.9],[tip,y-.018,-66.1],[tip,y-.049,-66.1],[tip,y-.049,-68.9],finish);
 }
}

// Both flights meet the same landing. Close only the opposite end,
// where stepping into either lane would drop an entire storey.
export function musicGuards(g,solid){
 for(let i=1;i<levels.length-1;i++){
  const x=i%2?2.1:-14.1,y=levels[i],h=y+1.03;
  if(solid)solid(x,y+.5125,-36,.2,1.025,6.4,11,'Music stair guard');
  else{
   g.box(x,y+.5125,-36,.2,1.025,6.4,'ivory',0,0,0,0);
   g.quad([x-.1,h,-39.2],[x+.1,h,-39.2],[x+.1,h,-32.8],[x-.1,h,-32.8],'brass');
  }
 }
}

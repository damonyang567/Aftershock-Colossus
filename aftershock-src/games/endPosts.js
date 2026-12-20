// Both ends of the King Street elevated are stub tracks. Build inward
// from each pier so every fastener belongs to the last cuttable span.
// The twin rams and the rubber head share the coupler axis at 8.975 m.
import {pen} from '../solid/kit.js';
export function endPosts(x,railZ,east){
 const d=pen(east?x+10:x,0,railZ,east?2:0);
 const iron=29,zinc=36,rust=30,green=35,rubber=37,red=32,ivory=41;
 for(const side of [-1,1]){
  const z=side*.7625;
  // Bolted shoes, reaction posts and two exposed chrome rods.
  d(.2,8.2625,z-.175,2.725,8.3875,z+.175,iron);
  d(.3,8.3875,z-.15,1.2125,8.4875,z+.15,rust);
  d(.3625,8.4875,z-.1375,.675,9.2875,z+.1375,green);
  d(.675,8.8125,z-.15,1.6,9.1375,z+.15,red);
  d(1.6,8.775,z-.175,1.7,9.175,z+.175,iron);
  d(1.7,8.8875,z-.0875,2.2375,9.0625,z+.0875,zinc);
  d(2.2375,8.825,z-.15,2.3125,9.125,z+.15,iron);
  d(.3,9.2875,z-.1625,.725,9.3375,z+.1625,rust);
  // Signal bridge on the last pair of ties. Three leaves per
  // column make a channel, open to the walkway.
  const a=1.55*side;
  d(.1625,8.025,a-.175,1.05,8.125,a+.175,iron);
  d(.4125,8.125,a-.0375,.725,12.3875,a+.0375,green);
  for(const u of [.375,.7625])d(u-.0375,8.125,a-.1375,u+.0375,12.3875,a+.1375,green);
  d(.3,12.3875,a-.1875,.8375,12.4875,a+.1875,zinc);
  // Hooded red markers and a pale bezel on each backplate.
  const h=side*1.0125;
  d(.475,12.0625,h-.05,.6375,12.4875,h+.05,iron);
  d(.3,11.425,h-.2625,.775,12.0625,h+.2625,iron);
  d(.775,11.5,h-.2125,.8375,11.95,h+.2125,rubber);
  d(.8375,11.5375,h-.175,.875,11.9125,h+.175,ivory);
  d(.875,11.55,h-.1625,.9125,11.9,h+.1625,iron);
  // One sealed lens behind a circular stop, so a chipped marker
  // does not shed individual pieces of the Fresnel pattern.
  d(.9125,11.5625,h-.1625,.95,11.8875,h+.1625,52);
  for(const dz of [-.1875,.1875])for(const y of [11.525,11.925]){
   d(.8375,y-.0125,h+dz-.0125,.8625,y+.0125,h+dz+.0125,rust);
  }
  d(.775,12,h-.3,1.1375,12.05,h+.3,green);
 }
 // Box girder with projecting flanges, separate registration bands and
 // a projecting central rubber head. No two painted faces coincide.
 d(.225,12.4875,-1.875,.9,12.5625,1.875,green);
 d(.4375,12.5625,-1.825,.65,13.0125,1.825,green);
 d(.225,13.0125,-1.875,.9,13.1125,1.875,green);
 d(2.3125,8.725,-1.3875,2.6,9.225,1.3875,red);
 d(2.6,8.8,-.3375,2.7625,9.15,.3375,iron);
 d(2.7625,8.8125,-.3125,2.8875,9.1375,.3125,rubber);
 d(.65,12.575,-1.1875,.7,13.,1.1875,iron);
 // A continuous enamel surface carries the lettering. Two pairs
 // of zinc caps keep the fasteners clear of the surrounding girder.
 // Three-cell caps need half-cell centres to sit symmetrically on
 // the enamel, even when the draughting pen turns through 180 degrees.
 for(const z of [-1.11875,1.11875])for(const y of [12.65625,12.91875]){
  d(.7,y-.01875,z-.01875,.725,y+.01875,z+.01875,zinc);
 }
 for(const side of [-1,1]){
  const u=1.55*side;
  for(const y of [8.225,8.45,12.125,12.3125]){
   d(.8,y-.0375,u-.0625,.85,y+.0375,u+.0625,zinc);
  }
  for(const r of [.4625,1.2875])for(const y of [8.8125,9.1375]){
   d(2.6,y-.0375,side*r-.0375,2.65,y+.0375,side*r+.0375,iron);
   d(2.65,y-.025,side*r-.025,2.675,y+.025,side*r+.025,zinc);
  }
  // Steel grease guards and paired clamping studs along each shoe.
  const z=side*.7625;
  d(.725,9.1375,z-.15,1.525,9.2,z+.15,rust);
  for(const x of [.25,1.45,2.575])for(const k of [-1,1]){
   // Keep both edges on the lattice. Half-cell ties used to shift
   // one row of studs a cell sideways when the span was mirrored.
   const v=z+k*.1;
   d(x-.0375,8.3875,v-.0375,x+.0375,8.4375,v+.0375,rust);
  }
 }
 return d;
}

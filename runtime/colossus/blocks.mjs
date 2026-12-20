import {box} from '../../aftershock-src/solid/runs.js';
import {gauges,stock} from '../../aftershock-src/solid/kit.js';
import {THEMES,markWards,crown} from './landmarks.mjs';
import {sequence} from '../../aftershock-src/solid/matter.js';
import {pavement} from './streets.mjs';
import {rooftop} from './roofs.mjs';
import {streetProps,storefront,quayside} from './streetscape.mjs';
import {streetLife} from './streetLife.mjs';
import {park} from './parks.mjs';
import {perimeter} from './perimeter.mjs';
import {MAPS} from './grid.mjs';

// Each outer block uses the same solver as the core. Several floors share
// a set of columns, with individual cuttable floor plates, glazing and brick
// or curtain-wall courses. Only the far silhouette uses scenery records.
const skins=[
  [7,26,25,43],[28,27,6,51],[54,36,33,55],
  [25,7,27,28],[20,28,7,51],[33,36,51,34],
  [26,7,25,27],[27,28,51,36],[35,33,20,51]
];
const towers=[7,12,19,6,5,14,7,11,16];

function tower(s,lot,r,index){
  const {zone,depth,twin,pair}=lot;
  const max=towers[zone],style=Math.floor(r()*4),theme=THEMES[zone];
  const skin=lot.signature?theme.wall:skins[zone][style];
  const steel=[33,35,36,54,55].includes(skin);
  const high=pair||(!lot.waterfront&&!twin&&index%9===1);
  const floors=lot.waterfront?2+Math.floor(3*r()):pair?10+zone%5+(lot.cx%128>0?2:0):high?Math.min(23,max+3):
    2+Math.floor((twin?.52:.98)*max*r()**1.37);
  const x=lot.cx+(r()-.5)*1.8,z=lot.cz+(r()-.5)*1.6;
  const w0=lot.waterfront?5.1+.47*r():7.3+2.45*r(),d0=Math.min(depth/2-6.4,7.2+5.7*r());
  const f=s.frame('Sector '+s.gridPlan.sectors[zone].code+' / '+(pair?'Spire ':'Block ')+(index+1));
  f.x=x;f.z=z;f.extended=true;f.district=zone;f.floors=floors;
  f.theme=zone;f.landmark=lot.signature?theme.name:null;
  const put=(kind,runs,seat,options={})=>{
    const part=s.add(kind,gauges(runs,kind),f,seat,{bay:0,...options});
    part.extended=true;
    return part;
  };
  const floorHeight=steel?3.75:3.425;
  const trim=lot.signature?theme.edge:steel?54:style===2?28:51;
  const ledge=steel?.17:.36;
  let y=.15,w=w0,d=d0;
  for(let l=0;l<floors;l++){
    if(floors>=8&&l===Math.floor(floors*.68)){w-=1.02;d-=.88;}
    if(floors>=14&&l===floors-3){w-=.8;d-=1.1;}
    const h=l===0?4.35:floorHeight,top=y+h,soffit=top-.25;
    const column=Math.min(1.34,Math.max(high?.88:.68,Math.sqrt(w0*d0*floors/1400)));
    for(const a of [-1,1])for(const b of [-1,1]){
      const u=x+a*(w-.37-column*.5),v=z+b*(d-.37-column*.5),p=column*.5;
      put('post',[box(u-p,y,v-p,u+p,soffit,v+p,6)],l,{strength:1.6e7});
    }
    // Individual decks leave a hole where the player's limbs actually hit.
    put('slab',[box(x-w-ledge,soffit,z-d-ledge,x+w+ledge,top,z+d+ledge,l===floors-1?43:trim)],l+1);
    const sill=l===0?.37:steel?.55:1.07;
    const cap=steel?.15:.34;
    const panes=[],cornice=[],mullions=[];
    for(let a=0;a<4;a++){
      const along=a<2,n=a%2?1:-1,half=along?w:d-.24;
      const edge=along?z+n*d:x+n*w;
      const facade=(u,b,v,B,outer,thickness,mat)=>{
        const p=edge+n*outer,q=p-n*thickness,lo=Math.min(p,q),hi=Math.max(p,q);
        return along?box(x+u,b,lo,x+v,B,hi,mat):box(lo,b,z+u,hi,B,z+v,mat);
      };
      cornice.push(facade(-half,y,half,y+sill,0,.225,skin));
      const belt=l===floors-1||l===0||(lot.signature&&l%4===2);
      cornice.push(facade(-half,soffit-cap,half,soffit,0,.225,belt?theme.accent:skin));
      if(lot.signature){
        // Vertical pilasters terminate at each slab and move with their
        // storey if the lower columns fail.
        for(const sign of [-1,1]){
          const u=sign*(half-.49);
          mullions.push(facade(u-.225,y,u+.225,soffit,.253,.218,theme.accent));
          if(l%2===0)mullions.push(facade(u-.136,soffit-.84,u+.136,soffit-.32,.317,.064,theme.night));
        }
      }
      // Ground-level shop fronts are divided by real piers. Window tint and
      // reflections follow the underlying map's daylight and weather.
      panes.push(facade(-half,y+sill,half,soffit-cap,-.077,.0625,(style+l)%3?47:10));
      const bays=Math.max(3,Math.floor(2*half/(steel?3.4:4.1)));
      for(let j=0;j<=bays;j++){
        const u=-half+2*half*j/bays;
        const v=(j===0||j===bays)?.195:steel?.077:.24;
        mullions.push(facade(u-v,y+sill,u+v,soffit-cap,.105,.163,steel?trim:skin));
      }
    }
    put('wall',cornice,l);
    if(l>0){
      // A cuttable lift core and partitions break long sight lines through
      // the glazing. The upper setbacks retain their internal shaft.
      const core=[box(x-2.1,y,z-1.5,x+2.1,soffit,z-1.32,20),
        box(x-2.1,y,z-1.32,x-1.88,soffit,z+1.5,27),
        box(x+1.88,y,z-1.32,x+2.1,soffit,z+1.5,27)];
      if(!steel)core.push(box(x-.1,y,z+1.5,x+.1,soffit,z+d-.36,12));
      put('wall',core,l);
    }
    put('wall',mullions,l);
    put('sash',panes.slice(0,2),l);
    put('sash',panes.slice(2),l);
    if(l===0){
      storefront(put,lot,index,x,z,w,d);
      const band=[32,33,35,38,60,63][index%6];
      const canopy=[box(x-w-.22,y+3.13,z+d+.17,x+w+.22,y+3.33,z+d+1.31,band),
        box(x-w-.22,y+2.75,z+d+1.22,x+w+.22,y+3.13,z+d+1.31,band)];
      for(let j=-2;j<=2;j++)canopy.push(box(x+j*1.17-.38,y+2.84,z+d+1.31,x+j*1.17+.38,y+3.05,z+d+1.36,41));
      put('awning',canopy,l);
    }
    y=top;
  }
  const roof=[box(x-w,y,z-d,x-w+.21,y+.73,z+d,skin),box(x+w-.21,y,z-d,x+w,y+.73,z+d,skin),
    box(x-w+.21,y,z-d,x+w-.21,y+.73,z-d+.22,skin),box(x-w+.21,y,z+d-.22,x+w-.21,y+.73,z+d,skin)];
  if(lot.signature){
    const cap=roof.slice(0,4),topping=stock(crown(lot,x,y,z,w,d),cap);
    const roofNode=put('roof',cap.concat(topping),floors);
    roofNode.signature=lot.zone;
    s.landmarks.push({zone,x,z,y,peak:roofNode.bounds[4]/80,name:f.landmark,frame:f,roof:roofNode});
  }else{
    const pad=high&&(zone===2||zone===8)&&!s.landingZones.has(zone);
    if(pad)s.landingZones.add(zone);
    const art=rooftop(lot,x,y,z,w,d,high,skin,roof,pad);
    const top=put('roof',art.runs,floors);
    top.roofStyle=art.type;top.turn=art.turn;
  }
  f.recompute();
  // Select a column grade for each storey of the new building under its
  // own dead load. Do this once only. Cut posts keep their reduced area.
  for(const level of f.levels){
    const factor=Math.max(1,...level.posts.map(p=>p.ratio/.70));
    if(factor>1)for(const p of level.posts)p.strength*=factor;
  }
  f.recompute();
  return f;
}
export function expandDistrict(site,map){
  const plan=MAPS[map];
  if(!plan||site.gridPlan)return site;
  site.gridPlan=plan;
  site.originalPlayArea=site.playArea.slice();
  site.centralCount=site.nodes.length;
  site.playArea=[plan.bounds[0],-18,plan.bounds[2],plan.bounds[1],112,plan.bounds[3]];
  site.far=perimeter(map);
  const lots=pavement(site,plan);
  const counts=new Array(9).fill(0);
  for(const f of site.frames){
    const base=f.nodes.find(n=>n.kind==='post')||f.nodes[0];
    const z=base?.data.z??0,x=base?.data.x??0;
    f.district=plan.sector(x,z);
    counts[f.district]++;
  }
  site.landmarks=[];site.gardens=[];site.landingZones=new Set();
  site.mapLots=lots.flatMap(p=>[p.cx,p.cz,p.waterfront?6.8:11.8,p.depth*.5-4.2,p.park?1:0]);
  markWards(lots,plan,counts);
  for(const lot of lots){
    const r=sequence(lot.seed||1);
    if(lot.park){park(site,lot,r);continue;}
    const i=counts[lot.zone]++;
    tower(site,lot,r,i);
  }
  for(const lot of lots)streetProps(site,lot);
  if(map===2)quayside(site,plan);
  streetLife(site,lots);
  site.districtCounts=counts;
  return site;
}

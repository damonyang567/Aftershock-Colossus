import {entryFor} from './entry.mjs';
import {openPassage,addEntry} from './entryStock.mjs';
import {finishRooms,openStair} from './roomStock.mjs';
import {Builder} from '../../aftershock-src/solid/frame.js';
import {level} from './elevation.mjs';
import {box,merge} from '../../aftershock-src/solid/runs.js';
import {gauges} from '../../aftershock-src/solid/kit.js';
import {features,primary,flags,gates,historical,tierY,UNIT} from './records.mjs';
import {trees} from './groves.mjs';
import {gateSet,corniceDeck} from './colonnade.mjs';
import {coverRuns} from './ridges.mjs';
import {vestibule,bleacherDeck} from './steps.mjs';
import {streetStock} from './streetStock.mjs';
import {attach} from './population.mjs';
import {MAPS} from '../colossus/grid.mjs';

// The native solver packs coordinates into signed 16-bit 1/80 spans.
// Doubling the metre per unit uniformly on this map leaves >49 units of
// clearance in z, and never changes the core stock format of other maps.
function pavement(s){
  for(let z=-360;z<360;z+=16)for(let x=-224;x<224;x+=16){
    const X=x+16,Z=z+16;
    const material=[];
    for(let i=x;i<X;i+=2)for(let j=z;j<Z;j+=2){
      const y=level(i*2,j*2)*UNIT;
      material.push(box(i,y-1.5,j,i+2,y-.46,j+2,1),
        box(i,y-.46,j,i+2,y-.055,j+2,2),box(i,y-.055,j,i+2,y,j+2,3));
    }
    const n=s.add('road',merge(material),null,0,{pinned:true});
    n.extended=n.paving=true;
  }
}
const px=x=>Math.round(x*40);
function register(s,node,slot,bit){
  if(node){node.extended=true;s.campusParts.push([node,slot,bit,node.data.cells]);}
  return node;
}
function building(s,f){
  const {x,z,levels,style,slot,posts,walls}=f;
  const bars=f.id==='E5'?bleacherDeck(f):corniceDeck(f);
  const frame=s.frame(f.id+' · '+f.name),zone=s.gridPlan.sector(x,z);
  frame.x=x*UNIT;frame.z=z*UNIT;frame.extended=true;
  frame.floors=f.floors;frame.district=zone;frame.feature=f.index;
  s.districtCounts[zone]++;
  const door=entryFor[f.index];
  const add=(k,r,i,bit=0,options={})=>{
    if(door&&k==='wall'&&i===0){
      r=openPassage(door,r);if(!r.length)return null;
    }
    const n=s.add(k,gauges(r,k),frame,i,{bay:0,...options});
    if(n)n.extended=true;
    if(bit)register(s,n,slot+Math.min(i-(k==='slab'?1:0),levels-1),bit);
    return n;
  };
  const red=historical.has(style)||['letters','garden','art','faculty','arena','gym'].includes(style);
  const stock=red?7:style==='town'?25:27;
  const special=gates.has(style);
  let roof;
  for(let j=0;j<levels;j++){
    const low=px(j===0?f.low:f.top+tierY(f,j)),top=px(f.top+tierY(f,j+1));
    const cap=top-(special?10:13);
    const rad=special?9:f.floors>12?19:14;
    const sockets=special?gateSet(f):null;
    if(special&&sockets.cols.length){
      const {cols,angle}=sockets,c=Math.cos(angle),si=Math.sin(angle);
      let i=0;
      for(const [a,b,r] of cols){
        const u=px(x+c*a-si*b),v=px(z+si*a+c*b),d=px(r);
        const post=add('post',[[u-d,low,v-d,u+d,cap,v+d,style==='gate'?20:style==='pavilion'?26:6]],j,0,{strength:1.84e7});
        register(s,post,f.collar+i++,1);
      }
    }else for(let k=0;k<posts.length;k+=2){
      const u=posts[k],v=posts[k+1];
      add('post',[[u-rad,low,v-rad,u+rad,cap,v+rad,6]],j,0,{strength:1.84e7});
    }
    const deck=[],groups=[[],[],[],[]];
    for(let k=0;k<bars.length;k+=4){
      let u=bars[k],v=bars[k+1],U=bars[k+2],V=bars[k+3];
      // The space beneath an open arch stays clear. Its physical crossbeam
      // belongs to this frame just like the roof of an ordinary building.
      deck.push([u,cap,v,U,top,V,special?20:6]);
    }
    const ceiling=add('slab',openStair(f,(j+1)*f.step,deck),j+1,flags.deck);
    if(!special){
      for(let k=0;k<walls.length;k+=5){
        const group=walls[k+4];
        const r=[walls[k],low,walls[k+1],walls[k+2],cap,walls[k+3],stock];
        r[8]=.44;
        groups[group].push(r);
      }
      for(let dir=0;dir<4;dir++){
        if(groups[dir].length)add('wall',groups[dir],j,1<<dir);
        // A narrow, clipped facade can collapse to a single stock row.
        // Its rendering still has to retire with the supporting plate.
        else register(s,ceiling,slot+j,1<<dir);
      }
    }
    if(j===levels-1){
      const surface=coverRuns(f,top,red?35:36,bars);
      roof=add('roof',surface.length>12?merge(surface):surface,levels,flags.roof);
    }
  }
  vestibule(f,add,register,s);
  if(door)addEntry(s,door,frame,register);
  if(primary.includes(f.id))s.landmarks.push({zone,x,z,y:f.top+f.height,peak:f.top+f.height+f.ridge,name:f.name,frame,roof});
  if(['359','109','350','347','259','301','576','335','258','302','583','309','369','277','389','474'].includes(f.id)){
    const front=f.rings[0].filter((_,i)=>i%2);
    s.installations.push({id:frame.nodes[0].id,name:'cafe',side:0,x,z:Math.max(...front)+.21});
    s.installations.push({id:frame.nodes[0].id,name:'station',side:2,x,z:Math.min(...front)-.21});
  }
  frame.recompute();
  for(const l of frame.levels){
    const factor=Math.max(1,...l.posts.map(n=>n.ratio/.68));
    if(factor>1)for(const n of l.posts)n.strength*=factor;
  }
  frame.recompute();
}
export function build(){
  const s=new Builder();
  s.attachCampus=attach;s.grade=level;s.gridPlan=MAPS[103];s.playArea=[-224,-18,-360,224,94,360];
  s.originalPlayArea=s.playArea.slice();s.far=[];s.centralCount=0;
  s.mapLots=[];s.installations=[];s.gardens=[];s.landmarks=[];s.campusParts=[];s.entries=[];
  s.districtCounts=Array(9).fill(0);
  pavement(s);
  for(const f of features)building(s,f);
  for(const p of trees){
    const {x,y,z,h,thick:r}=p;
    const trunk=box((x-r)*UNIT,y*UNIT,(z-r)*UNIT,(x+r)*UNIT,(y+h*.365)*UNIT,(z+r)*UNIT,15);
    const tree=s.add('tree',[trunk],null,0);
    register(s,tree,p.slot,1);
  }
  streetStock(s,register);
  finishRooms(s,register);
  return s.ready();
}
export const map={name:'中山大学南校园',build,walkBounds:[-224,224,-360,360]};

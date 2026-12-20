// Park strips share real road and stem cells with the contact solver.
// Leaves occupy small disjoint volumes with ten native sprays per volume.
import {box} from '../../aftershock-src/solid/runs.js';
import {pen,gauges} from '../../aftershock-src/solid/kit.js';
import {sequence} from '../../aftershock-src/solid/matter.js';
const grass=.1875;

function plant(s,x,z,h,seed,slim){
  const random=sequence(seed), wood=pen(x,grass,z),root=slim?.096:.132;
  const a=2.24+.181*random(),top=Math.max(5.54,h-grass+.61);
  const levels=6;
  const rows=(top-a)/levels;
  wood(-root,0,-root,root,a-.17,root,15);
  wood(-.086,a-.17,-.086,.086,top-.154,.086,15);
  const skew=random()*Math.PI*2;
  const base=slim?42:random()<.44?42:14;
  for(let j=0;j<levels;j++){
    const t=(j+.5)/levels,y=a+j*rows;
    const radius=slim?1.095*(1-.62*t*t):1.33*Math.pow(Math.sin((.12+.84*t)*Math.PI),.58);
    const axis=(j+seed)&1;
    const reach=radius*(.433+.308*random()),thick=Math.min(.048,.074-.046*t);
    for(const d of [-1,1]){
      const start=d<0?-reach:.086,end=d<0?-.086:reach;
      if(axis)wood(start,y,-thick,end,y+.082,thick,15);
      else wood(-thick,y,start,thick,y+.082,end,15);
    }
    // Four cardinal shoots and diagonal pairs. Keep each ring a single
    // layer above the cross branch, even where two crowns are very close.
    const delta=radius*.5;
    const outer=t>.89||slim&&t>.78?1:2;
    for(let u=-outer;u<=outer;u++)for(let v=-outer;v<=outer;v++){
      if(!u&&!v||u*u+v*v>5||Math.abs(u)+Math.abs(v)>2&&random()<.45)continue;
      const angle=Math.atan2(v,u)+.27*Math.sin(skew+7*t)+.34*(random()-.5);
      const width=Math.min(.304,delta*.44),depth=Math.min(.293,delta*.46);
      const btm=y+.088+Math.max(0,rows-.58)*random()*.65;
      const ht=Math.min(y+rows-.011,btm+.513+random()*.295);
      const east=u*delta,north=v*delta;
      const mat=t>.61&&random()<.52?58:random()<.68?base:14;
      const leaf=wood(east-width,btm,north-depth,east+width,ht,north+depth,mat);
      const head=(Math.round(angle*16/Math.PI)&30)+Number(slim),rise=1+Math.floor((1-t)*2.2+random()*1.89);
      leaf[10]=2048+head+32*rise+256*(1+Number(random()>.25));
    }
  }
  const tree=s.add('tree',wood.take());
  tree.extended=true;tree.botany=slim?'spire':'broad';
  return tree;
}
function bench(s,x,z,face){
  const seat=pen(x,grass,z,face);
  for(const u of [-1.015,1.015]){
    for(const k of [-.252,.252])seat(u-.054,0,k-.045,u+.054,.408,k+.045,11);
    seat(u-.054,.408,-.296,u+.054,.468,.296,11);
    seat(u-.043,.468,-.349,u+.043,.96,-.269,11);
  }
  for(let j=0;j<4;j++){
    const k=j*.135-.257;
    seat(-1.19,.468,k,1.19,.547,k+.117,9);
  }
  for(let j=0;j<2;j++){
    const y=.668+.162*j;
    seat(-1.19,y,-.269,1.19,y+.135,-.197,9);
  }
  const n=s.add('prop',gauges(seat.take(),'prop'));
  n.extended=true;n.parkBench=true;return n;
}
export function park(s,lot,r){
  const {cx:x,cz:z,depth,seed,waterfront}=lot,n=depth>=40?3:2;
  const row={x,z,zone:lot.zone,trees:[],benches:[],waterfront:!!waterfront};
  const v=depth*.5-6;
  const path=s.add('road',[box(x-1.32,grass,z-v,x+1.32,.225,z+v,28)],null,0,{pinned:true});
  path.parkPath=path.extended=true;row.path=path.id;
  for(const side of [-1,1]){
    row.benches.push(bench(s,x+side*2.288,z,side<0?1:3).id);
    for(let j=0;j<n;j++){
      const off=(waterfront?4.16:6.18)+.93*r();
      const h=4.31+3.39*r(),slim=waterfront||((seed>>>9)+j)%4===1;
      const t=plant(s,x+side*off,z+(j-(n-1)*.5)*9,h,seed^(j*37159+side*7138),slim);
      row.trees.push(t.id);
    }
  }
  s.gardens.push(row);
}

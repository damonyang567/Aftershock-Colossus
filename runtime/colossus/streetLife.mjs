// Keep small street installations independent from adjacent frames. A stand
// can be crushed without felling the tower, and all its posts are real spans.
import {pen,stock,gauges,letters} from '../../aftershock-src/solid/kit.js';
import {U} from '../../aftershock-src/solid/runs.js';
const palette=[31,33,62,60,35,32,26,38,55];
const flower=[52,38,41,23,39,62,32];
const curb=[[-2.4,-.91],[2.4,.91]];
const nodeNames=['station','market','cafe','planter','freight','news'];
function station(d,ink){
  // Glazed shelter, a timber bench, route board and a luminous top rail.
  for(const j of [-2.06,2.06]){
    d(j-.081,0,-.62,j+.081,2.63,-.46,11);
    d(j-.081,0,.47,j+.081,2.63,.63,11);
    d(j-.032,.42,-.46,j+.032,2.28,.47,10);
  }
  d(-1.979,.32,-.596,1.979,2.37,-.534,47);
  d(-2.27,2.63,-.79,2.27,2.78,.87,ink);
  d(-2.19,2.37,.57,2.19,2.63,.655,ink);
  d(-1.83,2.54,.24,1.83,2.63,.32,50);
  d(-1.65,.39,-.38,.82,.49,.09,9);
  d(-1.65,.54,-.48,.82,.88,-.38,9);
  for(const x of [-1.41,.56])d(x-.06,0,-.38,x+.06,.72,-.045,11);
  d(1.008,.387,-.463,1.89,2.285,-.307,11);
  d(1.093,.548,-.307,1.805,2.179,-.27,57);
  d(1.093,1.69,-.27,1.805,2.179,-.22,ink);
  for(let k=0;k<3;k++)d(1.14,.8+k*.24,-.27,1.68, .835+k*.24,-.22,k===2?32:33);
  d(-2.,1.13,-.534,.9,1.22,-.48,ink);
}
function market(d,ink,seed){
  // A low produce counter under a striped, stepped linen awning.
  for(const x of [-1.7,1.7])for(const z of [-.46,.455]){
    d(x-.04,0,z-.04,x+.04,2.46,z+.04,8);
  }
  d(-1.68,.165,-.46,1.68,.835,.45,8);
  d(-1.83,.835,-.53,1.83,.928,.58,9);
  for(let j=0;j<5;j++){
    const x=(j-2)*.665;
    d(x-.306,.928,-.12,x+.306,1.048,.546,25);
    d(x-.263,1.048,-.075,x+.266,1.22,.5,[38,31,58,60,63][(j+seed)%5]);
    d(x-.197,1.22,.125,x+.169,1.294,.413,[38,31,58,60,63][(j+seed)%5]);
  }
  for(let j=0;j<9;j++){
    const x=(j-4.5)*.45,color=j%2?39:ink;
    d(x,2.46,-.74,x+.45,2.56,.42,color);
    d(x,2.36,.42,x+.45,2.48,.86,color);
    d(x,2.09,.76,x+.45,2.36,.86,color);
  }
  d(-1.94,2.33,.17,1.94,2.46,.278,8);
  for(const j of [-1.25,1.25])d(j-.085,2.17,.175,j+.085,2.33,.267,18);
}
function cafe(d,ink){
  // Street furniture under two octagonal parasols.
  for(const x of [-1.12,1.12]){
    d(x-.215,0,-.215,x+.215,.16,.215,43);
    d(x-.04,.16,-.04,x+.04,2.59,.04,54);
    d(x-.445,.71,-.415,x+.445,.808,.415,9);
    for(const s of [-1,1]){
      const p=x+s*.678;
      d(p-.13,0,-.13,p+.13,.423,.13,29);
      d(p-.147,.423,-.156,p+.147,.498,.156,8);
    }
    d(x-.97,2.06,-.47,x+.97,2.16,.47,ink);
    for(const s of [-1,1]){
      const a=s*.64;
      d(x-.666,2.06,a-.17,x+.666,2.16,a+.17,39);
    }
    d(x-.69,2.16,-.62,x+.69,2.267,.62,ink);
    d(x-.42,2.267,-.41,x+.42,2.367,.41,39);
    d(x-.18,2.367,-.18,x+.18,2.48,.18,ink);
  }
}
function planter(d,ink,seed){
  // Bench and hedgerow, small clusters rather than rows of identical trees.
  d(-2,0,-.62,2,.436,.137,20);
  d(-1.94,.436,-.56,1.94,.493,.077,2);
  for(let j=0;j<6;j++){
    const x=(j-2.5)*.622,h=.86+.092*((seed+j*5)%4);
    d(x-.316,.493,-.55,x+.316,h,.087,j&1?58:14);
    d(x-.234,h,-.45,x+.157,h+.131,-.011,flower[(j+seed)%flower.length]);
  }
  d(-1.81,.352,.137,1.81,.455,.605,9);
  for(const x of [-1.44,1.44])d(x-.075,0,.255,x+.075,.352,.485,11);
}
function freight(d,ink){
  d(-2.05,.062,-.791,2.05,2.04,.75,ink);
  for(const x of [-2.07,2.07]){
    d(x-.061,0,-.83,x+.061,2.145,.82,11);
  }
  for(const y of [0,2.01])d(-2.08,y,-.83,2.08,y+.12,.82,54);
  for(let j=-6;j<=6;j++)d(.304*j-.05,.14,.74,.304*j+.05,2.01,.819,ink);
  d(-1.72,1.32,.82,-.78,1.744,.85,41);
  d(-1.57,1.422,.85,-.91,1.61,.89,33);
}
function news(d,ink){
  d(-1.77,0,-.79,1.77,2.51,.075,35);
  d(-1.77,0,.076,1.77,.96,.75,ink);
  for(const x of [-1.65,1.65])d(x-.12,.96,.07,x+.12,2.42,.69,35);
  d(-1.85,.96,.075,1.85,1.1,.825,9);
  for(let j=0;j<6;j++){
    const x=(j-2.5)*.491;
    d(x-.21,1.1,.235,x+.21,1.154,.649,57);
    d(x-.17,1.154,.29,x+.17,1.238,.62,j%2?57:45);
  }
  d(-1.93,2.42,-.87,1.93,2.63,.864,ink);
  d(-1.79,2.63,.652,1.79,3.36,.795,29);
  d(-1.35,2.34,.36,1.35,2.42,.473,18);
  letters(d,'NEWS',0,2.707,.795,.081,18,1,.045);
}
const styles=[station,market,cafe,planter,freight,news];
const matches=[
  [4,4,0,5],[0,1,0,3],[5,0,2,2],[3,3,1,2],[0,3,2,1],
  [1,1,5,0],[5,1,1,3],[2,0,5,2],[3,0,2,3],
];
export function streetLife(site,lots){
  // 12 m bins narrow the list before the exact solid overlap check.
  const bins=new Map(),cell=x=>Math.floor(x/(12*U)),added=[];
  function each(bounds,fn){
    for(let z=cell(bounds[2]);z<=cell(bounds[5]);z++)for(let x=cell(bounds[0]);x<=cell(bounds[3]);x++)fn(x+z*256);
  }
  function index(n){
    if(n.kind==='road'||n.bounds[1]>4*U||n.bounds[4]<.15*U)return;
    each(n.bounds,k=>{if(!bins.has(k))bins.set(k,[]);bins.get(k).push(n);});
  }
  for(const n of site.nodes)index(n);
  function clear(x,z,y){
    const a=[x+curb[0][0],y,z+curb[0][1],x+curb[1][0],y+3.5,z+curb[1][1]].map(v=>Math.round(v*U));
    const touch=b=>b[3]>a[0]&&b[0]<a[3]&&b[4]>a[1]&&b[1]<a[4]&&b[5]>a[2]&&b[2]<a[5];
    let clean=true;
    each(a,k=>{
      if(!clean)return;
      for(const n of bins.get(k)||[])if(touch(n.bounds)&&n.peek().some(touch)){clean=false;return;}
    });
    return clean;
  }
  function place(lot,x,z,side,style){
    const y=lot.park?.1875:.15;
    if(!clear(x,z,y))return false;
    const d=pen(x,y,z,side),seed=(lot.seed>>>3)&65535;
    const ink=style===4?[31,33,32,35][seed%4]:palette[lot.zone];
    styles[style](d,ink,seed);
    const n=site.add('fixture',stock(gauges(d.take(),'fixture')));
    n.extended=true;n.installation=nodeNames[style];index(n);
    added.push({name:nodeNames[style],x,z,side,zone:lot.zone,id:n.id});
    return true;
  }
  for(const lot of lots){
    const {cx,cz,park,depth,zone,seed,waterfront}=lot;
    if(depth<30||!park&&!lot.signature&&seed%7<2)continue;
    const choice=matches[zone][(seed>>>9)&3];
    const style=park&&choice===4?3:choice;
    const off=waterfront?3.13:5.3;
    const dir=(seed>>>6)&1?-1:1;
    const z=cz-depth*.5+(park?6.34:5.54);
    const first=park?off*dir:0;
    if(!place(lot,cx+first,z,2,style)&&!waterfront)place(lot,cx-off*dir,z,2,style);
    if(park&&!waterfront&&seed%3!==1){
      place(lot,cx-off*dir,2*cz-z,0,(seed&1)?3:2);
    }
  }
  site.installations=added;
}

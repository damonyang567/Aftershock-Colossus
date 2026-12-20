import {axes} from './mesh.mjs';
import {box} from '../../aftershock-src/solid/runs.js';
import {gauges} from '../../aftershock-src/solid/kit.js';
import {fixtures} from './fixtures.mjs';
import {level} from './elevation.mjs';

export function streetStock(s,register){
 for(const prop of fixtures){
   const {x,y,z,a,type,span:w}=prop,at=axes(x,z,a),runs=[];
   const beam=(u,v,W,h,D,m=20,b=0)=>{
     const [X,_,Z]=at(u,0,v);
     const c=Math.abs(Math.cos(a)),s=Math.abs(Math.sin(a));
     const A=(W*c+D*s)*.5,B=(W*s+D*c)*.5;
     const low=b?y+b:Math.min(level(X,Z)-.029,y-.032);
     runs.push(box((X-A)/2,low/2,(Z-B)/2,(X+A)/2,(y+h)/2,(Z+B)/2,m));
   };
   const strip=(span,n,h,d,m=20,b=0,v=0)=>{
     for(let i=0;i<n;i++)beam(span*((i+.5)/n-.5),v,span/n,h,d,m,b);
   };
   switch(type){
    case 'lamp':beam(0,0,.113,w-.18,.113,11);break;
    case 'flood':beam(0,0,.28,15.58,.28,11);break;
    case 'block':beam(0,0,.52,.51,.48,21);break;
    case 'ladder':case 'pennant':beam(0,0,.036,type==='ladder'?.63:1.44,.036,11);break;
    case 'bench':
      for(const t of [-1,1])beam(t*.35*w,0,.137,.39,.33,11);
      strip(w,3,.457,.395,15,.379);strip(w,3,.851,.116,15,.55,-.206);break;
    case 'reeds':beam(0,0,.12,.41,.085,15);break;
    case 'shore':case 'rail':
      strip(w,4,type==='rail'?.115:.237,.29,20);
      if(type==='rail'||prop.data!==1){
        for(const s of [-1,1])beam(s*(w*.5-.18),0,.104,1.04,.104,11);
        strip(w,5,1.05,.068,11,.978);
      }
      break;
    case 'notice':beam(0,0,.12,2.33,.123,11);strip(w,3,2.35,.12,26,1.38);break;
    case 'motto':strip(w,11,1.05,1.47,20);
      for(let i=-4;i<=4;i++)beam(i*1.94,0,.069,6.78,.069,11);
      break;
    case 'goalpost':beam(0,0,.164,3.44,.164,11);beam(-w*1.96,0,.065,3.94,1.54,21,2.97);break;
    case 'net':case 'goal':
      for(const t of [-1,1])beam(0,w*.5*t,.071,type==='net'?1.06:2.44,.071,11);
      if(type==='goal')for(let j=0;j<6;j++)beam(0,w*((j+.5)/6-.5),.085,2.44,w/6,21,2.36);
      break;
    case 'bike':
      for(let i=0;i<6;i++)beam((i-2.5)*.774,0,.14,.82,1.31,11);
      break;
    case 'bin':beam(0,0,.88,.91,.48,11);break;
    default:throw Error('Unregistered campus equipment '+type);
   }
   const n=s.add('fixture',gauges(runs,'fixture'),null,0);
   register(s,n,prop.slot,1);
 }
}

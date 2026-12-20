// End-to-end elevation test. Uses both real street layouts and solver edits.
import assert from 'node:assert/strict';
import {World} from '../aftershock-src/solid/index.js';
import {aftershock} from '../aftershock-src/games/aftershock.js';
import {communityGames} from '../aftershock-src/games/communityGames.js';
import {withColossus} from './colossus/physics.mjs';
import {excavate,roadLevel} from './colossus/terrain.mjs';
import {expandDepth,depthAt,contours} from './colossus/relief.mjs';
import {MAPS} from './colossus/grid.mjs';
import {overview,frameMap,zoomAt,panMap,mapSpot} from './colossus/atlasView.mjs';
let n=0;
function test(label,ok,details={}){
 assert.ok(ok,label+' '+JSON.stringify(details));n++;console.log('[PASS]',label,JSON.stringify(details));
}
function probe(game){
 const map=MAPS[game.id],world=new World(withColossus(game)),q=world.state.colossus;
 const [x,,z]=map.entry;
 const data=()=>q.atlas.snapshot().relief;
 const snap=()=>{const s=data();return {...s,depth:expandDepth(s)};};
 const stamp=o=>excavate(world.solver,q.roads,{x,z,...o});
 const title=map.name+' / ';
 test(title+'intact district sends no elevation data',data()===null);
 stamp({rx:72,depth:14.8,blast:true});
 const a=snap(),first=Buffer.from(a.data);
 test(title+'one main crater below 10 KiB',a.data.byteLength<10240&&a.maximum>=140,{bytes:a.data.byteLength,maxMetres:a.maximum/10});
 let error=0,count=0,worst=null;
 function compare(s,step){
   for(let j=0;j<s.h;j+=step)for(let i=0;i<s.w;i+=step){
     const x=map.bounds[0]+2*i+1,z=map.bounds[2]+2*j+1;
     const level=depthAt(s,map,x,z);if(!level)continue;
     const solid=roadLevel(q.roads,x,z);count++;
     if(Math.abs(level+solid)>error){error=Math.abs(level+solid);worst={x,z,solid,level};}
   }
 }
 compare(a,2);
 test(title+'samples agree with actual pavement',count>780&&error<.051,{count,error,worst});
 const centre=depthAt(a,map,x,z);
 stamp({rx:6.7,rz:8.3,yaw:1.121,heavy:true,depth:3.7,level:-14.52,side:-1});
 stamp({x:x+32,z:z-51,rx:2.8,depth:3.2,level:-2.4});
 stamp({x:x-71,z:z-33,rx:3.72,rz:5.78,foot:true,depth:1.85,side:1});
 const b=snap();
 test(title+'repeated heavy impact deepens existing data',b.version>a.version&&b.maximum<=177&&depthAt(b,map,x,z)>centre,{before:centre,after:depthAt(b,map,x,z)});
 test(title+'a held snapshot cannot be mutated by later cuts',first.equals(Buffer.from(a.data))&&data().version===b.version);
 compare(b,2);
 test(title+'overlapping cuts remain within a decimetre',error<.101&&world.stats().diff===0,{count,error,worst,diff:world.stats().diff});
 const lines=contours(b,b.depth);let valid=lines.length>180;
 for(let k=0;k<lines.length;k+=4){
   const size=Math.hypot(lines[k]-lines[k+2],lines[k+1]-lines[k+3]);
   if(!Number.isFinite(size)||size>Math.SQRT2+1e-6)valid=false;
 }
 test(title+'elevation contours cross no open gaps',valid,{segments:lines.length/4});
 let hits=0;
 for(const [w,h] of [[348,341],[474,607],[568,614],[231,311],[922,850]]){
   const f=frameMap(overview(),map,w,h);
   for(const factor of [1.5,3.5,6]){
     const zoom=frameMap(zoomAt(f,factor,w/2,h/2+1),map,w,h);
     const pan=frameMap(panMap(zoom,19,-8),map,w,h);
     for(const v of [zoom,pan]){
       for(const [x,z] of [[0,0],[7,-21],[map.width*.486,3],[11,-map.depth*.473]]){
         const a=mapSpot(v,v.cx+x*v.scale,v.cy+z*v.scale);
         assert.ok(Math.abs(a.x-x)+Math.abs(a.z-z)<1e-8);hits++;
       }
       const end=frameMap(zoomAt(v,1,120,110),map,w,h);
       assert.ok(!end.x&&!end.z&&end.zoom===1);
     }
   }
 }
 test(title+'projection and marker match across viewport sizes',hits===120,{hits});
}
probe(aftershock);probe(communityGames.find(v=>v.id===100));
console.log('Relief checks passed:',n);

// Each game owns a material library. World methods run synchronously
// against their own book, including nested calls into a different game.
// Never modify shared coefficients or leave a caller's rules installed.
import {matter,density,hardness,failure,combustible,fines} from './matter.js';
import {grip,rebound,friction,elasticity} from './contact.js';
export const materials=Object.freeze(matter.map(([name,color,density,resistance,failure,roughness,fuel=0],id)=>
 Object.freeze({id,name,color,density,resistance,failure,roughness,fuel,friction:grip[id],restitution:rebound[id],dust:fines[id]})));
const standard={materials,gravity:9.81,floor:-1.8,scale:1,density,hardness,failure,combustible,fines,friction,elasticity};
export const environment={book:standard};
function value(x,min,max,label){
 if(!Number.isFinite(x)||x<min||x>max)throw new RangeError('Invalid '+label);
}
function material(id,changes){
 const original=materials[id];
 if(!original||id===0||!changes||typeof changes!=='object')throw new TypeError('Invalid material slot');
 for(const key of Object.keys(changes))if(key==='id'||!Object.hasOwn(original,key))throw new TypeError('Unknown material property '+key);
 const a={...original,...changes};
 if(typeof a.name!=='string'||!a.name.length||!Number.isInteger(a.color)||!Number.isInteger(a.fuel))throw new TypeError('Invalid material');
 value(a.color,0,16777215,'colour');
 value(a.fuel,0,2,'fuel');value(a.density,.01,100000,'density');
 value(a.failure,.001,1e6,'failure speed');value(a.resistance,.0001,1e6,'resistance');
 value(a.roughness,0,1,'roughness');value(a.friction,0,10,'friction');
 value(a.restitution,0,1,'restitution');value(a.dust,0,5,'dust');
 return Object.freeze(a);
}
export function conditions(game){
 const {gravity=9.81,floor=-1.8,materials:changes}=game;
 value(gravity,0,200,'gravity');value(floor,-204,408,'floor');
 if(gravity===9.81&&floor===-1.8&&!changes)return standard;
 const q={...standard,gravity,scale:gravity/9.81,floor};
 if(!changes)return q;
 const list=materials.slice(),colors={},roughness={};
 let pairs=false;
 for(const key of Object.keys(changes)){
  const id=Number(key);
  if(!Number.isInteger(id)||String(id)!==key)throw new TypeError('Unknown material '+key);
  const p=list[id]=material(id,changes[key]);
  colors[id]=p.color;roughness[id]=p.roughness;
  if(p.friction!==grip[id]||p.restitution!==rebound[id])pairs=true;
 }
 q.materials=Object.freeze(list);q.colors=colors;q.roughness=roughness;
 q.density=list.map(a=>a.density);q.hardness=list.map(a=>a.resistance);
 q.failure=list.map(a=>a.failure);q.combustible=list.map(a=>a.fuel);q.fines=new Float32Array(list.map(a=>a.dust));
 if(pairs){
  q.friction=new Float64Array(4096);q.elasticity=new Float64Array(4096);
  for(let i=0;i<64;i++)for(let j=0;j<64;j++){
   const a=list[i],b=list[j],k=64*i+j;
   q.friction[k]=Math.sqrt(a.friction*b.friction);
   q.elasticity[k]=Math.max(a.restitution,b.restitution)*.76+Math.min(a.restitution,b.restitution)*.24;
  }
 }
 return q;
}
export function using(book,fn){
 const prior=environment.book;
 if(prior===book)return fn();
 environment.book=book;
 try{return fn();}finally{environment.book=prior;}
}

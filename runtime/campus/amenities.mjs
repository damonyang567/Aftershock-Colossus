// Supplemental freestanding furnishings in actual generated rooms.
// A free-space test protects each threshold and avoids crowding the
// original beds, cupboards, desks or the turn into the central aisle.
import {rect} from './spaces.mjs';
const tau=Math.PI*2;
const homes=new Set(['residence','flat','hotel']),work=new Set(['lodge','office','clinic']);
const near=(a,b,r)=>Math.abs(a.x-b.x)<.5*(a.w+b.w)+r&&Math.abs(a.z-b.z)<.5*(a.d+b.d)+r;
export function extras(f,layer,use,items){
 if(!f.district||!homes.has(use)&&!work.has(use))return;
 const byRoom=layer.rooms.map(()=>[]);
 for(const o of items)byRoom[o.k].push(o);
 for(let k=0;k<layer.rooms.length;k++){
    const r=layer.rooms[k],set=byRoom[k],W=.5*r.w,D=.5*r.d;
    if(r.w*r.d<5.9)continue;
    const reserve=r.door?rect(r,0,-r.side*(D*.48),Math.max(.945,r.door-.071),D*1.076):null;
    const paths=rect(r,0,0,Math.min(r.w-.137,1.53),Math.min(r.d-.22,.942));
    const salt=(f.index*37+31*k)%169;
    function put(tag,u,v,w,h,d,a=0,core=9,margin=.228){
       const turn=a%2!==0,X=turn?d:w,Z=turn?w:d;
       if(Math.abs(u)+X*.5>W-.023||Math.abs(v)+Z*.5>D-.023)return;
       const b=rect(r,u,v,X,Z);
       if(reserve&&near(b,reserve,.09)||near(b,paths,.149))return;
       for(const o of set){
         const gap=o.tag==='desk'?.411:o.tag==='coffee'?.372:margin;
         if(near(o,b,gap))return;
       }
       const theta=(r.spin?Math.PI*.5:0)+a*Math.PI*.5;
       const o={tag,k,...b,width:w,depth:d,height:h,angle:(theta+tau)%tau,core,
          variant:tag==='desk'?-1:1,extra:true,code:salt};
       set.push(o);items.push(o);
       return o;
    }
    function around(tag,w,h,d,core=9,start=0){
       const order=[0,-1,1,2],shift=(start+salt)%4;
       // Default +z faces towards the room. For a narrow office, try
       // the end wall before taking space out of the central corridor.
       for(let side=0;side<4;side++){
          const a=order[(side+shift)%4],span=a%2?D:W;
          if(2*span<w+.139)continue;
          const sign=salt%2?-1:1;
          for(const p of [0,-sign*.71,sign*.71,-sign,sign,-sign*.32,sign*.32]){
             const s=p*(span-w*.5-.149);
             const u=a%2?a*(W-d*.5-.118):s;
             const v=a%2?s:(a===0?-1:1)*(D-d*.5-.118);
             const o=put(tag,u,v,w,h,d,a,core);
             if(o)return o;
          }
       }
    }
    const huge=r.w*r.d>47,regular=r.w*r.d>26,small=r.w*r.d<13,focus=k===0;
    if(homes.has(use)){
       if(use==='hotel'){
          around('nightstand',.574,.659,.517);
          if(regular)around('vanity',1.45,1.643,.597);
          if(huge||focus)around('hallChair',1.15,.886,.731,8);
       }else{
          if(huge){
             // Gather the seats into one physical table bank.
             for(const v of [0,D*.26,-D*.31]){
                if(put('teaSet',-W*.338,v,2.202,1.105,1.683,(salt&1)?1:0,8,.469))break;
             }
          }
          if(!around('writing',regular?1.947:1.41,1.852,.683))around('bookcase',1.158,1.964,.451);
          if(regular)around('console',2.029,1.515,.492);
          if(huge||focus)around('plantpot',.533,1.086,.543,8,1);
          if(set.some(o=>o.tag==='bed')&&set.length<7)around('nightstand',.564,.659,.537);
       }
    }else if(use==='lodge'){
       if(!small&&!around('pigeonholes',1.424,1.922,.449,9,1))around('bookcase',.763,1.923,.413);
       if(!small)around('hallChair',Math.min(2.079,r.w-.749),.903,.631,8);
       if(regular||focus)around('water',.436,1.394,.438,11);
       if(regular)around('console',1.636,1.558,.496);
       if(huge)around('plantpot',.544,1.017,.573,8);
    }else if(use==='clinic'){
       around('clinical',1.483,1.989,.513,11);
       around('trolley',.776,.924,.477,11);
       if(regular)around('screen',1.651,1.834,.452,11);
       if(huge)around('hallChair',1.553,.854,.697,8);
    }else{
       if(regular)around('bookcase',1.636,1.975,.415);
       if(focus||huge)around('copier',.859,1.158,.695,11);
       if(focus||regular&&k%4===0)around('water',.436,1.394,.438,11);
       if(huge&&(focus||k%3===0))around('plantpot',.533,1.221,.553,8);
    }
 }
}
// Building 315 stands alongside the separate open-air pool in the
// reference plan. It has a changing and equipment area in the game.
export function aquatic(r,k,place,seed){
 const W=r.w*.5,D=r.d*.5;
 if(Math.min(W,D)<.84)return false;
 function row(tag,u,v,w,h,d,rot,core=11){
   const a=place(tag,u,v,w,h,d,core,rot%2!==0,1);
   if(a){a.angle=((r.spin?Math.PI/2:0)+Math.PI*.5*rot+tau)%tau;a.extra=true;a.code=seed;}
 }
 const count=Math.max(1,Math.floor((r.w-.32)/2.33)),width=Math.min(2.61,(r.w-.42)/count);
 for(const s of D>1.71?[-1,1]:[-1]){
    for(let i=0;i<count;i++){
       const u=(i-(count-1)*.5)*width;
       const tag=s>0&&i===count-1||k&&i===0?'poolGear':'poolLocker';
       row(tag,u,s*(D-.432),width-.07,2.042,.597,s===1?2:0);
    }
    if(D>3.273)for(let i=0;i<count;i++){
       row('poolBench',(i-(count-1)*.5)*width,s*(D-2.012),width-.39,.454,.536,0,8);
    }
 }
 if(!k&&D>3.014){
    for(const s of [-1,1])row('poolGear',s*(W-.483),0,2.381,2.163,.604,s);
 }
 return true;
}

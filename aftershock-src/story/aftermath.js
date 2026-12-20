// A win belongs to the frame where the objective was proven. Its picture
// belongs to the falling building. Use both clocks so a busy phone can
// finish drawing the collapse even when real time pulls ahead of the solver.
const impacts=['hit','damage','blast','throw','special'];
export function markImpact(q){
 if(impacts.includes(q.obj.kind))q.impactAt=q.activeTime;
}
function scene(s){return s.stats||s.liveStats||{};}
export function watchCollapse(s,q){
 const v=scene(s),now=q.activeTime;
 const kind=q.obj.kind;
 const detonation=kind==='blast',big=detonation||q.obj.test==='trainDown';
 const direct=impacts.includes(kind);
 const recent=q.impactAt!==undefined&&now-q.impactAt<3.4;
 const running=q.mission?.id===1&&kind==='go'&&recent;
 if(!direct&&!running&&!(recent&&v.awake>=3)&&!(kind==='switch'&&v.streams>0))return;
 const minimum=big?3.8:direct?2.65:running?1.95:1.35;
 q.revealStart=now;q.reveal=now+minimum;
 q.tail={tick:v.tick,minimum,stones:v.chunks,mass:v.kg,changed:0,peak:v.awake||0};
}
export function watching(s,q){
 const v=scene(s),r=q.tail,age=q.activeTime-q.revealStart;
 if(!r)return q.activeTime<q.reveal;
 const advanced=(v.tick-r.tick)/60;
 const sim=Number.isFinite(advanced)&&advanced>=0?Math.min(age,advanced):age;
 const awake=v.awake||0;
 // A secondary shear or the weight of masonry starting another fall
 // earns air time of its own. Ignore the last few tumbling glass chips.
 if((v.chunks||0)-(r.stones||0)>=2||(v.kg||0)-(r.mass||0)>900){
  r.changed=sim;r.stones=v.chunks;r.mass=v.kg;
 }
 r.peak=Math.max(r.peak,awake);
 if(q.linger)return true;
 if(age>=12)return false;
 if(age<r.minimum||sim<r.minimum-.12)return true;
 if(sim-r.changed<1.15&&sim<9)return true;
 return awake>Math.max(4,r.peak*.12)&&sim<Math.min(7,r.minimum+2.25);
}

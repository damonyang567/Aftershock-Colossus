import {entries,entryPosition,entryFor,stopped,opening,travelMask,inRunner,nearEntry} from './entry.mjs';
import {level} from './elevation.mjs';
import {flightLanding} from '../colossus/returnWalk.mjs';

export function entryView(f,grid,ground){
 const d=f&&entryFor[f.index];if(!d)return null;
 const hint='步行入口 · 按 Y 开关门';
 const yaw=Math.atan2(-d.nx,-d.nz);
 for(const v of [d.stand,d.stand-28,d.stand-55,d.leaf+48]){
    const [x,z]=entryPosition(d,v);
    const base=level(x,z);
    let at=[x,base+1.75,z];
    if(grid){
      at=flightLanding(grid,[-448,448,-720,720],at,yaw);
      if(ground)at=ground.touchDown(at,at);
      if(!nearEntry(d,...at)||Math.abs(at[1]-base-1.75)>.52||Math.hypot(x-at[0],z-at[2])>.37)continue;
    }
    return [f.name,hint,...at,yaw,-.103,{f,entry:true}];
 }
 return null;
}
export function closest(at,yaw){
 const [x,y,z]=at,u=Math.sin(yaw),v=Math.cos(yaw);
 let best,range=Infinity;
 for(const d of entries){
    if(Math.abs(x-d.cx)>5.2||!nearEntry(d,x,y,z))continue;
    const dx=d.cx-x,dz=d.cz-z,dist=Math.hypot(dx,dz);
    // Two small houses may face one another across the same narrow lane.
    // Prefer the doorway on the sight line, except while standing in one.
    const facing=(dx*u+dz*v)/Math.max(.005,dist);
    const rank=inRunner(d,x,y,z)?dist-30:dist+6.5*(1-facing);
    if(rank<range){range=rank;best=d;}
 }
 return best;
}
export function entryControls({s,c,giant,sheet,showToast}){
 const hint=document.createElement('button');
 hint.id='entryHint';hint.type='button';hint.hidden=true;
 hint.innerHTML='<kbd>Y</kbd><b></b><span></span>';
 const key=hint.querySelector('kbd'),what=hint.querySelector('b'),where=hint.querySelector('span');
 document.body.append(hint);
 let last='',safety=-1;
 const ready=()=>!sheet.open&&!c.paused&&!giant.g&&!c.fly&&giant.enabled()&&!s.driving&&!s.onboard&&
   !document.body.classList.contains('guide-open')&&s.status?.campus?.doors;
 function toggle(){
    const codes=ready(),d=codes&&closest(c.at,c.yaw);
    if(!d){showToast('靠近带门牌的步行入口，再按 Y 开门');return;}
    const status=codes[d.f.index];
    if(status&stopped){showToast('门体受损，已停止开合');return;}
    if(status&opening&&inRunner(d,...c.at)){showToast('请先离开门轨再关门');return;}
    giant.useEntrance(d.f.index,!(status&opening));
 }
 hint.addEventListener('click',()=>{hint.blur();toggle()});
 giant.showEntrance=()=>{
    const codes=ready(),d=codes&&closest(c.at,c.yaw);
    if(!d){hint.hidden=true;last='';safety=-1;return;}
    const code=codes[d.f.index],broken=code&stopped,active=code&opening,amount=code&travelMask;
    const guard=inRunner(d,...c.at);
    if(!broken&&!active&&amount&&guard){
       if(safety!==d.f.index){safety=d.f.index;giant.useEntrance(d.f.index,true);}
    }else safety=-1;
    const label=broken?'门体受损':guard&&active?'正在通过':active?'关门':'开门';
    const signature=d.f.index+label;
    if(signature!==last){
       key.hidden=!!broken||!!(guard&&active);what.textContent=label;where.textContent=d.f.name;
       hint.classList.toggle('open',!broken&&!!active);
       hint.classList.toggle('broken',!!broken);
       hint.hidden=false;last=signature;
    }
 };
 window.addEventListener('keydown',e=>{
   if(e.code!=='KeyY'||e.ctrlKey||e.altKey||e.metaKey||e.isComposing||!ready()||e.target?.matches?.('input,textarea,select'))return;
   e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)toggle();
 },true);
}

import {PRINTS} from './imprint.mjs';
import {brokenEdge,addDust,DUST_TICKS} from './collapseDust.mjs';
import {PANEL_LIFE} from './facade.mjs';
// Only the worker creates these records. Material damage and dust follow
// actual removed solids, not a guess made from the current camera image.
export class ImpactField {
  constructor(){
    this.scars=[];this.contacts=[];this.prints=[];this.serial=0;
    this.dust=[];this.dustId=0;this.panels=[];
    this.hits={structure:0,landing:0,vehicle:0,explosion:0,metal:0,release:0,floorHit:0};
  }
  release(t,body){addDust(this,t,brokenEdge(body),false);}
  facade(t,choice){
    while(this.panels.length&&this.panels[0].t<=t-PANEL_LIFE)this.panels.shift();
    for(const p of choice)if(p){
      const key=p.glass?'glassPanels':'wallPanels';
      this.hits[key]=(this.hits[key]||0)+1;
      this.panels.push({...p,t});
      if(this.panels.length>2*PANEL_LIFE)this.panels.shift();
    }
  }
  settle(t,b){
    const h=b.hit;
    if(!h||h.fatigue||h.speed<=3.6||b.kg<3200||!b.stack&&!b.part&&!b.hinge)return;
    const strength=Math.min(1.36,Math.sqrt(b.kg)*h.speed*.00054);
    if(strength<.33)return;
    addDust(this,t,{x:h.x,y:h.y,z:h.z,rx:.43,rz:.43,strength},true);
  }
  crater(t,p){
    this.prints=this.prints.filter(a=>Math.hypot(a.x-p.x,a.z-p.z)>p.rx*.9);
    this.scars=this.scars.filter(a=>Math.hypot(a.x-p.x,a.z-p.z)>a.r*.09||p.rx<a.r*.9);
    this.scars.unshift({x:p.x,z:p.z,r:p.rx,t});
    if(this.scars.length>8)this.scars.length=8;
  }
  foot(t,p){
    this.prints=this.prints.filter(v=>Math.hypot(p.x-v.x,p.z-v.z)>1.19);
    this.prints.unshift({...p,t});
    if(this.prints.length>PRINTS)this.prints.length=PRINTS;
  }
  burst(t,kind,x,y,z,r,mat=0){
    if(!Number.isFinite(x+y+z+r)||r<.22)return;
    const radius=Math.min(6,r);
    // Merge nearby hits from the same landing. A floor can generate
    // several dozen individual contacts over the next few ticks.
    for(let i=this.contacts.length-1;i>=0;i--){
      const e=this.contacts[i];
      if(t-e.t>8)break;
      if(kind!==e.kind||Math.abs(e.y-y)>4.1)continue;
      if((e.x-x)**2+(e.z-z)**2<Math.max(8,1.9*radius**2)){
        e.r=Math.max(e.r,radius);return;
      }
    }
    this.hits[kind]++;
    this.contacts.push({t,id:++this.serial,kind,x,y,z,r:radius,mat});
    if(this.contacts.length>48)this.contacts.shift();
  }
  snapshot(t,unit=1){
    while(this.contacts.length&&this.contacts[0].t<t-122)this.contacts.shift();
    while(this.dust.length&&this.dust[0].t<=t-DUST_TICKS)this.dust.shift();
    while(this.panels.length&&this.panels[0].t<=t-PANEL_LIFE)this.panels.shift();
    const metres=p=>{
      const out={...p,x:p.x/unit,y:p.y/unit,z:p.z/unit};
      for(const v of ['r','rx','rz'])if(v in p)out[v]=p[v]/unit;
      return out;
    };
    return {tick:t,pressure:this.pressure,panels:this.panels.slice(),scars:this.scars.slice(),prints:this.prints.slice(),contacts:unit===1?this.contacts.slice():this.contacts.map(metres),
      dust:unit===1?this.dust.slice():this.dust.map(metres),hits:{...this.hits}};
  }
}

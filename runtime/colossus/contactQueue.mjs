// Solo giant contacts can arrive while an expensive batch of structural
// work is in flight. Place already-sampled contacts just after the most
// recent *completed session turn*. This is known only inside the worker.
// Never change a charge, blast, ordinary tool, shared room or replay.
import {ACT} from './rig.mjs';
import {Outbox} from '../../aftershock-src/solid/wire.js';

const isMotion=a=>a.tool===ACT.POSE||a.tool===ACT.STEP||a.tool===ACT.RUMBLE;

export class ContactQueue{
  constructor(){this.begin({});}
  begin(d){
    this.active=(d.game===2||d.game===100||d.game===103)&&!d.first&&!d.standby&&!d.resume&&!d.teamCity&&!d.zombies&&!d.speedrun;
    this.gen=d.generation||0;
    this.confirmed=this.frame=this.due=-1;
    this.advanced=0;
  }
  receive(packet){
    if(!this.active||!Number.isSafeInteger(packet.tick))return;
    if(packet.sync||packet.caught){this.confirmed=this.frame=this.due=-1;return;}
    if(packet.boot){this.advanced=0;this.frame=this.due=-1;}
    if(packet.stats||packet.more)this.confirmed=packet.tick;
    if(packet.stats)packet.stats.directContacts=this.advanced;
  }
  schedule(d){
    if(d.boot){this.begin(d);return d;}
    const list=d.actions;
    if(!this.active||this.gen!==(d.generation||0))return d;
    if(d.crew||d.standby){this.active=false;return d;}
    if(!list?.length)return d;
    // A reset, a tool switch, or a batch of historical events is an
    // ordering boundary. Leave the whole batch on its recorded turns.
    if(this.confirmed<0||!list.every(isMotion)||!Number.isSafeInteger(d.tick)||
      list.some((a,i)=>!Number.isSafeInteger(a.tick)||a.tick>d.tick+1||
        a.tick<this.frame||(i>0&&a.tick<list[i-1].tick))){
      for(const a of list){
        if(a.tool===250){this.confirmed=this.frame=this.due=-1;this.advanced=0;}
        if(Number.isSafeInteger(a.tick)){
          this.frame=Math.max(this.frame,a.tick);
          this.due=Math.max(this.due,a.tick);
        }
      }
      return d;
    }
    let changed=false;
    const actions=list.map(a=>{
      const frame=a.tick;
      let tick=frame;
      if(frame>this.confirmed+4){
        tick=Math.min(frame,Math.max(this.confirmed+1,this.due+(frame===this.frame?0:1)));
      }
      this.due=tick;this.frame=frame;
      if(tick===frame)return a;
      changed=true;this.advanced++;
      return {...a,tick};
    });
    return changed?{...d,actions}:d;
  }
}

// Called once on boot of each isolated city worker. Observe the same
// handoff the engine already uses for compact water and transform rows.
// The normal packer retains ownership of all transferable buffers.
export function withContacts(run){
  const queue=new ContactQueue(),pack=Outbox.prototype.pack;
  Outbox.prototype.pack=function(packet,give){
    queue.receive(packet);
    return pack.call(this,packet,give);
  };
  return e=>{
    const data=queue.schedule(e.data);
    return run(data===e.data?e:{data});
  };
}

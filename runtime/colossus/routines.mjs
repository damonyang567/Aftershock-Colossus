// Short errands are bound to real stops, counters and painted crossings.
// The route table is a bounded, reverse sidewalk flood. Only the next
// cell is a preference. The live solver still checks every footfall.
import {U} from '../../aftershock-src/solid/runs.js';
import {PERSON as P,DO} from './peopleState.mjs';
const walkable=k=>k>=2;
const d2=(x,z)=>x*x+z*z;
const facing=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z);
export class Errands {
  constructor(c){
    this.c=c;this.net=c.net;
    this.events={talk:0,market:0,station:0,curb:0,crossed:0,yielded:0,aborted:0};
    this.places=[];this.cars=[];this.paint=new Map();
    this.routes();
    for(const p of c.people){
      p.routine=DO.IDLE;p.trip=null;p.nextTrip=.42+3.4*p.phase;p.meet=null;
      p.arrow=-1;p.cooldown=0;
    }
  }
  routes(){
    const n=this.net,size=n.kind.length,queue=new Int32Array(size);
    const next=this.next=new Int32Array(size).fill(-1),cost=new Uint8Array(size);
    const route=this.route=new Int32Array(size).fill(-1);
    let end=0;
    const seed=destination=>{
      const k=destination.k;
      if(k<0||route[k]!==-1||!walkable(n.kind[k])||!n.links[k])return;
      route[k]=this.places.length;
      this.places.push({...destination,reserved:-1});
      queue[end++]=k;
    };
    const site=this.c.s.site;
    for(const a of site.installations){
      if(!['cafe','market','station','news'].includes(a.name))continue;
      const front=a.side===2?-1:1;
      let nearest=-1,score=100;
      for(const off of [0,-1.72,1.72])for(const gap of [1.61,2.21,2.73]){
        const k=n.index(a.x+off,a.z+front*gap);
        if(!walkable(n.kind[k])||!n.links[k])continue;
        const x=n.X(k),z=n.Z(k);
        if((z-a.z)*front<1.12||Math.abs(x-a.x)>2.67)continue;
        const q=d2(x-a.x,z-a.z-front*1.71);
        if(q<score){score=q;nearest=k;}
      }
      const node=this.c.s.nodes[a.id];
      if(nearest>=0)seed({k:nearest,x:a.x,z:a.z,node,kind:a.name==='station'?DO.BUS:DO.SHOP,stamp:node.stamp});
    }
    // Follow the short stripes of real zebra crossings to both kerbs.
    // Ignore lane dashes and stop bars. No road crossing is invented
    // where there is no paint, no exit or a corner cuts into a wall.
    const ends=new Set();
    for(const a of this.c.s.nodes){
      if(a.kind!=='road')continue;
      for(const r of a.runs){
        if(r[6]!==22)continue;
        const x=(r[3]-r[0])/U,z=(r[5]-r[2])/U;
        if(Math.min(x,z)<.2||Math.min(x,z)>.62||Math.max(x,z)<1.19||Math.max(x,z)>4.56)continue;
        const m=n.index((r[0]+r[3])/(2*U),(r[2]+r[5])/(2*U)),j=x<z?2:0,h=n.delta[j];
        if(n.kind[m]!==1)continue;
        let left=m,right=m;
        while(n.kind[left]===1&&m-left<8*h)left-=h;
        while(n.kind[right]===1&&right-m<8*h)right+=h;
        if(!walkable(n.kind[left])||!walkable(n.kind[right])||right-left<3*h||right-left>8*h)continue;
        let clear=true;
        for(let k=left;k<right;k+=h)if(!(n.links[k]&(1<<j))){clear=false;break;}
        const lane=left+':'+right;
        if(!clear||ends.has(lane))continue;
        for(let k=left;k<=right;k+=h)this.paint.set(k,h);
        ends.add(lane);
        for(const [k,goal,hop] of [[left,right,h],[right,left,-h]]){
          seed({k,x:n.X(goal),z:n.Z(goal),kind:DO.LOOK,goal,hop});
        }
      }
    }
    for(let i=0;i<end;i++){
      const k=queue[i];if(cost[k]>=11)continue;
      for(let j=0;j<8;j++){
        if(!(n.links[k]&(1<<j)))continue;
        const v=k+n.delta[j];
        if(route[v]>=0||!walkable(n.kind[v])||!n.score[v])continue;
        if(j%2&&(n.kind[k+n.delta[(j+7)%8]]===1||n.kind[k+n.delta[(j+1)%8]]===1))continue;
        route[v]=route[k];next[v]=k;cost[v]=cost[k]+1;queue[end++]=v;
      }
    }
    this.crossings=ends.size;
  }
  release(p,interrupted=false){
    if(p.trip){
      if(p.trip.reserved===p.id)p.trip.reserved=-1;
      if(interrupted)this.events.aborted++;
      p.trip=null;p.goal=-1;
    }
    p.meet=null;p.routine=DO.IDLE;p.arrow=-1;p.crossing=false;
    p.nextTrip=this.c.time+8+p.phase*17;
  }
  talk(p,first=false){
    if(p.state!==P.WALK||p.trip||p.cooldown>this.c.time)return false;
    const c=this.c,n=this.net;
    if(!walkable(n.kind[n.index(p.x,p.z)]))return false;
    let person=null,max=first?3.12:2.22;
    c.nearby(p.x,p.z,max,o=>{
      if(o===p||o.state!==P.WALK||o.trip||o.cooldown>c.time||Math.abs(o.y-p.y)>.29)return;
      const dx=o.x-p.x,dz=o.z-p.z,l=Math.hypot(dx,dz);
      if(l<1.07||l>max||!walkable(n.kind[n.index(o.x,o.z)]))return;
      if(!walkable(n.kind[n.index(p.x+dx*.5,p.z+dz*.5)]))return;
      if(c.field.ray(p.x,p.y+1.2,p.z,dx/l,0,dz/l,l))return;
      person=o;max=l;
    });
    if(!person)return false;
    const duration=2.48+1.79*p.phase;
    for(const [who,other] of [[p,person],[person,p]]){
      who.routine=DO.CHAT;who.meet=other;
      who.attention=facing(who,other);who.goal=-1;who.run=who.speed=0;
      who.waitAt=c.time+duration+10+who.phase*12;
      who.cooldown=c.time+duration+22;
      c.set(who,P.WAIT,duration);
    }
    this.events.talk++;return true;
  }
  start(){
    for(const p of this.c.people){
      if(this.events.talk>=Math.ceil(this.c.people.length/24))break;
      if(p.id<10||p.id%4===0)this.talk(p,true);
    }
  }
  // Test both trajectories over the time needed to reach the far curb.
  // An idling car beside the crossing is fine. One covering it is not.
  clear(p,t){
    const d=Math.hypot(t.x-p.x,t.z-p.z);
    const speed=Math.max(1.6,p.pace*1.22),seconds=d/speed;
    if(seconds<.05)return true;
    for(const b of this.cars){
      const x=b.x-p.x,z=b.z-p.z;
      if(Math.abs(p.y+.97-b.y)>2.2)continue;
      const vx=b.vx-(t.x-p.x)/seconds,vz=b.vz-(t.z-p.z)/seconds;
      const time=Math.min(seconds,Math.max(0,-(x*vx+z*vz)/Math.max(.01,d2(vx,vz))));
      if(d2(x+time*vx,z+time*vz)<6.76)return false;
    }
    return true;
  }
  valid(p){
    const t=p.trip;
    if(t?.node&&(t.node.loose||t.node.stamp!==t.stamp))return false;
    if(p.meet&&(p.meet.state!==P.WAIT||p.meet.meet!==p))return false;
    return !t||this.c.time<p.timeout;
  }
  wait(p){
    const t=p.trip,now=this.c.time;
    if(!this.valid(p)){this.release(p,true);return false;}
    if(p.meet)p.attention=facing(p,p.meet);
    if(t?.kind===DO.LOOK){
      const forward=facing(p,t);
      p.attention=forward+.87*Math.sin((now-p.started)*5.4);
      if(now>=p.until){
        if(!this.clear(p,t)){this.events.yielded++;p.until=now+.43;return true;}
        p.crossing=true;p.routine=DO.IDLE;p.attention=forward;p.heading=forward;p.goal=-1;
        return false;
      }
    }
    if(now<p.until)return true;
    if(p.routine!==DO.IDLE)this.release(p);
    return false;
  }
  update(p){
    const net=this.net,c=this.c,now=c.time,k=net.index(p.x,p.z);
    p.arrow=-1;
    if(p.meet){p.meet=null;p.routine=DO.IDLE;}
    if(p.trip&&!this.valid(p))this.release(p,true);
    if(!p.trip&&now>=p.nextTrip&&walkable(net.kind[k])){
      p.nextTrip=now+8.65+6*p.phase;
      const t=this.places[this.route[k]];
      if(!t||t.reserved>=0||t.node?.loose||t.node&&t.node.stamp!==t.stamp||
        (p.id+Math.floor(now/8))%5>=3)return false;
      p.trip=t;t.reserved=p.id;p.timeout=now+24;p.goal=-1;
    }
    const t=p.trip;if(!t)return false;
    if(p.crossing){
      const along=t.hop;
      if(k===t.goal||walkable(net.kind[k])&&k!==t.k){
        if(k===t.goal)this.events.crossed++;
        this.release(p);p.heading=p.yaw;return false;
      }
      if(!this.paint.has(k)){this.release(p,true);return false;}
      p.arrow=k+along;return false;
    }
    if(this.route[k]!==this.route[t.k]){this.release(p,true);return false;}
    if(k!==t.k){p.arrow=this.next[k];return false;}
    if(Math.hypot(net.X(k)-p.x,net.Z(k)-p.z)>.512&&p.goal===k)return false;
    const duration=t.kind===DO.BUS?4.2+4*p.phase:t.kind===DO.LOOK?.68+p.phase*.63:2.34+2.2*p.phase;
    p.goal=-1;p.attention=facing(p,t);p.routine=t.kind;p.run=p.speed=0;
    p.waitAt=now+duration+9+p.phase*12;
    c.set(p,P.WAIT,duration);
    this.events[t.kind===DO.BUS?'station':t.kind===DO.LOOK?'curb':'market']++;
    return true;
  }
  summary(){
    const current=[0,0,0,0,0];
    let trips=0;
    for(const p of this.c.people){if(p.state===P.WAIT)current[p.routine]++;if(p.trip)trips++;}
    return {...this.events,current,trips,crossings:this.crossings,places:this.places.length};
  }
}

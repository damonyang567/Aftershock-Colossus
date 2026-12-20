// Outbreak — Last Light v3, skip.js. The adapter supplies the street
// transform, the session key and the checkpoint's completed fetches.
// A dog folded from the Line 4 post. The recording and its journey home
// never depend on following him. If you turn for the ring he stays here.
// Remember only the next bend, per live game. A miss or a trip straight
// home leaves it for the next try. The two rematches cut opposite ways.
const nextRoute=new WeakMap();
const routes=[
  [[8.2,6.45],[12,8],[17.7,11.5],[20,17],[17.6,21.5]],
  [[8.9,6.25],[13.7,5.15],[15.8,11.95],[26.3,11.85]],
  [[8.9,6.25],[14.1,10.25],[15.5,5.3],[23.2,5.85]]
];
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const yaw=(a,b)=>Math.atan2(b[0]-a[0],b[1]-a[1]);
const clamp=x=>Math.max(0,Math.min(1,x));
const outdoor=(world,p)=>!world.house?.entered?.has(p);
const line=(nav,p,q)=>nav.open(...q)&&nav.visible(p,q);
const taught='SKIP   /   CROUCH FACING A DROP TO CALL HIM';
export function paperDog(g,east,sound){
  const session=g.session||g,lap=nextRoute.get(session)||0;
  const route=g.route&&!g.saved?.joined?g.route(routes[lap]):routes[lap];
  const fromEdi=g.fromEdi||(p=>p);
  let joined=!!g.saved?.joined,used=g.saved?.used??-1;
  let seen=false,place,pose=null,index=0,job,until=0,hold=0,aimed,lesson=false,blocked;
  let lastCall=-Infinity;
  const next=[0,0];
  // A short trail lets a moving player lead Skip round the same open
  // corner they just cleared. Never take a shortcut through cover.
  const trail=[];
  let first=0,count=0;
  function remember(){
    const point=trail[(first+count)&63]??=[0,0];
    point[0]=g.p[0];point[1]=g.p[1];
    if(count===64)first=(first+1)&63;
    else count++;
  }
  function follow(dt){
    if(move(g.p,12.5,dt))return true;
    for(let i=count-1;i>=0;i--){
      const corner=trail[(first+i)&63];
      if(distance(pose.p,corner)<.04)break;
      if(corner[0]===g.p[0]&&corner[1]===g.p[1])continue;
      if(move(corner,12.5,dt)){
        first=(first+i)&63;count-=i;
        return true;
      }
    }
    return false;
  }
  const foot=()=>!g.ride&&!g.stumble&&!g.downTime&&g.health>0&&outdoor(g.world,g.p);
  const solo=()=>g.runStats&&!g.coop&&!g.runStats.coop&&!g.runStats.demo&&!g.bot&&!g.benchmark;
  function cue(name){
    if(name==='call')lastCall=g.time;
    const [x,z]=pose.p,d=distance(g.p,pose.p)||1;
    sound.skip?.(name,name==='send'?0:((x-g.p[0])*Math.cos(g.yaw)-(z-g.p[1])*Math.sin(g.yaw))/d);
  }
  function show(p,mode){
    place=g.world;pose={p:p.slice(),mode,age:0,alpha:1,speed:0,yaw:yaw(p,g.p),y:g.H(...p,p)};
  }
  // Use the same walk grid as the player. Never carry a token straight
  // through a car, a shut gate or a house, even if the player cuts inside.
  function move(q,speed,dt){
    const p=pose.p,d=distance(p,q);
    pose.speed=0;
    if(!line(g.nav,p,q))return false;
    if(d<.001)return true;
    const t=Math.min(1,dt*speed/d);
    // line() checked the destination. Only an intermediate footfall
    // needs a second floor probe.
    next[0]=t===1?q[0]:p[0]+(q[0]-p[0])*t;
    next[1]=t===1?q[1]:p[1]+(q[1]-p[1])*t;
    if((t<1&&!g.nav.open(...next))||!outdoor(g.world,next))return false;
    const y=g.H(...next,next);
    if(!Number.isFinite(y))return false;
    pose.speed=t===1?d/dt:speed;pose.yaw=yaw(p,q);
    p[0]=next[0];p[1]=next[1];pose.y=y;
    return true;
  }
  // One greeting on the lawn, then lead the way to the ring. Use the
  // real walking grid so a car parked across the drive stops him too.
  function greet(){
    // Knock from either side of the cabinet. Skip prefers to answer
    // in sight on the lawn, with room to bound all the way to the ring.
    // The new side gate and the lamp split the clear run to the ring.
    // Keep a choice on both shoulders of the lawn and beyond the box.
    const spots=[[3.2,4.6],[3.4,4.7],[4.2,5.5],[4.55,5.5],[4.9,5.3],
      [5.48,5],[5.48,5.24],[7.6,8.1],[7.7,8.1],[8,8],[8.62,7.7],
      [4,5.5],[4.2,5.6],[4.8,5.3],[5,5.2],[5.2,5]].map(fromEdi);
    const lamp=fromEdi([.205,9.84]),phone=fromEdi([5.5,7.5]);
    let best=Infinity,start;
    for(const p of spots){
      if(!g.nav.open(...p)||distance(p,east.portal)<12.4||!g.nav.visible(p,east.portal))continue;
      const dx=p[0]-g.p[0],dz=p[1]-g.p[1],d=Math.hypot(dx,dz);
      const angle=Math.atan2(dx,-dz)+g.yaw;
      const side=Math.atan2(Math.sin(angle),Math.cos(angle));
      // The narrow lamp by the phone can hide a dog at just the
      // distance where the paw becomes usable. Check its actual centre.
      const misses=(x,z,r)=>{
        const k=clamp(((x-g.p[0])*dx+(z-g.p[1])*dz)/(d*d||1));
        return Math.hypot(g.p[0]+dx*k-x,g.p[1]+dz*k-z)>r;
      };
      const clear=misses(...lamp,.23)&&misses(...phone,.38);
      const score=Math.abs(side+.22)+Math.abs(d-4.15)*.14+(d<=2.6?3:0)+
        (Math.cos(angle)>.9?0:2)+
        (clear?0:4)+(g.nav.visible(g.p,p)?0:.18);
      if(score<best){start=p;best=score}
    }
    start??=spots.find(p=>g.nav.open(...p));
    if(!start)return sound.post?.('take');
    show(start,'celebrate');cue('home');
  }
  function lead(dt){
    pose.alpha=clamp((5-pose.age)*3);
    if(!pose.alpha||!foot())return rest();
    // Finish the returning yip, then beat a sprinting player to the ring.
    if(pose.age<.68)return;
    pose.mode='friend';
    if(distance(pose.p,east.portal)>2.3){
      if(move(east.portal,13.2,dt))return;
    }else if(pose.speed)cue('call');
    pose.speed=0;pose.yaw=yaw(pose.p,g.p);
  }
  function seek(dt){
    if(!pose){
      if(seen||!foot()||!g.nav.open(...route[0]))return;
      seen=true;show(route[0],'wait');cue('call');
      return;
    }
    if(!foot()){pose.speed=0;return}
    const p=pose.p,near=distance(p,g.p);
    if(index>0&&near<=1.95&&line(g.nav,p,g.p)){
      joined=true;g.runStats.skip={fetches:0};
      nextRoute.set(session,lap===1?2:1);
      pose.mode='celebrate';pose.yaw=yaw(p,g.p);pose.speed=0;until=g.time+2.15;
      cue('found');
      g.notice='SKIP IS COMING HOME   /   ONE FETCH PER ROUND\nCROUCH FACING A DROP TO CALL HIM';g.noticeTime=3.2;
      return;
    }
    // On a rematch he springs away as you approach. If you fall behind,
    // sit and let you close the gap before bounding off again.
    if(!index&&(lap||pose.age>.82))index=1;
    const reach=lap&&pose.mode==='wait'?4.7:8.4;
    if(index&&index<route.length&&near<reach&&move(route[index],lap?10.6:5.3,dt)){
      pose.mode='chase';
      if(distance(pose.p,route[index])<.04)index++;
    }else{
      // One directional bark when he stops to wait around a bend.
      if(pose.mode==='chase'&&near>4.7&&near<18&&g.time-lastCall>2.4)cue('call');
      pose.speed=0;pose.mode='wait';pose.yaw=yaw(p,g.p);
    }
  }
  function rest(){
    hold=0;aimed=job=null;pose=null;
  }
  // Once a line is cut, wait for a new position or a fresh crouch.
  // A held touch toggle must never call and dismiss him on a loop.
  function missed(){
    blocked={drop:job,p:g.p.slice()};
    cue('miss');
    rest();
  }
  function arrived(drop){
    if(job!==drop||pose?.mode!=='carry')return;
    const stats=g.runStats.skip??={fetches:g.saved?.fetches||0};
    used=g.wave;stats.fetches++;cue('home');job=null;
    pose.mode='friend';pose.yaw=yaw(pose.p,g.p);pose.speed=0;until=g.time+.65;
  }
  function eligible(drop){
    if(!drop||drop.call||drop.fork||drop.lift||used===g.wave||g.slide||g.jump||
       g.boss?.boss?.signal||g.carillon?.pulse)return false;
    const d=distance(g.p,drop.p);
    return d>3.5&&d<27&&drop.until-g.time>d/6+.5&&
      Math.cos(yaw(g.p,drop.p)-g.yaw-Math.PI)>.9&&
      foot()&&outdoor(g.world,drop.p)&&line(g.nav,g.p,drop.p);
  }
  function fetch(dt){
    const drop=g.windfalls?.drop;
    if(blocked&&(drop!==blocked.drop||distance(blocked.p,g.p)>.75||g.crouch<.3))blocked=null;
    if(job){
      // Collection, expiry and all rewards still belong to windfalls.
      // If an obstacle cuts the return short the token stays on the road.
      if(drop!==job||drop.call||drop.fork||drop.lift||drop.until<=g.time||!foot()){rest();return}
      if(!g.nav.open(...pose.p))return missed();
      if(distance(trail[(first+count-1)&63],g.p)>.5)remember();
      if(pose.mode==='fetch'){
        if(!move(drop.p,13.5,dt))return missed();
        if(distance(pose.p,drop.p)>=.08)return;
        pose.mode='carry';pose.yaw=yaw(pose.p,g.p);cue('tag');
      }else if(!follow(dt))return missed();
      // The tag itself is the first carry sample. Even a short final
      // stride must put the beacon and the real pickup at the same paw.
      drop.p[0]=pose.p[0];drop.p[1]=pose.p[1];drop.y=pose.y;
      return;
    }
    if(pose){
      pose.alpha=clamp((until-g.time)*3);
      if(!pose.alpha||!foot()||distance(g.p,pose.p)>16)rest();
      return;
    }
    // A replaced drop must earn its own deliberate crouch.
    if(aimed!==drop){place=g.world;aimed=drop;hold=0}
    // A glance should leave time to read the crouch instruction. Hide it
    // when the drop leaves play or another timed objective takes over.
    if(g.notice===taught&&(!drop||g.deferLesson))g.noticeTime=0;
    if(blocked||!eligible(drop)){hold=0;return}
    if(!lesson&&!g.deferLesson&&g.noticeTime<=0&&!g.quest?.firstLight&&!g.parade?.race&&!g.rainCheck?.active){
      g.notice=taught;g.noticeTime=2.5;lesson=true;
    }
    // An intentional crouch, not a sprint slide or a passing look.
    if(!(g.crouch>=.6)){hold=0;return}
    hold+=dt;
    if(hold<.18)return;
    hold=0;
    if(g.notice===taught)g.noticeTime=0;
    job=drop;first=count=0;remember();
    show(g.p,'fetch');pose.yaw=yaw(g.p,drop.p);cue('send');
  }
  function update(dt,world,stage){
    if(!solo()||!g.nav?.open||!g.nav.visible||!g.H){rest();return}
    // A partial crouch belongs to the same district and active task as
    // the fetch. Crossing a boundary cannot finish a previous request.
    if(((pose||aimed)&&place!==world)||(aimed&&stage!=='done'))rest();
    if(!(dt>0)||g.state!=='wave'&&g.state!=='break')return;
    if(pose)pose.age+=dt;
    if(!joined){
      if(stage==='off'&&world===east&&pose)lead(dt);
      else if(stage==='tape'&&world===east)seek(dt);
      else if(pose)rest();
    }else if(stage==='done')fetch(dt);
    else if(pose){
      pose.alpha=clamp((until-g.time)*3);
      if(!pose.alpha)rest();
      else pose.yaw=yaw(pose.p,g.p);
    }
  }
  return {update,arrived,greet,
    get atHome(){return !!(solo()&&!g.runStats.rushHour&&g.nav?.open&&g.nav.visible&&g.H&&g.windfalls?.timers&&east?.portal)},
    get delivering(){return job&&pose?.mode},get pose(){return pose},get used(){return used},get joined(){return joined}};
}

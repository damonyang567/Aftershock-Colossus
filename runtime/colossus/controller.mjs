import {ACT,HEIGHT,MAPS,RANGE,clamp,ease,encodePose,legMotion,makeRig,mix,newPose,rotate,sides} from './rig.mjs';
import {metricState,metricGrid,half} from '../campus/metres.mjs';
import {rubbleWalk} from '../campus/rubbleWalk.mjs';
import {headTarget,headFov} from './headView.mjs';
import {humanLanding,flightLanding,walkEye} from './returnWalk.mjs';
import {StreetLens} from './streetLens.mjs';
import {firstFrame} from './birthEye.mjs';
import {birthFrame} from './burstLens.mjs';
import {movingSight} from './movingSight.mjs';
import {skylineFor} from './occlusion.mjs';
import {activeDelta} from './performance.mjs';
import {StepClock} from './stepClock.mjs';
import {FIRE,READY,CONTROL_AT,birthTime,birthRate} from './timing.mjs';
import {createMusic} from './music.mjs';
import {createGridHud} from './gridHud.mjs';
import {createGuide} from './guide.mjs';
import {heavyStep,beginStomp,motor,lockFeet,updateFacing,advanceStride,footHeading,IMPACT} from './footing.mjs';
import {CLOUD_END,elevatedFocus} from './cloudProfile.mjs';
import {soleSupport} from './soleSlope.mjs';
import {streetRadius} from './pressureFront.mjs';
import {formation,syncFormation,formationReport,markRankStep,wideView,COUNT} from './formation.mjs';

const follow=(a,b,k,dt)=>mix(a,b,1-Math.exp(-k*dt));
const $=id=>document.getElementById(id);
const angle=a=>Math.atan2(Math.sin(a),Math.cos(a));
const string=(id,v)=>{const e=$(id);if(e&&e.textContent!==v)e.textContent=v;};
const humanToolKeys=/^(?:Digit[0-9]|Key[ZPGK]|Tab)$/;
const blockedKeys=/^(?:Digit[0-9]|Key[ZPGKFMHBJUY]|Tab|Enter)$/;

export function createColossus({camState:c,stageMod,s,canvas,showToast,nextSeed,story,initialMap,effects}){
  const campus=initialMap===103;
  if(campus)c=metricState(c);
  const grid=campus?metricGrid(stageMod.grid):stageMod.grid;
  const moving=movingSight(s,stageMod);
  const street=new StreetLens(campus?(eye,dir,dist)=>moving(half(eye),dir,dist*.5):moving);
  let entryView=null,portrait=null,eyeManual=false;
  const music=createMusic(c,showToast);
  const stepClock=new StepClock();
  const chart=createGridHud();
  const api={g:null,rig:null,team:null,wide:false,first:false,growth:0,glow:0,phase:'human',elapsed:0,origin:null,
    onKey,mouse,mouseButton,mouseUp,zoom,reset,step,toggle,changeView,enabled,delta,pause,
    landFromFlight,occupied:()=>!!api.g,
    observer:()=>api.g&&street.on&&street.seat?c.at:null,
    passage:()=>street.passage,
    frontOnMap:()=>streetRadius(s.status?.colossus,api.phase,api.waveSeed,s.status?.colossusFX?.pressure)};
  if(campus)api.useEntrance=(mat,alt)=>{
    if(enabled()&&!api.g&&!c.paused){
      const [x,y,z]=c.at;
      send({tool:ACT.DOOR,x,y,z,mat,alt});
    }
  };
  const guide=createGuide({s,c,canvas,enabled,api});
  let cinematic=0,wall=0;
  let autoPitch=null,avoidYaw=0,pendingEntry=null;
  function pause(){
    wall=performance.now();
    music.pause(c.paused||document.hidden);
    effects.update(document.hidden);
  }
  function delta(rawDt,manualScale) {
    const now=performance.now();
    const passed=Math.max(0,(now-wall)*.001);wall=now;
    if(c.paused||document.hidden)return 0;
    const unscaled=api.g?music.advance(passed):passed;
    if(!api.g)return rawDt*manualScale;
    if(api.phase==='active')return activeDelta(passed,manualScale);
    const start=birthTime(cinematic);
    cinematic+=unscaled;
    return birthTime(cinematic)-start;
  }
  let zoomOut=81,yaw=0,pitch=-.42,eyePitch=-.52,orbit=0,rightDrag=false;
  let wideZoom=1,widePitch=-1.03,savedView=null;
  let speed=0,stepTimer=0,landing=null,sent='',lastStep=0,walkWas=false;
  let footIndex=0,heavy=null,shock=0,shake=0,hideKit=true,born=false;
  let lastHUD='',travel=0;
  const locks=[{},{}];
  const spare=[];
  const body=document.body;
  const style=(name,on)=>{if(body.classList.contains(name)!==!!on)body.classList.toggle(name,!!on)};
  const keyboard=k=>c.keys.has(k)?1:0;
  function supported(){return !!MAPS[s.game]&&!s.zombies&&!story?.isActive?.();}
  function enabled(){return supported()&&!!s.ready&&!!s.status?.colossus&&!s.loading;}
  function ground(x,z,y=.52){
    const hit=grid.ray(x,y,z,0,-1,0,Math.max(21,y+21));
    return hit&&Number.isFinite(hit.d)?clamp(y-hit.d,-17.7,y):0;
  }
  function landFromFlight(){
    const spot=flightLanding(grid,MAPS[s.game].bounds,c.at,c.yaw);
    c.at=campus?rubbleWalk(s,stageMod).touchDown(spot,c.at):spot;
    c.stepLift=0;
  }
  function send(a){
    const tick=stepClock.issue(s,Math.max(1,Math.floor(globalThis.time.now*60)+1),a.tool);
    const serial=a.tool===ACT.ALERT?74437:nextSeed();
    const seed=a.tool===ACT.POSE&&a.seed!==undefined?((serial&0xc0000000)|a.seed)>>>0:serial;
    const obj=globalThis.spawn({strike:{
      v:s.game,tick,issued:Math.floor(Date.now()*.001),owner:s.owner||1,
      x:0,y:0,z:0,dx:0,dy:0,dz:1,ox:0,oy:0,oz:0,mat:0,alt:false,...a,seed
    }});
    spare.push([globalThis.time.now,obj]);
    return seed;
  }
  function reset(map=initialMap,zombie=false){
    api.team=null;api.wide=false;savedView=null;
    portrait=null;
    stepClock.reset();
    effects.reset();
    street.reset();
    guide.reset();
    music.clear();
    cinematic=0;wall=performance.now();autoPitch=null;avoidYaw=0;pendingEntry=null;
    api.g=api.rig=api.origin=api.foot=api.cloud=null;api.phase='human';api.growth=api.elapsed=api.glow=0;api.first=false;
    api.waveSeed=null;
    entryView=null;api.curb=false;
    c.colossus=false;c.giantFov=0;c.stepLift=0;c.easeClimb=false;
    c.keys.clear();c.mouseDownL=c.mouseDownR=c.dragging=rightDrag=false;c.grapple=null;
    c.vel=[0,0,0];
    heavy=landing=null;sent='';speed=orbit=stepTimer=shock=travel=0;zoomOut=81;
    lastStep=footIndex=0;walkWas=born=false;spare.length=0;lastHUD='';hideKit=true;
    if(MAPS[map]&&!zombie){
      music.prepare();
      music.prepare('rumble');
      pendingEntry=map;
      c.fly=false;c.at=[...MAPS[map].entry];c.pitch=.086;c.yaw=MAPS[map].yaw;
      $('btnMode').textContent='Walk [F]';$('btnMode').classList.remove('on');
    }
    syncHud();
  }
  function toggle(firstPerson=false,quiet=false){
    if(c.paused)return;
    if(api.phase==='active'){leave();return;}
    if(api.g)return;
    if(!supported()){showToast('在南校园、Meridian 或 Twin Spires 的自由模式变身');return;}
    if(!enabled()){showToast('正在加载城市，稍后按 I 变身');return;}
    if(s.status?.road?.vehicles?.some(v=>v.owner===s.owner)||s.status?.bird?.pilot===s.owner){
      showToast('请先离开载具');return;
    }
    const [x,y,z]=c.at,level=ground(x,z);
    const origin=[x,c.fly?y:y-1.75,z];
    if((c.fly&&Math.abs(y-level)>105)||!MAPS[s.game].contains(x,z)){
      showToast('请回到可破坏街区，在地面上方 105 米内变身');return;
    }
    api.origin=origin;api.phase='charge';api.elapsed=0;api.first=!!firstPerson;api.foot=null;
    entryView={at:walkEye(c),yaw:c.yaw,pitch:c.pitch};
    eyeManual=false;
    api.curb=false;
    api.waveSeed=null;
    cinematic=0;wall=performance.now();autoPitch=null;avoidYaw=0;
    if(!quiet){
      music.start();
      send({tool:ACT.ALERT,x:origin[0],y:origin[1],z:origin[2]});
    }
    api.g=newPose(x,level,z,c.yaw);api.growth=api.glow=0;
    c.colossus=true;c.grapple=null;c.vel=[0,0,0];c.mouseDownL=c.mouseDownR=false;c.fly=false;c.stepLift=0;
    yaw=c.yaw;pitch=-.42;eyePitch=-.57;orbit=0;speed=0;travel=0;footIndex=0;
    shock=0;shake=0;born=false;lastStep=0;stepTimer=0;walkWas=false;
    api.foot=landing=heavy=null;sent='';rightDrag=false;
    $('actionsMenu').classList.remove('open');
    // Campus only. Leave the intact block available for a body impact.
    // No countdown, birth action, wave, street alert or soundtrack cue.
    if(quiet){
      born=true;api.phase='active';api.elapsed=READY;api.growth=1;
      elevation(0,true);api.rig=makeRig(api.g);
      publish(true);updateCamera(0);
      showToast('无爆变身 · Shift + W 冲锋 · 空格重踩 · I 解除');
    }
    syncHud();
  }
  function leave(){
    const g=api.g;if(!g)return;
    api.team=null;api.wide=false;savedView=null;
    portrait=null;
    street.reset();
    music.clear();
    const dir=g.yaw;
    const bounds=MAPS[s.game].bounds;
    const {x,y,z}=campus?rubbleWalk(s,stageMod).leave(bounds,g):humanLanding(grid,bounds,g);
    send({tool:ACT.EXIT,x,y,z});
    cinematic=0;c.colossus=false;c.giantFov=0;c.fly=false;c.at=[x,y+1.75,z];
    c.easeClimb=true;c.stepLift=0;
    c.yaw=dir;c.pitch=-.055;c.vel=[0,0,0];c.keys.clear();c.dragging=rightDrag=false;
    $('btnMode').textContent='Walk [F]';$('btnMode').classList.remove('on');
    api.phase='human';api.first=false;api.g=api.rig=api.origin=null;api.growth=api.elapsed=api.glow=0;
    api.foot=landing=heavy=null;hideKit=true;shock=0;lastHUD='';syncHud();
    showToast('已恢复人形 · 破坏保留，X 重置城市');
  }
  function exitWide(restore=false){
    if(!api.wide)return;
    api.wide=false;
    const last=savedView;
    savedView=null;rightDrag=false;avoidYaw=0;autoPitch=null;
    orbit=restore?last.orbit:0;
    if(restore){
      api.first=last.first;
      if(last.portrait){
        portrait=last.portrait;pitch=last.pitch;zoomOut=last.zoom;
      }
      if(last.street){street.toggle();street.distance=last.distance;street.tilt=last.tilt;}
    }
  }
  function changeWide(){
    if(!api.team||api.phase!=='active'||c.paused)return;
    if(api.wide)exitWide(true);
    else{
      savedView={first:api.first,orbit,portrait,pitch,zoom:zoomOut,street:street.on,distance:street.distance,tilt:street.tilt};
      leavePortrait(false);
      street.reset();api.first=false;api.wide=true;
      wideZoom=1;widePitch=-1.03;orbit=avoidYaw=0;rightDrag=false;autoPitch=null;
    }
    updateCamera(0);syncHud();
  }
  function rumble(){
    const g=api.g;
    if(!g||!enabled()||c.paused||api.phase!=='active')return;
    if(api.team){
      exitWide(true);api.team=null;
      music.clear();
      send({tool:ACT.RUMBLE,x:g.x,y:g.y,z:g.z,dx:g.yaw,alt:false});
      showToast('地鸣已收回 · G 再次召唤');
    }else{
      api.team=formation();
      syncFormation(api.team,g,ground,0);
      music.start('rumble');
      publish(true);
      send({tool:ACT.RUMBLE,x:g.x,y:g.y,z:g.z,dx:g.yaw,alt:true});
      showToast('地鸣 · '+COUNT+' 名巨人 · PgDn 切换全队视角 · G 收回');
    }
    // Summoning never overrides an existing lens, orbit or follow boom.
    syncHud();
  }
  function changeView(){
    if(!api.g||c.paused)return;
    exitWide();
    leavePortrait(false);
    street.reset();
    api.first=!api.first;
    orbit=avoidYaw=0;rightDrag=false;autoPitch=null;
    updateCamera(0);syncHud();
  }
  function changeStreet(){
    if(!api.g||c.paused)return;
    exitWide();
    leavePortrait(false);
    street.toggle();api.first=false;orbit=avoidYaw=0;rightDrag=false;autoPitch=null;
    updateCamera(0);syncHud();
  }
  function leavePortrait(restore){
    if(!portrait)return;
    const old=portrait;portrait=null;
    pitch=old.pitch;zoomOut=old.zoom;
    if(restore){
      orbit=old.orbit;api.first=old.first;
      if(old.street){
        street.toggle();street.distance=old.distance;street.tilt=old.tilt;
      }
    }
  }
  function changePortrait(){
    if(api.phase!=='active'||c.paused)return;
    exitWide();
    if(portrait)leavePortrait(true);
    else{
      portrait={pitch,zoom:zoomOut,orbit,first:api.first,street:street.on,distance:street.distance,tilt:street.tilt};
      street.reset();api.first=false;
      orbit=-Math.PI+.524;pitch=-.054;zoomOut=11.2;
    }
    avoidYaw=0;autoPitch=null;rightDrag=false;
    updateCamera(0);syncHud();
  }
  function aim(dx,dy){
    if(api.phase!=='active'){
      if(!api.first||!api.g)return;
      yaw+=dx;api.g.yaw=yaw;
      if(dy){
        if(!eyeManual)eyePitch=c.pitch;
        eyePitch=clamp(eyePitch+dy,-1.548,1.28);
        eyeManual=true;
      }
      return;
    }
    if(!api.first&&rightDrag)orbit=angle(orbit+dx);
    else yaw+=dx;
    if(api.wide)widePitch=clamp(widePitch+dy,-1.48,-.18);
    else if(api.first)eyePitch=clamp(eyePitch+dy,-1.548,1.28);
    else if(street.on)street.tilt=clamp(street.tilt+dy,-.61,.65);
    else pitch=clamp(pitch+dy,-1.27,.74);
  }
  function mouse(e){
    if(!api.g)return false;
    const locked=document.pointerLockElement===canvas;
    if(locked || rightDrag || c.dragging){
      const dx=locked?e.movementX:e.clientX-c.lastX,dy=locked?e.movementY:e.clientY-c.lastY;
      c.lastX=e.clientX;c.lastY=e.clientY;
      const scale=(locked?.0027:.005)*(c.sensitivity||1);
      aim(-dx*scale,-dy*scale*(c.invertY?-1:1));
    }
    return true;
  }
  function mouseButton(e){
    if(!api.g&&!(supported()&&hideKit))return false;
    e.preventDefault();
    c.lastX=e.clientX;c.lastY=e.clientY;
    if(e.button===2)rightDrag=true;
    else if(e.button===0){
      c.dragging=true;
      if(document.pointerLockElement!==canvas){
        try{Promise.resolve(canvas.requestPointerLock?.()).catch(()=>{});}catch{}
      }
    }
    return true;
  }
  function mouseUp(e){if(e.button===2)rightDrag=false;}
  function zoom(e){
    if(!api.g)return false;
    if(api.phase!=='active'&&street.on)return true;
    if(api.wide)wideZoom=clamp(wideZoom+Math.sign(e.deltaY)*.075,.47,1.85);
    else if(street.on)street.zoom(e.deltaY);
    else if(!api.first){
      const increment=portrait&&zoomOut<21?1.15:zoomOut>=150?15:5;
      zoomOut=clamp(zoomOut+Math.sign(e.deltaY)*increment,portrait?8.6:10,390);
    }
    return true;
  }
  function onKey(e){
    if(e.ctrlKey||e.altKey||e.metaKey)return false;
    if(e.code==='F4'&&campus&&supported()){if(!e.repeat&&!api.g)toggle(false,true);return true;}
    if(e.code==='KeyI'){if(!e.repeat)toggle(e.shiftKey);return true;}
    if(!api.g){
      if(supported()&&humanToolKeys.test(e.code)){hideKit=false;syncHud();}
      if(supported()&&e.code.startsWith('Arrow')){
        return true;
      }
      return false;
    }
    if(e.code==='KeyC'){if(!e.repeat)changeView();return true;}
    if(e.code==='KeyG'){if(!e.repeat)rumble();return true;}
    if(e.code==='PageDown'){if(!e.repeat)changeWide();return true;}
    if(e.code==='End'){if(!e.repeat)changeStreet();return true;}
    if(e.code==='PageUp'){if(!e.repeat)changePortrait();return true;}
    if(e.code==='Space'){
      if(!e.repeat&&api.phase==='active'&&!heavy)heavy=beginStomp(api.g,sides[footIndex]);
      return true;
    }
    if(e.code==='Home'){
      if(!e.repeat&&!c.paused){
        exitWide();
        portrait=null;street.reset();avoidYaw=orbit=0;autoPitch=null;pitch=-.42;zoomOut=81;eyePitch=-.57;eyeManual=false;
        updateCamera(0);syncHud();
      }
      return true;
    }
    return blockedKeys.test(e.code)||e.code.startsWith('Arrow')||['KeyQ','KeyE'].includes(e.code);
  }
  function syncHud(){
    const ready=enabled(),ok=supported(),g=api.g;
    guide.update();
    const active=api.phase==='active',busy=!!g&&!active;
    if(ok&&ready)chart(MAPS[s.game],g,c,s.status.colossus,api.phase,api.frontOnMap(),api.observer(),api.team);
    const mode=busy?(api.phase==='charge'?'积蓄能量':'变身中'):active?'解除变身':ready?'变身核爆':'城市加载中';
    const stamp=[ok,ready,mode,api.first,street.on,!!street.seat,!!portrait,hideKit,!!heavy,!!g?.run,!!api.team,api.wide].join('|');
    if(stamp!==lastHUD){
      lastHUD=stamp;
      style('can-shift',ok);style('in-giant',g);style('in-birth',busy);style('is-eye',api.first);
      style('bare-hands',ok&&hideKit&&!g);
      string('shiftLabel',mode);
      string('seeLabel',api.first?'第三人称':'第一人称');
      string('giantStatus',busy?(api.first?'第一人称':street.on?'街角':'全景'):active?(heavy?'重踩':g.run?'冲锋':'巨人'):'人类');
      string('perspective',api.wide?'全队视角':api.first?'第一人称':street.on?(street.seat?'街边仰视':'高处避障'):portrait?'特写环视':'第三人称');
      string('rumbleLabel',api.team?'收回地鸣':'地鸣');
      $('rumbleBtn').disabled=!active||!ready;
      $('rumbleBtn').setAttribute('aria-pressed',String(!!api.team));
      $('formationBtn').hidden=!api.team;
      $('formationBtn').setAttribute('aria-pressed',String(api.wide));
      string('formationLabel',api.wide?'返回':'全队');
      string('portraitLabel',portrait?'返回':'特写');
      $('portraitColossus').setAttribute('aria-pressed',String(!!portrait));
      $('portraitColossus').disabled=!active;
      string('streetLabel',busy?(street.on?'全景':'街角'):(street.on?'跟随':'街景'));
      $('streetColossus').setAttribute('aria-pressed',String(street.on));
      $('streetColossus').disabled=!g;
      string('gearLabel',hideKit?'武器栏':'收起武器');
      $('shiftBtn').disabled=busy||!ready;
      $('birthEye').disabled=!ready||!!g;
      $('quietGiant').hidden=!campus;
      $('quietGiant').disabled=!campus||!ready||!!g;
      $('viewColossus').disabled=!g;
      $('viewColossus').setAttribute('aria-pressed',String(api.first));
    }
    if(busy){
      string('shiftLabel',api.phase==='charge'?'蓄力  '+Math.max(0,FIRE-cinematic).toFixed(1)+' s':
        (birthRate(cinematic)<.99?'核爆  '+birthRate(cinematic).toFixed(2)+'×':'巨人降临'));
    }
    const progress=busy?clamp(cinematic/CONTROL_AT,0,1):heavy?clamp((heavy.time-(heavy.held||0))/IMPACT,0,1):1;
    $('shiftBtn').style.setProperty('--progress',Math.round(progress*100)+'%');
    if(active){
      string('giantStepCount',String(s.status?.colossus?.steps||0));
      string('giantSpeed',speed.toFixed(1));
    }
  }
  function elevation(dt,snap=false){
    const g=api.g;
    const legs=sides.map((side,i)=>legMotion(g,i));
    const tilt=legs.map((l,i)=>{
      const off=rotate([l.x,0,l.z],g.yaw);
      return soleSupport(g.x+off[0],g.z+off[2],footHeading(g,i),ground,l.y,snap?null:g.tilts?.[i],dt);
    });
    g.tilts=tilt;
    const levels=tilt.map(t=>t.y);
    const weights=legs.map(l=>1-.81*ease(l.y/2.8));
    const base=(levels[0]*weights[0]+levels[1]*weights[1])/(weights[0]+weights[1]);
    const old=g.y;
    g.y=snap?base:follow(old,base,8.4,dt);
    for(let i=0;i<2;i++){
      // The support follows the road in world space. A lifted foot can
      // look ahead to its new height without displacing the other sole.
      const target=clamp(levels[i]-g.y,-7.6,7.6);
      const last=old+g.feet[i]-g.y;
      const rate=legs[i].y<.2?22:12;
      g.feet[i]=snap?target:clamp(follow(last,target,rate,dt),target-.11,7.6);
    }
  }
  function strikeFoot(i,strong){
    const {center:[x,,z],yaw}=api.rig.feet[i],g=api.g;
    const y=ground(x,z);
    send({tool:ACT.STEP,x,y,z,dx:yaw,dy:sides[i],ox:g.yaw,mat:g.run?1:0,alt:strong});
    shock=strong?.69:.26;shake=0;footIndex=1-i;
    landing={x,y,z,at:api.elapsed,strong,yaw,side:i,run:g.run};
    api.foot=landing;
    if(api.team)markRankStep(api.team,landing,ground,MAPS[s.game].contains);
  }
  function publish(force=false){
    const g=api.g;
    if(!force&&stepTimer<.086)return;
    const data=encodePose(g);
    const key=[g.x,g.y,g.z,data.dx,data.dy,data.dz,data.ox,data.oy,data.oz,data.mat,data.seed||0,+g.run].map(v=>v.toFixed(3)).join('/');
    if(key!==sent||force){send(data);sent=key;}
    stepTimer=0;
  }
  function activeStep(dt){
    const g=api.g;
    const turn=keyboard('ArrowLeft')-keyboard('ArrowRight');
    aim(turn*dt*1.68,(keyboard('ArrowUp')-keyboard('ArrowDown'))*dt*1.19);
    if(!api.first)orbit=angle(orbit+dt*1.72*(keyboard('KeyQ')-keyboard('KeyE')));
    const turnBy=clamp(angle(yaw-g.yaw),-dt*2.45,dt*2.45);
    g.yaw+=turnBy;
    const cmd=keyboard('KeyW')-keyboard('KeyS'),lr=keyboard('KeyA')-keyboard('KeyD');
    const moving=(cmd||lr)&&!heavy;
    if(moving&&!api.wide&&!street.on&&!portrait&&!rightDrag&&!keyboard('KeyQ')&&!keyboard('KeyE'))orbit=follow(orbit,0,4.8,dt);
    const run=!!(keyboard('ShiftLeft')||keyboard('ShiftRight'));
    speed=motor(g,heavy?0:cmd,heavy?0:lr,run,speed,dt,!!heavy);
    const off=rotate([g.strafe,0,g.forward],g.yaw);
    const [minX,maxX,minZ,maxZ]=MAPS[s.game].limits;
    const x=g.x,z=g.z;
    g.x=clamp(g.x+off[0]*speed*dt,Math.min(x,minX),Math.max(x,maxX));
    g.z=clamp(g.z+off[2]*speed*dt,Math.min(z,minZ),Math.max(z,maxZ));
    const moved=Math.hypot(g.x-x,g.z-z);
    updateFacing(g,moved>.0003&&!heavy,dt);
    const arc=advanceStride(g,travel,moved,heavy?0:turnBy,dt);
    const walking=arc.active;
    travel=arc.travel;
    heavy=heavyStep(g,heavy,dt,c.keys.has('Space'));
    if(!walking&&g.pace===0)g.phase=0;
    lockFeet(g,locks,walking&&!heavy,heavy);
    elevation(dt);api.rig=makeRig(g);
    if(api.team)syncFormation(api.team,g,ground,dt);
    let stamp=false;
    if(heavy?.landed&&!heavy.published){
      strikeFoot(heavy.side===-1?0:1,true);heavy.published=true;stamp=true;
    }else if(!heavy&&Math.floor(travel)>lastStep){
      lastStep=Math.floor(travel);
      strikeFoot(lastStep%2,false);stamp=true;
    }else if(!heavy&&!walking&&g.pace<.03&&travel-lastStep>.19){
      strikeFoot((lastStep+1)%2,false);stamp=true;travel=lastStep;
    }
    if(!walking&&g.pace===0)travel=lastStep=0;
    stepTimer+=dt;
    publish(stamp||walkWas!==walking);
    walkWas=walking;
  }
  function updateCamera(dt){
    const g=api.g,r=api.rig;if(!g||!r)return;
    const now=api.elapsed;
    shake+=dt;
    api.curb=api.phase!=='active'&&street.on&&birthFrame(street,c,api,grid,
      skylineFor(s.game),MAPS[s.game].bounds,s.status,dt);
    if(api.curb)return;
    const kick=shock*Math.exp(-shake*5.5);
    const tremor=kick*Math.sin(40*shake);
    if(api.wide){
      wideView(c,g,canvas.width/Math.max(1,canvas.height),orbit,widePitch,wideZoom,tremor);
      return;
    }
    if(api.first){
      eyePitch=firstFrame(c,entryView,api,eyePitch,eyeManual,tremor);
      return;
    }
    if(api.phase==='charge'){
      if(entryView){c.at=entryView.at.slice();c.yaw=entryView.yaw;c.pitch=entryView.pitch;}
      c.giantFov=clamp(c.fov,1,1.68)*(1-.16*ease(now/FIRE));
      return;
    }
    const active=api.phase==='active';
    if(active&&street.on&&street.frame(c,g,grid,skylineFor(s.game),MAPS[s.game].bounds,orbit,dt,tremor,r))return;
    const t=ease((now-FIRE)/(READY-FIRE));
    const age=now-FIRE;
    const wide=active?0:ease((age-.025)/.72)*(1-ease((age-1.37)/1.48));
    const profile=active?0:ease((age-.59)/.82)*(1-ease((age-1.73)/1.02));
    const dist=active?zoomOut:mix(190,zoomOut,t)+295*wide;
    // Meridian's main avenue has a tower on the left of the approach.
    // Keep the opening shot out of its near corner as the fireball expands.
    const approach=s.game===2?Math.PI-.105:Math.PI;
    const orbitTime=ease((age-.48)/2.92);
    let a=g.yaw+(active?orbit:approach*(1-orbitTime));
    const openingPitch=s.game===2?-.426:-.347;
    const overhead=wide*(1-ease((age-.57)/.89));
    let p=active?pitch:mix(openingPitch,pitch,t)-.58*overhead+.276*profile;
    const air=active?0:elevatedFocus(api.origin[1],age);
    const y=g.y+mix(56.12,30.42,ease((dist-10)/64))*(active?1:mix(.58,1,t))+74*profile+air;
    const focus=active?headTarget([g.x,y,g.z],r.M[3],dist,!!portrait):[g.x,y,g.z];
    const skylineHit=skylineFor(s.game);
    const direction=()=>[-Math.sin(a)*Math.cos(p),-Math.sin(p),-Math.cos(a)*Math.cos(p)];
    p=Math.min(p,Math.asin(clamp((y-2.0)/dist,-1,1)));
    // Do not accumulate invisible upward input while the boom is against
    // the ground. The very first reverse mouse movement should tilt down.
    if(active&&pitch>p)pitch=p;
    const d=dist,wantedYaw=a,wantedPitch=p;
    const targets=[focus];
    if(dist>50&&api.growth>.7){
      targets.push([g.x,g.y+47,g.z]);
      targets.push(...r.feet.map(f=>[f.center[0],f.center[1]+6,f.center[2]]));
    }
    // In a deep street canyon going straight up can leave the same roof
    // over the player. Score nearby side views before steep top-down ones.
    // Prefer the existing side for stability, and restore it gradually.
    let best=Infinity,chosen=0,targetPitch=p;
    const sign=avoidYaw<0?-1:1;
    const pan=active&&(dist>40||portrait)?[0,.36*sign,-.36*sign,.79*sign,-.79*sign,
      1.22*sign,-1.22*sign,1.75*sign,-1.75*sign,2.45*sign,-2.45*sign,Math.PI]:[0];
    for(const offset of pan){
      const floor=Math.abs(offset)*1.31+Math.abs(angle(avoidYaw-offset))*.34;
      if(floor>=best)continue;
      a=wantedYaw+offset;
      for(const dp of active?[0,.14,.30,.52,.74,1.04]:[0,.09,.18,.32,.5,.75,1]){
        p=Math.max(wantedPitch< -1.13?wantedPitch:-1.13,wantedPitch-dp);
        let score=floor+2.38*(wantedPitch-p);
        if(score>=best)break;
        const eye=direction().map((k,i)=>focus[i]+k*d);
        for(let i=0;i<targets.length;i++){
          const v=targets[i].map((q,j)=>q-eye[j]),len=Math.hypot(...v);
          const end=len-(i>=2?6:Math.min(len*.15,5.5));
          if(end<=.1)continue;
          for(let j=0;j<3;j++)v[j]/=len;
          if(skylineHit(eye,v,end)||(grid.ray(...eye,...v,end)?.d??Infinity)<end){
            score+=i===0?24:i===1?16:3;
            if(score>=best)break;
          }
        }
        if(score<best){best=score;chosen=offset;targetPitch=p;}
        if(p<=-1.13)break;
      }
    }
    avoidYaw=!active||dt===0?chosen:avoidYaw+clamp(angle(chosen-avoidYaw),-dt*5.8,dt*5.8);
    avoidYaw=angle(avoidYaw);
    a=wantedYaw+avoidYaw;p=targetPitch;
    let ray=direction();
    if(autoPitch!==null&&dt>0&&p>autoPitch) {
      p=follow(autoPitch,p,9,dt);
      ray=direction();
    }
    autoPitch=p;
    c.at=focus.map((v,i)=>v+ray[i]*d+(i===1?tremor:0));
    c.yaw=a;c.pitch=p+tremor*.003;
    c.giantFov=active?headFov(c.fov,dist,canvas.width/Math.max(1,canvas.height),!!portrait):clamp(c.fov,1,1.68);
  }
  function step(dt){
    while(spare.length&&spare[0][0]<globalThis.time.now-3)globalThis.destroy(spare.shift()[1]);
    api.showEntrance?.();
    if(c.paused||document.hidden){rightDrag=false;return;}
    if(pendingEntry!==null&&s.game===pendingEntry&&enabled()){
      if(!api.g){c.at=[...MAPS[pendingEntry].entry];c.vel=[0,0,0];}
      pendingEntry=null;
      if(!api.g&&s.game===103)api.onCampusEntry?.();
    }
    if(api.g && !supported()){reset(s.game,s.zombies);return;}
    if(api.cloud){
      api.cloud.age+=dt;
      if(!supported()||api.cloud.age>=CLOUD_END)api.cloud=null;
    }
    if(!api.g){
      if(supported()){
        if(!c.fly&&!s.driving&&!s.onboard){
          const [x,X,z,Z]=MAPS[s.game].bounds;
          c.at[0]=clamp(c.at[0],x+.35,X-.35);c.at[2]=clamp(c.at[2],z+.35,Z-.35);
        }
        c.yaw+=dt*1.85*(keyboard('ArrowLeft')-keyboard('ArrowRight'));
        c.pitch=clamp(c.pitch+dt*1.45*(keyboard('ArrowUp')-keyboard('ArrowDown')),-1.48,1.48);
      }
      syncHud();return;
    }
    const g=api.g;
    api.elapsed+=dt;
    const age=api.elapsed-FIRE;
    if(!born&&age>=0){
      born=true;
      const [x,y,z]=api.origin;
      api.waveSeed=send({tool:ACT.BIRTH,x,y,z});
      api.cloud={origin:[x,y,z],age,seed:api.waveSeed};
      shock=1.25;shake=0;api.phase='emerge';
    }
    if(api.elapsed<READY){
      if(api.first)aim((keyboard('ArrowLeft')-keyboard('ArrowRight'))*dt*1.68,
         (keyboard('ArrowUp')-keyboard('ArrowDown'))*dt*1.19);
      api.growth=ease((age-.15)/1.84);
      g.unfold=1-ease((age-1.59)/1.72);
      g.brace=ease((age-.16)/.56)*(1-ease((age-1.96)/1.27));
      api.glow=age<0?ease(api.elapsed/FIRE)*.42:2.4*Math.exp(-Math.max(0,age)*1.34);
      elevation(dt);api.rig=makeRig(g);
    }else{
      if(api.phase!=='active'){if(!eyeManual)eyePitch=-.57;api.phase='active';api.growth=1;api.glow=0;g.unfold=g.brace=0;publish(true);}
      activeStep(dt);
    }
    updateCamera(dt);syncHud();
  }
  $('shiftBtn').addEventListener('click',e=>{e.currentTarget.blur();toggle();});
  $('rumbleBtn').addEventListener('click',e=>{e.currentTarget.blur();rumble();});
  $('formationBtn').addEventListener('click',e=>{e.currentTarget.blur();changeWide();});
  $('quietGiant').addEventListener('click',e=>{e.currentTarget.blur();if(campus&&!api.g)toggle(false,true);});
  $('birthEye').addEventListener('click',e=>{e.currentTarget.blur();toggle(true)});
  $('viewColossus').addEventListener('click',e=>{e.currentTarget.blur();changeView()});
  $('streetColossus').addEventListener('click',e=>{e.currentTarget.blur();changeStreet()});
  $('portraitColossus').addEventListener('click',e=>{e.currentTarget.blur();changePortrait()});
  $('gearToggle').addEventListener('click',e=>{e.currentTarget.blur();hideKit=!hideKit;syncHud()});
  function clear(){c.keys.clear();c.mouseDownL=c.mouseDownR=c.dragging=rightDrag=false;}
  window.addEventListener('blur',clear);
  document.addEventListener('visibilitychange',()=>{pause();if(document.hidden)clear()});
  window.addEventListener('pagehide',()=>{music.clear();effects.update(true);});
  window.__colossus={status:()=>({
    map:s.game,ready:enabled(),phase:api.phase,fly:c.fly,time:api.elapsed,height:HEIGHT,radius:RANGE,
    world:MAPS[s.game]?{width:MAPS[s.game].width,depth:MAPS[s.game].depth,
      bounds:MAPS[s.game].bounds,limits:MAPS[s.game].limits,
      sector:MAPS[s.game].sector(api.g?.x??c.at[0],api.g?.z??c.at[2])}:null,
    wallTime:cinematic,rate:c.paused||document.hidden?0:api.phase==='emerge'?
      birthRate(cinematic):api.phase==='charge'?1:globalThis.time.scale,
    music:music.status(),sound:effects.status(),origin:api.origin,first:api.first,growth:api.growth,pose:api.g,eye:api.rig?.eye,crown:api.rig?.crown,
    feet:api.rig?.feet,cam:walkEye(c),stepLift:c.stepLift,look:[c.yaw,c.pitch],paused:c.paused,orbit,avoidYaw,zoom:zoomOut,
    formation:formationReport(api.team,api.wide),
    physics:s.status?.colossus,stats:s.stats,grid:grid.revision,guide:guide.state(),curb:!!api.curb,street:street.info(),portrait:!!portrait}),ground};
  reset(initialMap,s.zombies);
  return api;
}

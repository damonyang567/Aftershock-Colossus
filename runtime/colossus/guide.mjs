import {PERSON_ROW,PERSON as P} from './peopleState.mjs';
import {MAPS,clamp,TAU,RANGE} from './rig.mjs';
import {MAX_ZOOM,overview,frameMap,zoomAt,mapSpot,panMap,printTrail,drawRuler} from './atlasView.mjs';
import {createReport} from './streetReport.mjs';
import {sightGlyph} from './observerMark.mjs';
import {shadeDepth,depthAt,renderDepth} from './relief.mjs';
const $=s=>document.getElementById(s);
const label=(e,s)=>{if(e.textContent!==s)e.textContent=s;};
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const path=(p,x,z,r)=>{p.beginPath();p.arc(x,z,r,0,TAU);};
function box(p,x,y,w,h,r=4){p.beginPath();p.roundRect(x,y,w,h,r);}
const arrow=(p,x,y,yaw,scale)=>{
  p.save();p.translate(x,y);p.rotate(Math.PI-yaw);p.scale(scale,scale);
  p.beginPath();p.moveTo(0,-11);p.lineTo(7,7.5);p.lineTo(0,4.2);p.lineTo(-7,7.5);p.closePath();
  p.strokeStyle='#08121b';p.lineWidth=3;p.stroke();p.fillStyle='#fff4ce';p.fill();p.restore();
};
export function createGuide({s,c,canvas,enabled,api}){
  const toggle=$('atlasToggle'),layer=$('atlasPanel'),surface=$('atlasCanvas');
  const control=$('atlasList'),info=$('atlasInfo'),chip=$('navChip'),dial=$('navDial').querySelector('svg');
  const p=surface.getContext('2d');
  const diagram=$('districtDiagram'),chart=$('cityChart');
  function positionPin(){
    const bounds=chart.getBoundingClientRect();
    const chipTop=bounds.height?Math.min(window.innerHeight-88,bounds.bottom+7):64;
    chip.style.top=chipTop+'px';
  }
  new ResizeObserver(positionPin).observe(chart);
  window.addEventListener('resize',positionPin);
  let last=-1,pin=null,plan=null,projection=null,open=false,lastMap=null,refresh=true;
  let view=overview(),drag=null,dragged=false,relief=null,pointer=null;
  const report=createReport(focusPoint);
  const buttons=[];
  const position=()=>api.g||{x:c.at[0],z:c.at[2],yaw:c.yaw};
  const available=()=>enabled()&&!!s.status?.town&&!c.paused&&!s.zombies;
  function showRegion(next){
    view=next;refresh=true;update();
  }
  function focusPoint(x,z,zoom=3.5){
    showRegion({x,z,zoom});
  }
  function changeZoom(factor,u,v){
    const f=projection;if(!f)return;
    if(u==null&&f.zoom===1&&factor>1){
      const a=position();focusPoint(a.x,a.z,factor);return;
    }
    showRegion(zoomAt(f,f.zoom*factor,u??f.W/2,v??f.H/2+1));
  }
  function stopDrag(){
    const d=drag;drag=null;
    if(d&&surface.hasPointerCapture(d.id))surface.releasePointerCapture(d.id);
    surface.classList.remove('drag');
  }
  function close(){
    if(!open)return;
    stopDrag();pointer=null;
    open=false;layer.hidden=true;toggle.setAttribute('aria-expanded','false');
    document.body.classList.remove('guide-open');
    if(layer.contains(document.activeElement))document.activeElement.blur();
    c.keys.clear();c.dragging=false;
  }
  function reset(){
    close();pin=null;plan=null;last=-1;lastMap=null;
    view=overview();report.reset();dragged=false;relief=pointer=null;
    projection=null;chip.hidden=true;refresh=true;
  }
  function show(){
    if(!available())return;
    if(open){close();return;}
    const tour=$('campusTour');
    if(tour?.open)tour.querySelector('.tourClose')?.click();
    if(document.pointerLockElement===canvas)document.exitPointerLock?.();
    c.keys.clear();c.dragging=false;c.mouseDownL=c.mouseDownR=false;
    open=true;layer.hidden=false;toggle.setAttribute('aria-expanded','true');
    document.body.classList.add('guide-open');refresh=true;update();
    layer.focus({preventScroll:true});
  }
  function select(x,z,name,index=-1){
    if(!plan?.contains(x,z))return;
    pin={x,z,name,index,zone:plan.sector(x,z),map:plan.id};
    refresh=true;update();close();
  }
  function choose(i){
    const a=s.status?.town?.places[i];
    if(a)select(a.x,a.z,a.name,i);
  }
  function unpin(){pin=null;refresh=true;update();}
  for(let i=0;i<9;i++){
    const btn=document.createElement('button');
    btn.type='button';btn.dataset.sector=String(i);
    btn.innerHTML='<i></i><span><b></b><small></small></span><em></em>';
    btn.addEventListener('click',()=>choose(i));
    control.append(btn);
    buttons.push({btn,code:btn.querySelector('i'),name:btn.querySelector('b'),note:btn.querySelector('small'),dist:btn.querySelector('em')});
  }
  toggle.addEventListener('click',()=>{toggle.blur();show()});
  diagram.addEventListener('click',show);
  $('unpinCity').addEventListener('click',unpin);
  $('atlasClose').addEventListener('click',close);
  $('atlasHere').addEventListener('click',()=>{const a=position();focusPoint(a.x,a.z,Math.max(3.5,view.zoom));});
  $('atlasIn').addEventListener('click',()=>changeZoom(1.5));
  $('atlasFit').addEventListener('click',()=>showRegion(overview()));
  $('atlasOut').addEventListener('click',()=>changeZoom(1/1.5));
  surface.addEventListener('wheel',e=>{
    if(e.ctrlKey||e.metaKey||!open||!projection)return;
    e.preventDefault();e.stopPropagation();
    const r=surface.getBoundingClientRect();
    changeZoom(Math.exp(clamp(-e.deltaY*(e.deltaMode? .085 : .00265),-.59,.59)),e.clientX-r.left,e.clientY-r.top);
  },{passive:false});
  surface.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0)return;
    dragged=false;
    if(!projection||projection.zoom===1)return;
    drag={x:e.clientX,y:e.clientY,id:e.pointerId,f:projection};
    surface.setPointerCapture(e.pointerId);
  });
  surface.addEventListener('pointermove',e=>{
    const r=surface.getBoundingClientRect();
    pointer={u:e.clientX-r.left,v:e.clientY-r.top};
    if(!drag||e.pointerId!==drag.id)return;
    const dx=e.clientX-drag.x,dz=e.clientY-drag.y;
    if(!dragged&&dx*dx+dz*dz<16)return;
    dragged=true;surface.classList.add('drag');
    showRegion(panMap(drag.f,dx,dz));
  });
  surface.addEventListener('pointerleave',()=>{pointer=null;});
  for(const kind of ['pointercancel','pointerup','lostpointercapture']){
    surface.addEventListener(kind,e=>{if(drag?.id===e.pointerId)stopDrag();});
  }
  layer.addEventListener('click',e=>{if(e.target===layer)close();});
  surface.addEventListener('click',e=>{
    if(!projection||dragged)return;
    const r=surface.getBoundingClientRect(),{scale}=projection;
    const {x,z}=mapSpot(projection,e.clientX-r.left,e.clientY-r.top);
    if(!plan.contains(x,z))return;
    const block=api.campusAt?.(x,z);
    if(block&&e.shiftKey&&!api.g){
      close();api.visitBuilding(block);return;
    }
    if(block){
      const landmark=s.status.town.places.findIndex(a=>a.index===block.index);
      select(x,z,block.name,landmark);return;
    }
    const found=s.status.town.places.findIndex(a=>dist({x,z},a)*scale<11);
    if(found>=0){choose(found);return;}
    select(x,z,plan.sectors[plan.sector(x,z)].code+' 标记点');
  });
  window.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.metaKey||e.altKey||s.zombies)return;
    if(e.code==='F2'&&available()){
      e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)show();return;
    }
    if(!open)return;
    if(e.code==='F3'&&$('campusVisit')){if(!e.repeat)close();return;}
    // Keep the browser's button activation, not the game's tool shortcuts.
    if(e.code==='Tab'){
      e.preventDefault();e.stopImmediatePropagation();
      // Preserve the original Tab → Tab → Enter path to district 1.
      const ordered=[$('atlasClose'),...control.querySelectorAll('button'),...layer.querySelectorAll('button')];
      const controls=[...new Set(ordered)].filter(b=>!b.disabled&&b.getClientRects().length);
      const i=controls.indexOf(document.activeElement);
      controls[i<0?(e.shiftKey?controls.length-1:0):(i+(e.shiftKey?-1:1)+controls.length)%controls.length]?.focus();
      return;
    }
    if(e.code==='Enter'||(e.code==='Space'&&e.target.closest?.('button'))){
      e.stopImmediatePropagation();return;
    }
    if(/^(Equal|Minus|NumpadAdd|NumpadSubtract|Digit0|Numpad0)$/.test(e.code)){
      e.preventDefault();e.stopImmediatePropagation();
      if(e.code.endsWith('0'))showRegion(overview());
      else changeZoom(e.code==='Equal'||e.code==='NumpadAdd'?1.5:1/1.5);
      return;
    }
    if(e.code==='Escape'||e.code==='Backspace'||/^Digit[1-9]$/.test(e.code)){
      e.preventDefault();e.stopImmediatePropagation();
      if(e.repeat)return;
      if(e.code==='Escape')close();
      else if(e.code==='Backspace')unpin();
      else choose(Number(e.code.slice(-1))-1);
      return;
    }
    // City time remains live, and a movement key returns to the game.
    if(/^(Key[WASDICF]|Arrow.+|Space|Home|End|PageUp)$/.test(e.code))close();
    else if(!['ShiftLeft','ShiftRight'].includes(e.code)){e.preventDefault();e.stopImmediatePropagation();}
  },true);
  function update(){
    if(!available()){
      if(open)close();chip.hidden=true;return;
    }
    if(lastMap!==s.game){
      plan=MAPS[s.game];lastMap=s.game;refresh=true;pin=null;
      view=overview();report.reset();relief=pointer=null;
      $('atlasSheet').dataset.city=s.game;
      label($('atlasName'),plan.name.toUpperCase());
      label($('atlasExtent'),plan.width+' × '+plan.depth+' m   /   九区地图');
    }
    const a=position(),zone=plan.sector(a.x,a.z);
    chip.hidden=!pin;
    if(pin){
      const metres=dist(pin,a);
      const bearing=Math.atan2(pin.x-a.x,pin.z-a.z);
      const rel=(api.observer()?a.yaw:c.yaw)-bearing;
      dial.style.transform='rotate('+rel+'rad)';
      label($('navTarget'),pin.name);
      label($('navDistance'),metres<17?'已抵达':Math.round(metres)+' m · '+plan.sectors[pin.zone].code);
      chip.classList.toggle('arrived',metres<17);
    }
    if(!open)return;
    const now=performance.now();if(!refresh&&now-last<84)return;
    last=now;refresh=false;
    const {blocks,places}=s.status.town;
    for(const {x,z,name,index,zone:i} of places){
      const row=buttons[i],loss=blocks[index*6+5];
      label(row.code,plan.sectors[i].code);
      label(row.name,name);
      const damaged=loss>.999?'已坍塌':loss>.001?'受损 '+Math.round(loss*100)+'%':plan.sectors[i].name;
      label(row.note,damaged+' · '+s.status.colossus.crowd.zones[i]+' 人');
      label(row.dist,Math.round(dist(a,{x,z}))+' m');
      row.btn.title=(i+1)+' · '+name;
      row.btn.classList.toggle('here',zone===i);
      row.btn.classList.toggle('selected',pin?.index===i);
      row.btn.setAttribute('aria-pressed',pin?.index===i?'true':'false');
    }
    label(info,pin?pin.name+' · '+Math.round(dist(a,pin))+' m':'数字键 1 – 9  选择地标');
    if(plan.id===103)label(layer.querySelector('.mapHint'),api.g?'点楼标记 · 按 I 恢复人形后可前往':'点楼标记 · Shift + 单击前往楼外');
    $('unpinCity').disabled=!pin;
    report.update(s.status.colossus.crowd,plan);
    draw(a,zone);
  }
  function draw(actor,zone){
    const r=surface.getBoundingClientRect(),W=r.width,H=r.height;
    if(W<24||H<24)return;
    const ratio=Math.min(2,window.devicePixelRatio||1);
    const width=Math.round(W*ratio),height=Math.round(H*ratio);
    if(surface.width!==width||surface.height!==height){surface.width=width;surface.height=height;}
    p.setTransform(ratio,0,0,ratio,0,0);
    p.clearRect(0,0,W,H);
    projection=frameMap(view,plan,W,H);view=projection;
    const {cx,cy,scale,zoom}=projection;
    if(scale<=0)return;
    label($('atlasFit'),zoom===1?'全图':zoom.toFixed(1)+'×');
    const survey=s.status.town.relief;
    if(!survey)relief=null;
    else if(relief?.version!==survey.version||relief.plan!==plan.id)relief=shadeDepth(plan,survey);
    const probe=pointer?mapSpot(projection,pointer.u,pointer.v):view;
    const zoneCode=plan.sectors[plan.sector(probe.x,probe.z)].code;
    const depth=depthAt(relief,plan,probe.x,probe.z);
    const hover=pointer&&api.campusAt?.(probe.x,probe.z);
    const buildingName=hover&&(hover.name.endsWith(' 栋')?hover.name:hover.id+' '+hover.name);
    const loss=hover&&Math.round(100*s.status.town.blocks[6*hover.index+5]);
    label($('atlasPlace'),hover?buildingName+' · 受损 '+loss+'%':depth>0?zoneCode+' · 标高 −'+depth.toFixed(1)+' m':
      zoom===1?'滚轮缩放':zoneCode+' · 拖动平移');
    $('atlasOut').disabled=zoom<=1;
    $('atlasIn').disabled=zoom>=MAX_ZOOM;
    surface.classList.toggle('free',!drag&&zoom>1);
    const X=v=>cx+v*scale,Y=v=>cy+v*scale;
    const x0=X(-plan.width/2),y0=Y(-plan.depth/2),w=plan.width*scale,h=plan.depth*scale;
    const {blocks,plots,places}=s.status.town;
    const st=s.status.colossus,person=s.status.streetPeople?.data;
    const px=X(actor.x),py=Y(actor.z);
    p.save();box(p,x0-4,y0-4,w+8,h+8,7);p.fillStyle='#244152';p.fill();
    p.fillStyle='#18232e';p.fillRect(x0,y0,w,h);
    for(let k=0;k<plots.length;k+=5){
      const x=X(plots[k]),y=Y(plots[k+1]),u=plots[k+2]*scale,v=plots[k+3]*scale;
      const kind=plots[k+4];
      if(kind===2){
        p.fillStyle='#607383';p.fillRect(x-u,y-v,2*u,2*v);
        p.fillStyle='#233140';p.fillRect(x-u,y-v*.68,2*u,1.36*v);
        continue;
      }
      if(kind===3){path(p,x,y,u);p.fillStyle='#446d54';p.fill();continue;}
      p.fillStyle=kind===1?'#244639':'#2b3946';
      p.fillRect(x-u,y-v,u*2,v*2);
      if(kind===1){p.fillStyle='#385748';p.fillRect(x-.8,y-v,1.6,v*2);}
    }
    if(plan.id===103&&api.campusAtlas)api.campusAtlas(p,projection,blocks,hover);
    else for(let k=0;k<blocks.length;k+=6){
      const a=X(blocks[k]),b=Y(blocks[k+1]),dx=X(blocks[k+2])-a,dy=Y(blocks[k+3])-b;
      const top=blocks[k+4],loss=blocks[k+5];
      if(dx<.1||dy<.1)continue;
      const off=Math.min(4,top*.047);
      p.fillStyle='#1018209c';p.fillRect(a+off,b+off,dx,dy);
      p.fillStyle=loss>.93?'#553632':loss>.65?'#843d2b':loss>.16?'#c0714a':loss>.025?'#946449':top>54?'#8493a1':top>29?'#657786':'#435665';
      p.fillRect(a,b,dx,dy);
      p.fillStyle='#f1f8ff28';p.fillRect(a,b,dx,.77);
      if(loss>.9){p.fillStyle='#1f2931a0';p.fillRect(a+.27*dx,b+.27*dy,dx*.46,dy*.46);}
    }
    const selected=plan.sectors[zone].box;
    p.fillStyle='#ffc17210';p.fillRect(X(selected[0]),Y(selected[2]),w/3,h/3);
    p.lineWidth=.84;p.strokeStyle='#c7d2dc96';p.setLineDash([4,3]);
    p.beginPath();
    for(let j=1;j<3;j++){
      p.moveTo(x0+w*j/3,y0);p.lineTo(x0+w*j/3,y0+h);
      p.moveTo(x0,y0+h*j/3);p.lineTo(x0+w,y0+h*j/3);
    }
    p.stroke();p.setLineDash([]);
    p.strokeStyle='#f9b273';p.lineWidth=1.35;p.strokeRect(X(selected[0]),Y(selected[2]),w/3,h/3);
    p.save();p.beginPath();p.rect(x0,y0,w,h);p.clip();
    for(const f of s.status.colossusFX?.scars||[]){
      path(p,X(f.x),Y(f.z),f.r*scale);
      p.fillStyle='#a94a273c';p.fill();p.strokeStyle='#ffad6c72';p.lineWidth=1.3;p.stroke();
    }
    if(relief)renderDepth(p,relief,x0,y0,scale);
    printTrail(p,projection,s.status.colossusFX?.prints);
    if(api.team){
      p.fillStyle='#ffab64';p.strokeStyle='#311611';p.lineWidth=1;
      for(const {pose:g} of api.team.members){
        if(!plan.contains(g.x,g.z))continue;
        path(p,X(g.x),Y(g.z),clamp(scale*3.6,1.86,5.3));p.fill();p.stroke();
      }
    }
    const front=api.frontOnMap();
    if(st.lastBlast&&front>0&&st.wave<RANGE){
      path(p,X(st.lastBlast[0]),Y(st.lastBlast[2]),front*scale);
      p.strokeStyle='#ffbb6f';p.lineWidth=2;p.stroke();p.fillStyle='#ff9d4217';p.fill();
    }
    if(person){
      for(let i=0;i<person.length;i+=PERSON_ROW){
        const state=person[i+10];if(state===P.SHELTER||!person[i+8])continue;
        const flee=state===P.ALERT||state===P.FLEE;
        const x=X(person[i]),y=Y(person[i+2]);
        if(x< -6||x>W+6||y< -6||y>H+6)continue;
        const r=(flee?1.82:1.29)*Math.sqrt(zoom);
        if(state>=P.AIR){
          path(p,x,y,r+.68);p.fillStyle='#462c34';p.fill();
          p.strokeStyle='#f48c89';p.lineWidth=1.16;p.stroke();continue;
        }
        path(p,x,y,r);p.fillStyle=flee?'#ffbe6a':'#7cdad2';p.fill();
        if(zoom>=2.1){
          p.lineWidth=.9;p.strokeStyle='#111a27';p.stroke();
          if(person[i+4]>.11){
            const yaw=person[i+3];
            p.beginPath();p.moveTo(x,y);p.lineTo(x+2.28*r*Math.sin(yaw),y+2.28*r*Math.cos(yaw));
            p.strokeStyle=flee?'#ffbe6a':'#7cdad2';p.lineWidth=1.4;p.stroke();
          }
        }
      }
    }
    const camera=api.observer();
    $('atlasObserver').hidden=!camera;
    if(camera)sightGlyph(p,X(camera[0]),Y(camera[2]),px,py);
    const span=clamp(scale*53,25,74);
    const fan=p.createRadialGradient(px,py,1,px,py,span);
    fan.addColorStop(0,'#fff4cb82');fan.addColorStop(1,'#fff4cb00');
    const yaw=Math.PI*.5-actor.yaw;
    p.beginPath();p.moveTo(px,py);p.arc(px,py,span,yaw-.58,yaw+.58);p.closePath();p.fillStyle=fan;p.fill();
    if(pin){
      const x=X(pin.x),y=Y(pin.z);
      p.beginPath();p.moveTo(px,py);p.lineTo(x,y);p.setLineDash([5,4]);
      p.lineWidth=1.62;p.strokeStyle='#8df9db';p.stroke();p.setLineDash([]);
    }
    p.restore();
    p.textAlign='center';p.textBaseline='middle';
    const k=Math.max(.71,Math.min(1,w/294));
    for(const ward of plan.sectors){
      const x=X(ward.box[0])+14*k,y=Y(ward.box[2])+11*k;
      box(p,x-11*k,y-8*k,22*k,16*k,3);p.fillStyle=ward.i===zone?'#a55429':'#0d161fe0';p.fill();
      p.font='bold '+Math.round(11*k)+'px Consolas,monospace';p.fillStyle=ward.i===zone?'#fff6df':'#b9cbd6';
      p.fillText(ward.code,x,y);
    }
    for(const a of places){
      const x=X(a.x),y=Y(a.z),idx=a.zone;
      path(p,x,y,9.1*k);p.fillStyle=pin?.index===idx?'#327d6d':'#15222d';p.fill();
      p.lineWidth=1.2;p.strokeStyle=pin?.index===idx?'#91efcc':blocks[6*a.index+5]>.5?'#fda176':'#ffcf8c';p.stroke();
      p.fillStyle='#fff4d8';p.font='bold '+Math.round(11*k)+'px Consolas,monospace';p.fillText(String(idx+1),x,y+.4);
    }
    if(pin){
      path(p,X(pin.x),Y(pin.z),13*k);p.strokeStyle='#9bffdd';p.lineWidth=1.6;p.stroke();
      if(pin.index===-1){path(p,X(pin.x),Y(pin.z),3.4);p.fillStyle='#93f3d8';p.fill();}
    }
    const hit=report.latest();
    if(hit){
      const x=X(hit.x),y=Y(hit.z);
      path(p,x,y,11);p.strokeStyle='#ff9b97';p.lineWidth=1.6;p.stroke();
      path(p,x,y,3);p.fillStyle='#ff9b97';p.fill();
    }
    const ax=clamp(px,Math.max(x0,12),Math.min(x0+w,W-12)),ay=clamp(py,Math.max(y0,12),Math.min(y0+h,H-12));
    arrow(p,ax,ay,Math.hypot(ax-px,ay-py)>3?Math.atan2(px-ax,py-ay):actor.yaw,k);
    p.restore();
    drawRuler(p,projection);
  }
  return {update,reset,close,state:()=>({open,pin:pin?{...pin}:null,report:report.active(),
     observer:api.observer()?.slice()||null,ring:api.frontOnMap(),
     zoom:view.zoom,x:view.x,z:view.z,scale:projection?.scale,prints:s.status?.colossusFX?.prints?.length||0,
     deepest:(s.status?.town?.relief?.maximum||0)/10})};
}

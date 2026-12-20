import {entryControls,entryView} from './entryView.mjs';
import {insideView} from './indoorView.mjs';
import {useOf,usage} from './spaces.mjs';
import {metricGrid,metricState} from './metres.mjs';
import {rubbleWalk} from './rubbleWalk.mjs';
import {level} from './elevation.mjs';
import {drawLandscape} from './paving.mjs';
import {features,historical} from './records.mjs';
import {lookup,overview,closeup,catalogue,buildingAt} from './locator.mjs';
import {flightLanding} from '../colossus/returnWalk.mjs';
const PI=Math.PI;
export const views=[
 ['中轴南草坪','怀士堂',-289.4,0,133.4,-.20,.102],
 ['北门广场','国立中山大学牌坊',-118.8,0,-702,-.187,.121],
 ['逸仙路','南门林荫道',-391.3,0,644,PI-.20,.045],
 ['惺亭','十字草坪',-247,0,-73.9,-.20,.045],
 ['乙丑进士牌坊','八角亭',-292.7,0,-39.2,-1.76,.071],
 ['马丁堂','格兰堂',-202,0,-13.7,-.20,.126],
 ['南校园图书馆','西入口',-192.7,0,-37,1.37,.142],
 ['松园湖','善思堂',-38,0,-262,-2.3,.153],
 ['松涛园','弧形廊窗',53,0,-211,2.8,.205],
 ['体育馆','北区球场',148,40,-258,-2.87,-.243],
 ['东区宿舍','161 · 162 栋',321,49,-171,2.95,-.251],
 ['学五食堂','园东生活区',305,0,62,1.68,.203],
 ['园东湖','熊德龙学生活动中心',136,0,157,2.084,.082],
 ['英东体育馆','中区球场',47,0,152,-2.23,.133],
 ['游泳区','露天泳池',161,16,-14,-2.61,-.357],
 ['东运动场','田径场与看台',-47,0,218,1.33,.031],
 ['文科楼','中文堂',-255,0,359,-2.826,.15],
 ['东门','新港西路',260,0,268,.593,.052],
 ['红楼中轴','向北航拍',-332,202,346,PI-.205,-.523],
 ['北门鸟瞰','江畔至校园',-125,131,-696,-.145,-.52],
 ['东区鸟瞰','运动场至园东湖',-75,138,377,PI-.51,-.612],
 ['宿舍鸟瞰','园东街坊',416,127,172,-2.96,-.67],
 ['全图俯瞰','北朝上',0,1589,26,PI,-1.557],
 ['怀士堂南面','后厅与校训',-314.2,0,255.6,PI-.20,.082],
 ['南门','新港西路入口',-404.4,0,711,PI-.193,.16],
 ['梁銶琚堂','东侧门廊',-326.18,0,251.99,-1.599,.219],
 ['中文堂','双山墙长廊',-188,0,360,-3.042,.285],
 ['锡昌堂','转角廊道',-195,0,420,2.91,.211],
 ['荣光堂','北面正门',-158.51,0,-277.1,-.235,.278],
 ['永芳堂','东翼与南草坪',-417,0,143,-2.8,.17],
 ['丰盛堂','岭南片区',-223,0,-367,-1.78,.207],
 ['北区江景','学人馆与珠江',-121,119,-349,-2.749,-.471],
 ['广寒宫','东南区 210 栋',172,0,223,0,.15],
 ['船池实验室','东南区 216 栋',95,0,318,.112,.155],
 ['黑石屋','历史建筑 306 栋',-236,0,106,.105,.165],
 ['北区四堂','林护堂与叶葆定堂',-103,32,-425,2.6,-.25]
];
// Direct links select only an existing, validated view. No arbitrary poses
// enter the controller. Stop numbers are the 1-based badges printed on F3.
export function arrival(params){
 const inside=params.get('inside');
 if(inside){
   const floor=params.get('floor')??'1';
   const f=catalogue.find(f=>f.id===inside);
   return /^[1-9][0-9]?$/.test(floor)?insideView(f,Number(floor)-1):null;
 }
 const door=params.get('entry');
 if(door)return entryView(catalogue.find(f=>f.id===door));
 const front=params.get('front');
 if(front){
   const f=catalogue.find(f=>f.id===front);
   return f?closeup(f):null;
 }
 const id=params.get('building');
 if(id){
   const f=catalogue.find(f=>f.id===id);
   return f?overview(f):null;
 }
 const stop=params.get('stop');
 return /^[1-9][0-9]?$/.test(stop||'')?views[Number(stop)-1]??null:null;
}
function mapBase(){
  const c=document.createElement('canvas');c.width=1344;c.height=2160;
  const p=c.getContext('2d');p.scale(1.5,1.5);p.translate(448,720);
  drawLandscape(p,true);
  return c;
}
export function campusAtlas(){
 let base;
 const outlines=features.map(f=>{
   const path=new Path2D();
   for(const a of f.rings){
     path.moveTo(a[0],a[1]);for(let i=2;i<a.length;i+=2)path.lineTo(a[i],a[i+1]);path.closePath();
   }
   return path;
 });
 return (p,pr,blocks,hover)=>{
   if(!base)base=mapBase();
   const {cx,cy,scale,zoom,W,H}=pr;
   p.save();p.translate(cx,cy);p.scale(scale,scale);
   p.drawImage(base,-448,-720,896,1440);
   p.lineWidth=.71/scale;p.strokeStyle='#101e28';p.textAlign='center';p.textBaseline='middle';
   for(const f of features){
     const l=blocks[6*f.index+5],path=outlines[f.index];
     p.fillStyle=l>.91?'#622923':l>.38?'#b24c30':l>.03?'#ce8050':f.district?
       historical.has(f.style)?'#ce8d71':f.style==='dorm'?'#d0b67e':'#aab4bc':'#54616b';
     p.fill(path,'evenodd');p.stroke(path);
   }
   if(hover){
     const path=outlines[hover.index];
     p.fillStyle='#ffcc7161';p.fill(path,'evenodd');
     p.strokeStyle='#fff2b8';p.lineWidth=2.1/scale;p.stroke(path);
   }
   const occupied=[];
   p.font='600 '+(10.5/scale)+'px "Microsoft YaHei",sans-serif';
   if(zoom>1.17)for(const f of features){
     if(!f.district||f.name.endsWith(' 栋')&&zoom<3.2)continue;
     const x=cx+f.x*scale,y=cy+f.z*scale,txt=f.name.replace(' 栋','').replace('科技文化交流中心（学人馆）','学人馆');
     if(x<1||x>W-1||y<2||y>H-2||occupied.some(a=>Math.abs(a[1]-y)<12&&Math.abs(a[0]-x)<a[2]+txt.length*5))continue;
     occupied.push([x,y,txt.length*5]);p.lineWidth=2.45/scale;p.strokeStyle='#18232ee3';
     p.strokeText(txt,f.x,f.z);p.fillStyle='#fff2df';p.fillText(txt,f.x,f.z);
   }
   p.restore();
 };
}
export function startTour({camState,stageMod,s,giant,canvas,showToast}){
  const c=metricState(camState),grid=metricGrid(stageMod.grid);
  giant.campusAtlas=campusAtlas();
  giant.campusAt=(x,z)=>{
    const f=buildingAt(x,-50,z);
    return f?.district?f:null;
  };
  giant.visitBuilding=f=>go(overview(f));
  const initial=arrival(new URLSearchParams(location.search));
  if(initial)giant.onCampusEntry=()=>go(initial);
  const button=document.createElement('button');
  button.id='campusVisit';button.innerHTML='<svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true"><circle cx="10" cy="10" r="8" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M15 5 12 12 5 15 8 8Z" fill="currentColor"/></svg>校园导览 <kbd>F3</kbd>';
  button.type='button';button.setAttribute('aria-expanded','false');button.title='中山大学南校园 · 选择步行地点或鸟瞰视角';
  document.getElementById('cityChart').append(button);
  const sheet=document.createElement('dialog');sheet.id='campusTour';
  sheet.setAttribute('aria-label','中山大学南校园导览');
  sheet.innerHTML='<header><div><small>AFTERSHOCK &nbsp; / &nbsp; 广州 · 康乐园</small><h2>中山大学南校园</h2></div><button class="tourClose" aria-label="关闭导览">×</button></header><div class="tourFind"><input type="search" maxlength="32" placeholder="搜索楼号或建筑名，如 335、广寒宫" aria-label="搜索楼号或建筑名" autocomplete="off" spellcheck="false"><button type="button" class="showAll">全部建筑</button><button type="button" class="showTrips" hidden>返回导览</button></div><div class="tourGrid"></div><div class="tourResult" hidden><div class="tourAngles"><span class="catalogueNote"></span><div role="group" aria-label="抵达视角"><button type="button" data-near="0" aria-pressed="true">楼外俯瞰</button><button type="button" data-near="1" aria-pressed="false">近看立面</button><button type="button" data-near="3" aria-pressed="false">步行入口</button><button type="button" data-near="2" aria-pressed="false">进入室内</button></div><select class="roomFloor" hidden aria-label="选择楼层"></select></div><div class="tourGrid matches"></div></div><footer><span>选择地点直接前往，保留本局破坏。按 F 切换飞行。</span><span>地图数据 © OpenStreetMap 贡献者 · ODbL</span></footer>';
  document.body.append(sheet);
  entryControls({s,c,giant,sheet,showToast});
  const resetKeys=()=>{c.keys.clear();c.mouseDownL=c.mouseDownR=c.dragging=false;};
  function close(){
    resetKeys();
    if(sheet.open)sheet.close();
    button.setAttribute('aria-expanded','false');
    button.blur();
  }
  function go(view){
    if(giant.g||!giant.enabled()||c.paused){close();return;}
    if(!view){close();showToast('此楼层已没有安全落脚点，换一层试试');return;}
    const room=view[7];
    if(room?.entry){
      view=entryView(room.f,grid,rubbleWalk(s,stageMod));
      if(!view){close();showToast('入口被阻挡或塌陷，可选楼外俯瞰');return;}
    }else if(room){
      view=insideView(room.f,room.j,grid,rubbleWalk(s,stageMod));
      if(!view){close();showToast('此楼层已没有安全落脚点，换一层试试');return;}
    }
    const [name,subtitle,x,y,z,yaw,pitch]=view;
    c.fly=!room&&y>0;c.vel=[0,0,0];c.grapple=null;c.stepLift=0;c.easeClimb=true;
    c.at=room||c.fly?[x,y,z]:flightLanding(grid,[-448,448,-720,720],[x,level(x,z)+1.75,z],yaw);
    c.yaw=yaw;c.pitch=pitch;
    const mode=document.getElementById('btnMode');
    mode.textContent=c.fly?'Fly [F]':'Walk [F]';mode.classList.toggle('on',c.fly);
    close();showToast(name+' · '+subtitle);
    c.keys.clear();
  }
  function show(){
    if(sheet.open){close();return;}
    if(c.paused||!giant.enabled())return;
    if(giant.g){showToast('按 I 恢复人形后可快速前往新地点');return;}
    if(document.body.classList.contains('guide-open'))document.getElementById('atlasClose')?.click();
    if(document.pointerLockElement===canvas)document.exitPointerLock?.();
    resetKeys();library(false);button.setAttribute('aria-expanded','true');sheet.showModal();sheet.scrollTop=0;
  }
  for(let i=0;i<views.length;i++){
    const [name,hint,,fly]=views[i],b=document.createElement('button');
    b.innerHTML='<em>'+String(i+1).padStart(2,'0')+'</em><span><b>'+name+'</b><small>'+hint+'</small></span>';
    b.dataset.spot=String(i);if(fly)b.className='aerial';
    b.addEventListener('click',()=>go(views[i]));sheet.querySelector('.tourGrid').append(b);
  }
  const search=sheet.querySelector('input'),all=sheet.querySelector('.showAll'),trips=sheet.querySelector('.showTrips');
  const group=sheet.querySelector('.tourGrid'),panel=sheet.querySelector('.tourResult'),matches=sheet.querySelector('.matches');
  const note=sheet.querySelector('.catalogueNote');
  let angle=0;
  const floors=sheet.querySelector('.roomFloor');
  floors.addEventListener('change',()=>library(true));
  const angles=sheet.querySelectorAll('[data-near]');
  for(const btn of angles)btn.addEventListener('click',()=>{
    angle=Number(btn.dataset.near);
    for(const a of angles)a.setAttribute('aria-pressed',String(btn===a));
    const top=matches.scrollTop;
    library(true);matches.scrollTop=top;
  });
  all.textContent='全部建筑 · '+catalogue.length;
  function library(open){
    group.hidden=open;panel.hidden=!open;all.hidden=open;trips.hidden=!open;
    if(!open){search.value='';return;}
    matches.replaceChildren();
    const indoor=angle===2,street=angle===1,door=angle===3;
    let results=lookup(search.value);
    if(door)results=results.filter(f=>!f.collar);
    floors.hidden=!indoor;
    let j=0;
    if(indoor){
       const old=floors.selectedIndex;
       results=results.filter(f=>!f.collar);
       const count=results.reduce((n,f)=>Math.max(n,f.floors),0);
       if(floors.options.length!==count){
          floors.replaceChildren();
          for(let k=1;k<=count;k++)floors.add(new Option(k+' 楼',String(k)));
       }
       j=Math.min(Math.max(0,old),Math.max(0,count-1));
       if(count)floors.selectedIndex=j;
       results=results.filter(f=>f.floors>j);
    }
    note.textContent=results.length?(results.length+(door?' 栋 · Y 开关门':indoor?' 栋 · [ / ] 换层':' 个结果 · 按 F 落地')):
       indoor||door?'此处没有室内空间，可选“近看立面”查看地标。':'没有匹配的楼号或名称，试试“图书馆”或“210”。';
    for(const f of results){
      const b=document.createElement('button'),label=document.createElement('b'),sub=document.createElement('small');
      b.type='button';b.dataset.building=f.id;
      const coded=/[a-z]/i.test(f.id);
      label.textContent=f.name;
      sub.textContent=(coded?'游戏编号 '+f.id:f.name.endsWith(' 栋')?'校图楼号':f.id)+' · '+(door?'步行入口 · '+usage[useOf(f,0)]:indoor?usage[useOf(f,j)]+' · '+(j+1)+' / '+f.floors+' 楼':f.partial?'边界局部':street?'近看立面':'楼外俯瞰');
      b.append(label,sub);b.title=f.id+' · '+f.name;
      b.addEventListener('click',()=>go(door?entryView(f):indoor?insideView(f,j):street?closeup(f):overview(f)));matches.append(b);
    }
    matches.scrollTop=0;
  }
  all.addEventListener('click',()=>{library(true);search.focus();});
  trips.addEventListener('click',()=>library(false));
  search.addEventListener('input',()=>library(!!search.value.trim()));
  search.addEventListener('keydown',e=>{
    if(e.key==='Enter'&&!e.isComposing&&!panel.hidden){
      e.preventDefault();matches.querySelector('button')?.click();
    }
  });
  button.addEventListener('click',()=>{button.blur();show()});
  sheet.querySelector('.tourClose').addEventListener('click',close);
  sheet.addEventListener('cancel',e=>{e.preventDefault();close()});
  sheet.addEventListener('click',e=>{if(e.target===sheet)close()});
  window.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.metaKey||e.altKey)return;
    if(e.code==='F3'){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)show();return;}
    if(!sheet.open){
      if(!giant.g&&!c.paused&&giant.enabled()&&(e.code==='BracketLeft'||e.code==='BracketRight')&&
        !document.body.classList.contains('guide-open')&&!e.target?.matches?.('input,textarea,select')){
        const [x,y,z]=c.at,f=buildingAt(x,y,z);
        if(!f?.district||f.collar||y<f.top||y>f.top+f.height)return;
        e.preventDefault();e.stopImmediatePropagation();if(e.repeat)return;
        const j=Math.floor((y-f.top)/f.rise)+(e.code==='BracketRight'?1:-1);
        if(j<0||j>=f.floors)showToast(f.name+(j<0?' ·  已在首层':' ·  已在顶层'));
        else go(insideView(f,j));
      }
      return;
    }
    if(e.isComposing){e.stopImmediatePropagation();return;}
    if((e.target===search||e.target===floors)&&e.key!=='Escape')return;
    e.stopImmediatePropagation();
    if(e.code==='Escape'){e.preventDefault();close();}
  },true);
}

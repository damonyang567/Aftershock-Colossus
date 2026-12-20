// Spawn owns the actual immersive-session request and browser permission.
// This guide does not imply that the visitor's browser passed its checks.
import {box,button,label,center,flex,hide,press,paper,plate} from './art.js';
import {dress,write} from './kept.js';
import {xr} from './headset.js';
import {pad,fence} from './pad.js';
const copy=(px,weight=650,ink=paper)=>'font:'+weight+' '+px+'px/1.34 sans-serif;color:'+ink+';pointer-events:none;';
function goggles(){
 const notch=box('position:absolute;bottom:-5px;left:50%;width:8px;height:7px;background:#181a1e;transform:translateX(-50%) rotate(45deg);border-left:2px solid #fff9e8;border-top:2px solid #fff9e8;');
 return box('position:relative;pointer-events:none;flex:none;width:22px;height:13px;border:2px solid #fff9e8;border-radius:4px 4px 5px 5px;',[notch]);
}
export function vrSetup(){
 const caption=label('VR setup',copy(15,800)),mark=goggles(),hit=button([mark,caption]);
 const head=box(flex+'gap:12px;margin-bottom:clamp(5px,1.6vh,12px);',[goggles(),label('Play in VR',copy(25,950))]);
 const start=label('Load a map. On foot, use the goggles below Like.',copy(16,750));
 const device=(name,action)=>box(flex+'flex-wrap:wrap;align-items:baseline;column-gap:9px;',[
  label(name,copy(15,850,'#ff996f')+'min-width:82px;'),label(action,copy(15,550)+'flex:1 1 172px;')
 ]);
 const callout=box('display:flex;flex-direction:column;gap:clamp(4px,1.2vh,9px);margin:clamp(6px,2vh,15px) 0;padding:clamp(7px,1.7vh,13px) 13px;border-left:3px solid #ff6135;background:#fff1;',[
  device('Vision Pro','In Safari, pinch the goggles.'),
  device('Quest','Point and pull the trigger.')
 ]);
 const help=label('Choose Allow if asked. If VR closes or the goggles shake, try again. No goggles after a crash? Wait 2 minutes, then reload.',copy(14,550,'#e7e5e1'));
 const base=press+center+'height:46px;flex:none;border-radius:5px;';
 const ok=button([label('Back',copy(15,750))],base+'padding:0 17px;border:1px solid #ffffff42;background:#fff1;&:hover{background:#fff3;}');
 const load=button([label('Load Riptide solo',copy(16,900))],base+'flex:1 0 auto;padding:0 10px;background:linear-gradient(115deg,#e94421,#bc2e12);&:hover{filter:brightness(1.2);}');
 const actions=box(flex+'gap:9px;flex-wrap:wrap;margin-top:clamp(9px,2.2vh,17px);',[load,ok]);
 const card=spawn({style:plate+'position:relative;pointer-events:auto;width:min(100%,506px);max-height:100%;overflow-y:auto;padding:clamp(10px,min(4vh,3vw),26px);border-top:3px solid #f6633b;',scroll:{},children:[head,start,callout,help,actions]});
 const shade=button([card]);
 return {hit,caption,mark,ok,load,shade,card,open:false};
}
export function paintVR(v,portrait,second,size,height,edge){
 const small=portrait||second,mini=portrait||canvas.width<545;
 const align=second?(canvas.width<750?'right:'+Math.ceil(size*7.45)+'px;':'left:0;'):'right:0;';
 write(v.caption,small?'VR':'VR setup');
 dress(v.mark,mini?hide:'position:relative;pointer-events:none;flex:none;width:22px;height:13px;border:2px solid #fff9e8;border-radius:4px 4px 5px 5px;');
 dress(v.caption,copy(size,850)+'white-space:nowrap;');
 dress(v.hit,xr.active?hide:press+center+plate+'gap:7px;flex:none;white-space:nowrap;border-color:#ff936aa6;height:'+height+
  'px;min-width:'+(mini?38:65)+'px;'+(portrait?'':'padding:0 10px;position:absolute;'+align+'top:'+(height+6)+'px;')+
  '&:hover{background:#532f21;border-color:#ffa080;}&:active{transform:translateY(1px);}');
 const [x,y,w,h]=canvas.safeArea;
 v.style='position:absolute;inset:0;z-index:6800;pointer-events:auto;background:#05080baf;'+center+
  'padding:'+(y+12)+'px '+(Math.max(canvas.width-x-w,edge)+12)+'px '+(canvas.height-y-h+12)+'px '+(x+12)+'px;';
 if(v.open)dress(v.shade,v.style);
}
export function stepVR(v,pressed){
 if(!v.open){
  if(xr.active||!pressed(v.hit))return false;
  v.open=true;v.card.scroll.y=0;dress(v.shade,v.style);fence();
 }else{
  // A real VR session always wins. Ignore the underlying menu and never
  // turn a controller close or a held action into a private room launch.
  const launch=!xr.active&&!pad.B.pressed&&!pressed(v.ok)&&pressed(v.load);
  if(launch||xr.active||pressed(v.ok)||pressed(v.shade)||pad.B.pressed||pad.A.pressed){
   v.open=false;dress(v.shade,hide);fence();
   if(launch)return 'riptide';
  }
 }
 return true;
}

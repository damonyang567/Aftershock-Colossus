import {dress,write} from './kept.js';
import {keyHints} from './bindings.js';
import {pad as controller,glyph,releaseHint} from './pad.js';
import {stuntStrip} from './padHud.js';
import {brow,rail as sideRail} from './rounds.js';
import {state as s} from '../state.js';
import {rail,finish,gateHalf,ledge,releaseReady,girderHeight,lowLimit} from './dive.js';
const off='display:none;pointer-events:none;',fix='position:absolute;pointer-events:none;';
const mono='font:700 11px ui-monospace,monospace;letter-spacing:1.35px;';
const shade='text-shadow:0 2px 6px #061220c9;';
const cream='#fffaf1',ice='#8dffd0',corn='#ffc35c',red='#ff9068';
const num=x=>Math.round(x).toString().replace(/\B(?=(\d{3})+(?!\d))/g,',');
const box=children=>spawn(children?{style:off,children}:{style:off,text:' '});
const route=box(),title=box(),tip=box(),tag=box(),read=box(),unit=box(),clear=box();
const note=box([route,title,tip,tag]),speed=box([read,unit,clear]);
const mark=box(),zone=box(),slot=box(),railLine=box([slot,zone,mark]),cue=box(),caption=box();
const posts=[box(),box()];
const gauge=h=>Math.min(1,Math.max(0,(34.2-h)/34.1));
function gate(p){
 const lens=s.streetLens;
 if(!p||!p.passed||p.done||!lens||p.z>finish-3.35){
  for(const post of posts)dress(post,off);
  return;
 }
 const a=lens.at,r=lens.rotation,w=canvas.width,h=canvas.height;
 const sy=Math.sin(r.y),cy=Math.cos(r.y),sp=Math.sin(r.x),cp=Math.cos(r.x),sr=Math.sin(r.z),cr=Math.cos(r.z);
 const focus=.5*h/Math.tan(.5*lens.camera);
 for(let i=0;i<2;i++){
  const x=ledge[0]+(2*i-1)*gateHalf-a.x,y=2.61-a.y,z=finish-a.z;
  const dx=x*cy-z*sy,dz=-x*sy-z*cy,dy=cp*y-sp*dz,depth=cp*dz+sp*y;
  const u=.5*w+(dx*cr+dy*sr)*focus/depth,v=.5*h+(dx*sr-dy*cr)*focus/depth;
  const post=posts[i];
  if(!Number.isFinite(u+v)||depth<.6||u<9||u>w-9||v<21||v>h-12){dress(post,off);continue;}
  const size=h<480?6:9;
  dress(post,fix+'left:'+Math.round(u-size*.5)+'px;top:'+Math.round(v-6)+'px;width:'+size+'px;height:'+size+
   'px;border-right:3px solid #fffacf;border-bottom:3px solid #fffacf;transform:rotate(45deg);filter:drop-shadow(0 1px 2px #321207cf);opacity:.94;');
 }
}
let shown=false;
export function wingDial(p,phone,small,wide){
 if(p||shown)gate(p);
 if(!p){
  if(shown)for(const q of [note,speed,railLine,cue,caption])dress(q,off);
  shown=false;return;
 }
 const ready=p.stage==='ready',done=!!p.done,win=p.stage==='clear';
 const tiny=phone||small||wide,w=canvas.width,h=canvas.height;
 const inset=tiny?15:34,cap=brow()+(tiny?18:32);
 const under=p.gap==='under',close=p.gap==='razor',f=p.forecast;
 const release=p.press&&releaseReady(f),high=f>14.76;
 // Give a slow trigger time to travel. Keep HOLD on the gauge until
 // the actual low pass opens, even during this advance notice.
 const prepare=p.press&&f>girderHeight&&f<=10.25;
 const ink=done?(win?ice:red):p.passed?ice:!ready&&f<=lowLimit&&!p.gap?red:release?ice:corn;
 const dist=Math.max(0,Math.ceil(finish-p.z));
 const gap=under?(p.train?'Under the train':'Under the tracks'):close?(p.train?'Skimmed the roof':'Over the rails'):(p.train?'Over the train':'Over the tracks');
 const textColor='color:'+cream+';';
 const border='border-left:3px solid '+ink+';';
 const sheet='background:linear-gradient(105deg,#06111df0,#101722bd);border-radius:2px;box-shadow:0 3px 9px #02091226;';
 const side=tiny?13:18;
 const place='left:calc(env(safe-area-inset-left) + '+inset+'px);top:calc(env(safe-area-inset-top) + '+cap+'px);';
 const pad=w<450?11:14;
 const blocked=controller.active&&!done&&releaseHint();
 shown=true;
 dress(note,fix+place+border+sheet+'padding:'+pad+'px '+side+'px;display:flex;flex-direction:column;gap:5px;max-width:'+Math.max(194,Math.min(w-inset*2-(tiny?88:70),435))+'px;');
 dress(route,mono+'color:'+ink+';font-size:'+(tiny?10:12)+'px;');
 write(route,done?(win?'FALL LINE   /   CLEAR':'FALL LINE   /   RUN OVER'):ready?'FALL LINE   /   RELAY TOWER':'FALL LINE   /   '+dist+' M');
 dress(title,textColor+'letter-spacing:-.6px;font:850 '+(tiny?18:done||ready?27:21)+'px sans-serif;line-height:1.1;');
 const click=phone?'Hold DIVE':'Hold click';
 write(title,ready?'Jump into the collapse':done?(win?'$'+num(p.score):p.reason):
    p.passed?'Find the two flares':p.z>=rail-4?'Through the gap':p.press?(release?'Open your wings':f<=lowLimit?'Pull up':
     prepare?'Get ready to release':'Line up between supports'):high?'Clear the train':f>6.43?'Watch the rails':'Fly under the train');
 dress(tip,'color:#e6ecf2;font:550 '+(tiny?controller.active?14:12:15)+'px sans-serif;line-height:1.35;white-space:pre-wrap;');
 if(ready){
  write(tip,controller.active?blocked||'Tap '+glyph('RT')+' to go over.\nHold and release on green to go under.':
   keyHints((phone?'Tap DIVE':'Click')+' to go over the train.\n'+click+' and release on green to go under.'));
 }else if(done){
  const bridge=p.hit&&Math.abs(p.hit.z-rail)<3;
  write(tip,win?gap+'    ·    '+p.done.air.toFixed(2)+' s    ·    '+Math.round(p.peak*3.6)+' km/h':
   bridge&&p.hit.y<girderHeight?'Fly straight between the supports.':
   bridge?'Release just as the gauge turns green.':!p.hit?'Pass between the flares below 12 m.':'Open the wing sooner or pull up.');
 }else if(controller.active){
  write(tip,blocked||(p.passed?'Pass between the flares below 12 m':p.z>=rail-4?'Keep your wings level':
   f<=lowLimit?glyph('A')+' / '+glyph('LT')+' Pull up':
   p.press?'Release '+glyph('RT')+' on green':glyph('RT')+' Dive    '+glyph('LT')+' Pull up'));
 }else{
  write(tip,p.passed?gap+'    ·    '+(s.status?.block?.down||0)+' buildings down':p.z>=rail-4?'Keep your wings level':p.press?'Release on green for the low pass':'Stay between the buildings');
 }
 const showTag=done||ready&&!controller.active;
 dress(tag,showTag?'margin-top:5px;font:700 '+(controller.active?14:tiny?10:12)+'px sans-serif;color:'+ink+';white-space:pre-line;':off);
 if(showTag){
  const result=(win&&p.pb?'Best flight   ·   ':'')+'Back next round';
  write(tag,controller.active?result:keyHints(ready?(phone?'Fly between the flares below 12 m':'A / D   Bank     Space   Pull up     F   Camera     E   Back'):
   result+'   ·   '+(phone?'EXIT':'E to exit')));
 }
 dress(speed,done?off:fix+'right:'+inset+'px;top:calc(env(safe-area-inset-top) + '+cap+'px);text-align:right;'+shade+textColor);
 dress(read,'font:900 '+(tiny?27:44)+'px sans-serif;line-height:1;letter-spacing:-1px;');write(read,ready?'61':Math.round(p.v*3.6).toString());
 dress(unit,mono+'color:'+corn+';margin-top:1px;');write(unit,ready?'M DROP':'KM/H');
 dress(clear,ready?off:'font:700 '+(tiny?11:14)+'px ui-monospace,monospace;margin-top:6px;');
 write(clear,p.y.toFixed(1)+' M');
 const bottom=controller.active?stuntStrip(caption,done?['X','Exit']:['L','Bank','A','Pull up','Y','Camera','X','Exit']):0;
 const meter=!ready&&!done&&!p.gap&&p.press&&p.z<rail-13;
 if(meter){
  const [left,,available]=canvas.safeArea;
  const span=controller.active?Math.min(available,w-left-sideRail()):w;
  const width=Math.min(322,span-(phone?132:50));
  const x=(controller.active?left:0)+(span-width-(wide&&phone?64:0))*.5;
  const y=controller.active?bottom+18:phone&&!wide?Math.min(259,Math.round(h*.331)):tiny?(wide?28:109):62;
  const pos=gauge(f);
  dress(slot,fix+'height:100%;width:100%;border-radius:3px;background:#121b29bc;box-shadow:0 1px 6px #09162477;');
  dress(zone,fix+'left:'+100*gauge(girderHeight)+'%;width:'+100*(gauge(lowLimit)-gauge(girderHeight))+'%;height:100%;border-radius:2px;background:'+ice+';');
  dress(mark,fix+'left:'+Math.round(width*pos-2)+'px;top:-5px;bottom:-5px;width:4px;background:white;box-shadow:0 1px 5px #081119;');
  dress(railLine,fix+'bottom:'+y+'px;height:7px;width:'+width+'px;left:'+Math.round(x)+'px;');
  const command=release?'RELEASE':f<=lowLimit?'PULL UP':'HOLD';
  const call=controller.active?command+'  '+glyph(f<=lowLimit?'A':'RT'):command;
  dress(cue,fix+'bottom:'+(y+15)+'px;left:'+x+'px;text-align:center;width:'+width+'px;'+shade+'font:900 '+(release?22:14)+'px sans-serif;letter-spacing:1.3px;color:'+ink+';');
  write(cue,call);
 }else{dress(cue,off);dress(railLine,off);}
 if(controller.active)return;
 const explain=!ready&&!done&&!tiny&&!meter;
 dress(caption,explain?fix+'bottom:29px;width:100%;text-align:center;'+shade+'font:700 14px sans-serif;'+textColor:off);
 write(caption,keyHints(p.passed?'Pass between the flares below 12 m':'A / D   Bank      Space   Pull up      F   Camera      E   Exit'));
}

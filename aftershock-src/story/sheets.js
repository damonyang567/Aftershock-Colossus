// The radio dial stays in the same place as a transmission becomes a result,
// a decision or a tape. Only this layer owns the presses under the dimmer.
import {dress,write} from '../games/kept.js';
import {rail} from '../games/rounds.js';
import {pad,glyph} from '../games/pad.js';
import {cover} from './art.js';

const ink='#0b1418',paper='#fff6dd',dim='#c6d3d3',amber='#ffb331',mint='#77f5d0',fire='#ff7754';
const fill='position:absolute;inset:0;',row='display:flex;align-items:center;',col='display:flex;flex-direction:column;';
const off='display:none;pointer-events:none;',still='pointer-events:none;',tap='pointer-events:auto;cursor:pointer;';
const shadow='text-shadow:0 2px 5px #041015ba;',sans='Arial,Helvetica,sans-serif',mono='ui-monospace,Menlo,monospace';
const text=(value,style)=>spawn({style:still+style,text:value||' '});
const group=(children,style)=>spawn({style,children});
const block=style=>spawn({style:still+style});
const px=n=>Math.round(n)+'px;';
const font=(size,weight=700,face=sans,leading=1.2)=>'font:'+weight+' '+size+'px/'+leading+' '+face+';';
const cap=(size,color)=>font(size,750,mono)+'letter-spacing:.055em;color:'+color+';';
const clamp=(lo,n,hi)=>Math.max(lo,Math.min(hi,n));
const titleWidth=t=>t.split('').reduce((n,c)=>n+(' I.,:!\'’1'.includes(c)?.32:'MOWQG@'.includes(c)?.83:.67),0);
let screen=null;

function layout(q,d){
 const [x,y,sw,sh]=canvas.safeArea||[0,0,canvas.width,canvas.height];
 const w=Math.min(sw,canvas.width-x-rail()),h=sh,n=d.choices?.length||0;
 const split=w>=492&&(h<523||h<622&&n>=5||h<675&&d.nav||h<690&&n>=7||h<630&&q.phase==='ending');
 const tall=!split&&(w<692||w<h*.99),tight=h<680||w<305;
 // The same account can move to a second page between paint and input.
 // Capture this page's seat once, including the empty spectator frame.
 const viewer=typeof me==='undefined'?null:me;
 const owner=q.phase==='paused'&&!!viewer?.builds&&!viewer?.guest;
 const inset=Math.round(split?clamp(10,w*.033,46):tall?clamp(10,w*.048,38):clamp(34,w*.071,154));
 const gap=split?Math.round(clamp(16,w*.05,68)):0;
 const width=Math.round(split?Math.min(w-2*inset,1220):tall?Math.min(w-2*inset,550):clamp(390,w*.51,642));
 const left=split||tall?Math.round(x+(w-width)/2):x+inset;
 const panel=split?Math.round((width-gap)*.48):width,actions=width-(split?panel+gap:0);
 const dense=tight||split,compact=panel<343||dense,tiny=tall&&h<510;
 const busy=!split&&n>=5&&(h<750||n>=7&&h<820)||!split&&q.phase==='ending'&&h<800;
 const top=owner&&!split&&left-x<81?61:0;
 return {width,left,top:top+y,h:h-top,owner:owner&&split&&left-x<81,split,tall,dense,compact,tiny,busy,gap,panel,actions,
  size:dense?panel<300?14:16:tall?17:clamp(17,Math.round(width/26),21),
  rhythm:tiny?4:dense?8:busy?10:tall?14:clamp(12,Math.round(h*.021),24),
  room:tiny?3:dense?5:busy?7:tall?8:12,move:!viewer?.reduceMotion};
}

// Keep a patch of real sky over a phone. On wide glass, leave the radio and
// the train clear of the type. Pause keeps the live scene behind the wash.
function scene(d,l,q){
 const plate=d.image,poster=plate===cover;
 const art=plate?'background:'+ink+' url("'+plate+'") '+(poster?l.tall?'80% 38%':'71% 43%':q.phase==='ending'&&l.tall?'81% 44%':'58% 44%')+' / cover no-repeat;':'';
 const fade=l.tall?(l.h>680?'linear-gradient(0deg,#071218,#071218f5 39%,#071319a8 60%,#0713190d 91%)':'linear-gradient(0deg,#071218f7,#08151cec 47%,#071319b0 69%,#08131940 98%)'):
  l.split?'linear-gradient(100deg,#061117fa,#0a151dcc 44%,#07131950),linear-gradient(0deg,#06111798,#06101708 70%)':
  'linear-gradient(90deg,#061016f2 0%,#07141bdf 21%,#07151cb0 39%,#07151c33 61%,#070d1108 80%),linear-gradient(0deg,#030b10aa,#05101600 37%)';
 const photo=block(fill+art+(plate&&l.tall?'bottom:auto;height:64%;':''));
 const busy=l.tall&&((d.choices?.length||0)>=5||l.h<530||!plate);
 const veil=block(fill+'background:'+(busy?'linear-gradient(100deg,#06121870,#06121812),':'')+fade+(plate?'':',#07131940')+';');
 return group([photo,veil],fill+still+'overflow:hidden;'+(plate?'background:'+ink+';':''));
}

// Three knocks. The same short / long / medium signal on every dial.
function knocks(color,small){
 const bars=[.56,1,.75].map(v=>block('width:'+(small?3:4)+'px;height:'+px((small?18:23)*v)+'background:'+color+';transform:skewX(-9deg);'));
 return group(bars,row+'gap:'+(small?3:4)+'px;flex:none;'+still);
}
function title(d,l,q){
 const color=q.phase==='failed'?fire:q.phase==='won'?mint:amber;
 const name=(d.title||'').toUpperCase(),eyebrow=d.eyebrow||'';
 const mark=eyebrow&&group([knocks(color,l.compact),text(eyebrow,cap(l.compact?12:14,color)+'min-width:0;white-space:normal;')],row+'gap:'+(l.compact?9:13)+'px;'+shadow);
 const max=Math.min(l.dense?45:l.busy?60:81,Math.round(l.panel*(l.compact?.129:.147)));
 const one=Math.floor(l.panel*1.035/Math.max(1,titleWidth(name)));
 const size=one>=max*.75?Math.min(max,one):Math.min(max,Math.round(one*1.69));
 // The extra width is taken back by the horizontal compression.
 const headline=name&&text(name,font(Math.max(23,size),950,sans,.99)+'width:105%;transform-origin:left bottom;transform:skewX(-5deg) scaleX(.91);'+
  'color:'+paper+';letter-spacing:-.046em;text-wrap:balance;overflow-wrap:anywhere;'+shadow);
 return group([...(eyebrow?[mark]:[]),...(name?[headline]:[])],col+'gap:'+px(l.room+1));
}
function result(d,l){
 const medals=d.medals||[],inline=l.panel>=425&&medals.length===3;
 const timing=[];
 if(d.score)timing.push(text(d.score,font(l.compact?29:38,850,mono,1)+'letter-spacing:-.065em;color:'+paper+';white-space:nowrap;'));
 if(d.sub&&d.score)timing.push(text(d.sub,font(l.compact?14:16,700)+'color:'+mint+';'));
 // Each earned star is already legible on the first frame. The three
 // small strikes are a flourish only. Reduced motion gets the final stamp.
 const bits=medals.map((m,i)=>{
  const star=text(m.won?'★':'☆',font(l.compact?19:23,700,sans,1)+'color:'+(m.won?amber:'#b7c5c9')+';'+
   (m.won&&l.move?'@media (prefers-reduced-motion:no-preference){animation:airStar .18s '+(i*.06)+'s ease-out backwards;}@keyframes airStar{from{opacity:.74;transform:scale(.82) rotate(-8deg)}65%{opacity:1;transform:scale(1.09)}}':''));
  const label=text(m.label,font(l.panel<300?12:l.compact?13:14,700)+'color:'+(m.won?paper:dim)+';text-align:center;');
  return group([star,label],col+'align-items:center;gap:3px;min-width:0;flex:1;');
 });
 const content=[];
 if(timing.length)content.push(group(timing,(inline?col:row)+'gap:'+(inline?4:14)+'px;'+(inline?'width:32%;':'')+'min-width:0;'));
 if(bits.length)content.push(group(bits,row+'align-items:stretch;flex:1;gap:4px;'+(inline?'border-left:1px solid #e6f6f644;':'')));
 return group(content,(inline?row:col)+'gap:'+px(l.compact?7:13)+'padding:'+px(l.compact?8:14)+
  'border-top:1px solid #c6e9f443;border-bottom:1px solid #c6e9f443;background:#07141b6e;');
}
function windows(d,l){
 const size=l.panel<335?12:l.compact?13:14;
 const cards=d.windows.map(item=>{
  const on=item.on,color=on?amber:'#84a1ae';
  const pane=block('width:19px;height:16px;border:1px solid '+color+';border-radius:2px;'+
   (on?'background:linear-gradient(90deg,transparent 45%,#714727 45% 55%,transparent 55%),linear-gradient(0deg,#ffc354 44%,#714727 44% 56%,#ffe2a1 56%);box-shadow:0 0 12px #ffbd554f;':'background:#081418;'));
  const name=text(item.name,font(size,on?750:600,sans,1.12)+'text-align:center;overflow-wrap:anywhere;color:'+(on?paper:dim)+';');
  return group([pane,name],col+'align-items:center;gap:5px;padding:8px 3px 7px;min-width:0;flex:1;border-top:2px solid '+color+
   ';background:'+(on?'#432e1fe8':'#0b1e28e8')+';border-radius:2px;');
 });
 return group(cards,row+'align-items:stretch;gap:5px;');
}
function narration(q,d,l,live){
 const parts=[],speaker=d.face||'',quote=live||speaker&&d.detail;
 const size=l.size+(q.phase==='choice'||q.phase==='ending'?1:0);
 if(quote){
  const ruler=block('flex:1;height:7px;background:repeating-linear-gradient(90deg,#96efdb77 0 1px,transparent 1px 6px);');
  const name=text(speaker.toUpperCase(),cap(l.compact?13:14,mint)+'white-space:nowrap;');
  parts.push(group([name,ruler],row+'gap:12px;max-width:148px;'));
  if(live)live.speaker=name;
 }
 if(d.detail||live){
  // Reserve the complete radio slot once. Changing speakers must leave
  // a thumb on the same button, even when a long line becomes a whisper.
  const leading=l.compact?1.23:1.32;
  const lines=l.panel>=size*24?2:l.panel>=size*16?3:4;
  const body=text(d.detail,font(size,quote||q.phase==='ending'?500:650,sans,leading)+
   (live?'height:'+px(Math.ceil(lines*size*leading))+'flex:none;':'')+
   'color:#fff9ef;white-space:pre-line;overflow-wrap:anywhere;'+shadow);
  if(live)live.body=body;
  // In an epilogue the first paragraph is prose. Credit only the last
  // spoken line to the name on the radio.
  if(q.phase==='ending'&&d.sub)parts.unshift(body);else parts.push(body);
 }
 if(d.sub&&!d.score)parts.push(text(d.sub,font(l.compact?14:l.tall?16:17,550,sans,1.3)+'color:'+dim+';white-space:pre-line;'+shadow));
 return group(parts,col+'gap:'+px(l.compact?4:7));
}
function subtitles(live,q,d){
 const line=q.profile?.captions&&q.radio?.[1]?q.radio:null;
 write(live.speaker,((line?line[0]:d.face)||' ').toUpperCase(),true);
 write(live.body,(line?line[1]:d.detail)||' ',true);
}
function pager(d,l,keys){
 function step(id,direction){
  const b=spawn({press:{},style:row+tap+'justify-content:center;height:48px;min-width:51px;border-radius:3px;background:#1b3039de;'+
    'border:1px solid #bad5db4c;color:'+paper+';&:hover{border-color:'+amber+';background:#27404a;}&:active{background:#42535a;}',
    children:[block('width:11px;height:11px;border-right:3px solid '+paper+';border-top:3px solid '+paper+';transform:rotate('+(direction?45:225)+'deg);')]});
  keys.push({b,id});return b;
 }
 const label=group([...(d.tab?[text(d.tab,font(15,800)+'color:'+paper+';')]:[]),
  text((d.page||1)+' / '+(d.pages||1),font(14,700,mono)+'color:'+mint+';white-space:nowrap;')],
  row+'justify-content:center;flex-wrap:wrap;gap:2px 10px;');
 // The dial follows the current reel, including the first and last detent.
 const pos=clamp(0,((d.page||1)-1)/Math.max(1,(d.pages||1)-1),1);
 const needle=block('position:absolute;bottom:0;width:3px;height:12px;background:'+amber+';left:'+Math.round(pos*100)+'%;margin-left:-1px;');
 const dial=group([needle],'position:relative;height:6px;margin:0 3px;background:repeating-linear-gradient(90deg,#c2dce470 0 1px,transparent 1px 6px);');
 const detail=group([label,dial],col+'flex:1;min-width:0;padding:0 '+(l.panel<320?5:14)+'px;gap:8px;');
 return group([step('prevPage',false),detail,step('nextPage',true)],row+'gap:5px;');
}

function option(item,l,d,phase,keys){
 const board=d.isBoard&&item.stars!==undefined,thin=l.actions<325;
 const lines=phase==='choice'||!!item.note&&item.note.length>15||board&&thin;
 const label=text(' ',off),note=text(' ',off),arrow=text(' ',off),signal=text(' ',off);
 const wrap=group([label,note],(lines?col:row)+'flex:1;min-width:0;gap:'+(lines?2:8)+'px;justify-content:space-between;'+still);
 const b=spawn({press:{},style:off,children:[signal,wrap,arrow]});
 const control={b,id:item.id,disabled:item.disabled};
 keys.push(control);
 control.draw=selected=>{
  const active=selected&&!item.disabled;
  const color=active?ink:item.disabled?'#a9babe':paper;
  const muted=active?'#312713':item.disabled?'#9eb1b7':dim;
  const star=Number.isFinite(item.stars);
  const size=l.dense?thin?15:16:l.tall?17:clamp(17,l.size,20);
  const height=l.dense?48:l.tall?53:clamp(50,Math.round(l.h*.062),62);
  const edge=thin?11:l.dense?14:19;
  const labelText=item.label||'';
  write(label,labelText);dress(label,still+font(size,active?850:700)+'min-width:0;color:'+color+';overflow-wrap:anywhere;');
  write(note,item.note||' ');
  dress(note,!item.note?off:still+font(lines?14:thin?13:14,600,board&&!lines?mono:sans)+'color:'+muted+';'+(lines?'':'flex:none;white-space:nowrap;'));
  const shortcut=active&&pad.active?glyph('A'):'';
  write(signal,shortcut||' ');
  dress(signal,!shortcut?off:still+row+'justify-content:center;min-width:24px;height:24px;padding:0 4px;border-radius:4px;'+font(14,800)+
   'color:'+color+';border:2px solid '+color+';');
  if(star){
   const count=clamp(0,item.stars,3);
   write(arrow,'★'.repeat(count)+'☆'.repeat(3-count));
   dress(arrow,still+font(thin?15:18,700)+'color:'+(active?ink:count?amber:'#93a9b2')+';flex:none;white-space:nowrap;');
  }else{
   write(arrow,' ');
   dress(arrow,active&&!shortcut?still+'width:11px;height:11px;margin:0 4px;transform:rotate(45deg);border-right:3px solid '+ink+';border-top:3px solid '+ink+';flex:none;':off);
  }
  const style=row+'flex:none;min-width:0;min-height:'+px(height)+'gap:'+px(thin?7:12)+'padding:'+(l.dense?5:8)+'px '+edge+'px;'+
    (item.disabled?'pointer-events:auto;cursor:default;':tap)+'border-radius:2px;'+
    (active?'background:'+amber+';border-top:1px solid #ffe3a5;box-shadow:inset 0 -3px #be6618;clip-path:polygon(0 0,calc(100% - 11px) 0,100% 11px,100% 100%,0 100%);':
    'background:'+(item.disabled?'#0c1c23be':'#12252ee0')+';border-top:1px solid #d0e7e62e;'+(selected?'box-shadow:inset 3px 0 '+amber+';':''))+
    (item.disabled?'':'&:hover{background:'+(active?'#ffc960':'#284450')+';border-top-color:'+(active?'#fff0c8':'#89aaa9')+';}&:active{background:'+(active?'#ffd783':'#38505b')+';}');
  dress(b,style);
 };
 return control;
}

function build(q,d,l,key){
 const keys=[],story=[title(d,l,q)],live=q.phase==='won'&&d.followRadio?{}:null;
 if(live||d.detail||d.sub&&!d.score)story.push(narration(q,d,l,live));
 if(d.windows?.length)story.push(windows(d,l));
 if(d.score||d.medals?.length)story.push(result(d,l));
 if(d.nav)story.push(pager(d,l,keys));
 const choices=d.choices||[],rows=choices.map(v=>option(v,l,d,q.phase,keys));
 const buttons=rows.map(v=>v.b);
 // On a short phone pair the two utility actions, preserving order and a
 // full 48 px hit area. Never fold two story decisions into a shared line.
 const fold=l.h<375&&rows.length>=7||!l.split&&l.h<600&&rows.length>=4;
 const utility=v=>v.stars===undefined&&!v.note&&v.label.length<=14;
 if(fold&&l.actions>=206&&choices.slice(-2).every(utility)){
  const count=!l.split&&rows.length>=7&&d.nav&&choices.slice(-4).every(utility)?4:2;
  const pair=buttons.splice(-count);
  buttons.push(group(pair,'display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:3px;'));
 }
 const notes=group(story,col+'flex:none;width:'+px(l.panel)+'gap:'+px(l.rhythm)+(l.owner?'padding-top:57px;':''));
 const actions=group(buttons,col+'flex:none;gap:'+(l.dense?2:4)+'px;');
 const menu=group([actions,...(d.note?[text(d.note,font(14,550,sans,1.26)+'color:'+dim+';'+shadow)]:[])],col+'flex:none;width:'+px(l.actions)+'gap:'+px(l.room+2)+(rows.length||d.note?'':off));
 const align=l.tall&&rows.length?'margin:auto 0 0;':'margin:auto 0;';
 const inset=l.tiny?2:l.dense?6:l.busy?10:l.tall?Math.round(l.h*.045):24;
 const shelf=group([notes,menu],(l.split?row:col)+align+'width:100%;flex:none;gap:'+px(l.split?l.gap:l.rhythm+4)+
  'padding:'+inset+'px 0;'+(l.move?'@media (prefers-reduced-motion:no-preference){animation:airOpen .18s ease-out;}@keyframes airOpen{from{opacity:.72;transform:translateY(5px)}}':''));
 const frame=spawn({scroll:{},children:[shelf],style:'position:absolute;left:'+px(l.left)+'top:'+px(l.top)+'width:'+px(l.width)+'height:'+px(l.h)+col+
   'pointer-events:auto;overscroll-behavior:contain;overflow-x:hidden;overflow-y:auto;touch-action:pan-y;'});
 const root=spawn({press:{},children:[scene(d,l,q),frame],style:fill+'z-index:3440;pointer-events:auto;overflow:hidden;text-align:left;'});
 return {root,frame,keys,rows,key,live,index:-1,touch:null};
}
function forget(){
 const v=screen;screen=null;
 if(v)try{destroy(v.root);}catch{}
}
function retired(v){
 try{return v.root.style===undefined||v.frame.style===undefined||!v.frame.scroll||v.live&&v.live.body.style===undefined||v.keys.some(t=>!t.b.press);}catch{return true;}
}
// Release on the original page, without a drag. Ignore the old finger when
// a press opens another sheet, the screen rotates, or a live edit retires it.
function choose(v){
 for(const k of v.keys)if(k.b.press.pressed){
  v.touch=null;
  if(k.disabled)return;
  if(k.b.press.released===undefined)return k.id;
  v.touch={k,x:pointer.x,y:pointer.y,top:v.frame.scroll.y};break;
 }
 const hit=v.touch;
 if(!hit)return;
 if(Math.abs(v.frame.scroll.y-hit.top)>4||(pointer.x-hit.x)**2+(pointer.y-hit.y)**2>144){v.touch=null;return;}
 if(hit.k.b.press.released){v.touch=null;return hit.k.id;}
}
// A wide-open view of the actual destruction. The finished time is
// locked. A fresh press can go straight to the results without firing.
function afterglow(q){
 const [x,y,sw,sh]=canvas.safeArea||[0,0,canvas.width,canvas.height];
 const w=Math.min(sw,canvas.width-x-rail()),small=w<540||sh<435;
 const skip=pad.active?glyph('A')+'  Results':pointer.touch?'Results  ›':'View results  ›';
 const key=[x,y,w,sh,skip,q.revealStart,q.mission.id].join('/');
 if(!screen?.reveal||screen.key!==key||!screen.root?.press||screen.root.style===undefined){
  forget();
  const plate='background:#06171ce3;border:1px solid #fff6dd38;border-radius:4px;padding:9px 13px;';
  const stay=spawn({text:' ',press:{},style:plate+row+tap+'justify-content:center;min-height:48px;'+font(small?14:16,750)+'color:'+mint+';&:hover{background:#172e38;}'});
  const title=text('✓  '+(q.shift&&!q.shiftDone?'CALL CLEAR':'COMPLETE'),cap(small?12:14,mint));
  const prompt=text(skip,font(small?13:16,750)+'color:'+paper+';');
  const left=group([title],plate);
  const bar=group([left,stay,group([prompt],plate+row+'min-height:48px;')],'position:absolute;'+row+'justify-content:space-between;left:'+px(x+12)+'top:'+px(y+12)+'width:'+px(w-24)+still);
  const line=text('',font(small?14:18,650,sans,1.25)+'color:'+paper+';');
  const caption=group([line],plate);
  const band=group([caption],'position:absolute;'+row+'justify-content:center;left:'+px(x+15)+'bottom:'+px(canvas.height-y-sh+(small?15:30))+'width:'+px(w-30)+still);
  const root=spawn({press:{},children:[bar,band],style:fill+'z-index:3440;'+tap});
  screen={root,key,reveal:true,caption,line,plate,left,stay,armed:false};
 }
 const v=screen,r=q.profile.captions!==false&&q.radio;
 dress(v.caption,r?v.plate+'max-width:765px;'+still:off);
 write(v.line,r?r[0].toUpperCase()+'  ·  '+r[1]:' ');
 const offer=q.activeTime-q.revealStart>.65&&!q.linger;
 dress(v.left,offer?off:v.plate);
 write(v.stay,(pad.active?glyph('X')+'  ':'')+'Keep watching');
 dress(v.stay,offer?v.plate+row+tap+'justify-content:center;min-height:48px;'+font(small?14:16,750)+'color:'+mint+';&:hover{background:#172e38;}':off);
 if(v.armed&&offer&&v.stay.press.pressed)q.cmd='watch';
 else if(v.armed&&v.root.press.pressed)q.cmd='results';
 v.armed=q.activeTime-q.revealStart>.14;
}
// Keep the paused clock visible while navigating the receiver.
let watch;
function stopped(q,v){
 const paused=q?.phase==='paused'||q?.history?.some(h=>h.phase==='paused');
 if(!paused||!q?.sheet||q.hide||!q.limit){
  if(watch){try{destroy(watch);}catch{}watch=null;}
  return;
 }
 if(!watch||watch.style===undefined)watch=text(' ',off);
 const [x,y,w,h]=canvas.safeArea||[0,0,canvas.width,canvas.height];
 const n=Math.max(0,Math.ceil(q.limit-q.elapsed));
 const stamp=q.flags?.aired?'SENT':Math.floor(n/60)+':'+String(n%60).padStart(2,'0');
 const room=h>635&&w<620||w>=725;
 dress(watch,room?still+'position:absolute;z-index:3448;right:'+px(Math.max(10,canvas.width-x-w+10))+'top:'+px(y+12)+
  'border-radius:3px;background:#07151eee;padding:9px 12px;color:'+paper+';'+font(16,800,mono):off,true);
 const held=v.keys.find(k=>k.b.press?.pressed||k.b.press?.held||k.b.press?.released);
 const bar=held?'▮':v.root.press?.pressed?'◆':'Ⅱ';
 watch.text=bar+'  '+stamp;
}
export function storySheets(s,q){
 const d=q?.sheet;
 if(!d||q.hide){forget();stopped(null);return;}
 if(q.reveal){afterglow(q);return;}
 if(screen?.reveal)forget();
 const l=layout(q,d);
 const key=[q.phase,q.mission?.id,l.left,l.top,l.width,l.h,l.split,l.tall,l.owner,l.move,pad.active,pad.revision,
  d.title,d.eyebrow,d.detail,d.sub,d.image,d.face,d.followRadio,d.score,d.note,d.tab,d.isBoard,d.page,d.pages,d.nav,
  JSON.stringify(d.windows),JSON.stringify(d.medals),JSON.stringify(d.choices)].join('|');
 const fresh=!screen||screen.key!==key||retired(screen);
 if(fresh){forget();screen=build(q,d,l,key);}
 const v=screen,rows=d.choices||[];
 if(v.live)subtitles(v.live,q,d);
 const index=d.index>=0&&d.index<rows.length?d.index:Math.max(0,rows.findIndex(r=>r.primary&&!r.disabled));
 if(index!==v.index){
  for(let i=0;i<v.rows.length;i++)v.rows[i].draw(i===index);
  if(!fresh&&v.frame.scroll?.end>0)v.frame.scroll.y=index===0?0:v.frame.scroll.end;
  v.index=index;
 }
 stopped(q,v);
 if(fresh||q.cmd){v.touch=null;return;}
 const id=choose(v);
 if(id)q.cmd=id;
}

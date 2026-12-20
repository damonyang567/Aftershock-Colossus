// Keep this small. The public menu needs only the cover and a few boxes.
// The entire picture is one press, even on phones with a narrow safe area.
import {box,label,button,flex,center,hide,clamp} from '../games/art.js';
import {dress,write} from '../games/kept.js';
import {cover} from './art.js';

const gold='#ffb331',still='pointer-events:none;';
export function storyDoor(){
 // The same three knocks as the mission board.
 const signal=box(flex+'gap:3px;'+still,[8,14,11].map(h=>box('width:3px;height:'+h+'px;transform:skewX(-9deg);background:'+gold+';')));
 const mode=label('STORY MODE'),line=box(hide,[signal,mode]);
 const title=label('DEAD AIR'),key=label(''),action=label('Play solo'),play=box();
 const call=box(hide,[key,play,action]);
 return {hit:button([line,title,call]),line,mode,title,key,play,action,call};
}
export function paintDoor(d,x,y,w,h,shortcut){
 const compact=h<77||w<230,small=h<60||w<200;
 const inset=Math.round(clamp(7,25,w*.04)),gap=h<55?0:Math.max(1,Math.round(h*.034));
 const mode=Math.round(clamp(10,15,Math.min(w*.036,h*.131)));
 const title=Math.round(clamp(17,54,Math.min(w*.113,h*.365)));
 const size=Math.round(clamp(12,18,Math.min(h*.156,w*(shortcut?.04:.047))));
 // A wide strip needs less of the dark side of the 16:9 frame. Keep
 // the lit receiver and the train in shot instead of stretching the art.
 const artWidth=Math.round(clamp(61,100,204*h/w+16));
 const shade='linear-gradient(90deg,#09171b 0%,#09171b '+(100-artWidth)+'%,#08141bc4 '+(100-artWidth*.75)+'%,#04121a00 '+(100-artWidth*.38)+'%)';
 d.style='position:absolute;left:'+x+'px;top:'+y+'px;width:'+w+'px;height:'+h+'px;overflow:hidden;display:flex;flex-direction:column;justify-content:center;align-items:flex-start;cursor:pointer;pointer-events:auto;'+
  'padding:0 '+inset+'px;border:1px solid #ffdd929e;border-left:3px solid '+gold+';border-radius:4px;box-shadow:0 5px 17px #02070775;'+
  'background:'+shade+',#09171b url("'+cover+'") right 42% / '+artWidth+'% auto no-repeat;'+
  '&:hover{border-color:#ffdb8c;filter:brightness(1.12);transform:translateY(-1px);}&:active{transform:translateY(1px);}';
 d.hit.style=d.style;
 const copy=still+'white-space:nowrap;flex:none;text-shadow:0 2px 7px #030c11;';
 dress(d.line,flex+copy+'gap:'+Math.round(mode*.6)+'px;height:'+Math.round(mode*1.16)+'px;');
 dress(d.mode,'font:900 '+mode+'px/1 ui-monospace,Menlo,monospace;letter-spacing:.08em;color:'+gold+';');
 dress(d.title,copy+'font:950 '+title+'px/1 Arial,Helvetica,sans-serif;letter-spacing:-.046em;transform-origin:left bottom;transform:skewX(-5deg) scaleX(.94);color:#fff6dd;margin:'+gap+'px 0;');
 const color=compact?gold:'#141812';
 dress(d.call,center+still+'flex:none;gap:'+Math.round(size*.46)+'px;height:'+Math.round(size*(compact?1.22:1.76))+'px;'+
  (compact?'text-shadow:0 1px 5px #000;':'background:'+gold+';border-radius:2px;padding:0 '+Math.round(size*.74)+'px;'));
 dress(d.key,shortcut?'font:900 '+Math.max(10,size-2)+'px/1.2 monospace;color:'+color+';border:1px solid '+color+';border-radius:3px;padding:0 3px;white-space:nowrap;':hide);
 if(shortcut)write(d.key,shortcut);
 const arrow=Math.ceil(size*.33);
 dress(d.play,shortcut||small?hide:'width:0;height:0;border-top:'+arrow+'px solid transparent;border-bottom:'+arrow+'px solid transparent;border-left:'+Math.round(size*.55)+'px solid '+color+';');
 dress(d.action,'white-space:nowrap;font:900 '+size+'px/1 sans-serif;color:'+color+';');
}

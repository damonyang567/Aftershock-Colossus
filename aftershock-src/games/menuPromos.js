import {box,label,icon,hide,center,flex,press,paper} from './art.js';
import {dress,write} from './kept.js';
import {markGift} from './giftSteps.js';
import {offerEnabled,visitState,copySignup,secondsLeft,claimVisit} from './visitGift.js';
import {launcherPics} from './arsenal.js';
export const menuOfferCount='nuke-link-v1';
const gold='#ffce58',still='pointer-events:none;';
const type=(px,color,b=700)=>'font:'+b+' '+px+'px/1.17 sans-serif;color:'+color+';';
const metal='background:linear-gradient(111deg,#2a2318f7,#0c0d0df7 79%);border:1px solid #eabe6570;box-shadow:0 4px 14px #0005;border-radius:5px;';
export function menuPromos(){
 const pic=box(),headline=label('Free Nuke Launcher'),caption=label(''),copy=box(hide,[headline,caption]),stamp=box();
 const banner=box(hide,[pic,copy,stamp]);
 const hint=label(''),go=spawn({text:'Copy signup link',press:{},style:hide});
 const field=box(hide,[hint,go]),bar=box(hide,[banner,field]);
 return {pic,headline,caption,copy,stamp,banner,hint,go,field,bar,cards:[{hit:go}],overlay:box(hide),version:menuOfferCount,id:'',stage:'idle'};
}
function design(p,state,left){
 const {x,y,w,h,small}=p.layout;
 const ready=state==='ready',owned=state==='unlocked',busy=state==='copying',early=state==='early',copied=state==='copied'||early,failed=state==='failed';
 const narrow=w<360,tiny=w<282,mini=small||h<77;
 const pad=mini?4:h<90?5:7,side=tiny?6:narrow?8:10;
 const buttonH=mini?30:Math.min(41,Math.max(33,Math.round(h*.38)));
 const upper=h-2*pad-(owned?0:buttonH+(mini?3:6))-2;
 const picture=!(mini&&(tiny||copied||failed));
 const imageW=Math.round(Math.min(w*(mini?.16:.22),upper*2.62));
 let title=owned?'Nuke Launcher unlocked':failed?'Copy didn’t work':early?left+'s left to unlock the Nuke':copied?'Signup link copied':'Free Nuke Launcher';
 let line=owned?'Demolition · All weapons → Nuke':failed?'Allow clipboard access and try again.':copied?'Paste in a new tab and subscribe.':'Join the Something Big newsletter.';
 let note=failed?'Enable copying':copied?'Return after '+left+'s away':w<320?'Return after 45s away':'Come back after 45s away';
 if(mini&&!owned){
  if(copied)title='Paste in a new tab & subscribe';
  else if(!failed)title='Free Nuke · Something Big newsletter';
 }
 if(ready){
  title='Welcome back';line='Your free Nuke Launcher is ready.';note='One blast per round';
 }
 if(tiny&&owned)title='Nuke unlocked';
 if(tiny&&copied)note='Stay away '+left+'s';
 write(p.headline,title);write(p.caption,line);write(p.hint,note);
 write(p.go,ready?'Claim Nuke':busy?'Copying…':copied?'Copy again':failed?'Try again':tiny?'Copy link':'Copy signup link');
 dress(p.bar,'position:absolute;left:'+x+'px;top:'+y+'px;width:'+w+'px;height:'+h+'px;'+metal+'display:flex;flex-direction:column;justify-content:space-between;padding:'+pad+'px '+side+'px;');
 dress(p.banner,flex+'position:relative;min-width:0;flex:'+(owned?'1':'none')+';gap:'+(narrow?6:11)+'px;'+still);
 dress(p.pic,!picture?hide:still+'flex:none;width:'+imageW+'px;height:'+Math.min(upper,62)+'px;background:url("'+launcherPics.nuke+'") center/contain no-repeat;transform:rotate(-7deg);');
 dress(p.copy,'min-width:0;flex:1;'+still);
 dress(p.headline,type(mini&&!owned?(w<370?12:14):w>=415?20:narrow?15:17,failed?'#ffb99b':gold,900)+'white-space:nowrap;letter-spacing:-.3px;'+still);
 dress(p.caption,mini&&!owned?hide:type(w>=415?14:w>=370?13:w>=310?12:11,paper,550)+'margin-top:1px;'+still);
 dress(p.stamp,owned&&w>335?icon('check',22,1):hide);
 dress(p.field,owned?hide:flex+'width:100%;flex:none;justify-content:space-between;gap:5px;');
 dress(p.hint,type(tiny?10:narrow?11:w<415?12:14,'#e9e1d1',650)+'min-width:0;letter-spacing:-.17px;'+still);
 dress(p.go,press+center+type(tiny?12:narrow?12:w<415?13:15,'#18120a',850)+'height:'+buttonH+'px;padding:0 '+(tiny?10:narrow?11:16)+'px;flex:none;white-space:nowrap;background:linear-gradient(105deg,#ffdc78,#ffac28);border-radius:3px;'+(busy?'opacity:.75;pointer-events:none;':'&:hover{filter:brightness(1.12);}&:active{transform:translateY(1px);}'));
}
export function hidePromos(p){if(p)p.id='';}
export function stepPromos(p,wide,edge,pressed){
 if(!offerEnabled()){dress(p.bar,hide);return false;}
 let state=visitState();
 if(!p.seen&&state!=='unlocked')p.seen=markGift(1);
 const hit=state!=='unlocked'&&state!=='copying'&&pressed(p.go);
 if(hit){if(state==='ready')claimVisit();else copySignup();state=visitState();}
 const {x,y,w,h,small}=p.layout,left=secondsLeft(),id=[x,y,w,h,small,state,left].join('/');
 if(p.id!==id){p.id=id;p.stage=state;design(p,state,left);}
 return hit;
}

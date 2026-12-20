import {vrSetup,paintVR} from './vrSetup.js';
import {hide,flex,center,press,plate,box,label,button,accent,paper,icon,word,brand,clamp,panorama} from './art.js';
import {menuPromos,hidePromos} from './menuPromos.js';
import {offerEnabled} from './visitGift.js';
import {pad,glyph as g} from './pad.js';
import {dress,write} from './kept.js';
import {topSpeedruns,pollSpeedrunJob,speedrunPlayer} from './ledger.js';
import {recordTime} from './speedrun.js';
import {zombieMap} from './entry.js';
import {xr} from './headset.js';
import {storyDoor,paintDoor} from '../story/doorArt.js';

const fill='position:absolute;inset:0;pointer-events:none;';
const hover='&:hover{background:#352c28f5;border-color:#fffb;}&:active{transform:translateY(1px);}';
const text=(size,weight=800)=>'white-space:nowrap;font:'+weight+' '+size+'px/1.2 sans-serif;color:'+paper+';';
// Load the full panorama only when this map becomes the backdrop.
const thumbnail=map=>map.thumbnail||panorama[map.id]||map.image;
function action(name,caption){
 const mark=box(),nameplate=label(caption);
 return {hit:button([mark,nameplate]),name,mark,nameplate};
}
function paintAction(a,size,height,style,tint=0){
 a.style=press+center+'gap:'+Math.round(size*.42)+'px;min-width:0;height:'+height+'px;'+style+hover;
 a.hit.style=a.style;
 dress(a.mark,icon(a.name,size*1.22,tint));
 dress(a.nameplate,text(size)+'pointer-events:none;');
}
function featuredMap(map){
 if(!map)return null;
 const badge=label('FEATURED MAP'),title=label(map.name),tagline=label(map.tagline);
 const wr=label(''),preview=button([badge,wr,title,tagline]);
 const solo=action('person','Free Play'),speedrun=action('timer','Speedrun'),multi=action('people','Multiplayer');
 const actions=box(hide,[solo.hit,speedrun.hit,multi.hit]);
 return {map,badge,wr,title,tagline,preview,solo,speedrun,multi,actions,card:box(hide,[preview,actions])};
}
function paintFeature(f,x,y,w,h){
 const inset=Math.round(clamp(6,20,Math.min(w*.04,h*.075))),size=Math.round(clamp(10,16,Math.min(w*.036,h*.11)));
 const buttonH=Math.round(h<72?clamp(27,35,h-25):clamp(35,52,h*.24)),titleSize=Math.round(clamp(12,46,Math.min(w*.1,h*.195)));
 const narrow=w<295,compact=w<220;
 const shade='linear-gradient(0deg,#090b0c 0%,#090b0cf7 23%,#080908a8 49%,#0909060d 78%)';
 dress(f.card,'position:absolute;left:'+x+'px;top:'+y+'px;width:'+w+'px;height:'+h+'px;display:flex;flex-direction:column;overflow:hidden;border-radius:4px;border:1px solid #ffebca75;box-shadow:0 6px 24px #0008;background:'+shade+',#121d27 url("'+thumbnail(f.map)+'") 72% 40% / cover no-repeat;');
 dress(f.preview,press+'position:relative;display:flex;flex-direction:column;justify-content:flex-end;align-items:flex-start;flex:1;min-height:0;padding:0 '+inset+'px;text-shadow:0 2px 6px #000;&:hover{background:#fff1;}');
 dress(f.badge,h<119?hide:'position:absolute;left:0;top:0;background:'+accent+';padding:3px 8px;font:900 '+clamp(9,13,size-3)+'px monospace;letter-spacing:1px;color:#100e0a;text-shadow:none;pointer-events:none;');
 dress(f.wr,h<119||w<235?hide:'position:absolute;right:0;top:0;background:#0b1119e8;padding:3px 8px;font:800 '+clamp(10,13,size-3)+'px monospace;color:#ffce73;pointer-events:none;');
 dress(f.title,text(titleSize,1000)+'line-height:1.06;letter-spacing:-.045em;transform:skewX(-6deg);pointer-events:none;');
 dress(f.tagline,h<92?hide:text(Math.max(11,size-1),600)+'white-space:normal;color:#fff1da;margin-top:3px;pointer-events:none;');
 write(f.solo.nameplate,compact?'Solo':'Free Play');
 write(f.speedrun.nameplate,compact?'Timed':'Speedrun');
 write(f.multi.nameplate,compact?'Multi':'Multiplayer');
 dress(f.actions,flex+'gap:'+(compact?3:6)+'px;padding:'+(h<72?2:Math.round(inset*.72))+'px '+inset+'px '+inset+'px;');
 const style='border-radius:3px;border:1px solid #fff6;';
 paintAction(f.solo,size,buttonH,style+'flex:2;background:#202323db;');
 paintAction(f.speedrun,size,buttonH,style+'flex:2.2;background:linear-gradient(115deg,#35211aeb,#221916f0);border-color:#ff865ea8;',1);
 paintAction(f.multi,size,buttonH,style+'flex:2.6;background:linear-gradient(112deg,#e74621,#bd2d12);border-color:#ff865e;');
 if(narrow){dress(f.solo.mark,hide);dress(f.speedrun.mark,hide);dress(f.multi.mark,hide);}
}
export function homeMenu(maps){
 const name=box(),armory=action('box','Armory'),help=action('help','How to play');
 const tutorial=action('play','Play tutorial');
 const vr=vrSetup(),nav=box(hide,[tutorial.hit,armory.hit,help.hit,vr.hit]);
 const tabs=['demolition','zombies'].map((type,i)=>{
  const mark=box(),title=box(),shortcut=label('Y');
  return {mark,title,shortcut,type,hit:button([shortcut,mark,title])};
 });
 const modeButtons=tabs.map(q=>q.hit),modeRow=box(hide,modeButtons);
 const tip=label('Deal the most damage in 5 minutes.'),more=spawn({style:hide,text:'Community maps',press:{}});
 const goal=box(hide,[tip,more]);
 const feature=featuredMap(maps.find(q=>q.kind==='community'&&q.featured));
 // A Zombies column shares its picture with the picker. Each action owns
 // both its map and mode, independent of the checked preview.
 const launches=[];
 const selectors=maps.map(q=>{
  const title=q.kind||q.lettered?label(q.name):box(),check=box(),marker=box(hide,[check]);
  const author=label(q.newMap?'NEW':q.kind==='mine'?'PRIVATE':q.author||'');
  const tagline=q.tagline?label(q.tagline):null;
  const image=thumbnail(q);
  const photo=box(fill+(image?'background:#143043 url("'+image+'") '+(q.newMap?'52%':'72%')+' center / cover no-repeat;':'background:linear-gradient(130deg,#406586,#142b40);'));
  const shade=box(fill+'background:linear-gradient(0deg,#060707f7 0%,#080907b0 23%,#0c100d00 65%);');
  const preview=button([photo,shade,title,author,marker,...(tagline?[tagline]:[])]);
  if(zombieMap(q.id))launches.push({map:q,preview,solo:spawn({style:hide,text:'Solo',press:{}}),coop:spawn({style:hide,text:'Co-op',press:{}})});
  return {button:preview,marker,title,author,check,tagline,kind:q.kind};
 });
 const mapRow=spawn({style:hide,children:selectors.map(v=>v.button),scroll:{}});
 const soloRow=box(hide,launches.map(a=>a.solo)),coopRow=box(hide,launches.map(a=>a.coop));
 const titlePlay=box(),arrow=box(),stripes=box('position:absolute;top:0;bottom:0;left:4%;transform:skewX(-15deg);width:1.6%;border-left:1px solid #ffb49750;background:#7c170a52;box-shadow:6px 0 0 #7c170a3d;pointer-events:none;');
 const multiplayer=button([stripes,titlePlay,arrow]);
 const solo=action('person','Solo Free Play'),speedrun=action('timer','Solo Speedrun'),privateRoom=action('people','Private lobby'),line=box(),line2=box();
 const alt=box(hide,[solo.hit,line,speedrun.hit,line2,privateRoom.hit]);
 const choices=[solo.hit,multiplayer,privateRoom.hit,speedrun.hit];
 const timer=box(),caption=label('SPEEDRUN'),pb=label(''),wr=label('');
 const records={timer,caption,pb,wr,row:box(hide,[timer,caption,pb,wr]),maps:new Map()};
 const controlsHome=box(hide,[modeRow,goal,mapRow,soloRow,coopRow,records.row,multiplayer,alt]);
 const promos=menuPromos(),story=storyDoor();
 const menu=spawn({style:hide,scroll:{},children:[name,nav,story.hit,controlsHome,promos.bar,...(feature?[feature.card]:[]),vr.shade]});
 const shared=[armory.hit,help.hit,...modeButtons,tutorial.hit,vr.hit,vr.shade,vr.ok];
 const inputs=[...shared,more,...choices,...selectors.map(q=>q.button),...promos.cards.map(q=>q.hit),...(feature?[feature.preview,feature.solo.hit,feature.speedrun.hit,feature.multi.hit]:[]),vr.load,story.hit];
 const zombieInputs=[...shared,privateRoom.hit,...launches.flatMap(a=>[a.preview,a.solo,a.coop]),vr.load,story.hit];
 return {name,nav,vr,armory,help,tutorial,lesson:tutorial.hit,lessonCall:tutorial.nameplate,tabs,modeButtons,modeRow,tip,more,goal,selectors,mapRow,records,titlePlay,arrow,solo,speedrun,privateRoom,line,line2,alt,choices,controlsHome,promos,menu,feature,
  launches,soloRow,coopRow,inputs,zombieInputs,story};
}
function showRecords(q){
 const r=q.records,selected=r.maps.get(q.map);
 write(r.pb,'PB '+recordTime(selected?.pb));
 write(r.wr,'WR '+recordTime(selected?.wr));
 if(q.feature?.visible)write(q.feature.wr,'WR '+recordTime(r.maps.get(q.feature.map.id)?.wr));
}
// Layout is cached, but leaderboard jobs can finish on any frame. Collect
// even a deselected map's reply under its own id, never the current tile.
export function homeRecords(q,s,now){
 const records=q.records.maps;
 function request(map){
  let item=records.get(map);
  if(item&&now<item.next)return;
  if(!item){item={};records.set(map,item);}
  item.req=topSpeedruns(map,speedrunPlayer(s).id);
  item.next=now+30000;
 }
 if(!q.zombies){
  request(q.map);
  if(q.feature?.visible)request(q.feature.map.id);
 }
 for(const item of records.values()){
  if(!item.req)continue;
  const res=pollSpeedrunJob(item.req);
  if(!res)continue;
  item.req=null;
  if(res.ok){item.pb=res.pb;item.wr=res.wr;showRecords(q);}
 }
}
export function objective(screen){
 if(screen.zombies)return screen.compactGoal?'Solo or public co-op.':'Survive the waves solo or in public co-op.';
 return screen.compactGoal?'Most damage wins.':'Deal the most damage in 5 minutes.';
}
function paintLaunches(q,col,gap,spacing,height,privateH){
 hidePromos(q.promos);dress(q.promos.bar,hide);
 const row=flex+'gap:'+gap+'px;height:'+height+'px;margin-top:'+spacing+'px;';
 dress(q.soloRow,row);dress(q.coopRow,row);
 const size=Math.round(clamp(15,26,Math.min(col*.052,height*.4)));
 const base=press+center+text(size,900)+'flex:1;min-width:0;height:100%;border-radius:4px;border:1px solid #fff7;';
 const feedback='&:hover{border-color:#fff;}&:active{transform:translateY(1px);}';
 const solo=base+'background:#19242ef5;'+feedback,coop=base+'background:linear-gradient(112deg,#df411e,#b52c14);border-color:#ff936e;'+feedback;
 for(const a of q.launches){a.solo.style=solo;a.coop.style=coop;}
 // The private room follows the checked preview. Spell out its destination
 // so it never looks like an additional public matchmaking button.
 for(const i of [0,1,3])q.choices[i].style=hide;
 dress(q.line,hide);dress(q.line2,hide);
 dress(q.alt,flex+'margin-top:'+spacing+'px;height:'+privateH+'px;');
 write(q.privateRoom.nameplate,(col<225?'Private · ':'Private lobby · ')+q.info.name);
 paintAction(q.privateRoom,Math.round(clamp(12,17,col*.034)),privateH,'flex:1;border:1px solid #ffffff38;border-radius:4px;background:#0a1019a6;');
 q.choiceStyles=[solo,coop,q.privateRoom.style];
}
// The scene uses the entire glass. Only the buttons that cross Spawn's
// social column have to stay to its left, especially in portrait.
export function paintHome(q,maps,available,edge){
 const [sx,sy,sw,sh]=canvas.safeArea;
 const w=sw,roomWidth=Math.min(w,canvas.width-edge-sx),z=q.zombies;
 // A very small embedded player can have neither enough height for a
 // portrait stack nor the width for two columns. Let it pan vertically.
 const scroll=sh<300||sh<480&&(roomWidth<395||w<=sh);
 const h=scroll?540:sh,short=!scroll&&h<545&&w>h,portrait=scroll||!short&&(w<=h*.85||w<680&&w<=h);
 const tight=portrait&&h<610;
 const left=portrait?Math.max(10,Math.round(roomWidth*.045)):Math.round(w*(short?.046:.055));
 const right=sx+roomWidth-Math.min(left,Math.round(roomWidth*.04));
 const columnGap=Math.round(clamp(10,30,w*.023));
 const preferred=portrait?510:short?Math.min(h*.965,w*.54):z?clamp(391,760,Math.min(w*.54,h*.82)):
  w/h<1.3?clamp(345,575,w*.51):clamp(391,680,Math.min(w*.38,h*.63));
 const beside=!portrait&&h<600;
 const col=Math.round(Math.min(roomWidth-2*left,preferred,beside?right-sx-left-columnGap-144:preferred));
 const x=portrait?sx+Math.round((roomWidth-col)/2):sx+left;
 const tiny=col<315;
 const navSize=Math.round(clamp(12,18,portrait?w*.033:short?h*.031:w*.0115));
 const navH=Math.round(portrait?clamp(tight?32:36,46,h*.05):short?clamp(31,42,h*.099):clamp(42,58,h*.057));
 const navStyle=plate+'padding:0 '+Math.round(navSize*(portrait?.52:short?.65:1))+'px;border-radius:3px;';
 const back=panorama[q.map]||q.info.image||panorama[2];
 q.cover.style='position:absolute;inset:0 0 '+(portrait?'27%':'0')+' 0;background:#10202f url("'+back+'") '+(portrait?'70%':'62%')+' center / cover no-repeat;';
 q.glass.style=fill+'background:'+(portrait?
  'linear-gradient(180deg,#060709a6 0%,#0a0b0c1c 20%,transparent 27%,#0c0c0bad 39%,#0d0e0df0 55%,#0b0c0c 71%)':
  'linear-gradient(90deg,#060809ba 0%,#0a0b0ca8 17%,#090a0b8c 33%,#090c0e1a 50%,transparent 70%),linear-gradient(0deg,#060706eb 0%,#07080744 17%,transparent 35%,transparent 80%,#09080726 100%)')+';';
 q.embers.style=hide;
 q.menu.style=fill+(scroll?'pointer-events:auto;overflow-y:auto;bottom:'+(canvas.height-sy-sh)+'px;':'');
 if(q.scrolling!==scroll){q.scrolling=scroll;q.menu.scroll.y=0;}
 // Spawn's social buttons reach the top edge on shallow screens.
 const navRight=Math.max(canvas.width-sx-w+Math.round(w*(portrait?.055:.046)),!portrait&&h<650?edge+10:0);
 const navY=sy+Math.round(h*(portrait?.023:short?.05:.065));
 let logoW=Math.round(portrait?Math.min(w*.92,h*.7,640):Math.min(w*(w/h<1.3?.55:.512),h*(short?.84:.812),canvas.width-navRight-x-navSize*17-10));
 let logoX=portrait?sx+(w-logoW)/2:x-.005*w;
 const logoY=portrait?Math.max(navY+navH+(tight?4:8),sy+Math.round(h*.078)):sy+Math.round(h*(short?.027:.05));
 dress(q.nav,'position:absolute;'+flex+'gap:'+(portrait?3:short?6:10)+'px;top:'+navY+'px;right:'+navRight+'px;'+(portrait?'left:'+(sx+Math.round(w*.055))+'px;justify-content:space-between;':''));
 paintAction(q.armory,navSize,navH,navStyle);
 paintAction(q.help,navSize,navH,navStyle);
 const second=!portrait&&canvas.width-navRight-logoX-logoW<navSize*29;
 paintAction(q.tutorial,navSize,navH,navStyle+(second?'position:absolute;right:0;top:'+(navH+6)+'px;':''));
 paintVR(q.vr,portrait,second,navSize,navH,edge);
 if(portrait&&w<410||short&&roomWidth<500)for(const a of [q.tutorial,q.armory,q.help])dress(a.mark,hide);

 const tabSize=Math.round(clamp(short?16:17,34,Math.min(col*.057,h*(short?.047:.034))));
 const tabH=Math.round(clamp(short||tight?30:35,65,tabSize*1.78));
 const hintSize=Math.round(clamp(short?12:13,22,Math.min(col*.039,h*.022)));
 const shallow=z&&short&&h<260;
 const goalH=Math.round(shallow?24:short?clamp(29,42,h*.091):portrait?clamp(tight?29:34,68,h*.053):clamp(34,76,h*.062));
 const tileH=Math.round(shallow?44:short?clamp(48,88,h*.174):portrait?clamp(tight?50:66,132,Math.min(h*.117,col*.31)):clamp(82,175,Math.min(col*.25,h*.143)));
 const tileGap=z?Math.round(clamp(4,12,h*.012)):Math.max(short?17:tight?18:22,Math.round(h*(short?.029:tight?.018:portrait?.027:.0355)));
 const ctaH=Math.round(z?clamp(44,76,Math.min(col*.16,h*.086)):short?clamp(40,56,h*.127):portrait?clamp(tight?44:49,78,h*.075):clamp(56,99,h*.092));
 const altH=Math.round(clamp(z?(short?36:44):short?33:tight?36:43,63,h*(short?.104:.06)));
 const altGap=Math.round(h*(short?.009:tight?.008:.014));
 const total=tabH+goalH+tileH+altH+(z?3*tileGap+2*ctaH:tileGap+ctaH+altGap);
 const footerH=z||!offerEnabled()?0:Math.round(short||tight?clamp(62,71,h*.156):clamp(78,115,h*(portrait?.119:.134)));
 const footerY=sy+h-footerH-Math.round(h*(short||tight?.012:portrait?.019:.027));
 const target=portrait?sy+h-(z?h*.105:tight?footerH+19:Math.max(h*.074,footerH+28))-total:short?sy+h*.565-total*.49:sy+h*.53-total*.43;
 const f=q.feature,showFeature=f&&!z&&!q.moreMaps&&available(f.map,z);
 const sideW=Math.min(right-x-col-columnGap,Math.round(clamp(280,540,w*.33)));
 // On a landscape phone, pair the two covers in the free column so
 // neither takes space from the map controls or the action buttons.
 const space=Math.round(clamp(tight?3:7,19,h*(portrait?(tight?.008:.013):.017)));
 const desired=Math.round(clamp(65,168,Math.min(col*.375,h*(portrait?.159:.148))));
 const end=footerY-total-(short?1:tight?4:7);
 const reserve=beside?4:desired+2*space+(portrait&&showFeature?Math.round(Math.min(col*.45,h*.15))+space:0);
 const navBottom=navY+2*navH+6;
 const underNav=!portrait&&!beside&&canvas.width-navRight-x-col<navSize*(second?18:10);
 const y=Math.round(Math.min(end,Math.max(logoY+logoW*.156+reserve,underNav?navBottom+reserve:0,target)));
 const min=beside?3:48+2*space+(portrait&&showFeature?54+space:0);
 if(y-logoY-logoW*.156<min){
  logoW=Math.max(0,Math.floor((y-logoY-min)/.156));
  if(portrait)logoX=sx+(w-logoW)/2;
 }
 const logoBottom=Math.round(logoY+logoW*.156);
 dress(q.name,logoW<95?hide:'position:absolute;top:'+logoY+'px;left:'+logoX+'px;'+brand(logoW));
 dress(q.controlsHome,'position:absolute;top:'+y+'px;left:'+x+'px;width:'+col+'px;display:flex;flex-direction:column;');
 dress(q.modeRow,flex+'border-bottom:1px solid #ffffff44;gap:6.4%;height:'+tabH+'px;');
 for(let i=0;i<2;i++){
  const tab=q.tabs[i],on=i===+z;
  dress(tab.hit,press+flex+'gap:'+Math.round(tabSize*.23)+'px;height:100%;padding-bottom:'+Math.round(tabSize*.32)+'px;position:relative;margin-bottom:-1px;border-bottom:'+(on?'3px solid '+accent:'3px solid transparent;opacity:.77')+';&:hover{opacity:1;}');
  dress(tab.shortcut,pad.active&&!on?text(12)+'color:'+accent+';':hide);
  if(pad.active&&!on)write(tab.shortcut,g('Y'));
  dress(tab.mark,icon(i?'skull':'burst',tabSize*1.08,on?1:0));
  dress(tab.title,word(tab.type+(on?'On':''),tabSize));
 }
 const extras=z?0:maps.filter(a=>a.kind&&available(a,z)).length;
 const more=!!(extras&&q.moreMaps);
 const shortcut=pad.active&&!xr.active?g('LT'):'';
 const top=beside?navBottom:underNav?Math.max(logoBottom,navBottom):logoBottom,bottom=beside?footerY+footerH:y;
 const pool=bottom-top-(beside?1:2)*space;
 let featureH=0;
 if(f){
  f.visible=!!(showFeature&&(portrait?pool>=102+space:sideW>=126&&h>=270));
  if(f.visible){
   const width=portrait?col:sideW;
   const normal=Math.round(Math.min(h*.54,Math.max(152,width*.55)));
   if(portrait||beside)featureH=Math.max(54,Math.min(pool-space-48,portrait?Math.round(col*.46):normal,Math.round((pool-space)*.54)));
   const height=featureH||normal;
   paintFeature(f,portrait?x:right-width,(portrait?y-space:footerY+footerH)-height,width,height);
  }else dress(f.card,hide);
 }
 const free=pool-(featureH?featureH+space:0);
 const doorH=Math.max(48,Math.min(free,beside?Math.round(Math.min(150,sideW*.47)):desired));
 const doorY=Math.round(top+space+(featureH&&beside?free-doorH:(free-doorH)/2));
 paintDoor(q.story,beside?right-sideW:x,doorY,beside?sideW:col,doorH,shortcut);
 const linkSize=clamp(11,15,hintSize-1),tipWidth=col-(extras?(more?7:9)*linkSize+5:0);
 q.compactGoal=tipWidth/hintSize<(z?21:18);
 const split=pad.active&&tipWidth<hintSize*22;
 const font=split?Math.floor(Math.min(hintSize,tipWidth/13,goalH/2.5)):hintSize;
 q.padHint=(!split?g('D')+' ':'')+'↔ Map   ↕ Mode'+(split?'\n':'   ')+g('A')+' Play   '+g('Start')+' Settings';
 dress(q.goal,flex+'justify-content:space-between;gap:5px;height:'+goalH+'px;padding-bottom:'+(split||shallow?0:Math.min(goalH-29,Math.round(goalH*.16)))+'px;');
 dress(q.tip,text(font,650)+(split?'white-space:pre-line;':'')+'min-width:0;overflow:hidden;text-overflow:ellipsis;text-shadow:0 1px 6px #000c;');
 if(!q.noticeUntil&&q.went<0)q.tip.text=objective(q);
 dress(q.more,extras?press+center+text(linkSize)+'flex:none;min-height:29px;color:'+accent+';&:hover{text-decoration:underline;}':hide);
 if(extras)write(q.more,more?'Official maps':'Community maps');
 const gap=Math.round(col*.025);
 dress(q.mapRow,flex+'gap:'+gap+'px;height:'+tileH+'px;'+(more?'overflow-x:auto;pointer-events:auto;':''));
 if(z)dress(q.records.row,hide);
 else{
  const r=q.records,recordSize=Math.floor(clamp(10,15,Math.min(col/25,tileGap*.55)));
  const recordStyle='white-space:nowrap;font:800 '+recordSize+'px/1.1 monospace;font-variant-numeric:tabular-nums;text-shadow:0 1px 4px #000;';
  dress(r.row,flex+'height:'+tileGap+'px;gap:'+Math.round(recordSize*.5)+'px;pointer-events:none;');
  dress(r.timer,tiny?hide:icon('timer',recordSize*1.2,1));
  dress(r.caption,recordStyle+'color:#ff997c;letter-spacing:.6px;margin-right:auto;');
  dress(r.pb,recordStyle+'color:#e5ebf1;');
  dress(r.wr,recordStyle+'color:#ffce73;margin-left:2%;');
  showRecords(q);
 }
 // The longest word in the official atlas is 335 px wide at 87 px.
 // Size all four titles from the actual inner width, even after a turn
 // to landscape or when the platform reserves a large social rail.
 const count=z||more?0:maps.filter(m=>!m.kind&&available(m,false)).length;
 const cardWidth=count?(col-gap*(count-1))/count:0;
 const atlasLimit=count>3?Math.floor((cardWidth-6)*.89*87/335):34;
 for(let i=0;i<maps.length;i++){
  const info=maps[i],item=q.selectors[i],on=info.id===q.map;
  if(!available(info,z)||!z&&!!info.kind!==more){dress(item.button,hide);continue;}
  const border=on?(col<410?2:3):1;
  const size=Math.min(Math.max(8,atlasLimit),Math.round(clamp(12,34,Math.min(col*(more&&extras>1?.047:.055),tileH*.3))));
  dress(item.button,press+'position:relative;isolation:isolate;overflow:hidden;height:100%;min-width:0;border-radius:3px;'+(more?'flex:1 0 40%;':'flex:1;')+
   'box-shadow:0 3px 12px #0003;border:'+border+'px solid '+(on?accent:'#ffffff70')+';background:#15212c;&:hover{border-color:'+accent+';filter:brightness(1.14);}');
  const corner='position:absolute;left:6.2%;bottom:4.5%;filter:drop-shadow(0 1px 3px #000b);';
  const n=Math.round(clamp(18,34,size*1.1));
  const caption=item.tagline&&extras===1;
  const captionSize=Math.round(clamp(11,17,Math.min(col*.035,tileH*.165)));
  const ellipsis='max-width:90%;overflow:hidden;text-overflow:ellipsis;';
  const lift=caption?'bottom:calc(4.5% + '+Math.ceil(captionSize*1.2+2)+'px);':'';
  // New districts and community titles do not have atlas sprites.
  // Let Sweet Hollow wrap in the three-column survival picker.
  const titleSize=z?Math.floor(Math.min(size,col*.05,tileH*.26)):info.lettered?Math.round(size*1.16):size;
  dress(item.title,corner+(info.kind||info.lettered?text(titleSize,1000)+'pointer-events:none;line-height:1.05;letter-spacing:-.04em;transform:skewX(-6deg);'+(info.lettered&&on?'color:'+accent+';':'')+(z?'white-space:normal;max-width:90%;':ellipsis+lift):word(info.name.toLowerCase()+(on?'On':''),size)));
  if(item.tagline)dress(item.tagline,caption?corner+text(captionSize,650)+ellipsis:hide);
  // On a shallow tile the byline sits beside the check, clear of both lines.
  const credit=caption&&tileH<76?'top:3px;right:'+(n+6)+'px;':'top:6px;left:6%;';
  const badge=info.newMap&&cardWidth>=63&&tileH>=48;
  dress(item.author,badge?'position:absolute;top:5%;left:6%;pointer-events:none;font:900 '+clamp(9,12,Math.floor(size*.58))+'px/1.1 sans-serif;letter-spacing:.05em;background:#9dffe4;color:#092f36;border-radius:2px;padding:2px 4px;':more?'position:absolute;'+credit+'font:800 10px monospace;color:'+accent+';background:#0b1726dc;border-radius:3px;padding:3px 5px;max-width:72%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;':hide);
  dress(item.marker,on?center+'position:absolute;top:-1px;right:-1px;width:'+(n+2)+'px;height:'+n+'px;background:'+accent+';border-radius:0 0 0 2px;':hide);
  dress(item.check,icon('check',n*.84,0));
 }
 q.went=q.highlight=-1;
 if(z){paintLaunches(q,col,gap,tileGap,ctaH,altH);return;}
 dress(q.soloRow,hide);dress(q.coopRow,hide);
 const playSize=Math.round(Math.min(col*.077,ctaH*.54,53));
 const main=press+center+'position:relative;overflow:hidden;height:'+ctaH+'px;flex:none;width:100%;background:linear-gradient(112deg,#ec4926,#d93616 53%,#b62711);border-radius:3px;box-shadow:inset 0 1px 0 #ff8965,inset 0 -1px 0 #921d08,0 4px 16px #0005;&:hover{filter:brightness(1.12);transform:translateY(-2px);}&:active{transform:translateY(2px);}';
 dress(q.titlePlay,word('play',playSize)+'margin-top:-2px;');
 dress(q.arrow,icon('right',playSize,0)+'position:absolute;right:4.5%;');
 dress(q.alt,flex+'margin-top:'+altGap+'px;height:'+altH+'px;gap:4px;');
 const compactAlt=col<430;
 const subSize=Math.round(clamp(short?11:12,17,col*.028));
 const sub='flex:1;border:1px solid transparent;border-radius:5px;text-shadow:0 1px 4px #000;padding:0 4px;';
 const speedStyle='flex:1.1;border:1px solid #ff865e80;background:linear-gradient(115deg,#ff623d28,#ffbf581c);border-radius:5px;text-shadow:0 1px 4px #000;padding:0 4px;';
 write(q.solo.nameplate,compactAlt?'Free Play':'Solo Free Play');
 write(q.speedrun.nameplate,compactAlt?'Speedrun':'Solo Speedrun');
 write(q.privateRoom.nameplate,compactAlt?'Private':'Private lobby');
 paintAction(q.solo,subSize,altH,sub);
 paintAction(q.privateRoom,subSize,altH,sub);
 paintAction(q.speedrun,subSize,altH,speedStyle,1);
 dress(q.line2,'width:1px;height:64%;background:#ffffff45;');
 if(col<330){dress(q.solo.mark,hide);dress(q.speedrun.mark,hide);dress(q.privateRoom.mark,hide);}
 dress(q.line,'width:1px;height:64%;background:#ffffff45;');
 q.choiceStyles=[q.solo.style,main,q.privateRoom.style,q.speedrun.style];
 q.choices[1].style=main;
 // On a phone's squeezed keyboard viewport keep the whole address
 // and the submit button above the keyboard, even in landscape.
 const pw=short&&col<260&&!f?.visible?Math.min(348,roomWidth-2*left):col;
 q.promos.layout={x,y:footerY,w:pw,h:footerH,portrait,small:short||tight};
 q.promos.width=null;
}

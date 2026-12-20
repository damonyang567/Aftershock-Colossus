// Last Ride Out menuGuide.js, native Spawn field guide. Keep the donor's
// typography, numbered cards, symbols, letter book and scroll surface. Only
// advertise shortcuts and encounters that exist in the Aftershock maps.
import {keyLabel,autoSprint} from '../games/bindings.js';
import {glyph,pad as hand} from '../games/pad.js';
import {state} from '../state.js';
import {stories} from './mail/stories.js';
import {readLetters} from './mail/paper.js';

const legend=[
 ['#ff5638','M10 4a6 6 0 1 0 0 12 6 6 0 1 0 0-12','Infected'],
 ['#ffdb72','M10 0 19 10 10 20 1 10Z','Power-up'],
 ['#68ffb2','M0 5 6 7 7 12 3 11ZM7 10 10 4 13 10 10 16ZM20 5 14 7 13 12 17 11Z','Gale Post'],
 ['#eb9bff','M12 0 3 12H9L7 20 17 7H11Z','Vesper'],
 ['#ffd079','M1 3H5V17H1ZM8 3H12V17H8ZM15 3H19V17H15Z','Ammo'],
 ['#8acbff','M10 0 18 3 17 13 10 19 3 13 2 3Z','Armor'],
 ['#ffab63','M3 3H17V17H3Z','Wall stock'],
 ['#ffde63','M12 0 3 12H9L7 20 17 7H11Z','Power']
];
function guideCopy({pad,coop,phone,ship,court}){
 const key=keyLabel,touch=phone&&!pad;
 const use=touch?'Tap the action':pad?'Press '+glyph('X'):'Press '+key('det');
 const revive='Hold '+(touch?(coop?'USE':'REVIVE'):pad?glyph('X'):key('det'));
 const skip=touch?'READY':pad?glyph('Down'):key('stunts');
 const map=touch?'the radar':pad?glyph('Back'):key('train');
 const action=caption=>touch?'Tap '+caption:use;
 const secondary=caption=>touch?'Tap '+caption:pad?'Hold '+glyph('LT')+' and press '+glyph('X'):'Aim and press '+key('det');
 const upgrade=touch?'Tap TIER':'Press '+(pad?glyph('X'):key('hook'));
 const keep=touch?'KEEP':pad?glyph('LT')+' + '+glyph('X'):key('hook');
 const swap=touch?'SWAP':pad?glyph('RB'):key('next');
 const pass=touch?'PASS':pad?glyph('Right'):key('hook');
 const rocket=touch||pad?swap+' until ROCKET':key('three');
 const knife=touch?'KNIFE':pad?glyph('R3'):key('fly');
 const power=ship?'Pool deck power':court?'Yard power':'Curb power';
 const garage=ship?'Engine room':court?'Cape Cod garage':'Freight yard';
 const flag=ship?'the Casino':court?'the Turnaround':'Lyric Theatre';
 const rebuild=touch?'Hold REBUILD':pad?'Hold '+glyph('X'):'Hold '+key('slow')+' or '+key('det');
 const pair=(a,b)=>glyph(a)+' / '+glyph(b);
 const rows=touch?[
   ['Move / Look','Left stick / Drag on right'],['Fire / Aim','Hold FIRE / Tap AIM'],
   ['Reload / Swap','LOAD / SWAP'],['Free launcher',rocket],['Jump / Crouch','↑ / DUCK'],
   ['Slide','Crouch while sprinting'],['Buy / Use','Tap the action'],['Knife',knife],
   ['Stasis / Grenade / Light','Ice / grenade / lamp icons'],['Map / Pin','Tap radar, then a stop'],
   ['Menu','Tap MENU']
 ]:pad?[
   ['Move / Look','Left / Right stick'],['Fire / Aim down sights',pair('RT','LT')],
   ['Reload / Interact',pair('Y','X')],['Switch weapon',swap],['Free launcher',rocket],
   ['Jump / Hold to '+(hand.autoRun?'walk':'sprint'),pair('A','L3')],['Crouch / Slide in sprint',glyph('B')],
   ['Knife',knife],['Stasis / Grenade',pair('Up','LB')],['Flashlight',glyph('Right')+(coop?'':' outside a pass')],
   ['Map / Select a stop','Hold '+map+' / '+pair('Up','Down')],
   ['Pause',glyph('Start')],['Resume',glyph('A')+' or '+glyph('Start')],
   ['Controls / Back to menu from pause',pair('Y','B')]
 ]:[
   ['Move',key('move')],['Look','Mouse'],['Fire / Aim','Left / Right click'],
   [(autoSprint()?'Walk':'Sprint')+' / Jump',key('run')+' / '+key('jump')],
   ['Crouch / Slide in sprint','Ctrl or '+key('lower')],['Knife',knife],
   ['Ember / Dusk',key('one')+' / '+key('two')],['Free launcher',rocket],
   ['Swap / Reload',swap+' / '+key('replay')],['Use / Buy',key('det')],
   ['Vesper / Keep tier',key('hook')],['Stasis / Grenade',key('five')+' / '+key('four')],
   ['Flashlight',key('sling')],['Map / Pin','Hold '+map+' / ↑ ↓ or wheel'],['Menu / Resume','Esc or H'],['Controls in menu',',']
 ];
 rows.push(['Rebuild a window',rebuild]);
 if(coop)rows.push(['Revive teammate',revive],['Team ping',touch?'Tap PING':pad?glyph('Left'):key('other')]);
 else rows.push(['Bloom gum · Revive',revive],['Pass a Gale offer','Hold '+pass]);
 rows.push(['Shorten break','Hold '+skip+' away from supplies'],['Tideglass · Slash / Heavy','Tap / Hold '+(touch?'FIRE':pad?glyph('RT'):'Left click')]);
 const move=touch||pad?'the left stick':key('move');
 const fire=touch?'Hold FIRE':pad?'Hold '+glyph('RT'):'Left click';
 const intro=[
  'Move with *'+move+'*. *'+fire+'* to fire Ember. Aim for the head.',
  'At arm’s length, face the infected and '+(touch?'tap':'press')+' *'+knife+'* to use your knife.',
  '*Red dots* are infected. Sidestep a swing. Each kill earns *100 points* before bonuses.',
  'Follow the gold diamond to *'+power+'*. *'+action('POWER')+'* at the low switch. It’s free.'
 ];
 // Last Light guide.js, adapted to the local shortcuts. Here 0 pins
 // the garage. Selecting a stop again returns to the story marker.
 const pin=touch?'Tap the radar. Tap a dot or name to pin it. Tap it again to clear.':
  'Hold *'+map+'* for the live map. '+(pad?'Hold *D-pad ↑ ↓* to browse. Scroll past the end to clear.':
  'Hold *↑ ↓* or use the wheel to browse. Press *'+key('nine')+'* for Power or *'+key('winch')+'* for the garage. Press the same key again to clear.');
 const rescue=coop?
  '*Team rescue* · Stay near a downed friend. '+revive+' for 1.6 seconds within the 18-second rescue window. If someone survives, players who bleed out return next round. The match ends if everyone goes down.|'+
  'Your balance and upgrades are personal. End a break early by holding *'+skip+'* together away from supplies while everyone is standing. The room stays live in the menu.|':
  '*Downed?* '+revive+' for 1.6 seconds within the eight-second window to use your Bloom gum. Hold *'+skip+'* away from supplies to shorten a break.|';
 // Explain prerequisites before a run reaches the corresponding prompt.
 const details=`#On the block|
 *Windows* · ${rebuild} at a broken barricade. Each board buys time and earns points.|
 *Rockets* · Use *${rocket}* for the free launcher. Blast through cover${ship?' or knock infected overboard.':' to open a new route.'}|
 *Neighborhood drops* · Run through a glowing token before it expires. Active clocks pause between waves.${coop?' One pickup covers the team.':''} *Surge Pay!* doubles points for 18 seconds. *Shatter!* drops any non-boss in one hit for 12 seconds. *Sprinkler Snap* freezes nearby walkers. *Supper Club* heals you on nearby kills. *Curb Surf* lets you slide farther and again sooner. *Porch Radio* draws walkers to the pickup spot. Leave the radio behind and make your escape.|
 *Pinwheel Run* · A pickup can launch a paper pinwheel from round 3. Catch it on foot up to three times for 2, 4 and 8 seconds of protection.${coop?' Anyone can make the next catch for the team.':''}|
 *Stasis* · Freeze infected in sight within eight metres for 2.5 seconds. *Grenade* · Aim with the reticle. Look down for a short toss or up for a longer arc. Each recharges in 12 seconds.|
 #Weapons & supplies|
 *Gale Post* · Switch off rockets first. ${action('DRAW')} at the green wings to draw a mystery weapon for *500 points*. Switch slots to keep a favorite. ${action('TAKE')} within 10 seconds to take the offer. With power on, press *${keep}* during the offer to keep your tier for 60% of that tier’s total cost. The regular swap resets the tier. ${coop?'':'To pass, step 4–12 metres away and hold *'+pass+'* for half a second. '}A rare draw comes within four tries.|
 *Vesper* · ${upgrade} at the violet bolt. Keep moving while it charges. Five tiers cost 1,000 to 5,000 points in steps of 1,000.|
 *Wall stock* · Pick the slot to replace before you buy. Choose Zipline (650), Quarry (1,200) or Sunspot (2,800). Return to the same rack to refill that gun’s reserve for 250, 350 or 600 points, even if it’s holstered.|
 *Ammo* · During breaks, refill all three reserves at the main station for 100 points. Finish reloading first. ${secondary('GUM')} there for a random *Bubble Gum* boost (300) when no gum is active.|
 *Street ammo* · When your reserve has room, pin Street ammo on the map. ${action('AMMO')} to add one magazine to the current reserve for 150 points. The cases share an 18-second cooldown.|
 *Armor* · Spend 1,750 for 30% less damage. ${secondary('HEAL')} at the armor station during a break for full health (150). The *Shell* badge blocks a hit, then recharges. The three ranks cost 1,500, 4,000 and 8,000. They recharge in 20, 12 and 7 seconds.|
 ${coop?'':'*Round 12 · Backbeat* · With power on, visit Armor with Shell III. Spend 450 × the starting round, up to 18,000, for three waves. Jump just after a block near a pair to freeze them and heal.|'}
 #Power & shortcuts|
 *Power* · Pin *${power}* on the map.${court?' Cross the road to the front yard when traffic clears.':''} ${action('POWER')} at the free switch.${coop?' Anyone can restore power.':''} If the switch is destroyed, the same pin can lead to Backup power.|
 *Amber Coil* · With power on, pin *${garage}* on the map.${ship?' Look on B2.':court?' Pass the traffic island on the north side, then follow the drive.':''} ${action('OPEN')} to open the housing for 1,500 points${coop?' for everyone':''}. Select a weapon, then ${touch?'tap COIL':'use the housing again'} for one free tier${coop?' per player':''}. Taking it later saves more points.|
 ${coop?'':`*Last Stand* · Look for the flag at *${flag}*. ${action('JOIN')} to join, then finish the wave there to call in stronger enemies. Stay close to earn the extra kill points.|`}
 ${court?'*Rivet Sun* · The shotgun costs 1,250 at the rack on the Ranch. Approach the front of the case.|':`*Garage ammo* · Opening the housing also unlocks the Rivet Sun shotgun (1,250) and a 350-point crate. The crate refills both ordinary reserves. It leaves your rockets alone.|
 *Garden Loop* · Pin *North Cut* or *South Cut* on the map. ${action('OPEN')} on foot to open either gate for 400 points.${coop?' The first to pay opens it for the team.':''}|
 *Velvet Verge* · ${action('VERGE')} for slower enemies and less damage, with extra sway for 45 seconds (450). Find cover first. You can’t fire while lighting up.${coop?'':' From solo round 15, repeat orders cost 400 × the last order’s round, up to 16,000. Wait three rounds or cross both open cuts on foot to pay 450 again. The second gate takes your next order too, once the effect ends.'}|
 ${coop?'':`*Paper Route* · Pin the pink letter on the map. Walk up to the glowing envelope. Collect three to recover all the way to 100 HP for the rest of the run. Reread the letters here in Controls.|
 *Rain Check* · With power on, your first revive intact and no gum active, pick up a free Ticket Twist at Rain Check. Use it at Gale Post within 90 seconds. Spent your solo revive? Restore power and open both cuts. Pin Rain Check and pay 7,500 for a 19-second lap. Take either cut, cross Front Drive, then run through the other cut and back to the start to earn another revive. A second ticket costs 15,000 and gives you 16 seconds. Miss the deadline and the ticket is gone.|`}
 #Last Call · Optional|
 After power returns, find *Line 4*. ${action('CALL')} to answer. Listen for two notes, then jump once on the flash. ${coop?'Anyone inside the ring can jump. The team needs three successful flashes.':'Record three replies inside the ring.'} Return to the power switch. ${action('PLAY')} to play the tape for 1,160 points and a 14-second shield.|
 ${coop?`*Home Together* · After the tape and a Guard round, everyone must vote at the power switch in the same round. ${use} to preview, then again to vote. Split up and follow your assigned rings. Hold both cuts together for three seconds with infected still alive, within 30 seconds. Clear the wave, then gather on the front step during the break. A win ends the run. Miss or lose a teammate and endless play continues.|`:`*Corner light* · After Last Call, look for the free light near Line 4. During a wave, lead three ordinary pursuers into its glow at once on foot. Stay close. The light stops them for six seconds. Light the corner before paying for a Collect Call.|
 *Collect Call* · After Last Call, return to the Line 4 payphone from round 12. ${action('BUY')} to pay 300 × the round (up to 12,000). Each of the next three power-ups that drop closer to the power switch than the phone offers a shield for at least four seconds. Light the corner first and new calls work on both sides.|
 Catch the first two, then take gold on the third for a 14-second shield. If the third splits, choose the nearby star for eight seconds or the gold diamond across the crowd for 14. After gold fades, either pays eight. You can collect only one. A token you let expire costs one call.|
 *First Light* · Finish Last Call and survive the first Guard round. Return to the switch to preview an optional ending. Confirm, then hold the south and north rings in order before clearing the next wave. Each ring needs four seconds with an infected loose. A nearby pursuer charges it twice as fast. You have 30 seconds to light both. Clear the wave, then reach the front step during the break. From round 12, first collect the south median lantern within nine seconds of clearing. Sprint home in five seconds. A win ends the run. Missed attempts return to endless play.|
 *Block Party* · For a different ending from round 12, light both cuts. Before the last three pursuers fall, lead a group of three through each median light. Watch the hanging lanterns and finish the usual run home.|`}`}
 #The Crossing Guard|
 Watch the countdown. At zero, stand still for *STOP* or move for *WALK*. Later calls add *DUCK* (crouch) and *JUMP* (be airborne). Answer correctly to stun the Guard and deal double damage for a moment. Breaking sight cancels the signal.|
 *Dead Line* · From round 7, staying in one spot with pursuers in sight can make a phone ring underfoot. Step outside the amber dial before it finishes counting down.|
 ${coop||court?'':'*The Carillon* · In rounds 8, 18 and every ten after, three bells send out a wave. Jump at the double chime to stun the crowd. Walls give cover.|'}
 *Getting clear* · Sidestep a walker as its arm draws back. Run around packed groups.|`;
 return {rows,touch,device:(touch?'Touch':pad?'Controller':'Keyboard & mouse')+(coop?' · Co-op':''),intro,rescue,pin,details,
  signHint:(touch?'Tap ':'Hold ')+map+' for map',
  bindingHint:touch?'Swipe to scroll':pad?'Left stick or '+pair('Up','Down')+' to scroll · '+glyph('B')+' back':'Scroll ↓ · Esc back'};
}
const cream='#f4edda',paper='#d9dcd6',orange='#ff733e',rose='#ffafd4';
const font='Arial,Helvetica,sans-serif';
const box=(style,children)=>({style:'display:block;'+style,children});
const line=(text,style='')=>({text,style:'display:block;font:inherit;letter-spacing:inherit;white-space:normal;color:inherit;'+style});
const rect=(x,y,w,h)=>'position:absolute;left:'+x+'px;top:'+y+'px;width:'+w+'px;height:'+h+'px;';
const weight='font-weight:400;color:'+paper+';';
function rich(value){
  return value.split('*').map((text,i)=>line(text,'display:inline;'+(i%2?'font-weight:700;color:'+cream+';':weight)));
}
function article(value,heading){
  return value.split('|').map(s=>s.trim()).filter(Boolean).map(s=>
    s[0]==='#'?heading(s.slice(1)):box('margin:.7em 0 0;'+weight,rich(s)));
}
function numbered(items,letter=false){
  return box(letter?'margin:5px 0 0;font:16px/1.32 Georgia,serif;color:#35272a;':'margin:.7em 0 0;'+weight,
    items.map((item,i)=>box('display:grid;grid-template-columns:'+(letter?'1.25em':'1.45em')+' minmax(0,1fr);align-items:baseline;'+
        'margin-bottom:.5em;',[
      line((i+1)+'.','text-align:right;padding-right:.28em;'+(letter?'color:#9e365a;font:700 11px Arial,sans-serif;':'font-weight:700;color:#ff996b;')),
      letter?line(item,'padding:3px 0 3px .32em;border-top:1px solid #b978662e;color:#35272a;'):box('padding-left:.32em;',rich(item))
    ])));
}
function storyPages(book,icon,narrow,heading){
  return box('margin-top:1.5em;display:flow-root;',[
    heading('Paper Route',book.count+' stories complete',true,rose),
    ...book.pages.map(([id,n])=>{
      const {name,notes,ink}=stories[id];
      return box('position:relative;margin-top:10px;padding:12px 12px 12px '+(narrow?36:45)+'px;background:#fff0da;color:#35272a;border-left:4px solid #e77ca6;',[
        icon('#a52a53',ink,narrow?20:26,'position:absolute;left:'+(narrow?8:10)+'px;top:10px;','-2 -2 28 28'),
        box('display:flex;align-items:baseline;justify-content:space-between;gap:8px;font-size:14px;',[
          line(name,'color:#35272a;'),line(n===3?'Complete':n+'/3','font-size:12px;letter-spacing:.055em;color:#882246;white-space:nowrap;')
        ]),
        numbered(notes.slice(0,n),true)
      ]);
    })
  ]);
}
function guideTip(touch){return touch?'Tap × to return to the pause menu.':'Close Controls, then choose Resume or Back to menu.';}
function shipName(config){return config.ship?'Deck signs':'Street signs';}
function fieldGuide(config,icon,phone,book){
  const {rows,device,touch,intro,rescue,pin,details,signHint,bindingHint}=guideCopy(config);
  const W=config.width,one=W<=780,tiny=W<=440,narrow=W<=560;
  function small(value,stack=tiny){
    return line(value,'display:'+(stack?'block;margin:3px 0 0;':'inline;margin-left:1em;')+
      'font-size:12px;letter-spacing:.055em;text-transform:none;color:#d7d7ce;font-weight:400;');
  }
  function heading(label,hint,first=false,color='#ff996b'){
    return box('margin:'+(first?'0':one?'1.5em':'1.65em')+' 0 .75em;font-size:13px;letter-spacing:.15em;color:'+color+';text-transform:uppercase;',[
      line(label+(hint?' ':''),'display:inline;'),...(hint?[small(hint)]:[])
    ]);
  }
  const headerSize=phone||tiny?15:17;
  const headerPad=phone?'10px 46px 10px 16px':tiny?'10px 50px 10px 15px':'15px 56px 15px '+(one?18:26)+'px';
  const header=box('position:sticky;z-index:1;top:0;background:#101b21;padding:'+headerPad+';min-height:'+(phone?44:56)+
    'px;font-size:'+headerSize+'px;letter-spacing:.14em;color:'+orange+';text-transform:uppercase;border-bottom:2px solid #ff8048;',[
    line('Controls ','display:inline;'),...(book&&W<620?[]:[small(device)])
  ]);
  const place=config.ship?'Capsize':config.court?'Sweet Hollow':'Meridian';
  const first=box('',[heading('Your first round',place,true),numbered(intro),...article(rescue,heading)]);
  const signs=box('display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:'+(tiny?'8px':'8px 12px')+';',
    legend.map(([color,path,label])=>
      box('display:flex;gap:'+(tiny?6:9)+'px;align-items:center;font-weight:400;color:'+cream+';',[icon(color,path,17),line(label)])));
  const left=[heading(shipName(config),signHint),signs,...article(pin,heading),...article(details,heading)];
  const cell='padding:7px 0;border-top:1px solid #fff2;overflow-wrap:anywhere;';
  const controls=[
    heading(touch?'Touch controls':'Bindings',bindingHint,true),
    box('display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,1fr);',
      rows.flatMap(([action,key])=>[line(action,cell+'color:'+cream+';'),line(key,cell+'text-align:right;padding-left:10px;color:#ffbc92;')])),
    line(guideTip(touch),
      weight+'margin:.7em 0 0;')
  ];
  const grid='display:grid;grid-template-columns:'+(one?'minmax(0,1fr);gap:0;':'repeat(2,minmax(0,1fr));gap:clamp(24px,3vw,44px);')+
    'padding:'+(phone?'12px 16px;font-size:13px':tiny?'15px':one?'18px':'22px 26px 28px')+';';
  const right=one?'margin-top:1.5em;':'';
  const table=box(right,[...controls,...(book?[storyPages(book,icon,narrow,heading)]:[])]);
  const content=box(grid,one?[first,table,...left]:[box('',[first,...left]),table]);
  // Spawn exposes scroll distance, not element offsets. A one-frame native
  // layout on Letters presses measures exactly the rows preceding the stories.
  function beforeStories(){
    return [header,box(grid+'padding-bottom:0;',[
      one?first:box('',[]),box(right,[...controls,box('height:1.5em;',[])])
    ])];
  }
  return {header,content,beforeStories,device,headerSize};
}
// The close and letters presses are independent of the scrolling body. A
// single scroll surface owns touch, wheel and both controller sticks.
export function menuGuide(config,{x,y,w,h}){
 const phone=config.phone;
 const map=config.map??(config.ship?5:state.game),court=map===101;
 const book=!config.coop&&!court&&readLetters();
 const urls=[];
 function icon(color,path,size,extra='',view='0 0 20 20'){
  try{
   const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+view+'"><path fill="'+color+'" fill-rule="evenodd" d="'+path+'"/></svg>';
   const url=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'}));
   urls.push(url);
   return {style:'flex:none;display:block;width:'+size+'px;height:'+size+'px;background:url("'+url+'") center/contain no-repeat;'+extra};
  }catch{return line('●','color:'+color+';font-size:'+size+'px;'+extra);}
 }
 const mode=fieldGuide({...config,width:w,ship:map===5,court},icon,phone,book);
 const base='font:700 clamp(14px,1vw,16px)/1.45 '+font+';text-align:left;color:'+cream+';white-space:normal;box-sizing:border-box;color-scheme:dark;';
 const panel=base+'background:#0e181dfc;border:1px solid #fff3;border-radius:5px;pointer-events:auto;overflow-x:hidden;overflow-y:auto;overscroll-behavior:contain;touch-action:pan-y;scrollbar-color:#ff824a #171f23;';
 const veil=spawn({style:'position:absolute;inset:0;z-index:3512;background:#03080bb5;pointer-events:auto;',press:{}});
 const press=base+'z-index:3514;display:flex;justify-content:center;align-items:center;pointer-events:auto;cursor:pointer;transition:color .18s;';
 const surface=spawn({style:rect(x,y,w,h)+panel+'z-index:3513;',scroll:{},children:[mode.header,mode.content]});
 const height=phone?44:56;
 const close=spawn({style:press+rect(x+w-1-height,y+1,height,height)+'font-size:29px;font-weight:400;'+
  (config.pad?'outline:1px solid #ff8754;color:#ff8754;':'')+'&:hover{color:#ff8754;}',text:'×',press:{}});
 const span=w<315?68:128;
 const letters=book?spawn({style:press+rect(x+w-height-span-6,y+4,span,height-6)+
  'font-size:12px;letter-spacing:.04em;white-space:nowrap;color:'+rose+';border:1px solid #ffafd463;border-radius:3px;&:hover{color:#fff8e8;border-color:currentColor;}',
  text:(config.pad?glyph('Right')+' ':'')+(w<315?'Letters':'Letters · '+book.count),press:{}}):null;
 let ruler=null,offset=0,disposed=false;
 return {
  step(pad){
   if(disposed||close.press.pressed||veil.press.pressed)return true;
   const scroll=surface.scroll;
   if(letters&&(letters.press.pressed||pad?.letters)&&!ruler)
    ruler=spawn({style:base+rect(x+1,y+1,w-2,1)+'overflow-y:auto;overflow-x:hidden;opacity:0;pointer-events:none;',scroll:{},children:mode.beforeStories()});
   if(ruler?.scroll.end>0){
    scroll.y=Math.max(0,Math.min(scroll.end,ruler.scroll.end+1-94));destroy(ruler);ruler=null;
   }
   const amount=pad?.scroll||0;
   const wheel=scroll.y===offset&&pointer.x>=x&&pointer.x<x+w&&pointer.y>=y&&pointer.y<y+h?pointer.wheel:0;
   if((amount||wheel)&&scroll.end>0)scroll.y=Math.max(0,Math.min(scroll.end,scroll.y+amount+(wheel||0)));
   offset=scroll.y;
   return false;
  },
  offset(){return surface.scroll.y;},
  seek(value){surface.scroll.y=Math.max(0,value||0);},
  dispose(){
   if(disposed)return;
   disposed=true;
   for(const t of [letters,close,surface,veil,ruler])if(t)try{destroy(t);}catch{}
   for(const url of urls)URL.revokeObjectURL(url);
  }
 };
}

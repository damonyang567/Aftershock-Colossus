// Read the same book that drives the mission board. No queue to save,
// daily login bonus, or compulsory replay between an ending and a job.
import {level,unlocked,challenge,dailyToken} from './catalogue.js';
import {shift,shifts} from './shifts.js';
import {endingHint,scriptFor} from './script.js';
import {cover} from './art.js';

const two=n=>String(n).padStart(2,'0');
const number=id=>id>64?'B'+two(id-64):two(id);
const row=(id,label,note='')=>({id,label,note});
const play=(id,label,note)=>({...row(id,label,note),primary:true});
const back=row('back','Back'),main=row('menu','Main menu');
const ids=Array.from({length:96},(_,i)=>i+1);
const sides=ids.slice(64);
const found=b=>ids.filter(i=>b.intel[i]===1).length;
const missing=b=>ids.filter(i=>!b.intel[i]&&unlocked(b,i));
const sideLeft=(b,i)=>!b.wins[i]&&unlocked(b,i);
const shiftLeft=(b,z)=>b.wins[z.act*8]&&!b.shiftWins[z.id];
const tomorrow=b=>b.daily[dailyToken()-0x80000000];
const practice=(b,id)=>b.wins[id]?'playA'+id:'job'+id;
const mask=b=>b.endings&7;
const count=b=>[1,2,4].filter(bit=>mask(b)&bit).length+' / 3';
const nextTape=b=>missing(b).sort((i,j)=>(b.tries[i]||0)-(b.tries[j]||0))[0];

function sideOffer(b,id){
 return {action:play('job'+id,'Play '+level(id).title,number(id)),detail:scriptFor(id,b).open[1],sub:'B-side · '+level(id).place};
}
function shiftOffer(z){
 return {action:play('startShift'+z.id,'Play '+z.title,'Shift '+two(z.id)),
  detail:z.id===19?'Jo’s boy is on the tape. Listen for the skip in the diner jukebox.':z.hook,
  sub:'Three calls on one clock'};
}
function routeOffer(b){
 for(const id of ids){
  if(!b.wins[id]||!level(id).alt?.length)continue;
  const side=!b.routeWins[id]?'B':!b.primaryWins[id]?'A':'';
  if(side)return {action:play('play'+side+id,'Play route '+side,number(id)),
   detail:level(id).title+' · '+level(id).place,sub:'Try the other route. Your story stays put.'};
 }
}
export function dispatchOffer(b){
 const jo=shift(19);
 if(shiftLeft(b,jo))return shiftOffer(jo);
 // Follow the first shift back to its night drill with June. As the
 // board fills, lead into unplayed memories from other completed reels.
 const order=[jo,...shifts.filter(z=>z!==jo)];
 for(const z of order)if(b.shiftWins[z.id]){
  const cut=z.legs.find(o=>o.id>64&&sideLeft(b,o.id));
  if(cut)return sideOffer(b,cut.id);
 }
 const set=shifts.find(z=>shiftLeft(b,z));
 if(set)return shiftOffer(set);
 const side=sides.find(i=>sideLeft(b,i));
 if(side)return sideOffer(b,side);
 const tape=nextTape(b);
 if(tape)return {action:play(practice(b,tape),'Find the tape',number(tape)),
  detail:level(tape).intel.label+' · '+level(tape).place,sub:'Follow the cassette marker in '+level(tape).title+'.'};
 const route=routeOffer(b);
 if(route)return route;
 if(!tomorrow(b))return {action:play('daily','Play today’s job'),detail:level(challenge(dailyToken())).title,sub:'Everyone gets the same draw today.'};
 return {action:play('remix','Play a new remix'),detail:'Take a new route through an old recording.',sub:'Best streak · '+b.remixBest};
}

// Last Calls can add a dedicated board without sharing the shift or tape
// namespaces. The handler can show a sheet or return a standard job command.
let lastCalls;
export function installLastCalls(handler){lastCalls=handler;}
export function handleLastCall(q,cmd){return lastCalls?.(q,cmd);}

export function dispatchPage(b,kind='dispatch',page=0){
 const base={eyebrow:'DEAD AIR   /   NIGHT DISPATCH',image:cover};
 if(kind==='deskJobs'){
  const sidesWon=sides.filter(i=>b.wins[i]).length,shiftsWon=shifts.filter(z=>b.shiftWins[z.id]).length;
  return {...base,title:'All jobs',choices:[
   row('shifts','Night shifts',shiftsWon+' / '+shifts.length),row('bonus','B-sides',sidesWon+' / 32'),
   ...(lastCalls?[row('lastCalls','Last Calls')]:[]),
   row('daily','Daily job',tomorrow(b)?'Played today':level(challenge(dailyToken())).place),
   row('deskTapes','Field tapes',found(b)+' / 96'),row('deskLibrary','Story & remixes'),back]};
 }
 if(kind==='deskLibrary'){
  const route=routeOffer(b);
  return {...base,title:'Story & remixes',choices:[row('board','Mission board'),...(route?[route.action]:[]),
   row('deskEndings','Endings',count(b)),row('remix','Endless remix','Best '+b.remixBest),row('settings','Settings'),back]};
 }
 if(kind==='deskTapes'){
  const lost=missing(b),pages=Math.max(1,Math.ceil(lost.length/4));
  page=(page+pages)%pages;
  const rows=lost.slice(page*4,page*4+4).map(i=>row(practice(b,i),number(i)+'  '+level(i).intel.label));
  return {...base,title:lost.length?'Missing tapes':'All tapes found',sub:lost.length?'Pick a mission, then follow the cassette marker.':'Every recording is in the archive.',
   choices:[...rows,row('archive','Tape archive',found(b)+' / 96'),back],nav:pages>1,page:page+1,pages,tab:'Missing',isBoard:true};
 }
 if(kind==='deskEndings'){
  // Same predicates and order as endingHint. Leave the finale available
  // even when the next ending needs a different call or a lost cassette.
  const heard=mask(b),n=found(b),relay=b.choices[48]===2,porch=relay&&n>=8;
  const outside=!!(heard&1)&&!!(heard&2)&&!(heard&4)&&!porch;
  const tape=outside&&n<8?nextTape(b):0;
  const change=outside&&n>=8||!!(heard&1)&&!(heard&2)&&!!(heard&4)&&porch;
  const choices=[];
  if(tape)choices.push(play(practice(b,tape),'Find a tape',number(tape)));
  if(change)choices.push(play('playA48','Change the call','48'));
  choices.push((choices.length?row:play)('job64','Replay the finale','64'),back);
  return {...base,title:heard===7?'All endings':'Next ending',detail:endingHint(b),choices};
 }
 const offer=dispatchOffer(b);
 return {...base,eyebrow:'DEAD AIR   /   AFTER HOURS',title:'Night Dispatch',detail:offer.detail,sub:offer.sub,
  choices:[offer.action,row('deskEndings',mask(b)===7?'All endings':'Other endings',count(b)),row('deskJobs','All jobs'),main]};
}

import assert from 'node:assert/strict';
import {ACT} from './colossus/rig.mjs';
import {ContactQueue,withContacts} from './colossus/contactQueue.mjs';
import {Outbox} from '../aftershock-src/solid/wire.js';
let count=0;
const check=(label,a,b)=>{assert.deepEqual(a,b,label);count++;console.log('[PASS]',label);};
const send=(parts,goal=1200,generation=31)=>({generation,tick:goal,actions:parts.map(([tool,tick],i)=>({tool,tick,owner:1,seed:123321-i,dx:42.12,x:1.45}))});
const pose=(n=1200)=>send([[ACT.POSE,n]],n);
const fresh=(flags={})=>{
 const q=new ContactQueue();
 q.schedule({boot:true,generation:31,game:2,...flags});
 q.receive({stats:{tick:50},tick:1111});
 return q;
};
for(const [label,c] of Object.entries({lesson:{first:true},other:{game:5},unknown:{game:102},team:{teamCity:true},standby:{standby:{}},
 survival:{zombies:true},match:{speedrun:true},resume:{resume:{tick:1111}}})){
 const p=pose();check(label+' has no change to the action',fresh(c).schedule(p),p);
}
for(const game of [2,100]){
 const q=fresh({game}),v=pose();
 const timeline=msg=>q.schedule(msg).actions.map(a=>a.tick);
 check('Skip later generation '+game,timeline({...v,generation:32}),[1200]);
 const first=send([[ACT.STEP,1160],[ACT.POSE,1160],[ACT.POSE,1166]]);
 const old=structuredClone(first);
 const early=q.schedule(first);
 check('Keep a sole with the matching pose '+game,early.actions.map(a=>a.tick),[1112,1112,1113]);
 check('Forward identical payloads except time '+game,early.actions.map((a,i)=>({...a,tick:old.actions[i].tick})),old.actions);
 check('Source events are untouched '+game,first,old);
 check('Retain any existing due turns '+game,timeline(v),[1114]);
 q.receive({more:3,tick:1136});
 check('A partial batch is an actual session turn '+game,timeline(pose(1201)),[1137]);
 const report={stats:{tick:111},tick:1145};q.receive(report);
 check('The counter includes every delivered action '+game,report.stats.directContacts,5);
 const mixed=send([[ACT.BIRTH,1180],[ACT.POSE,1195]]);
 check('A mixed batch is left intact '+game,q.schedule(mixed),mixed);
 check('A pose cannot pass a detonation '+game,timeline(pose(1213)),[1196]);
 q.receive({stats:{},tick:1214});
 check('Near the confirmed turn there is no change '+game,timeline(pose(1217)),[1217]);
 const reset=send([[250,1230]],1240);
 check('Keep the original reset '+game,q.schedule(reset),reset);
 check('After reset wait for fresh acknowledgement '+game,timeline(pose(1251)),[1251]);
 q.receive({tick:1264,boot:true,stats:{}});
 check('First valid command in the new city '+game,timeline(send([[ACT.POSE,1300]],1300)),[1265]);
 const crew={...pose(1340),crew:true};
 check('Crew command changes nothing '+game,q.schedule(crew),crew);
 check('Remain clear of shared state '+game,timeline(send([[ACT.POSE,1360]],1360)),[1360]);
}
const q=fresh();
const u=fresh(),unordered=send([[ACT.POSE,1170],[ACT.POSE,1160]]);
check('Leave out-of-order historical batches intact',u.schedule(unordered),unordered);
const p=fresh();
p.schedule({crew:true,generation:31,actions:[],tick:1150});
check('Even empty shared-room requests disarm solo scheduling',p.schedule(pose()),pose());
q.receive({sync:true,tick:1170});
check('Do not retime during sync',q.schedule(pose()),pose());
const old=Outbox.prototype.pack;
try{
 const outbox=new Outbox();
 let given;
 const run=withContacts(e=>{given=e.data});
 run({data:{boot:true,game:2,generation:31}});
 outbox.pack({stats:{},tick:1010},[]);
 run({data:pose()});
 check('The real wire adapter sees a completed session frame',given.actions[0].tick,1011);
 const report={stats:{},tick:1045};
 outbox.pack(report,[]);
 check('Statistics reflect actual retiming',report.stats.directContacts,1);
}finally{Outbox.prototype.pack=old;}
console.log('Contact handoff checks passed:',count);

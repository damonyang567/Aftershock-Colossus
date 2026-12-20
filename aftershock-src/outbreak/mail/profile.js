// Spawn storage is asynchronous. The source album can continue to add
// letters during a slow read, even if this device has no storage.
import {albumRows,readAlbum,validLetter} from './album.js';
import {paperRouteRules} from './route.js';
const key='aftershock.zombies.letters.v1';
const now=()=>typeof time==='undefined'?0:time.now;
let current;

function failed(row){
 row.loading=row.busy=row.loaded=false;
 row.retryAt=now()+5;
}
function flush(row){
 if(row!==current||!row.loaded||!row.dirty||row.busy)return;
 const value=row.json;
 row.busy=true;
 function done(){
  row.busy=false;
  row.dirty=row.json!==value;
  if(row.dirty)flush(row);
 }
 function rejected(){
  // An acknowledgement can be lost after a successful write. Read
  // before retrying, including when another letter arrived in flight.
  failed(row);
  if(row.json!==value)load(row,true);
 }
 try{storage.write(key,value).then(done,rejected);}
 catch{rejected();}
}
function accept(row,data){
 if(current!==row)return;
 let saved=[];
 if(data!=null&&data!==''){
  if(typeof data!=='string'||data.length>4096)return failed(row);
  try{saved=JSON.parse(data);}catch{return failed(row);}
  // Leave an incompatible book intact. Never replace it with a partial run.
  if(!Array.isArray(saved)||!saved.every(pair=>Array.isArray(pair)&&pair.length===2&&validLetter(...pair)))return failed(row);
 }
 const merged=albumRows(saved);
 for(const [id,count] of readAlbum(row)){
  const best=Math.max(count,merged.get(id)||0);
  // Loading an old checkpoint is not a new visit to that story.
  if(row.restored?.get(id)!==count)merged.delete(id);
  merged.set(id,best);
 }
 row.restored=null;
 row.json=JSON.stringify([...merged]);
 row.loading=false;row.loaded=true;row.retryAt=0;
 if(row.json===data)row.dirty=false;
 flush(row);
}
function load(row,earned=false){
 if(row!==current||row.loading||row.busy)return;
 if(row.loaded)return flush(row);
 // Retry on the next earned letter or a later visit to the guide.
 // A new room can reset the clock. No polling or timers during play.
 const wait=row.retryAt-now();
 if(!earned&&wait>0&&wait<=5)return;
 if(typeof storage==='undefined')return;
 row.loading=true;
 try{storage.read(key).then(data=>accept(row,data),()=>failed(row));}
 catch{failed(row);}
}
// A solo checkpoint can outlive a pending write. Recover only missing
// pages, preserving the device's order even if its read finishes later.
export function recoverLetter(row,id,count){
 if(!validLetter(id,count))return;
 const book=readAlbum(row);
 if((book.get(id)||0)>=count)return;
 if(!row.loaded)(row.restored??=new Map()).set(id,count);
 book.set(id,count);
 row.setItem(key,JSON.stringify([...book]));
}
export function profile(){
 const owner=typeof me==='undefined'?null:me;
 if(current&&owner===current.owner){load(current);return current;}
 const row=current={owner,json:'[]',retryAt:0,getItem(){return this.json;},setItem(_,value){
  if(value!==this.json){this.json=value;this.dirty=true;}
  load(this,true);
 }};
 row.rules=paperRouteRules(row,()=> 'X');
 load(row);
 return row;
}

// The counts contain no email, handle, player ID, room ID or receipt.
// A private bit per step avoids counting repeat visits by the same player.
import {giftRecord} from './arsenal.js';
const pending=[];
export function markGift(step){
 if(typeof me==='undefined'||!me||me.builds||room.build)return true;
 const data=giftRecord();
 if(!data)return false;
 if(data.seen&step)return true;
 try{
  const request=spawn({giftCount:{stage:step},player:me});
  pending.push({request,owner:me,data,step,until:Date.now()+30000});
  data.seen|=step;
  return true;
 }catch{return false;}
}
export function finishCounts(){
 for(let i=pending.length-1;i>=0;i--){
  const {request,owner,data,step,until}=pending[i];
  let result;
  try{result=request?.giftCount;}catch{}
  if(result&&!result.done&&owner===me&&Date.now()<until)continue;
  if(result?.done&&result.error&&owner===me&&data===giftRecord())data.seen&=~step;
  try{destroy(request);}catch{}
  pending.splice(i,1);
 }
}

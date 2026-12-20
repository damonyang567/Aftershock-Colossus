// Only the solo writer can initiate this charge. Store its optional history
// in vacant survivor rows. Old readers ignore those rows. Reserve the full
// high-end gait area, and yield to every low-end projectile receipt.
const tag=0x42525431;
export const rushWords=3+9*24;
// Walk backwards from the same reserved bank. A Brute never occupies a
// nine-word victim row. It takes two words, plus one for an unpaired hit.
// The older header and victim order stay intact for existing readers.
const pinsTag=0x42500000;
export function saveRush(w,data,f,at){
 let heard=0,hit=0,next=at+3,tail=at+rushWords;
 for(let i=0;i<w.enemies.length;i++){
  const e=w.enemies[i],b=e.bowled;
  if(e.kind===2){
   if(w.wave===4&&e.heard)heard|=1<<i;
   const count=e.action===3?e.rushPins||0:0;
   data[--tail]=pinsTag|(e.rushPaid?256:0)|count;
   data[--tail]=e.id;
   if(count===1&&!e.rushPaid)data[--tail]=e.rushFirst;
   continue;
  }
  if(!b||e.kind>1||e.crawl||e.hp<=0||e.action>=10)continue;
  hit|=1<<i;
  data[next++]=b.brute;
  f[next++]=b.impact.at;f[next++]=b.staggerUntil;f[next++]=b.hurt;
  f[next++]=b.impact.direction.x;f[next++]=b.impact.direction.z;
  f[next++]=b.repulse?.left||0;f[next++]=b.impact.side;data[next++]=e.id;
 }
 if(heard||hit){data[at]=tag;data[at+1]=heard;data[at+2]=hit;}
}
export function loadRush(w,data,f,at){
 let next=at+3,tail=at+rushWords;
 const header=data[at]===tag,hasPins=(data[tail-1]&0xffff0000)===pinsTag;
 if(!header&&!hasPins)return true;
 const heard=header?data[at+1]:0,hit=header?data[at+2]:0,n=w.enemies.length;
 if(header&&!(heard|hit)||(heard&hit)||(heard|hit)>>>n||heard&&w.wave!==4)return false;
 for(let i=0;i<n;i++){
  const e=w.enemies[i];
  if(heard&(1<<i)){if(e.kind!==2)return false;e.heard=true;}
  if(hasPins&&e.kind===2){
   const word=data[--tail],count=word&255;
   if((word&~511)!==pinsTag||data[--tail]!==e.id||count&&(e.action!==3||count>=w.serial)||
      count>=2&&!(word&256))return false;
   if(count)e.rushPins=count;
   if(word&256)e.rushPaid=true;
   else if(count===1){
    const first=data[--tail];
    if(!first||first>w.serial||first===e.id)return false;
    e.rushFirst=first;
   }
  }
  if(!(hit&(1<<i)))continue;
  const brute=data[next++],t=f[next++],until=f[next++],hurt=f[next++];
  const x=f[next++],z=f[next++],left=f[next++],side=f[next++],id=data[next++];
  if(id!==e.id||e.kind>1||e.crawl||e.hp<=0||e.action>=10||
     !(brute>0&&brute<=w.serial&&brute!==id&&t>=0&&t<=Math.fround(w.time)&&
       until>=t&&until-t<=3&&hurt>=0&&hurt<=.381&&x*x+z*z>0&&x*x+z*z<=4.41&&
       left>=0&&left<=1&&Number.isInteger(side)&&Math.abs(side)<=1))return false;
  e.bowled={brute,repulse:left?{x,z,left}:null,hurt,staggerUntil:until,
   impact:{at:t,shown:true,zone:'arm',side,direction:{x,y:0,z}}};
 }
 return true;
}

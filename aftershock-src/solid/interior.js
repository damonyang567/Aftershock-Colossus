// Lightweight fit-out. A wall stops light and tools, but steel studs
// and plaster board never become structural columns. Wall, door, duct,
// diffuser and lamp have separate supports in the same material lattice.
import {sign,hang} from './signFittings.js';
import {pen,letters,stock} from './kit.js';
import {sequence} from './matter.js';
import {merge,dims} from './runs.js';

function install(site,f,level,index,d,kind,tag){
 const runs=merge(d.take());
 for(const a of runs){
  const m=a[6];
  if(m===54||m===29||m===11||m===55){
   const thin=Math.min(a[3]-a[0],a[4]-a[1],a[5]-a[2]);
   a[8]=Math.min(1,(m===54?.14:.193)/thin);
  }else if(m===50||m===18)a[8]=.19;
  else if(m===10||m===47)a[8]=.64;
  else if(m===49||m===27)a[8]=.79;
 }
 // Trim the ends of each partition and service where it meets
 // the installed frame. The post and the duct cannot own the same cell.
 const span=dims(runs),existing=[];
 for(const node of f.nodes){
  const v=node.bounds;
  if(v[0]>=span[3]||v[3]<=span[0]||v[1]>=span[4]||v[4]<=span[1]||v[2]>=span[5]||v[5]<=span[2])continue;
  // Keep the inside of the duct open through a partition.
  if(node.passage)existing.push(node.passage);
  for(const a of node.peek()){
   if(a[0]<span[3]&&a[3]>span[0]&&a[1]<span[4]&&a[4]>span[1]&&a[2]<span[5]&&a[5]>span[2])existing.push(a.slice());
  }
 }
 return site.add(kind,stock(runs,existing),f,level,{bay:index,tag,solid:true});
}
function partition(site,f,l,b,x,y,z,side,H,width,opening,r){
 const d=pen(x,y,z,side),skin=r()<.26?27:49;
 const shade=r()>.39?29:40;
 // Two distinct skins. A tool can punch through the first, leave a
 // stud exposed, or carry through and tear both sheets off the frame.
 function segment(u,v,h,k){
  if(v-u<.043)return;
  d(u,h,-.051,v,k,-.038,skin);d(u,h,.038,v,k,.051,skin);
  const n=Math.ceil((v-u)/1.202);
  for(let i=0;i<=n;i++){
   const w=u+(v-u-.032)*i/n;
   d(w,h+.031,-.038,w+.032,k-.031,.038,54);
  }
  d(u,h,-.038,v,h+.031,.038,54);
  d(u,k-.031,-.038,v,k,.038,54);
  if(!h){
   d(u,0,.051,v,.092,.067,shade);
   d(u,0,-.068,v,.092,-.051,shade);
   if(v-u>2.3){
    d(u+.186,.31,.051,u+.331,.391,.07,41);
    d(u+.213,.328,.071,u+.241,.359,.077,56);
    d(u+.261,.328,.071,u+.289,.359,.077,56);
   }
  }
 }
 if(opening>0){
  const a=opening,c=opening+1.115,h=2.227;
  segment(0,a,0,H);segment(c,width,0,H);segment(a,c,h,H);
  for(const q of [a,c])d(q-.041,0,-.077,q+.041,h+.027,.077,shade);
  d(a+.041,h-.045,-.078,c-.041,h+.028,.078,shade);
  if(r()<.291){
   // A door left open on the hinge side.
   d(c-.096,0,-.012,c-.047,h-.062,.958,40);
   for(const v of [.246,1.736])d(c-.057,v,.026,c+.009,v+.104,.089,54);
   d(c-.127,.9,.798,c-.016,1.005,.874,54);
  }
 }else segment(0,width,0,H);
 return ()=>install(site,f,l,b,d,'wall','stud partition');
}

function services(site,f,l,b,x,top,z,side,light,warm){
 // Exhaust and cable run on the underside of the deck. Their straps
 // actually reach the soffit. A cutter can sever the two independently.
 const d=pen(x,top,z,side);
 const foot=-1.293,cap=-1.051;
 for(const v of [-.272,.248])d(.19,foot,v,6.59,cap,v+.024,54);
 d(.19,foot+.012,-.248,6.59,foot+.037,.248,54);
 d(.19,cap-.023,-.248,6.59,cap,.248,54);
 for(let i=0;i<5;i++){
  const a=.239+1.557*i;
  d(a,foot-.032,-.316,a+.041,foot,.314,11);
  if(i!==1&&i!==3)for(const v of [-.302,.281])d(a,foot,v,a+.042,-.2375,v+.023,11);
 }
 d(.35,foot+.05,.272,6.42,foot+.094,.336,31);
 d(.35,foot+.117,.272,6.42,foot+.149,.309,29);
 const duct=install(site,f,l+1,b,d,'trim','supply duct');
 if(duct){duct.passage=d(.19,foot,-.272,6.59,cap,.272,0);d.take();}
 for(const u of [1.88,4.254])d(u,-1.132,1.27,u+.026,-.2375,1.297,11);
 d(1.63,-1.143,1.143,4.504,-1.057,1.421,54);
 d(1.681,-1.169,1.16,4.444,-1.143,1.411,41);
 for(const v of [1.198,1.323]){
  d(1.704,-1.199,v,4.416,-1.169,v+.061,light?(warm?18:50):61);
 }
 for(const u of [1.675,4.418])d(u,-1.206,1.161,u+.044,-1.136,1.415,54);
 install(site,f,l+1,b,d,'trim','ceiling light');
}

function lifts(site,f,l,b,x,y,z){
 const d=pen(x,y,z,1);
 // A recessed lift lobby. The colour strip wraps the door reveal.
 d(0,.042,.013,6.164,.23,.101,29);
 d(0,2.403,.018,6.164,2.668,.089,33);
 for(const a of [.591,3.626]){
  for(const v of [a-.095,a+1.877])d(v,0,.029,v+.095,2.382,.107,54);
  d(a,2.352,.029,a+1.877,2.399,.11,54);
  d(a+.522,2.458,.087,a+1.131,2.602,.115,56);
  d(a+.578,2.494,.115,a+.635,2.556,.138,31);
  d(a-.096,0,.075,a+1.956,.035,.23,54);
 }
 d(2.714,.214,.024,2.97,1.606,.076,54);
 d(2.741,.811,.076,2.93,1.34,.118,29);
 for(const h of [.937,1.146])d(2.791,h,.116,2.876,h+.077,.14,54);
 d(2.564,1.59,.013,3.12,2.174,.083,56);
 letters(d,String(l+1),2.844,1.708,.081,.041,41,1,.024);
 install(site,f,l,b,d,'trim','elevator entrance');
}
function lobby(site,f,x,y,z,bay){
 const d=pen(x+2*bay+1.18,y,z+bay*2+.63);
 // Ground-floor reception with a recessed plinth and a stone return.
 d(.15,0,-.712,5.61,.148,-.108,29);
 d(.037,.148,-.692,5.76,1.027,-.092,40);
 d(.041,.149,-1.635,.49,1.028,-.691,40);
 d(-.041,1.027,-.75,5.84,1.116,.024,51);
 d(-.041,1.027,-1.691,.578,1.116,-.75,51);
 for(let k=0;k<31;k++)d(.112+k*.183,.156,-.092,.151+k*.183,.988,-.048,9);
 install(site,f,0,6,d,'furniture','concierge desk');
 const a=pen(x+bay+.6,y,z+2*bay+.73);
 a(0,0,-.062,6.41,3.56,.037,27);
 a(0,.037,.037,6.41,.213,.084,29);
 a(0,2.778,.037,6.41,3.133,.093,40);
 for(let i=0;i<8;i++)a(.332+i*.714,.433,.037,.888+i*.714,2.719,.07,40);
 a(.11,1.31,.069,6.31,2.114,.084,29);
 const name=sign(a,'NORTH PIER',3.212,1.386,.084,.088,55,2,.061);
 hang(site,install(site,f,0,9,a,'wall','lift lobby'),0,name);
 // Protection along the unfinished side of the entry hall.
 for(const p of [0,3]){
  const b=pen(x+bay*p+.86,y,z+bay*3-.492);
  for(const u of [.076,2.952,5.844]){
   b(u-.126,0,-.31,u+.146,.091,.304,28);
   b(u-.039,.088,-.045,u+.048,1.083,.039,23);
  }
  for(const h of [.39,.962])b(.026,h,.035,5.95,h+.108,.095,23);
  b(.028,.047,.041,5.93,.207,.081,9);
  install(site,f,0,p+8,b,'furniture','safety rail');
 }
}
// A retained service spine, partial office strips and open working
// floors. Rooms are independent of the load-bearing column grid.
export function fitout(site,f,l,x,y,z,bay,H){
 // Fit the partitions around the service runs. An uninterrupted duct
 // retains all its hangers, and the cut-out belongs to the dry board.
 const walls=[];
 const divide=(...args)=>walls.push(partition(site,f,l,...args));
 const r=sequence(740151+Math.imul(l,283));
 if(l===0)lobby(site,f,x,y,z,bay);
 const height=H-1.027;
 if(l<13)lifts(site,f,l,5,x+bay+6.909,y,z+2*bay-.59);
 if(l!==0){
  for(const row of [0,2]){
   const steps=row?2*bay+.9:bay-.9;
   for(let i=0;i<4;i++){
    if(l<4&&r()<.57||l>3&&r()<.095)continue;
    const width=bay-.125;
    const opening=(row===2&&i===1||(row!==0||i!==1)&&r()>.79)?0:r()>.38?1.18:width-1.865;
    divide(i+row*4,x+i*bay+.0625,y,z+steps,0,height,width,opening,r);
   }
  }
  for(let i=1;i<4;i++){
   for(const k of [0,2]){
    if(l<3||r()>.614)continue;
    // Short returns leave a path along the outer windows.
    const end=z+(k?k*bay+bay-1.35:bay-.95);
    divide(4*k+i,x+i*bay+.488,y,end,1,height,bay-2.371,0,r);
   }
  }
  const b=1+4;
  if(l>2)divide(b,x+bay+.387,y,z+bay+.31,0,height,bay-.722,1.142,r);
  if(l>1)divide(b+2,x+bay*3+.829,y,z+2*bay-.36,1,height,bay-.772,1.251,r);
 }
 for(let i=0;i<4;i++)if(!l||i===2||r()<.751){
  const k=i===1?2:1;
  services(site,f,l,i+4*k,x+i*bay+.494,y+H,z+k*bay+2.484,0,
    !l||i===2&&l%5!==0||l>3&&r()>.55,!l||l%3===0);
 }
 for(const installWall of walls)installWall();
}

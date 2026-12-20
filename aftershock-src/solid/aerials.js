// Roof access, mechanical services and a separately mounted aerial.
// The pipework and frame are cut in the same 12.5 mm grid as the
// concrete. Gauge determines weight independently of a tube's outline.
import {pen,stock,gauges} from './kit.js';
import {merge} from './runs.js';

function aerial(site,f,x,y,z){
 const d=pen(x,y,z),feet=[];
 const pitch=3.525,half=pitch*1.5,run=2.325,low=2.65,high=4.575;
 const cols=[-half,-pitch*.5,pitch*.5,half];
 for(const p of cols){
  for(const k of [-run,run]){
   d(p-.252,0,k-.252,p+.252,.05,k+.252,11)[8]=.68;
   d(p-.0875,.05,k-.0875,p+.0875,high+.15,k+.0875,11)[8]=.135;
   d(p-.1525,low-.2,k-.1525,p+.1525,low+.209,k+.1525,36)[8]=.07;
   feet.push({point:[x+p,y,z+k],strength:23600});
  }
  d(p-.116,low-.21,-run-.48,p+.116,low,run+.48,11)[8]=.146;
 }
 // The diagonals are continuous stair-stepped stock. Each strip ends
 // at the next one, so a saw can open a gap across a single brace.
 function brace(k,a,b,flip,side){
  const n=Math.ceil((b-a)/.081);
  for(let i=0;i<n;i++){
   const u=a+i*(b-a)/n,v=a+(i+1)*(b-a)/n;
   const t=flip?n-1-i:i;
   const bottom=low+.074+(high-low-.144)*t/n;
   const top=low+.195+(high-low-.144)*(t+1)/n;
   const r=side?d(k-.0625,bottom,u,k+.0625,top,v,11):d(u,bottom,k-.0625,v,top,k+.0625,11);
   r[8]=.115;
  }
 }
 for(const side of [-1,1]){
  const k=side*run;
  d(-half-.19,low,k-.105,half+.19,low+.205,k+.105,11)[8]=.13;
  d(-half-.13,high-.044,k-.081,half+.13,high+.15,k+.081,54)[8]=.188;
  d(-half-.14,low+.79,k-.04,half+.14,low+.865,k+.04,11)[8]=.146;
  for(let i=1;i<cols.length;i++)brace(k,cols[i-1]+.0875,cols[i]-.0875,!!(i&1),false);
  const p=side*half;
  d(p-.075,high,-run,p+.075,high+.15,run,11)[8]=.149;
  d(p-.075,low,-run,p+.075,low+.185,run,11)[8]=.149;
  brace(p,-run+.0875,run-.0875,side<0,true);
  for(let n=0;n<10;n++){
   const u=-half+n*(2*half-.37)/9;
   d(u,low,k-.453,u+.335,low+.056,k+.447,54)[8]=.116;
  }
 }
 // Central mast clamped to a bridge, with its ladder and feeder.
 d(-1.95,low-.227,-.129,1.95,low+.257,.129,11)[8]=.126;
 for(const p of [-pitch*.5,pitch*.5])d(p-.068,high,-run,p+.068,high+.136,run,11)[8]=.143;
 d(-1.95,high-.05,-.127,1.95,high+.16,.127,11)[8]=.198;
 d(-.134,low,.12,.134,high+1.352,.389,11)[8]=.109;
 d(-.078,high+1.352,.178,.078,8.844,.33,11)[8]=.177;
 d(-.045,8.844,.21,.045,13.62,.3,54)[8]=.34;
 d(-.074,13.62,.179,.074,13.786,.329,32)[8]=.21;
 for(const p of [-.184,.184])d(p-.029,low,.309,p+.029,high+.152,.364,54)[8]=.22;
 for(let j=0;j<10;j++)d(-.229,low+.124+j*.282,.327,.229,low+.158+j*.282,.407,54)[8]=.159;
 for(const h of [6.586,8.608,12.355]){
  d(-.077,h,.186,.077,h+.071,.797,11)[8]=.18;
  d(-.04,h-.66,.769,.04,h+.716,.853,54)[8]=.108;
 }
 // Access ladder fixed to the two beams on the sheltered return.
 for(const p of [half-.684,half-.145])d(p-.0375,.25,-run-.198,p+.0375,high-.31,-run-.119,11)[8]=.177;
 for(let j=0;j<14;j++)d(half-.71,.317+j*.29,-run-.212,half-.12,.361+j*.29,-run-.16,54)[8]=.188;
 const rig=site.add('mast',merge(stock(d.take())),f,14,{bay:6,tag:'transmitter'});
 rig.shoes=feet;
}

function cooling(site,f,x,y,z){
 const d=pen(x,y,z);
 // Compressor feet, insulator pads, intake fins, cowl and discharge.
 for(const u of [-.84,.84]){
  d(u-.126,0,-1.637,u+.126,.142,1.637,6);
  d(u-.097,.142,-1.56,u+.097,.212,1.56,37)[8]=.42;
 }
 d(-1.16,.212,-1.67,1.16,.369,1.67,11)[8]=.128;
 d(-1.061,.369,-1.592,1.061,1.89,1.592,36)[8]=.024;
 d(-1.154,1.89,-1.691,1.154,2.016,1.691,54)[8]=.083;
 d(-.886,.462,1.59,.886,1.77,1.658,29)[8]=.116;
 for(let i=0;i<11;i++){
  const h=.5+i*.111;
  d(-.904,h,1.658,.904,h+.052,1.73,54)[8]=.124;
 }
 d(-.877,2.016,-1.116,.877,2.119,1.116,11)[8]=.072;
 for(let j=-5;j<=5;j++)d(j*.154-.023,2.119,-1.067,j*.154+.023,2.155,1.067,54)[8]=.184;
 d(-1.087,.463,-1.511,-1.061,1.627,-.688,54)[8]=.143;
 d(-1.128,.76,-1.459,-1.087,1.108,-.816,56)[8]=.16;
 for(const z of [-.57,-.37])d(-1.216,.316,z,-1.061,1.227,z+.089,24)[8]=.105;
 const unit=site.add('trim',stock(d.take()),f,14,{bay:6,tag:'condenser'});
 unit.shoes=[];
 for(const i of [-1,1])for(const k of [-1,1])unit.shoes.push({point:[x+i*.84,y,z+1.18*k],strength:9480});
}
function headhouse(site,f,x,y,z){
 // The top step passes through the same hole as the lower flights.
 const d=pen(x,y,z);
 d(.42,0,.55,.65,2.856,7.08,6);
 d(4.576,0,.55,4.78,2.856,7.08,6);
 d(.65,0,6.85,4.576,2.856,7.08,6);
 d(.65,0,.55,2.534,2.856,.7875,6);
 d(4.21,0,.55,4.576,2.856,.7875,6);
 d(2.534,2.256,.55,4.21,2.856,.7875,6);
 d(.228,2.856,.35,4.972,3.015,7.281,6);
 d(.228,3.015,.35,4.972,3.078,7.281,43);
 d(.819,.92,7.08,4.164,2.34,7.173,29)[8]=.092;
 for(let j=0;j<10;j++)d(.82,.961+j*.132,7.173,4.167,1.023+j*.132,7.271,54)[8]=.093;
 for(const z of [2.08,5.53]){
  d(.178,1.138,z,.42,2.241,z+.15,54)[8]=.143;
  d(.201,1.83,z+.15,.42,2.067,z+.875,29)[8]=.143;
 }
 site.add('wall',stock(gauges(d.take(),'wall')),f,14,{bay:5,tag:'stair head'});
}
export function equipment(site,f,x,y,z,bay){
 const u=x+4.35,v=z+3.35;
 aerial(site,f,u,y,v);
 for(const offset of [-3.525,0,3.525])cooling(site,f,u+offset,y,v);
 headhouse(site,f,x-bay,y,z-bay*.5);
 const d=pen(x,y,z);
 // A pair of feed pipes running across the back half of the roof.
 for(const t of [-7.25,-7.73]){
  for(let q=-11;q<=11;q+=2.75)d(q-.091,0,t-.239,q+.091,.277,t+.24,6);
  d(-11.5,.277,t-.089,11.44,.457,t+.089,36)[8]=.119;
  for(let q=-10;q<10;q+=3.42)d(q-.066,.256,t-.111,q+.066,.469,t+.111,11)[8]=.161;
 }
 site.add('trim',stock(d.take()),f,14,{bay:2,tag:'feed pipes'});
}

import {sine,cosine} from './scalar.js';
import {works,tyre,register} from './coach.js';
import {letters} from './kit.js';
import {pattern,bodywork} from './pressings.js';
import {lamps} from './lamps.js';
import {mass,S} from './runs.js';
import {vanPress,discWheel,truckFrame,pressShop,glazing,cabDoor,cabRoof,fascia,cargoTrim} from './boxVan.js';
function engine(d,x,y,z,large){
 const core=[];
 const w=large?.437:.324,h=large?.39:.275;
 core.push(d(x-w,y,z-.331,x+w,y+h,z+.331,29));
 for(const s of [-1,1]){
  core.push(d(x-w,y+h,z+s*.191-.1,x+w,y+h+.079,z+s*.191+.1,54));
  for(let j=0;j<4;j++)core.push(d(x-.242+j*.135,y+h-.081,z+s*.323-.052,x-.188+j*.135,y+h+.032,z+s*.323+.052,11));
 }
 d.weigh(core,large?467:214);
}
function interior(d,x,y,c){
 // Bucket seat, back, head restraint and its chromed rails.
 d(x-.241,y,-.259+c,x+.245,y+.155,.251+c,46,24);
 for(let j=0;j<6;j++)d(x-.24-j*.016,y+.143+.077*j,c-.229,x-.132-j*.016,y+.227+.077*j,c+.227,46,19);
 for(const j of [-1,1])d(x-.304,y+.536,c+.085*j-.011,x-.278,y+.731,c+.085*j+.011,54);
 d(x-.361,y+.683,c-.137,x-.229,y+.839,c+.137,37);
}
function steering(d,x,y,z){
 d(x-.086,y-.059,z-.029,x+.218,y+.038,z+.029,11,12);
 d(x-.107,y-.046,z-.081,x-.039,y+.046,z+.081,37);
 d(x-.065,y-.018,z-.152,x-.0225,y+.018,z+.152,56);
 for(let j=0;j<24;j++){
  const p=j*.261799,dy=sine(p)*.178,dz=cosine(p)*.178;
  d(x-.087-dy*.48,y+dy-.023,z+dz-.024,x-.046-dy*.48,y+dy+.023,z+dz+.024,37,5);
 }
}
export function car(s,x,z,side,m=33,taxi=false,wagon=false){
 const d=works(x,0,z,side);let wheel=0;
 const body=pattern(s,d,x,z,side,taxi,wagon,m);
 const {rear,front,W}=body;
 for(const p of [rear,front])for(const v of [-1,1])tyre(d,p,v*(W-.113),.327,wheel++);
 const shell=(...args)=>d.skin(d(...args),26);
 // Box-section longitudinal rails, sills, transaxle and heat shield.
 for(const k of [-1,1]){
  shell(-2.073,.227,.488*k-.053,2.07,.332,.488*k+.053,11,142);
  shell(-1.045,.225,.797*k-.046,1.047,.375,.797*k+.046,11,61);
  for(const a of [rear,front]){
   shell(a-.114,.276,.617*k-.107,a+.113,.38,.617*k+.107,29,62);
   shell(a-.134,.326,.55*k-.057,a+.132,.674,.55*k+.057,11,42);
   // The arch liner closes the daylight gap behind the tyre. A short
   // inward return above the wheel joins it to the outer quarter.
   const well=k*(W-.254);
   d(a-.406,.3125,well-.0125,a+.406,.7,well+.0125,37,3.8);
   d(a-.41,.7,Math.min(well,k*(W-.045)),a+.41,.725,Math.max(well,k*(W-.045)),37,3.8);
  }
 }
 // Drawn steel floor and the two deep aprons under the bumper
 // reinforcements. Redistribute the mass of the original blank over
 // its pressings, returns, bolt flanges and raised central tunnel.
 const pan=shell(-1.904,.288,-.661,1.981,.316,.661,11,22);
 const weight=mass(pan),parts=[pan],tail=body.tail+.059,nose=body.nose-.059;
 parts.push(shell(tail,.263,-.741,-1.904,.315,.741,11));
 parts.push(shell(1.981,.252,-.726,nose,.315,.726,11));
 for(const k of [-1,1]){
  // Longitudinal bead, inspection flange, two low trailing arms and
  // crush rails. Neither the wheels nor the exposed centreline move.
  parts.push(shell(-1.24,.269,k*.316-.052,1.251,.2875,k*.316+.052,36));
  parts.push(shell(-1.069,.264,k*.636-.037,1.058,.293,k*.636+.037,11));
  parts.push(shell(-1.571,.213,k*.595-.041,-.802,.2875,k*.595+.041,29));
  parts.push(shell(1.1,.21,k*.591-.058,1.633,.2875,k*.591+.058,29));
  parts.push(shell(tail+.081,.217,k*.5-.073,-2.073,.264,k*.5+.073,11));
  parts.push(shell(2.07,.225,k*.5-.072,nose-.054,.254,k*.5+.072,11));
 }
 d.weigh(parts,weight);
 d(-1.018,.317,-.803,1.039,.362,.803,46,4.1);
 shell(-.93,.332,-.133,1.136,.52,.133,11,34);
 // Transmission, rear differential, underbody crossmembers and fuel
 // plumbing. These connect the hub spindles to the load-bearing rails.
 d.weigh([
  shell(-1.612,.184,-.193,-1.249,.371,.193,29),
  shell(-1.438,.22,-.048,1.13,.293,.048,11),
  shell(.299,.209,-.161,.941,.397,.161,29),
  shell(-1.515,.2875,-.73,-1.34,.3625,.73,11),
  shell(1.3375,.2875,-.73,1.505,.3625,.73,11)
 ],139.4);
 for(const u of [-1.875,-.77,.194,1.811])shell(u,.191,-.691,u+.092,.317,.691,11,101);
 shell(-1.961,.153,.334,-1.339,.233,.585,36,35);
 shell(-2.386,.182,.38,1.561,.231,.432,11,21);
 shell(1.552,.307,-.591,1.898,.423,-.445,11,21.63);
 d(1.621,.417,-.594,1.914,.63,-.429,56,221);
 shell(-1.022,.371,-.651,-.9125,.584,.659,11,31);
 engine(d,1.525,.343,0,false);
 d(.744,.331,-.349,1.184,.55,.338,29,168);
 d(-2.053,.382,-.433,-1.456,.515,.433,17,106);
 d(-2.061,.518,-.623,-1.312,.587,.623,11,12);
 // The shorter saloon has a much steeper rake over the rear bench.
 // Move the seat and both posts together, clear of the inner laminate.
 const bench=taxi||wagon?-.811:-.686;
 for(const v of [-.382,.382]){interior(d,.121,.377,v);interior(d,bench,.394,v);}
 d(.756,.599,-.766,1.077,Math.round(body.base*80)/80-.025,.766,37,18);
 d(.691,.772,-.572,.886,.951,-.201,56);
 d(.6785,.844,-.526,.691,.922,-.269,35);
 steering(d,.675,.823,-.391);
 bodywork(body);lamps(body);
 return register(s,d,side,taxi?'Yellow cab':wagon?'Estate':'Saloon');
}
function badge(d,x,y,sequence){
 d(x,y,-.197,x+.024,y+.135,.197,56,4.59);
 d(x+.024,y+.008,-.173,x+.038,y+.127,.173,22,3);
 const draw=(a,b,k,c,e,h,m)=>d(k,b,-c,h,e,-a,m,2);
 letters(draw,['J236','J362','J623'][sequence]||'J'+(700+sequence),0,y+.024,x+.038,.0125,56,1,.0125);
}
export function truck(s,x,z,side){
 const d=vanPress(s,x,z,side),form=pressShop(d,x,z,side),box=pressShop(d,x,z,side);let wheel=0;
 for(const u of [-1.994,1.989])for(const v of [-.884,.884])discWheel(d,u,v,wheel++);
 truckFrame(d,x,z,side);
 d(-3.235,.776,-1.051,1.028,.8875,1.051,11,65);
 d(-3.23,.8875,-1.023,1.011,.95,1.023,8,29);
 d(-1.56,.438,-.74,-.796,.731,-.44,17,261);
 for(const k of [-1,1]){
  const z=k*1.04375,band=k*1.08125,rib=k*1.075;
  // Rails and battens start on the outer face of the box, at 1.06875.
  d(-3.218,.95,z-.025,1.014,3.194,z+.025,34,18);
  d(-3.25,1.089,band-.0125,1.052,1.201,band+.0125,35);
  d(-3.254,3.15,band-.0125,1.059,3.251,band+.0125,54);
  for(let j=0;j<13;j++)d(-3.04+j*.312,1.238,rib-.00625,-3.016+j*.312,3.15,rib+.00625,36,4.5);
  d(-3.264,.8,k*1.0625-.0625,-3.18,3.2625,k*1.0625+.0625,54);
  // Set the rear lamps into the crossmember. Leaving a millimetre
  // between the two castings can round to a full cell at some sites.
  box.sheet(-3.28,.791,k*.793-.165,-3.224,.931,k*.793+.165,52);
  d(-3.269,1.098,k*.483-.019,-3.234,3.076,k*.483+.019,11);
  for(const u of [.94,1.94,2.93])d(-3.292,u,k*.519-.103,-3.222,u+.062,k*.519+.103,54);
  d(-3.34,.336,k*.632-.335,-3.119,.454,k*.632+.335,11,136);
  d(-3.197,.394,k*.535-.053,-3.034,.865,k*.535+.053,11,102);
  d(1.211,.591,k*.861-.038,1.397,.935,k*.861+.095,11,75);
  d(1.464,.969,k*.438-.15,1.912,1.066,k*.438+.15,11,51);
  // Stock for the two doors, the lamp units and the mirror castings.
  form.sheet(1.095,.811,k*.976-.06,2.925,1.517,k*.976+.06,35,23.7);
  form.sheet(1.299,1.517,k*.93-.02,2.64,2.28,k*.93+.02,47,16);
  form.sheet(1.142,1.491,k*.941-.041,1.299,2.305,k*.941+.041,35);
  form.sheet(2.64,1.474,k*.941-.041,2.769,2.342,k*.941+.041,35);
  form.sheet(2.121,1.137,k*1.045-.029,2.299,1.204,k*1.045+.029,54);
  form.sheet(2.232,1.745,k*1.093-.171,2.295,1.832,k*1.093+.171,11);
  form.sheet(2.222,1.736,k*1.217-.076,2.316,2.021,k*1.217+.076,56);
  d(1.131,.554,k*.894-.175,1.51,.644,k*.894+.175,54);
  form.sheet(3.036,.871,k*.735-.22,3.097,1.079,k*.735+.22,50);
  form.sheet(3.05,.746,k*.735-.221,3.084,.821,k*.735+.221,23);
  form.sheet(1.284,2.43,k*.751-.091,1.43,2.512,k*.751+.091,23);
  cabDoor(form,k,side);
  interior(d,1.77,1.027,k*.448);
 }
 d(-3.236,3.19,-1.06,1.031,3.237,1.06,36,19);
 d(-3.236,.971,-1.032,-3.18,3.168,1.032,41,22);
 d(.961,.963,-1.032,1.016,3.168,1.032,34,16);
 // The sign and the edge fittings come out of the same box stock.
 box.sheet(-2.59,1.925,1.08125,.25,2.56,1.09375,34,8.1);
 letters(box.sheet,'PARCEL',-1.17,1.984,1.09375,.074,35,1,.025);
 box(-3.2625,.969,-.016,-3.236,3.17,.016,56);
 for(const k of [-1,1]){
  cargoTrim(box,k);
  // Reverse the reading direction on the far side, not the glyphs.
  const print=k>0?box:(a,b,l,c,e,h,m,g)=>box(-c-2.34,b,-h,-a-2.34,e,-l,m,g);
  print(-2.59,1.925,1.08125,.25,2.56,1.09375,34,8.1);
  letters(print,'PARCEL',-1.17,1.984,1.09375,.074,35,1,.025);
 }
 box.finish();
 engine(d,2.394,.473,0,true);
 d(1.113,.913,-.972,2.894,.99,.972,11,47);
 form.sheet(1.109,.99,-.967,1.184,2.275,.967,35,25);
 form(1.109,.99,-.967,1.184,2.3,.967,35,25);
 form.sheet(1.081,2.28,-.982,2.884,2.447,.982,35,23);
 form.sheet(2.891,.581,-.978,3.052,1.436,.978,35,27);
 form.sheet(2.749,1.436,-.952,2.937,1.54,.952,35,27);
 d(2.571,1.259,-.901,2.861,1.56,.901,37,28);
 form.sheet(3.052,.51,-1,3.162,.709,1,54,37);
 for(let j=0;j<6;j++)form.sheet(3.048,.833+.086*j,-.423,3.071,.892+.086*j,.423,29);
 glazing(d,form);cabRoof(form);fascia(form);form.finish();
 steering(d,2.458,1.57,-.38);
 const sequence=s.parcelPlates||0;s.parcelPlates=sequence+1;
 badge(d,3.162,.553,sequence);
 return register(s,d,side,'Parcel truck',true);
}

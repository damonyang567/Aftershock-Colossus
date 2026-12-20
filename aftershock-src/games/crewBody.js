import {tailor} from './crewShape.js';
import {crewHelmet} from './crewHelmet.js';
import {crewUpperArm,crewForearm} from './crewMotion.js';

// A fitted rescue drysuit beneath a two-lobe, automatically inflating
// flotation harness. All dimensions are in metres in the operator's frame.
const cloth=11,coral=23,binding=29,rubber=37,leather=46,reflector=54,ripstop=56,seal=60,metal=61,pull=64;
const pair=[-1,1];
const {sin,cos,exp,abs,pow,PI}=Math;
const pulse=x=>exp(-x*x);
function select(stations,indices){
 return indices?indices.map(i=>stations[i]):stations;
}
function crease(x,span){
 // A fold is not a decorative sine wave. The pull side goes taut and
 // a narrower downhill trough catches a cold shadow.
 return pulse(x/span)-.64*pulse((x-1.21*span)/(.72*span));
}
export function crewBody(m,tier,weapon){
 const fine=tier===0,mid=tier===1,seen=tier<2;
 const {loft,track,line,web,panel,sheet}=tailor(m,0);
 const n=[18,12,8,5][tier];
 const torso=[
  [.744,.052,.068,.016],[.763,.12,.099,.021],[.799,.16,.117,.024],
  [.844,.176,.129,.017],[.885,.174,.124,.014],[.918,.165,.116,.009],
  [.936,.164,.111,.007],[.961,.15,.107,.006],[.984,.149,.108,.005],
  [1.006,.158,.113,.005],[1.027,.155,.111,.005],[1.044,.157,.116,.002],
  [1.085,.168,.117,.001],[1.134,.176,.12,.003],[1.16,.18,.123,.004],
  [1.217,.186,.129,.006],[1.257,.187,.13,.005],[1.294,.185,.128,.004],
  [1.323,.198,.125,.005],[1.349,.215,.12,.005],[1.367,.215,.109,.009],
  [1.39,.189,.099,.009],[1.418,.137,.088,.008],[1.432,.092,.073,.009],
  [1.447,.065,.061,.006]
 ];
 const core=select(torso,fine?[0,1,2,3,5,7,9,10,11,12,13,15,16,17,18,19,20,21,22,23,24]:mid?[0,1,3,5,7,9,12,15,17,19,21,22,24]:[0,3,7,13,17,19,22,24]);
 loft(0,0,core,(j,k)=>{
  const a=2*PI*(k+.5)/n;
  return core[j][0]<.9&&cos(a)<-.24?ripstop:cloth;
 },n,.89,1,(p,a,j,s,z)=>{
  const h=p[1],f=-z;
  const lower=pulse((h-.802)/.105);
  p[1]+=.067*lower*s*s;
  p[0]+=s*(.006*f*pulse((h-1.303)/.13)-.005*f*pulse((h-.99)/.085));
  p[1]-=.024*Math.max(0,f)*pulse((h-1.446)/.049);
  if(!fine)return p;
  const tension=.0058*crease(h-.893-.026*sin(2*a),.015)+.006*crease(h-.87+.045*s,.022)
   +.0065*crease(h-1.002-.017*sin(2*a),.014)+.005*crease(h-1.053+.025*s,.018)
   +.0019*sin(9*a+11*h)*pulse((h-1.16)/.23);
  const pec=.012*pulse((h-1.284)/.068)*pulse((abs(s)-.48)/.28)*Math.max(0,f);
  p[0]+=s*tension;p[2]+=z*tension-pec;
  p[1]+=.0035*sin(2*a-20*h);
  return p;
 });
 // Raised neoprene seal. The inclined rear cuff meets the head's neck
 // extension even with the operator looking sharply to either side.
 loft(0,.009,select([
  [1.371,.095,.078],[1.396,.098,.084],[1.408,.094,.078],[1.415,.089,.076],
  [1.426,.088,.076],[1.432,.081,.07],[1.443,.078,.069],[1.453,.075,.065],
  [1.46,.078,.07],[1.467,.069,.062],[1.483,.063,.059],[1.496,.058,.056]
 ],fine?null:mid?[0,2,5,8,11]:[0,5,11]),seal,fine?14:mid?10:tier===2?6:5,.94,1,(p,a,j,s,z)=>{
  const h=p[1],rise=Math.max(0,Math.min(1,(h-1.398)/.098));
  const slope=.012+.033*Math.max(0,-z)-.007*Math.max(0,z);
  const pinch=.0038*sin(3*a+j*.9)+.0026*sin(5*a-j*.71);
  p[1]-=rise*slope+.0037*sin(2*a+.36)+.003*sin(4*a+.7*j)*rise;
  const sealAllowance=.016*pulse((h-1.438)/.045)+.017*rise;
  p[0]+=s*(.014*rise+pinch+.006*pulse((h-1.452)/.032));
  p[2]+=z*(.009*rise+pinch)+Math.min(z,0)*sealAllowance;
  p[1]+=.005*rise*Math.max(0,-z);
  return p;
 });
 // Braced lower trunk. Folded nylon covers the hip as it rotates, and
 // a low-profile trouser belt floats independently of the flotation belt.
 loft(0,.008,select([
  [.894,.168,.118],[.9,.176,.122],[.922,.174,.12],[.936,.169,.117],[.942,.16,.11]
 ],fine?null:[1,3]),binding,seen?14:8,.87,1,(p,a,j,s,z)=>{
  p[1]+=.016*z+.008*s;return p;
 });
 // Anatomical back panel, broad between the scapulae and narrower at
 // the waist. No projecting brick-shaped pack or hard shoulder boxes.
 const dorsal=[
  [0,.969,.103,.079,.018],[0,.994,.111,.114,.028],[0,1.037,.116,.133,.033],
  [0,1.079,.113,.119,.032],[0,1.143,.119,.122,.03],[0,1.231,.123,.14,.039],
  [0,1.302,.119,.146,.04],[0,1.341,.113,.134,.035],[0,1.38,.099,.113,.03],
  [0,1.41,.078,.089,.023],[0,1.424,.064,.063,.018]
 ];
 track(select(dorsal,fine?null:mid?[0,1,3,5,7,9,10]:[0,2,6,9]),fine?10:mid?8:tier===2?6:5,ripstop,.61);
 if(fine){
  // Folded storm collar fans out toward the trapezius and falls away
  // under the chin. The outer lip sits proud of the waterproof seal.
  for(const s of pair){
   const shell=[
    [.026*s,1.348,-.109,.018,.008],[.045*s,1.374,-.1,.028,.011],
    [.063*s,1.397,-.084,.036,.012],[.076*s,1.42,-.059,.031,.012],
    [.083*s,1.436,-.024,.024,.011],[.083*s,1.444,.012,.017,.009],
    [.077*s,1.45,.045,.014,.007],[.056*s,1.459,.067,.012,.007]
   ];
   const shape=track(shell,8,binding,.73);
   web(shape.map(r=>r[s<0?1:7]),.0078,seal+.09,[s,0,-1]);
  }
 }
 if(seen){
  // Fixed lifting handle and paired back webbing, worn over the shell.
  const loop=[[-.065,1.347,.137],[-.06,1.387,.142],[-.045,1.402,.148],
   [.026,1.407,.151],[.057,1.396,.144],[.063,1.351,.139]];
  line(loop,.0086,binding,fine?7:4,.43);
  for(const s of pair){
   const strap=[[.112*s,1.348,.139],[.101*s,1.318,.153],[.077*s,1.276,.167],[.025*s,1.19,.16],
    [.01*s,1.159,.154],[.054*s,1.081,.15],[.09*s,1.029,.15]];
   web(strap,.036,binding,[0,0,1]);
   if(fine){
    web(strap.map(([x,y,z])=>[x+s*.014,y,z+.0005]),.0038,seal+.06,[0,0,1]);
    web([[s*.075,1.303,.167],[s*.093,1.327,.158],[s*.103,1.348,.147]],.021,reflector,[0,0,1]);
   }
  }
  if(fine){
   panel(0,1.168,.153,.068,.064,.016,binding,8);
   panel(0,1.168,.164,.052,.011,.008,metal,6);
   line([[-.047,1.253,.162],[-.016,1.265,.17],[.031,1.255,.165]],.0032,coral,6,.61);
  }
 }
 // The front folds hold the bladder between a dark, stitched outer
 // binding and a narrow channel along the zipper. The upper runs bend
 // over the clavicles and turn down into the shoulder seam on the back.
 for(const side of pair){
  const u=side;
  const lobe=[
   [.098*u,.976,-.098,.024,.013,.32*u],[.095*u,.99,-.1,.052,.021,.39*u],
   [.092*u,1.011,-.107,.067,.032,.42*u],[.09*u,1.053,-.113,.071,.035,.41*u],
   [.082*u,1.104,-.117,.069,.038,.4*u],[.084*u,1.149,-.119,.068,.041,.39*u],
   [.089*u,1.187,-.121,.069,.044,.4*u],[.095*u,1.238,-.124,.069,.047,.415*u],
   [.101*u,1.277,-.122,.069,.045,.43*u],[.111*u,1.313,-.113,.065,.046,.42*u],
   [.129*u,1.35,-.097,.067,.043,.34*u],[.133*u,1.384,-.076,.063,.041,.25*u],
   [.132*u,1.401,-.049,.054,.035,.18*u],[.124*u,1.411,-.009,.05,.031,.1*u],
   [.112*u,1.407,.036,.044,.032,.025*u],[.102*u,1.398,.073,.041,.028,.01*u],
   [.093*u,1.373,.105,.038,.024,0],[.09*u,1.349,.12,.034,.017,0]
  ];
  const lobes=select(lobe,fine?null:mid?[0,2,4,7,9,11,13,15,17]:tier===2?[1,5,9,13,16]:[1,7,13,16]);
  const panelN=fine?12:mid?8:tier===2?6:4;
  const trackRows=track(lobes,panelN,(j,k)=>{
   const w=(k+.5)*2*PI/panelN,y=lobes[j][1];
   if(seen&&y<1.008)return binding;
   if(cos(w)<.08)return ripstop;
   if(j>=lobes.length-2)return ripstop;
   return coral;
  },.63,fine?(p,a,j,s,z)=>{
   const fold=(.0022*sin(3.2*a+2.4*j+u)+.0016*sin(1.4*j-4*a))*(j<13?1:.57);
   p[1]+=.0057*sin(a*2+j*.35+u)+.006*u;
   p[2]+=fold*z;p[0]+=fold*s;
   return p;
  }:null);
  function piping(r,fraction,rise){
   const q=r[0];
   return [r[panelN-1],q,r[1]].map((v,k)=>[
    q[0]+fraction*(v[0]-q[0])+.0011*u,q[1]+fraction*(v[1]-q[1])+rise*.5,
    q[2]+fraction*(v[2]-q[2])-rise-(k===1?.0007:0)
   ]);
  }
  if(!seen){
   // On broader sections the bottom row reaches above the waist. Keep
   // the same vertical webbing and shell colour as the closer harness.
   const feed=trackRows.slice(0,tier===2?4:3).map(r=>piping(r,.237,.0032));
   sheet(feed,binding,false);
   continue;
  }
  const rimIndex=u>0?3:panelN-3;
  if(fine){
   // Sewn edges are folded tapes. Follow each lobe over the shoulder
   // without building the hidden half of a tube inside the shell.
   web(trackRows.slice(1,-1).map(r=>r[rimIndex]),.0078,binding+.08,[1.6*u,0,.5]);
   web(trackRows.slice(1,15).map(r=>r[panelN-rimIndex]),.0066,seal+.12,[-1.4*u,0,-.44]);
   const scuff=trackRows.slice(2,12).map(r=>r[u>0?2:panelN-2]);
   web(scuff,.0034,ripstop+.06,[.72*u,0,-.52]);
  }
  // A narrow silver shoulder insert on each side is part of the SAR
  // identity. There is no generic traffic vest stripe across the chest.
  const light=trackRows.slice(fine?10:4,fine?13:6).map(r=>piping(r,.49,.0036));
  sheet(light,reflector,false);
  const strap=trackRows.slice(fine?2:1,fine?11:5).map(r=>piping(r,.39,.0028));
  sheet(strap,binding,false);
  if(fine){
   web(strap.map(r=>r[2]),.0036,seal+.07);
   for(const j of [1,3]){
    const [x,y,z]=strap[j][1];
    web([[x-.018,y,z-.004*u],[x,y+.001,z-.004],[x+.018,y+.002,z+.004*u]],.013,ripstop);
   }
  }
 }
 // Cinch belt and low profile asymmetric closure.
 const belt=select([[.967,.166,.129],[.973,.171,.135],[.981,.172,.138],[1.011,.172,.138],[1.018,.17,.135],[1.023,.166,.129]],fine?null:[1,4]);
 loft(0,.001,belt,binding,seen?16:tier===2?8:6,.78,1,(p,a,j,s,z)=>{p[1]+=.012*s+.005*z;return p;});
 if(seen){
  const closing=[[-.102,1.19,-.17],[-.063,1.193,-.18],[-.015,1.197,-.176],[.043,1.202,-.18],[.103,1.218,-.177]];
  web(closing,.029,binding);
  panel(.009,1.2,-.184,.054,.039,.015,rubber,8,-.05);
  panel(.018,.988,-.142,.083,.048,.019,rubber,8,-.06);
  web([[.014,.946,-.122],[.009,1.027,-.121],[.003,1.103,-.127],[0,1.209,-.132],
   [-.011,1.329,-.123],[-.008,1.392,-.076]],.021,seal);
 }
 if(fine){
  rigging(tailor(m,0));
 }else if(mid){
  // Preserve the radio, antenna and waist pouch at the change of scale.
  // The hidden backs close against the vest and the belt.
  track([[-.116,1.154,-.171,0,0],[-.117,1.171,-.176,.043,.029,.19],
   [-.12,1.275,-.177,.039,.028,.2],[-.122,1.292,-.173,0,0]],4,rubber,.54);
  sheet([[[-.141,1.277,-.181],[-.133,1.277,-.181]],
   [[-.177,1.437,-.132],[-.171,1.437,-.132]]],seal,false);
  track([[-.135,.882,-.076,0,0],[-.149,.902,-.082,.055,.038,-.72],
   [-.154,.967,-.086,.055,.042,-.73],[-.145,1.004,-.077,0,0]],4,binding,.59);
 }else if(tier===2){
  const pocket=[[.887,.116,.079],[.913,.156,.084],[.967,.158,.085],[.995,.121,.064]];
  sheet(pocket.map(([y,x,z])=>[[-x-.044,y,-z+.031],[-x+.033,y,-z-.04]]),binding,false);
  sheet([[[-.144,1.16,-.149],[-.089,1.16,-.16]],
   [[-.159,1.23,-.18],[-.083,1.23,-.194]],
   [[-.147,1.289,-.169],[-.092,1.289,-.174]]],rubber,false);
 }
 if(mid||tier===2){
  const keeper=[[.099,1.013,-.113],[.127,.968,-.143],[.118,.898,-.144],[.11,.854,-.128]];
  sheet(keeper.map(([x,y,z])=>[[x+.009,y,z-.005],[x-.009,y,z+.005]]),seal,false);
  sheet([[[.13,.968,-.145],[.123,.968,-.143]],
   [[.153,.922,-.153],[.145,.918,-.154]]],pull,false);
 }
 const sleeves=fitSleeves(m);
 for(const s of pair){
  legs(m,tier,s);
  jacket(sleeves,tier,s);
  hand(m,tier,s,weapon===11);
 }
 crewHelmet(m,tier);
}

// The radio, keeper and release are on different sides of the wearer.
// Nothing is mirrored merely to fill space on an empty panel.
function rigging({line,panel,web,loft,track,sheet}){
 panel(.005,1.201,-.193,.027,.018,.006,metal,6,-.05);
 panel(.02,.99,-.153,.05,.024,.009,metal,6,-.06);
 panel(.033,.989,-.159,.026,.018,.006,seal,6,-.06);
 // Tether ring, release tab and folded webbing hanging under the belt.
 line([[.108,1.182,-.174],[.113,1.164,-.175],[.11,1.147,-.175],
  [.103,1.142,-.177],[.092,1.146,-.181],[.083,1.16,-.181],[.082,1.184,-.179]],.0034,metal,6);
 web([[.098,1.174,-.179],[.096,1.19,-.178],[.104,1.217,-.168]],.022,ripstop);
 const strap=[[.097,1.017,-.105],[.109,.999,-.146],[.127,.968,-.143],[.114,.918,-.141],[.119,.891,-.145],[.11,.854,-.128]];
 web(strap,.022,seal);
 line([[.105,.985,-.134],[.123,.962,-.151],[.144,.94,-.157],[.151,.924,-.153],[.139,.92,-.15],[.118,.938,-.144]],.0033,pull,6);
 // Radio is aligned to the left bladder and sits on a soft mounting cradle.
 const base=[[-.115,1.147,-.156,.026,.02],[-.117,1.158,-.158,.041,.029],[-.117,1.209,-.166,.043,.029],
  [-.119,1.249,-.166,.039,.026],[-.121,1.266,-.159,.035,.022]];
 track(base,8,ripstop,.5);
 panel(-.116,1.231,-.179,.061,.128,.034,rubber,8,.24);
 panel(-.117,1.252,-.196,.045,.022,.007,metal,6,.24);
 panel(-.118,1.253,-.2,.035,.014,.004,seal,6,.24);
 line([[-.137,1.277,-.181,.006],[-.149,1.329,-.165,.005],[-.164,1.395,-.145,.0036],
  [-.173,1.433,-.133,.0034],[-.174,1.437,-.132,0]],.004,seal,6);
 for(let i=0;i<4;i++)line([[-.137,1.236-.007*i,-.192],[-.118,1.234-.007*i,-.198],[-.093,1.232-.007*i,-.198]],.0017,metal,4);
 line([[-.095,1.289,-.181],[-.091,1.309,-.176],[-.083,1.323,-.169],[-.072,1.336,-.16],
  [-.068,1.348,-.148],[-.071,1.361,-.14],[-.081,1.375,-.137],[-.08,1.391,-.105]],.0043,rubber,5);
 // Asymmetrical soft emergency pouch suspended under the side strap.
 track([[-.136,.887,-.075,.02,.012,-.7],[-.143,.899,-.079,.048,.03,-.72],[-.148,.926,-.077,.054,.033,-.72],
  [-.146,.959,-.079,.052,.034,-.75],[-.144,.988,-.078,.047,.031,-.72],[-.146,1.001,-.077,.026,.011,-.68]],10,cloth,.63);
 track([[-.161,.949,-.101,.051,.007,-.76],[-.163,.964,-.103,.051,.011,-.76],[-.159,.981,-.099,.052,.01,-.76],
  [-.145,.998,-.078,.048,.008,-.76]],8,binding,.49);
 line([[-.146,.957,-.126],[-.155,.935,-.129],[-.163,.914,-.115]],.0031,pull,5);
 // Small folded sternum identifier and the retention cord at the neck.
 const patch=[[.061,1.262,-.172],[.086,1.263,-.178],[.116,1.267,-.169]];
 web(patch,.026,seal);
 web(patch.map(([x,y,z])=>[x,y,z-.0017]),.007,reflector);
 line([[.002,1.27,-.137],[.014,1.258,-.155],[.015,1.24,-.169],
  [.006,1.236,-.17],[-.001,1.248,-.162],[.001,1.27,-.136]],.0025,pull,4);
}

function legs(m,tier,s){
 const fine=tier===0,mid=tier===1,visible=tier<2;
 const {loft,panel,line,web,sheet,track}=tailor(m,s<0?1:2);
 const x=s*.1,phase=s>0?.67:2.28;
 // Taut shin over the tibia, the bulk of the calf behind it. The knee
 // pad is shaped in these same rows, rather than being a floating plate.
 const work=[
  [.145,.052,.06,.009],[.169,.059,.066,.011],[.19,.065,.067,.01],
  [.204,.061,.066,.01],[.22,.068,.072,.014],[.232,.063,.067,.014],
  [.243,.066,.07,.013],[.263,.069,.075,.014],[.28,.071,.077,.016],
  [.305,.073,.08,.018],[.331,.076,.082,.019],[.358,.074,.081,.018],
  [.382,.069,.076,.012],[.406,.067,.073,.003],[.432,.069,.074,-.003],
  [.455,.071,.074,-.008],[.477,.072,.074,-.008],[.5,.071,.075,-.006],
  [.524,.072,.077,-.002],[.546,.076,.083,-.002],[.558,.075,.084,.001],
  [.576,.08,.088,.003],[.6,.082,.089,.003],[.646,.087,.094,.002],
  [.696,.092,.105,.002],[.741,.096,.112,.01],[.772,.099,.117,.012],
  [.798,.098,.117,.012],[.817,.098,.115,.013],[.844,.093,.113,.015],
  [.869,.083,.104,.017],[.884,.073,.089,.013]
 ];
 const cut=select(work,fine?null:mid?[0,2,4,6,10,12,14,16,18,21,24,27,30,31]:[0,4,10,14,17,21,25,30]);
 const count=[12,7,6,4][tier];

 loft(x,0,cut,(j,k)=>{
  const h=cut[j][0],a=(k+.5)*2*PI/count;
  if(h>.401&&h<.526&&cos(a)>.46)return ripstop;
  if(h<.223)return binding;
  if(h>.58&&h<.75&&sin(a)*s>.83)return ripstop;
  return cloth;
 },count,.91,1,(p,a,j,si,co)=>{
  const h=p[1],inside=Math.max(0,-si*s),outer=Math.max(0,si*s),front=Math.max(0,-co);
  // The thighs meet the gusset on a shallow diagonal. There is no gap
  // at the crotch when the wearer rolls weight from one foot to the other.
  const hip=pulse((h-.84)/.106),bent=pulse((h-.465)/.071);
  p[0]-=s*(.015*hip+.004*pulse((h-.57)/.13));
  p[0]+=si*(.005*outer*pulse((h-.699)/.119)+.009*inside*hip);
  p[2]-=.007*bent*front-.003*outer*hip;
  if(!fine)return p;
  const aFold=.006*crease(h-.207+.021*si-.012*co,.012)+.0055*crease(h-.241-.011*sin(a*2+phase),.015);
  const bend=.0064*crease(h-.404-.024*si-.016*co,.021)+.0042*crease(h-.525+.031*si,.014)
    +.0058*crease(h-.565-.021*sin(a+phase),.016);
  const high=.0063*crease(h-.799-.053*si*s+.024*co,.014)+.005*crease(h-.764-.041*si*s+.014*co,.023);
  const fold=aFold+bend+high+.0023*sin(7*a+phase+h*21)+.0016*cos(4*a-h*53);
  p[0]+=si*fold;p[2]+=co*fold;
  p[1]+=.006*sin(2*a+phase+h*36)+.004*sin(a*4+phase)*pulse((h-.238)/.053);
  return p;
 });
 if(fine){
  // A flexible tendon-shaped pad sewn onto a wrap-around reinforcement.
  const pad=[[.387,.035,-.069],[.409,.054,-.08],[.444,.059,-.089],[.474,.062,-.094],
    [.495,.059,-.09],[.526,.051,-.079],[.546,.039,-.076]];
  const rows=pad.map(([y,w,z],j)=>[-1,-.68,-.28,.25,.71,1].map(u=>
   [x+u*w+s*.002,y+.004*s*u+.006*u*u,z+.027*u*u-.003*cos(1.6*j+.43*u)]));
  sheet(rows,ripstop,false);
  for(const index of [0,5])web(rows.map(r=>r[index]),.0048,binding+.08,[index?.7:-.7,0,-1]);
  // Diagonal thigh pocket actual cloth, with a narrow raised zipper.
  const pocketX=x+s*.087;
  loft(pocketX,.003,[[.601,.012,.043],[.609,.023,.058],[.629,.029,.065],
   [.66,.028,.069],[.702,.03,.066],[.733,.03,.063],[.745,.021,.058],[.751,.009,.055]],ripstop,10,.68,1,(p,a,j,u,v)=>{
   p[1]-=.021*v+.004*sin(3*a+.63*j);
   p[0]+=s*(.005*pulse((p[1]-.708)/.065)+.0023*cos(4*a+j*1.33));
   return p;
  });
  const flap=[[.682,.023,.055],[.691,.034,.067],[.712,.038,.067],[.727,.035,.065],[.74,.02,.061]];
  const quilt=flap.map(([y,width,d])=>[-1,-.71,-.32,.07,.63,.96].map(u=>
   [pocketX+s*(width-.018*u*u),y-.021*u+.004*sin(4*u+phase),.002+d*u]));
  sheet(quilt,binding,false,s<0);
  web(quilt[1],.0064,rubber+.09,[1.4*s,0,0]);
  const tab=quilt[1][1];
  web([tab,[tab[0]+s*.012,tab[1]-.01,tab[2]+.004],[tab[0]+s*.012,tab[1]-.04,tab[2]+.011]],.015,binding,[s,0,0]);
  line([[tab[0]+s*.003,tab[1],tab[2]],[tab[0]+s*.012,tab[1]-.016,tab[2]-.009],
   [tab[0]+s*.011,tab[1]-.026,tab[2]-.012]],.0025,pull,5);
 }else if(mid){
  // A single folded sheet keeps the raised flap clear of the thigh.
  const pocket=[[.601,.163,.042],[.625,.219,.066],[.72,.225,.068],[.751,.171,.053]];
  const rows=pocket.map(([y,width,depth])=>[-1,-.51,.51,1].map(v=>
   [s*(width-.064*Math.max(0,abs(v)-.51)/.49),y-.021*v,.003+depth*v]));
  sheet(rows,ripstop,false,s<0);
 }else if(tier===2){
  const pocket=[[.601,.155,.042],[.623,.217,.054],[.718,.223,.056],[.751,.158,.045]];
  const rows=pocket.map(([y,width,depth])=>[[s*width,y+.017,.003-depth],[s*width,y-.017,.003+depth]]);
  sheet(rows,ripstop,false,s<0);
 }
 boots({loft,web,sheet},tier,x,s);
}
function boots({loft,web,sheet},tier,x,s){
 const fine=!tier,mid=tier===1;
 // Shoe last in longitudinal sections. Each row describes the toe,
 // vamp, instep and heel at a particular distance along the boot.
 const sections=[
  [-.197,.021,.021,.051],[-.19,.041,.014,.067],[-.178,.055,.011,.078],
  [-.156,.063,.007,.083],[-.131,.065,.006,.088],[-.109,.066,.005,.093],
  [-.088,.065,.005,.108],[-.061,.06,.007,.134],[-.037,.055,.009,.155],
  [-.013,.054,.007,.169],[.018,.056,.006,.176],[.051,.055,.006,.163],
  [.073,.05,.009,.143],[.084,.036,.016,.117],[.087,.012,.025,.089]
 ];
 const sect=select(sections,fine?null:mid?[0,2,4,6,8,10,12,14]:tier===2?[0,3,6,9,12,14]:[0,3,7,10,14]);
 const upper=[],sole=[];
 for(const [z,w,y,t] of sect){
  const yaw=-s*z*.085;
  const floor=y+.025+.007*pulse((z+.053)/.038);
  const cut=fine?[-1,-.93,-.74,-.39,0,.39,.74,.93,1]:mid?[-1,-.78,0,.78,1]:[-1,0,1];
  upper.push(cut.map(u=>{
   const a=Math.pow(Math.max(0,1-u*u),.53);
   return [x+yaw+w*u*(.935+.047*a),floor+(t-floor)*a,z+.002*u*s];
  }));
  sole.push([[-1,1],[-1,0],[1,0],[1,1]].map(([u,d])=>[x+yaw+w*u*(.97+.03*d),y+(floor-y+.002)*d,z+.002*u*s]));
 }
 sheet(upper,j=>sect[j][0]<-.14||sect[j][0]>.053?rubber:leather,false);
 sheet(sole,rubber,false,true);
 for(const i of [0,sect.length-1])sheet([upper[i],upper[i].map(p=>[p[0],sole[i][1][1],p[2]])],rubber,false,i===0);
 const boot=select([[.084,.047,.063,.013],[.115,.058,.068,.011],[.15,.058,.066,.009],
  [.172,.057,.063,.008],[.179,.059,.065,.006],[.187,.055,.062,.006],[.202,.052,.062,.008]],fine?null:[0,2,4,6]);
 loft(x,0,boot,leather,fine?10:mid?7:5,.88);
 if(!fine)return;
 for(const side of pair){
  const border=sole.map(r=>r[side<0?0:3]);
  web(border,.0056,binding+.06,[side,1,0]);
 }
 // Anchor each crossing to the actual upper, including its outward yaw.
 for(let j=4;j<8;j++){
  const a=upper[j],b=upper[j+1];
  const middle=a[4].map((v,k)=>(v+b[4][k])*.5);
  for(const q of pair){
   const knot=[middle[0],middle[1]+.002+q*.0013,middle[2]-.001];
   web([a[4-q],knot,b[4+q]],.0052,seal+.06,[0,1,-.55]);
  }
 }
}

// Fit the shell and its sewn panels together after the seam shading lookup.
// The shoulder keeps its cap, the elbow loses bulk and the cuff still meets
// the glove. Sleeve z is a fraction of bone length, unlike the metre radii.
function fitSleeves(m){
 return {vertex(x,y,z,paint,joint,nx,ny,nz){
  const fore=joint>=8,slope=fore?.072:-.095;
  const radius=(fore?.924:1.01)+slope*z*.6;
  // Inverse transpose of the taper and axial stretch, baked once per mesh.
  nz=(radius*nz-slope*(nx*x*.6+ny*y*1.8))/(fore?crewForearm:crewUpperArm);
  const inv=1/Math.sqrt(nx*nx+ny*ny+nz*nz);
  m.vertex(x*radius,y*radius,z,paint,joint,nx*inv,ny*inv,nz*inv);
 }};
}
function jacket(m,tier,s){
 const fine=tier===0,mid=tier===1;
 const upper=tailor(m,s<0?3:4),lower=tailor(m,s<0?8:9);
 const n=[11,7,6,4][tier],phase=s>0?.712:2.31;
 // A long shoulder saddle blends the end of the clavicle into the
 // deltoid. There is a loose fabric allowance under the elbow.
 const sleeve=[
  [-.206,0,0],[-.162,.046,.048],[-.091,.067,.064],[-.026,.079,.076],[.039,.082,.079],
  [.108,.081,.081],[.17,.075,.077],[.238,.071,.075],[.297,.067,.07],
  [.349,.069,.071],[.383,.066,.068],[.427,.065,.069],[.486,.066,.067],
  [.526,.065,.069],[.58,.063,.068],[.638,.061,.066],[.673,.06,.062],
  [.711,.064,.065],[.75,.061,.061],[.802,.058,.061],[.84,.057,.058],
  [.887,.058,.061],[.949,.059,.058],[1.019,.057,.054],[1.079,.043,.044],[1.154,0,0]
 ];
 const fore=[
  [-.125,0,0],[-.09,.044,.044],[-.025,.058,.059],[.052,.06,.061],[.104,.059,.059],
  [.166,.06,.061],[.214,.061,.062],[.272,.061,.061],[.33,.061,.058],[.389,.057,.058],
  [.43,.058,.055],[.454,.054,.055],[.51,.051,.053],[.575,.052,.052],[.615,.05,.051],
  [.64,.047,.045],[.668,.047,.047],[.707,.049,.046],[.737,.044,.043],[.773,.045,.044],
  [.797,.045,.043],[.831,.042,.04],[.853,.044,.042],[.881,.044,.042],
  [.913,.041,.039],[.943,.036,.036],[1.019,.035,.033],[1.079,.031,.03]
 ];
 for(const far of [false,true]){
  const pen=far?lower:upper;
  const rows=select(far?fore:sleeve,fine?null:mid?
   far?[0,2,4,7,10,13,17,20,22,24,27]:[0,2,4,7,11,13,16,19,22,24,25]:
   far?[0,3,7,13,22,27]:[0,3,6,12,19,23,25]);
  const shade=(j,k)=>{
   const a=(k+.5)*2*PI/n,t=rows[j][0];
   if(far){
    if(t>.937)return leather;
    if(t>.813)return seal;
    if(t<.225&&cos(a)<.43)return ripstop;
   }else if(t>.734&&cos(a)<.67)return ripstop;
   return cloth;
  };
  pen.loft(0,0,rows,shade,n,.92,2,(p,a,j,si,co)=>{
   const d=p[2];
   if(d<=(far?-.11:-.205)||d>=1.151)return p;
   if(far){
    p[0]-=.005*s*pulse((d-.263)/.238);
    p[1]-=.007*pulse((d-.16)/.258);
   }else{
    p[0]+=.009*s*pulse((d-.07)/.268)-.004*s*pulse((d-.46)/.188);
    p[1]+=.007*pulse((d-.122)/.176)-.004*pulse((d-.47)/.26);
   }
   if(!fine)return p;
   const f=far?
    .0047*crease(d-.189+.082*si,.052)+.0058*crease(d-.445+.066*co,.05)
    +.005*crease(d-.676-.046*sin(2*a+phase),.048)+.0044*crease(d-.788+.04*si,.031):
    .004*crease(d-.281+.118*si,.07)+.0042*crease(d-.441-.082*co,.055)+
    .0058*crease(d-.704-.076*sin(a+phase),.062)+.0068*crease(d-.821+.065*si,.043);
   const g=f+.0016*sin(7*a+phase+d*14)+.0012*sin(a*5-d*27+phase);
   p[0]+=si*g;p[1]-=co*g;p[2]+=.009*sin(2*a+phase+d*11);
   return p;
  });
 }
 if(!fine)return;
 // Low-relief sleeve panels hug the limb and turn with it. The outside
 // of the wrist carries only the pull tab and one dark keeper loop.
 function cover(pen,centre,rows,paint){
  const grid=rows.map(([d,r,w])=>[-1,-.55,0,.55,1].map(u=>{
   const a=centre+u*w;
   return [sin(a)*r,cos(a)*r,d-.012*u*u];
  }));
  pen.sheet(grid,paint,false);return grid;
 }
 const outside=-s*PI*.5;
 const badge=cover(upper,outside,[[.112,.079,.25],[.147,.08,.39],[.315,.074,.38],[.35,.073,.26]],ripstop);
 upper.line(badge[2],.0018,binding,4);
 cover(lower,PI,[[.005,.064,.43],[.054,.07,.69],[.164,.071,.72],[.208,.069,.56],[.27,.065,.32]],ripstop);
 cover(lower,outside,[[.825,.046,.26],[.845,.048,.49],[.9,.046,.46],[.926,.043,.3]],binding);
 cover(lower,outside,[[.854,.05,.2],[.885,.049,.18]],pull);
}
function hand(m,tier,s,free){
 const joint=s<0?11:12;
 const {loft,line,sheet}=tailor(m,joint);
 const fine=tier===0,mid=tier===1;
 const palm=[
  [-.049,.009,.02,.013],[-.043,.016,.028,.013],[-.031,.021,.034,.015],
  [-.014,.023,.037,.013],[.012,.022,.037,.013],[.028,.019,.034,.012],
  [.04,.015,.03,.013],[.045,.009,.02,.016],[.046,0,0,.016]
 ];
 loft(s*.017,0,select(palm,fine?null:mid?[0,2,4,6,8]:tier===2?[0,2,5,8]:[0,4,8]),leather,fine?10:mid?7:tier===2?5:4,.85,1,(p,a,j,u,v)=>{
  // Keep the last station at a single point. A transverse offset there
  // would fold the closing triangles back over the top of the glove.
  const radial=p[1]===palm[palm.length-1][0]?0:v;
  p[0]=s*.018+(p[0]-s*.017)*1.22+s*(.003*radial-.004*pulse((p[1]+.033)/.026));
  p[1]*=1.11;p[2]=1.08*p[2]-.002;
  if(!fine)p[2]+=radial*.017-.007;
  return p;
 });
 if(tier>=2)return;
 // The thumb emerges from the thenar mass and opposes the fingertips.
 const thumb=[[.018*s,-.001,.032,.024],[.002*s,.014,.037,.023],[-.019*s,.028,.034,.02],
  [-.033*s,.037,.018,.018],[-.038*s,.042,-.003,.0165],[-.034*s,.039,-.021,.014],
  [-.027*s,.032,-.029,.011],[-.021*s,.027,-.029,0]];
 line(select(thumb,fine?null:[0,2,4,6]),.017,leather,fine?7:5,.96);
 // Shape the raised knuckle guard into each digit. Keep the inside of
 // the grip and the fingertip fixed, without a second intersecting tube.
 const fingers=fine&&tailor({vertex(x,y,z,paint,part,nx,ny,nz){
  if(s*x>.044){
   x+=.19*(x-s*.044);
   nx/=1.19;
   const inv=1/Math.sqrt(nx*nx+ny*ny+nz*nz);
   nx*=inv;ny*=inv;nz*=inv;
  }
  m.vertex(x,y,z,paint,part,nx,ny,nz);
 }},joint);
 for(let j=0;j<4;j++){
  const y=.028-.0185*j;
  if(!fine){
   sheet([-1,0,1].map(f=>[[-s*.012,y+.009*f,-.03],[s*.011,y+.009*f,-.044+.006*abs(f)],
    [s*.032,y+.009*f,-.03+.006*abs(f)],[s*.034,y+.009*f,.001]]),leather,false,s<0);
   continue;
  }
  const r=[.0121,.0125,.0119,.0109][j],trigger=s>0&&j===0&&!free;
  const z=(free?[-.051,-.056,-.049,-.04]:[-.034,-.032,-.03,-.027])[j];
  const p=s*(.029-.0019*j);
  const path=[[s*.023,y,.013,r*1.28],[p,y,-.003,r*1.19],[p,y-.001,z*.62,r*1.12],
   [p*.83,y-.002,z,r*1.035],[s*(trigger?.01:free?.009:.006),y-.003,z-(trigger?.02:.008),r],
   [s*(trigger?-.001:-.013),y-.004,z-(trigger?.026:.001),r*.92],
   [s*(trigger?-.005:-.021),y-.005,z-(trigger?.029:free?-.006:-.008),r*.73],
   [s*(trigger?-.007:-.023),y-.005,z-(trigger?.03:free?-.01:-.012),0]];
  fingers.line(path,r,i=>i>4?rubber:leather,7,1.04);
 }
 if(!fine)return;
 const back=[[-.033,.032,.006,.007],[-.021,.037,.008,.008],[.003,.041,.007,.008],
  [.023,.039,.007,.008],[.032,.035,.006,.006]];
 const rows=back.map(([y,x,d,t])=>[-1,-.33,.33,1].map(v=>[s*(x+t*(1-v*v)),y+.002*v,d+v*.018]));
 sheet(rows,ripstop,false,s<0);
}

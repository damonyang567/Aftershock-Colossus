import {tailor} from './crewShape.js';
import {lathe,rounded} from './tube.js';
// Turn mirrored profiles in increasing axial order to keep the normals
// facing out. The finish belongs to the start of each interval.
function outward(sign,rows){
 if(sign>0)return rows;
 for(let i=rows.length-1;i>0;i--)rows[i][2]=rows[i-1][2];
 return rows.reverse();
}

// Tool-space axes match the firing and cable origins used by the solver.
function toolsAtRange(model,weapon,far,shadow){
 const ring=far?6:10;
 if(weapon===0){
  const tube=model(6);
  // Paint the stripe on a consecutive shell section so it cannot
  // flicker through the barrel. Keep the olive finish on every cut.
  const muzzle=shadow?
   [[-.845,0],[-.845,.054,36],[-.845,.068,29],[-.779,.077,59]]:
   [...(far?[[-.845,0]]:[[-.801,0],[-.801,.054]]),
    [-.845,.054,36],[-.845,.068,98],[-.832,.078,99],[-.784,.077,59],
    [-.691,.077,76],[-.659,.077,59],[-.633,.077,76],[-.621,.077,59]];
  if(!far)muzzle.push([-.325,.079,98],[-.299,.08,59],[-.246,.08,99]);
  muzzle.push([-.177,.09,11]);
  if(!far)muzzle.push([-.091,.084,59],[.159,.089,98]);
  tube.turn(.229,1.458,[...muzzle,[.205,.094,29],[.205,0]],37,ring);
  tube.block(.242,1.302,-.392,.039,.162,.049,37);
  if(!far)tube.block(.204,1.343,-.559,.032,.125,.049,37);
  if(far)tube.block(.229,1.566,-.727,.04,.085,.041,29);
  else{
   tube.block(.229,1.548,-.727,.044,.029,.046,98);
   tube.turn(.229,1.583,[[-.742,.022,97],[-.742,.033,98],[-.717,.033,97],[-.717,.022],[-.742,.022]],98,8);
   tube.block(.229,1.568,-.729,.006,.031,.008,29);
   tube.block(.229,1.553,-.366,.043,.034,.037,29);
  }
 }else if(weapon===10){
  const spool=model(10);
  if(shadow){
   // Keep the guide, drum and both grips on the silhouette camera.
   spool.block(.203,1.036,-.486,.203,.126,.415,23);
   spool.turn(1.128,-.459,[[.04,0],[.063,.111],[.342,.111],[.365,0]],29,6,0);
   spool.turn(.205,1.055,[[-.828,.012],[-.723,.058],[-.679,.054]],11,5);
   spool.block(.205,.922,-.384,.039,.131,.055,37);
   spool.block(.157,.931,-.53,.038,.109,.051,37);
   return;
  }
  // The drum can simplify to a single rim at a distance, but the user
  // must never lose either grip or the last few centimetres of the cable.
  spool.block(.201,1.026,-.494,.16,.088,.406,29);
  spool.block(.203,1.035,-.508,.197,.11,.35,23);
  spool.block(.205,.922,-.384,.039,.131,.055,37);
  if(!far){
   spool.block(.202,1.092,-.298,.13,.036,.04,37);
   for(const side of [-1,1])spool.block(.205+.102*side,1.048,-.609,.017,.156,.147,23);
  }
  spool.block(.157,.931,-.53,.038,.109,.051,37);
  // Turn the cable bands into the drum itself. Separate smaller rings
  // inside a solid drum cost vertices without ever reaching the surface.
  const drum=far?[[.063,0],[.077,.112,100],[.326,.112,11],[.342,0]]:
   [[.04,0],[.04,.03,54],[.063,.066,29],[.063,.095,23],[.078,.112,23],[.101,.112,11],
    [.11,.096,100],[.146,.102,61],[.181,.098,100],[.219,.102,61],[.257,.098,100],[.294,.096,11],
    [.305,.112,23],[.327,.112,29],[.342,.095,29],[.342,.066,54],[.365,.03,29],[.365,0]];
  spool.turn(1.128,-.459,drum,29,far?6:8,0);
  spool.turn(.205,1.055,[[-.828,.014],[-.78,.049,54],[-.71,.055,23],[-.679,.055]],11,far?5:8);
  if(far){
   spool.block(.202,1.092,-.299,.13,.036,.04,37);
   spool.turn(1.128,-.459,[[.04,0],[.04,.03,100],[.365,.03],[.365,0]],29,4,0);
  }
 }
}

// The two palm centres belong to crewMotion. Keep both mounting points
// fixed when swapping a tool, including the low-detail shadow silhouette.
function handTools(m,rig,tier,weapon){
 const kit=tailor(m,7),near=tier===0;
 const {turn,block,flat}=rig;
 for(const x of [.175,.222]){
  const z=x<.2?-.563:-.376;
  if(near)kit.loft(x,z,[[.855,0,0],[.862,.021,.027,0,99],[.89,.019,.023],[.927,.018,.022],
   [.963,.022,.026,0,61],[.988,.029,.033],[1.005,.031,.034]],37,8,.73);
  else block(x,.927,z,.04,.135,.047,37);
 }
 if(weapon===7){
  // A steel double-face sledge on a shock-isolated two-hand shaft.
  const head=near?[
   [.885,0,0,0,100],[.885,.045,.044,0,69],[.893,.051,.05,0,102],[.921,.051,.05],
   [.941,.044,.046],[.957,.056,.055,0,98],[.965,.058,.057,0,102],
   [1.047,.058,.057,0,98],[1.055,.056,.055],[1.071,.044,.046],
   [1.091,.051,.05,0,102],[1.119,.051,.05,0,69],[1.127,.045,.044,0,100],[1.127,0,0]
  ]:[[.885,0,0],[.887,.05,.05,0,61],[.938,.047,.048],[1.071,.047,.048,0,61],[1.125,.05,.05],[1.127,0,0]];
  kit.loft(.199,-.853,head,29,near?12:tier===1?8:6,.48);
  if(!near){block(.199,1.006,-.595,.056,.047,.526,31);return;}
  turn(.199,1.006,[[-.835,.032,97],[-.792,.034,100],[-.781,.035,99],[-.708,.029,98],
   [-.699,.027,31],[-.609,.027,97],[-.591,.033,99],[-.537,.033,31],[-.418,.026,97],
   [-.403,.033,99],[-.341,.033,98],[-.333,.029],[-.333,0]],37,12);
  for(const side of [-1,1]){
   const x=.199+.057*side;
   // A recessed hex socket in the cross-pin at the head of the shaft.
   const pin=[[x-side*.003,.023,61],[x+side*.004,.021,100],[x+side*.004,.011,29],[x+side*.001,.01,71],[x+side*.001,0]];
   turn(1.006,-.853,outward(side,pin),100,6,0,0,true);
  }
  return;
 }
 if(weapon===13||weapon===14){
  fieldHeads(kit,rig,tier,weapon===13);
  return;
 }
 // Forward reach, muzzle radius, nose finish, receiver and safety band.
 // One silhouette per slot, with the same landmarks at every distance.
 const [tip,radius,lip,coat,band]=instruments[weapon];
 const torch=weapon===2,sling=weapon===9,optic=weapon>=4&&weapon<=6;
 if(!near){
  const nose=sling?-.71:tip;
  const body=[[nose,0,0,0,71],[nose,radius,radius,0,lip]];
  if(!sling)body.push([nose+.025,radius,radius,0,102]);
  body.push(weapon===8?[-.746,.036,.036,0,band]:[-.678,.069,.056,0,band],
   [-.644,.069,.056,0,coat],[-.325,.05,.042],[-.31,0,0]);
  kit.loft(.212,-1.006,body,29,tier===1?8:tier===2?6:sling?4:5,.62,2);
  if(sling){
   for(const s of [-1,1])block(.212,1.006+s*.049,-.761,.065,.029,.164,100);
  }else if(torch)block(.212,1.088,-.508,.069,.071,.266,102);
  else if(weapon===4)block(.247,1.108,-.389,.015,.15,.015,37);
  else if(weapon===5)block(.212,1.006,-.714,.15,.13,.069,31);
  else if(weapon===6)block(.212,1.078,-.67,.049,.054,.13,102);
  else block(.212,1.064,-.506,.09,.018,.166,56);
  return;
 }
 // Reserve the brushed finish for narrow seams and fittings. The broad
 // cast panels use the existing matte gunmetal with no brush lookup.
 kit.loft(.212,-1.006,[[-.707,0,0],[-.7,.056,.046,0,102],[-.683,.067,.056,0,band],
  [-.658,.069,.058,0,coat],[-.485,.069,.056,0,coat],[-.446,.065,.052,0,97],
  [-.429,.065,.053,0,coat],[-.352,.053,.046,0,102],[-.326,.052,.044],[-.31,0,0]],29,12,.58,2);
 // Overmoulded battery, vents, guard and a recessed state indicator.
 for(const s of [-1,1]){
  const x=.212+s*.068;
  block(x,1.006,-.531,.011,.066,.161,102);
  for(let i=0;i<5;i++)flat(x+s*.006,1.006,-.583+i*.024,.005,.038,.01,37);
  flat(x+s*.006,1.031,-.531,.004,.004,.123,band);
  block(.212+s*.047,1.044,-.413,.019,.023,.045,100);
 }
 kit.line([[.223,.964,-.396],[.223,.93,-.422],[.223,.926,-.458],[.223,.969,-.466]],.005,98,6);
 if(!torch){
  block(.212,1.061,-.506,.098,.016,.172,56);
  kit.panel(.212,1.069,-.5,.071,.009,.088,65,8);
  for(let i=0;i<3;i++)flat(.192+i*.02,1.074,-.516,.012,.002,.028,i===2?61:53);
  block(.212,1.065,-.61,.061,.016,.021,band);
 }
 if(optic){
  // Charge, builder and strike designation share the protected optics.
  block(.212,1.006,-.721,.117,.088,.065,coat);
  kit.panel(.212,1.006,-.754,.105,.073,.009,102,12);
  turn(.202,1.006,[[-.764,0,65],[-.764,.017,98],[tip,.017,lip],[tip,.021,97],
   [-.767,.024,98],[-.756,.025]],97,14);
  turn(.242,1.014,[[-.766,0,53],[-.766,.006,98],[-.767,.01,100],[-.758,.011]],98,10);
  turn(.242,.994,[[-.764,0,65],[-.765,.006,97],[-.758,.008]],98,10);
  for(const x of [.17,.254])for(const y of [.98,1.032]){
   turn(x,y,[[-.761,0,98],[-.761,.004,100],[-.755,.004]],98,6);
  }
  if(weapon===4){
   turn(.247,-.389,[[1.035,.012],[1.068,.012,100],[1.075,.008,37],[1.179,.005],[1.183,0]],29,8,1);
  }else if(weapon===5){
   for(const s of [-1,1]){
    block(.212+s*.064,1.006,-.714,.022,.13,.069,band);
    for(const y of [.967,1.045])flat(.212+s*.075,y,-.714,.004,.012,.043,97);
   }
  }else{
   block(.212,1.055,-.683,.041,.028,.065,102);
   turn(.212,1.082,[[-.729,0,65],[-.729,.02,70],[-.733,.025,102],[-.615,.026],[-.606,0]],29,12);
  }
 }else if(sling){
  // Two hooked jaws enclose the sling's open working space.
  for(const s of [-1,1]){
   kit.track([[-.659,.033,.03],[-.698,.039,.023],[-.741,.066,.018],[-.815,.065,.016],
    [tip,.048,.015],[tip+.004,.035,0]].map(([z,h,r])=>[.212,1.006+s*h,z,r?.032:0,r]),
    8,j=>j<2?band:j===3?100:102,.56);
  }
  turn(.212,1.006,[[-.716,0,53],[-.716,.014,61],[-.721,.022,97],[-.689,.029]],29,12);
 }else{
  // An inset bore and a turned lip keep the cutter, burner, vortex
  // and cannon distinguishable even when the safety paint is in shade.
  const throat=weapon===1?.015:radius*.69;
  turn(.212,1.006,[[tip+.042,0,weapon===1?65:71],[tip+.042,throat,37],
   [tip,throat,lip],[tip,radius-.004,100],[tip+.006,radius,lip],[tip+.028,radius,98],
   [tip+.035,radius*.84,102],[-.742,weapon===8?.035:.056,100],[-.732,.062,102],[-.69,.055]],29,14);
  if(torch){
   // White shell, strapped dark fuel cylinder and copper pilot.
   turn(.212,1.092,[[-.677,0,70],[-.677,.013,70],[-.646,.016,97],[-.622,.038,29],
    [-.587,.038,100],[-.571,.041,29],[-.443,.041,100],[-.427,.04,29],
    [-.386,.039,97],[-.363,.027,98],[-.363,0]],29,12);
   kit.line([[.212,1.09,-.667],[.212,1.069,-.704],[.212,1.067,-.784],[.212,1.06,tip]],.006,70);
   flat(.212,1.056,tip,.01,.012,.01,75);
  }else if(weapon===3){
   for(let i=0;i<8;i++){
    const a=i*Math.PI/4;
    turn(.212+.071*Math.cos(a),1.006+.071*Math.sin(a),[[tip-.003,0,75],[tip-.003,.005,98],[tip+.011,.006]],98,6);
   }
  }else{
   for(const s of [-1,1])block(.212+s*.046,1.048,-.726,.021,.035,.15,100);
  }
 }
}
const instruments=[
 null,
 [-.872,.035,100,102,75], // cutter
 [-.882,.053,70,41,61],   // torch
 [-.811,.083,61,102,75],  // vortex
 [-.769,.041,100,23,37],  // charge
 [-.769,.044,100,102,31], // build
 [-.769,.036,70,33,54],   // strike
 null,                    // sledge has its own shaft
 [-.963,.062,100,29,103], // cannon
 [-.845,.051,100,102,31]  // sling
];

// The portal projector has two ceramic collars. The gravity gun has
// four independent hooked tines around the same pressure cell.
function fieldHeads(kit,rig,tier,portal){
 const {turn,block,flat}=rig;
 if(tier){
  if(portal){
   turn(.219,1.01,[[-.86,0,71],[-.86,.052,41],[-.839,.112,75],[-.823,.112,41],
    [-.75,.112,102],[-.697,.075],[-.409,.091],[-.33,0]],29,tier===1?8:tier===2?6:5);
  }else{
   turn(.219,1.01,[[-.817,0,71],[-.81,.067,23],[-.701,.091],[-.50,.091,23],[-.43,.091],[-.33,0]],29,tier===1?7:tier===2?4:5);
   for(const s of [-1,1]){
    if(tier===3)block(.219+s*.089,1.019,-.778,.048,.08,.368,29);
    else for(const t of [-1,1])block(.219+s*.076,1.01+t*.071,-.802,.045,.046,.32,102);
   }
  }
  return;
 }
 const front=portal?[
  [-.806,0,65],[-.806,.046,102],[-.86,.049,75],[-.86,.054,102],[-.849,.088,41],
  [-.839,.112,41],[-.811,.112,76],[-.803,.113,102],[-.786,.105,41],
  [-.781,.115,41],[-.755,.115,75],[-.747,.108,102]
 ]:[
  [-.773,0,71],[-.773,.039,102],[-.819,.04,73],[-.819,.046,100],[-.813,.071,102],[-.744,.077,23]
 ];
 turn(.219,1.01,[...front,[-.702,.087,100],[-.684,.089,29],[-.528,.073,97],
  [-.501,.091,portal?41:23],[-.456,.095,102],[-.361,.081,100],[-.335,.065,29],
  [-.335,.038,portal?75:73],[-.338,.033,65],[-.338,0]],29,portal?14:12);
 if(portal){
  for(const s of [-1,1]){
   block(.219+s*.077,1.013,-.565,.028,.085,.227,41);
   flat(.219+s*.092,1.016,-.565,.004,.014,.153,97);
  }
 }else{
  for(let j=0;j<4;j++){
   const a=.71+j*Math.PI*.5,c=Math.cos(a),s=Math.sin(a);
   const arm=[[-.632,.064,0],[-.675,.086,.028],[-.734,.115,.021],[-.869,.132,.015],
    [-.922,.12,.022],[-.951,.092,.022],[-.962,.084,0]];
   kit.track(arm.map(([z,r,w])=>[.219+c*r,1.01+s*r,z,w,w,a]),6,i=>i<2?23:i===4?100:i===5?73:102,.56);
  }
 }
}

export function crewTools(m,tier,weapon){
 const model=joint=>{
  const pen={vertex(x,y,z,nx,ny,nz,paint){
   // lathe and rounded already provide unit normals in metres.
   m.vertex(x/.6,y/1.8,(z+.5)/.6,paint,joint,nx,ny,nz);
  }};
  const tool=lathe(pen,true);
  if(tier)return tool;
  const {pad}=rounded(pen);
  return {turn:tool.turn,flat:tool.block,block:(x,y,z,w,h,l,paint)=>pad(x,y,z,w,h,l,Math.min(.016,.204*Math.min(w,h,l)),paint)};
 };
 if(weapon===null||weapon>0&&weapon<10||weapon===13||weapon===14){
  handTools(m,model(7),tier,weapon??4);
  if(weapon!==null||tier)return;
 }
 if(tier)return toolsAtRange(model,weapon,tier>=2,tier===3);
 if(weapon===null||weapon===10){
 // The compact recovery spool is carried low in both hands. The
 // outfeed nose and the other player's paid-out cable share a pivot.
 const spool=model(10);
 spool.block(.201,1.026,-.494,.182,.102,.427,29);
 spool.block(.203,1.035,-.508,.202,.111,.36,23);
 const reels=tailor(m,10);
 reels.loft(.205,-.385,[[.856,0,0,.003],[.861,.023,.031,.007],[.873,.021,.028,.006],
   [.89,.018,.024,.004],[.938,.018,.022],[.964,.021,.026,-.004,29],[.992,.033,.033]],37,8,.79);
 reels.loft(.157,-.53,[[.877,0,0],[.884,.021,.029],[.892,.018,.025],[.947,.017,.024,0,29],
   [.966,.019,.028],[.987,.033,.038]],37,8,.82);
 reels.panel(.203,.977,-.582,.139,.034,.095,11,6);
 spool.turn(1.128,-.459,[[.063,.0],[.063,.095,29],[.078,.112,23],[.101,.112,11],[.113,.087,54],
  [.294,.087,11],[.305,.112,23],[.327,.112,29],[.342,.095],[.342,0]],29,22,0);
 for(const sign of [-1,1]){
  const hub=.2025+sign*.139;
  spool.turn(1.128,-.459,outward(sign,[[hub,.078,100],[hub+sign*.01,.071,11],[hub+sign*.011,.049,23],
   [hub+sign*.013,.032,29],[hub+sign*.024,.029,100],[hub+sign*.024,0]]),100,18,0);
  for(let i=0;i<6;i++){
   const q=Math.PI*i/3,a=1.128+.058*Math.cos(q),b=-.459+.058*Math.sin(q);
   spool.turn(a,b,outward(sign,[[hub+sign*.011,.007],[hub+sign*.015,.007],[hub+sign*.015,0]]),54,6,0);
  }
 }
 // A single continuous cable winds around the drum, descending
 // into the throat behind the forward guides.
 const turns=[];
 for(let i=0;i<=126;i++){
  const angle=(i+1)*(Math.PI/7);
  turns.push([.118+i*.0013,1.128+.092*Math.cos(angle),-.459-.092*Math.sin(angle)]);
 }
 turns.push([.271,1.202,-.52],[.218,1.156,-.62],[.207,1.149,-.645],
  [.205,1.136,-.667],[.205,1.102,-.714],[.205,1.089,-.73]);
 reels.line(turns,.0096,100,4);
 // The roller spans the cheeks. The cable leaves the upper tangent,
 // passes between the flanges and disappears into the outfeed guide.
 spool.turn(1.118,-.633,[[.092,0],[.092,.011,61],[.162,.011,97],[.173,.032,100],
  [.187,.032,61],[.192,.024,29],[.218,.024,61],[.223,.032,100],[.237,.032,97],
  [.248,.011,61],[.318,.011],[.318,0]],29,8,0);
 for(const sign of [-1,1]){
  const p=.205+sign*.102;
  spool.block(p,1.048,-.609,.017,.156,.147,23);
  spool.block(p,1.088,-.605,.02,.026,.109,29);
  spool.flat(p,1.019,-.61,.021,.019,.086,100);
  for(let i=0;i<3;i++){
   const x=p+.012*sign;
   const bolt=[[x-sign*.007,.006],[x,.006],[x,0]];
   spool.turn(1.056,-.649+i*.041,outward(sign,bolt),100,6,0);
  }
 }
 spool.turn(.205,1.055,[[-.818,0,71],[-.818,.009,98],[-.828,.009,100],[-.828,.012],[-.791,.042,100],[-.765,.049,11],[-.729,.056,23],[-.679,.056]],29,10);
 spool.block(.202,1.092,-.306,.142,.043,.041,37);
 for(let k=0;k<3;k++)spool.flat(.17+.032*k,1.097,-.282,.02,.02,.011,53);
 }
 if(weapon!==null&&weapon!==0)return;
 // The field model has a hollow mouth, a yellow proof band, hand
 // grips and a front sight. Its lip is at the same point as barrel().
 const remote=lathe({vertex(x,y,z,nx,ny,nz,paint){
  m.vertex((x+.229)/.6,(y+1.458)/1.8,-(z+.5)/.6,paint,6,nx,ny,-nz);
 }},true);
 // Contiguous turned rings put the proof paint directly on the curved
 // tube. The sleeve and recessed end lip share the same radial seams.
 remote.turn(0,0,[[-.176,0,71],[-.176,.051,37],[-.205,.051,100],[-.205,.057,99],
  [-.205,.091,98],[-.199,.094,99],[-.172,.094,98],
  [-.165,.088,59],[.091,.084,98],[.11,.086,99],[.126,.09,99],[.151,.09,99],
  [.158,.087,99],[.185,.087,99],[.195,.09,99],[.215,.09,99],[.235,.085,98],
  [.242,.08,59],[.308,.077,11],[.318,.081,97],[.329,.081,100],[.343,.077,59],
  [.597,.077,98],[.6,.081,97],[.612,.081,100],[.615,.077,59],
  [.621,.077,76],[.633,.077,59],[.659,.077,76],[.691,.077,59],
  [.728,.075,59],[.783,.075,99],[.79,.083,99],[.807,.083,98],[.814,.08,29],
  [.832,.077,36],[.845,.068,98],[.845,.054,37],[.632,.054,71],[.632,0]],29,18);
 const grip=tailor(m,6);
 // The waist of each grip fits inside the clearance between palm and
 // fingertips. The older rectangular handle went straight through them.
 grip.loft(.242,-.392,[
  [1.215,0,0,.011],[1.218,.021,.027,.01],[1.226,.023,.028,.01,29],
  [1.234,.022,.027,.009],[1.243,.018,.023,.008],[1.28,.017,.022,.002],
  [1.326,.016,.021,-.005],[1.343,.023,.027,-.007,29],[1.356,.025,.033,-.007],
  [1.374,.025,.038,-.005],[1.386,.02,.034]
 ],37,10,.81);
 grip.loft(.204,-.559,[
  [1.288,0,0],[1.294,.018,.026],[1.302,.018,.025],[1.316,.016,.022],
  [1.359,.016,.021],[1.379,.019,.025,0,29],[1.401,.023,.028]
 ],37,8,.76);
 grip.line([[.242,1.337,-.419],[.241,1.331,-.427],[.241,1.316,-.429],[.241,1.316,-.437]],.0042,36,5);
 grip.line([[.243,1.31,-.409],[.243,1.307,-.454],[.243,1.312,-.462],
  [.243,1.348,-.462],[.243,1.359,-.45]],.0048,29,5);
 grip.panel(.227,1.371,-.405,.062,.046,.169,29,8);
 grip.panel(.214,1.385,-.551,.06,.034,.103,29,8);
 for(const side of [-1,1]){
  grip.panel(.227+side*.032,1.369,-.39,.007,.025,.057,11,6);
  grip.panel(.228+side*.036,1.369,-.39,.004,.012,.017,59,6);
 }
 // Fold-down front leaf with its steel trunnion and a brass post.
 remote.block(0,.08,.733,.051,.024,.047,97);
 remote.block(0,.093,.728,.023,.019,.027,98);
 remote.turn(.087,.729,[[-.031,0,98],[-.031,.006,100],[-.028,.008,97],[.028,.008,100],[.031,.006,98],[.031,0]],97,8,0);
 remote.turn(0,.125,[[.718,.024,98],[.718,.031,100],[.722,.034,97],[.734,.034,98],
   [.738,.031,97],[.738,.024,98],[.734,.023,98],[.722,.023,98],[.718,.024]],98,14);
 remote.block(0,.113,.728,.004,.025,.005,98);
 remote.turn(0,.125,[[.724,0,70],[.724,.002,70],[.731,.002,70],[.731,0]],70,6);
 // Rear notch, captive hinge pin and low breech slide.
 remote.block(0,.079,.373,.062,.024,.052,98);
 remote.block(0,.093,.373,.046,.01,.043,97);
 for(const side of [-1,1]){
  remote.block(side*.015,.107,.367,.01,.029,.017,98);
  remote.block(side*.015,.115,.357,.005,.002,.004,72);
 }
 remote.turn(.102,.371,[[-.023,0,98],[-.023,.004,100],[-.02,.006,97],[.02,.006,100],[.023,.004,98],[.023,0]],97,7,0);
 remote.block(0,.077,.525,.015,.007,.144,98);
 remote.block(0,.083,.575,.036,.012,.042,97);
 remote.block(-.011,.09,.557,.012,.003,.005,103);
 // The two clamps are integral to the turned profile above. Only the
 // blued drive heads project through the shoulder and sling points.
 for(const d of [.323,.606]){
  remote.turn(.009,d,[[-.087,0,98],[-.087,.004,100],[-.083,.007,97],[.083,.007,100],[.087,.004,98],[.087,0]],97,6,0);
 }

}

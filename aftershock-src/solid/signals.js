// Pressings for the four traffic standards and the smaller King Street
// blade. All coordinates are in the socket's frame, in metres. No solid
// here owns a hit or supplies a light. The matching stock does both.
export function signalGroup(part,a,blade){
 if(a[9]===25)return blade;
 if(a[9]!==24)return -1;
 const y=(a[1]+a[4])/160,m=a[6];
 if(y<1.6)return 18;
 // The walking man and palm are already real, individually lit pixels.
 if(y<2.65)return m===50||m===52?-1:17;
 const z=[1,0,-1,0][part.side]*((a[2]+a[5])/160-part.z)+[0,1,0,-1][part.side]*((a[0]+a[3])/160-part.x);
 if(m===29&&z<.14)return 12;
 if(m===63||m===31||m===54||a[4]-a[1]>64)return 13;
 // One visor, backing and refractor at a time. A hole in the red
 // head must not remove the moulding or lens from the green one.
 return 14+Math.max(0,Math.min(2,Math.round((y-2.925)/.325)));
}

// Sweep the section of a cast plate. Radius, depth and bevel can vary
// independently. A thin return around an inset needs no layered decal.
function plate(p,x,y,w,h,r,levels,n=12){
 const per=n/4;
 for(let j=0;j<levels.length;j++){
  const [z,inset,m,tilt=0,wear=0]=levels[j];
  let k=0;
  const a=p.ring(n,()=>{
   const corner=Math.floor(k/per),angle=(corner+(k++%per)/(per-1))*Math.PI*.5;
   const c=Math.cos(angle),s=Math.sin(angle),u=corner===0||corner===3?1:-1,v=corner<2?1:-1;
   const reach=Math.max(.001,r-inset),flat=Math.sqrt(1-tilt*tilt);
   // Worn paint is carried by the same vertices as the casting.
   // A faded upper shoulder, an asymmetric dark drainage corner.
   const tint=wear?(v>0?(63^23)|(u>0?64:0):(63^30)|(u<0?64:0)):0;
   return [x+u*(w-r)+c*reach,y+v*(h-r)+s*reach,z,c*flat,s*flat,tilt,tint];
  },m,j>0);
  if(!j||j===levels.length-1){
   const b=p.quads.length;p.cap(a,n,j>0,m,2);
   if(wear&&!j)for(let i=b;i<p.quads.length;i++)p.quads[i].length=5;
  }
 }
}
// Sealed metal tube with a flat end. A collar uses Y, cross arms X,
// and the rear bosses, nuts and fronts of lenses face along Z.
function tube(p,axis,x,y,z,length,r,m,n=8,R=r){
 for(let end=0;end<2;end++){
  const d=end*length,h=end?R:r,b=(r-R)/length;
  const a=p.ring(n,(c,s)=>axis===0?[x+d,y+h*c,z+h*s,b,c,s]:
   axis===1?[x+h*c,y+d,z-h*s,c,b,-s]:[x+h*c,y+h*s,z+d,c,s,b],m,!!end);
  p.cap(a,n,!!end,m,axis);
 }
}
// Small folded tabs and stamped inspection labels.
function tab(p,x,y,z,w,h,t,m){
 const a=p.points.length;
 for(const d of [0,t])for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]])
  p.points.push([x+u*w,y+v*h,z+d,0,0,127]);
 const f=(i,j,k,l,face)=>p.quads.push([a+i,a+j,a+k,a+l,m,face]);
 f(3,2,1,0,4);f(4,5,6,7,5);f(0,1,5,4,2);f(1,2,6,5,1);f(2,3,7,6,3);f(3,0,4,7,0);
}
function joint(p,x,y,z){
 tube(p,1,0,y-.027,0,.054,.084,29,10);
 tube(p,0,Math.min(x,-.047),y,z,Math.abs(x)+.047,.026,11);
 tube(p,2,x,y,z-.041,.166,.039,29,8,.044);
 tube(p,2,x,y,z-.053,.016,.018,36,6);
 tube(p,2,0,y,-.093,.018,.013,54,6);
}
function support(p){
 for(const y of [2.862,3.631])joint(p,-.3,y,-.006);
 tube(p,1,-.3,2.853,.058,.789,.032,11);
 return p;
}
function casework(p){
 for(let i=0;i<3;i++){
  const y=2.925+i*.325;
  plate(p,-.3,y,.166,.161,.041,[[.086,.024,63,-1,1],[.115,0,63,-.22,1],[.269,0,63,.09,1]]);
  // Cast returns and hinge pins. Their darker seam runs around
  // the body, rather than being drawn across the rear plate.
  if(i<2)tab(p,-.3,y+.1625,.099,.138,.012,.146,29);
  for(const s of [-1,1]){
   tube(p,1,-.3+s*.164,y-.103,.248,.058,.013,36,6);
   tube(p,2,-.3+s*.103,y+.094,.076,.018,.011,54,6);
  }
 }
 return p;
}
function aspect(p,i){
 const x=-.3,y=2.925+i*.325,m=[53,18,52][i];
 plate(p,x,y,.154,.154,.03,[[.264,0,29],[.308,0,56]],8);
 // A single thin folded visor, cut away at its lower corners. The
 // reverse face is dark, with a steel glint on the open rolled edge.
 let last;
 for(let j=0;j<=10;j++){
  const angle=(j/10-.5)*3.81,c=Math.sin(angle),s=Math.cos(angle),front=.43+.095*s;
  const a=p.points.length;
  for(const [r,z,d] of [[.139,.304,1],[.139,front,1],[.132,front,-1],[.132,.304,-1]])
   p.points.push([x+r*c,y+r*s,z,Math.round(127*c*d),Math.round(127*s*d),0]);
  if(j){
   p.quads.push([last,last+1,a+1,a,29],[last+1,last+2,a+2,a+1,11,5],
    [last+2,last+3,a+3,a+2,56],[last+3,last,a,a+3,29,4]);
  }
  if(!j)p.quads.push([a+3,a+2,a+1,a,29,2]);
  if(j===10)p.quads.push([a,a+1,a+2,a+3,29,2]);
  last=a;
 }
 // The lamp colour and timing travel in the original circuit bits.
 for(const [z,r,n,mat] of [[.302,.129,0,29],[.319,.125,.43,29],[.321,.112,.89,56],[.334,.077,.97,m]]){
  const k=Math.sqrt(1-n*n),a=p.ring(16,(c,s)=>[x+r*c,y+r*s,z,k*c,k*s,n],mat,z>.302);
  if(z===.302||z===.334)p.cap(a,16,z>.302,mat,2);
 }
 p.circuit=true;
 return p;
}
function pedestrian(p){
 const x=.264,y=2.36;
 joint(p,.251,2.376,-.039);
 plate(p,x,y,.19,.208,.042,[[-.012,.022,63,-1,1],[.008,0,63,-.31,1],[.187,0,63,.11,1]]);
 plate(p,x,y,.173,.19,.027,[[.184,0,29],[.219,0,56]]);
 tab(p,x,2.55,.201,.187,.013,.137,56);
 for(const u of [-.131,.131])for(const v of [-.152,.152])tube(p,2,x+u,y+v,-.023,.017,.011,36,6);
 for(const v of [-.122,-.101,-.08])tab(p,x-.018,y+v,-.019,.071,.004,.009,31);
 tab(p,x+.078,y+.105,-.017,.04,.018,.01,54);
 tab(p,x+.078,y+.102,-.02,.03,.003,.006,29);
 return p;
}
function push(p){
 for(const y of [1.19,1.406])tube(p,1,0,y,0,.025,.086,54,10);
 plate(p,0,1.312,.061,.125,.02,[[.077,0,29],[.136,0,29]],8);
 plate(p,0,1.299,.047,.068,.016,[[.133,0,54],[.156,0,36]],8);
 tube(p,2,0,1.294,.153,.028,.031,56,10);
 tube(p,2,0,1.294,.177,.019,.022,31,10,.019);
 return p;
}

// Return-bent street blades. The same legend is used if the intact
// blade is pulled off its standard. Only the painted face has type.
const paths={
 K:[[0,0,0,1],[.04,.4,.94,1],[.36,.605,1,0]],
 I:[[.5,0,.5,1],[0,0,1,0],[0,1,1,1]],
 N:[[0,0,0,1],[0,1,1,0],[1,0,1,1]],
 G:[[1,.76,.91,.9,.72,.99,.39,1,.16,.932,.04,.79,0,.56,.01,.33,.085,.14,.25,.028,.49,0,.75,.028,.96,.118,.96,.46,.56,.46]],
 S:[[.97,.83,.81,.968,.52,1,.24,.974,.06,.877,.01,.736,.08,.612,.23,.548,.79,.431,.95,.343,1,.216,.945,.108,.78,.023,.49,0,.18,.055,0,.167]],
 T:[[0,1,1,1],[.5,1,.5,0]],
 A:[[0,0,.45,1],[.55,1,1,0],[.2,.336,.8,.336]],V:[[0,1,.46,0],[.54,0,1,1]],
 E:[[1,0,0,0,0,1,1,1],[0,.52,.83,.52]],
 '8':[[.5,.53,.2,.57,.08,.68,.1,.853,.21,.951,.5,1,.79,.951,.9,.853,.92,.68,.8,.57,.5,.53],
  [.5,.53,.2,.479,.04,.36,0,.216,.086,.084,.264,.013,.5,0,.736,.013,.914,.084,1,.216,.96,.36,.8,.479,.5,.53]]
};
// A mitred paint stroke with a continuous diagonal, as opposed to a
// row of little squares. The film is inset into the sign on its back.
function stroke(p,line,x,y,w,h,r,z){
 const dir=[];
 for(let i=2;i<line.length;i+=2){
  const u=(line[i]-line[i-2])*w,v=(line[i+1]-line[i-1])*h,l=Math.hypot(u,v);
  dir.push([-v/l,u/l]);
 }
 let last;
 for(let i=0;i<line.length;i+=2){
  const a=p.points.length,[u,v]=dir[Math.max(0,i/2-1)],[U,V]=dir[Math.min(i/2,dir.length-1)];
  const k=r/(1+u*U+v*V),dx=(u+U)*k,dy=(v+V)*k,l=127/Math.hypot(dx,dy);
  for(const [s,d] of [[-1,.139],[-1,z],[1,z],[1,.139]])
   p.points.push([x+line[i]*w+s*dx,y+line[i+1]*h+s*dy,d,Math.round(l*s*dx),Math.round(l*s*dy),0]);
  if(i)p.quads.push([last,a,a+1,last+1,41],[last+1,a+1,a+2,last+2,41,5],
   [last+2,a+2,a+3,last+3,41],[last+3,a+3,a,last,41,4]);
  if(i===0||i===line.length-2){
   const high=i>0,side=Math.abs(v)>Math.abs(u)?+(high===(v>0)):2+ +(high===(u<0));
   p.quads.push(high?[a+3,a+2,a+1,a,41,side]:[a,a+1,a+2,a+3,41,side]);
  }
  last=a;
 }
}
function nameplate(p,avenue,narrow){
 const y=narrow?3.1375:4;
 // The short standard's arm reaches along X but its sign faces Z.
 if(narrow)p.side=0;
 plate(p,0,y+.15,.7375,.15,.039,[[.111,0,35],[.134,0,36],[.14,.008,35,1],[.14,.02,41,1],[.14,.025,35,1]]);
 for(const s of [-1,1]){
  const h=y+.15+s*.098;
  tube(p,1,0,h-.015,0,.03,narrow?.065:.073,36,10);
  tab(p,0,h,.061,.184,.012,.056,11);
  tab(p,0,h+.019*s,.104,.661,.004,.012,36);
  for(const x of [-.14,.14])tube(p,2,x,h,.055,.012,.012,54,6);
  tube(p,2,s*.65,y+.15,.105,.041,.013,54,6);
 }
 tab(p,-.521,y+.09,.104,.053,.021,.011,54);
 tab(p,-.521,y+.097,.101,.041,.003,.006,29);
 tab(p,-.54,y+.082,.101,.022,.002,.006,29);
 const text=(letter,left,bottom,width,height,r)=>{
  for(const [i,line] of paths[letter].entries())stroke(p,line,left,y+bottom,width,height,r,.143+i*.0008);
 };
 if(avenue){
  text('8',-.325,.051,.153,.196,.014);
  for(let i=0;i<3;i++)text('AVE'[i],.05+i*.127,.092,.09,.123,.011);
  tab(p,.224,y+.061,.139,.174,.006,.005,41);
 }else{
  for(const [letter,left,w] of [['K',-.465,.11],['I',-.305,.067],['N',-.18,.11],['G',-.017,.117]])
   text(letter,left,.063,w,.174,.014);
  text('S',.256,.104,.084,.12,.011);text('T',.383,.104,.09,.12,.011);
  tab(p,.369,y+.072,.139,.108,.006,.005,41);
 }
 return p;
}
export function signalProfiles(profile){
 return [support(profile()),casework(profile()),aspect(profile(),0),aspect(profile(),1),aspect(profile(),2),
  pedestrian(profile()),push(profile()),nameplate(profile(),false,false),nameplate(profile(),true,false),nameplate(profile(),false,true)];
}

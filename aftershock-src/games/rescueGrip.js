// A left support hand and a pair of closed hands cut from the crew kit.
// All measurements below are millimetres. The meshes are built once with
// their equipment, using its existing pose, draw and material attributes.
const navy=20,hide=21,guard=22,orange=23,reflector=24,binding=25,welt=26,
 pad=27,tip=28,tab=29;
const xy=[1,0,0],up=[0,1,0],ahead=[0,0,1];
const unit=(x,y,z)=>{const d=1/Math.max(1.e-8,Math.hypot(x,y,z));return [x*d,y*d,z*d];};
const between=(a,b)=>[b[0]-a[0],b[1]-a[1],b[2]-a[2]];
const normal=(a,b)=>unit(a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]);
function tailor(emit){
 // Plane sections follow the centreline of a bent finger. The normal uses
 // adjacent sections, so curved leather can meet a flat protective plate
 // without a row of black facets at the joint.
 function wrap(path,count,hint,round=1,fold=0){
  const loops=[],last=path.length-1;
  // A glove panel follows the path of the finger, in metres along
  // the leather and across its circumference. Unlike a world projection
  // the wrinkles stay attached when the hand bends or the arm swings.
  let distance=0,width=0,axis=hint;
  for(const p of path)width=Math.max(width,p[3]+p[4]);
  const circumference=width*Math.PI*.001;
  for(let j=0;j<=last;j++){
   const p=path[j],a=path[Math.max(0,j-1)],b=path[Math.min(last,j+1)];
   if(j)distance+=.001*Math.hypot(p[0]-a[0],p[1]-a[1],p[2]-a[2]);
   // Transport the cross section down the centreline. A fixed cuff plane
   // prevents tight fabric gathers from turning the entire sleeve inside out.
   const dir=fold?(hint===ahead?[.686,.433,.585]:ahead):between(a,b);
   const v=normal(dir,axis),u=normal(v,dir);
   axis=u;
   const row=[];
   for(let i=0;i<count;i++){
    const turn=i/count,t=6.28318530718*turn,c=Math.cos(t),s=Math.sin(t);
    const gather=fold*(Math.sin(t*3+j*.54)+.44*Math.sin(t*5-j*.47));
    const x=(p[3]+gather)*Math.sign(c)*Math.abs(c)**round;
    const y=(p[4]+gather)*Math.sign(s)*Math.abs(s)**round;
    const arc=(Math.abs(turn-.5)-.25)*circumference;
    row.push([p[0]+u[0]*x+v[0]*y,p[1]+u[1]*x+v[1]*y,p[2]+u[2]*x+v[2]*y,arc,distance]);
   }
   loops.push(row);
  }
  for(let j=0;j<=last;j++)for(let i=0;i<count;i++){
   const row=loops[j],a=loops[Math.max(0,j-1)][i],b=loops[Math.min(last,j+1)][i];
   const edge=between(row[(i+count-1)%count],row[(i+1)%count]);
   const n=normal(edge,between(a,b)),q=between(path[j],row[i]);
   const side=n[0]*q[0]+n[1]*q[1]+n[2]*q[2]<0?-1:1;
   row[i].push(side*n[0],side*n[1],side*n[2]);
  }
  function out(p,id){emit(p[0],p[1],p[2],p[5],p[6],p[7],id,p[3],p[4]);}
  for(let j=0;j<last;j++){
   const a=loops[j],b=loops[j+1],id=path[j][5];
   for(let i=0;i<count;i++){
    const k=(i+1)%count;
    out(a[i],id);out(a[k],id);out(b[i],id);
    out(b[i],id);out(a[k],id);out(b[k],id);
   }
  }
 }
 return wrap;
}

export function supportGrip(m,tool=0){
 // The stock depths and side covers differ between the rocket, capstan
 // and field gun. Keep the thumb against the side and the fingers around
 // the fixed fore-end, away from the working cable and revolving forks.
 const launch=tool===0,winch=tool===10;
 const offset=launch?0:winch?-6:-11;
 const slide=launch?0:winch?16:19;
 const lift=launch?0:winch?5:-2;
 const wrap=tailor((x,y,z,nx,ny,nz,id,u,v)=>{
  m.vertex((x+offset)*.001,(y+lift)*.001,(z+slide)*.001-.5,nx,ny,nz,id,u,-v);
 });
 // The shell gathers against an elastic inner cuff. The short orange
 // pull and reflective binding continue around its curved silhouette.
 wrap([[-342,-218,385,77,72,navy],[-264,-153,462,73,72,navy],
  [-232,-124,485,64,65,navy],[-214,-115,503,69,67,navy],
  [-199,-104,518,60,60,navy],[-191,-101,524,62,62,orange],
  [-187,-98,528,61,61,reflector],[-185,-97,530,60,60,navy],
  [-183,-96,532,61,61,navy],
  [-174,-92,539,56,55,binding],[-170,-90,542,55,54,binding],
  [-168,-89,543,56,55,guard],[-164,-87,546,55,54,binding],
  [-154,-82,551,53,53,guard],[-151,-80,554,51,52,hide],
  [-144,-76,558,46,46]],16,ahead,.91,1.45);
 wrap([[-173,-78,541,39,40,guard],[-152,-76,553,51,47,binding],
  [-137,-72,565,56,47,hide],[-121,-66,577,57,46,hide],
  [-100,-64,584,56,43,hide],[-80,-72,589,52,39,hide],
  [-56,-84,591,48,34,hide],[-35,-93,593,41,25,hide],
  [-22,-97,593,34,15]],14,ahead,.86);
 // Thumb opposition and the two flex folds. The distal end tilts into
 // the barrel. The graphite overmould ends short of the contact patch.
 wrap([[-138,-64,573,28,23,guard],[-125,-44,582,34,25,pad],
  [-112,-25,591,30,22,welt],[-107,-18,597,26,20,hide],
  [-106,-16,599,24,19,binding],[-105,-14,601,25,20,guard],
  [-104,-12,603,24,19.5,hide],[-103,-10,605,24,19,hide],
  [-102,-7,608,25,19,hide],
  [-99,-1,619,24,18,guard],[-96,3,628,21,17,guard],
  [-94,5,633,21.7,17.3,tip],[-92,7,642,21,16,tip],[-90,7,647,19,15,tip],
  [-87,7,653,15,12,tip],[-84,6,657,8,6,tip],[-82,5,658,.6,.6]],14,xy,.90);
 // A pair of separate leather welts and the inset graphite saddle on
 // the back of the thumb. Each trim stays on its own raised surface.
 wrap([[-153,-64,530,6,2,welt],[-149,-54,531,16,5,guard],
  [-141,-42,539,20,7,pad],[-135,-33,545,20,7,pad],
  [-133,-31,547,19,5.3,binding],[-130,-28,549,19,7,pad],
  [-121,-20,559,17,7,pad],[-116,-17,565,12,4,guard],[-112,-16,570,6,2]],10,xy,.81);
 wrap([[-191,-75,491,5,3,guard],[-188,-66,494,8,5,orange],
  [-184,-55,498,8,5,tab],[-180,-50,502,9,5,guard],
  [-177,-46,506,9,4,guard],[-173,-45,510,6,2]],8,xy,.58);
 // The four fingers curl separately under the shoe, with a decreasing
 // reach towards the little finger and a rubber contact face at each tip.
 for(let i=0;i<4;i++){
  const z=549+i*26,h=3.1*(i-1.7)**2;
  wrap([[-101,-88,z,12,11,hide],[-65,-107,z,14,16,hide],
   [-26,-112,z+1,13.4,15,binding],
   [12,-106,z+2,13,15,hide],[35,-96+h,z+2,12.5,14,guard],
   [53,-78+h,z+3,12,14,tip],[63,-57+h,z+3,12,12,tip],
   [65,-47+h,z+3,1,1]],6,ahead,.86);
 }
}

export function runningGloves(m){
 for(const side of [-1,1]){
  let sleeve=1;
  const wrap=tailor((x,y,z,nx,ny,nz,id,u,v)=>{
   m.vertex(side*x*.001,y*.001,z*.001,nx*side,ny,nz,id,side*(1+u),sleeve+v);
  });
  wrap([[0,0,-390,72,65,navy],[2,1,-302,79,70,navy],
   [2,-3,-250,86,78,navy],[0,0,-222,76,71,orange],[0,0,-205,77,70,reflector],
   [0,0,-197,76,69,navy],[0,-2,-172,72,67,navy],[0,3,-151,75,69,navy],
   [3,1,-136,67,61,navy],[1,-1,-127,70,64,navy],[1,-3,-110,64,61,navy],
   [0,1,-97,72,65,navy],[0,4,-90,73,64,orange],[0,3,-83,70,63,reflector],
   [0,2,-79,68,60,navy],[0,1,-73,64,58,navy],[0,0,-63,54,52]],20,xy,.92,2.91);
  sleeve=0;
  wrap([[0,0,-82,55,48,guard],[0,0,-71,62,55,binding],[0,0,-65,63,55,binding],
   [0,0,-55,61,54,binding],[0,0,-51,61,54,guard],[0,0,-49,60,53,binding],
   [0,0,-45,60,55,binding],[0,0,-43,62,55,guard],[0,0,-39,61,54,guard],
   [0,0,-25,56,50,binding],[0,0,-15,57,49,welt],[0,0,-5,49,47,hide],
   [1,1,11,48,47,hide],[1,1,23,49,49,hide],[1,1,48,50,54,hide],
   [1,1,68,47,54,hide],[0,0,83,43,49,hide],[0,0,98,34,47,hide],
   [-7,0,102,18,39,hide],[-12,0,104,4,29]],18,xy,.83,.97);
  for(let i=0;i<4;i++){
   const y=38-i*24.5,z=104-3.4*(i-1.3)**2,r=13.2-Math.abs(i-1.45)*.69;
   wrap([[22,y,z-45,r,15,hide],[26,y,z-18,r,16,hide],[19,y,z-3,r,14,hide],
    [6,y,z+5,r,14,guard],[-8,y,z+6,r,13,hide],[-26,y,z+1,r,13,hide],
    [-38,y,z-12,r,14,binding],[-42,y,z-23,r,12,tip],
    [-39,y,z-41,r,12,tip],[-31,y,z-51,r*.78,9,tip],[-27,y,z-54,3,3]],8,up,.85);
   // Bracketed impact pads sit over each metacarpal, leaving the joint
   // free. The centre crescent is raised above the leather perimeter.
   wrap([[41,y,z-62,5,4,welt],[47,y,z-50,11.6,8,guard],
    [48,y,z-27,11.1,10,pad],[44,y,z-12,11,10,pad],
    [38,y,z-4,10,7,guard],[32,y,z,7,4]],8,up,.77);
  }
  // The thumb folds in front of the fingers and the first joint crosses
  // their middle phalanges. The outside welt catches the leading light.
  wrap([[-14,10,-9,5,6,welt],[-22,20,2,14,14,welt],
   [-30,25,18,21,21,guard],[-36,27,30,23,23,guard],[-43,28,41,23,22,guard],
   [-48,28,53,22,20,pad],[-50,27,58,21,20,pad],
   [-53,26,62,20,18,guard],[-54,25,65,20,17,binding],
   [-55,23,68,20,18,hide],[-56,20,74,19,16,hide],
   [-57,10,83,18,15,guard],[-57,5,86,18,15,tip],
   [-53,-7,90,15,14,tip],[-48,-13,91,12,11,tip],[-44,-17,91,2,2]],12,xy,.92);
  wrap([[48,4,-31,5,3,welt],[50,4,-22,22,8,guard],
   [51,3,2,26,8,pad],[50,4,28,29,9,pad],[48,3,42,24,7,guard],[44,1,47,13,4]],10,up,.61);
  // The inside edge of the index finger bears against the thumb. A
  // doubled pad shields the base of the metacarpal from a hard grip.
  wrap([[-6,32,-6,6,3,welt],[-7,39,7,12,5,guard],[-8,44,17,19,7,binding],
   [-10,48,33,21,9,guard],[-9,49,41,22,10,pad],[-9,49,49,23,10,pad],
   [-9,49,52,23,8.3,guard],[-9,49,55,23,10,pad],[-9,50,64,22,10,pad],
   [-9,49,78,20,8,guard],[-9,43,86,13,4]],10,xy,.67);
  // Sew the adjustment tongue onto the thumb side of the cuff.
  wrap([[-47,28,-68,5,3,guard],[-51,30,-64,8,5,orange],
   [-53,31,-56,9,5,tab],[-53,32,-51,9,6,guard],
   [-52,31,-47,10,5,guard],[-49,30,-43,7,4]],8,up,.56);
 }
}

// The rescue suit already owns these four sRGB texture layers. Hands
// read the same resident sheet with one filtered sample, even during a
// close-up. The grip stores distance around and along the actual panel.
export const rescueShading=`
fn kitSurface(at:vec3f,normal:vec3f,p:vec3f,m:u32,uv:vec2f,width:f32,flare:vec3f)->vec4f{
 let px=clamp(width,.00009,.012);
 let near=1.-smoothstep(.0013,.0044,px);
 let micro=1.-smoothstep(.00031,.00124,px);
 let navy=m==20u;let web=m==25u;
 let flash=m==24u;let orange=m==23u||m==29u;
 let hide=m==21u||m==26u;let rib=m==27u||m==28u;
 let textile=navy||web||orange;
 let tile=select(select(select(3,1,navy),0,web),2,orange);
 let scale=select(select(4.93,2.94,navy),3.68,web||orange);
 let rotate=select(vec2f(uv.x+.22*uv.y,uv.y-.22*uv.x),vec2f(uv.x,uv.y),textile);
 let offset=select(select(vec2f(.397,.127),vec2f(.508,.148),textile),vec2f(.335,.009),navy);
 let page=rotate*scale+offset;
 let crease=1.-abs(fract(page*.5)*2.-1.);
 let tileUV=.036+.928*crease;
 let lod=clamp(log2(max(1.,px*scale*331.)),0.,7.);
 // The low resolution stand-in can be bound before the wardrobe streams in.
 let photo=textureSampleLevel(crewTextile,repeatSampler,tileUV,tile,lod).rgb;
 let neutral=select(select(vec3f(.058),vec3f(.038,.055,.08),navy),vec3f(.52,.071,.017),orange);
 let tex=select(neutral,photo,textureDimensions(crewTextile).x>1u);
 let value=dot(tex,vec3f(.229,.682,.089));
 // Keep the grey ridges neutral and the rubber tips a little cooler.
 // Grime and the folds in the hide stay visible even away from the sun.
 let luma=clamp(value,.009,.24);
 let grain=clamp((luma-.078)*6.,-.41,.58);
 var base=vec3f(.004,.005,.006)+vec3f(.532,.554,.563)*luma;
 if(navy){base=mix(vec3f(.017,.026,.036),min(tex,vec3f(.138,.178,.219)),.66);}
 if(web){base=vec3f(.009,.012,.016)+vec3f(.47,.535,.602)*luma;}
 if(orange){base=tex*vec3f(1.23,1.37,1.17)+vec3f(.056,.014,.005);}
 if(flash){base=vec3f(.36,.39,.401)*(.89+.33*grain);}
 if(m==22u||m==28u){base=vec3f(.008,.011,.015)+vec3f(.178,.209,.237)*luma;}
 if(m==27u){base=vec3f(.013,.017,.022)+vec3f(.294,.321,.358)*luma;}
 if(m==26u){base*=.53;}
 // Spaced 3.7 mm ladder stitches run beside a pressed groove. The
 // stitch width and contrast diminish before the thread is subpixel.
 let seam=abs(uv.x+.0023*sin(uv.y*45.+.6));
 let line=abs(seam-.013);
 let cut=1.-smoothstep(.0003,.00165+px*.28,line);
 let thread=1.-smoothstep(.00020,.00054+px*.4,abs(line-.0012));
 let skip=1.-smoothstep(.199,.392,abs(fract((uv.y+uv.x*.29)*269.)-.5));
 let stitch=thread*skip*near*min(1.,.00094/px);
 if(hide||navy||web||m==29u){
  base*=1.-cut*.47*near;
  let yarn=select(vec3f(.188,.177,.152),vec3f(.207,.249,.295),textile);
  base=mix(base,yarn,.47*stitch);
 }
 let nap=(cloudN((p.xy+vec2f(.82,-.277)*p.z)*766.)-.5)*micro;
 let warp=sin(uv.x*2371.+uv.y*329.)*sin(uv.y*2191.-uv.x*313.)*micro;
 var pinch=0.;
 if(rib){
  let groove=abs(fract((uv.y+.88*uv.x*uv.x)*153.)-.5);
  pinch=(1.-smoothstep(.054,.172,groove))*near;
  base*=1.-pinch*.47;
 }
 if(navy){
  let mesh=abs(fract(uv*168.)-.5);
  base*=1.-.17*near*(1.-smoothstep(.013,.124,min(mesh.x,mesh.y)));
 }
 base*=1.+select(.15,.32,textile)*nap+select(.034,.18,textile)*warp;
 let v=normalize(camera.at-at);
 let rough=select(.86,.57,hide);
 let tilt=.038*grain+.032*warp+.066*nap;
 let n=normalize(normal+camera.up*(tilt-.049*pinch)+camera.right*(.023*grain+.042*nap));
 let nv=clamp(dot(n,v),0.,1.);
 let grazing=(1.-nv)*(1.-nv)*(1.-nv);
 let sun=max(0.,dot(n,cityFxSun.xyz))*sunlit(at,n)*sunlightPower();
 let sky=daylightIrradiance(n);
 let bounce=vec3f(.235,.225,.218)+sky*vec3f(.83,.86,.87);
 let halfway=normalize(v+cityFxSun.xyz);
 let spec=pow(max(.0001,dot(n,halfway)),select(43.,27.,hide));
 let shade=mix(vec3f(1.),vec3f(.291,.39,.531),nightfall());
 let scuff=(.038+.043*grain)*(1.-.29*pinch);
 let diffuse=base*(bounce+vec3f(.791,.688,.596)*sun);
 let edge=(sky+.18)*(.041*rough*grazing+max(.0,grain)*.011)+vec3f(1.,.945,.877)*sun*spec*scuff;
 let beacon=select(vec3f(0.),vec3f(.064,.073,.079)*(.35+.65*nv),flash);
 return vec4f(max(vec3f(.001),(diffuse+edge)*shade+beacon+(base+.044)*flare+base*firelight(at,n)*.39),1.);
}
`;

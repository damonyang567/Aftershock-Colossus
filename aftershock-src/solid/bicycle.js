// Two steel commuters. The frame plane is XY, the drive side is +Z.
// Each wheel has its own steering plane. The fork blades, rim brakes
// and handlebar follow that plane, while the frame leans on the hoop.
import {stock} from './kit.js';
import {box,merge,mass} from './runs.js';

const tau=2*Math.PI;
const minus=(a,b)=>a.map((x,k)=>x-b[k]);
const plus=(a,b)=>a.map((x,k)=>x+b[k]);
const scale=(v,s)=>v.map(x=>x*s);
const unit=v=>scale(v,1/Math.hypot(...v));
const cross=([x,y,z],[u,v,w])=>[y*w-z*v,z*u-x*w,x*v-y*u];
const point=(p,n,t=0)=>[...p,...unit(n).map(x=>Math.round(127*x)),t];
const library=[];

function build(step){
 const groups=[],all=[];
 const towards=step?1:-1,lean=towards*(step?.117:.129),yaw=step?.238:-.083;
 const paint=step?35:32,grip=step?40:37;
 const tilt=([x,y,z])=>[x,y*Math.cos(lean)-z*Math.sin(lean),y*Math.sin(lean)+z*Math.cos(lean)];
 // The steered axle is 129 mm ahead of the crown. Account for the
 // change in its lateral offset so both contact patches stay on grade.
 const lift=.129*Math.sin(yaw)*Math.tan(lean);
 const turn=([x,y,z])=>[.391+(x-.391)*Math.cos(yaw)-z*Math.sin(yaw),y+lift,(x-.391)*Math.sin(yaw)+z*Math.cos(yaw)];
 const steer=p=>tilt(turn(p));
 let pts,faces,blanks,place;
 // A profile keeps its own exact stock. A local bite can open one
 // rim sector or remove a grip without rebuilding either wheel.
 function piece(name,kg,space,draw){
  place=space;pts=[];faces=[];blanks=[];draw();
  const rows=merge(stock(blanks,all));
  const load=rows.reduce((n,a)=>n+mass(a),0);
  const gauge=kg/load;
  for(const a of rows)a[8]=gauge;
  all.push(...rows);groups.push({name,rows,points:pts,faces});
 }
 function vertex(p,n,t){
  const a=place(p),b=place(plus(p,n));
  return pts.push(point(a,minus(b,a),t))-1;
 }
 function strip(a,b,m){
  for(let i=0;i<a.length;i++){
   const j=(i+1)%a.length;
   faces.push([a[i],a[j],b[j],b[i],Array.isArray(m)?m[i]:m]);
  }
 }
 function cap(row,m){
  for(let i=1;i<row.length-2;i+=2)faces.push([row[0],row[i],row[i+1],row[i+2],m]);
 }
 // Transport a ring down the centreline. Keep the same orientation
 // through bends so that the outside of an elbow rolls continuously.
 function pipe(path,r,m,n=6,ends=0){
  let t,last,first;
  for(let i=0;i<path.length;i++){
   const p=path[i],a=i?unit(minus(p,path[i-1])):null,b=i+1<path.length?unit(minus(path[i+1],p)):null;
   const v=a&&b?unit(plus(a,b)):a||b;
   const u=unit(cross(t||(Math.abs(v[2])<.82?[0,0,1]:[0,1,0]),v));
   t=cross(v,u);
   const radius=Array.isArray(r)?r[i]:r;
   const row=[];
   for(let k=0;k<n;k++){
    const f=k*tau/n,d=plus(scale(u,Math.cos(f)),scale(t,Math.sin(f)));
    const axial=!i&&ends&1?-.48:i===path.length-1&&ends&2?.48:0;
    const tint=m===paint?(step?(35^62)|128:(32^30)):0;
    row.push(vertex(plus(p,scale(d,radius)),plus(d,scale(v,axial)),tint));
   }
   if(last)strip(last,row,Array.isArray(m)?m[i-1]:m);else first=row;
   last=row;
  }
  if(ends&1)cap(first.reverse(),Array.isArray(m)?m[0]:m);
  if(ends&2)cap(last,Array.isArray(m)?m.at(-1):m);
 }
 // Cuttable narrow chords, divided along their dominant axis. A dark
 // air gap in the frame or between spokes stays open to a shot.
 function chord(a,b,r,m,n=0){
  const p=place(a),q=place(b),d=minus(q,p);
  const [axis,next]=[0,1,2].sort((i,j)=>Math.abs(d[j])-Math.abs(d[i]));
  n||=Math.max(1,Math.ceil(Math.abs(d[next])/Math.max(.027,2.8*r)));
  for(let i=0;i<n;i++){
   const lo=[],hi=[];
   for(let j=0;j<3;j++){
    const mid=p[j]+d[j]*(i+.5)/n;
    const half=j===axis?Math.abs(d[j])/(2*n):Math.max(r,Math.abs(d[j])/(2*n)+.00625);
    lo[j]=mid-half;hi[j]=mid+half;
    if(j===axis&&Math.abs(d[j])<.02){
     if(i===0&&d[j]>0||i===n-1&&d[j]<0)lo[j]-=.007;
     if(i===0&&d[j]<0||i===n-1&&d[j]>0)hi[j]+=.007;
    }
   }
   lo[1]=Math.max(0,lo[1]);blanks.push(box(...lo,...hi,m));
  }
 }
 function bar(path,r,m,n=6,ends=0,stockRadius=.0175){
  pipe(path,r,m,n,ends);
  for(let i=1;i<path.length;i++)chord(path[i-1],path[i],stockRadius,Array.isArray(m)?m[i-1]:m);
 }
 // A bent Sheffield stand with two flanged shoes, zinc fasteners and
 // a scuffed dark buffer at the point where the top tube bears.
 const D=towards*.146,post=-.363,edge=.244,identity=p=>p;
 for(const x of [post,edge])piece('shoe',1.09,identity,()=>{
  bar([[x,0,D],[x,.016,D]],.066,11,8,3,.056);
  for(const s of [-1,1])pipe([[x+.046*s,.015,D],[x+.046*s,.028,D]],.009,54,6,2);
 });
 piece('hoop',8.1,identity,()=>{
  const arc=[[post,.016,D]];
  for(const hand of [-1,1])for(let i=0;i<=3;i++){
   const a=tau*(hand<0?i:3-i)/12;
   arc.push([(hand<0?post:edge)+hand*.089*(Math.cos(a)-1),.708+.089*Math.sin(a),D]);
  }
  arc.push([edge,.016,D]);bar(arc,.023,36,8,0,.023);
  pipe([[-.129,.797,D],[-.058,.797,D]],.026,29,8);
 });
 // Double-wall rims. The two shoulders carry a gum sidewall on the
 // upright bicycle. Bent spoke elbows lace opposing flanges in pairs.
 for(const front of [false,true]){
  const x=front?.52:-.52,space=front?steer:tilt;
  const wheel=(a,r,z=0)=>[x+r*Math.cos(a),.34+r*Math.sin(a),z];
  const wall=step?63:37;
  // A wide shoulder, a sidewall and a shallow metal channel. Spend
  // the former extra bright rings on the curvature around the rim.
  const rim=[[.34,0,1,0],[.333,.014,.51,.86],[.309,.0115,-.25,1],
   [.295,.009,-.87,.53],[.295,-.009,-.87,-.53],[.309,-.0115,-.25,-1],[.333,-.014,.51,-.86]];
  for(let q=0;q<4;q++){
   piece('rim',.299,space,()=>{
    let previous;
    for(let i=0;i<=10;i++){
     const k=q*10+i;
     // Gather the two stations beside bottom dead centre to make a
     // short, flat contact. Compress in the leaned and steered frame.
     const a=tau*k/40+(k===29?.055:k===31?-.055:0);
     const row=rim.map(([r,z,h,d],j)=>{
      const v=vertex(wheel(a,r,z),[Math.cos(a)*h,Math.sin(a)*h,d]);
      if(Math.abs(k-30)<=1&&(j===0||j===1||j===6)){
       const patch=k===30?.004:.002;
       const point=pts[v];
       point[1]=j===0?0:.0032;
       const t=(j===1?1:j===6?-1:0)*patch;
       point[0]+=front?-Math.sin(yaw)*t:0;
       point[2]+=(front?Math.cos(yaw):1)*t;
      }
      return v;
     });
     if(previous)strip(row,previous,[37,wall,54,36,54,wall,37]);
     previous=row;
    }
    // Leave the exact bite boundaries and their material unchanged.
    for(let i=0;i<8;i++){
     const a=tau*(q*8+i+1)/32;
     chord(wheel(a-tau/32,.318),wheel(a,.318),.0225,37,1);
    }
    for(const f of faces)f[5]=0x6f6;
   });
   // A tread is supported by the two lower quarters. Only give the
   // receiver its centre and tangent while they survive together.
   if(q===2){
    const p=space([x,0,0]),u=space([x+.1,0,0]);
    const h=Math.hypot(u[0]-p[0],u[2]-p[2]);
    groups.at(-1).tread=[p[0],p[2],(u[0]-p[0])/h,(u[2]-p[2])/h];
   }
  }
  piece('hub',front?.356:.568,space,()=>{
   bar([[x,.34,-.066],[x,.34,.066]],.013,36,8,3,.021);
   for(const s of [-1,1]){
    pipe([[x,.34,.024*s],[x,.34,.033*s]],.027,54,8,3);
    pipe([[x,.34,.054*s],[x,.34,.063*s]],.017,11,6,2);
   }
  });
  for(let q=0;q<4;q++)piece('spokes',.052,space,()=>{
   const phi=q*tau/4;
   chord(wheel(phi,.012),wheel(phi,.306),.0075,36);
   for(let j=0;j<6;j++){
    const k=q*6+j,side=k%2?1:-1;
    const a=tau*(k+(front?.22:.58))/24,b=a+((k&2)?1:-1)*tau/6;
    const hub=wheel(b,.022,side*.028),nipple=wheel(a,.297,side*.0035);
    pipe([hub,nipple],step?.002:.0019,36,3);
   }
   for(const f of faces)f[5]=0x6f7;
  });
 }
 const bottom=[-.101,.288,0],seat=[-.249,.773,0],crown=[.391,.697,0],head=[.343,.85,0];
 piece('seat tube',.81,tilt,()=>{
  bar([bottom,seat],.016,paint);
  pipe([[-.243,.754,0],[-.251,.781,0]],.019,54,8,3);
 });
 piece('down tube',.864,tilt,()=>{
  bar([bottom,crown],.019,paint,8,0,.022);
  for(const t of [.68,.73]){
   const a=plus(bottom,scale(minus(crown,bottom),t));
   pipe([a,plus(a,scale(minus(crown,bottom),.019))],.0196,step?55:34,8);
  }
 });
 piece('top tube',.67,tilt,()=>{
  const path=step?[[-.16,.478,0],[-.062,.51,0],[.072,.571,0],[.365,.78,0]]:[seat,[.35,.828,0]];
  bar(path,step?.0175:.0145,paint,8);
 });
 piece('headset',.486,tilt,()=>{
  bar([crown,head],.023,paint,8,0,.024);
  for(const t of [0,.865]){
   const a=plus(crown,scale(minus(head,crown),t));
   pipe([a,plus(a,scale(minus(head,crown),.137))],.026,54,8,3);
  }
 });
 for(const s of [-1,1]){
  const dropout=[-.52,.34,s*.052];
  piece('chainstay',.339,tilt,()=>bar([dropout,[-.31,.318,s*.044],[-.101,.288,s*.03]],.0108,paint,5,0,.013));
  piece('seatstay',.321,tilt,()=>bar([dropout,[-.333,.642,s*.034],[-.249,.773,s*.011]],.0092,paint,5,0,.014));
  piece('fork',.468,steer,()=>{
   bar([[.52,.34,s*.052],[.485,.395,s*.048],[.457,.481,s*.042],[.398,.674,s*.032],[.391,.697,0]],
    [.009,.0105,.012,.014,.016],paint,6,0,.016);
  });
 }
 // Seat rails and a leather cover with a broad raised heel, a dipped
 // waist and a narrow upturned nose. Rubbed edges follow the leather.
 piece('pin',.394,tilt,()=>{
  bar([seat,[-.281,.882,0]],.013,54,6);
  for(const s of [-1,1])pipe([[ -.37,.901,.04*s],[-.325,.88,.027*s],[-.255,.879,.022*s],[-.185,.9,.014*s]],.004,11,4);
 });
 piece('saddle',.423,tilt,()=>{
  const soft=step?1:.88;
  let last;
  for(const [x,y,w,h] of [[-.402,.927,.047,.019],[-.375,.922,.084,.03],[-.319,.916,.087,.034],
      [-.262,.911,.056,.029],[-.215,.907,.029,.021],[-.15,.911,.021,.019],[-.137,.911,.009,.012]]){
   const row=[];
   for(let j=0;j<8;j++){
    const a=tau*j/8,c=Math.cos(a),s=Math.sin(a);
    const faded=c>.55&&x<-.26?128:192;
    row.push(vertex([x,y+c*h,s*w*soft],[x===-.402?-.65:x===-.137?.7:0,c,s*.66],
     c>-.1&&j!==0?(40^63)|faded:0));
   }
   if(last)strip(last,row,40);else cap(row.slice().reverse(),40);
   last=row;
  }
  cap(last,40);
  chord([-.389,.915,0],[-.263,.915,0],.042,40);chord([-.263,.912,0],[-.141,.912,0],.022,40);
  pipe([[-.402,.91,0],[-.409,.91,0]],.017,32,6,2);
  for(const s of [-1,1])pipe([[-.371,.933,.052*s*soft],[-.371,.948,.052*s*soft]],.0046,55,4,2);
 });
 const rise=step?1.041:.973,stem=[.405,rise,0];
 piece('quill',.433,steer,()=>{
  bar([[.35,.828,0],[.318,rise-.037,0],stem],.014,54,6,0,.018);
  pipe([[.405,rise,-.02],[.405,rise,.02]],.019,11,6,3);
 });
 for(const s of [-1,1]){
  const elbow=[step?.326:.392,rise+(step?.027:.012),.175*s];
  const tip=[step?.249:.366,rise+(step?.03:.011),.284*s];
  piece('bar',.223,steer,()=>{
   bar([stem,[.405,rise,.094*s],[(.405+elbow[0])*.5,rise+.017,.142*s],elbow],.0117,54,6,0,.014);
  });
  piece('grip',.142,steer,()=>{
   bar([elbow,tip],.0175,grip,6,3,.022);
   const dir=minus(tip,elbow);
   pipe([elbow,plus(elbow,scale(dir,.111))],.019,step?55:11,6,2);
   const lever=plus(elbow,[.033,-.028,-s*.014]);
   pipe([elbow,lever,plus(tip,[.047,-.042,-s*.008])],[.007,.005,.0036],11,4,2);
   const tail=s<0?[[.465,.834,-.072],[.364,.804,-.009]]:
    [[.49,.823,.081],[.467,.727,.047],[.412,.669,.031]];
   pipe([lever,[.465,rise-.043,s*.127],...tail],.0032,37,3);
  });
 }
 // The rear cable runs under the top tube. Two separate rim callipers
 // carry short hard-rubber shoes, clear of both tyre shoulders.
 piece('rear brake',.119,tilt,()=>{
  bar([[-.392,.616,-.025],[-.373,.658,-.027],[-.346,.663,0],[-.373,.658,.027],[-.392,.616,.025]],
   .007,54,5,0,.012);
  bar([[-.331,.646,-.036],[-.346,.663,0],[-.331,.646,.036]],.008,11,5,0,.013);
  for(const s of [-1,1])pipe([[-.407,.62,s*.018],[-.381,.608,s*.018]],.005,37,4,3);
  const route=step?[[-.254,.663,.021],[-.187,.483,.02],[-.079,.493,.021],[.06,.545,.022],[.295,.71,.016]]:
   [[-.3,.749,.018],[.226,.789,.018]];
  pipe([[-.346,.663,0],...route,[.365,.805,-.01]],.003,37,3);
 });
 piece('front brake',.158,steer,()=>{
  bar([[.428,.626,-.022],[.417,.656,-.037],[.409,.686,0],[.417,.656,.037],[.428,.626,.022]],.007,54,5,0,.0125);
  for(const s of [-1,1])pipe([[.41,.621,s*.018],[.44,.631,s*.018]],.005,37,4,3);
  chord([.417,.701,0],[.497,.726,0],.027,11);
  pipe([[.406,.686,0],[.438,.726,0],[.49,.726,0]],[.009,.031,.033],11,8,0);
  pipe([[.49,.726,0],[.496,.726,0]],.029,34,8,2);
 });
 // An open spider, not a solid chain disc. Opposite arms turn about
 // the bottom bracket. The drive chain runs outside the right stay.
 const drive=.071;
 piece('spindle',.462,tilt,()=>{
  bar([[-.101,.288,-.083],[-.101,.288,.083]],.021,11,8,3,.021);
 });
 piece('chainwheel',.33,tilt,()=>{
  let previous;
  for(let i=0;i<=16;i++){
   const a=i*tau/16,c=Math.cos(a),s=Math.sin(a);
   const row=[[.087,-.004],[.087,.004],[.071,.004],[.071,-.004]].map(([r,z])=>
    vertex([bottom[0]+r*c,bottom[1]+r*s,drive+z],[c*(r-.079),s*(r-.079),2*z]));
   if(previous)strip(row,previous,54);
   previous=row;
   if(i%4===1)pipe([[-.101,.288,drive],[-.101+.077*c,.288+.077*s,drive]],.0055,54,4);
  }
  for(const s of [-1,1]){
   chord([-.173,.288+s*.06,drive],[-.029,.288+s*.06,drive],.015,54);
   chord([-.101+s*.068,.224,drive],[-.101+s*.068,.352,drive],.015,54);
  }
  chord([-.101,.213,drive],[-.101,.362,drive],.008,54);
 });
 piece('chain',.351,tilt,()=>{
  bar([[-.52,.34,.064],[-.52,.34,.075]],.035,11,10,3,.034);
  for(const s of [-1,1]){
   const a=[-.523,.34+s*.036,drive],b=[-.099,.288+s*.089,drive];
   const mid=[-.319,(a[1]+b[1])*.5-(s<0?.009:0),drive];
   bar([a,mid,b],.0044,29,4,0,.008);
  }
  const back=[];
  for(let i=0;i<=5;i++)back.push([-.52-.036*Math.sin(i*tau/10),.34+.036*Math.cos(i*tau/10),drive]);
  pipe(back,.0044,29,4);
  const front=[];
  for(let i=0;i<=8;i++)front.push([-.101+.089*Math.sin(i*tau/16),.288+.089*Math.cos(i*tau/16),drive]);
  pipe(front,.0044,29,4);
 });
 const crank=step?.87:-.58;
 for(const s of [-1,1])piece('crank',.344,tilt,()=>{
  const x=-.101+s*.165*Math.cos(crank),y=.288+s*.165*Math.sin(crank);
  bar([[-.101,.288,s*.082],[x,y,s*.095]],[.012,.009],54,5,0,.014);
  bar([[x,y,s*.089],[x,y,s*.184]],.012,11,4,3,.017);
  for(const h of [-1,1]){
   pipe([[x+h*.024,y,s*.104],[x+h*.024,y,s*.184]],.009,37,4,3);
   pipe([[x+h*.024,y,s*.178],[x,y,s*.178]],.006,31,4);
  }
 });
 // A horizontal D-lock catches the rear wheel and both stays, wraps
 // behind the stand and closes with a separate yellow barrel.
 piece('shackle',.92,identity,()=>{
  const barrel=towards*(step?.008:.016);
  const bow=[[post-.079,.6,barrel-.007*towards]];
  for(let i=0;i<=6;i++){
   const a=tau*i/12;
   bow.push([post-.079*Math.cos(a),.6,(.096+.079*Math.sin(a))*towards]);
  }
  bow.push([post+.079,.6,barrel-.007*towards]);bar(bow,.0092,56,6,2,.0125);
  bar([[post-.095,.6,barrel],[post+.095,.6,barrel]],.018,31,6,3,.019);
  pipe([[post+.039,.6,barrel],[post+.067,.6,barrel]],.0198,11,6,3);
 });
 // A small sprung parcel carrier distinguishes the upright machine.
 // Both struts attach to the axle, and the tang ends at the seat lug.
 if(step){
  for(const s of [-1,1])piece('rack strut',.177,tilt,()=>{
   bar([[-.52,.34,s*.056],[-.591,.724,s*.064]],.007,36,5,0,.012);
   pipe([[-.523,.353,s*.056],[-.728,.724,s*.064]],.005,36,4);
  });
  piece('carrier',.581,tilt,()=>{
   for(const s of [-1,1])bar([[-.787,.724,s*.064],[-.456,.724,s*.064],[-.401,.729,s*.021],[-.251,.756,s*.018]],
    .0075,36,6,0,.012);
   for(const x of [-.786,-.617,-.454])bar([[x,.724,-.065],[x,.724,.065]],.007,36,5,0,.009);
   const clip=[[-.454,.725,-.042],[-.485,.745,-.038],[-.692,.745,-.038],[-.72,.757,-.022],
               [-.72,.757,.022],[-.692,.745,.038],[-.485,.745,.038],[-.454,.725,.042]];
   pipe(clip,.005,11,4);
   pipe([[-.786,.722,0],[-.786,.68,0]],.01,11,4);
   pipe([[-.777,.687,0],[-.799,.687,0]],.027,11,8,1);
   pipe([[-.799,.687,0],[-.804,.687,0]],.024,32,8,2);
  });
 }
 return groups;
}

const parts=step=>library[+step]??=build(step);
export const bicycleForm=({cycle,index})=>parts(cycle)[index];

export function commuter(x,z,side,cycle){
 const c=[1,0,-1,0][side],s=[0,1,0,-1][side];
 const X=Math.round(x*80),Z=Math.round(z*80),y=.15;
 const runs=[],tubes=[];
 for(const [index,group] of parts(cycle).entries()){
  const stock=[];
  for(const a of group.rows){
   const u=c*a[0]+s*a[2],v=c*a[2]-s*a[0],U=c*a[3]+s*a[5],V=c*a[5]-s*a[3];
   const r=[X+Math.min(u,U),12+a[1],Z+Math.min(v,V),X+Math.max(u,U),12+a[4],Z+Math.max(v,V),a[6],0,a[8]];
   stock.push(r);runs.push(r);
  }
  tubes.push({stock,x:X/80,y,z:Z/80,cycle,index});
 }
 return {runs,tubes};
}

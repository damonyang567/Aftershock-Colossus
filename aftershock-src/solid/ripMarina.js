// The Riviera. Local u runs along the quay, local v points out to sea.
// Every arch, shopfront, terrace and room uses the city's fracture grid.
import {pen,letters,stock,gauges,cylinder} from './kit.js';
import {merge} from './runs.js';

function fit(s,d,tag,f=null,seat=0,kind='prop'){
 return s.add(kind,merge(stock(gauges(d.take(),kind))),f,seat,{tag,bay:0});
}
function arch(d,u,v){
 // The tightest curve is at the springing. Widen the stones as the
 // arch flattens, leaving one projecting keystone on its centreline.
 const cut=[-1.5,-1.45,-1.34,-1.18,-.97,-.72,-.43,-.14,.14,.43,.72,.97,1.18,1.34,1.45,1.5];
 for(let i=0;i<cut.length-1;i++){
  const l=cut[i],r=cut[i+1],x=(l+r)*.5;
  const y=2.1+Math.sqrt(2.25-x*x)*.65;
  d(u+l,y-(i===7?.1:0),v-.17,u+r,y+.19,v+(i===7?.31:.24),i===7?51:28);
  d(u+l,y+.19,v-.17,u+r,3.36,v+.17,27);
 }
}
function upper(d,y,wall,paint,terrace){
 for(const u of [-3.5,0,3.5]){
  const h=terrace?.13:.72;
  const bay=Math.round(u/3.5)+1,style=(wall+bay*3+Math.round(y*1.85))%7;
  d(u-1.75,y,-.15,u-.67,y+3,.15,wall);
  d(u+.67,y,-.15,u+1.75,y+3,.15,wall);
  d(u-.67,y,-.15,u+.67,y+h,.15,wall);
  d(u-.67,y+2.51,-.15,u+.67,y+3,.15,wall);
  d(u-.67,y+h,-.04,u+.67,y+2.51,.015,47);
  for(const a of [-.67,0,.67])d(u+a-.035,y+h,.015,u+a+.035,y+2.51,.1,41);
  d(u-.67,y+1.99,.015,u+.67,y+2.05,.1,41);
  for(const sign of [-1,1]){
   // One shutter is sometimes pulled across the window for shade.
   const closed=(style===1&&sign<0)||(style===3&&sign>0);
   const a=u+sign*(closed?.35:1.02);
   d(a-.29,y+h,.15,a+.29,y+2.51,.232,paint);
   for(const b of [h+.16,2.27])d(a-.26,y+b,.232,a+.26,y+b+.074,.258,closed?29:60);
  }
  d(u-.82,y+h-.11,.15,u+.82,y+h,.35,28);
  d(u-.84,y+2.51,.15,u+.84,y+2.64,.29,28);
  if(terrace){
   d(u-1.43,y,.15,u+1.43,y+.13,1,28);
   for(const a of [-1.38,1.38])d(u+a-.025,y+.98,.15,u+a+.025,y+1.04,.95,29);
   d(u-1.42,y+.98,.95,u+1.42,y+1.04,1.01,29);
   for(let a=-4;a<=4;a++)d(u+a*.345-.023,y+.13,.96,u+a*.345+.023,y+.98,1,29);
   if(style===2)continue;
   const left=u-.75+(style%3-1)*.34;
   d(left,y+.73,1,left+1.5,y+.99,1.23,style===4?28:13);
   for(let j=0;j<5;j++){
    const a=left+.3*j,t=y+1.15+(j*3+style)%5*.057;
    d(a,y+.99,1,a+.3,t,1.29,(j+style)%2?58:14);
    if((j+style)%2)d(a+.05,t,1.13,a+.21,t+.115,1.27,style%2?39:38);
   }
  }
 }
}
function belvedere(d,y){
 // Casa Celeste's open lookout. The four pairs of piers frame the sea.
 const c=-6;
 for(const [r,b,t,m] of [[1.81,0,.15,51],[1.9,.15,.28,28],[1.77,.28,.38,41],[1.87,2.8,3,28],[1.99,3,3.13,51]]){
  d(-r,y+b,c-r,r,y+t,c+r,m);
 }
 for(const a of [-1.54,1.54])for(const b of [-1.54,1.54]){
  for(const [w,l,h,m] of [[.22,.38,.71,51],[.149,.71,2.59,28],[.22,2.59,2.8,28]]){
   d(a-w,y+l,c+b-w,a+w,y+h,c+b+w,m);
  }
 }
 for(const e of [-1,1]){
  const a=e*1.54;
  d(-1.32,y+1.19,c+a-.066,1.32,y+1.28,c+a+.066,55);
  d(a-.066,y+1.19,c-1.32,a+.066,y+1.28,c+1.32,55);
  for(let j=-5;j<=5;j++){
   const b=j*.24;
   d(b-.023,y+.38,c+a-.023,b+.023,y+1.19,c+a+.023,29);
   d(a-.023,y+.38,c+b-.023,a+.023,y+1.19,c+b+.023,29);
  }
 }
 for(let j=0;j<14;j++){
  const r=2.03-j*.14;
  d(-r,y+3.13+j*.112,c-r,r,y+3.13+(j+1)*.112,c+r,13)[8]=.19;
 }
 d(-.087,y+4.698,c-.087,.087,y+5.9,c+.087,55);
 d(.087,y+5.27,c-.034,1.36,y+5.85,c+.034,38);
 d(.087,y+5.27,c-.046,.44,y+5.85,c-.034,39);
}
function dormer(d,u,y,paint){
 // A glazed attic opening tucked under a projecting clay gable.
 d(u-.87,y+.31,-1.62,u+.87,y+.5,-.18,28);
 for(const e of [-1,1]){
  const a=u+e*.685;
  d(a-.135,y+.5,-1.62,a+.135,y+1.57,-.26,12);
  d(a-.167,y+1.43,-.26,a+.167,y+1.57,-.15,28);
 }
 d(u-.55,y+.5,-.41,u+.55,y+1.57,-.34,47);
 d(u-.039,y+.5,-.34,u+.039,y+1.57,-.24,41);
 d(u-.55,y+1.16,-.34,u+.55,y+1.23,-.26,41);
 d(u-.93,y+1.57,-1.66,u+.93,y+1.69,-.14,28);
 for(let i=0;i<10;i++){
  const w=1.065-.1*i,h=y+1.69+.064*i;
  d(u-w+.135,h,-1.66,u+w-.135,h+.064,-.22,paint)[8]=.19;
  for(const e of [-1,1]){
   const a=u+e*(w-.06);
   d(a-.075,h,-1.77,a+.075,h+.064,-.055,13);
  }
 }
 d(u-.135,y+2.33,-1.8,u+.135,y+2.445,-.04,7);
}
function roof(s,d,y,dep,tag,f,seat){
 // Keep the field tile continuous so its barrel pattern reads at a distance.
 const clay=tag==='LIMONE'||seat===4?7:13;
 d(-5.58,y,-dep-.33,5.58,y+.13,.33,28);
 const slope=Math.min(dep/2+.33,5.58),rise=(seat===4?.46:seat?.385:.415)*slope;
 const lookout=seat===5,rows=lookout?17:24;
 for(let j=0;j<rows;j++){
  const a=slope*j/24,w=5.58-a,v=dep+.33-a,h=y+.13+rise*j/24,t=y+.13+rise*(j+1)/24;
  d(-w,h,-v,w,t,.33-a,j===0||j===rows-1?7:clay)[8]=.24;
  for(const e of [-1,1]){
   const u=e*(w-.07);
   d(u-.14,h,.33-a,u+.14,t,.45-a,24);
   if(seat===5)d(u-.14,h,-v-.12,u+.14,t,-v,24);
  }
 }
 if(lookout)belvedere(d,y+.13+rise*rows/24);
 else d(-5.68+slope,y+.13+rise,-dep-.46+slope,5.68-slope,y+.33+rise,.46-slope,7);
 for(const u of [-3.82,3.82]){
  d(u-.26,y+.34,-dep*.55,u+.26,y+1.38,-dep*.55+.51,25);
  d(u-.36,y+1.38,-dep*.55-.1,u+.36,y+1.55,-dep*.55+.61,28);
  for(const a of [-.16,.16])d(u+a-.09,y+1.55,-dep*.55+.16,u+a+.09,y+1.96,-dep*.55+.35,13);
 }
 if(seat===3||tag==='LIMONE'){
  for(const u of [-2.09,2.09])dormer(d,u,y,seat?51:63);
 }else if(seat===4||tag==='MARE')dormer(d,0,y,12);
 fit(s,d,tag,f,seat,'trim');
}
function cypress(s,x,z,height,phase){
 const d=pen(x,.15,z);
 d(-.55,0,-.55,.55,.13,.55,51);
 d(-.48,.13,-.48,.48,.63,.48,27);
 d(-.54,.63,-.54,.54,.74,.54,28);
 d(-.44,.74,-.44,.44,.79,.44,2);
 d(-.119,.79,-.119,.119,1.28,.119,15);
 for(let j=0;j<13;j++){
  const y=1.28+j*(height-1.28)/13,t=1.28+(j+1)*(height-1.28)/13;
  const r=[.52,.64,.7,.72,.68,.62,.57,.56,.49,.4,.34,.22,.11][j];
  const a=r*(.52+.06*((j+phase)%3)),b=r*(.5+.05*((j*7+phase)%4));
  d(-a,y,-r,a,t,r,j%4===0?14:42);
  d(-r,y,-b,-a,t,b,(j+phase)%4?14:58);
  d(a,y,-b,r,t,b,j%4===1?42:14);
 }
 fit(s,d,'Cypress',null,0,'tree');
}
function sideWindow(d,e,v,b,wall,paint){
 // Recessed glass, shutter leaves, stone eyebrow and projecting sill.
 const u=5.14*e;
 d(u-.11,b,v-.52,u+.11,b+.67,v+.52,wall);
 d(u-.11,b+2.45,v-.52,u+.11,b+3,v+.52,wall);
 d(u-.025,b+.67,v-.52,u+.025,b+2.45,v+.52,47);
 for(const q of [-1,1]){
  const t=v+q*.742;
  d(5.3*e-.05,b+.67,t-.222,5.3*e+.05,b+2.45,t+.222,paint);
 }
 d(5.21*e-.034,b+.67,v-.04,5.21*e+.034,b+2.45,v+.04,41);
 d(5.21*e-.034,b+1.97,v-.52,5.21*e+.034,b+2.04,v+.52,41);
 d(5.36*e-.11,b+.56,v-.67,5.36*e+.11,b+.67,v+.67,28);
 d(5.34*e-.09,b+2.45,v-.62,5.34*e+.09,b+2.57,v+.62,28);
}
function climbingRose(d,e,paint){
 // Espaliered roses against the exposed ends of the first and last shops.
 const u=5.25*e;
 d(u+.18*e-.18,0,-4.28,u+.18*e+.18,.43,-.75,13);
 d(u+.2*e-.2,.43,-4.33,u+.2*e+.2,.53,-.7,51);
 for(const v of [-3.9,-3.2,-2.5,-1.8,-1.1]){
  d(u+.04*e-.04,.53,v-.033,u+.04*e+.04,3.23,v+.033,9);
 }
 for(let i=0;i<5;i++){
  const y=.86+.51*i;
  d(u+.1*e-.02,y,-4.11,u+.1*e+.02,y+.046,-.91,8);
 }
 for(let i=0;i<11;i++){
  const v=-4.19+i*.306;
  const h=[2.63,2.85,2.44,1.64,1,.92,1.13,1.88,2.37,2.05,1.65][i];
  d(u+.24*e-.11,.53,v,u+.24*e+.11,h,v+.306,i%2?14:42);
  d(u+.29*e-.16,h,v,u+.29*e+.16,h+.23,v+.306,i%3?58:14);
  d(u+.465*e-.018,h-.08,v+.04,u+.465*e+.018,h+.12,v+.22,i%3?paint:39);
 }
}
function terrace(s,d,u,paint){
 // A cast pedestal and two bentwood chairs form one small table group.
 cylinder(d,u,0,2.68,.255,.07,29,7);
 d(u-.045,.07,2.635,u+.045,.72,2.725,29);
 cylinder(d,u,.72,2.68,.475,.072,28,12);
 d(u-.07,.792,2.58,u+.06,1.05,2.72,35);
 for(const e of [-1,1]){
  const a=u+.83*e;
  for(const t of [-.18,.18])for(const v of [2.49,2.87])d(a+t-.021,0,v-.021,a+t+.021,.44,v+.021,8);
  d(a-.245,.44,2.44,a+.245,.51,2.92,paint);
  const p=a+.21*e;
  for(const v of [2.48,2.88])d(p-.026,.51,v-.025,p+.026,.96,v+.025,8);
  d(p-.032,.78,2.46,p+.032,.96,2.9,9);
 }
 fit(s,d,'Terrace seating');
}
function trattoria(s,z,tag,wall,paint){
 const d=pen(26.52,.15,z,3);
 for(const u of [-5.25,-1.75,1.75,5.25]){
  d(u-.25,0,-.17,u+.25,3.36,.17,28);
  d(u-.32,0,-.28,u+.32,.38,.28,20);
  d(u-.33,1.94,-.28,u+.33,2.1,.28,28);
 }
 for(const u of [-3.5,0,3.5])arch(d,u,0);
 for(const e of [-1,1]){
  const a=5.14*e;
  d(a-.11,0,-4.7,a+.11,3.36,-.17,wall);
  d(e<0?-5.25:1,0,-4.92,e<0?-1:5.25,3.36,-4.7,wall);
 }
 d(-1,2.54,-4.92,1,3.36,-4.7,wall);
 if(tag==='MARE')climbingRose(d,1,38);
 if(tag==='GELATO')climbingRose(d,-1,38);
 d(-5.5,3.36,-4.92,5.5,3.6,.32,28);
 const shell=fit(s,d,tag);
 // Three retractable canvas sections, with scalloped valances.
 for(const u of [-3.5,0,3.5]){
  // Broad colour panels with contrasting narrow linen seams.
  const count=tag==='LIMONE'?7:tag==='MARE'?5:9;
  const panel=3.3/((count+1)/2+.55*(count-1)/2);
  let a=u-1.65;
  for(let i=0;i<count;i++){
   const w=i%2?panel*.55:panel,m=i%2?39:paint;
   const drop=tag==='MARE'?.43:.564;
   for(let k=0;k<7;k++)d(a,3.21-drop*k/6,.22+.42*k,a+w,3.305-drop*k/6,.64+.42*k,m);
   d(a,2.984-drop,3.11,a+w,3.214-drop,3.16,m);
   if(tag!=='MARE')d(a+w*.12,2.355,3.12,a+w*.88,2.42,3.16,m);
   a+=w;
  }
  const rail=tag==='MARE'?2.724:2.59;
  for(const e of [-1,1])d(u+e*1.6-.028,rail,.17,u+e*1.6+.028,rail+.06,3.11,29);
  s.add('awning',stock(gauges(d.take(),'awning'),shell.runs),null,0,{tag:'Sun shade',bay:0});
  if(u)terrace(s,d,u,paint);
 }
 const width=tag==='MARE'?1.34:1.83;
 for(const a of [1-width,width-1])d(a-.025,3.31,.28,a+.025,3.36,1.36,29);
 d(-width,3.18,1.36,width,3.9,1.49,tag==='MARE'?33:tag==='LIMONE'?40:35);
 for(const a of [3.2,3.84])d(-width,a,1.49,width,a+.04,1.515,55);
 letters(d,tag,0,3.28,1.49,.071,39);
 fit(s,d,'Shop sign');
 for(const e of [-1,1]){
  const a=e*3.37;
  d(a-1.36,0,-2.74,a+1.36,.96,-2.21,tag==='GELATO'?62:tag==='MARE'?33:40);
  d(a-1.46,.96,-2.8,a+1.46,1.04,-2.12,28);
  for(let i=0;i<3;i++){
   const h=1.14+i*.49;
   d(a-1.32,h,-4.7,a+1.32,h+.068,-4.35,8);
   // Products and spacing vary across the gelateria, wine bar and fish café.
   const jars=tag==='GELATO'||(tag==='MARE'&&i===0),count=jars?4:6;
   for(let k=0;k<count;k++){
    const u=a-1.18+2.42*k/count,t=h+.26+((k+i)%3)*.0375;
    if(jars){
     d(u,h+.068,-4.63,u+.41,t,-4.39,[39,35,51,38][(i+k)%4]);
     d(u,t,-4.63,u+.41,t+.042,-4.39,55);
    }else{
     d(u,h+.068,-4.56,u+.14,t,-4.41,(k+i)%3?35:24);
     d(u+.043,t,-4.512,u+.097,t+.084,-4.46,55);
    }
   }
  }
  d(a-.37,3.21,-2.84,a+.37,3.36,-2.42,18);
  fit(s,d,'Wine bar');
 }
 const levels=tag==='LIMONE'?2:1;
 for(let i=0;i<levels;i++){
  const b=3.6+i*3.16;
  upper(d,b,wall,tag==='GELATO'?33:35,i===0);
  // White stringcourses with an inset band of ochre or terracotta.
  d(-5.32,b+2.74,.15,5.32,b+2.86,.24,wall===63?7:63);
  d(-5.39,b+2.86,.15,5.39,b+2.97,.32,41);
  for(const e of [-1,1]){
   d(e*5.285-.035,b+2.74,-4.9,e*5.285+.035,b+2.86,.15,wall===63?7:63);
   d(e*5.32-.07,b+2.86,-4.94,e*5.32+.07,b+2.97,.15,41);
  }
  d(-5.25,b,-4.92,5.25,b+3,-4.7,wall);
  for(const e of [-1,1]){
   for(const [lo,hi] of [[-4.7,-4.08],[-3.04,-1.86],[-.82,-.15]])d(e*5.14-.11,b,lo,e*5.14+.11,b+3,hi,wall);
   for(const v of [-3.56,-1.34])sideWindow(d,e,v,b,wall,35);
  }
  if(i<levels-1)d(-5.43,b+3,-5.09,5.43,b+3.16,.29,28);
  fit(s,d,tag);
 }
 roof(s,d,6.6+3.16*(levels-1),4.92,tag,null,0);
}
function portico(s,d,f,wall,colour){
 // The entrance portico keeps a two-metre aisle between the brass supports.
 const stripes=colour===33?9:colour===38?7:5;
 const width=3.15/stripes;
 for(let i=0;i<stripes;i++){
  const a=-1.575+i*width,m=i%2?39:colour;
  for(let j=0;j<6;j++){
   const y=3.25-j*.086;
   d(a,y,.15+.45*j,a+width,y+.1,.6+.45*j,m);
  }
  d(a,2.59,2.85,a+width,2.91,2.91,m);
 }
 d(-1.575,2.54,2.85,1.575,2.59,2.91,23);
 for(const e of [-1,1]){
  const a=1.46*e;
  d(a-.112,0,2.52,a+.112,.16,2.744,51);
  d(a-.055,.16,2.575,a+.055,2.74,2.685,55);
  d(a-.102,2.74,2.53,a+.102,2.82,2.73,55);
  d(a-.04,2.74,.17,a+.04,2.81,2.53,29);
 }
 s.add('awning',stock(gauges(d.take(),'awning'),wall.runs),f,0,{tag:'Portico',bay:0});
}
function palazzo(s,z,tag,floors,wall,paint){
 const x=44.6,dep=12,d=pen(x,.15,z,3);
 cypress(s,41.9,z-4.71,5.2+floors*.83,floors);
 cypress(s,42.35,z+4.7,5.9+floors*.49,2*floors);
 const f=s.frame(tag);f.x=x+dep/2;f.z=z;f.fitted=true;
 for(let j=0;j<floors;j++){
  const y=j?3.6+(j-1)*3.24:0,h=j?3:3.36;
  const posts=[];
  for(const u of [-5.25,5.25])for(const v of [0,-6,-12]){
   d(u-.25,y,v-.25,u+.25,y+h,v+.25,28);
   posts.push(...d.send(s,'post',f,j,0,{strength:19e6}).runs);
  }
  for(const sign of [-1,1]){
   const a=sign*5.25;
   for(const v of [-12,-6]){
    d(a-.13,y,v+.25,a+.13,y+.84,v+5.75,wall);
    d(a-.13,y+2.55,v+.25,a+.13,y+h,v+5.75,wall);
    for(let i=0;i<3;i++){
     const b=v+.25+i*1.82;
     d(a-.13,y+.84,b,a+.13,y+2.55,b+.69,wall);
     d(a-.04,y+.84,b+.69,a+.04,y+2.55,b+1.82,47);
     if((floors===3&&sign<0)||(floors===4&&sign>0)){
      d(a+.14*sign-.13,y+.74,b+.58,a+.14*sign+.13,y+.84,b+1.92,28);
      d(a+.07*sign-.03,y+2.03,b+.69,a+.07*sign+.03,y+2.1,b+1.82,41);
      d(a+.07*sign-.03,y+.84,b+1.22,a+.07*sign+.03,y+2.03,b+1.29,41);
     }
    }
   }
  }
  if(j){
   upper(d,y,wall,paint,j===1||j===floors-1);
   d(-5,y+2.76,.15,5,y+2.885,.23,floors===5?51:63);
   d(-5,y+2.885,.15,5,y+3,.32,41);
   for(const e of [-1,1]){
    d(5.44*e-.06,y+2.76,-11.75,5.44*e+.06,y+2.885,-.25,floors===5?51:63);
    d(5.46*e-.08,y+2.885,-11.75,5.46*e+.08,y+3,-.25,41);
   }
  }
  else{
   for(const a of [-1.75,1.75])d(a-.25,0,-.17,a+.25,h,.17,28);
   for(const u of [-3.5,0,3.5])arch(d,u,0);
  }
  for(const e of [-1,1])d(e<0?-5:1,y,-12.13,e<0?-1:5,y+h,-11.87,wall);
  d(-1,y+(j?0:2.53),-12.13,1,y+h,-11.87,wall);
  const shell=s.add('wall',merge(stock(gauges(d.take(),'wall'),posts)),f,j,{tag,bay:0});
  if(!j)portico(s,d,f,shell,floors===3?38:floors===4?60:33);
  if(j<floors-1){
   // Open return stair. Both landings fit a player turning with a weapon.
   const rise=(h+.24)/20;
   for(let k=0;k<10;k++){
    const a=y+(k+1)*rise,b=a+10*rise;
    d(1.7,Math.max(y,a-.24),-6.3-k*.3,3.15,a,-6-k*.3,28);
    d(3.15,b-.24,-9+k*.3,4.6,b,-8.7+k*.3,28);
   }
   d(1.7,y+10*rise-.24,-10.6,4.6,y+10*rise,-9,28);
   fit(s,d,'Marble staircase',f,j,'stair');
   d(-5.55,y+h,-12.28,5.55,y+h+.24,-10.6,28);
   d(-5.55,y+h,-10.6,1.7,y+h+.24,-6,28);
   d(4.6,y+h,-10.6,5.55,y+h+.24,-6,28);
   d(-5.55,y+h,-6,5.55,y+h+.24,.34,28);
  }else d(-5.55,y+h,-12.28,5.55,y+h+.24,.34,28);
  d.send(s,'slab',f,j+1,0);
  for(const u of [-3.5,0,3.5]){
   d(u-.51,y+h-.1,-5.7,u+.51,y+h,-5.32,18);
  }
  fit(s,d,'Pendant',f,j+1,'fixture');
  // Velvet settees and a brass-edged coffee table in the salon.
  d(-4.76,y,-5.6,-1.28,y+.025,-1.56,paint);
  d(-4.62,y+.025,-5.46,-1.42,y+.04,-1.7,39);
  for(const a of [-5.24,-2.47]){
   d(-4.42,y+.04,a,-1.6,y+.35,a+.64,40);
   for(let k=0;k<3;k++)d(-4.36+.92*k,y+.35,a,-3.47+.92*k,y+.49,a+.64,paint);
   const v=a<-4?a-.12:a+.64;
   d(-4.42,y+.04,v,-1.6,y+.91,v+.12,paint);
   for(const b of [-4.42,-1.72])d(b,y+.35,a,b+.12,y+.68,a+.64,paint);
  }
  for(const a of [-3.84,-2.18])d(a-.05,y+.04,-3.79,a+.05,y+.51,-3.3,51);
  d(-4.03,y+.51,-3.91,-1.99,y+.59,-3.18,8);
  d(-3.31,y+.59,-3.64,-2.91,y+.64,-3.32,39);
  fit(s,d,'Salon',f,j,'furniture');
 }
 roof(s,d,3.6+(floors-1)*3.24,dep,tag,f,floors);
}
export function marina(s){
 trattoria(s,51.74,'GELATO',28,62);
 trattoria(s,64.18,'LIMONE',63,38);
 trattoria(s,77.25,'MARE',12,60);
 palazzo(s,51.74,'Albergo Corallo',3,51,35);
 palazzo(s,64.18,'Casa Celeste',5,28,33);
 palazzo(s,77.25,'Pensione Alba',4,27,35);
}

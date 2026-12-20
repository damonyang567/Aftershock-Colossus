import {TAU,P,axes,random} from './mesh.mjs';
import {fixtures} from './fixtures.mjs';
import {equipment} from './playingFields.mjs';
const stone=0xcdbd9d,grey=0x8c897c,steel=0x345247,pale=0xe1d2b8;
function garden(ctx){
 const {m,pos,post,box,tag,sign}=ctx;
 const r=random(122045);
 for(let side=0;side<3;side++){
   for(let i=-13;i<=13;i++){
     const x=i*.79,z=1.38+side*1.01-x*x*.019;
     const h=[1.65,.97,.68][side]+.21*r();
     let c=side===2&&Math.abs(x)<6?0x813a36:side===2?0xa4b95b:side===1?0x50722c:0x2d5b33;
     if(Math.abs(x)<2.5&&side<2)c=0x294e34;
     post(x,-.056,z,.87,h*.71,c,.71,P.hedge,7);
     post(x,h*.69-.06,z,.76,h*.31,c,.388,P.hedge,7);
   }
 }
 for(let j=-1;j<=1;j++)box(j*2.87,.19,2.62,2.9,.66,1.66,0x44572a,P.hedge);
 // Gold brush lettering on slim poles, arranged vertically from the right.
 const text=['中大','博學','審問','慎思','明辨','篤行','孫文'];
 for(let j=0;j<text.length;j++){
   const x=3.03*(3-j),height=7.38-Math.abs(j-3)*.41;
   const z=-.07-x*x*.015;
   post(x,.33,z,.069,height,0x756743,.044,0,7);
   for(let i=0;i<2;i++)tag(x,height-1.99*i-.856,z+.122,1.49,1.8,text[j][i],6);
 }
 const p=(u,v)=>pos(2.126*u,2.13+1.812*v,3.29-1.45*v);
 sign.plate(m,p(-1,-1),p(1,-1),p(1,1),p(-1,1),'校徽造景',7);
}
function cycleRack({m,pos,box,bar,f}){
 const rnd=random((f.slot+1)*7991),metal=0x9e9e91;
 box(0,.071,0,5,.097,.165,metal);
 for(let k=-2.5;k<=2.5;k++){
    const x=k*.774,colour=[0xd49f26,0x246378,0xb5ada0,0x22543c,0xe4b63a][Math.floor(rnd()*5)];
    const o=.1*rnd();
    const p=(z,y,d=0)=>pos(x+d+(y-.055)*.096,y,z+o);
    for(let i=0;i<2;i++){
       let z=i?-.535:.535;
       const hub=p(z,.375);
       for(let j=0;j<10;j++){
         const a=j*TAU/10,b=a+TAU/10;
         const q=a=>p(z+Math.cos(a)*.346,.375+Math.sin(a)*.346);
         m.beam(q(a),q(b),.046,0x282a28);
         if(j%2===0)m.beam(hub,q(a),.011,metal);
       }
       m.beam(hub,p(i?-.344:.154,.864),.067,colour);
       m.beam(hub,p(0,.346),.051,colour);
    }
    m.beam(p(-.344,.86),p(.134,.81),.071,colour);
    m.beam(p(-.344,.86),p(0,.346),.058,colour);
    m.beam(p(.162,1.),p(0,.346),.064,metal);
    m.beam(p(.04,1.),p(.292,1.),.102,0x352f29);
    m.beam(p(-.342,.79),p(-.31,1.095),.049,metal);
    m.beam(p(-.31,1.095,-.26),p(-.31,1.095,.26),.056,0x292d2b);
    box(x+.12,.823,-.517+o,.391,.22,.241,0x455759);
 }
}
function ordinary(ctx){
 const {m,f,pos,box,bar,post,tag}=ctx,w=f.span;
 switch(f.type){
  case 'notice':{
    const d=f.z< -550?'北门广场':f.z>570?'南门':f.x>230?'园东区':f.x> -110?f.z< -240?'松园湖':'东运动场':f.x> -210?'图书馆':f.z<80?'惺亭':'怀士堂';
    for(const side of [-1,1]){
      box(.848*side,-.07,0,.12,2.64,.12,steel);
      box(.848*side,2.56,0,.18,.082,.18,stone);
    }
    box(0,1.085,0,1.68,1.372,.185,steel);
    box(0,2.427,0,2.08,.154,.31,steel);
    for(const t of [-1,1]){
      tag(0,1.79,t*.115,1.57,.527,d,4,t<0?Math.PI:0);
      tag(0,1.16,t*.115,1.57,.49,'中山大学',0,t<0?Math.PI:0);
    }
    break;
  }
  case 'lamp':
    if(w>6){
      post(0,-.1,0,.139,w,0x62746b,.082,0,6);
      bar(0,w-.76,0,0,w+.06,1.76,.088,steel);
      box(0,w-.12,2,.42,.197,1.04,steel);box(0,w-.16,2,.32,.046,.96,0xffddb2,P.light);
    }else{
      post(0,-.15,0,.159,.71,steel,.131,0,6);
      post(0,.52,0,.082,w-.85,steel,.059,0,6);
      post(0,w-.52,0,.116,.18,steel,.259,0,6);
      post(0,w-.39,0,.206,.472,0xffdfab,.237,P.light,6);
      post(0,w+.041,0,.31,.197,steel,.047,0,6);
    }
    break;
  case 'bin':
    box(0,-.065,0,.981,.183,.522,grey);
    for(const t of [-1,1]){
      box(t*.248,.098,0,.475,.724,.489,t===1?0x2f5c57:0x425863);
      box(t*.248,.701,.265,.348,.127,.059,0x1b2c29);
    }
    box(0,.852,0,1.012,.188,.56,steel);
    break;
  case 'bench':
    for(const t of [-1,1]){
      box(w*.351*t,-.053,0,.151,.522,.47,steel);
      bar(w*.35*t,.381,-.199,w*.35*t,.887,-.299,.076,steel);
    }
    for(let i=-1;i<=1;i++)box(0,.406,i*.164,w,.089,.148,0x9d6240);
    for(let i=0;i<2;i++)box(0,.557+i*.158,-.245-i*.026,w,.123,.092,0x8c5536);
    break;
  case 'shore':case 'rail':{
    const shore=f.type==='shore',h=shore?.236:.116;
    box(0,-.342,0,w,h+.34,.49,grey);box(0,h-.09,0,w+.01,.134,.552,pale);
    if(!shore||f.data!==1){
      const r=shore?.149:.095,c=shore?0xa5a18f:steel;
      for(const t of [-1,0,1]){
        box(t*(w*.5-.147),h,0,r,1.03-h,r,c);
        if(shore)box(t*(w*.5-.147),1.03,0,r+.105,.124,r+.105,pale);
      }
      for(const v of [.594,1.014])box(0,v,0,w,.074,.086,c);
    }
    if(shore){
      for(let j=0;j<3;j++){
        const u=(j-1)*w*.292;
        box(u,-.09,.433,w*.293,.192,.311,0x888475);
      }
    }break;
  }
  case 'reeds':{
    const r=random(f.slot*11155);
    for(let j=0;j<24;j++){
      const x=(r()-.5)*w,z=r()*.59-.31;
      m.tri(pos(x-.087,0,z),pos(x+.076,0,z),pos(x+r()*.5-.25,.28+r()*.71,z+r()*.423),j%2?0x63813e:0x687839,13,.98);
    }
    for(let i=0;i<7;i++){
      const x=(r()-.5)*w,z=.615+r()*.85;
      post(x,.038,z,.161,.038,0x567c42,.226,0,6);
      if(i%3===0)post(x,.069,z,.049,.105,0xe3a898,.093,0,6);
    }break;
  }
  case 'motto':garden(ctx);break;
  case 'bike':cycleRack(ctx);break;
  default:equipment(ctx);
 }
}
export function streetArt(m,sign){
 for(const f of fixtures){
   const {x,y,z,a}=f;
   const far=['goal','flood','goalpost','lamp','motto','shore'].includes(f.type);
   m.cell(x,z,far?2:1,22);m.link(f.slot,1);
   const loc=axes(x,z,a),pos=(u,h,v)=>loc(u,h+y,v);
   const box=(u,h,v,w,H,d,c,k=0)=>m.box(...pos(u,h,v),w,H,d,c,k,a,true);
   const bar=(u,h,v,U,H,V,w,c,k=0)=>m.beam(pos(u,h,v),pos(U,H,V),w,c,k);
   const post=(u,h,v,r,H,c,R=r,k=0,n=7)=>m.frustum(...pos(u,h,v),r,R,H,c,k,n,a,1);
   const tag=(u,h,v,w,H,text,scheme=4,t=0)=>{
      const X=Math.cos(t)*w*.5,Z=Math.sin(t)*w*.5;
      sign.plate(m,pos(u-X,h,v-Z),pos(u+X,h,v+Z),pos(u+X,h+H,v+Z),pos(u-X,h+H,v-Z),text,scheme);
   };
   ordinary({m,pos,post,bar,tag,box,f,sign});
 }
}

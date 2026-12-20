import {Color} from '../../cast/joints.js';

const {sin,cos,PI,hypot}=Math,tau=2*PI;
const ink=0x281f40,ivory=0xfff9db;

// One continuous sheet, from the pinch at the crown down to the bias tape.
// Only the skirt moves in local space. Both post and flight poses share it.
export function linen(hand){
  const warm=hand<0,dye=warm?0xff545b:0xffbb21,shade=warm?0xb43055:0xc96423;
  const xyz=[],rgb=[],index=[],pleats=[],color=new Color();
  function point(x,y,z,c,light=1){
    color.setHex(c).multiplyScalar(light);rgb.push(color.r,color.g,color.b);
    xyz.push(x,y,z);return xyz.length/3-1;
  }
  function patch(c,...v){
    const start=xyz.length/3;
    for(const p of v)point(...p,c);
    for(let j=2;j<v.length;j++)index.push(start,start+j-1,start+j);
  }
  const count=24;
  const crown=point(0,.342,0,ivory);
  let prev;
  function row(y,r,c,drop=0){
    const first=xyz.length/3;
    for(let i=0;i<count;i++){
      const a=tau*i/count,u=sin(a),v=cos(a),fold=cos(6*a+.47*hand);
      const corner=u**8,reach=drop*drop;
      const radius=r+drop*(.044*fold+.09*corner);
      const x=u*radius,z=v*radius*.94;
      const h=y+reach*(.051*fold+.074*corner+.029*sin(3*a));
      const light=.83+.13*v-.105*u+.16*drop*fold;
      const j=point(x,h,z,c,light);
      if(drop)pleats.push({j,x,y:h,z,drop,a});
      const next=first+(i+1)%count;
      if(prev==null)index.push(crown,j,next);
      else{
        const k=prev+i,l=prev+(i+1)%count;
        index.push(k,j,next,k,next,l);
      }
    }
    prev=first;
  }
  row(.31,.125,ivory);
  row(.238,.213,0xfffbe9);
  row(.135,.26,0xfffff4);
  row(.005,.275,0xfffcf3);
  row(-.098,.28,0xfff8ed);
  row(-.218,.295,warm?0xf5edf4:0xe6faf9,.25);
  row(-.365,.323,warm?0xe7e2fa:0xccf2f8,.54);
  row(-.482,.35,warm?0xd9d3f7:0xb6def4,.84);
  row(-.513,.356,ivory,.91);
  row(-.529,.359,dye,.94);
  row(-.557,.365,dye,1);
  row(-.574,.366,ivory,1);

  // Button eyes sit against the curved cloth. Leave a crooked pair of
  // crossed stitches in each and a loose end on the outside button.
  function onFace(x,y,raise=0){
    const r=y>.135?.26-(y-.135)*.456:.275-(y-.005)*.115;
    return [x,y,.94*Math.sqrt(r*r-x*x)+.006+raise];
  }
  function oval(x,y,w,h,c){
    const middle=point(...onFace(x,y),c);
    for(let i=0;i<12;i++){
      const a=tau*i/12;
      point(...onFace(x+w*cos(a),y+h*sin(a)),c);
      index.push(middle,middle+1+i,middle+1+(i+1)%12);
    }
  }
  function stitch(x,y,dx,dy,w,c){
    const k=w/hypot(dx,dy),u=-dy*k,v=dx*k;
    patch(c,onFace(x-u,y-v,.006),onFace(x+u,y+v,.006),
      onFace(x+dx+u,y+dy+v,.006),onFace(x+dx-u,y+dy-v,.006));
  }
  for(const s of [-1,1]){
    const x=.105*s,y=.087+.009*s*hand;
    oval(x,y,.053,.072,ink);
    stitch(x-.022,y+.028,.043,-.052,.006,ivory);
    stitch(x-.023,y-.018,.045,.043,.006,ivory);
    stitch(x+.037*s,y+.031,.022*s,.017,.005,ink);
    stitch(x+.042*s,y-.024,.023*s,-.009,.005,ink);
    stitch(.138*s,-.015,.045*s,.012,.009,0xff8079);
  }
  if(warm){
    stitch(-.038,-.028,.032,-.022,.008,ink);
    stitch(-.006,-.05,.044,.025,.008,ink);
  }else oval(0,-.042,.023,.029,ink);

  // Two tapered jaws, a brass pivot and a painted edge catch the light.
  const peg=(x,y,z)=>[hand*(.08+.88*x+.475*y),.279+.88*y-.475*x,z];
  for(const s of [-1,1]){
    const jaw=(x,y,z)=>peg(s*(x+.18*y),y,z);
    const a=jaw(.003,0,.045),b=jaw(.049,0,.045),c=jaw(.049,.24,.045),d=jaw(.003,.24,.045);
    const e=jaw(.003,0,-.045),f=jaw(.049,0,-.045),h=jaw(.049,.24,-.045),j=jaw(.003,.24,-.045);
    patch(dye,a,b,c,d);patch(shade,b,f,h,c);patch(dye,f,e,j,h);
    patch(shade,e,a,d,j);patch(0xffe795,c,h,j,d);
  }
  for(const s of [-1,1]){
    const disk=(r,z)=>Array.from({length:10},(_,i)=>peg(r*cos(i*tau/10),.093+r*sin(i*tau/10),z*s));
    patch(ink,...disk(.039,.046));patch(0xffdf92,...disk(.023,.048));
  }
  return {xyz,rgb,ids:index,pleats};
}

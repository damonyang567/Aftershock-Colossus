import {spline} from './geometry.mjs';
import {sides,clamp} from './rig.mjs';

// The skull is also the support surface for facial muscle windows, eyelids,
// zygomatic arches, gums and teeth. Parameterise the contour by jaw angle
// and true height so every feature wraps around to the profile view.
const contour=[
  [54.16,.35,.41,1.37],[54.33,.79,.92,1.55],[54.63,1.13,1.34,1.22],
  [54.99,1.35,1.62,.987],[55.42,1.48,1.73,.88],[55.96,1.53,1.72,.80],
  [56.58,1.724,1.86,.61],[57.08,1.824,1.928,.54],[57.43,1.846,1.958,.54],
  [57.85,1.864,1.994,.53],[58.45,1.772,1.98,.48],[59.09,1.54,1.756,.46],
  [59.53,1.146,1.33,.43],[59.841,.637,.79,.423],[60,.035,.048,.42]
];
const bands=Array.from({length:305},(_,i)=>{
  const y=54+i*.02;
  let lo=0,hi=1;
  for(let t=0;t<16;t++){
    const mid=(lo+hi)/2;
    if(spline(contour,mid)[0]<y)lo=mid;else hi=mid;
  }
  return spline(contour,(lo+hi)/2);
});
const gauss=t=>Math.exp(-t*t);
function at(a,y,offset=0){
  const id=clamp((y-54)*50,0,303),i=Math.floor(id),weight=id-i;
  const l=bands[i],h=bands[i+1];
  const rx=l[1]+weight*(h[1]-l[1]),rz=l[2]+weight*(h[2]-l[2]),z=l[3]+weight*(h[3]-l[3]);
  // Shape the underlying bone as well as the soft tissue. In particular
  // turn the socket inward under the arch, rather than laying a single
  // dark ridge over the entire width of the face.
  const t=Math.abs(a);
  const hollow=gauss((t-.489)/.414)*gauss((y-57.33-.17*(t-.43))/.254);
  const temple=gauss((t-1.076)/.42)*gauss((y-57.86)/.47);
  const cheek=gauss((t-.912)/.35)*gauss((y-56.886)/.4);
  const jaw=gauss((t-.74)/.27)*gauss((y-55.76)/.47);
  const crown=gauss((t-.351)/.39)*gauss((y-58.594)/.895);
  const dr=offset-.137*hollow-.096*temple+.092*cheek-.071*jaw+.048*crown;
  return [(rx+dr)*Math.sin(a),y,z+(rz+dr)*Math.cos(a)];
}
const border=0x48161a,ivory=0xd6a38a,marrow=0xb57764;
function brow(t,y){
  const shelf=57.405+.282*Math.sin(Math.min(2.91,t*1.97));
  const x=clamp((t-.751)/.584,0,1);
  const shape=(1-x*x*(3-2*x))*(.136+.109*gauss((t-.452)/.382));
  return shape*gauss((y-shelf)/(y>shelf?.51-.112*t:.141));
}
export function sculptHead({loft,oval,bundle,stroke,patch}){
  const B=3;
  // A single nasal surface shares the bone contour at both sides. The
  // lower edge turns back around the two alar cartilages at the tip.
  const bridge=[
    [56.155,.108,.0,0],[56.274,.173,.083,.018],
    [56.335,.196,.215,.122],[56.404,.209,.313,.224],
    [56.481,.192,.384,.177],[56.602,.158,.349,.059],
    [56.81,.129,.272,.009],[57.048,.126,.204,0],
    [57.208,.135,.181,0],[57.355,.144,.105,0],
    [57.522,.148,.054,0],[57.674,.151,.023,0],[57.775,.149,0,0]
  ];
  function nasalRise(t,v,raised,ala){
    const arc=Math.abs(t);
    const ridge=raised*gauss(t/(.476+.065*gauss(v-4)));
    const wing=ala*gauss((arc-.665)/.279);
    const notch=gauss((arc-.465)/.18)*gauss((v-2.46)/.635);
    const wide=Math.max(0,Math.min(1,(1.23-arc)/.42));
    return (ridge+wing-.057*notch)*wide*wide*(3-2*wide);
  }
  function nasal(t,v,offset=0){
    const [y,width,raised,ala]=spline(bridge,v/12),angle=width*t;
    return at(angle,y,brow(Math.abs(angle),y)+nasalRise(t,v,raised,ala)+offset);
  }
  // Join the brow and nose at shared vertices. Pack more columns in
  // the bridge and more rings around the nostrils and orbital shelf.
  const heights=[54.16,54.47,54.93,55.47,55.99,...bridge.map(s=>s[0]),
    58.014,58.31,58.72,59.19,59.55,59.86,60];
  const steps=(heights.length-1)*4;
  const rows=Array.from({length:steps+1},(_,i)=>{
    const f=i/4,k=Math.min(heights.length-2,Math.floor(f));
    if(f>=5&&f<=17)return [...spline(bridge,(f-5)/12),f-5];
    return [heights[k]+(heights[k+1]-heights[k])*(f-k),1,0,0,-1];
  });
  patch(B,0xcda28a,3,168,steps,(u,v)=>{
    const [y,width,raised,ala,section]=rows[Math.round(v*steps)];
    const t=(u-.5)*168;
    const a=Math.sign(t)*(Math.abs(t)<23?Math.abs(t)*.012:.276+(Math.abs(t)-23)*(Math.PI-.276)/61);
    const nose=section>=0&&Math.abs(a)<.28?nasalRise(a/width,section,raised,ala):0;
    return at(a,y,brow(Math.abs(a),y)+nose);
  },true,1);
  // A raised edge and a darker tissue rim around each inset. Surface
  // normals face outwards on both sides including at the cheekbone.
  function inset(sign,shade,rows,tag=2,width=16){
    const draw=(color,mat,pad,base,bump,detail)=>{
      patch(B,color,mat,width,3*(rows.length-1),(u,v)=>{
        const [y,inner,outer,h]=spline(rows,v);
        const t=sign>0?u:1-u;
        const theta=sign*(inner-pad+(outer-inner+2*pad)*t);
        const rr=Math.pow(Math.max(0,Math.sin(u*Math.PI)*Math.sin(v*Math.PI)),.58);
        return at(theta,y,base+bump*h*rr);
      },false,detail);
    };
    draw(border,0,.016,.023,0,0);
    draw(shade,1,0,.031,1,tag);
  }
  const strokeArc=(sign,tint,rows,axis=[0,0,1])=>
    stroke(B,tint,rows.map(([a,y,r,off])=>[...at(sign*a,y,off),r]),axis);
  // A ridge returns to the skull on both sides. Its underside can
  // project sharply over an eye while the top blends into the brow.
  function ridge(sign,tint,rows,base=-.016,mat=0,tag=0){
    patch(B,tint,mat,Math.max(15,4*(rows.length-1)),9,(u,v)=>{
      const [a,y,below,above,raised]=spline(rows,sign>0?u:1-u);
      const t=v<1/3?v*3:1.5*(1-v);
      const h=v<1/3?below*(v*3-1):above*(v*1.5-.5);
      const r=raised*Math.max(0,t)*(2-t);
      return at(sign*a,y+h,base+r);
    },false,tag);
  }
  // Lower jaw. A narrow gingival border surrounds two continuous arched
  // rows of individually bevelled teeth with a shallow bite line.
  function mouth(a,b,offset,half,base,paint,detail=0){
    patch(B,paint,0,36,6,(u,v)=>{
      const theta=a+(b-a)*u,t=Math.min(1,Math.abs(theta)/.826);
      const height=half*Math.pow(Math.max(.0001,Math.sin(u*Math.PI)),.32);
      const y=base-.122*t*t+height*(v*2-1);
      return at(theta,y,offset+.039*Math.sin(Math.PI*u));
    },false,detail);
  }
  mouth(-.902,.902,.04,.328,55.582,0x692d28);
  mouth(-.872,.872,.07,.271,55.577,0x231115);
  function tooth(a,b,top,row){
    const mid=Math.abs(.5*(a+b));
    const canine=Math.exp(-((mid-.477)**2)/.0046);
    const shade=row?(top?0xb09e87:0x958373):(top?0xc6b69b:0xb3a18a);
    const incisor=1-clamp((mid-.058)/.18,0,1);
    const tilt=.006*Math.sin(mid*24.64)+.003*Math.sin((a+b)*22.2);
    const ht=(row?.151:.204-.06*mid+.038*canine+.016*incisor+tilt)*(top?1:.86);
    patch(B,shade,2,8,6,(u,v)=>{
      const edge=Math.abs(v-.5)*2;
      const curve=top?v:1-v;
      const taper=.019+.091*curve+.047*canine;
      const theta=a+(b-a)*(.5+(u-.5)*(.998-taper*edge**5)+tilt*1.64*(curve-.5));
      const around=row?55.446+.151*(Math.abs(theta)-.823):55.565-.12*(theta/.826)**2;
      const z=(row?.118+.014*clamp((Math.abs(theta)-.823)/.186,0,1):.118)+
        (top?.033:.001)+.014*(1-(2*u-1)**6)+.012*Math.sin(v*Math.PI)+tilt*.51;
      const y=around+(top?1:-1)*(.0013+tilt*(u-.5)+ht*curve*(1-.114*Math.pow(Math.abs(2*u-1),5))-
        .016*canine*(1-curve)*(1-(2*u-1)**2)+.004*(2*u-1)**6);
      return at(theta,y,z);
    },false,top?5:7);
  }
  const count=18;
  for(const upper of [true,false])for(let i=0;i<count;i++){
    const arc=t=>.823*(t+(upper?.014:-.011)*Math.sin(2*Math.PI*t)+.039*Math.sin(Math.PI*t));
    const a=arc(-1+2*i/count),b=arc(-1+2*(i+1)/count);
    tooth(a,b,upper,false);
  }
  inset(1,0x912b2b,[[54.245,-.144,.144,.03],[54.349,-.562,.562,.13],
    [54.57,-.782,.782,.15],[54.825,-.647,.647,.109],[54.95,-.28,.28,.07]],2,23);
  for(const sign of sides){
    const side=[sign,0,.21];
    const pts=rows=>rows.map(([x,...tail])=>[x*sign,...tail]);
    // Temporal muscle, ear and the rear fan across the occipital plate.
    inset(sign,0xb5362b,[[57.788,1.04,1.365,.038],[57.984,.881,1.561,.077],
      [58.363,.817,1.697,.118],[58.956,.916,1.704,.094],[59.348,1.165,1.612,.039]],3);
    inset(sign,0x9b2a27,[[55.203,2.135,2.704,.061],[55.858,2.031,2.893,.099],
      [57.455,1.939,3.041,.178],[58.433,1.934,3.015,.128],[59.356,2.217,2.909,.05],
      [59.802,2.486,2.697,.023]],2);
    strokeArc(sign,marrow,[[2.96,55.78,.067,.048],[3.076,57.93,.038,.047],
      [3.03,59.17,.035,.025],[2.89,59.75,.01,.025]],[0,0,-1]);
    oval(B,marrow,0,[1.747*sign,56.914,.48],[.254,.722,.42],-.095*sign,18);
    oval(B,0x642727,0,[1.897*sign,56.973,.515],[.122,.482,.259],-.108*sign,15);
    stroke(B,0xd4957d,pts([[1.979,56.539,.58,.076],[1.991,56.9,.76,.068],
      [1.947,57.29,.605,.061],[1.899,57.366,.34,.056],[1.943,57.03,.205,.046]]),side);
    oval(B,0x9d594f,0,[1.954*sign,56.727,.511],[.09,.19,.139],.05*sign,13);
    // Side windows stop at the mandibular bar and expose the molars.
    inset(sign,0x922428,[[55.118,.989,1.336,.036],[55.305,.939,1.421,.075],
      [55.927,.918,1.39,.095],[56.502,1.064,1.366,.1],[57.244,1.176,1.343,.048]],2);
    ridge(sign,0x271116,[[.672,55.49,.08,.076,.041],[.764,55.46,.143,.147,.064],
      [.852,55.431,.176,.173,.066],[.944,55.426,.194,.182,.064],[1.046,55.442,.235,.203,.091],
      [1.211,55.464,.238,.205,.106],[1.368,55.498,.213,.204,.093],
      [1.439,55.514,.096,.102,.016]],.043);
    const rim=[.823,.899,.979,1.062,1.148,1.235,1.32,1.411];
    for(let i=0;i<rim.length-1;i++){
      const a=rim[i],b=rim[i+1];
      const l=sign===1?a:-b,r=sign===1?b:-a;
      tooth(l,r,true,true);tooth(l,r,false,true);
    }
    ridge(sign,ivory,[[0,55.122,.21,.117,.141],[.401,55.077,.217,.102,.153],
      [.717,54.98,.17,.089,.133],[.993,54.936,.137,.072,.139],[1.292,54.997,.126,.082,.121],
      [1.54,55.321,.123,.119,.078],[1.641,55.704,.063,.082,.014]]);
    inset(sign,0x992921,[[56.204,.325,.499,.017],[56.289,.228,.68,.063],
      [56.59,.132,.824,.112],[56.977,.134,.966,.131],[57.263,.167,1.01,.082],
      [57.371,.323,.881,.051]],2);
    ridge(sign,ivory,[[.091,56.448,.039,.032,.061],[.216,56.204,.074,.055,.066],
      [.453,56.117,.069,.06,.067],[.707,56.277,.124,.06,.093],[.925,56.687,.13,.074,.115],
      [1.059,57.014,.173,.109,.137],[1.218,57.477,.148,.11,.163],[1.326,57.621,.077,.077,.009]]);
    strokeArc(sign,0x92534c,[[.754,55.922,.012,.029],[.868,56.263,.026,.039],
       [1.017,56.688,.01,.03]],side);
    // The eyelids converge before the cheek arch. The rear corners return
    // to the bone so an oblique view never shows a visor-like end cap.
    ridge(sign,0x421c20,[[.036,57.331,.036,.031,.0],[.138,57.248,.122,.196,.066],
      [.336,57.296,.207,.253,.084],[.55,57.34,.244,.27,.071],
      [.736,57.417,.196,.224,.065],[.862,57.469,.137,.16,.04],
      [.992,57.571,.052,.088,.023],[1.04,57.615,.012,.012,-.011]],.019,0,4);
    ridge(sign,0x181117,[[.094,57.269,.018,.044,.016],[.205,57.262,.115,.155,.069],
      [.384,57.304,.133,.184,.083],[.544,57.345,.144,.169,.079],
      [.743,57.414,.099,.133,.058],[.868,57.502,.028,.048,.014]],.064,0,4);
    const eyeA=.371;
    const surface=(t,v,back=0)=>{
      const span=Math.pow(Math.max(.0001,Math.sin(Math.PI*t)),.769);
      const theta=.201+.409*t;
      const y=57.265+.116*t+span*(v>.5?.072:.048)*(v*2-1);
      const depth=.123+.084*span*(1-.325*(2*v-1)**2)+back;
      return at(sign*theta,y,depth);
    };
    patch(B,0x84695c,0,22,8,(u,v)=>surface(sign===1?u:1-u,v),false,9);
    const irisY=57.328;
    // Iris, pupil and reflection move together around the curved eye.
    oval(B,0x392322,0,at(sign*eyeA,irisY,.208),[.069,.062,.032],.067*sign,20,8);
    oval(B,0x714f30,0,at(sign*(eyeA-.003),irisY,.226),[.054,.051,.025],.08*sign,20,8);
    oval(B,0x0e0a0e,0,at(sign*(eyeA-.004),irisY,.244),[.038,.041,.013],0,16,8);
    oval(B,0xffdeb2,0,at(sign*(eyeA-.004)-.009,irisY+.023,.254),[.015,.014,.01],0,12,6);
    for(const top of [true,false]){
      patch(B,top?0x2b1418:0x421a1c,0,24,5,(u,v)=>{
        const t=sign===1?u:1-u;
        const span=Math.max(.001,Math.sin(Math.PI*t));
        const f=top?v:1-v;
        const point=surface(t,+top,.015+.021*Math.sin(Math.PI*f)-.062*f*f);
        point[1]+=(top?1:-1)*span*(f*(top?.104:.068)-.008);
        return point;
      },false,4);
    }
    // Brow rim, lower orbital fold, and the sharp edge from nose to cheek.
    ridge(sign,0x663234,[[.064,57.373,.033,.049,.081],[.206,57.411,.068,.095,.155],
      [.402,57.503,.063,.086,.175],[.623,57.568,.069,.091,.174],
      [.808,57.601,.048,.08,.142],[.976,57.63,.01,.021,.052]],.011,0,4);
    ridge(sign,0x602323,[[.241,57.117,.009,.017,.008],[.439,57.085,.029,.048,.042],
      [.634,57.134,.051,.036,.04],[.815,57.215,.043,.031,.024],[.94,57.367,.015,.016,.006]],.036);
  }
  for(const s of sides){
    patch(B,0x321b1c,0,16,6,(u,v)=>{
      const t=s>0?u:1-u;
      const h=Math.pow(Math.max(.001,Math.sin(t*Math.PI)),.62);
      return nasal(s*(.269+t*.494),2.18+.505*t+(v-.5)*1.19*h,.017);
    },false,11);
  }
}

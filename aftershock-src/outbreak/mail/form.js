import {boxSides,cabinet} from "./bank.js";
import {Vector3,Color} from "../cast/joints.js";

const pale=[253,10],metal=[256,273];
const quad=[0,1,2,0,2,3];

// Stream triangles into the existing opaque mesh. Hard folds use one
// normal per face. The two paper prints and the rolled brass share smooth
// normals at their seams, without a second copy of the whole cabinet.
export function letter(m){
  const dye=new Color(),flat=new Vector3(),origin=new Vector3(),edge=new Vector3();
  function emit(p,n,uv,r,g,b){
    m.vertex(p[0]/5,p[1]/5,p[2]/5,r,g,b,uv[0]/512,1-uv[1]/512,
      n.x,n.y,n.z,p[3]??0,p[4]??0);
  }
  function face(points,pixels,tint=0xffffff,steel=false,light=null,axes=null){
    if(!axes){
      origin.fromArray(points[0]);
      flat.fromArray(points[1]).sub(origin).cross(edge.fromArray(points[2]).sub(origin)).normalize();
    }
    dye.setHex(tint);
    for(let j=2;j<points.length;j++)for(let k=0;k<3;k++){
      const i=k===0?0:j+k-2,shade=light?.[i]??1;
      emit(points[i],axes?.[i]??flat,pixels?.[i]??(steel?metal:pale),
        dye.r*shade,dye.g*shade,dye.b*shade);
    }
  }
  // Sample the curl once per grid point. Its two tangents give a
  // continuous surface across all 32 quads, even at the turned corner.
  const front=[],back=[];
  for(let j=0;j<=4;j++)for(let i=0;i<=8;i++){
    const u=i/8,v=j/4,x=u-.5,y=-.045-.259*v+.026*x;
    const z=.03*v*v+.021*x*x-.039*v*u**6;
    const du=.042*x-.234*v*u**5,dv=.06*v-.039*u**6;
    const normal=new Vector3(-.259*du-.026*dv,.436*dv,.436*.259).normalize();
    const width=x*2,lift=Math.min(1,Math.max(0,(-y-.057)/.25));
    const dy=.004*width*width*lift*lift,dz=(.014+.01*width)*lift*lift+.006*width**3*v;
    // A narrow pressure shadow falls under the jaw. Leave the stamp,
    // the wax and the outer airmail stripes at their printed brightness.
    const shade=1-(1-v)**6*Math.max(0,1-5*Math.abs(x))*.32;
    front.push({p:[.436*x,y,z+.003,dy,dz],n:normal,uv:[2+508*u,2+252*v],shade});
    back.push({p:[.436*x,y,z-.003,dy,dz],n:normal.clone().negate(),uv:[510-508*u,258+252*v],shade});
  }
  function print(side,a,b,c,d){
    const corners=[side[a],side[b],side[c],side[d]];
    for(const k of quad){
      const {p,n,uv,shade}=corners[k];
      emit(p,n,uv,shade,shade,shade);
    }
  }
  function rim(a,b){
    face([front[a].p,front[b].p,back[b].p,back[a].p],null,0xf1bdab,false,[1,.98,.68,.73]);
  }
  for(let j=0;j<4;j++)for(let i=0;i<8;i++){
    const a=j*9+i,b=a+1,c=b+9,d=a+9;
    print(front,d,c,b,a);print(back,a,b,c,d);
    if(j===0)rim(a,b);
    if(i===7)rim(b,c);
    if(j===3)rim(c,d);
    if(i===0)rim(d,a);
  }
  function block(y,z,w,h,d,ink,steel=false){
    const points=Array.from({length:8},(_,k)=>[(k&1?.5:-.5)*w,y+(k&2?.5:-.5)*h,z+(k&4?.5:-.5)*d]);
    for(const order of boxSides)
      face(order.map(i=>points[i]),null,ink,steel);
  }
  // Enamel flag staff, brass spring jaw and folded back pressure plate.
  block(-.285,-.033,.026,.528,.018,0xaaa9a9,true);
  block(-.288,-.042,.021,.515,.004,0xe1ddcf,true);
  // The flanged socket sits over the hole in the rain hood. A band
  // of rose enamel still shows when the paper turns edge-on.
  block(-.49,-.033,.114,.08,.088,0xbbbbb3,true);
  block(-.45,-.033,.121,.011,.092,0x8d8982);
  block(-.435,-.033,.071,.023,.061,0x4a4b49);
  block(-.406,-.033,.046,.038,.039,0xca3b53);
  block(-.385,-.033,.047,.005,.04,0xc8a271);
  // Rolled hinge and turned pin, with a burnished lip on the front jaw.
  const radial=Array.from({length:10},(_,i)=>new Vector3(0,Math.cos(i*Math.PI/5),Math.sin(i*Math.PI/5)));
  function roll(y,z,w,r){
    const ring=x=>radial.map(n=>[x,y+r*n.y,z+r*n.z]);
    const left=ring(-w/2),right=ring(w/2);
    face(left.slice().reverse(),null,0x9b774f);face(right,null,0xe7bc77);
    for(let i=0;i<10;i++){
      const j=(i+1)%10;
      face([left[i],left[j],right[j],right[i]],null,i===1?0xffdfa5:0x9e713a,
        false,null,[radial[i],radial[j],radial[j],radial[i]]);
    }
  }
  roll(-.032,.009,.097,.014);
  roll(-.032,.009,.104,.006);
  block(-.053,-.019,.075,.063,.027,0x725234);
  block(-.035,-.006,.082,.026,.031,0xbc8851);
  block(-.058,.011,.077,.038,.012,0xad7844);
  roll(-.076,.012,.084,.006);
  block(-.019,0,.055,.038,.013,0xc79a59);
  block(-.013,.007,.035,.009,.002,0xaa916a,true);
  block(-.002,0,.063,.007,.016,0xffdd9a);
  cabinet(face);
}

// A folded dart in the wind between the two signs. One unlit draw,
// including the pink wing tips and the shadow down the central fold.
export function dart(m){
  const dye=new Color();
  function face(tint,a,b,c){
    dye.setHex(tint);
    for(const p of [a,b,c]){
      const light=p===nose?1:p===keel?.52:p===b?.77:.98;
      m.vertex(p[0]/2,p[1]/2,p[2]/2,dye.r*light,dye.g*light,dye.b*light,0,0,0,1,0,0,0);
    }
  }
  const nose=[0,0,-.62],keel=[0,-.19,.44];
  for(const s of [-1,1]){
    const fold=[s*.075,0,.38],wing=[s*.51,.13,.45],stripe=[s*.39,.094,.43];
    face(s<0?0xde407b:0x8a264f,nose,fold,keel);
    face(s<0?0xffd6d4:0xfff8db,nose,fold,stripe);
    face(0xff699f,nose,stripe,wing);
  }
}

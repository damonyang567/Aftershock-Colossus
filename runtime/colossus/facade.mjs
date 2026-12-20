// Burst detail is visual. Sample only wall and glazing spans removed by
// the current pressure band. Multi-pane Parts can have empty centroids.
import {S} from '../../aftershock-src/solid/runs.js';
import {ease,clamp} from './rig.mjs';
export const PANEL_LIFE=42;
export function selectPanel(out,band,limit,kind,id,runs,unit=1){
  const metres=S/unit;
  const glass=kind==='glass'||kind==='sash';
  if(limit<50||(!glass&&kind!=='wall')||!runs?.length)return;
  const slot=+glass;
  let score=Math.imul((id+39)^band.seed,0x45d9f3b);
  score=Math.imul(score^(score>>>16),0x45d9f3b);
  const rank=(score^(score>>>16))>>>0;
  if(out[slot]&&rank<=out[slot].rank)return;
  // One sample per material per tick. Walk a short deterministic subset
  // if a multipart frame has not yet been reached on the far side.
  for(let k=0;k<Math.min(8,runs.length);k++){
    const a=runs[(rank+k)%runs.length];
    const x=(a[0]+a[3])*.5*metres,y=(a[1]+a[4])*.5*metres,z=(a[2]+a[5])*.5*metres;
    const u=x-band.x,v=z-band.z,h=y-band.y;
    const r2=u*u+v*v;
    if(r2<900||y<1.2||r2+h*h>limit*limit)continue;
    const inv=1/Math.sqrt(r2);
    const width=clamp(Math.max(a[3]-a[0],a[5]-a[2])*metres,.2,12);
    out[slot]={id,rank,x,y,z,glass,u:u*inv,v:v*inv,width,fall:Math.min(.7,h/limit)};
    return;
  }
}
const chalk=[.797,.709,.615],glassDust=[.821,.906,1.05];
const masonry=[.465,.356,.291],splinter=[1.75,1.96,2.18];
export function panelTrails(fx,randoms,emit){
  if(!fx?.panels?.length)return;
  const n=randoms.length;
  for(const source of fx.panels){
    const age=fx.tick-source.t;
    if(age<0||age>=PANEL_LIFE)continue;
    const {u,v,glass,width,x,y,z,fall}=source;
    const t=age/60,phase=age/PANEL_LIFE;
    const [a,b,c]=randoms[source.id%n];
    const fade=ease(phase/.09)*(1-ease((phase-.32)/.68));
    const speed=(glass?28:16)*(1+.54*b);
    const dx=(1-Math.exp(-2.47*t))*speed*.46;
    const dy=t*(3.85+3.44*c+fall*speed*.5);
    const radius=(glass?1.87:2.15)+.156*width+t*(3.55+1.62*a);
    // The lower puff remains near its actual opening as the rest pulls
    // out along the propagation vector. Use the same depth as the city.
    emit(x+u*dx*.55,y+dy*.42,z+v*dx*.55,radius,
      glass?glassDust:chalk,(glass?.448:.562)*fade,t,1.39,.66+.57*c,37*a);
    if(phase>.87)continue;
    for(let i=0;i<3;i++){
      const [q,j,m,r]=randoms[(source.id+37*i+21)%n];
      const reach=dx*(1.1+1.41*q),side=(r-.5)*(width*.33+9*t);
      const X=x+u*reach+v*side,Z=z+v*reach-u*side;
      const Y=y+dy+t*(10*j-3)-4.9*t*t;
      if(Y<.15)continue;
      const glint=glass?.31+.69*Math.sin(m*8+t*12)**4:.97;
      const alpha=(1-ease((phase-.29)/.58))*glint;
      emit(X,Y,Z,(.269+.529*m)*(glass?.86:1),glass?splinter:masonry,
        alpha,t,2.45,.78+.45*j,35*j);
    }
  }
}

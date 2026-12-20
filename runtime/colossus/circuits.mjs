// A compact ownership table for lit windows. A 20 x 30 cell index rejects
// distant blocks. Test the actual slab rectangle before dimming any light.
// Three one-based, eight-bit frame IDs form one exact 24-bit integer.
// Two of those per cell cover six buildings without NaN bit patterns.
const W=20,H=30,LIMIT=255;
export const CELL_WORDS=2*W*H;
export const BASE_LOAD=CELL_WORDS+4*256;
export const CIRCUIT_FLOATS=BASE_LOAD+256;
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const xcell=(p,x)=>clamp(Math.floor((x/p.width+.5)*W),0,W-1);
const zcell=(p,z)=>clamp(Math.floor((z/p.depth+.5)*H),0,H-1);
export function wiring(p,b){
  const a=new Float32Array(CIRCUIT_FLOATS),sizes=new Uint8Array(W*H);
  if(b.length%6||b.length/6>LIMIT)return null;
  for(let n=0;n<b.length;n+=6){
    const id=1+n/6;
    const l=b[n]-.01,r=b[n+2]+.01,t=b[n+1]-.01,d=b[n+3]+.01;
    if(!Number.isFinite(l+r+t+d)||r<=l||d<=t)continue;
    a.set([l,t,r,d],CELL_WORDS+4*id);
    for(let j=zcell(p,t);j<=zcell(p,d);j++)for(let i=xcell(p,l);i<=xcell(p,r);i++){
      const c=i+W*j,k=sizes[c]++;
      // Unknown future districts fall back to normal window lighting.
      if(k>=6)return null;
      a[2*c+(k>=3?1:0)]+=id<<(8*(k%3));
    }
  }
  return a;
}

// The atlas reports *lost supported volume*, not blast radius. Each
// building's simulated circuits have different trip levels. Fading is
// driven by the solver clock, including pause and slow motion.
export class Circuits{
  clear(){this.array=null;this.version=-1;this.plan=null;this.tick=-1;this.goal=null;this.size=0;}
  constructor(){this.clear();}
  update(p,town,tick){
    const b=town?.blocks;
    if(!b||!p||!Number.isFinite(tick)){this.clear();return null;}
    if(this.plan!==p||this.size!==b.length||this.tick>tick||this.version>town.version){
      this.clear();this.plan=p;this.size=b.length;this.array=wiring(p,b);
      this.goal=new Float32Array(256);this.tick=tick;this.version=-1;
    }
    const a=this.array;
    if(!a)return null;
    const before=this.version;
    if(before!==town.version){
      for(let i=0;i<b.length;i+=6){
        const v=b[i+5];
        this.goal[i/6+1]=Number.isFinite(v)?clamp((v-.012)/.225,0,1):0;
      }
      this.version=town.version;
    }
    const dt=tick-this.tick;this.tick=tick;
    const blend=before<0?1:1-Math.exp(-dt/9);
    let active=false;
    for(let n=1;n<=b.length/6;n++){
      const id=BASE_LOAD+n,goal=this.goal[n];
      const d=goal-a[id];
      a[id]=Math.abs(d)<.0001?goal:a[id]+blend*d;
      if(a[id]>.001)active=true;
    }
    return active?a:null;
  }
}

// Material inputs remain untouched. This value affects only the added
// office layer on intact, upright, occupied windows after nightfall.
export const powerAt=/* wgsl */`
  var interruption=0.;
  if(dynLights.track.y>.5){
    let cell=vec2u(clamp(floor((c.at.xz/(dynLights.district.xy*3.)+.5)*vec2f(20.,30.)),vec2f(0.),vec2f(19.,29.)));
    let k=cell.x+20u*cell.y;
    let ids=dynLights.feeds[k/2u];
    let rows=vec2u(select(ids.xy,ids.zw,(k&1u)==1u));
    for(var i=0u;i<6u;i++){
      let id=(rows[i/3u]>>(8u*(i%3u)))&255u;
      if(id==0u){break;}
      let a=dynLights.lots[id];
      if(all(c.at.xz>=a.xy)&&all(c.at.xz<=a.zw)){
        let loss=dynLights.losses[id/4u][id%4u];
        // Stagger nearby floors among separate circuits. A common load
        // drop is a gentle dimming, never a screen-wide flash.
        let tier=floor(floorCentre*.285);
        let circuit=fract(.381966*tier+cityFxHash(vec2f(f32(id)+9.6,11.3)));
        let cutoff=.018+.698*circuit+.114*band;
        let trip=smoothstep(cutoff,cutoff+.165,loss);
        interruption=mix(.205*smoothstep(.03,.41,loss),1.,trip);
        break;
      }
    }
  }
`;

// Leaf blades and flower spathes grow on an actual stem. The root of
// a leaf is local to its cuttable stalk, including when the stalk falls.
// A folded blade has two banks with different inclinations. Its upper
// and lower skins meet on the very same margin, with opposed normals.
function blade(out,a,x,y,z,reach,lift,bow,width,swatch,fold,wind){
 const {points,faces}=out,c=Math.cos(a),s=Math.sin(a);
 const tint=0x650+swatch,m=swatch>=5?38:14;
 const n=width>.062?6:4;
 let last;
 for(let i=0;i<=n;i++){
  const t=i/n,wave=4*t*(1-t),w=width*(.032+wave*(.726+.531*t));
  const h=y+lift*t+bow*wave,r=reach*(.749+.251*t)*t;
  const dh=lift+4*bow*(1-2*t),dr=reach*(.749+.502*t);
  const side=wind*t*t,j=points.length;
  const tilt=.41*Math.sin(3.9*t+a)+wind;
  for(const bank of [-1,1]){
   const slope=fold*bank+tilt;
   const u=dh-slope*2*wind*t;
   const nx=-u*c+dr*s*slope,nz=-u*s-dr*c*slope;
   const k=127/Math.hypot(nx,dr,nz);
   for(const b of bank<0?[-1,0]:[0,1]){
    const offset=b*w;
    const px=x+c*r-s*(offset+side),pz=z+s*r+c*(offset+side),py=h+slope*offset;
    const X=Math.round(k*nx),Y=Math.round(k*dr),Z=Math.round(k*nz);
    points.push([px,py,pz,X,Y,Z],[px,py,pz,-X,-Y,-Z]);
   }
  }
  if(i)for(const k of [0,4]){
   const l=last+k,v=j+k;
   faces.push([l,l+2,v+2,v,m,tint],[l+1,v+1,v+3,l+3,m,tint]);
  }
  last=j;
 }
}
// Leaves below the papery bracts. One curls down towards the outside
// of the planter, the smaller leaf catches the light below the blossom.
export function floweringSprig(out,phase){
 blade(out,phase+.73,0,-.179,0,.232,.018,.061,.057,1,.312,.024);
 blade(out,phase+3.62,0,-.113,0,.167,.046,.04,.045,3,.284,-.021);
}
// Heliconia with low arching paddles, a folded new leaf and a spray
// of scarlet and gold spathes. Keep the desk arrangement below the sign.
export function heliconia(out,h,turn,desk=false){
 const n=desk?9:14;
 for(let i=0;i<n;i++){
  const t=(i+.5)/n,a=i*2.39996323+1.59*turn;
  const w=h*(.078+.025*Math.sin(a*1.63));
  const y=h*(.116+.287*t);
  const lift=h*(.381*t+.106*Math.cos(a)-.033);
  const reach=h*(.54-.294*t+.083*Math.sin(1.35*a));
  blade(out,a,0,y,0,reach,lift,h*(.122+.114*(1-t)),w,(i+4)%5,.413+.185*t,.092*h*Math.cos(a));
 }
 const a=turn*1.693;
 blade(out,a,0,h*.379,0,.193*h,.635*h,.104*h,.041*h,3,.857,.047*h);
 // Two scarlet boat-shaped bracts and one tall gold sepal per stem.
 // The lower end of each stem starts in the same bunch of broad leaves.
 for(let i=0;i<(desk?2:3);i++){
  const b=i*2.354+turn*1.355,c=Math.cos(b),s=Math.sin(b);
  const u=(.269+.066*Math.sin(b))*h,y=(.921-.109*i)*h;
  const x=u*c,z=u*s,r=.153*h;
  blade(out,b,0,h*.174,0,u,y-h*.174,.091*h,.012*h,2,.25,0);
  blade(out,b,x,y,z,r,.038*h,-.013*h,.028*h,5,.74,.021*h);
  blade(out,b+2.7,x,y,z,r*.61,.052*h,-.012*h,.023*h,6,.49,.01*h);
  blade(out,b+.23,x,y,z,r*.42,.116*h,.012*h,.016*h,7,.7,-.012*h);
 }
 return out;
}

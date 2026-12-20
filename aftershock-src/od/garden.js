// The raised cabanas line the link from the glass house to the lido. The
// centre promenade, outboard paths and the suite stairs stay clear.
const PI=Math.PI, sin=Math.sin, cos=Math.cos
const leaves=['#235123:6','#376b29:6','#527f2c:6','#69972b:6','#82ae32:6','#a2c640:6']
// Tints in this range transmit sunlight through the hibiscus material.
const flowers=['#ff731b:10','#ff5120:10','#ff9909:10','#ffb41a:10']

// Open sides at buried joints. Only add the upward face if it will be seen.
function border(g,x,z,y,Y,w,d,W,D,m,cap=false,yaw=0) {
  const u=cos(yaw),v=sin(yaw)
  const p=(i,j)=>{
    const a=(i&2?1:-1)*(j?W:w),b=(i===1||i===2?1:-1)*(j?D:d)
    return [x+u*a+v*b,j?Y:y,z+u*b-v*a]
  }
  for(let i=0;i<4;i++){
    const k=(i+1)%4
    g.quad(p(i,0),p(k,0),p(k,1),p(i,1),m)
  }
  if(cap)g.quad(p(0,1),p(1,1),p(2,1),p(3,1),m)
}
function stem(g,x,z,y,Y,r,R,n,m,cap=false) {
  const at=(i,h)=>{
    const a=i*2*PI/n,b=h?R:r
    return [x+cos(a)*b,h?Y:y,z+sin(a)*b,cos(a),(r-R)/(Y-y),sin(a)]
  }
  for(let i=0;i<n;i++){
    g.quad(at(i,0),at(i+1,0),at(i+1,1),at(i,1),m)
    if(cap&&i>0&&i<n-1)g.tri(at(0,1),at(i,1),at(i+1,1),m)
  }
}
function planter(g,x,z,phase) {
  border(g,x,z,44,44.098,.444,.704,.47,.73,'#714531:4')
  border(g,x,z,44.098,44.752,.47,.73,.585,.85,'#fffcf3:9')
  border(g,x,z,44.752,44.799,.588,.853,.596,.86,'brass',true)
  g.quad([x-.553,44.801,z-.818],[x+.553,44.801,z-.818],
    [x+.553,44.801,z+.818],[x-.553,44.801,z+.818],'#38281f:0')
  g.solid(x,44.39,z,1.17,.78,1.7,11,'Garden planter')
  // A collar of ferns cascades over the rim. Upright heliconia leaves
  // emerge from two off-centre clumps, folded along a continuous midrib.
  g.tag(30)
  for(let j=0;j<23;j++) {
    const a=phase+2.399963*j,u=cos(a),v=sin(a)
    const high=j<8,reach=.77+.15*sin(1.74*j+phase)
    const x0=x+(high?.09:.24)*u,z0=z+(high?(j%2?.33:-.31):.48*v)
    // A folded tip reaches the outside of the pot before drooping.
    const norm=1/Math.max(Math.abs(u),Math.abs(v))
    const dx=u*(high?.78*reach:norm*(.72+.18*reach)-.24)
    const dz=v*(high?.78*reach:norm*(.98+.24*reach)-.48)
    const w=(high?.138:.157)+.062*cos(phase+j)**2
    const rise=high?.84+.70*sin(2.71*j+phase)**2:.21+.32*cos(3.75*j+phase)**2
    const spill=j>=8&&j<12
    const drop=high?.045+.41*cos(j+.11*phase)**2:spill?.14+.14*sin(j*3.16+phase):-.168+.212*cos(2.42*j+phase)**2
    const sweep=.123*cos(j*4.26+phase)
    const p=(t,b)=>{
      const bend=high?rise*(2*t-t*t)-drop*t*t:rise*4*t*(1-t)-drop*t
      const edge=(high?.065:.039)*b*b
      const side=w*b+sweep*t*t
      // Follow the actual curved midrib and the rolled margins. The outer
      // leaves travel farther down the long sides of a rectangular planter.
      const fold=2*(high?.065:.039)*b/w
      const riseRate=high?2*rise-2*(rise+drop)*t:4*rise*(1-2*t)-drop
      const dy=(riseRate+fold*(v*dx-u*dz+2*sweep*t))/(u*dx+v*dz)
      return [x0+dx*t+v*side,44.783+bend-edge,z0+dz*t-u*side,
        -u*dy+v*fold,1,-v*dy-u*fold]
    }
    const root=p(0,0),tip=p(1,0)
    const tone=(high?2:0)+Math.floor(1.5+1.4*sin(j*2.71+phase))
    const lobed=high||spill
    const mid=p(lobed?.385:.57,0),shoulder=lobed?p(.748,0):null
    for(const b of [-1,1]){
      const tint=leaves[tone+(b>0?1:0)]
      if(lobed){
        const l=p(.385,.86*b),r=p(.748,.92*b)
        g.tri(root,mid,l,tint)
        g.quad(l,mid,shoulder,r,tint)
        g.tri(r,shoulder,tip,tint)
      }else g.quad(mid,tip,p(.57,b),root,tint)
    }
  }
  // Outward-facing orange hibiscus clusters with cream-gold eyes.
  for(let i=0;i<4;i++){
    const a=phase+i*2.4,u=cos(a),v=sin(a)
    const ox=x+.433*u,oz=z+.644*v,h=45.54+.481*sin(phase+4.5*i)**2
    // The taper stays slender from every direction along the promenade.
    for(const [dx,dz] of [[u,v],[v,-u]]){
      g.quad([x-.014*dx,44.795,z+.44*v-.014*dz],[x+.014*dx,44.795,z+.44*v+.014*dz],
        [ox+.008*dx,h,oz+.008*dz],[ox-.008*dx,h,oz-.008*dz],'#396529:6')
    }
    const bloom=(b,r,lift)=>{
      const c=cos(b),s=sin(b),across=v*c-.413*u*s,along=-u*c-.413*v*s
      const curl=r>0?.53-1.26*r:0
      return [ox+r*across+.91*u*lift,h+.91*r*s+.413*lift,oz+r*along+.91*v*lift,
        .91*u-curl*across,.413-.91*s*curl,.91*v-curl*along]
    }
    const heart=bloom(0,0,0),scale=1+.11*sin(phase*2.7+i*3.65)
    for(let k=0;k<5;k++){
      const b=a+k*PI*.4
      const tint=flowers[(i+(k===2?1:0))%4]
      const flare=scale+.045*cos(k*2.4+a)
      const core=bloom(b,.042,.021)
      const l=bloom(b-.718,.095,.037),p=bloom(b-.36,.157*flare,.061)
      const r=bloom(b+.23,.166*flare,.073),q=bloom(b+.66,.103,.036)
      g.tri(heart,l,core,'#cc310b:10')
      g.tri(heart,core,q,'#b92408:10')
      g.quad(core,l,p,r,tint)
      g.tri(core,r,q,tint)
    }
    // Bury the base of the golden style in the red throat of the bloom.
    const eye=bloom(1.57,.009,.074)
    const base=[0,1,2].map(k=>bloom(a+k*2*PI/3,.024,.006))
    for(let k=0;k<3;k++)g.tri(base[k],base[(k+1)%3],eye,k===1?'#ffdf69:9':'#ffb326:9')
  }
  g.tag(0)
}
function cushion(g,x,z,s,m,lean) {
  // Rotate each pillow around its centre and loft the linen over the fill.
  const ring=[[-.69,-1],[.66,-1],[1,-.65],[1,.64],[.67,1],[-.69,1],[-1,.66],[-1,-.68]]
  const point=(i,back)=>{
    const [u,v]=ring[i%8],a=(u*cos(lean)-v*sin(lean))*.297,b=(v*cos(lean)+u*sin(lean))*.276
    return [x+s*((back?-.086:.058)-b*.41),44.848+b,z+a,
      s*(back?-.35:.37),v+.16,u]
  }
  const front=[x+s*.2,44.854,z,s,.27,0],rear=[x-s*.144,44.852,z,-s,-.27,0]
  for(let i=0;i<8;i++){
    const a=point(i,false),b=point(i+1,false),c=point(i+1,true),d=point(i,true)
    g.tri(a,b,front,m);g.quad(a,b,c,d,m);g.tri(c,d,rear,m)
  }
}
// The mattress sits on its wood substrate. Only the headrest needs
// a stitched rear panel, visible from the promenade.
function pad(g,x,z,s,back) {
  const kw=back?.358:1.185,kh=back?.109:.098,depth=back?.795:.8
  const end=back?.82:.93
  const shape=[[-end,-1],[end,-1],[1,-.91],[1,.91],[end,1],[-end,1],[-1,.91],[-1,-.91]]
  const p=(i,face)=>{
    const [u,v]=shape[i%8],a=u*kw,b=face?kh:-kh
    const nx=(Math.abs(u)>.99?1:.21)*u,ny=face?.81:-.39
    const nz=(Math.abs(v)>.99?1:.29)*v
    if(back)return [x+s*(-.82-.316*a+.949*b),44.8+.949*a+.316*b,z+depth*v,
      s*(-.316*nx+.949*ny),.949*nx+.316*ny,nz]
    return [x+a,44.49+b,z+depth*v,nx,ny,nz]
  }
  const front=back?[x-.692*s,44.842,z,s,.333,0]:[x,44.598,z,0,1,0]
  const rear=[x-.924*s,44.768,z,-s,-.333,0]
  for(let i=0;i<8;i++){
    const a=p(i,true),b=p(i+1,true),c=p(i+1,false),d=p(i,false)
    g.quad(a,b,c,d,'#e7d5b8:10')
    g.tri(a,b,front,'fabric')
    if(back)g.tri(d,c,rear,'#e7d5b8:10')
  }
}
function bed(g,x,z,s,colour,d) {
  border(g,x,z,44,44.26,1.026,.658,1.20,.815,'#633724:4')
  border(g,x,z,44.26,44.29,1.20,.815,1.226,.844,'brass')
  border(g,x,z,44.29,44.412,1.226,.844,1.226,.844,'#9f6337:4',true)
  pad(g,x,z,s,false)
  pad(g,x,z,s,true)
  cushion(g,x-.566*s,z-.34,s,d>0?colour:'#f8ebd1:10',-.183)
  cushion(g,x-.562*s,z+.34,s,d<0?colour:'#f8ebd1:10',.168)
  // The striped runner hangs just outside the seat at the deck-side edge.
  const hem=[-.289,-.23,-.197,.197,.23,.289]
  const strip=(k,j)=>{
    const inc=hem[k],w=j===0?-.789:j===1?.793:.85
    return [x+s*(.672+inc+.021*d*w),j===2?44.392+.022*cos(9*inc):44.600,z+w*d]
  }
  for(let j=0;j<2;j++)for(let k=0;k<5;k++)
    g.quad(strip(k,j),strip(k+1,j),strip(k+1,j+1),strip(k,j+1),k%2?'fabric':colour)
  g.solid(x,44.292,z,2.46,.584,1.68,9,'Daybed')
  g.solid(x-.82*s,44.865,z,.32,.558,1.59,9,'Headrest')
}
function mast(g,a,b,s,canvas){
  const top=canvas(a,b),H=top[1]-44
  const x=top[0],z=top[2],sx=s*a
  stem(g,x,z,44,top[1],.086,.068,5,'#a7683d:4')
  stem(g,x,z,top[1]-.071,top[1]+.08,.097,.09,5,'brass',true)
  border(g,x,z,44,44.20,.13,.13,.1,.1,'brass',true)
  g.solid(x,44+.5*H,z,.18,H,.18,11,'Canopy mast')
  // Gather the linen tight at the brass tie, with wind lifting the free
  // corners. The upper hem follows the sail's sloped edge into each post.
  const folds=(j,k)=>{
    const t=k/6
    // Use the actual hem chords so there are no gaps against the sky.
    const q=.385*t
    const lo=q<.02?0:q<.32?.02:.32,hi=q<.02?.02:q<.32?.32:.63
    const A=canvas(a,b*(1-lo)),B=canvas(a,b*(1-hi))
    const rim=A.map((r,i)=>r+(B[i]-r)*(q-lo)/(hi-lo))
    const ridge=sin(1.48*PI*k+.38)
    const drift=.081*sin(x*.72+z)+.016*ridge
    const grad=.28+.94*cos(1.48*PI*k+.38)
    if(j===3)return [rim[0]-.021*sx,rim[1]+.003,rim[2],sx,-.06,-b*grad]
    // Gather the linen against its post through head height. It flares
    // above the walk to join the full-width stitched hem on the roof.
    const span=[.82,.18,.36][j],off=[.187,.044,.168][j]
    const y=j===0?44.133+.064*sin(4*t+z)+.117*t*t:j===1?45.26:45.26+.48*(rim[1]-45.26)
    const sag=j===0?drift:j===1?0:drift*.6
    return [x-sx*(.03+off*t+(.069+.017*j)*ridge+sag),
      y,z-b*(.018+t*span+.013*ridge),sx,j===0?-.13:.126,-b*grad]
  }
  for(let j=0;j<3;j++)for(let k=0;k<6;k++)
    g.quad(folds(j,k),folds(j,k+1),folds(j+1,k+1),folds(j+1,k),k%2?'#f8e7cd:10':'#fff6e4:10')
  border(g,x-.035*sx,z-.096*b,45.212,45.3,.143,.17,.143,.17,'brass',true)
}
function pavilion(g,s,z,index){
  const x=s*9.75,high=index===1?1.87:1.36
  const canvas=(u,v)=>{
    const a=1-u*u,b=1-v*v
    const h=47.54+high*(.5+.5*u*v)-.46*(a+b)+.12*a*b
    const xu=s*4.02*(1-.112*b),xv=s*4.02*u*.224*v
    const zu=4.51*v*.244*u,zv=4.51*(1-.122*a)
    const hu=.5*high*v+.92*u-.24*u*b,hv=.5*high*u+.92*v-.24*v*a
    return [x+s*4.02*u*(1-.112*b),h,z+4.51*v*(1-.122*a),
      s*(hv*zu-zv*hu),s*(zv*xu-xv*zu),s*(xv*hu-hv*xu)]
  }
  const lines=[-1,-.98,-.68,-.37,0,.37,.68,.98,1]
  for(let i=0;i<8;i++)for(let j=0;j<8;j++){
    const u=lines[i],v=lines[j],U=lines[i+1],V=lines[j+1]
    const edge=!i||!j||i===7||j===7
    g.quad(canvas(u,v),canvas(U,v),canvas(U,V),canvas(u,V),
      edge?'#ab7849:10':(i%2?'#ffedce:10':'#fff3d8:10'))
  }
  // Woven sun mat with inset marine edging. Neighbouring patches share
  // the same vertices so the border stays put at oblique viewing angles.
  const weave=[[-1.64,-2.92],[1.64,-2.92],[1.64,2.92],[-1.64,2.92]]
  const mat=(k,q)=>[x+weave[k][0]*(1-q*.044),44.007,z+weave[k][1]*(1-q*.0247)]
  for(let k=0;k<4;k++){
    const j=(k+1)%4
    g.quad(mat(k,0),mat(j,0),mat(j,1),mat(k,1),'#845a3d:10')
  }
  g.quad(mat(0,1),mat(1,1),mat(2,1),mat(3,1),'#c7a372:10')
  for(const a of [-1,1]){
    for(const b of [-1,1])mast(g,a,b,s,canvas)
    bed(g,x,z+a*1.65,s,index===1?'#089eb5:10':'#ff633b:10',a)
    planter(g,x-2.68*s,z+a*2.86,index+a*1.31+s)
  }
  stem(g,x,z,44,44.60,.135,.077,6,'brass')
  stem(g,x,z,44.576,44.656,.485,.49,12,'stone',true)
  g.solid(x,44.32,z,.79,.64,.79,11,'Drinks table')
  for(const a of [-1,1]){
    const px=x+a*.162,pz=z+a*.118
    stem(g,px,pz,44.657,44.842,.056,.081,6,a===1?'#ffac1d:9':'#f43921:9',true)
    const h=44.837
    g.quad([px-.04,h,pz],[px-.026,h,pz+.008],[px-.078,h+.16,pz+.048],[px-.092,h+.16,pz+.04],'ivory')
    g.tri([px+.03,h-.03,pz],[px+.117,h-.013,pz],[px+.084,h+.061,pz],'#f1bc26:10')
    g.tri([px+.03,h-.03,pz],[px+.084,h+.061,pz],[px+.039,h+.048,pz],'#fedf43:10')
  }
  // Recessed louvres, with continuous satin brass rails and no exposed
  // end grain. The footing carries on as an inlaid border in the teak.
  for(let j=-4;j<=4;j++)border(g,x-3.07*s,z+.345*j,Math.abs(j)===4?44:44.15,46.057,.05,.117,.05,.117,j%2?'#9e5733:4':'#ae693e:4',false,s*.49)
  for(const y of [44.15,46.057])g.box(x-3.07*s,y,z,.225,.068,3.18,'brass')
  g.solid(x-3.07*s,45.04,z,.14,2.08,3.16,9,'Garden screen')
  for(const [u,v,m] of [[5.45,5.52,'brass'],[5.52,5.83,'walnut'],[5.83,5.862,'brass']])
    g.quad([s*u,44.008,z-6.5],[s*v,44.008,z-6.5],[s*v,44.008,z+6.5],[s*u,44.008,z+6.5],m)
}
export function draw(g){
  g.tag(0)
  for(const sign of [-1,1])for(let i=0;i<3;i++)pavilion(g,sign,-60+13*i,i)
}

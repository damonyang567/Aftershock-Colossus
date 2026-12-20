// The bow terrace. Its perimeter uses the same stations as the outer hull.
const frames = [[-182,0],[-178,3.8],[-171,9.8],[-162,16],[-152,21.4],[-141,25.2]]
const tau = Math.PI*2
const sn = Math.sin, cs = Math.cos

// A rescue ring hangs on the inboard face of each forward rail. Work in
// the post's tangent plane so the grab line stays clear of the guard wires.
function lifebuoy(g,p,dx,dz){
  const at=(u,h,v)=>[p[0]+dx*u-dz*v,27.56+h,p[2]+dz*u+dx*v]
  const point=(i,r,v,out,front)=>{
    const a=tau*i/24,u=sn(a),h=cs(a)
    return [...at(r*u,r*h,.145+v),dx*u*out-dz*front,h*out,dz*u*out+dx*front]
  }
  // Flatten the section slightly against the rack. Carry the normals
  // across the four reflective sleeves so each follows the moulded foam.
  function station(i){
    const rim=[],rope=[]
    for(let j=0;j<6;j++){
      const a=tau*j/6
      rim.push(point(i,.324+.095*cs(a),.078*sn(a),.82*cs(a),sn(a)))
    }
    // The line disappears under each sleeve and bows out between grips.
    const r=.402+.091*sn(Math.PI*(i%6)/6)
    for(let j=0;j<3;j++){
      const a=tau*j/3
      rope.push(point(i,r+.012*cs(a),.012*sn(a),cs(a),sn(a)))
    }
    return [rim,rope]
  }
  let prev=station(0)
  for(let i=1;i<=24;i++){
    const next=station(i)
    for(let k=0;k<2;k++){
      const a=prev[k],b=next[k],m=k?'sand':i%6<2?'white':'#fa481b:9'
      for(let j=0;j<a.length;j++){
        const n=(j+1)%a.length
        g.quad(a[j],b[j],b[n],a[n],m)
      }
    }
    prev=next
  }
  // Folded stainless retaining clips, with a brass stud on each return.
  for(const s of [-1,1]){
    const bend=[[.292,.034],[.423,.052],[.437,.073],[.437,.186],[.416,.21],[.36,.224]]
    const edge=(i,u)=>at(u,s*bend[i][0],bend[i][1])
    for(let i=1;i<bend.length;i++)
      g.quad(edge(i-1,-.032),edge(i-1,.032),edge(i,.032),edge(i,-.032),'chrome')
    const stud=i=>at(.016*sn(tau*i/6),s*(.385+.016*cs(tau*i/6)),.221-.004*cs(tau*i/6))
    for(let i=0;i<6;i++)g.tri(stud(i),stud(i+1),at(0,s*.385,.229),'brass')
  }
}

function terrace(g) {
  // Bend each rail continuously through the bow stations. Hidden tube
  // caps at every change in heading used to create small dark seams.
  for(const s of [-1,1]) {
    for(const [h,r,m] of [[.24,.025,'chrome'],[.56,.025,'chrome'],[.85,.024,'chrome'],[1.1,.058,'walnut']]){
      g.line(frames.map(([z,w])=>[s*Math.max(0,w-.21),27+h,z]),r,m,6)
    }
  }
  for(let i=1;i<frames.length;i++) {
    const [z0,w0]=frames[i-1], [z1,w1]=frames[i]
    const d=z1-z0, dw=w1-w0, length=Math.sqrt(d*d+dw*dw)
    const n=Math.ceil(d/1.8)
    for(let j=0;j<n;j++) {
      const k=(j+.5)/n
      g.solid(0,26.77,z0+k*d,2*(w0+dw*k),.46,d/n)
    }
    // Outboard enamel waterway, with a contrasting margin plank.
    const top=(s,z,w,setback)=>[s*Math.max(0,w-setback),27,z]
    const a=top(-1,z0,w0,.59), b=top(1,z0,w0,.59)
    const c=top(1,z1,w1,.59), e=top(-1,z1,w1,.59)
    if(i===1) g.tri(a,c,e,'teak')
    else g.quad(a,b,c,e,'teak')
    for(const s of [-1,1]) {
      for(const [lo,hi,mat] of [[0,.39,'pearl'],[.39,.46,'brass'],[.46,.59,'walnut']]) {
        const p=top(s,z0,w0,lo), q=top(s,z0,w0,hi)
        const r=top(s,z1,w1,hi), t=top(s,z1,w1,lo)
        if(i===1) g.tri(p,r,t,mat)
        else g.quad(p,q,r,t,mat)
      }
      const v=(t,h)=>[s*((i===1?0:w0-.21)*(1-t)+(w1-.21)*t),27+h,z0+d*t]
      const guards=Math.ceil(d/3.8)
      for(let j=0;j<guards;j++) {
        const a=v(j/guards,0), b=v((j+1)/guards,0)
        g.solid((a[0]+b[0])*.5,27.54,(a[2]+b[2])*.5,Math.abs(b[0]-a[0])+.12,1.08,b[2]-a[2])
      }
      const cnt=Math.ceil(length/2.3)
      for(let j=0;j<cnt;j++) {
        if(i===1 && j===0 && s<0) continue
        const p=v(j/cnt,0)
        g.box(p[0],27.55,p[2],.082,1.1,.082,'chrome')
        g.box(p[0],27.075,p[2],.142,.15,.142,'pearl')
        if(i===3 && j===2) lifebuoy(g,p,dw/length,s*d/length)
      }
    }
  }
  // The fine caulking and grain are in the teak material. Running a second
  // grid of lines above it caused moire and made the planks look paper-thin.
  // Two nested brass borders lead from the bridge to the ship's compass.
  for(const s of [-1,1]) {
    for(const [x,w,m] of [[2.06,.042,'walnut'],[2.12,.018,'brass']]){
      for(const [u,v] of [[-171,-156.52],[-154.88,-141]]) {
        g.quad([s*x,27.011,u],[s*(x+w),27.011,u],[s*(x+w),27.011,v],[s*x,27.011,v],m)
      }
    }
  }
  // Champagne brass star inlaid into the center of the teak promenade.
  const center=[0,27.018,-155.7]
  const rose=(a,r)=>[sn(a)*r,center[1],center[2]-cs(a)*r]
  for(let j=0;j<48;j++) {
    const a=tau*j/48, b=tau*(j+1)/48
    g.quad(rose(a,2.13),rose(a,2.24),rose(b,2.24),rose(b,2.13),j%3?'brass':'navy')
    g.quad(rose(a,1.99),rose(a,2.04),rose(b,2.04),rose(b,1.99),'walnut')
  }
  for(let j=0;j<64;j++){
    const a=tau*j/64, w=j%4===0?.013:.006, r=j%4===0?1.84:1.925
    g.quad(rose(a-w,r),rose(a+w,r),rose(a+w,1.99),rose(a-w,1.99),j%4===0?'navy':'brass')
  }
  // Four dark enamel compass letters in the brass bezel, legible from
  // either the bridge stairs or the bow rail.
  const marks=[
    [[0,1,0,0],[0,0,1,1],[1,1,1,0]],
    [[1,0,0,0],[0,0,0,1],[0,1,1,1],[0,.5,.83,.5]],
    [[1,0,0,0],[0,0,0,.5],[0,.5,1,.5],[1,.5,1,1],[1,1,0,1]],
    [[0,0,.2,1],[.2,1,.5,.42],[.5,.42,.8,1],[.8,1,1,0]]
  ]
  for(let i=0;i<4;i++){
    const a=i*tau/4
    const letter=(u,v)=>[(u-.5)*.169,27.025,-2.158+v*.242]
    const turn=(u,v)=>{
      const p=letter(u,v)
      return [p[0]*cs(a)-p[2]*sn(a),p[1],center[2]+p[0]*sn(a)+p[2]*cs(a)]
    }
    const plaque=(u,v)=>{
      const t=turn(u,v)
      return [t[0],27.021,t[2]]
    }
    g.quad(plaque(-.39,-.29),plaque(1.39,-.29),plaque(1.39,1.26),plaque(-.39,1.26),'brass')
    for(const [x,y,X,Y] of marks[i]){
      const l=Math.hypot(X-x,Y-y),dx=.068*(Y-y)/l,dy=-.048*(X-x)/l
      g.quad(turn(x+dx,y+dy),turn(X+dx,Y+dy),turn(X-dx,Y-dy),turn(x-dx,y-dy),'navy')
    }
  }
  for(let j=0;j<16;j++){
    const a=j*tau/16, r=j%2?1.09:(j%4?1.57:1.835)
    g.tri(center,rose(a-.19635,.44),rose(a,r),j%2?'walnut':'navy')
    g.tri(center,rose(a,r),rose(a+.19635,.44),j===0?'coral':'brass')
  }
}

function whirlpool(g,x,z,r) {
  const n=r>2.5?46:38
  // One uninterrupted swept profile. Only the folded lip is softened
  // across courses, so the inset brass trim remains crisp at every angle.
  const points=[[r-.095,-.005,1,0],[r-.095,.137,1,0,'navy'],
    [r-.035,.172,1,0,'brass'],[r-.035,.644,1,0,'teal'],
    [r-.004,.676,.995,.12,'brass'],[r,.801,.922,.391,'pearl'],
    [r-.058,.879,.163,.987,'white'],[r-.34,.879,-.195,.981,'#f7e7cd:8'],
    [r-.402,.814,-.954,.29,'pearl'],[r-.402,.746,-1,0,'#137687:9']]
  const stone=['#056176:9','#156779:9','#14768b:9','#167181:9','#1c7883:9']
  // Each sloping brass edge catches a different reflection from the
  // ceramic on either side. Give it a separate pair of surface normals.
  const profile=points.slice(), bands=[]
  for(let k=1;k<points.length;k++){
    const a=points[k-1],b=points[k],m=b[4]
    if(m==='brass'){
      const out=b[1]-a[1],up=a[0]-b[0]
      bands.push([profile.length,m])
      profile.push([a[0],a[1],out,up],[b[0],b[1],out,up])
    }else bands.push([k-1,m])
  }
  function station(i){
    const a=tau*i/n,u=sn(a),v=cs(a)
    return profile.map(([rad,h,width,up])=>[x+rad*u,27+h,z+rad*v,width*u,up,width*v])
  }
  let prev=station(0)
  for(let i=1;i<=n;i++){
    const next=station(i)
    for(const [k,m] of bands){
      const mat=m==='teal'?stone[(i*3+Math.floor(i/7))%5]:m
      g.quad(prev[k],next[k],next[k+1],prev[k+1],mat)
    }
    g.tri([x,27.746,z],prev[9],next[9],'water')
    prev=next
  }
  // Low submerged seat with a separately collidable lip.
  g.solid(x,27.175,z,1.58*r,.35,1.58*r)
  for(let i=0;i<8;i++){
    const a=tau*i/8, rr=r-.216, d=.755*r
    const w=i%2?r*.53:i%4===0?d:.38
    const h=i%2?r*.53:i%4===0?.38:d
    g.solid(x+sn(a)*rr,27.44,z+cs(a)*rr,w,.88,h)
  }
  for(let i=0;i<3;i++){
    const depth=r+1.03-i*.4, height=.22*(i+1), width=1.98-i*.14
    // Let the curved shell trim the back of the landing. The foremost
    // edge and the light strip stay aligned with the other two steps.
    const back=i===2?.31:0
    g.box(x,27+height/2-.023,z+depth-back/2,width,height-.046,.411+back,'white')
    g.box(x,27+height-.023,z+depth-back/2,width+.022,.046,.419+back,'teak')
    g.solid(x,27+height/2,z+depth,width,height,.411)
    g.quad([x-width*.43,27+height-.092,z+depth+.207],[x+width*.43,27+height-.092,z+depth+.207],
      [x+width*.43,27+height-.07,z+depth+.207],[x-width*.43,27+height-.07,z+depth+.207],'light')
  }
  for(const s of [-1,1]){
    const rail=(d,h)=>[x+s*.71,27+h,z+r+d]
    g.line([rail(1.01,.22),rail(1.01,1.04),rail(.92,1.17),rail(.15,1.56),
      rail(-.22,1.56),rail(-.32,1.45),rail(-.32,.87)],.038,'chrome',6)
    // Spun stainless collars bed the two uprights into the tread and coping.
    for(const [d,h] of [[1.01,.22],[-.32,.879]])
      g.tube(rail(d,h-.005),rail(d,h+.036),.091,'chrome',8,.032)
  }
}

function palm(g,x,z,sign,scale=1) {
  const courses=[[27,.72],[27.14,.74,'brass'],[27.94,.96,'pearl'],
    [28.01,.96,'brass'],[28.01,.86,'brass']]
  function rim(i,k){
    const a=i*tau/14,[h,r]=courses[k],s=sn(a),c=cs(a)
    return [x+r*s,h,z+r*c,s,k===2?-.21:0,c]
  }
  for(let i=0;i<14;i++){
    for(let k=1;k<courses.length;k++)g.quad(rim(i,k-1),rim(i+1,k-1),rim(i+1,k),rim(i,k),courses[k][2])
    g.tri(rim(i,4),rim(i+1,4),[x,28.029,z],'#3b2818:4')
  }
  g.solid(x,27.49,z,1.59,.98,1.59)
  // Ginger and heliconia underplanting. Forked leaves curl over the rim,
  // the orange bracts face away from each other to stay legible in motion.
  for(let j=0;j<27;j++){
    const a=j*2.399+sign, dx=sn(a), dz=cs(a), w=.09+.048*cs(j)
    const p=(l,h,t)=>{
      const rake=1.32-2.06*l,fold=3.6*t
      return [x+dx*l+dz*t,28.03+h,z+dz*l-dx*t,-dx*rake+dz*fold,1,-dz*rake-dx*fold]
    }
    const end=p(1.08+.21*cs(j*3.3),.21+.19*sn(j*1.7),.1*sn(j)), mid=p(.72,.41+.16*sn(j*6.41),0)
    for(const side of [-1,1]){
      const wing=p(.69,mid[1]-28.086,w*side)
      g.tri(p(.25,0,0),mid,wing,side<0?'leaf':'#579021')
      g.tri(wing,mid,end,side<0?'#44791d':'leaf2')
    }
    if(j%3===1){
      const h=.61+.18*cs(j*1.67)
      for(let k=0;k<4;k++){
        const shift=k%2?.18:-.17
        g.tri(p(.62,h-.32+k*.117,0),p(.77,h-.13+k*.105,shift),
          p(.65,h-.17+k*.117,0),k===3?'#ffce32':k===2?'orange':'#e73f18')
      }
    }
  }
  // Fired ceramic insert on the forward-facing side of each planter.
  // The gold sun follows the same curve as the two funnel badges.
  const stamp=(u,v)=>{
    const y=27.51+v,d=.74+.275*(y-27.14)
    return [x+u,y,z+d-.22*Math.abs(u)+.023]
  }
  for(let i=0;i<11;i++){
    const a=i*Math.PI/11,b=(i+1)*Math.PI/11
    const p=(u,r)=>stamp(r*cs(u),r*sn(u))
    g.tri(stamp(0,0),p(a,.103),p(b,.103),'brass')
    g.tri(p(a+.037,.115),p((a+b)*.5,i%2?.153:.181),p(b-.037,.115),'gold')
  }
  for(const v of [-.027,-.065])g.quad(stamp(-.197,v),stamp(.197,v),stamp(.165,v-.017),stamp(-.165,v-.017),'navy')
  const at=t=>[x+.46*sign*t*t,28.02+3.72*t*scale,z+.23*t]
  const bark=(i,j)=>{
    const [u,y,v]=at(i/12),a=j*tau/7+.015*i,r=.204-.007*i+.016*(i%2)
    return [u+r*sn(a),y,v+r*cs(a),sn(a),.02,cs(a)]
  }
  for(let i=0;i<12;i++)for(let j=0;j<7;j++)
    g.quad(bark(i,j),bark(i,j+1),bark(i+1,j+1),bark(i+1,j),i%2?'#825640:6':'#956840:6')
  g.solid(x+.14*sign,28.02+1.805*scale,z+.11,.36,3.61*scale,.36)
  // Each pair of leaflets grows from a shared, tapering rib. Older fronds
  // bow out over the deck, with shorter, paler spears above the crown.
  const [cx,cy,cz]=at(1), phase=.73*x
  const green=['#20471f:6','#295923:6','#386921:6','#497821:6','#608b26:6',
    '#799b2e:6','#93ab38:6','#afbc49:6']
  for(let i=0;i<13;i++){
    const young=i>8, n=young?10:Math.abs(x)<7?14:12
    const a=i*2.399+sign+.04*x, dx=sn(a),dz=cs(a)
    const len=2.6+.37*cs(i*4.24)-(young?.78:0)
    const peak=(young?.84+.093*(i-9):.47+.026*i)+.087*sn(phase+i*2.64)
    const tip=young?.34+.19*(i-9)+.14*cs(phase+i):-1.15+.062*i-.29*cs(i*3.76)
    const sweep=.31*sn(3.73*i+phase)+.13*dz
    const tone=(young?3.6:1.8)+.83*cs(i*3.57+phase)
    // Carry the longitudinal slope through the bend in plan. The normal
    // turns across the rib and rolls down at the free edge of each blade.
    function point(t,w,drop,fold){
      const d=len*t,b=sweep*t*t+w
      const rise=(4*peak*(1-2*t)+2*tip*t+2*sweep*t*fold)/len
      return [cx+dx*d+dz*b,cy+4*peak*t*(1-t)+tip*t*t-drop,cz+dz*d-dx*b,
        -dx*rise+dz*fold,1,-dz*rise-dx*fold]
    }
    function rib(t){
      const w=.053-.031*t, roll=.32*sn(5*t+i+phase)
      return [point(t,-w,-w*roll,roll-.28),point(t,w,w*roll,roll+.28)]
    }
    let left=rib(0)
    for(let j=0;j<n;j+=2){
      const right=rib(.91*(j+2)/n)
      g.quad(left[0],left[1],right[1],right[0],green[j===0?3:young?7:5])
      for(let k=0;k<2;k++){
        const side=2*k-1, p=left[k],q=right[k]
        // Stagger the two rows along the actual straight mesh edge.
        const f=.5+.065*side+.035*sn(i+j+phase)
        const mid=p.map((v,h)=>v+(q[h]-v)*f)
        for(let h=0;h<2;h++){
          const b=j+h, t=.91*(b+.5)/n
          const tuft=sn(1.24*b+i*3.1+phase+side), wear=cs(2.53*b+i+side*1.9)
          const reach=(young?.45:.53)*(.21+.79*sn(Math.PI*t))*(1+.12*tuft+.085*wear)
          const lead=reach*(.39+.35*t+.095*tuft)/len
          const curl=.52+.27*t+.16*wear-(young?.055:0)
          const roll=.32*sn(5*t+i+phase)
          const shade=Math.max(0,Math.min(6,Math.floor(tone+1.45*t+.54*side+.52*tuft+.34*wear)))
          const m=green[shade]
          function blade(s,edge){
            const u=t+lead*s*(1.29-.29*s)+edge*.91/n
            const w=side*(.053-.031*t+reach*s)
            return point(u,w,w*roll+reach*s*(.08+curl*s),roll+side*(.08+2*curl*s))
          }
          const root=h?mid:p, next=h?q:mid
          const shoulder=blade(.52,-.31), end=blade(1,.08*wear)
          g.tri(root,next,shoulder,m)
          // A folded shoulder and an open V cut on the longest pinnae.
          // The notch shares edges with both lobes, with no overlay strips.
          const rank=b-(n/2-1+k)
          if(rank>=(young?0:-1)&&rank<=1){
            const lip=blade(.52,.31)
            g.tri(shoulder,next,lip,m)
            if(rank===0){
              const notch=blade(.71,0)
              g.tri(shoulder,notch,blade(.96,-.31),m)
              g.tri(shoulder,lip,notch,m)
              g.tri(notch,lip,blade(1.06,.29),green[shade+1])
            }else g.tri(shoulder,lip,end,m)
          }else g.tri(shoulder,next,end,m)
        }
      }
      left=right
    }
    // Two unequal terminal blades continue the downward sweep past the rib.
    const cleft=point(.966,0,.018,0), lime=green[young?6:4]
    g.tri(left[0],left[1],cleft,lime)
    for(let k=0;k<2;k++){
      const side=2*k-1, edge=point(.946,side*.105,.038,side*.54)
      g.tri(left[k],edge,cleft,lime)
      g.tri(edge,point(1.014+.013*side,side*.128,.106,side*.9),cleft,lime)
    }
  }
}

// Fanned sunchairs under stitched canvas parasols. A lightly scalloped
// valance, radial seams and a brass finial model the fabric in silhouette.
function parasol(g,x,z) {
  g.tube([x,27,z],[x,27.15,z],.44,'navy',10,.365)
  g.solid(x,27.105,z,.71,.21,.71)
  g.tube([x,27.12,z],[x,30.47,z],.053,'teak',7,.04)
  g.solid(x,28.56,z,.13,3.12,.13)
  g.tube([x,30.42,z],[x,30.54,z],.085,'brass',7,.053)
  const top=[x,30.46,z]
  const arc=(j,h)=>[x+2.79*sn(tau*j/24),29.74+(j%3===0?.036:-.037)+h,z+2.79*cs(tau*j/24)]
  for(let i=0;i<24;i++){
    const a=arc(i,0),b=arc(i+1,0)
    g.tri(top,a,b,i%3===1?'#fff0d9:10':'#f5dfbe:10')
    g.quad(a,b,arc(i+1,-.12),arc(i,-.12),'ivory')
    g.quad(arc(i,-.12),arc(i+1,-.12),arc(i+1,-.151),arc(i,-.151),'teal')
    if(i%3===0){
      g.tri([x,30.39,z],a,top,'#b59772')
      g.tri([x,30.39,z],[x,29.87,z],
        [x+1.43*sn(tau*i/24),30.07,z+1.43*cs(tau*i/24)],'#e3c7a2')
    }
  }
}

function chaise(g,x,z,side,index){
  // A stitched sling set on two bentwood runners.
  for(const s of [-1,1]){
    const px=x+.413*s
    g.box(px,27.167,z,.065,.334,2.04,'walnut')
    g.box(px,27.56,z+.72,.065,.092,.892,'teak',0,-.588)
  }
  // Rolled upholstery edges and sunbleached cotton upholstery. Use just
  // the four exposed faces of each section between the bentwood sides.
  function cushion(mid,h,normal,height,length,half,m){
    const c=cs(normal),s=sn(normal)
    const path=[[-half+.018,-height],[-half,height-.035],[-half+.031,height-.008],
      [0,height],[half-.031,height-.008],[half,height-.035],[half-.018,-height]]
    // Tilt the normals around the rolled edge but cut both cushion ends
    // square. Keep the edge seam separate from the crown of the fabric.
    const curve=[[-.69,-.76],[-.95,.32],[-.26,.967],[0,1],[.26,.967],[.95,.32],[.69,-.76]]
    const point=(j,k,soft=false)=>{
      const a=path[j],v=[x+a[0],h+c*a[1]+s*length*k,z+mid+c*length*k-s*a[1]]
      if(soft){
        const [nx,ny]=curve[j]
        v.push(nx,c*ny,-s*ny)
      }
      return v
    }
    for(let i=0;i<path.length;i++){
      const j=(i+1)%path.length
      g.quad(point(i,-1,true),point(j,-1,true),point(j,1,true),point(i,1,true),i===6?'walnut':m)
      if(i>0&&j>0)for(const k of [-1,1])g.tri(point(i,k),point(j,k),point(0,k),m)
    }
  }
  cushion(-.314,27.373,0,.069,.71,.431,'fabric')
  cushion(.718,27.664,.588,.071,.437,.431,'fabric')
  cushion(.962,27.923,.588,.068,.106,.358,side>0?'#f76241:10':'#049d9f:10')
  // Woven beach wrap with twin contrasting bands falling over the toe rail.
  const colour=index===1?'#22455d:10':side>0?'#ed623c:10':'#138997:10'
  const cloth=(u,v)=>{
    const drop=Math.max(0,-1.036-v)
    const lay=u+.032*sn(index+.5*x)*(v+1.036)+(index-1)*.034
    return [x+lay,27.451-drop*(1.66+.17*u)+.003*cs(17*v+u),
      z+Math.max(v,-1.036)-.066*drop+.022*u*cs(.93*x)]
  }
  for(const [lo,hi,mat] of [[-.585,-.685,colour],[-.685,-.73,'fabric'],[-.73,-.78,colour],
    [-.78,-.824,'fabric'],[-.824,-1.036,colour],[-1.036,-1.16,colour],[-1.16,-1.19,'fabric'],[-1.19,-1.217,colour]]){
    g.quad(cloth(-.32,lo),cloth(.3,lo),cloth(.3,hi),cloth(-.32,hi),mat)
  }
  g.solid(x,27.22,z,.88,.44,2.04)
  g.solid(x,27.628,z+.865,.88,.4,.44)
}

// A little marble drinks table between the spa loungers. The flush brass
// edge, ceramic foot and iced passionfruit spritz are all the same turning.
function spritz(g,x,z,s){
  const rings=[[0,.215],[.453,.115,'#f4e7c9:9'],[.498,.349,'brass'],[.553,.349,'#f4e8d5:8']]
  const ring=(i,j)=>{
    const a=i*tau/13,c=cs(a),u=sn(a),[y,r]=rings[j]
    return [x+r*c,27+y,z+r*u,c,.205,u]
  }
  for(let i=0;i<13;i++){
    for(let k=1;k<4;k++)g.quad(ring(i,k-1),ring(i+1,k-1),ring(i+1,k),ring(i,k),rings[k][2])
    g.tri([x,27.553,z],ring(i,3),ring(i+1,3),'#f0e5cf:8')
  }
  g.solid(x,27.276,z,.552,.552,.552)
  const cup=(i,h,r)=>{
    const a=i*tau/7
    return [x+r*cs(a),27.553+h,z+r*sn(a),cs(a),-.12,sn(a)]
  }
  for(let i=0;i<7;i++){
    g.quad(cup(i,0,.047),cup(i+1,0,.047),cup(i+1,.184,.069),cup(i,.184,.069),'#ea6636:9')
    g.tri(cup(i,.184,.069),cup(i+1,.184,.069),[x,27.737,z],'#ffce5b:9')
  }
  g.quad([x-.004,27.733,z],[x+.005,27.733,z],[x+.059*s+.005,27.869,z],[x+.059*s-.004,27.869,z],'white')
  g.quad([x,27.733,z-.004],[x,27.733,z+.005],[x+.059*s,27.869,z+.005],[x+.059*s,27.869,z-.004],'ivory')
  for(let i=0;i<5;i++){
    const wedge=j=>[x-.061*s+.043*cs(.6283*j),27.733+.053*sn(.6283*j),z+.031*cs(.6283*j)]
    g.tri(wedge(i),wedge(i+1),[x-.061*s,27.733,z],i%2?'gold':'#fbab29:9')
  }
}

function windlass(g,side){
  const x=side*3.58, z=-171.95
  g.box(x,27.09,z,2.2,.18,1.46,'steel')
  g.solid(x,27.58,z,2.15,1.16,1.45)
  for(const s of [-1,1]){
    g.box(x+s*.88,27.569,z,.216,.85,1.01,'pearl')
    g.tube([x+s*.75,27.82,z],[x+s*1.04,27.82,z],.335,'pearl',12)
    g.tube([x+s*1.04,27.82,z],[x+s*1.14,27.82,z],.148,'brass',10)
    g.tube([x+s*.594,27.82,z],[x+s*.699,27.82,z],.611,'navy',14)
  }
  g.tube([x-.77,27.82,z],[x+.77,27.82,z],.339,'steel',12)
  // Laid rope winds continuously between the flanges, never through eight
  // overlapping cylinder caps. A narrow darker thread follows the helix.
  for(let i=0;i<9;i++)for(let j=0;j<9;j++){
    const p=(k,w)=>{
      const a=k*tau/9
      return [x-.665+.148*(i+k/9)+w,27.82+.466*sn(a),z+.466*cs(a),0,sn(a),cs(a)]
    }
    if(i===8&&j>4)continue
    if(!i&&j<4)continue
    g.quad(p(j,0),p(j,.125),p(j+1,.125),p(j+1,0),i%2?'#d2bc93':'sand')
    g.quad(p(j,.125),p(j,.148),p(j+1,.148),p(j+1,.125),'#897455')
  }
  g.line([[x,28.24,z-.18],[x-.27*side,27.34,z-1.41],[x-1.11*side,27.23,z-3.01]],.07,'sand',6)
  for(const k of [-1,1]){
    const bx=x-1.11*side+k*.235
    g.tube([bx,27,z-3.01],[bx,27.46,z-3.01],.145,'navy',8)
    g.tube([bx,27.46,z-3.01],[bx,27.54,z-3.01],.198,'chrome',8)
  }
}

function jackstaff(g){
  const z=-178.24
  g.tube([0,27,z],[0,27.54,z],.415,'pearl',12,.35)
  g.tube([0,27.54,z],[0,32.36,z-.42],.136,'white',10,.069)
  g.tube([0,32.36,z-.42],[0,32.54,z-.435],.105,'gold',9)
  g.solid(0,29.56,z-.19,.39,5.12,.43)
  for(const s of [-1,1]){
    g.tube([s*1.66,27,z+.61],[0,30.28,z-.24],.026,'chrome',5)
    g.tube([0,29.84,z-.198],[s*.84,29.84,z-.198],.043,'pearl',7)
    g.tube([s*.8,29.84,z-.198],[s*.8,30.045,z-.198],.098,s>0?'#2be38b':'red',8)
  }
  // A folded swallowtail in the ship's colors, flying aft.
  const flag=(i,v)=>[.18*sn(i*1.14)+i*.118,32.24-v*(.885-.022*i)+.08*sn(i*.91),z-.4+i*.267]
  for(let i=0;i<7;i++){
    for(let j=0;j<3;j++) {
      const v=j/3, w=(j+1)/3, mat=j===1?'ivory':j?'coral':'navy'
      if(i===6&&j===1) continue
      if(i===6&&j===0) g.tri(flag(i,v),flag(i+1,v),flag(i,w),mat)
      else if(i===6&&j===2) g.tri(flag(i,v),flag(i+1,w),flag(i,w),mat)
      else g.quad(flag(i,v),flag(i+1,v),flag(i+1,w),flag(i,w),mat)
    }
  }
}

// Two tapered wings carry the sun visor round the front of the observation
// lounge. The inner rim follows the actual glass stations. The deeper outer
// rim sweeps forward over the weather deck and back to the pool promenade.
function observationWings(g){
  const stations=[]
  for(let i=0;i<=8;i++){
    const a=i*Math.PI/16, x=22*sn(a), z=-104-26*cs(a)
    // Taper the centre toward the glass. The view over the horizon from
    // the grand staircase passes just above this line.
    const reach=2.06+3.4*Math.min(1,1.72*sn(a)**2)
    stations.push([x,z,27.76*sn(a),-104-(26+reach)*cs(a)])
  }
  stations.push([22,-99,27.66,-99],[22,-94,27.18,-94],[22,-90,26.76,-90],
    [22,-85,26.65,-85],[22,-81,26.84,-81],[19.6,-75.4,27.33,-75.4],[14,-73,27.66,-73])
  for(const sign of [-1,1]){
    // The visor, pearl chine and underside return are a continuous section.
    function p(i,t,y){
      const q=stations[i]
      // Meet the straight sun-deck rail at the last station. The same
      // endpoints carry the cap, the posts and walkable edge below them.
      if(i===stations.length-1&&t===.94&&y===44)return [sign*27.61,y,q[1]]
      if(i===stations.length-1&&(t===.895||t===.919))
        return [sign*(t===.895?27.55:27.65),y,q[1]]
      const taper=.718*Math.max(0,1-(i/4)**2)
      const h=y>42&&y<44 ? 44-(44-y)*(1-taper) : y<40&&y>38 ? 39.55+(y-39.55)*(1-taper) : y
      return [sign*(q[0]+(q[2]-q[0])*t),h,q[1]+(q[3]-q[1])*t]
    }
    function strip(i,t,y,u,h,m){
      g.quad(p(i,t,y),p(i+1,t,y),p(i+1,u,h),p(i,u,h),m)
    }
    function sweep(i,profile){
      for(let j=1;j<profile.length;j++){
        const a=profile[j-1],b=profile[j]
        strip(i,a[0],a[1],b[0],b[1],b[2])
      }
    }
    const eyebrow=[
      [0,43.18],[.33,43.20,'#60717d:9'],[.71,43.31,'#b4c5cc:9'],
      [.946,43.40,'pearl'],[.984,43.54,'#183343:2'],
      [1,43.65,'white'],[.997,43.91,'white'],[.94,44,'pearl'],
      [.83,44,'white'],[.81,44,'brass'],[0,44,'teak']]
    const sill=[
      [.005,38.96],[.27,39.12,'#92aaba:9'],[.34,39.32,'pearl'],
      [.32,39.61,'white'],[.245,39.76,'white'],[0,39.76,'#294355:1']]
    for(let i=0;i<stations.length-1;i++){
      sweep(i,eyebrow)
      sweep(i,sill)
      // A thin dark surround above the windscreen curves under the overhang.
      strip(i,.015,42.93,.015,43.19,'#0d2d40:1')
      strip(i,.015,42.93,.025,42.98,'chrome')
      const a=p(i,.895,44),b=p(i+1,.895,44), length=Math.hypot(a[0]-b[0],a[2]-b[2])
      const along=(t,h,s=0)=>[a[0]+(b[0]-a[0])*t+(b[2]-a[2])*s/length,
        44+h,a[2]+(b[2]-a[2])*t-(b[0]-a[0])*s/length]
      strip(i,.895,i<4?45.049:45.008,.895,45.106,'walnut')
      strip(i,.895,45.106,.919,45.106,'teak')
      if(i>=4)strip(i,.895,44.34,.895,44.377,'chrome')
      // Short stanchions are folded instead of solid. Both flanges matter
      // from the side, while the top cover hides their ends from overhead.
      const n=Math.ceil(length/2.4)
      for(let j=0;j<n;j++){
        const u=j/n,v=u+.085/length
        g.quad(along(u,0),along(v,0),along(v,1.05),along(u,1.05),'chrome')
        g.quad(along(u,0),along(u,0,sign*.089),along(u,1.05,sign*.089),along(u,1.05),'steel')
      }
      // Short convex quadrilaterals keep the walkable edge close to its
      // visible curve without projecting a solid wall into the lounge.
      const inner=p(i,0,44),next=p(i+1,0,44)
      for(let j=0;j<n;j++){
        const u=(j+.5)/n,o=along(u,0),q=along(j/n,0),r=along((j+1)/n,0)
        const extent=k=>{
          const du=(next[k]-inner[k])/n, a=inner[k]+du*j, b=a+du
          const lo=Math.min(a,b,q[k],r[k]), hi=Math.max(a,b,q[k],r[k])
          return [(lo+hi)*.5,hi-lo+.048]
        }
        const [x,width]=extent(0),[z,depth]=extent(2)
        g.solid(x,43.79,z,width,.42,depth,9,'Observation walk')
        g.solid(o[0],44.54,o[2],Math.abs(r[0]-q[0])+.09,1.08,Math.abs(r[2]-q[2])+.09)
      }
    }
    // Radial cheeks and slender flying knees. A low indent in the shoulder
    // is picked out in satin blue, then sweeps into white above the windows.
    for(const i of [4,6,8,10,12]){
      const profile=[[.025,36.73],[.135,38.91],[.21,40.32],[.36,41.69],
        [.57,42.52],[.88,43.45]]
      const a=stations[i], b=stations[i+1], l=Math.hypot(b[0]-a[0],b[1]-a[1])
      const knee=(j,edge,far)=>{
        const [t,y]=profile[j],v=p(i,far?t:Math.max(.012,t-.137),y)
        const f=(.105+.16*t)*edge/l
        return [v[0]+sign*f*(b[0]-a[0]),y,v[2]+f*(b[1]-a[1])]
      }
      for(let j=1;j<profile.length;j++){
        for(const k of [-1,1])g.quad(knee(j-1,k,0),knee(j-1,k,1),knee(j,k,1),knee(j,k,0),'pearl')
        g.quad(knee(j-1,-1,1),knee(j-1,1,1),knee(j,1,1),knee(j,-1,1),'white')
      }
    }
  }
}

// Matching teak and ivory daybeds on the three observation terraces. Each
// moulded shape is one extrusion, with a stitched welt and a loose beach wrap.
function retreat(g,x,y,z,s,wing,canopy){
  // Both side promenades face out to sea. On the bridge roof face the bow.
  function at(u,h,v){
    return wing?[x-s*v,y+h,z+s*u]:[x+s*u,y+h,z+v]
  }
  function body(u,h,v,w,t,d){
    const a=at(u,h,v)
    g.solid(a[0],a[1],a[2],wing?d:w,t,wing?w:d)
  }
  if(!wing){
    g.box(x,y-.11,z,6.5,.22,3.3,'teak')
    g.box(x,y-.102,z,6.56,.082,3.34,'pearl')
    body(0,-.11,0,6.5,.22,3.3)
  }
  const profile=[[-.615,.003],[-.615,.31,'walnut'],[-.72,.335,'teak'],[-.72,.403,'teak'],
    [-.687,.514,'#ead6bd:10'],[-.606,.557,'#fff2d9:10'],[.247,.53,'fabric'],
    [.364,.992,'#fbecda:10'],[.441,1.032,'fabric'],[.59,.995,'teak'],
    [.493,.003,'walnut'],[-.615,.003,'#342d27:4']]
  const seat=(u,i)=>at(u,profile[i][1],profile[i][0])
  for(let j=1;j<profile.length;j++){
    g.quad(seat(-1.41,j-1),seat(1.41,j-1),seat(1.41,j),seat(-1.41,j),profile[j][2])
    for(const k of [-1,1])g.tri(seat(k*1.41,j-1),seat(k*1.41,j),at(k*1.41,.43,.33),j>=4&&j<9?'fabric':'teak')
  }
  body(0,.275,-.05,2.82,.55,1.31)
  body(0,.768,.4,2.82,.479,.29)
  for(const k of [-1,1]){
    const u=.848*k
    const w=(d,h)=>at(u+d,h,.26+h*.261-.173)
    const m=(k*s>0?'#068886:10':'#e86b4f:10')
    g.quad(w(-.378,.555),w(.369,.555),w(.284,1.12),w(-.316,1.085),m)
    g.quad(w(-.316,1.085),w(.284,1.12),at(u+.25,1.09,.466),at(u-.3,1.061,.46),'fabric')
    for(const e of [-1,1])g.tri(w(e*.37,.555),w(e*.305,1.095),at(u+.26*e,1.083,.465),m)
  }
  // Fanned bird-of-paradise leaves surround the clay vessel. Copper trim
  // keeps the base and the salt-resistant, glazed body visually distinct.
  const px=1.98
  function normal(u,h,v){
    return wing?[-s*v,h,s*u]:[s*u,h,v]
  }
  const pot=(i,h,r)=>{
    const a=i*tau/8
    return [...at(px+r*sn(a),h,.07+r*cs(a)),...normal(sn(a),-.229,cs(a))]
  }
  for(let i=0;i<8;i++){
    g.quad(pot(i,.005,.32),pot(i+1,.005,.32),pot(i+1,.68,.489),pot(i,.68,.489),'pearl')
    g.quad(pot(i,.68,.489),pot(i+1,.68,.489),pot(i+1,.724,.483),pot(i,.724,.483),'brass')
    g.tri(pot(i,.721,.48),pot(i+1,.721,.48),at(px,.711,.07),'#37281b:4')
  }
  body(px,.358,.07,.81,.716,.81)
  for(let j=0;j<13;j++){
    const angle=j*2.4+z,a=cs(angle),b=sn(angle)
    const l=.58+.25*sn(j*3.61),h=1.09+.39*cs(j*1.72)+.42*(.9-l)
    const leaf=(d,y,w)=>{
      const slope=(h-.71+.92*(1-2*d/l))/l
      return [...at(px+d*a+w*b,y,.07+d*b-w*a),...normal(-a*slope+3.4*w*b,1,-b*slope-3.4*w*a)]
    }
    const base=leaf(.05,.71,0),tip=leaf(l,h,0),mid=leaf(.61*l,h+.145,0)
    for(const dir of [-1,1]){
      const rim=leaf(l*.51,h+.096,(.091+.037*sn(j))*dir)
      g.tri(base,rim,mid,dir<0?'#154d2c:6':'#367633:6')
      g.tri(mid,rim,tip,dir<0?'#447c24:6':'#77951e:6')
    }
    if(j%3===0){
      const high=1.39+.15*cs(j*4)
      g.tri(leaf(.036,.728,0),leaf(.21,high,.03),leaf(.23,high+.19,-.032),'#557e23:6')
      g.tri(leaf(.195,high-.12,0),leaf(.27,high+.23,.04),leaf(.43,high+.38,-.078),j%2?'#f05216:9':'#ffac34:9')
    }
  }
  if(canopy){
    g.tube(at(-1.66,0,.1),at(-1.66,2.88,.1),.057,'teak',6,.039)
    body(-1.66,1.369,.1,.124,2.738,.124)
    const hem=(i,drop)=>at(-1.66+1.94*sn(i*tau/16),2.405-(i%2)*.079-drop,.10+1.94*cs(i*tau/16))
    for(let i=0;i<16;i++){
      g.tri(at(-1.66,2.883,.1),hem(i,0),hem(i+1,0),i%2?'#ffe8ca:10':'#fff7e9:10')
      g.quad(hem(i,0),hem(i+1,0),hem(i+1,.105),hem(i,.105),'#e9d4af:10')
    }
  }
}

export function draw(g){
  observationWings(g)
  terrace(g)
  for(const s of [-1,1]){
    retreat(g,s*8.65,33.86,-137,s,false,false)
    retreat(g,s*24.32,34,-106.2,s,true,true)
    retreat(g,s*24.32,44,-98,s,true,true)
    whirlpool(g,s*7.35,-151.87,3.04)
    whirlpool(g,s*4.91,-161.76,2.37)
    palm(g,s*10.31,-157.32,s)
    palm(g,s<0?-3.62:5.5,s<0?-156.54:-156.42,s,s<0?.86:1.04)
    for(let j=0;j<3;j++) chaise(g,s*(12.32+j*1.45),-151.62,s,j)
    // Keep a clear approach to each set of spa steps and both outer rails.
    chaise(g,s*9.22,-162.4,s,2)
    chaise(g,s*11.13,-162.4,s,1)
    spritz(g,s*10.175,-161.89,s)
    parasol(g,s*13.79,-150.14)
    windlass(g,s)
  }
  jackstaff(g)
}

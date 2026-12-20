// Enclosed SOLAS-style tenders, seated in paired gravity davits.
// All coordinates are ship-local, including both independent release points.
const shape=[[-.44,-1],[.44,-1],[.88,-.87],[1,-.64],[1,.69],[.85,.91],[.54,1],[-.54,1],[-.85,.91],[-1,.69],[-1,-.64],[-.88,-.87]]
const courses=[
  [-1.48,.42,5.11],[-1.21,1.32,6.26,'#84230f:9'],[-.49,2.02,6.86,'#ce3207:9'],
  [-.315,2.09,6.91,'rubber'],[-.20,2.09,6.91,'#f3efda:9'],[.28,1.98,6.82,'#de3a00:9'],
  [.99,1.65,6.24,'#ed4701:9'],[1.36,1.24,5.75,'#fe5600:9'],[1.46,.89,5.19,'#f34d00:9']
]
function tender(g,side,z,tag){
  const x=side*29.62
  g.tag(tag)
  const at=(i,k)=>[x+shape[i][0]*courses[k][1],13+courses[k][0],z+shape[i][1]*courses[k][2]]
  // The mould curves around the bow and shoulder. Average along the
  // adjacent stations but keep the black rub rail square to its lip.
  const corners=[]
  for(let i=0;i<shape.length;i++){
    const row=[]
    for(let k=0;k<courses.length;k++){
      const a=at((i+shape.length-1)%shape.length,k),b=at((i+1)%shape.length,k)
      const c=at(i,Math.max(0,k-1)),d=at(i,Math.min(courses.length-1,k+1))
      const dx=b[0]-a[0],dz=b[2]-a[2],u=d[0]-c[0],v=d[1]-c[1],w=d[2]-c[2]
      const t=at(i,k)
      row.push([t[0],t[1],t[2],-dz*v,dz*u-dx*w,dx*v])
    }
    corners.push(row)
  }
  for(let i=0;i<shape.length;i++){
    const j=(i+1)%shape.length
    for(let k=1;k<courses.length;k++){
      const mat=k===6 && (i===0||i===6)?'darkglass':courses[k][3]
      if(k===3||k===4||mat==='darkglass')g.quad(at(i,k-1),at(j,k-1),at(j,k),at(i,k),mat)
      else g.quad(corners[i][k-1],corners[j][k-1],corners[j][k],corners[i][k],mat)
    }
    g.tri([x,11.39,z],at(i,0),at(j,0),'#b53911')
    g.tri([x,14.54,z],at(i,8),at(j,8),'#ff6209:9')
  }
  // The smoke-blue glazing rakes inward with the cabin sides.
  for(const s of tag?[-1,1]:[side]){
    const win=(u,t,offset)=>[x+s*(1.98-.33*t+offset),13.28+.71*t,z+u]
    // Midships windows sit in a single continuous recessed reveal.
    g.quad(win(-3.91,.085,.013),win(4.14,.085,.013),win(4.04,.926,.013),win(-3.86,.926,.013),'#de4000:9')
    // Both sides of a launched tender are visible. Follow the three bends
    // of the cabin mould so the boarding door sits flush below its window.
    if(tag){
      const door=(u,k,d)=>[x+s*(courses[k][1]+d),13+courses[k][0],z+.16+u]
      for(let k=4;k<7;k++){
        const edge=(u,t,d)=>{
          const a=door(u,k,d),b=door(u,k+1,d)
          return [a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1]),a[2]]
        }
        for(const [w,d,m] of [[.554,.026,'#6d230f:12'],[.514,.04,'#fa5909:9']]){
          const lo=k===4?d*6:0,hi=k===6?1-d*7:1
          g.quad(edge(-w,lo,d),edge(w,lo,d),edge(w,hi,d),edge(-w,hi,d),m)
        }
        if(k===4){
          const latch=(u,t)=>edge(u,t,.075)
          g.quad(latch(.23,.51),latch(.46,.51),latch(.46,.66),latch(.23,.66),'chrome')
        }
      }
    }
    for(const u of [-3.29,3.32]){
      const stripe=(d,t)=>[x+s*(2.02-.70*t+.035),12.51-.72*t,z+u+d]
      g.quad(stripe(-.119,.13),stripe(.119,.13),stripe(.119,.64),stripe(-.119,.64),'#ff9d62:9')
    }
    for(let j=-3;j<=3;j++){
      const u=j*1.075+.16
      for(const [w,t,lift,m] of [[.423,.16,.027,'#b42407:9'],[.346,.226,.042,j===-1||j===2?'#19333f:9':'#071622:9']]){
        const d=lift+(tag&&j===0?.038:0)
        g.quad(win(u-w,t,d),win(u+w,t,d),win(u+w-.078,1-t,d),win(u-w+.078,1-t,d),m)
      }
    }
    // Twin reflective strips on the casing connect with the ends of the
    // retrieval straps. Around the moulded shoulder they rake toward the keel.
    for (const u of [-3.74,4.07]) {
      const p=(d,h)=>[x+s*(1.674-.41*h),13.99+.37*h,z+u+d]
      g.quad(p(-.113,0),p(.113,0),p(.113,1),p(-.113,1),'ivory')
      g.quad(win(u-.116,.09,.047),win(u+.116,.09,.047),win(u+.113,1,.024),win(u-.113,1,.024),'pearl')
    }
    // The recessed black rubber track continues around the end windows.
    for(const h of [-1,1]){
      const shoulder=(x0,z0,t)=>[x+s*x0*(1.98-.33*t+.018),13.28+.71*t,z+h*z0*(6.82-.58*t)]
      const a=h===1?.69:.64,b=h===1?.91:.87,foot=h===1?.85:.88
      g.quad(shoulder(1,a,.22),shoulder(foot,b,.22),shoulder(foot,b,.76),shoulder(1,a,.76),'#2a2022:9')
    }
  }
  // White reflective boarding strips and recessed breather hatches.
  for(const u of [-3.79,3.79]){
    // A continuous chamfer beds the raised hatch into the curved roof.
    const ring=(y,w,d)=>[[x-w,y,z+u-d],[x+w,y,z+u-d],[x+w,y,z+u+d],[x-w,y,z+u+d]]
    const foot=ring(14.44,.76,.53),rim=ring(14.562,.6,.38)
    for(let i=0;i<4;i++){
      const j=(i+1)%4
      g.quad(foot[i],foot[j],rim[j],rim[i],'#ffd4a2:9')
    }
    g.quad(...rim,'#b43913:9')
    g.quad(...ring(14.574,.54,.31),'#fa4600:9')
    // Twin transverse vent slots leave a solid border around the lid.
    for(const d of [-.106,.106]){
      const slot=(w,v)=>[x+w,14.583,z+u+d+v]
      g.quad(slot(-.36,-.037),slot(.36,-.037),slot(.36,.037),slot(-.36,.037),'#6d230f:12')
    }
  }
  // A low raised wheelhouse sits between the two access hatches. Use
  // one continuous strake per face rather than three stacked solid boxes.
  if (!tag && Math.abs(z)%5!==2) {
    const hood=(w,h,d)=>[x+side*w,14.47+h,z-.63+d]
    const ring=[[-.74,-1.2],[.74,-1.2],[.74,1.2],[-.74,1.2]]
    for(let i=0;i<4;i++){
      const [a,b]=ring[i],[c,d]=ring[(i+1)%4]
      const window=(u,v,t)=>hood(u*(1-.16*t),t,v*(1-.23*t))
      for(const [low,high,m] of [[0,.24,'#fa4502:9'],[.24,.48,'#0f2636:9'],[.48,.55,'#ff6809:9']]){
        g.quad(window(a,b,low),window(c,d,low),window(c,d,high),window(a,b,high),m)
      }
    }
    g.quad(hood(-.676,.55,-1.05),hood(.676,.55,-1.05),hood(.676,.55,1.05),hood(-.676,.55,1.05),'#fc4f06:9')
  }
  if(tag){
    g.box(x,14.67,z-.85,1.72,.49,2.09,'orange')
    g.box(x,14.972,z-.85,1.66,.21,1.97,'darkglass')
    g.box(x,15.13,z-.85,1.77,.115,2.11,'ivory')
    for(const s of [-1,1]){
      g.tube([x+s*.76,14.59,z+1.01],[x+s*.76,14.59,z+2.95],.046,'chrome',6)
      for(const u of [-1.72,.02])g.box(x+s*.799,14.971,z+u,.092,.21,.092,'orange')
    }
  }
  g.tag(0)
  // The falls and booms stay with the ship after a release.
  for(const h of [-1,1]){
    const az=z+h*4.57
    // The first two davits sit on the narrowing bow. The roots follow the
    // same frame slopes as the shell, with a small overlap into the plating.
    const root=Math.min(28.94,28.52+(az+116)*(az< -116?1.2/14:.4/15))
    // A folded tapered steel knee transfers load into the side shell.
    const plate=(a,b,c,d,m)=>g.quad([side*a[0],a[1],az+a[2]],[side*b[0],b[1],az+b[2]],
        [side*c[0],c[1],az+c[2]],[side*d[0],d[1],az+d[2]],m)
    for(const d of [-.19,.19]){
      plate([root,14.65,d],[29.2,14.65,d],[30.25,17.29,d],[29.42,17.29,d],'pearl')
      plate([29.92,16.80,d],[30.92,16.64,d],[30.94,17.03,d],[30.21,17.29,d],'white')
    }
    plate([root,14.65,-.19],[root,14.65,.19],[29.42,17.29,.19],[29.42,17.29,-.19],'steel')
    plate([29.2,14.65,-.19],[29.2,14.65,.19],[30.25,17.29,.19],[30.25,17.29,-.19],'#acbec7')
    plate([29.42,17.29,-.19],[29.42,17.29,.19],[30.25,17.29,.19],[30.25,17.29,-.19],'white')
    plate([30.21,17.29,-.19],[30.21,17.29,.19],[30.94,17.03,.19],[30.94,17.03,-.19],'white')
    plate([30.92,16.64,-.19],[30.92,16.64,.19],[30.94,17.03,.19],[30.94,17.03,-.19],'steel')
    plate([29.92,16.8,-.19],[29.92,16.8,.19],[30.92,16.64,.19],[30.92,16.64,-.19],'#5b6770')
    // Compression cradle with a dark resilient pad under each keel.
    plate([root,11.56,-.24],[30.51,11.56,-.24],[30.51,11.56,.24],[root,11.56,.24],'pearl')
    plate([root,11.25,-.24],[30.51,11.25,-.24],[30.51,11.25,.24],[root,11.25,.24],'#98aeb9:9')
    plate([30.51,11.56,-.24],[30.51,11.56,.24],[30.51,11.25,.24],[30.51,11.25,-.24],'pearl')
    for(const d of [-.24,.24]){
      plate([root,11.56,d],[30.51,11.56,d],[30.51,11.25,d],[root,11.25,d],'pearl')
      plate([29.15,11.33,d],[30.4,11.33,d],[29.26,10.4,d],[root,10.4,d],'#bfced2:9')
    }
    plate([29.02,10.88,-.12],[29.02,11.10,.12],[30.44,11.303,.12],[30.5,11.27,-.12],'steel')
    // Crossed ribbons keep the fall and both bridle legs visible end-on.
    const cable=(a,b,r)=>{
      const edge=(p,dx,dz)=>[p[0]+dx,p[1],p[2]+dz]
      g.quad(edge(a,0,-r),edge(a,0,r),edge(b,0,r),edge(b,0,-r),'navy')
      g.quad(edge(a,-r,0),edge(a,r,0),edge(b,r,0),edge(b,-r,0),'steel')
    }
    const block=(w,y,d)=>[side*(30.09+w),y,az+d]
    const top=block(0,15.54,0),eye=block(0,15.14,0)
    const cheek=[block(-.09,15.35,-.15),block(-.09,15.35,.15),block(.12,15.35,0)]
    for(let i=0;i<3;i++){
      const a=cheek[i],b=cheek[(i+1)%3]
      g.tri(top,a,b,'steel')
      g.tri(eye,b,a,'#5b6770')
    }
    cable([side*30.64,16.85,az],top,.047)
    // The inner leg clears the hatch, the outer follows the narrowing end.
    cable(eye,[x+side*.94,14.39,z+h*3.73],.032)
    cable(eye,[x+side*.47,14.34,z+h*5.41],.032)
  }
}
export function draw(g){
  const starboard=[-117,-99,-81,-63,-45,-27,-10,7,23,39,55,71,87,103,119]
  const port=[-117,-98,-79,-60,-42,-24,-6,12,30,48,66,84,102,119]
  for(const z of starboard)tender(g,1,z,z===-10?4:0)
  for(const z of port)tender(g,-1,z,z===30?22:0)
}

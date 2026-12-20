// Odyssey's stern flight deck. All dimensions below are in metres from the
// centre of the landing H. Only the airframe and rotor move with the vehicle.
const pi=Math.PI, tau=2*pi, cos=Math.cos, sin=Math.sin
const ink='#092036:9', enamel='#f64a12:9', vermilion='#bc321d:12'
const gold='#ffbc38:12', zinc='#81969d', gunmetal='#273641:12'
const seal='#0a131c:12', ceramic='#e5e6db:12'
function deck(g) {
  const P=(r,t,y)=>[r*cos(t),y,r*sin(t)]
  function ring(r,R,y,m,n=80) {
    for(let i=0;i<n;i++) {
      const a=tau*i/n,b=tau*(i+1)/n
      g.q(P(r,a,y),P(R,a,y),P(R,b,y),P(r,b,y),m)
    }
  }
  function stripe(x,z,w,d,y,m) {
    g.q([x-w/2,y,z-d/2],[x+w/2,y,z-d/2],[x+w/2,y,z+d/2],[x-w/2,y,z+d/2],m)
  }
  // Octagonal anti-skid tiles. A small shift in pigment from plate to
  // plate breaks up the reflected light over this 30-metre expanse.
  const finish=['#24515b:12','#26545c:12','#22505a:12','#24535c:12','#26545d:12']
  const edge=z=>Math.min(15,21.2-Math.abs(z))
  for(let j=-8;j<8;j++){
    const l=Math.max(-15,j*2),r=Math.min(15,j*2+2)
    const cuts=l===-8?[l,-6.2,r]:l===6?[l,6.2,r]:[l,r]
    for(let h=1;h<cuts.length;h++){
      const a=cuts[h-1],b=cuts[h]
      for(let i=-8;i<8;i++){
        const p=(k,z)=>[Math.max(-edge(z),Math.min(edge(z),2*k)),.026,z]
        const A=p(i,a),B=p(i+1,a),C=p(i+1,b),D=p(i,b)
        const m=finish[((i+11)*39+(j+13)*(i+18)*77)%5]
        if(B[0]>A[0])g.t(A,B,C,m)
        if(C[0]>D[0])g.t(A,C,D,m)
      }
    }
  }
  const rim=[[6.2,-15], [15,-6.2], [15,6.2], [6.2,15], [-6.2,15], [-15,6.2],[-15,-6.2],[-6.2,-15]]
  for(let i=0;i<8;i++) {
    const l=rim[i],r=rim[(i+1)%8]
    const p=(f,y,k)=>[(l[0]+(r[0]-l[0])*f)*k,y,(l[1]+(r[1]-l[1])*f)*k]
    g.q(p(0,.026,1),p(1,.026,1),p(1,.008,1.012),p(0,.008,1.012),zinc)
    g.q(p(0,.03,.976),p(1,.03,.976),p(1,.03,.994),p(0,.03,.994),ceramic)
    for(let j=0;j<8;j++) {
      const f=j/8
      g.q(p(f,.035,.938),p(f+.045,.035,.938),p(f+.068,.035,.958),p(f+.023,.035,.958),gold)
    }
    for(let j=0;j<3;j++) {
      const a=p(j/3,.088,1.018)
      const cap=(k,r,y)=>[a[0]+r*cos(k*pi/2+pi*i/4),y,a[2]+r*sin(k*pi/2+pi*i/4)]
      for(let k=0;k<4;k++)g.q(cap(k,.24,.006),cap(k+1,.24,.006),cap(k+1,.15,.132),cap(k,.15,.132),gunmetal)
      g.q(cap(0,.15,.132),cap(1,.15,.132),cap(2,.15,.132),cap(3,.15,.132),'#4ce6bc:5')
    }
  }
  for(let j=-7;j<=7;j++){
    const r=2*j, span=Math.min(14.64,20.72-Math.abs(r))
    stripe(r,0,.019,span*2,.03,'#112f39:12')
    stripe(0,r,span*2,.019,.032,'#112f39:12')
  }
  ring(9.49,9.99,.041,gold)
  ring(13.42,13.56,.042,ceramic)
  for(let i=0;i<36;i++) {
    const a=tau*i/36, k=i%3===0?.043:.029
    const r=i%3===0?12.61:12.98
    g.q(P(r,a,.044),P(13.28,a,.044),P(13.28,a+k,.044),P(r,a+k,.044),ceramic)
  }
  // Bold centre mark, paired aiming bars and directional entry chevrons.
  for(const s of [-1,1]) {
    stripe(s*2.51,0,1.28,8.4,.049,ceramic)
    stripe(s*11.62,0,1.64,.44,.046,ceramic)
    stripe(0,s*11.62,.44,1.64,.046,ceramic)
    for(const z of [-18.8,-17.6,-16.4]) g.q([0,.025,z+.88],[s*1.57,.025,z],[s*1.57,.025,z+.38],[0,.025,z+1.26],'ivory')
  }
  stripe(0,0,3.74,1.32,.049,ceramic)
  for(let i=0;i<12;i++) {
    const p=P(i%2?8.15:6.9,tau*(i+.5)/12,.042)
    for(let j=0;j<8;j++) {
      const q=k=>[p[0]+.164*cos(k*pi/4),.053,p[2]+.164*sin(k*pi/4)]
      g.t([p[0],.053,p[2]],q(j),q(j+1),gunmetal)
    }
    g.b(p[0],.064,p[2],.26,.023,.043,'steel',i*pi/6)
  }
  // The touch-down circle has recessed radial hardware, a paired approach
  // path and a narrow red hold line outside each of the two boarding zones.
  for(const sign of [-1,1]){
    for(const side of [-1,1]){
      stripe(sign*9.32,side*1.32,11.05,.08,.055,'ivory')
      for(let j=0;j<8;j++){
        const x=sign*(4.62+j*1.26)
        stripe(x,side*1.49,.81,.108,.056,vermilion)
      }
      for(let j=0;j<4;j++){
        const x=sign*(4.35+j*2.51)
        g.q([x,.057,side*.11],[x+sign*.47,.057,side*.65],
          [x+sign*.71,.057,side*.65],[x+sign*.24,.057,side*.11],'#cfcbb0')
      }
    }
    for(let i=0;i<20;i++){
      const angle=pi*(i+.5)/20+(sign<0?pi:0)
      const disk=j=>[10.68*cos(angle)+.073*cos(tau*j/6),.058,10.68*sin(angle)+.073*sin(tau*j/6)]
      for(let k=1;k<5;k++)g.t(disk(0),disk(k),disk(k+1),gunmetal)
    }
  }
  // Paired liferaft capsules, strapped into their launching cradles.
  // The promenade component supplies the continuous outer rail.
  for(const side of [-1,1]) for (const z of [8.9,11.1]) {
    const x=side*22.75
    const end=(d)=>[x+side*d,.81,z]
    // Turn the raft canister as a single watertight skin. The straps are
    // integral raised bands and no end caps are buried inside the assembly.
    for(const k of [-1,1]) {
      const rings=[[0,.61],[.733,.61,'pearl'],[.778,.631,'navy'],[.89,.631,'orange'],
        [1.28,.61,'pearl'],[1.48,.465,'ivory'],[1.52,.341,'pearl']]
      const p=(i,j)=>[x+side*k*rings[i][0],.81+rings[i][1]*cos(tau*j/10),z+rings[i][1]*sin(tau*j/10)]
      for(let j=0;j<10;j++){
        for(let i=1;i<rings.length;i++)g.q(p(i-1,j),p(i,j),p(i,j+1),p(i-1,j+1),rings[i][2])
        g.t(p(6,j),p(6,j+1),end(k*1.52),'pearl')
      }
      g.b(x+k*.821,.157,z,.154,.313,1.36,gunmetal)
      for(const s of [-1,1])g.b(x+k*.821,.413,z+s*.52,.142,.522,.114,'steel',0,s*.34)
    }
    g.b(x,.794,z-.609,1.169,.247,.037,'navy')
    for(let i=-2;i<=2;i++)g.b(x+.184*i,.812,z-.631,.099,.131,.024,'ivory',0,0,.29)
    g.s(x,.712,z,3.045,1.424,1.29)
  }
  // Deck fire stations. Recessed red cabinets, brass hose reels and nozzles.
  for (const s of [-1,1]) {
    const x=s*22.8,z=-13.2
    g.b(x,.14,z,2.26,.28,1.22,'pearl')
    g.b(x,.91,z,2.08,1.32,1.07,'red')
    g.b(x,1.62,z,2.21,.11,1.16,'ivory')
    g.b(x,.92,z+.552,1.92,1.14,.049,vermilion)
    g.b(x,.97,z+.59,.054,1.14,.08,'steel')
    for(const k of [-1,1]) g.b(x+k*.16,.97,z+.64,.075,.33,.08,'ivory')
    g.c([x,1.67,z],[x,1.99,z],.13,'brass')
    g.c([x,1.99,z],[x-s*.76,2.19,z+.12],.11,'red',8,.163)
    g.c([x-s*.76,2.19,z+.12],[x-s*.97,2.25,z+.154],.17,'rubber',8,.113)
    g.s(x,.93,z,2.16,1.86,1.14)
  }
  // Fabric windsock hangs from a pivoting hoop over the port side.
  const mast=[-22.5,0,3.1]
  g.c(mast,[-22.5,5.85,3.1],.1,'chrome',8,.057)
  g.c(mast,[-22.5,.41,3.1],.37,'pearl',8,.17)
  g.c([-22.5,5.85,3.1],[-22.5,5.98,3.1],.109,'red')
  g.s(-22.5,2.9,3.1,.24,5.8,.24)
  function cone(i,j) {
    const a=tau*j/12,r=.49-.059*i
    return [-22.5+.14*i+r*cos(a),5.24-.048*i*i+r*sin(a),3.73+.61*i-.05*cos(a)]
  }
  for(let j=0;j<12;j++) {
    if (j%3===0) g.c([-22.5,5.24,3.1],cone(0,j),.017,'chrome',4)
    for(let k=0;k<5;k++) g.q(cone(k,j),cone(k,j+1),cone(k+1,j+1),cone(k+1,j),k%2?'ivory':'orange')
  }
}

function body(g) {
  // Cross sections are [station, beam, keel, roof, sill, top of glazing].
  // Twin curved windshields wrap down over a short rounded nose.
  const frames=[
    [-3.76,.21,1.24,1.59,1.39,1.54],[-3.64,.62,1,1.96,1.41,1.87],
    [-3.38,.94,.87,2.29,1.42,2.18],[-2.96,1.17,.77,2.62,1.44,2.48],
    [-2.44,1.34,.71,2.89,1.45,2.7],[-1.88,1.435,.675,3.02,1.465,2.8],
    [-1.67,1.47,.65,3.075,1.476,2.825],[-.48,1.51,.63,3.12,1.49,2.84],
    [-.305,1.515,.625,3.14,1.495,2.84],[1.42,1.47,.66,3.12,1.53,2.79],
    [1.59,1.439,.695,3.095,1.55,2.75],[2.48,1.181,.865,2.917,1.67,2.63],
    [2.72,1.041,1.01,2.81,1.73,2.57],[3.45,.61,1.405,2.594,1.91,2.36],
    [3.84,.416,1.68,2.485,2,2.32]
  ]
  const shell=(i,s)=>{
    const a=frames[i], z=a[0],w=a[1],b=a[2],h=a[3],l=a[4],u=a[5]
    const x=(f,y)=>[s*w*f,y,z], d=l-b
    return [x(0,b),x(.49,b+.033*d),x(.77,b+.154*d),x(.917,b+.374*d),x(.961,b+.54*d),
      x(.979,b+.63*d),x(.99,l-.09*d),x(.996,l),x(1,l+.45*(u-l)),x(.944,u-.094*(u-l)),
      x(.887,u),x(.716,u+.68*(h-u)),x(.398,h-.064*(h-u)),x(0,h)]
  }
  for(const s of [-1,1]) {
    // Area-continuous normals run across the glazing and the compound curves
    // of the nose. Window seals and door frames retain their own hard edges.
    const skin=frames.map((frame,i)=>{
      const row=shell(i,s),left=shell(Math.max(0,i-1),s),right=shell(Math.min(i+1,frames.length-1),s)
      return row.map((p,k)=>{
        const a=row[Math.max(0,k-1)], b=row[Math.min(13,k+1)]
        const tx=b[0]-a[0],ty=k===0||k===13?0:b[1]-a[1]
        const dx=right[k][0]-left[k][0],dy=right[k][1]-left[k][1],dz=right[k][2]-left[k][2]
        return [p[0],p[1],p[2],s*ty*dz,-s*tx*dz,s*(tx*dy-ty*dx)]
      })
    })
    for(let i=0;i<frames.length-1;i++){
      const a=skin[i],b=skin[i+1]
      for(let k=0;k<13;k++) {
        const screen=i<5 && k>=7
        const window=(i===6 || i===8 || i===10) && k>=7 && k<10
        const open=s===1&&i===8&&k>=3&&k<10
        if(open)continue
        let m=k<3?ink:k===3?'white':k===4?'brass':k<7?enamel:k>=10?'pearl':enamel
        if(i>10 && k>4 && k<11) m=k===5?'ivory':enamel
        if(screen) m=k<=10?'#042239:1':k===11?'#083453:1':'#123450:1'
        else if(window) m='#062637:1'
        else if(i===5&&k>=7&&k<11) m=ink
        g.q(a[k],a[k+1],b[k+1],b[k],m)
      }
    }
    for(const i of [0,14]) {
      const a=shell(i,s),center=[0,(a[0][1]+a[13][1])*.5,a[0][2]-(i===0?.031:0)]
      for(let k=0;k<13;k++) g.t(a[k],a[k+1],center,i===0?(k<7?ink:seal):enamel)
    }
    // Thin seals around the cockpit, windscreens and sliding passenger door.
    for(const i of [5,6,7,8,9,10,11]){
      const a=shell(i,s)
      g.l(a.slice(7,i===5?14:11),.035,i===5?'pearl':seal,5)
    }
    const nose=skin.slice(0,6)
    g.l(nose.map(x=>x[7]),.039,seal,5)
    g.l(nose.map(x=>x[10]),.024,seal,5)
    g.l(nose.map(x=>x[12]),.018,seal,5)
    if(s===1)g.l(nose.map(x=>x[13]),.046,'pearl',6)
    // Recessed window reveals curve around the upper corners, away
    // from the bright moulding. Keep a slim enamel pillar at the seam.
    for(const i of [6,8,10]){
      if(i===8&&s===1)continue
      const a=skin[i],b=skin[i+1]
      const pt=(k,t)=>{
        const l=a[k],r=b[k]
        return [l[0]+(r[0]-l[0])*t+s*.011,l[1]+(r[1]-l[1])*t+.004,l[2]+(r[2]-l[2])*t]
      }
      for(const sign of [-1,1]){
        const k=sign===1?1:0
        g.t(pt(10,k),pt(10,k-sign*.107),pt(9,k),seal)
      }
    }
    for(const i of [6,8,10]) {
      const l=shell(i,s),r=shell(i+1,s)
      if(s===1&&i===8)continue
      g.c(l[7],r[7],.029,seal,5)
      g.c(l[10],r[10],.032,seal,5)
    }
    // Polish on the lower rub rail, panel pins, cockpit door seal and
    // diagonally-striped threshold. They all stay in the aircraft frame.
    for(const i of [2,3,4,5,6,7,9,10,11]){
      const a=shell(i,s),b=shell(i+1,s)
      const pin=(t,dy,shift=0)=>[a[6][0]*(1-t)+b[6][0]*t+s*(.009+shift),
        a[6][1]*(1-t)+b[6][1]*t+dy,a[6][2]*(1-t)+b[6][2]*t]
      for(let j=0;j<3;j++){
        const u=(j+.5)/3, d=.015/(b[6][2]-a[6][2])
        g.q(pin(u-d,0),pin(u,.014,.002),pin(u+d,0),pin(u,-.014),'chrome')
      }
      g.q(pin(0,-.031),pin(1,-.031),pin(1,-.046),pin(0,-.046),'navy')
    }
    g.b(s*1.488,1.348,-.739,.081,.093,.32,seal)
    for(const z of [-.838,-.64])g.b(s*1.55,1.358,z,.069,.037,.034,gunmetal)
    g.b(s*1.58,1.365,-.739,.039,.041,.238,'chrome')
    const jamb=[skin[6][7],skin[6][5],skin[6][4],skin[7][4],skin[7][5],skin[7][7]]
    g.l(jamb,.013,seal,4)
    // Locate fittings and paint along a curved panel between two stations.
    const panel=(i,k,u,v)=>{
      const a=skin[i][k],b=skin[i+1][k],c=skin[i+1][k+1],d=skin[i][k+1]
      const axis=j=>(a[j]*(1-u)+b[j]*u)*(1-v)+(d[j]*(1-u)+c[j]*u)*v
      return [axis(0)+s*.015,axis(1),axis(2)]
    }
    // The two hinge leaves bridge the curved forward pillar to a common
    // vertical pin axis. Keep the upper leaf off the pilot's side glass.
    for(const [k,a,b] of [[5,.16,.56],[7,.76,.92]]){
      const pin=(v,d=0)=>[skin[6][8][0]+s*.044,panel(5,k,1,v)[1]+d,frames[6][0]]
      const foot=(v,u=.36)=>{
        const p=panel(5,k,u,v)
        return [p[0]-s*.021,p[1],p[2]]
      }
      g.q(foot(a),pin(a),pin(b),foot(b),gunmetal)
      for(const v of [a,b])g.t(foot(v),pin(v),foot(v,1),'steel')
      g.q(foot(a,1),pin(a),pin(b),foot(b,1),gunmetal)
      g.c(pin(a,-.012),pin(b,.012),.027,'chrome',5)
    }
    if(s===1){
      // Return the roof skin down to the boarding light's ceiling panel.
      g.q(shell(8,s)[10],shell(9,s)[10],[1.4235,2.786,1.38],[1.4235,2.786,-.28],ink)
    }
    // Narrow three-tone rescue flashes wrap around the aft quarter.
    for(const [u,m] of [[.01,'white'],[.295,ink],[.58,'white']]){
      for(let k=7;k<10;k++){
        const low=u+(k-7)*.071,high=low+.071
        g.q(panel(12,k,low,0),panel(12,k,low+.172,0),panel(12,k,high+.172,1),panel(12,k,high,1),m)
      }
    }
    // Twin turbine fairings with shadowed intakes and flared metal exhausts.
    const x=s*.642
    const profile=[[-.97,3.035,.199],[-.88,3.062,.321],[-.68,3.097,.41],[-.16,3.133,.465],
      [1.09,3.127,.45],[1.64,3.058,.394],[2.09,2.987,.293]]
    const fp=(i,j)=>{
      const p=profile[i],a=tau*j/12
      return [x+p[2]*cos(a),p[1]+p[2]*.94*sin(a),p[0],cos(a),sin(a)/.94,i<2?-.4:i>4?.16:0]
    }
    for(let j=0;j<12;j++){
      g.t(fp(0,j),fp(0,j+1),[x,3.036,-.971],ink)
      for(let k=0;k<profile.length-1;k++)g.q(fp(k,j),fp(k,j+1),fp(k+1,j+1),fp(k+1,j),k===0?'chrome':k===1?'navy':k<4?'pearl':enamel)
    }
    // Annular exhaust mouth. Light catches the rolled lip above a dark
    // inner cone instead of a black disc glued over a polished cylinder.
    const exhaust=[[2.113,2.992,.268],[2.42,3.14,.224],[2.54,3.176,.231],
      [2.551,3.179,.188],[2.32,3.106,.172]]
    const mouth=(i,j)=>{
      const [z,y,r]=exhaust[i],a=tau*j/12
      return [x+r*cos(a),y+r*sin(a),z]
    }
    for(let j=0;j<12;j++){
      g.q(fp(6,j),fp(6,j+1),mouth(0,j+1),mouth(0,j),gunmetal)
      for(let k=0;k<4;k++)g.q(mouth(k,j),mouth(k,j+1),mouth(k+1,j+1),mouth(k+1,j),k===0?'#666359:2':k===1?'steel':k===2?'chrome':'#161a1e:0')
      g.t(mouth(4,j),mouth(4,j+1),[x,3.01,2.268],'#06080a:0')
    }
    // Raised cooling louvres. Bend each one over the chine of the intake
    // moulding so both feet meet the skin even as the fairing tapers aft.
    function vent(z,v,lip){
      const j=s>0?0:6, t=(z+.16)/1.25, f=Math.abs(v)
      const p=i=>{
        const a=fp(i,j),b=fp(i,j+Math.sign(v)*s)
        return [a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f]
      }
      const a=p(3),b=p(4)
      return [a[0]+(b[0]-a[0])*t+s*lip,a[1]+(b[1]-a[1])*t,z]
    }
    for(let j=0;j<6;j++){
      const slot=(v,d,h)=>vent(.11+j*.127-.068*v+d,v,h)
      for(const [a,b] of [[-.41,0],[0,.94]]){
        g.q(slot(a,0,.005),slot(b,0,.005),slot(b,.083,.005),slot(a,.083,.005),seal)
        g.q(slot(a,-.007,-.003),slot(b,-.007,-.003),slot(b,.022,.033),slot(a,.022,.033),'steel')
        g.q(slot(a,.022,.033),slot(b,.022,.033),slot(b,.027,.006),slot(a,.027,.006),gunmetal)
      }
    }
    // Splayed skid legs, swept toes, non-slip steps and a pair of landing lamps.
    const shoe=[[1.265,.455,-2.79],[1.303,.264,-2.613],[1.321,.182,-2.48],[1.36,.135,-2.24],[1.36,.135,2.04],[1.36,.166,2.35]]
    g.l(shoe.map(p=>[s*p[0],p[1],p[2]]),.087,'rubber',7)
    g.c([s*1.265,.455,-2.79],[s*1.29,.327,-2.671],.092,enamel,7)
    for(const z of [-1.56,1.38]) {
      g.c([s*.78,.876,z],[s*1.36,.155,z+.08],.093,'pearl',8)
      g.c([s*1.36,.13,z-.15],[s*1.36,.13,z+.2],.104,gunmetal,8)
      g.c([s*1.1,.51,z],[s*1.588,.51,z],.054,'steel',6)
    }
    g.b(s*1.59,.496,-.079,.214,.072,3.13,'steel')
    g.b(s*1.59,.544,-.079,.175,.026,3.05,'rubber')
    g.c([s*.5,1.156,-3.39],[s*.5,1.091,-3.689],.145,gunmetal,9,.12)
    g.c([s*.5,1.091,-3.689],[s*.5,1.089,-3.708],.115,'chrome',10)
    g.c([s*.5,1.089,-3.708],[s*.5,1.086,-3.724],.084,'light',10,.078)
    // Anti-slip treads are inset in the boarding step.
    for (let j=0;j<11;j++){
      const z=-1.403+j*.259
      g.q([s*1.511,.559,z],[s*1.667,.559,z],[s*1.667,.559,z+.054],[s*1.511,.559,z+.054],'steel')
    }
  }
  // Hoist and cable at the aft edge of the open doorway. The two tubular
  // braces run back to the aircraft, leaving the opening free below them.
  for (const z of [.53,1.296]) g.c([.924,2.986,z],[1.727,3.055,1.015],.047,'steel',6)
  g.c([1.701,3.046,.779],[1.701,3.046,1.299],.171,gunmetal,10)
  for (const z of [.756,1.326]) g.c([1.701,3.046,z-.038],[1.701,3.046,z+.038],.208,gold,10)
  for(const sign of [-1,1]){
    const z=1.041+sign*.323
    g.c([1.701,3.046,z],[1.701,3.046,z+sign*.015],.141,seal,8,.117)
    g.c([1.701,3.046,z+sign*.015],[1.701,3.046,z+sign*.045],.074,'steel',6,.052)
  }
  g.c([1.794,2.931,1.169],[1.794,2.49,1.169],.018,'steel',5)
  g.c([1.794,2.554,1.169],[1.794,2.401,1.169],.059,'rubber',6,.071)
  const hook=[[1.794,2.415,1.169],[1.724,2.325,1.169],[1.781,2.252,1.169],[1.859,2.287,1.169],[1.865,2.338,1.169]]
  g.l(hook,.019,gold,5)
  // Two articulated windscreen wipers follow the forward glazing.
  for (const s of [-1,1]) {
    const arm=[[s*.56,1.406,-3.68],[s*.791,1.689,-3.547],[s*.960,1.904,-3.38],[s*.980,2.029,-3.293]]
    g.l(arm,.015,gunmetal,5)
    g.l([[s*.806,1.849,-3.498],[s*.942,1.953,-3.38],[s*1.075,2.207,-3.091]],.026,'rubber',5)
    g.c([s*.57,1.421,-3.662],[s*.57,1.421,-3.719],.052,'steel',6)
  }
  // Open starboard boarding doorway. A shadowed passenger cell, upholstered
  // seats, brass grab handles and contrasting tread frame the entrance.
  g.b(.17,1.007,.565,2.49,.083,1.75,gunmetal)
  g.b(1.394,.994,.56,.292,.112,1.736,'chrome')
  g.b(1.419,1.057,.56,.207,.026,1.707,gold)
  g.b(.044,1.888,.56,.13,1.76,1.77,'#08111a:0')
  for(let i=0;i<10;i++){
    const z=-.244+.162*i
    g.q([1.331,1.072,z],[1.502,1.072,z+.078],[1.502,1.072,z+.147],[1.331,1.072,z+.069],'rubber')
  }
  // Convex brass grab rail and discreet overhead courtesy light.
  g.b(.758,2.757,.55,1.331,.058,1.66,ink)
  g.b(.828,2.718,.55,.175,.024,1.18,'light')
  for(const z of [-.235,1.339]){
    g.c([1.018,2.738,z],[1.018,2.574,z],.026,'chrome',5)
  }
  g.c([1.018,2.574,-.235],[1.018,2.574,1.339],.034,'brass',6)
  for(const z of [-.287,1.398]) {
    g.b(.762,1.897,z,1.4,1.76,.047,'#1e2936:0')
    const plane=z<0?z+.025:z-.025
    for(let k=0;k<4;k++){
      const x=.292+k*.249
      g.q([x,1.187,plane],[x+.014,1.187,plane],[x+.014,2.651,plane],[x,2.651,plane],'#475462:0')
    }
    for(const [y,m] of [[2.336,'#e8c277:9'],[2.421,'#6c7781:0'],[2.465,'#535f68:0']]){
      g.q([.727,y,plane],[1.271,y,plane],[1.271,y+.022,plane],[.727,y+.022,plane],m)
    }
    g.l([[1.414,1.103,z],[1.5,1.235,z],[1.515,2.35,z],[1.41,2.588,z]],.031,gold,5)
    g.b(1.28,1.848,z,.211,.066,.061,'chrome')
    g.b(1.33,1.848,z,.197,.038,.073,seal)
  }
  for(const z of [.105,.91]) {
    g.b(.609,1.191,z,.582,.3,.526,seal)
    g.b(.607,1.375,z,.717,.136,.665,'#64301d:11')
    g.b(.66,1.476,z,.726,.099,.647,'#ad6336:11')
    g.b(.315,1.825,z,.16,.774,.656,'#7f371f:11',0,0,.127)
    g.b(.263,2.298,z,.157,.214,.439,'#ab653a:11')
    for(let j=0;j<5;j++){
      const y=1.612+j*.104,x=.411-(y-1.825)*.128
      g.q([x,y,z-.279],[x,y,z+.279],[x-.002,y+.012,z+.279],[x-.002,y+.012,z-.279],'#401c14:0')
    }
    g.q([.396,2.141,z-.273],[.396,2.141,z-.182],[.505,1.556,z+.283],[.505,1.556,z+.192],seal)
    g.b(.483,1.71,z+.108,.051,.087,.116,'steel',0,.66)
    g.b(.514,1.71,z+.108,.021,.04,.066,'red',0,.66)
  }
  // Forward-looking search camera on a two-axis belly gimbal.
  g.c([0,.973,-2.866],[0,.718,-2.866],.169,'steel',8)
  g.e(0,.607,-2.866,.269,.254,.269,'ivory',10,6)
  for(const s of [-1,1]){
    g.l([[s*.195,.827,-2.866],[s*.286,.754,-2.866],[s*.286,.607,-2.866]],.046,gunmetal,6)
    g.c([s*.246,.607,-2.866],[s*.324,.607,-2.866],.077,'steel',8,.068)
    g.c([s*.323,.607,-2.866],[s*.338,.607,-2.866],.044,seal,6,.036)
  }
  g.c([0,.614,-3.055],[0,.61,-3.168],.155,'navy',10,.123)
  g.c([0,.61,-3.168],[0,.61,-3.181],.09,'glass',10)
}

function tail(g) {
  // Tapered monocoque boom, swept horizontal stabiliser, ducted tail fan.
  const frames=[[3.44,2.05,.518],[3.85,2.09,.445],[5.08,2.228,.356],[5.27,2.248,.351],
    [6.62,2.417,.284],[6.77,2.433,.28],[6.925,2.451,.277],[7.08,2.468,.273],[7.67,2.53,.249]]
  const f=(i,j)=>{
    const a=j*tau/12,r=frames[i]
    const width=i===8?.16:r[2]
    return [width*cos(a),r[1]+r[2]*1.072*sin(a),r[0],r[2]/width*cos(a),sin(a)/1.072,.065-.11*sin(a)]
  }
  for(let j=0;j<12;j++)for(let i=0;i<frames.length-1;i++) {
    const m=i===4||i===6?'ivory':i===5?'red':i===2?'gold':j<6?'pearl':j===6||j===11?'orange':'navy'
    g.q(f(i,j),f(i,j+1),f(i+1,j+1),f(i+1,j),m)
  }
  // Stencil on the white band of the conical tail boom. Both sides have
  // independent reading directions. Paint follows the tapered skin.
  for(const s of [-1,1]){
    const print=(x,y)=>{
      const u=.48-s*(x-2.33)*.19
      const r=.445-.089*u
      const v=.085+.849*y
      return [s*(r*(1-.134*v)+.005),2.09+.138*u+r*.536*v,3.85+1.23*u]
    }
    function mark(x,y,a,b){g.q(print(x,y),print(a,y),print(a,b),print(x,b),ink)}
    for(const x of [0,2.71]){
      mark(x,.15,x+.159,.85);mark(x+.61,.15,x+.77,.85)
      mark(x,0,x+.77,.15);mark(x,.85,x+.77,1)
    }
    mark(.999,0,1.16,1);mark(1.16,.85,1.61,1);mark(1.16,0,1.61,.15)
    mark(1.61,.15,1.766,.85);mark(1.983,.425,2.47,.575)
    mark(3.706,.85,4.485,1)
    g.q(print(4.31,.85),print(4.485,.85),print(4.06,0),print(3.866,0),ink)
  }
  const cy=2.656,cz=8.581
  const hoop=[[-.197,.827],[-.211,.893],[-.163,1.014],[-.086,1.116],[.086,1.116],[.163,1.014],[.211,.893],[.197,.827]]
  const fp=(n,j)=>{
    const a=tau*j/24,r=hoop[n][1],x=hoop[n][0]
    const l=hoop[Math.max(0,n-1)],h=hoop[Math.min(7,n+1)]
    const ny=h[0]-l[0],nx=l[1]-h[1]
    return [x,cy+r*sin(a),cz+r*cos(a),nx,ny*sin(a),ny*cos(a)]
  }
  for(let j=0;j<24;j++){
    for(let i=0;i<hoop.length;i++){
      const k=(i+1)%hoop.length
      g.q(fp(i,j),fp(i,j+1),fp(k,j+1),fp(k,j),i===7?gunmetal:i===0||i===6?'ivory':i===3?vermilion:enamel)
    }
  }
  for(const s of [-1,1]) {
    const wing=[[.04,2.345,5.062],[1.863,2.533,5.62],[1.926,2.55,6.035],[.076,2.372,5.904]]
    const w=(i,h)=>[s*wing[i][0],wing[i][1]+h,wing[i][2]]
    for(const h of [-.046,.047]) g.q(w(0,h),w(1,h),w(2,h),w(3,h),'pearl')
    for(let i=0;i<4;i++) g.q(w(i,-.046),w((i+1)%4,-.046),w((i+1)%4,.047),w(i,.047),i===1?'orange':ink)
    g.b(s*1.875,2.632,5.856,.111,.243,.529,'orange',-.08*s,-.27)
    g.e(s*1.911,2.773,5.789,.078,.059,.112,s>0?'#1ed2a6:5':'#e6200e:5',7,4)
  }
  // Slim wedge-shaped fairings blend the boom into the rudder.
  function foil(path,m){
    const p=(i,s)=>[path[i][2]*s,path[i][0],path[i][1]]
    for(const s of [-1,1])for(let i=1;i<path.length-1;i++)g.t(p(0,s),p(i,s),p(i+1,s),m)
    for(let i=0;i<path.length;i++){
      const j=(i+1)%path.length
      g.q(p(i,1),p(j,1),p(j,-1),p(i,-1),i===0?'ivory':m)
    }
  }
  foil([[3.421,7.916,.138],[4.466,8.756,.075],[4.531,9.316,.047],[3.446,9.257,.126],[3.545,8.658,.154]],enamel)
  foil([[1.993,7.837,.117],[1.256,8.946,.057],[1.222,9.426,.036],[1.955,9.29,.111],[1.664,8.589,.152]],ink)
  // The compass crest sits above the fan shroud, with a white cap
  // and a swept navy registration stripe aligned to the fin's rake.
  for(const s of [-1,1]){
    const p=(y,z,off=0)=>[s*(.059+.078*(4.531-y)+.028*(9.316-z)+off),y,z]
    g.q(p(4.334,8.655),p(4.376,9.298),p(4.515,9.304),p(4.452,8.757),'white')
    g.q(p(4.262,8.597),p(4.304,9.297),p(4.361,9.296),p(4.319,8.639),ink)
    const disk=(i,r,off)=>p(4.013+r*sin(i*pi/8),8.882+r*cos(i*pi/8),off)
    for(let i=0;i<16;i++){
      g.t(disk(i,.21,.002),disk(i+1,.21,.002),disk(0,0,.002),'white')
      const r=i%2?.05:i%4?.119:.179
      const R=(i+1)%2?.05:(i+1)%4?.119:.179
      g.t(disk(i,r,.006),disk(i+1,R,.006),disk(0,0,.006),i%2?ink:enamel)
    }
  }
  g.c([0,4.51,9.091],[0,4.602,9.091],.081,'#ef2315:5',7)
  // Recessed scimitar blades remain in the tail housing as the aircraft moves.
  // The swept stator carries the gearbox behind the fan disk. Both ends
  // penetrate their sockets and the front edge clears the blade tips.
  for(let j=0;j<5;j++){
    const a=(j+.18)*tau/5
    const p=(u,v,x)=>{
      const r=u?.852:.129,t=a+(u?.23:0)+v*(u?.033:.215)
      return [x,cy+r*sin(t),cz+r*cos(t)]
    }
    for(const d of [-1,1]){
      const x=.144+d*.035
      g.q(p(0,-1,x),p(0,1,x),p(1,1,x),p(1,-1,x),gunmetal)
      g.q(p(0,d,.109),p(0,d,.179),p(1,d,.179),p(1,d,.109),d===1?'steel':seal)
    }
  }
  for(let k=0;k<10;k++){
    const a=k*tau/10
    const p=(r,d,x)=>[x,cy+r*sin(a+d),cz+r*cos(a+d)]
    g.q(p(.11,-.28,-.04),p(.795,-.08,-.061),p(.799,.083,.04),p(.123,.31,.067),k%2?'steel':gunmetal)
    g.q(p(.732,-.099,-.06),p(.811,-.08,-.067),p(.811,.084,.041),p(.728,.11,.047),'ivory')
  }
  g.c([-.236,cy,cz],[.236,cy,cz],.158,'chrome',12)
  for(const s of [-1,1])g.c([s*.236,cy,cz],[s*.3,cy,cz],.164,'navy',10,.083)
}

function rotor(g) {
  g.c([0,3.012,0],[0,3.412,0],.53,'navy',14,.311)
  g.c([0,3.384,0],[0,3.512,0],.334,'steel',12,.262)
  g.c([0,3.503,0],[0,4.156,0],.108,'chrome',10)
  g.c([0,3.685,0],[0,3.79,0],.27,gunmetal,12,.334)
  g.c([0,3.789,0],[0,3.839,0],.334,'chrome',12)
  g.tag(8)
  g.c([0,4.079,0],[0,4.242,0],.313,'steel',12,.274)
  g.c([0,4.242,0],[0,4.31,0],.272,ink,12,.173)
  // Five broad, lightly twisted composite blades with swept high-vis tips.
  for(let k=0;k<5;k++){
    const a=.14+k*tau/5
    const p=(r,y,w)=>[r*cos(a)-w*sin(a),y,w*cos(a)+r*sin(a)]
    g.c(p(.225,4.143,0),p(.698,4.18,0),.084,gunmetal,7,.079)
    g.c(p(.489,4.166,0),p(.669,4.177,0),.106,'steel',7)
    g.c(p(.274,3.801,.039),p(.53,4.141,.129),.022,'chrome',5)
    g.c(p(.388,4.133,-.107),p(.417,4.188,.113),.054,'brass',6)
    const section=[[.655,4.18,-.112,.116],[.898,4.194,-.153,.157],[1.39,4.21,-.169,.178],
      [5.531,4.245,-.171,.154],[5.772,4.239,-.174,.152],[6.364,4.198,-.236,.115],
      [6.617,4.164,-.365,.034],[6.74,4.13,-.382,-.135]]
    const edge=(i,j)=>{
      const r=section[i]
      return p(r[0],r[1]+(j===0?.026:j===3?-.012:j===1?.005:-.023),j===0||j===3?r[2]:r[3])
    }
    for(let i=0;i<section.length-1;i++){
      const m=i===3||i===6?gold:i===5?'ivory':i===0?'steel':'#182630'
      for(let j=0;j<4;j++) g.q(edge(i,j),edge(i+1,j),edge(i+1,(j+1)%4),edge(i,(j+1)%4),m)
    }
    g.q(edge(0,0),edge(0,1),edge(0,2),edge(0,3),'steel')
    g.q(edge(7,0),edge(7,1),edge(7,2),edge(7,3),gold)
  }
  g.tag(0)
}

export function draw(g) {
  const xyz=p=>p.length>=6?[p[0],44+p[1],150+p[2],p[3],p[4],p[5]]:[p[0],44+p[1],150+p[2]]
  const local={
    q:(a,b,c,d,m)=>g.quad(xyz(a),xyz(b),xyz(c),xyz(d),m),
    t:(a,b,c,m)=>g.tri(xyz(a),xyz(b),xyz(c),m),
    b:(x,y,z,w,h,d,m,a=0,p=0,r=0)=>g.box(x,44+y,150+z,w,h,d,m,a,p,r),
    s:(x,y,z,w,h,d)=>g.solid(x,44+y,150+z,w,h,d),
    c:(a,b,r,m,n=8,s=r)=>g.tube(xyz(a),xyz(b),r,m,n,s),
    l:(path,r,m,n)=>g.line(path.map(xyz),r,m,n),
    e:(x,y,z,w,h,d,m,n,k)=>g.ell(x,44+y,150+z,w,h,d,m,n,k),
    tag:i=>g.tag(i)
  }
  deck(local)
  g.tag(14)
  body(local)
  tail(local)
  rotor(local)
}

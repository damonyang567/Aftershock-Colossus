// Starboard observation lounge. Local heights start at the finished floor.
// The center light of the five-bay window is the pressure-release panel.
export function draw(g) {
  const pi = Math.PI
  const cos = Math.cos, sin = Math.sin
  const p = (x,h,z) => [x,h-4,z-67.5]
  const b = (x,h,z,w,d,l,m,a=0,t=0,r=0) => g.box(x,h-4,z-67.5,w,d,l,m,a,t,r)
  const s = (x,h,z,w,d,l) => g.solid(x,h-4,z-67.5,w,d,l)
  const q = (a,b,c,d,m) => g.quad(a,b,c,d,m)
  // Only the exposed top and sides are needed on floor-standing pieces.
  function disc(x,h,z,r,H,m,n=12,R=r,cap=true) {
    const root=arc(x,h+H,z,R,0)
    const point=(radius,y,a)=>[...arc(x,y,z,radius,a),H*cos(a),r-R,H*sin(a)]
    for(let i=0;i<n;i++) {
      const a=2*pi*i/n, c=2*pi*(i+1)/n
      const u=arc(x,h+H,z,R,a), v=arc(x,h+H,z,R,c)
      if(H>.015) q(point(r,h,a),point(r,h,c),point(R,h+H,c),point(R,h+H,a),m)
      if(cap&&i>0&&i<n-1) g.tri(root,u,v,m)
    }
  }
  const blue = '#103542', petrol = '#11666b:11', walnut = '#644134'
  const hand = '#c69755', lamp = '#ffdb93'
  const arc = (x,h,z,r,a) => p(x+r*cos(a),h,z+r*sin(a))
  function ring(x,y,z,ri,ro,m,n=32) {
    for (let i=0;i<n;i++) {
      const a=i*2*pi/n, c=(i+1)*2*pi/n
      q(arc(x,y,z,ri,a),arc(x,y,z,ri,c),arc(x,y,z,ro,c),arc(x,y,z,ro,a),m)
    }
  }
  g.tag(0)
  b(16.5,-.16,0,25,.32,35,'#293b45:8')
  s(16.5,-.16,0,25,.32,35)
  b(16.5,5.68,0,25,.26,35,walnut)
  s(16.5,5.68,0,25,.26,35)
  // Keep the two existing stock slots for the wall and former lift.
  // They are now the two sides of the 3 m passage to the music hall.
  for (const k of [-1,1]) b(4.1375,2.775,9.5*k,.275,5.55,16,blue)
  s(4.1375,2.775,-9.5,.275,5.55,16)
  for (const k of [-1,1]) {
    b(16.5,2.775,17.35*k,25,5.55,.3,walnut)
    s(16.5,2.775,17.35*k,25,5.55,.3)
    b(28.66,2.775,14.85*k,.58,5.55,4.7,blue)
    s(28.66,2.775,14.85*k,.58,5.55,4.7)
    b(28.93,2.1,7.5*k,.14,3.2,10,'darkglass')
    s(28.83,2.1,7.5*k,.27,3.2,10)
    // Ribbed teak wall panels and a recessed bronze skirting.
    for (let j=0;j<14;j++) {
      b(5.2+j*1.72,2.77,17.135*k,1.65,4.7,.13,j%2?'#8d5e46':'#956548')
      b(5.2+j*1.72,2.8,17.048*k,.045,4.74,.045,hand)
    }
    for (const h of [.22,5.17]) b(16.33,h,17*k,24.1,.085,.27,lamp)
    for (let j=0;j<22;j++) {
      const z=(j+.5)*.66+2.1
      b(4.38,2.72,k*z,.2,5.3,.54,j%3?'#714936':'#85553b')
    }
    // Inlaid dark runner. The side pools of carpet have their own brass borders.
    b(15.4,.012,1.93*k,22,.018,.066,hand)
    b(15.4,.012,2.04*k,22,.018,.03,blue)
    b(26.45,.014,8.5*k,.056,.018,17,hand)
  }
  b(15.4,.007,0,22,.012,3.76,'#12343e')
  for (let j=0;j<58;j++) {
    const x=4.52+j*.411
    q(p(x-.18,5.4,-17.18),p(x+.18,5.4,-17.18),p(x+.18,5.4,17.18),p(x-.18,5.4,17.18),j%4?'#985f41':'#8e5636')
  }
  // Flaring laminated ribs turn up the window wall and span the room.
  const rib = [[28.19,.2],[28.19,3.31],[28.08,3.86],[27.74,4.38],[27.22,4.78],[26.46,5.01],[25.45,5.12],[6.5,5.12],[5.63,4.86],[5.14,4.27],[4.9,3.5],[4.9,.2]]
  for (let j=0;j<=5;j++) {
    const z=-12.5+j*5
    for (let i=1;i<rib.length;i++) {
      const edge=(k,t,d) => {
        const [u,v]=rib[k], [a,b]=rib[Math.max(0,k-1)], [c,e]=rib[Math.min(k+1,rib.length-1)]
        const l=Math.hypot(c-a,e-b)
        return p(u-d*(e-b)/l,v+d*(c-a)/l,z+t)
      }
      for(const side of [-1,1]) {
        const h=.145*side, w=.175*side
        q(edge(i-1,-.175,h),edge(i-1,.175,h),edge(i,.175,h),edge(i,-.175,h),i<5?'navy':'ivory')
        q(edge(i-1,w,-.145),edge(i-1,w,.145),edge(i,w,.145),edge(i,w,-.145),i<5?'navy':'ivory')
      }
      q(edge(i-1,-.033,.154),edge(i-1,.033,.154),edge(i,.033,.154),edge(i,-.033,.154),'brass')
    }
    b(28.54,2.1,z,.53,3.34,.22,'navy')
    // A portlight frame has dark curved steel seats and brass fasteners.
    for (let k=0;k<5;k++) {
      const h=.79+k*.616
      g.tube(p(28.015,h,z),p(27.986,h,z),.062,'brass',6)
    }
    if (j>0&&j<5) s(28.41,1.94,z,.63,3.88,.35)
  }
  // The tapered hull meets the deck 1.342 m inboard of its exterior face.
  // Finish that ledge as a continuous window seat, flush with the opening.
  b(28.319,.21,0,1.322,.42,25,'stone')
  s(28.319,.25,0,1.322,.5,25)
  b(27.65,.23,0,.035,.034,24.98,'light')
  b(27.685,.46,0,.085,.08,25,'brass')
  for (let j=0;j<15;j++) b(28.29,.46,(j-7)*5/3,1.125,.08,1.662,'teak')
  b(28.65,4.625,0,.66,1.85,25,blue)
  s(28.65,4.625,0,.66,1.85,25)
  b(28.15,3.77,0,.4,.12,25,'brass')
  for (const k of [-1,1]){
    g.tube(p(27.781,.753,2.66*k),p(27.781,.753,12.48*k),.037,'brass',8)
    for(let i=0;i<6;i++) b(27.781,.622,(2.66+1.955*i)*k,.047,.276,.052,'brass')
  }
  b(28.092,3.98,0,.48,.044,25,'#67a4ab:2')
  // Dark pressure flanges taper to chamfered corners. The narrow gold
  // reveal turns continuously, as it would around an acrylic pressure seal.
  for (let panel=-2;panel<=2;panel++){
    const z=panel*5
    for (const side of [-1,1]) for(const vert of [-1,1]){
      const ht=vert<0?.50:3.7
      const edge=(u,h,depth)=>p(depth,ht-vert*h,z+side*(2.5-u))
      const path=[[0,.61],[.178,.61],[.2,.40],[.26,.27],[.36,.2],[.53,.143],[.72,.13],[2.5,.13]]
      for (let i=1;i<path.length;i++){
        const [a,c]=path[i-1], [d,e]=path[i]
        q(edge(a,c,28.115),edge(d,e,28.115),edge(d,0,28.115),edge(a,0,28.115),'navy')
        // A turned bronze reveal and recessed rubber gasket follow each
        // rounded pressure frame, with a fine chamfer on the metal.
        q(edge(a,c,28.103),edge(d,e,28.103),edge(d-.031,e-.028,28.103),edge(a-.031,c-.028,28.103),'brass')
        q(edge(a,c,28.104),edge(d,e,28.104),edge(d+.011,e+.008,28.13),edge(a+.011,c+.008,28.13),'gold')
        q(edge(a,c,28.115),edge(d,e,28.115),edge(d-.02,e-.025,28.65),edge(a-.02,c-.025,28.65),'#1a3247:2')
      }
    }
    for (const side of [-1,1]){
      const w=z+side*2.322
      q(p(28.104,1.11,w),p(28.104,3.09,w),p(28.104,3.12,w+.031*side),p(28.104,1.08,w+.031*side),'brass')
      q(p(28.115,1.11,w),p(28.115,3.09,w),p(28.65,3.115,w+.02*side),p(28.65,1.085,w+.02*side),'#1a3247:2')
    }
    // Marine grilles interrupt the softly lit sill.
    b(27.647,.202,z,.032,.239,1.18,'brass')
    b(27.625,.20,z,.028,.209,1.12,'navy')
    for(let i=0;i<4;i++) b(27.603,.13+.045*i,z,.025,.014,1.1,'chrome')
    for (const k of [-1,1]) b(27.642,.337,z+1.37*k,.044,.047,2,'light')
  }
  for (let i=0;i<=15;i++) {
    const z=-16.8+i*2.24
    q(p(4.3,.004,z),p(27.65,.004,z),p(27.65,.004,z+.012),p(4.3,.004,z+.012),'#152c34')
  }
  for (let i=0;i<=10;i++) {
    const x=4.68+i*2.26
    q(p(x,.005,-17),p(x,.005,17),p(x+.012,.005,17),p(x+.012,.005,-17),'#182932')
  }
  // The sea beyond the pressure glass. Deepening blue, refracted streaks,
  // and tiny silver fish form an optical relief inside each thick pane.
  for (let panel=-2;panel<=2;panel++) {
    const z=panel*5
    if (!panel) g.tag(19)
    q(p(28.85,.5,z-2.5),p(28.85,3.7,z-2.5),p(28.85,3.7,z+2.5),p(28.85,.5,z+2.5),'#086687:9')
    // Two shoals, the rock slope and the passing ray are projected
    // beyond the window in odLoungeWindow. They need to leave with the
    // pressure panel rather than remain in midair after the breach.
    const rand=n=>.5+.5*sin(n*15.385+panel*5.284)
    if (!panel) {
      // A crazed safety-glass impact with irregular tapering splinters.
      const y=1.97, zz=-.14
      for (let j=0;j<13;j++) {
        const a=j*2*pi/13+.1*sin(j*13), l=.74+.32*cos(5*j)
        const pt=(r,k)=>p(28.803,y+1.29*r*sin(a+k),zz+1.96*r*cos(a+k))
        const v=[pt(.012,0),pt(.12,.12),pt(.31,-.12),pt(.42,.035),pt(.55,.02),pt(l,-.11)]
        for (let t=0;t<5;t++) {
          const f=v[t],e=v[t+1],w=.037-.0048*t
          const offset=(u,d)=>[u[0],u[1]+cos(a)*d,u[2]-sin(a)*d]
          q(f,e,offset(e,w*.57),offset(f,w),t%3?'foam':'light')
        }
        g.tri(v[2],pt(.49,.22),pt(.31,-.074),'foam')
        g.tri(v[3],pt(.54,.39),pt(.42,.057),'#b7f4f7')
        if(j%3!==1) g.tri(pt(.019,0),pt(.115,-.13),pt(.12,.12),'#8ae6eb')
        g.tri(v[1],pt(.154,.43),pt(.131,.12),'#baf3eb')
      }
      // The fine pressure jet has a parabolic arc and breaks up above
      // a freckled splash. All of it leaves with the cracked panel.
      const jet=(i,d)=>p(28.78-2.35*i,1.965+.18*i-2.109*i*i,-.143+d*(.011+.016*i))
      for(let i=0;i<11;i++) q(jet(i/11,-1),jet((i+1)/11,-1),jet((i+1)/11,1),jet(i/11,1),i%3?'foam':'water')
      for(let j=0;j<28;j++) {
        const a=j*2.399,r=.124+.34*rand(j*2)
        g.tri(arc(26.43,.038,-.14,r*.24,a),arc(26.43,.042,-.14,r*.54,a+.26),arc(26.43,.072+.19*rand(j),-.14,r,a+.16),j%4?'foam':'water')
      }
      // The thin film spreading away from the point of impact is visible
      // just above the damp runner. Its meniscus reflects the pressure bay.
      for(let j=0;j<47;j++){
        const edge=k=>{
          const a=k*2*pi/47
          const r=.85+.093*cos(4*a)+.036*cos(7*a-1.1)+.021*sin(15*a)
          return p(26.28+1.06*r*cos(a),.026,-.14+.754*r*sin(a))
        }
        g.tri(p(26.43,.026,-.14),edge(j),edge(j+1),'#0b2833:0')
      }
      g.tag(0)
    }
  }
  // Open bronze reveal. The high lintel in musicHall leaves an escape
  // above the waterline if the central observation panel is breached.
  s(4.1375,2.775,9.5,.275,5.55,16)
  for (const k of [-1,1]) {
    b(4.49,2.54,k*1.805,.43,5.08,.61,'walnut')
    b(4.723,2.54,k*1.77,.044,5.08,.36,'brass')
    b(4.754,2.7,k*1.77,.024,3.66,.049,'light')
    b(4.726,.19,k*1.805,.053,.38,.61,'navy')
    b(4.35,2.54,k*1.508,.71,5.08,.021,'gold')
  }
  b(4.49,5.267,0,.43,.366,4.22,'walnut')
  b(4.49,5.094,0,.45,.042,4.22,'brass')
  b(4.492,5.054,0,.122,.036,2.92,'light')
  b(4.2,.007,0,.4,.012,3,'#12343e')
  b(4.04,.014,0,.052,.012,3,'brass')
  // Curved banquettes. Continuous upholstered backs, segmented cushions
  // and a recessed bronze toe beneath the upholstered shell.
  function booth(x,z,cloth,flip) {
    const rug='#18616a'
    disc(x,.001,z,3.66,.012,rug,36)
    ring(x,.017,z,3.44,3.485,hand,36)
    ring(x,.018,z,3.28,3.303,'ivory',36)
    const t=flip?0:pi+Math.sign(z)*.93, span=1.21
    for (let i=0;i<16;i++) {
      const a=t-span+2*span*i/16, c=a+span/8
      const F=(r,h,u)=>arc(x,h,z,r,u)
      const profile=[[1.25,.025],[1.25,.16],[1.15,.23],[1.15,.42],[1.2,.49],[1.91,.49],[1.97,.9],[2.04,1.01],[2.26,1.01],[2.32,.92],[2.32,.15],[2.24,.025]]
      for(let j=1;j<profile.length;j++) {
        const [r,h]=profile[j-1], [R,H]=profile[j]
        const m=j===1?'light':j===2||j===9?'brass':j===11?'#44271c:4':j===8?'#643322:11':cloth
        const side=(radius,height,u)=>[...F(radius,height,u),(H-h)*cos(u),r-R,(H-h)*sin(u)]
        q(side(r,h,a),side(R,H,a),side(R,H,c),side(r,h,c),m)
        if(j===6||j===5){
          const inset=j===6?.009:0, lift=j===5?.006:0
          q(F(r-inset,h+lift,a),F(R-inset,H+lift,a),F(R-inset,H+lift,a+.009),F(r-inset,h+lift,a+.009),'#582b20:11')
        }
      }
      // The channelled outer back is seen from the centre aisle. A pair of
      // curved champagne rails follows the cap and the recessed timber base.
      for(const h of [.185,.868]) {
        q(F(2.325,h,a),F(2.325,h,c),F(2.325,h+.031,c),F(2.325,h+.031,a),'brass')
      }
      if (i===0||i===15) {
        const end=i===0?a:c
        for (let j=1;j<profile.length;j++) {
          const [r,h]=profile[j-1], [R,H]=profile[j]
          g.tri(F(2.04,.41,end),F(r,h,end),F(R,H,end),cloth)
        }
      }
      if (i%3===1) {
        const u=a+.055
        b(x+1.81*cos(u),.716,z+1.81*sin(u),.23,.51,.49,i===7?'#da663b:10':i===1?'#208886:10':'#ffe4c7:10',-u,.073*sin(i),-.204)
      }
    }
    for (let j=-2;j<=2;j++) {
      const a=t+j*.477
      s(x+1.71*cos(a),.465,z+1.71*sin(a),1.05,.93,1.05)
    }
    // Brass pedestal, marble top, candle and two drinks.
    disc(x,.016,z,.415,.06,'brass',12,.32)
    disc(x,.076,z,.118,.51,'brass',9,.08)
    disc(x,.586,z,.75,.056,'brass',18,.75,false)
    disc(x,.642,z,.745,.06,'#dfc8ac:8',18,.727)
    disc(x,.702,z,.117,.035,'brass',9,.099,false)
    disc(x,.737,z,.094,.18,'#ffcf89:0',10,.077)
    for(const k of [-1,1]) {
      disc(x+.22,.702,z+.32*k,.079,.17,'#b75819:9',8,.088)
      disc(x+.22,.873,z+.32*k,.08,.01,'#bd6517:9',8)
      ring(x+.22,.887,z+.32*k,.08,.089,'chrome',8)
    }
    s(x,.35,z,1.24,.7,1.24)
    for(const k of [-1,1]) {
      const X=x-1.35*cos(t)-.88*k*sin(t), Z=z-1.35*sin(t)+.88*k*cos(t)
      disc(X,.021,Z,.386,.12,'brass',12,.386,false)
      disc(X,.141,Z,.425,.32,'#edcfab:10',12,.47,false)
      disc(X,.461,Z,.47,.067,'#fff0d4:10',12,.405)
      s(X,.27,Z,.81,.54,.81)
    }
    // Halo luminaires are open through the middle.
    for (const m of [-1,1]) g.tube(p(x,3.72,z+m*1.31),p(x,5.42,z+m*1.31),.017,'brass',5)
    ring(x,3.69,z,1.23,1.45,'light',24)
    for(let j=0;j<24;j++) {
      const a=j*pi/12, c=(j+1)*pi/12
      for (const r of [1.23,1.45]) q(arc(x,3.69,z,r,a),arc(x,3.69,z,r,c),arc(x,3.85,z,r,c),arc(x,3.85,z,r,a),'brass')
    }
  }
  for(const k of [-1,1]) {
    booth(20.95,k*5.99,'#9f4e32:11',false)
    booth(11.45,k*10.4,petrol,true)
  }
  // Inlaid stylized nautilus in the approach runner.
  for (let j=0;j<24;j++) {
    const a=j*pi/12, c=a+pi/12
    const r=.25+j*.06, R=r+.06
    q(arc(19.8,.023,0,r,a),arc(19.8,.023,0,R,c),arc(19.8,.023,0,R*.47,c+.18),arc(19.8,.023,0,r*.47,a+.18),j%2?'brass':'#916c3e')
  }
  // Elevated tropical planters at the ends and either side of the entrance.
  for (const k of [-1,1]) for (const [x,z] of [[26.55,13.85],[8.25,4.2],[14,14.98]]) {
    const Z=z*k
    disc(x,.003,Z,.51,.13,'brass',12,.51,false)
    disc(x,.133,Z,.54,.72,'ivory',12,.74,false)
    disc(x,.853,Z,.75,.073,'brass',12)
    disc(x,.926,Z,.683,.012,'walnut',12)
    s(x,.48,Z,1.25,.96,1.25)
    for (let j=0;j<17;j++) {
      const a=j*2.399, h=1.9+.82*sin(j*4.41), r=.71+.4*cos(j*2.1)
      const base=arc(x,.93,Z,.16,a), mid=arc(x,h+.16,Z,r*.55,a)
      const tip=arc(x,h-.1,Z,r,a)
      for(const side of [-1,1]) {
        const edge=arc(x,h-.055,Z,r*.57,a+.38*side)
        g.tri(base,mid,edge,side===1?'leaf2':'leaf')
        g.tri(mid,tip,edge,side===1?'leaf2':'leaf')
      }
    }
  }
  // Hammered brass manta rays on the deep-blue forward bulkhead.
  b(19.6,2.74,-16.89,11.54,3.94,.22,'brass')
  // The sculpted rays project beyond the timber wall and picture frame.
  s(19.6,2.74,-16.56,11.54,3.94,.99)
  b(19.6,2.74,-16.745,11.33,3.74,.08,blue)
  b(19.6,4.52,-16.661,11.03,.044,.048,lamp)
  b(19.6,.89,-16.661,11.03,.044,.048,lamp)
  function manta(x,h,r,a) {
    const point=(u,v,d)=>p(x+r*(cos(a)*u-sin(a)*v),h+r*(sin(a)*u+cos(a)*v),-16.665+r*d)
    for (const side of [-1,1]) {
      g.tri(point(.33*side,.37,.16),point(.17*side,.55,.2),point(.14*side,.74,.24),'#edc681')
      const wing=[[0,.5,.21],[.17,.55,.2],[.33,.37,.16],[.69,.29,.12],[1.25,.28,.08],[1.73,.44,.03],[1.33,-.02,.14],[.93,-.24,.22],[.53,-.28,.24],[.25,-.46,.21],[.08,-.48,.16],[0,-.43,.14]]
      for(let j=1;j<wing.length;j++) {
        const [u,v,d]=wing[j-1], [U,V,D]=wing[j]
        const color=['#edc681','#c59048','#ac7e3c','#d9ac60','#deb775','#f4cc8d','#cc984d','#c18d47','#997441','#ad803d','#dcae64']
        g.tri(point(0,.04,.38),point(u*side,v,d),point(U*side,V,D),color[j-1])
      }
    }
    q(point(-.05,-.38,.16),point(.05,-.38,.16),point(-.12,-.82,.1),point(-.15,-.82,.1),'brass')
    g.tri(point(-.12,-.82,.1),point(-.15,-.82,.1),point(-.53,-1.13,.03),hand)
  }
  manta(19.4,2.89,1.42,.17)
  manta(23.43,2.22,.73,-.32)
  manta(15.94,3.42,.64,.35)
  for(let i=0;i<14;i++) {
    const x=15.03+.68*i, h=1.56+.39*sin(i*.46), w=.09+.05*cos(i*2.41)
    const a=(u,v)=>p(x+u*w,h+v*w,-16.615)
    q(a(-1,0),a(0,.36),a(1,.1),a(.07,-.29),'brass')
    g.tri(a(-.85,0),a(-1.35,.38),a(-1.4,-.32),'brass')
  }
  // Long tasting counter with a softly glowing back bar at the aft wall.
  b(20.1,2.16,16.81,9.65,3.8,.38,blue)
  for(let j=0;j<3;j++) {
    const h=1.37+.87*j
    b(20.1,h,16.47,9.35,.083,.63,'brass')
    b(20.1,h+.089,16.58,9.19,.066,.095,'light')
    // Groups of aperitif, whisky and gin bottles sit at unequal depths.
    // The shoulder catches the shelf light independently of the neck.
    const row=[-4.13,-3.79,-3.46,-2.31,-1.98,-.42,-.09,.26,1.68,2.04,3.68,4.01]
    for(let i=0;i<row.length;i++) {
      const x=20.1+row[i]*(j===1?-1:1)+.092*sin(i*3.2+j)
      const y=h+.042, z=16.36+.054*cos(3.4*i+j)
      const style=(i+j*3)%5, H=.233+.045*style, R=.089+.018*cos(i*1.9+j)
      const m=['#185648:9','#a74912:9','#34788f:9','#db993f:9','#2a4236:9'][style]
      disc(x,y,z,R,H,m,6,R,false)
      disc(x,y+H,z,R,.065,m,6,.037,false)
      disc(x,y+H+.065,z,.037,.128,style%2?'brass':m,5,.035)
      const label=(u,v)=>p(x+R*u,y+H*v,z-.88*R)
      q(label(-.48,.21),label(.48,.21),label(.48,.76),label(-.48,.76),style%3?'ivory':'#eeb24d:2')
    }
  }
  b(20.1,.52,14.79,9.73,1.04,1.27,'#115057:9')
  b(20.1,1.095,14.79,10,.11,1.56,'#f1dcc3:8')
  b(20.1,.96,14.124,9.73,.075,.073,'gold')
  b(20.1,.084,14.14,9.73,.168,.062,'#32251e:4')
  b(20.1,1.008,14.09,9.73,.026,.022,'light')
  g.tube(p(15.45,.254,13.866),p(24.75,.254,13.866),.036,'brass',8)
  for(let j=0;j<5;j++){
    const x=15.51+j*2.295
    g.tube(p(x,.254,13.866),p(x,.254,14.179),.028,'brass',5)
  }
  // Paired cocktail coupes rest on the brass service tray.
  for(const x of [17.34,22.64]){
    disc(x,1.151,14.45,.348,.022,'brass',14)
    for(const side of [-1,1]){
      const X=x+.15*side,Z=14.45+.05*side
      disc(X,1.174,Z,.071,.008,'chrome',7)
      disc(X,1.182,Z,.012,.136,'chrome',5,.009,false)
      disc(X,1.318,Z,.017,.072,side<0?'#df783f:9':'#d69027:9',9,.112)
      ring(X,1.391,Z,.105,.114,'chrome',9)
    }
  }
  s(20.1,.575,14.79,10,1.15,1.56)
  for(let j=0;j<6;j++) {
    const x=16.2+j*1.55
    disc(x,.02,13.28,.29,.065,'brass',8)
    disc(x,.085,13.28,.072,.58,'brass',7)
    disc(x,.665,13.28,.35,.141,'leather',12,.328)
    // Curved barrel back with an exposed, polished top rail. The two
    // end pins dip into the seat so the leather insert never floats.
    const back=(a,r,y)=>[...p(x+r*sin(a),y,13.28-r*cos(a)),sin(a),0,-cos(a)]
    for(let i=0;i<7;i++){
      const a=1.17*(2*i/7-1), d=a+2.34/7
      const h=1.17-.081*a*a,H=1.17-.081*d*d
      q(back(a,.339,.77),back(d,.339,.77),back(d,.369,H),back(a,.369,h),'#80402a:11')
      q(back(a,.281,.77),back(d,.281,.77),back(d,.311,H),back(a,.311,h),'#e6ad77:11')
      q(back(a,.311,h),back(d,.311,H),back(d,.369,H),back(a,.369,h),'brass')
    }
    for(const a of [-1.17,1.17]){
      const h=1.17-.081*a*a
      q(back(a,.281,.77),back(a,.339,.77),back(a,.369,h),back(a,.311,h),'brass')
    }
    s(x,.4,13.28,.59,.8,.59)
  }
  g.tag(0)
}

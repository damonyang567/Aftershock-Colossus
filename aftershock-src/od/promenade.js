// Garden gallery at the top of the casino stair. All local heights are above deck 24.
export function draw(g) {
  const pi = Math.PI, cos = Math.cos, sin = Math.sin
  const P = (x,y,z) => [x,y+24,z]
  const B = (x,y,z,w,h,d,m,a=0) => g.box(x,y+24,z,w,h,d,m,a)
  const S = (x,y,z,w,h,d) => g.solid(x,y+24,z,w,h,d)
  const stripe = (x1,y1,z1,x2,y2,z2,w,m) => g.quad(P(x1-w,y1,z1),P(x1+w,y1,z1),P(x2+w,y2,z2),P(x2-w,y2,z2),m)
  const cream = 'ivory', bottle = '#123b3c', brass = 'brass'
  // An open profile avoids the coincident discs of stacked solid cylinders.
  function lathe(x,z,profile,n=12) {
    const v=(a,q,n,h)=>[x+cos(a)*q[0],24+q[1],z+sin(a)*q[0],n*cos(a),h,n*sin(a)]
    for(let i=0;i<n;i++) {
      const a=i*2*pi/n,b=(i+1)*2*pi/n
      for(let j=1;j<profile.length;j++) {
        const l=profile[j-1],r=profile[j]
        const slope=r[1]-l[1],h=l[0]-r[0]
        if(r[0]===0)g.tri(v(a,l,0,1),v(b,l,0,1),v(a,r,0,1),r[2])
        else g.quad(v(a,l,slope,h),v(b,l,slope,h),v(b,r,slope,h),v(a,r,slope,h),r[2])
      }
    }
  }
  // The port edge opens to the lower-level casino and its curved balcony.
  B(4.75,-.14,2.5,25.5,.28,65,'stone')
  S(4.75,-.14,2.5,25.5,.28,65)
  // Guard the two existing sloping brass rails on the casino stair. The
  // centre of each step stays open so walking down remains uninterrupted.
  for(let i=0;i<16;i++)for(const s of [-1,1]){
    const x=-24+(i+.5)*15/16
    g.solid(x,16.69+.5*i,-20+s*1.91,15/16+.012,1.28,.114,11,'Gallery stair rail')
  }
  B(17.4,5.2,2.5,.2,10.4,65,'walnut')
  S(17.4,5.2,2.5,.2,10.4,65)
  for (const [z,d] of [[-27,6],[29.5,11]]) {
    B(-7.91,5.15,z,.18,10.3,d,'ivory')
    S(-7.91,5.15,z,.18,10.3,d)
  }
  // Travertine with a gently curved teak strip, thin metal inlay and caulked joints.
  function bend(z) { return .63*sin((z+21)*.196) }
  // Paired mitred planks meet on the curved centreline. Fade the
  // chevron into the end sills so no decking pokes through the portals.
  const shades = ['#a87149:4','#ac754a:4','#b37850:4','#a7754b:4','#b88154:4']
  const plank=(z,side)=>P(bend(z)+2.12*side,.012,z+(side===0?.92:0)*Math.min(1,(35-z)*.55,(z+30)*.55))
  for (let i=0;i<144;i++) {
    const z=-30+i*65/144, t=-30+(i+1)*65/144
    for (const side of [-1,1]) {
      g.quad(plank(z,side),plank(t,side),plank(t,0),plank(z,0),shades[(i*13+side+i%7+5)%5])
    }
  }
  for (let i=0;i<36;i++) {
    const z=-30+i*65/36, t=z+65/36
    for (const s of [-1,1]) {
      stripe(bend(z)+s*2.11,.019,z,bend(t)+s*2.11,.019,t,.049,'walnut')
      stripe(bend(z)+s*2.2,.018,z,bend(t)+s*2.2,.018,t,.029,brass)
    }
  }
  // Bookmatched limestone bordered by narrow gilded and blue-green fillets.
  for(const side of [-1,1]){
    for(let i=0;i<36;i++){
      const z=-30+i*65/36, b=z+65/36
      stripe(bend(z)+side*2.37,.008,z,bend(b)+side*2.37,.008,b,.095,bottle)
      stripe(bend(z)+side*2.515,.008,z,bend(b)+side*2.515,.008,b,.016,brass)
      stripe(bend(z)+side*2.67,.009,z,bend(b)+side*2.67,.009,b,.015,brass)
      if(i%2===0&&i>0) {
        const x=bend(z)+side*2.37
        g.quad(P(x-.087,.013,z),P(x,.013,z-.19),P(x+.087,.013,z),P(x,.013,z+.19),'gold')
      }
    }
  }
  // A marquetry wind rose meets the gallery's paired teak boards. The points
  // are separate pieces of dark stone and golden maple rather than a decal.
  {
    const z=-17.9, x=bend(z), c=P(x,.023,z)
    const at=(i,r,h=.023)=>P(x+r*sin(i*pi/16),h,z+r*cos(i*pi/16))
    for(let i=0;i<32;i++) {
      const ribbon=(a,b,m)=>g.quad(at(i,a),at(i+1,a),at(i+1,b),at(i,b),m)
      ribbon(1.42,1.472,brass)
      ribbon(1.32,1.42,bottle)
      ribbon(1.29,1.32,'#cc9d53:2')
      g.tri(c,at(i,1.29),at(i+1,1.29),i%2?'#decaac:8':'#ebdbbd:8')
      if(i%2===0) {
        const r=i%8===0?1.285:i%4===0?.99:.76
        const tip=at(i,r,.028), mid=P(x,.028,z)
        g.tri(mid,at(i-1,.438,.028),tip,'#173d41:8')
        g.tri(mid,tip,at(i+1,.438,.028),'#be873d:2')
      }
    }
  }
  // A chip set into the planks over the strongroom. All of the inlay
  // takes the same blast mask as the floor, with no extra collision.
  {
    const point=(i,r)=>P(r*sin(i*pi/12),.022,r*cos(i*pi/12))
    const center=P(0,.022,0)
    for(let i=0;i<24;i++){
      const rim=(r,t,m)=>g.quad(point(i,r),point(i+1,r),point(i+1,t),point(i,t),m)
      rim(1.21,1.29,'gold')
      rim(.96,1.21,i%2?'#641728:9':'ivory')
      rim(.9,.96,brass)
      g.tri(center,point(i,.9),point(i+1,.9),'#fff0cd:9')
    }
    const tips=[P(0,.026,.81),P(.56,.026,0),P(0,.026,-.81),P(-.56,.026,0)]
    for(let i=0;i<4;i++)g.tri(P(0,.026,0),tips[i],tips[(i+1)%4],i<2?'#ed3132:9':'#ae1022:9')
  }
  // Backlit arched conservatory ceiling, with gilded inner lining on the ribs.
  const arch = (a,z,h=0) => P(1.2+9.2*cos(a),5.92+4.36*sin(a)+h,z)
  for (let j=0;j<14;j++) {
    const a=j*pi/14, b=(j+1)*pi/14
    g.quad(arch(a,-30),arch(a,35),arch(b,35),arch(b,-30), j<2||j>11?'#734123:4':j%2?'#98c5cd:9':'#c4e0dc:9')
    g.quad(arch(a,-30,-.012),arch(a,35,-.012),arch(a+.012,35,-.012),arch(a+.012,-30,-.012),'pearl')
    if(j>1&&j<12)for (let k=0;k<7;k++) {
      // Brass lattice in the opal conservatory lights. Each pair
      // of crossed battens follows a single curved bay of the roof.
      const z=-29.8+k*9.22, end=z+9.22,mid=z+4.61
      const at=(t,v)=>P(1.2+9.2*(cos(a)+(cos(b)-cos(a))*t),5.86+4.36*(sin(a)+(sin(b)-sin(a))*t),v)
      const seam=(u,v,t,w)=>g.quad(at(u,v),at(u+.033,v),at(t+.033,w),at(t,w),'#b9986b:2')
      seam(0,z,.484,mid);seam(.484,mid,0,end)
      seam(.967,z,.484,mid);seam(.484,mid,.967,end)
      // Gilded escutcheons conceal the joint between the four battens.
      g.quad(at(.5,mid-.258),at(.588,mid),at(.5,mid+.258),at(.412,mid),'#edbc75:2')
    }
    for (let k=0;k<=7;k++) {
      const z=-29.8+k*9.22
      for (const s of [-.13,.13]) g.quad(arch(a,z+s,-.22),arch(a,z+s),arch(b,z+s),arch(b,z+s,-.22),'ivory')
      g.quad(arch(a,z-.13,-.22),arch(a,z+.13,-.22),arch(b,z+.13,-.22),arch(b,z-.13,-.22),j===2||j===11?'light':brass)
    }
  }
  B(13.9,5.95,2.5,7,.2,65,'oak')
  B(10.38,5.73,2.5,.35,.32,65,'ivory')
  B(10.15,5.67,2.5,.12,.085,65,'light')
  S(13.9,5.95,2.5,7,.2,65)
  S(1.2,10.3,2.5,18.4,.2,65)
  // The casino ceiling meets the arched canopy at a backlit cornice.
  B(-7.9,5.29,0,.28,1.35,48,'oak')
  B(-7.71,4.65,0,.28,.27,48,'pearl')
  B(-7.56,4.76,0,.055,.095,48,'light')
  for (const z of [-23.72,-15,-5,5,15,23.72]) {
    lathe(-7.72,z,[[.28,.01],[.28,.134,brass],[.235,.19,brass],[.165,4.35,'stone'],[.31,4.51,brass]],8)
    S(-7.72,2.29,z,.4,4.58,.4)
  }
  // Faceted opal pendants hung from alternating conservatory beams.
  for(let i=1;i<7;i++) {
    const z=-29.8+i*9.22, h=6.53+.6*(i%2)
    lathe(1.2,z,[[.07,h-.19],[.24,h-.1,brass],[.41,h+.016,'light'],[.61,h+.41,'light'],[.62,h+.47,brass],[.65,h+.53,'gold'],[.17,h+.76,brass],[.027,h+.89,'walnut'],[.027,10.2,brass]],9)
    for(let j=0;j<5;j++){
      const a=j*pi*.4, x=1.2+.61*cos(a),v=z+.61*sin(a)
      g.tri(P(1.2+.21*cos(a),h-.09,z+.21*sin(a)),P(x-.034*sin(a),h+.44,v+.034*cos(a)),P(x+.034*sin(a),h+.44,v-.034*cos(a)),brass)
    }
  }
  // The arcade clock hangs from the second lantern. It has a turned brass
  // case, two independent opaline dials and mirrored hands on the return.
  {
    const z=-29.8+2*9.22, x=1.2, h=5.09
    const point=(a,r,d)=>P(x+r*sin(a),h+r*cos(a),z+d)
    const teal='#134045:9'
    for(let i=0;i<24;i++){
      const a=i*pi/12,b=(i+1)*pi/12
      g.quad(point(a,1.015,-.115),point(b,1.015,-.115),point(b,1.015,.115),point(a,1.015,.115),teal)
      for(const s of [-1,1]){
        const rim=(r,d,t,w,m)=>g.quad(point(a,r,s*d),point(b,r,s*d),point(b,t,s*w),point(a,t,s*w),m)
        rim(1.015,.115,.95,.169,'gold')
        rim(.95,.169,.84,.169,teal)
        rim(.84,.169,.809,.141,brass)
        g.tri(point(0,0,s*.141),point(a,.809,s*.141),point(b,.809,s*.141),'#d9c5aa:5')
        if(i%2===0){
          const r=i%6===0?.48:.573, t=i%6===0?.059:.037
          const v=(u,q)=>point(a+u*t,q,s*.146)
          g.quad(v(-1,.747),v(1,.747),v(.65,r),v(-.65,r),bottle)
        }
      }
    }
    for(const s of [-1,1]) {
      const hand=(a,r,w,m)=>{
        const v=(u,q)=>P(x+s*(u*cos(a)+q*sin(a)),h-u*sin(a)+q*cos(a),z+s*.162)
        g.quad(v(0,-.145),v(w,.124),v(0,r),v(-w,.124),m)
      }
      hand(-.991,.46,.078,'#122d34')
      hand(1.047,.696,.054,'#122d34')
      for(let i=0;i<6;i++)g.tri(point(0,0,s*.182),point(i*pi/3,.074,s*.167),point((i+1)*pi/3,.074,s*.167),'gold')
    }
    lathe(x,z,[[.122,6.083],[.122,6.231,teal],[.19,6.305,brass],[.19,6.444,'gold']],8)
  }
  // Each bay has a different shopfront, a sloping scalloped canvas awning and a lit display.
  const colors = ['#166a6a','#b44b38','#1a4356','#365f52','#b48845']
  for(let k=0;k<5;k++){
    const z=-23.5+13*k, c=colors[k]
    B(15.55,2.87,z,3.45,5.74,12.97,k%2?'#b78355:4':'#ae8159:4')
    S(15.55,2.87,z,3.45,5.74,12.97)
    // The display shelves extend forward from the shop's load-bearing wall.
    S(13.26,2.04,z,1.18,4.08,8.76)
    B(13.76,2.43,z,.16,4.65,9.8,bottle)
    B(13.6,2.34,z,.17,3.65,8.66,'darkglass')
    B(12.05,2.95,z+6.24,3.6,5.9,.48,'ivory')
    S(12.05,2.95,z+6.24,3.6,5.9,.48)
    B(10.12,2.86,z+6.24,.14,5.72,.55,brass)
    B(10.025,2.54,z+6.24,.08,3.25,.14,'light')
    // Shop blades hang clear of the scalloped valances. The two bevels of
    // each enamel plaque share a turned rim and carry a radiating shell.
    {
      const v=z+6.24, h=3.64, x=8.99
      B(9.12,4.553,v,1.89,.077,.108,'gold')
      const plate=(u,t,d=0)=>P(x+u,h+t,v+d)
      const outline=[[-.57,.89],[.57,.89],[.747,.69],[.747,-.419],[.45,-.709],[-.45,-.709],[-.747,-.419],[-.747,.69]]
      const rim=(i,s)=>plate(outline[i][0]*(s?.91:1),outline[i][1]*(s?.91:1),.059*s)
      for(let j=0;j<8;j++){
        const l=(j+1)%8
        g.tri(plate(0,0),rim(j,0),rim(l,0),k%2?'#53231f:9':'#0e373b:9')
        for(const s of [-1,1])g.quad(rim(j,0),rim(l,0),rim(l,s),rim(j,s),'gold')
      }
      for(const side of [-1,1]){
        const medallion=(a,r)=>plate(r*sin(a),r*cos(a)-.206,.026*side)
        for(let i=-3;i<=3;i++){
          const a=i*.409, r=.745-.026*i*i
          g.tri(medallion(a,.054),medallion(a-.17,r),medallion(a+.17,r),'#f1c985:5')
        }
        g.tri(plate(-.147,-.38,.027*side),plate(.147,-.38,.027*side),plate(0,-.23,.027*side),'gold')
      }
    }
    for(const side of [-1,1]) B(13.27,2.24,z+side*4.36,.52,4.46,.17,brass)
    for(let j=0;j<22;j++){
      const a=z-4.36+j*.4
      g.quad(P(10.886,.21,a),P(10.886,.21,a+.038),P(10.886,.851,a+.038),P(10.886,.851,a),j%3?'walnut':brass)
    }
    for(let j=0;j<10;j++){
      const a=z-5.6+j*1.12, b=a+1.12, m=j%2?'fabric':c+':10'
      g.quad(P(12.5,5.13,a),P(12.5,5.13,b),P(9.46,3.61,b),P(9.46,3.61,a),m)
      g.quad(P(9.46,3.61,a),P(9.46,3.61,b),P(9.46,3.39,b),P(9.46,3.39,a),m)
      g.quad(P(9.46,3.39,a),P(9.46,3.39,b),P(9.46,3.225,b-.27),P(9.46,3.225,a+.27),m)
    }
    B(11.51,.51,z,1.22,1.02,8.8,c)
    S(11.51,.54,z,1.29,1.08,8.8)
    B(11.46,1.055,z,1.41,.09,8.97,'#e2cfac:8')
    const band=(x,y,r,w,m)=>g.quad(P(x,y-r,z-w),P(x,y-r,z+w),P(x,y+r,z+w),P(x,y+r,z-w),m)
    band(10.84,.89,.028,4.4,brass)
    band(10.85,.13,.06,4.4,'walnut')
    for(let j=0;j<2;j++) {
      const h=1.29+1.08*j
      B(13.1,h,z,.8,.08,8.71,'oak')
      band(12.661,h,.025,4.335,'light')
      for(let l=0;l<6;l++) {
        const v=(j*3+l+k)%5
        const a=z-3.5+1.4*l,w=.35+.064*sin(l+k),c=[cream,'coral','teal','gold','leather'][v]
        const face=(x,t,side)=>P(x+.076*t,h+.04+t*(.38+.1*(l%3)),a+w*side*(1-.145*t))
        g.quad(face(12.77,0,-1),face(12.77,0,1),face(12.77,1,1),face(12.77,1,-1),c)
        for(const dir of [-1,1])g.quad(face(12.77,0,dir),face(13.32,0,dir),face(13.32,1,dir),face(12.77,1,dir),c)
        g.quad(face(12.77,1,-1),face(12.77,1,1),face(13.32,1,1),face(13.32,1,-1),c)
        g.quad(face(12.762,.68,-1),face(12.762,.68,1),face(12.762,.81,1),face(12.762,.81,-1),brass)
        g.quad(face(12.749,.51,-.12),face(12.749,.51,.12),face(12.749,.86,.12),face(12.749,.86,-.12),v===3?'leather':'brass')
        if((l+j+k)%2===0) {
          // Arched leather handbag handles in the lit shop windows.
          const loop=(angle,r)=>face(12.91,1+sin(angle)*r*.69,cos(angle)*r)
          for(let u=0;u<4;u++){
            const lo=u*pi/4,hi=lo+pi/4
            g.quad(loop(lo,.342),loop(lo,.428),loop(hi,.428),loop(hi,.342),'leather')
          }
        }
      }
    }
    // Brass pendant over each counter.
    for (const dz of [-3,0,3]) {
      lathe(11.36,z+dz,[[.021,4.561],[.021,3.15,brass],[.103,3.09,brass],[.36,2.74,brass],[.355,2.684,brass],[0,2.66,'light']],6)
    }
  }
  // The midrib arches from the stem to the tip. Bend the two margins
  // away from it and use the slope of the same curve for the highlights.
  function frond(x,y,z,a,length,lift,drop,width,m) {
    const X=cos(a), Z=sin(a), bend=.46*width*sin(a*7), arc=4*lift-2*drop
    const v=(q,w)=>{
      const curl=.72*w/width, side=w+q*q*bend
      const h=q*(drop+(1-q)*arc)-.5*curl*w
      const slope=(drop+(1-2*q)*arc+2*q*bend*curl)/length
      return [x+X*q*length-Z*side,y+24+h,z+Z*q*length+X*side,-X*slope-Z*curl,1,-Z*slope+X*curl]
    }
    const base=v(0,0), left=v(.42,width*.89), right=v(.43,-width*.94)
    const ridge=v(.43,0), tip=v(1,0)
    g.tri(base,left,ridge,m); g.tri(base,ridge,right,m)
    if(length>.46){
      const l=v(.73,width*.68),r=v(.72,-width*.62),mid=v(.73,0)
      g.quad(ridge,left,l,mid,m);g.quad(ridge,mid,r,right,m)
      g.tri(mid,l,tip,m);g.tri(mid,tip,r,m)
    }else{
      g.tri(ridge,left,tip,m); g.tri(ridge,tip,right,m)
    }
  }
  function island(x,z,k){
    const twist=1.97*k, h=4.95+1.05*sin(twist)
    lathe(x,z,[[1.19,.005],[1.2,.081,'walnut'],[1.27,.131,brass],[1.5,.54,'stone'],[1.57,.59,brass],[1.57,.69,'teak'],[1.355,.722,'teak'],[0,.728,'#263121']],k<2||k===5?18:13)
    S(x,.37,z,2.39,.74,2.39)
    const px=x+.57*cos(twist), pz=z+.57*sin(twist)
    // Splayed roots taper through an unbroken, curved trunk.
    const trunk=(u,a)=>{
      const radius=.146+.091*(1-u)+.079*Math.exp(-u*19)
      const t=1-(1-u)*(1-u)
      return [x+(px-x)*t+radius*cos(a),24.73+(h-.73)*u,z+(pz-z)*t+radius*sin(a),cos(a),.026,sin(a)]
    }
    const steps=k===0||k===5?7:5
    for(let i=0;i<steps;i++)for(let j=0;j<7;j++){
      const a=j*2*pi/7,b=(j+1)*2*pi/7,u=i/steps,v=(i+1)/steps
      g.quad(trunk(u,a),trunk(u,b),trunk(v,b),trunk(v,a),['#82634d:6','#916e4f:6','#81614b:6'][i%3])
    }
    S(px,(h+.7)/2,pz,.39,h-.7,.39)
    // Paired rows of pinnae break up the frond silhouette. At the
    // stem they meet along a smooth arch, outboard the tips curl down.
    const near=k===0||k===5||k===1
    for(let j=0;j<14;j++) {
      const a=twist+j*2.39996, t=sin(j*2.1+twist)
      const l=2.81+.63*t, rise=2.95+.82*t, drop=3.58-.82*t
      const X=cos(a), Z=sin(a), width=.395+.058*(j%3)
      const leaf=(q,w,curl)=>{
        const slope=(rise-2*drop*q)/l
        const d=.198*sin(q*pi)*t+.072*sin(q*pi*2+twist)*q
        const n=w/width*.91
        return [px+X*l*q-Z*(w+d),24+h+q*(rise-drop*q)-curl,pz+Z*l*q+X*(w+d),
          -X*slope-Z*n,1,-Z*slope+X*n]
      }
      const n=near?17:11
      for(let u=0;u<n;u++){
        const p=u/n,q=(u+1)/n,w=width*sin(p*2.73+.23)
        const root=leaf(p,0,0),edge=leaf(q,0,0)
        for(const f of [-1,1]){
          const len=w*(1+.14*sin(j+u*4+f)), sweep=.118*(1-p*.77)
          const fin=leaf(Math.min(1.015,q+sweep),len*f,len*(.76+.225*sin(3*u+f)+f*.19*t))
          const color=['#346137:6','#618b38:6','#5e812a:6','#225532:6','#21492c:6'][(j*3+f+5+k)%5]
          g.tri(root,edge,fin,color)
        }
      }
    }
    // A low, darker rosette covers the bare soil around the roots.
    for(let j=0;j<10;j++){
      const a=twist+j*2.39996, t=sin(3*a+twist)
      frond(x+.39*cos(a),.724,z+.39*sin(a),a+.28*t,.408+.04*t,
        .35+.085*t,.28+.16*t,.167,j%3?'#245d3b:6':'#457533:6')
    }
    for(let j=0;j<17;j++){
      const a=twist+j*2.4, e=sin(j*3.34+twist*.7)
      const u=x+cos(a)*.68, v=z+sin(a)*.68
      frond(u,.726,v,a,.608+.178*e,.808+.383*e,.48+.37*e,.21+.044*sin(a*5),
        ['#2c7146:6','#789940:6','#276044:6','#547535:6'][(j+k)%4])
      // Every other spoke turns about a quarter circle. Space four
      // blooms round the full pot, visible from both walking directions.
      if (j<=6 && j%2===0) {
        // Strelitzia: narrow upright flame petals, blue beak, cupped red spathe.
        const X=cos(a+.32),Z=sin(a+.32),H=1.64+.31*sin(a*4.33)
        const vtx=(f,w,t)=>P(u+X*f-Z*w,H+t,v+Z*f+X*w)
        g.quad(vtx(.18,-.02,.02),vtx(.18,.023,.02),P(u+.021,.72,v),P(u-.021,.72,v),'leaf')
        g.tri(vtx(.08,.0,-.015),vtx(.39,.034,-.058),vtx(.63,.024,.114),'coral')
        g.tri(vtx(.16,0,.015),vtx(.26,.06,.062),vtx(.54,.05,.216),'blue')
        for(let n=0;n<3;n++){
          const at=.157+.066*n, tilt=.04+.092*n
          g.quad(vtx(at,0,-.03),vtx(at+tilt*.45,-.06,.157),vtx(at+tilt,.04,.427-n*.073),vtx(at+tilt*.49,.073,.154),n===0?'orange':'#ffa939:9')
        }
      }
    }
  }
  for(let i=0;i<4;i++) {
    island(4.7+.4*sin(i*2),-19+i*14,i)
    island(-4.62+.3*cos(i*2),-13.4+i*13.7,i+5)
  }
  // Bentwood chairs and marble bistro tables on both sides of the promenade.
  function dining(x,z,k) {
    lathe(x,z,[[.38,.008],[.38,.064,brass],[.069,.145,brass],[.069,.723,brass],[.29,.784,brass],[.77,.785,'stone'],[.784,.81,brass],[.764,.86,'stone'],[0,.863,'stone']],10)
    lathe(x,z,[[.069,.864],[.102,.96,k%2?'teal':'coral'],[.045,1.07,k%2?'teal':'coral'],[.044,1.101,brass]],6)
    for(let j=0;j<5;j++) frond(x,1.09,z,j*1.26,.16,.14,.1,.05,j%2?'leaf':'orange')
    S(x,.43,z,1.32,.86,1.39)
    for (const s of [-1,1]) {
      const v=z+s*1.16, fabric=k%2?'#cb7955:10':'#126f6a:10'
      if(s>0)lathe(x+.245,z+.38,[[.143,.864],[.149,.879,'ivory'],[.062,.884,'stone'],[.071,.993,'ivory'],[0,.992,'#4a291e:12']],5)
      lathe(x,v,[[.275,.352],[.32,.381,brass],[.326,.488,fabric],[.299,.514,fabric],[0,.533,'fabric']],7)
      for(const u of [-1,1])for(const d of [-1,1]){
        const y=x+u*.28
        g.quad(P(y+u*.048,.01,v+d*.27),P(y+u*.014,.01,v+d*.27),P(y-u*.034,.39,v+d*.2),P(y+u*.036,.39,v+d*.2),'walnut')
        g.quad(P(y+u*.036,.01,v+d*.249),P(y+u*.036,.01,v+d*.282),P(y,.39,v+d*.235),P(y,.39,v+d*.168),'walnut')
      }
      const arc=(i,h,r)=>[x+sin(i)*r,h+24,v+s*cos(i)*r,sin(i),-.084,s*cos(i)]
      for(let j=0;j<7;j++){
        const a=(j-3.5)*.421,b=a+.421
        g.quad(arc(a,.414,.313),arc(b,.414,.313),arc(b,.888,.365),arc(a,.888,.365),fabric)
        g.quad(arc(a,.888,.365).slice(0,3),arc(b,.888,.365).slice(0,3),arc(b,.893,.312).slice(0,3),arc(a,.893,.312).slice(0,3),brass)
        g.quad(arc(a,.893,.312),arc(b,.893,.312),arc(b,.483,.275),arc(a,.483,.275),'fabric')
      }
      S(x,.51,v,.69,1.02,.66)
    }
  }
  for (let i=0;i<4;i++) dining(6.41,-12.55+14*i,i)
  for (let i=0;i<3;i++) dining(-4.61,-6.55+13.7*i,5+i)
  // Recessed brass and walnut lift portals at opposite ends of the gallery.
  for(const s of [-1,1]){
    const z=s<0?-29.88:34.88
    for (const [x,w] of [[-4.89,6.22],[9.69,15.82]]){
      B(x,5.2,z,w,10.4,.24,'ivory'); S(x,5.2,z,w,10.4,.24)
    }
    B(0,6.94,z,3.56,6.92,.24,'ivory')
    S(0,6.92,z,3.56,6.96,.24)
    // Rosewood and brushed brass frame the two lift doors. All trim
    // lies behind the existing door reveal, clear of the walking lane.
    const panel=(a,b,lo,hi,d,m)=>g.quad(P(a,lo,z-s*d),P(b,lo,z-s*d),P(b,hi,z-s*d),P(a,hi,z-s*d),m)
    panel(-3.42,3.42,3.43,8.43,.139,'#6c402d:4')
    for(const dir of [-1,1]){
      panel(1.79*dir,3.42*dir,0,3.43,.139,'#805238:4')
      panel(3.42*dir,3.56*dir,0,8.43,.154,brass)
      for(let i=0;i<6;i++){
        const u=2.61+i*.14
        panel(dir*u,dir*(u+.056),.12,8.29,.149,i%3===0?brass:'#472a19:4')
      }
    }
    panel(-3.56,3.56,8.43,8.55,.16,brass)
    // Limestone wall panels bookend the shopfronts. The dark plinth and
    // inset brass channels bring the skirting back to the main cornice.
    for(const dir of [-1,1]){
      const end=dir<0?7.81:13.23
      const bays=dir<0?2:4
      panel(dir*3.56,dir*end,.02,.19,.152,'#553323:4')
      panel(dir*3.56,dir*end,.19,.238,.153,brass)
      for(let j=0;j<bays;j++){
        const u=3.56+(end-3.56)*j/bays,v=3.56+(end-3.56)*(j+1)/bays
        panel(dir*(u+.021),dir*(v-.021),.245,5.68,.14,j%2?'#dbc8ae:8':'#e4d5bc:8')
        panel(dir*u,dir*(u+.037),.234,5.69,.155,'#a1804d:2')
        panel(dir*(u+.272),dir*(v-.272),4.94,5.015,.157,'light')
        panel(dir*(u+.238),dir*(v-.238),5.015,5.146,.157,brass)
      }
    }
    panel(-1.91,1.91,3.71,3.775,.15,'light')
    // The forward pair stands open to the music hall. Keep its
    // original stock slot for the transom above the threshold.
    const h=s<0?.3:3.44,y=3.44-h/2
    B(0,y,z,3.56,h,.19,'darkglass')
    S(0,y,z,3.56,h,.19)
    for(const dir of [-1,1]){
      B(dir*(s<0?1.67:.76),1.53,z-s*.119,s<0?.22:1.48,3.04,.04,'steel')
      B(dir*1.76,1.75,z-s*.142,.23,3.5,.166,brass)
      B(dir*2.4,1.88,z-s*.16,.105,2.7,.12,'light')
    }
    B(0,3.45,z-s*.142,3.68,.21,.166,brass)
    B(0,3.2,z-s*.21,2.56,.065,.08,'light')
    for(let i=0;i<24;i++){
      const a=i*pi/12, r=i%2?1.23:1.68
      const v=(v,w)=>P(cos(v)*w,6.13+sin(v)*w,z-s*.16)
      g.tri(v(a-.125,.42),v(a+.125,.42),v(a,r),i%2?'#dfa74c:2':'#ffe5ab:9')
      g.quad(v(a,1.87),v(a+pi/12,1.87),v(a+pi/12,1.806),v(a,1.806),'gold')
      g.tri(v(a,.417),v(a+pi/12,.417),v(a,0),i%2?'brass':'gold')
    }
  }
}

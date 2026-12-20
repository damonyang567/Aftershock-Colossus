// A raised, glass-sided lido. All heights are in the ship's local frame.
export function draw(g) {
  const floor = 42.8, surface = 45.25, lip = 45.32, radius = 3.9
  const tau = Math.PI * 2, arcSteps = 14
  const sin = Math.sin, cos = Math.cos
  const mix = (a,b,t) => a + (b-a)*t
  const flat = (x,z,w,d,y,m) => g.quad(
    [x-w/2,y,z-d/2],[x+w/2,y,z-d/2],[x+w/2,y,z+d/2],[x-w/2,y,z+d/2],m)
  g.box(2,floor-.16,3.5,22,.32,45,'#76cad1')
  g.solid(2,floor-.16,3.5,22,.32,45)
  // Porcelain courses and the deep blue border of the basin.
  for(let i=0;i<43;i++) flat(2,-17.5+i,21.94,.018,floor+.005,'#52abb9')
  for(let i=0;i<21;i++) flat(-8+i,3.5,.017,44.95,floor+.006,'#50a9b6')
  for(const s of [-1,1]){
    flat(2+s*9.35,3.5,.37,37.5,floor+.012,'#0d6c86')
    flat(2+s*9.35,3.5,.065,37.5,floor+.014,'aqua')
    flat(2,3.5+s*18.75,19.07,.37,floor+.012,'#0d6c86')
    flat(2,3.5+s*18.75,18.6,.065,floor+.014,'aqua')
    for(let k=0;k<7;k++){
      const z=-12.4+k*5.3
      flat(2+8.48*s,z,.76,.64,floor+.017,'steel')
      for(let j=-3;j<=3;j++) flat(2+8.48*s,z+j*.075,.61,.035,floor+.022,'navy')
    }
  }
  // Inlaid compass rose, legible from below the waterline or after a breach.
  const compass=(a,r,h)=>[2+sin(a)*r,floor+h,3.5-cos(a)*r]
  for(let i=0;i<64;i++){
    const a=tau*i/64, b=tau*(i+1)/64
    for(const [u,v,mat] of [[4.73,4.8,'ivory'],[4.8,5.14,i%2?'teal':'#e5d098'],[5.14,5.3,'navy']])
      g.quad(compass(a,u,.018),compass(a,v,.018),compass(b,v,.018),compass(b,u,.018),mat)
    g.tri(compass(a,4.73,.018),compass(b,4.73,.018),compass(a,0,.018),'#389aab')
  }
  for(let i=0;i<16;i++){
    const a=tau*i/16, r=i%2?2.72:i%4?3.77:4.6
    g.tri(compass(a,0,.03),compass(a-.19635,1.32,.03),compass(a,r,.03),'navy')
    g.tri(compass(a,0,.03),compass(a+.19635,1.32,.03),compass(a,r,.03),i%2?'gold':'ivory')
  }
  g.tube([2,floor+.031,3.5],[2,floor+.065,3.5],.48,'brass',16)
  g.tube([2,floor+.065,3.5],[2,floor+.075,3.5],.31,'navy',16)

  // Each edge stores its position and outward normal so bevels meet around the arcs.
  function wall(a,b,breaks=false,post=true) {
    const p=(u,y,d=0)=>[mix(a[0]+a[2]*d,b[0]+b[2]*d,u),y,mix(a[1]+a[3]*d,b[1]+b[3]*d,u)]
    // Interpolate the radial normals around the curved glazing and
    // across every trim course, but keep the machined arrises sharp.
    function band(from,to,mat){
      const dy=to[0]-from[0],dr=to[1]-from[1],len=Math.hypot(dy,dr)
      const point=(u,course,q)=>[...p(u,...course),q[2]*dy/len,-dr/len,q[3]*dy/len]
      g.quad(point(0,from,a),point(1,from,b),point(1,to,b),point(0,to,a),mat)
    }
    band([floor,-.065],[43.78,-.065],'#187f9b')
    band([43.78,-.065],[43.89,-.065],'aqua')
    band([43.89,-.065],[44.045,-.065],'#116781')
    // A recessed toe channel reflects a narrow line of sky. Its outer
    // flange finishes flush with the teak so the wave can cross it.
    band([44.045,-.065],[44.045,.027],'#1a4142:12')
    band([44.045,.027],[44.039,.048],'chrome')
    band([44.039,.048],[44.011,.081],'#c9ac7d:2')
    band([44.011,.081],[44.008,.098],'#34261d:12')
    band([44.008,.098],[44.008,.214],'#e5d3aa:8')
    band([44.008,.214],[44.005,.227],'brass')
    const center=p(.5,0)
    const solidTop = breaks?44:lip
    g.solid(center[0],(floor+solidTop)/2,center[2],Math.abs(a[0]-b[0])+.135,solidTop-floor,Math.abs(a[1]-b[1])+.135)
    if(breaks) g.tag(1)
    // The optically clear face is one unpainted sheet. Do not draw
    // white highlights on it. They must move with the viewer and water.
    band([44.045,0],[45.3,0],'glass')
    band([45.3,0],[lip,-.018],'chrome')
    band([lip,-.018],[lip,-.066],'#89ced0:9')
    band([lip,-.066],[45.308,-.082],'#d7f3ea:2')
    band([45.308,-.082],[45.246,-.082],'#258b95:9')
    if(breaks) g.tag(0)
    if(post){
      // A dark silicone seal with flush polished cover and a short
      // anchor shoe, instead of opaque railing uprights over the glass.
      const s=p(0,44.68,.008)
      const yaw=Math.atan2(-a[3],a[2])
      g.box(s[0],s[1],s[2],.021,1.268,.029,'#12363a:12',yaw)
      const q=p(0,44.68,.025)
      g.box(q[0],q[1],q[2],.012,1.27,.013,'chrome',yaw)
      const foot=p(0,44.096,.031)
      g.box(foot[0],44.087,foot[2],.064,.082,.094,'#a69b84:2',yaw)
    }
  }

  // The two ends of the breakable pane have fixed jambs. Its centre is unobstructed.
  wall([13,-15.1,1,0],[13,-14,1,0])
  wall([13,-14,1,0],[13,-7,1,0],true)
  for(let i=0;i<7;i++) wall([13,-7+i*29.1/7,1,0],[13,-7+(i+1)*29.1/7,1,0])
  for(let i=0;i<10;i++) wall([-9,-15.1+i*3.72,-1,0],[-9,-15.1+(i+1)*3.72,-1,0])
  for(const sign of [-1,1]){
    const end = 3.5+sign*22.5
    for(const side of [-1,1]){
      const cx=2+side*7.1, cz=3.5+sign*18.6
      wall([2+side*2.4,end,0,sign],[cx,end,0,sign])
      const arc=t=>[cx+side*radius*cos(t),cz+sign*radius*sin(t),side*cos(t),sign*sin(t)]
      const corner=[2+side*11,44,end]
      for(let k=0;k<arcSteps;k++) {
        const a=arc(k*tau/(4*arcSteps)), b=arc((k+1)*tau/(4*arcSteps))
        wall(a,b,false,(k===0&&sign===1)||k===8)
        g.tri(corner,[a[0],44,a[1]],[b[0],44,b[1]],'teak')
        const inner=side>0?Math.max(a[0],b[0]):Math.min(a[0],b[0])
        const w = Math.abs(corner[0]-inner)
        if(w>.001) g.solid((corner[0]+inner)/2,43.4,(a[1]+b[1])/2,w,1.2,Math.abs(a[1]-b[1]))
      }
    }
    // A dry stair flight and a submerged flight join at the coping.
    // The cut end grain, recessed light and non-slip strips follow a
    // single section, including the two exposed ends of the staircase.
    for(let i=0;i<6;i++){
      const top=44+(i+1)*.22, z=end+sign*(5.5-i)*.48
      const edge=z+sign*.24
      const p=(x,dy,d)=>[x,top+dy,edge+sign*d]
      const strip=(a,b,y,d,v,f,m)=>g.quad(p(a,y,d),p(b,y,d),p(b,v,f),p(a,v,f),m)
      const left=-.4, right=4.4
      // Only the anterior face of each riser is visible. Closing the
      // sides under the tread keeps the staircase solid from the deck.
      strip(left,right,-.22,0,-.198,0,'#98663c:4')
      strip(left,right,-.198,0,-.075,0,'#e5d5b6:8')
      strip(left,right,-.075,0,-.041,0,'#52321a:4')
      strip(left,right,-.041,0,-.041,.023,'#835330:4')
      strip(left,right,-.041,.023,-.013,.023,'#a16335:4')
      strip(left,right,-.013,.023,0,.013,'#c39660:4')
      strip(left,right,0,.013,.004,0,'#f0c77e:2')
      strip(left,right,.004,0,.004,-.48,i%2?'#b97543:4':'#c5834b:4')
      for(const x of [left,right]){
        g.quad([x,44,edge],[x,44,z-sign*.24],p(x,-.041,-.48),p(x,-.041,0),'#e5d5b6:8')
        g.quad(p(x,-.041,.023),p(x,-.041,-.48),p(x,.004,-.48),p(x,.004,.023),'#97613e:4')
      }
      for(const x of [.63,3.37]){
        strip(x-.187,x+.187,-.147,.003,-.094,.003,'#7c5538:2')
        strip(x-.181,x+.181,-.141,.004,-.100,.004,'#392315:12')
        strip(x-.165,x+.165,-.136,.006,-.109,.006,'#ffc378:5')
      }
      strip(left,right,.006,-.033,.006,-.061,'#795339:12')
      strip(left,right,.006,-.25,.006,-.258,'#70442a:4')
      for(const x of [-.265,4.265])strip(x-.009,x+.009,.007,-.013,.007,-.478,'brass')
      g.solid(2,(44+top)/2,z,4.8,top-44,.48)
    }
    for(let i=0;i<11;i++){
      const top=lip-i*.23, z=end-sign*(i+.5)*.47
      g.box(2,(floor+top)/2,z,4.8,top-floor,.47,'#7ed1d2')
      g.box(2,top+.009,z-sign*.184,4.8,.018,.086,i===0?'pearl':'teal')
      g.solid(2,(floor+top)/2,z,4.8,top-floor,.47)
    }
    for(const s of [-1,1]){
      const x=2+s*2.13
      // Sweep a single tube through the bent return and crown. The
      // handrail's tangent stays continuous through both transitions.
      const rail=[], bends=[]
      const p=(d,y)=>[x,y,end+sign*d]
      const fillet=(a,b,c)=>{
        bends.push(p(...a),p(...c))
        for(let k=0;k<=4;k++){
          const u=k*.25,v=1-u
          rail.push(p(a[0]*v*v+2*b[0]*u*v+c[0]*u*u,a[1]*v*v+2*b[1]*u*v+c[1]*u*u))
        }
      }
      rail.push(p(2.64,44.2))
      fillet([2.64,44.91],[2.64,45.07],[2.48,45.142])
      fillet([.48,46.043],[.22,46.16],[-.01,46.16])
      fillet([-.04,46.16],[-.26,46.16],[-.51,46.037])
      rail.push(p(-4.95,43.86),p(-4.95,43.02))
      g.line(rail,.042,'chrome',8)
      // One box per bend or vertical return, roughly one per tread on the slopes.
      const path=[rail[0],...bends,...rail.slice(-2)]
      for(let j=1;j<path.length;j++){
        const [,y0,z0]=path[j-1], [,y1,z1]=path[j]
        const n=Math.max(1,Math.ceil(Math.abs(z1-z0)/.5))
        const dy=(y1-y0)/n, dz=(z1-z0)/n
        for(let k=0;k<n;k++)
          g.solid(x,y0+(k+.5)*dy,z0+(k+.5)*dz,.084,Math.abs(dy)+.084,Math.abs(dz)+.084)
      }
      g.tube([x,45.32,end],[x,46.16,end],.036,'steel',7)
      g.solid(x,45.74,end,.075,.84,.075)
      for(const [d,y] of [[2.64,44.224],[0,45.324]]){
        g.tube(p(d,y),p(d,y+.026),.103,'chrome',10,.081)
      }
    }
  }

  // The handrails are continuous bent steel tubes. Rings share their
  // vertices through each bend so there are no end caps between elbows.
  for(const s of [-1,1]){
    // At the bow, the ladder is tangent to the curved glass. This keeps
    // both deck sockets off the channel and both legs inside the basin.
    const near=s===1, sides=near?24:10, bends=near?18:12
    const turn=near?.4:0, c=cos(turn), h=sin(turn)
    const x=near?9.1+radius*c:-9, z=near?-15.1-radius*h:12.75
    const point=(r,y,d)=>[x+s*r*c+d*h,y,z-s*r*h+d*c]
    for(const direction of [-1,1]){
      const offset=direction*.48
      let old
      function ring(cx,cy,angle,r=near?.057:.046){
        const row=[]
        for(let j=0;j<=sides;j++){
          const t=j*tau/sides, w=r*cos(t)
          const nx=s*cos(t)*cos(angle),nz=sin(t)
          const a=[...point(cx+w*cos(angle),cy+w*sin(angle),offset+r*sin(t)),
            nx*c+nz*h,cos(t)*sin(angle),-nx*h+nz*c]
          row.push(a)
          if(old&&j)g.quad(old[j-1],old[j],a,row[j-1],'chrome')
        }
        old=row
      }
      ring(.58,44.053,0)
      if(near){
        ring(.58,44.106,0,.059)
        ring(.58,44.116,0,.057)
      }
      for(let i=0;i<=bends;i++){
        const t=Math.PI*i/bends
        ring(.022+.558*cos(t),(near?45.135:45.029)+.558*sin(t),t)
      }
      ring(-.536,43.23,Math.PI)
      const [leg,,zz]=point(.58,0,offset)
      // Rubber isolation gasket, chrome socket, spun collar and bolts.
      // Lathed escutcheon shared by both legs. Consecutive rings form
      // the rubber foot, plated skirt, spun shoulder and collar seam.
      const n=near?24:9
      const profile=[[.004,.143],[.018,.143,'rubber'],[.027,.149,'chrome'],
        [.039,.149,'chrome'],[.048,.136,'chrome'],[.049,.096,'#b4976e:2'],
        [.066,.073,'chrome'],[.086,.071,'chrome'],[.089,.067,'#45382b:12'],
        [.101,.067,'chrome'],[.105,near?.056:.045,'chrome']]
      for(let j=1;j<profile.length;j++){
        const dy=profile[j][0]-profile[j-1][0],dr=profile[j][1]-profile[j-1][1]
        const normal=1/Math.hypot(dy,dr)
        const foot=(k,i)=>{
          const a=i*tau/n,c=cos(a),s=sin(a)
          return [leg+profile[k][1]*c,44+profile[k][0],zz+profile[k][1]*s,
            dy*c*normal,-dr*normal,dy*s*normal]
        }
        for(let i=0;i<n;i++)g.quad(foot(j-1,i),foot(j-1,i+1),foot(j,i+1),foot(j,i),profile[j][2])
      }
      if(near)for(let i=0;i<4;i++){
        const a=tau*(i+.5)/4, u=leg+.113*cos(a),v=zz+.113*sin(a)
        g.tube([u,44.048,v],[u,44.056,v],.012,'chrome',6)
      }
      g.tube(point(-.536,43.23,offset),point(-.09,43.23,offset),.043,'steel',8)
      g.tube(point(-.14,43.23,offset),point(-.062,43.23,offset),.091,'rubber',8)
    }
    for(let j=0;j<7;j++){
      const y=43.36+j*.27
      g.box(...point(-.536,y,0),.14,.054,.96,'chrome',turn)
      g.box(...point(-.536,y+.032,0),.103,.013,.862,'navy',turn)
      for(const k of [-1,1])g.box(...point(-.536-k*.027,y+.041,0),.009,.005,.826,'steel',turn)
    }
  }

  // The optical pass handles small waves. Share each physical vertex
  // between neighbouring patches, retaining every segment of the glass.
  g.tag(2)
  const columns=12
  let prior
  function waterRow(z,halfWidth){
    const row=[]
    for(let j=0;j<=columns;j++){
      const x=2+halfWidth*(2*j/columns-1)
      const a=1.92*x+.83*z, b=3.3*z-.8*x
      const nx=-.02304*cos(a)-.0072*sin(b),nz=-.00996*cos(a)+.0297*sin(b)
      const inv=1/Math.hypot(nx,1,nz)
      row.push([x,surface+.012*sin(a)+.009*cos(b),z,nx*inv,inv,nz*inv])
      if(prior&&j)g.quad(prior[j-1],prior[j],row[j],row[j-1],'water')
    }
    prior=row
  }
  for(let i=arcSteps;i>0;i--){
    const a=i*tau/(4*arcSteps)
    waterRow(-15.1-radius*sin(a),7.1+radius*cos(a))
  }
  for(let i=0;i<=36;i++)waterRow(-15.1+37.2*i/36,11)
  for(let i=1;i<=arcSteps;i++){
    const a=i*tau/(4*arcSteps)
    waterRow(22.1+radius*sin(a),7.1+radius*cos(a))
  }
  g.tag(0)
}

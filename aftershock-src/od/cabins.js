// The hotel wraps from the bridge wings around the transom. Coordinates along
// the shell are [half beam, station, inward x, inward z]. The last two entries
// turn the balcony bays around the stern without pinching their corner panels.
export function draw(g) {
  const floors = [15, 18.5, 22, 25.5, 29, 34, 37, 40.5, 44]
  const stations = [
    [25.2,-141], [27.4,-130], [28.6,-116], [28.69,-113], [29,-101],
    [29,-80], [29,-73], [29,-67], [29,-30], [29,-24], [29,24],
    [29,31], [29,55], [29,62], [29,104], [29,112], [29,127],
    [29,135], [29,143], [28.8,158], [28.1,168,.99,.14],
    [26.5,174,.92,.38], [24,178,.72,.69], [19.5,181,.39,.92],
    [15,182,.09,1], [0,182,0,1]
  ]
  // Overhanging pavilion decks alternate with recessed terraces. Pull the
  // upper storeys further in at the stern to form a cascade of sundecks.
  const setbacks = [0, -.14, -.18, -.03, .16, .36, .58, .81, 1]
  function contour(j, k) {
    const p = stations[j], z = p[1]
    const step = j===0 && k<4 ? 0 : setbacks[k]
    const cove = (j===7 || j===8 || j===11 || j===12 || j===15 || j===16) ? 1.42 :
      ((j===9||j===10||j===13||j===14||j===17||j===18) ? -.84 : 0)
    const aft = Math.min(1, Math.max(0, (z-143)/31))
    return [p[0] - (p[0]===0 ? 0 : step*(1+aft*1.05) + (k>0 && k<8 ? cove : 0)),
      z - aft*step*8, p.length>2?p[2]:1, p.length>2?p[3]:0]
  }
  for (const sign of [-1,1]) {
    function v(p, y, d) { return [sign*(p[0] - d*p[2]), y, p[1] - d*p[3]] }
    function between(a, b, t) {
      return [a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t,
        a[2]+(b[2]-a[2])*t, a[3]+(b[3]-a[3])*t]
    }
    function strip(a,b,y,d,h,e,m) {
      g.quad(v(a,y,d),v(b,y,d),v(b,h,e),v(a,h,e),m)
    }
    // At changes of setback the four corners of a pane need not be
    // coplanar. Use its two local tangents at each corner so the horizon
    // and the room behind it stay continuous across the shared diagonal.
    function glassCorner(p,next,prev) {
      const x=next[0]-p[0],y=next[1]-p[1],z=next[2]-p[2]
      const u=prev[0]-p[0],w=prev[1]-p[1],t=prev[2]-p[2]
      return [p[0],p[1],p[2],y*t-z*w,z*u-x*t,x*w-y*u]
    }
    function glass(a,b,c,d,m) {
      g.quad(glassCorner(a,b,d),glassCorner(b,c,a),glassCorner(c,d,b),glassCorner(d,a,c),m)
    }
    function end(p, y, h, width, m) {
      g.quad(v(p,y,0),v(p,y,width),v(p,h,width),v(p,h,0),m)
    }
    function ledge(a,b,y,w) {
      strip(a,b,y-.34,w,y-.34,.17,'#637c8f:9')
      strip(a,b,y-.34,.17,y-.23,-.085,'#c2cfd9:9')
      strip(a,b,y-.23,-.085,y+.075,-.085,'#fcfcf6:9')
      strip(a,b,y+.075,-.085,y+.075,w,'#b99372:4')
    }
    function openDeck(a,b,y,w) {
      // Outer promenade, low sill and an open, double stainless handrail.
      strip(a,b,y-.45,w,y-.45,.42,'pearl')
      strip(a,b,y-.45,.42,y-.22,-.06,'ivory')
      strip(a,b,y-.22,-.06,y,-.06,'white')
      strip(a,b,y,-.06,y,w,'teak')
      strip(a,b,y,.04,y+.26,.04,'glass')
      // An extruded teak cap, polished stainless cables and folded posts.
      strip(a,b,y+1.026,-.028,y+1.116,-.028,'walnut')
      strip(a,b,y+1.116,-.028,y+1.116,.127,'teak')
      strip(a,b,y+1.116,.127,y+1.026,.127,'walnut')
      for (const h of [.51,.79]) strip(a,b,y+h-.022,.04,y+h+.022,.04,'chrome')
      const n = Math.ceil((b[1]-a[1])/2.7)
      for(let i=0;i<n;i++){
        const p=between(a,b,i/n), q=between(a,b,(i+.04)/n)
        strip(p,q,y,.035,y+1.11,.035,'chrome')
        end(p,y,y+1.11,.104,'steel')
      }
      const x = (a[0]+b[0])*.5, z=(a[1]+b[1])*.5
      g.solid(sign*(x-w*.5),y-.22,z,w,.44,b[1]-a[1])
      g.solid(sign*(x-.04),y+.54,z,.17,1.08,b[1]-a[1])
    }
    for (let k=0;k<8;k++) {
      const y=floors[k], h=floors[k+1], start=k<4?0:k===4?3:6
      for (let j=start;j<stations.length-1;j++) {
        const a=contour(j,k), b=contour(j+1,k)
        const c=contour(j,k+1), d=contour(j+1,k+1)
        const casino = sign<0 && j===9 && k<4
        const suite = sign>0 && j===7 && k>=6
        if (casino || suite) {
          if ((casino && k===0) || (suite && k===6)) {
            const top=casino?16:36.8
            strip(a,b,y-.34,3.8,y-.34,.25,'pearl')
            strip(a,b,y-.34,.25,top,.04,'white')
            strip(a,b,top,.04,top,3.8,'teak')
          }
          if ((casino && k===3) || (suite && k===7)) {
            strip(c,d,h-.5,3.8,h-.5,-.02,'ivory')
            strip(c,d,h-.5,-.02,h-.34,.17,'pearl')
          }
          const base=k===0?16:k===6?36.8:y, crown=k===3||k===7?h-.5:h
          for (const pair of [[a,c],[b,d]]) {
            const l=pair[0],r=pair[1]
            g.quad(v(l,base,0),v(l,base,3.8),v(r,crown,3.8),v(r,crown,0),'white')
          }
          if(k===7) strip(c,d,43.66,.17,43.98,-.1,'white')
          continue
        }
        const length=Math.hypot(a[0]-b[0],a[1]-b[1])
        const n=Math.max(1,Math.round(length/5.55))
        // The deeper panelling gives each glass door a dark ceiling reveal.
        // The skirt is continuous across bay divisions, so distant cabins
        // read as clean thin ivory bands instead of a field of white pixels.
        const depth=2.52
        const rail=(l,r)=>{
          ledge(l,r,y,depth+.09)
          // The smoked lower guard catches a distinct horizon below the
          // bright top rail. The handrail sits on open posts above it.
          glass(v(l,y+.075,.16),v(r,y+.075,.16),v(r,y+.748,.025),v(l,y+.748,.025),pane(k,j,n,true))
          strip(l,r,y+1.006,.018,y+1.116,.018,'white')
          strip(l,r,y+1.116,.018,y+1.116,.16,'#956337:4')
        }
        if(k>0&&(j===6||j===8||j===10||j===12||j===14||j===16)){
          // Two tangent returns soften the junctions of the balcony banks.
          const a1=between(a,b,.24), b1=between(a,b,.76)
          a1[0]=a[0]+.09*(b[0]-a[0]); b1[0]=b[0]-.09*(b[0]-a[0])
          rail(a,a1);rail(a1,b1);rail(b1,b)
        }else rail(a,b)
        const tint=pane(k,j,n,false)
        glass(v(a,y+.075,depth),v(b,y+.075,depth),v(d,h-.34,depth),v(c,h-.34,depth),tint)
        // On the double-height run, a recessed transom separates the
        // sliding doors from fixed upper lights. Follow the glass rake,
        // including the stepped-in panels round the stern.
        if(k===4){
          const frame=(p,q,u,d=.055)=>v(between(p,q,(u-.075)/(h-y-.415)),y+u,depth-d)
          const l=frame(a,c,2.59),r=frame(b,d,2.59)
          g.quad(frame(a,c,2.49),frame(b,d,2.49),r,l,'#738795:2')
          g.quad(l,r,frame(b,d,2.59,-.05),frame(a,c,2.59,-.05),'#a9b7bd:2')
        }
        // The roof strip has a black rubber gasket under a bright casing.
        if(k===7)strip(c,d,h-.64,.05,h-.34,.05,'navy')
        for (let i=0;i<n;i++) {
          const t=i/n, q=between(a,b,t), r=between(c,d,t)
          // Each divider sweeps forward under the overhead slab. Two
          // shallow returns give its lacquered nose a rolled highlight.
          const foot=.27, head=.14
          const l=between(a,b,t+.228/length), u=between(c,d,t+.296/length)
          const top=h-.34, crown=top-.47
          const t0=(crown-y-.076)/(top-y-.076)
          const lm=between(q,r,t0), rm=between(l,u,t0)
          const A=v(q,y+.076,foot), B=v(l,y+.076,foot)
          const C=v(lm,crown,.38),D=v(rm,crown,.38)
          const E=v(r,top,head), F=v(u,top,head)
          // At the forward bulkhead and salon ends the full-height
          // return occupies this plane already. Leave it unobstructed.
          if(i>0 || (j!==start && !(sign>0&&j===8&&k>=6) && !(sign<0&&j===10&&k<4))){
            g.quad(A,v(q,y+.076,depth),v(r,top,depth),C,'#869faf:9')
            g.tri(C,v(r,top,depth),E,'#a4b4bb:9')
          }
          const roll=(point,d,h)=>[point[0],point[1],point[2],sign,h,d]
          g.quad(roll(A,-.45,-.02),roll(B,.45,-.02),roll(D,.45,-.17),roll(C,-.45,-.17),'white')
          g.quad(roll(C,-.45,-.17),roll(D,.45,-.17),roll(F,.45,-.61),roll(E,-.45,-.61),'pearl')
          const mid=between(a,b,t+.49/n), right=between(a,b,t+.513/n)
          g.quad(v(mid,y+.076,.02),v(right,y+.076,.02),v(right,y+1.11,.02),v(mid,y+1.11,.02),'#dde2dc:9')
          const detail=((i+7)*(i+3)*7+j*11+k*17+(sign+1)*5+i*k*3)%19
          // The clump fans out from inside the trough. Each blade folds
          // along its central rib and tapers to its own sunlit point.
          if ((detail===0 || detail===2 || detail===6 || detail===12) && j<20) {
            const l=between(a,b,t+.62/n), r=between(a,b,t+.88/n)
            strip(l,r,y+.10,.84,y+.87,.73,'#97532c:4')
            strip(l,r,y+.87,.73,y+.87,1.25,'walnut')
            strip(l,r,y+.84,.72,y+.90,.72,'ivory')
            const phase=detail*1.31+i*.81+j*1.97+k
            for (let leaf=0;leaf<6;leaf++) {
              const s=leaf-2.5, wave=Math.sin(phase+leaf*2.4)
              const root=.75+s*.032, reach=s*.042+wave*.026
              const rise=.88-.117*Math.abs(s)+.19*wave, d=.77+.26*Math.cos(phase+leaf*2.4)
              const blade=(u,w,h,e)=>v(between(a,b,t+(root+reach*u+w)/n),y+.87+h,e)
              const shoulder=(d+.99)*.5
              g.quad(blade(0,0,0,.99),blade(.48,-.035,rise*.55,shoulder+.078),
                blade(1,0,rise,d),blade(.62,.034,rise*.66,shoulder+.022),
                ['#508237:6','#286344:6','#819d42:6','#386e34:6'][(leaf+k+i)%4])
            }
          }
          if (detail===9 || detail===14 || detail===13 || detail===4 || detail===16) {
            // Paired canvas deck chairs. The slanted backs catch light
            // above the cap rail while the legs remain behind blue glazing.
            for(const offset of [.18,.62]){
              const l=between(a,b,t+offset/n),rr=between(a,b,t+(offset+.17)/n)
              strip(l,rr,y+.53,.44,y+.55,1.18,'oak')
              strip(l,rr,y+.55,1.18,y+1.35,1.61,detail===13?'#a65536:10':detail===4?'#478889:10':'#e1d5bb:10')
            }
          }
        }
        if (j===start) {
          // Close the leading edge right up to the adjoining glazed
          // bulkhead, including the exposed ends of the deck slabs.
          const inner=k>=5?25.46:k===4?25.86:22.54
          const z=a[1]
          const edge=(u,b)=>[sign*u,b,z]
          g.quad(v(a,y,0),edge(inner,y),edge(inner,h),v(c,h,0),'pearl')
          const cap=(u,b)=>[sign*u,b,z-.017]
          g.quad(cap(a[0]+.078,y-.32),cap(inner,y-.32),cap(inner,y+.078),cap(a[0]+.078,y+.078),'white')
          if(k>=4){
            // Folded bronze jamb at the joint with the cabin gallery.
            const face=(u,t)=>[sign*u,t,z-.027]
            g.quad(face(inner+.08,y),face(inner+.22,y),face(inner+.22,h),face(inner+.08,h),'brass')
          }
        }
        if (j<20) {
          const xm=(a[0]+b[0])*.5, zm=(a[1]+b[1])*.5
          g.solid(sign*(xm-1.3),(h+y)*.5,zm,2.48,h-y,b[1]-a[1])
        }
        if (k===7) {
          strip(c,d,43.66,3.2,43.66,.32,'pearl')
          strip(c,d,43.66,.32,43.8,-.1,'ivory')
          strip(c,d,43.8,-.1,43.98,-.1,'white')
        }
      }
      // A broad backstop follows the receding stern.
      for (const j of [20,21,22]) {
        const a=contour(j,k), b=contour(j+1,k)
        g.solid(sign*((a[0]+b[0])*.5-a[2]*1.2),(h+y)*.5,(a[1]+b[1])*.5-a[3]*1.2,
          Math.abs(a[0]-b[0])+1.96,h-y,b[1]-a[1]+1.25)
      }
      const tail=contour(25,k)
      g.solid(sign*9,(h+y)*.5,tail[1]-1.85,18,h-y,2.15)
    }
    // The rounded hotel tucks beneath the squared-off landing deck. A deep
    // return and seven tapered steel knees carry each projecting corner.
    const corner=[[28,143],[28,155],[28,162],[28,167],[28,172],[28,174],[13,174]]
    const knuckle=(j,t)=>{
      const p=contour(j+18,8), q=corner[j]
      const u=(1-t)*(1-t)
      return [sign*(p[0]+.09+(q[0]-p[0]-.09)*t),43.59-.68*u, p[1]+(q[1]-p[1])*t]
    }
    for(let j=1;j<corner.length;j++){
      const q=corner[j-1],r=corner[j]
      const flange=(p,y)=>[sign*p[0],y,p[1]]
      g.quad(flange(q,43.59),flange(r,43.59),flange(r,43.89),flange(q,43.89),'pearl')
      for(let i=0;i<3;i++){
        const a=i/3,b=(i+1)/3
        g.quad(knuckle(j-1,a),knuckle(j,a),knuckle(j,b),knuckle(j-1,b),i===0?'#97adb9':i===1?'pearl':'white')
      }
    }
    for(let k=0;k<7;k++){
      const t=2+k*.5,a=Math.floor(t),u=t-a
      const inner=between(contour(a+18,7),contour(a+19,7),u)
      const edge=corner[a],next=corner[a+1]
      const x0=inner[0]+.02,z0=inner[1],x1=edge[0]+u*(next[0]-edge[0])-.13,z1=edge[1]+u*(next[1]-edge[1])-.13
      const len=Math.hypot(x1-x0,z1-z0)
      const rib=(t,y,w)=>[sign*(x0+t*(x1-x0)+w*(z1-z0)/len),y,z0+t*(z1-z0)-w*(x1-x0)/len]
      const curve=[[0,40.42],[.18,40.66],[.38,41.45],[.61,42.58],[.81,43.16],[1,43.59]]
      for(let i=1;i<curve.length;i++){
        const [a,h]=curve[i-1],[b,m]=curve[i]
        g.quad(rib(a,h,-.13),rib(a,h,.13),rib(b,m,.13),rib(b,m,-.13),'#829da9')
        for(const w of [-.13,.13]){
          const color=w<0?'#c8d4da':'white'
          g.quad(rib(a,h,w),rib(b,m,w),rib(b,m+.34,w),rib(a,h+.34,w),color)
        }
      }
    }
    // Bridge wings and the two exterior paths around the observation dome.
    for (let j=0;j<3;j++) {
      const a=contour(j,4), b=contour(j+1,4)
      const w=Math.min(a[0],b[0])-16
      openDeck(a,b,29,w)
      g.quad(v(a,29,w),v(b,29,w),[sign*15.94,29,b[1]],[sign*15.94,29,a[1]],'teak')
      g.solid(sign*(16+(Math.max(a[0],b[0])-16)*.25),28.78,(a[1]+b[1])*.5,(Math.max(a[0],b[0])-16)*.5,.44,b[1]-a[1])
    }
    for (let j=1;j<6;j++) {
      const a=contour(j,5), b=contour(j+1,5)
      const w=Math.min(a[0],b[0])-22
      openDeck(a,b,34,w)
      g.quad(v(a,34,w),v(b,34,w),[sign*21.95,34,b[1]],[sign*21.95,34,a[1]],'teak')
      g.solid(sign*22.8,33.78,(a[1]+b[1])*.5,1.65,.44,b[1]-a[1])
    }
    // The bridge wing's windscreen flares over the promenade. Each station
    // carries its own outward normal so the roof wraps the rounded corners.
    const brow=[[16,-141,0,-1],[21,-141,0,-1],[23.63,-141,0,-1],
      [24.31,-140.87,.38,-.924],[24.83,-140.49,.707,-.707],
      [25.21,-139.9,.924,-.38],[25.43,-139.12,.981,-.196],
      [27.24,-130,.99,-.14],[28.44,-116,.997,-.055],[28.53,-113,1,0]]
    const flanges=[
      [28.57,-.38],[28.79,.29,'pearl'],[29.16,.32,'white'],
      [29.32,.06,'#738692'],[29.91,.22,'#102839'],[30.03,.24,'steel'],
      [30.36,.33,'#173850'],[31.96,.75,null],[32.98,1.02,'darkglass'],
      [33.08,1.04,'#132b3e'],[33.19,1.48,'pearl'],[33.45,1.59,'white'],
      [33.68,1.32,'white'],[33.78,-.49,'pearl']]
    function rim(p,y,offset){
      return [sign*(p[0]+offset*p[2]),y,p[1]+offset*p[3]]
    }
    for(let j=1;j<brow.length;j++){
      const a=brow[j-1],b=brow[j]
      for(let k=1;k<flanges.length;k++){
        const [lo,w]=flanges[k-1],[hi,d,mat]=flanges[k]
        if(mat)g.quad(rim(a,lo,w),rim(b,lo,w),rim(b,hi,d),rim(a,hi,d),mat)
      }
      const width=Math.hypot(b[0]-a[0],b[1]-a[1])
      const n=Math.ceil(width/2.44)
      for(let i=0;i<n;i++){
        const l=between(a,b,i/n),r=between(a,b,i/n+.119/width)
        g.quad(rim(l,29.86,.24),rim(r,29.86,.24),rim(r,33.12,1.10),rim(l,33.12,1.10),'navy')
        g.quad(rim(l,29.86,.24),rim(l,29.86,.035),rim(l,33.12,.89),rim(l,33.12,1.10),'steel')
      }
    }
    // A scalloped lowered visor shades the bridge from overhead glare.
    for(let j=0;j<3;j++){
      const a=contour(j,4), b=contour(j+1,4)
      const x0=sign*(a[0]+.27), x1=sign*(b[0]+.27)
      g.quad([sign*16,33.49,a[1]],[x0,33.49,a[1]],[x1,33.49,b[1]],[sign*16,33.49,b[1]],'pearl')
      g.quad([x0,33.49,a[1]],[x1,33.49,b[1]],[x1,33.78,b[1]],[x0,33.78,a[1]],'white')
      g.quad([sign*16,33.78,a[1]],[x0,33.78,a[1]],[x1,33.78,b[1]],[sign*16,33.78,b[1]],'pearl')
      if (j===0) {
        g.quad([sign*16,33.49,a[1]],[x0,33.49,a[1]],[x0,33.78,a[1]],[sign*16,33.78,a[1]],'white')
        g.box(sign*24.81,33.28,-140.51,.41,.42,1.12,'navy')
        g.box(sign*25.023,33.27,-140.52,.055,.23,.82,sign>0?'#1ad39d':'red')
        g.box(sign*24.81,33.27,-141.088,.34,.23,.05,sign>0?'#1ad39d':'red')
      }
      for(let i=0;i<2;i++) {
        const p=between(a,b,i*.5)
        g.tube(v(p,29,.38),v(p,33.49,.96),.115,'pearl',6)
      }
    }
    // Paired communications platforms outboard of the conservatory sightline.
    // The forward centre stays clear all the way to the horizon from the piano.
    const px=sign*19.62,pz=-134.54
    const shaft=(y,h,r,s,m,n=10)=>g.tube([px,y,pz],[px,h,pz],r,m,n,s)
    g.box(px,33.87,pz,5.86,.24,5.47,'pearl')
    g.solid(px,33.59,pz,5.86,.8,5.47)
    shaft(33.99,34.24,2.17,2.07,'steel')
    shaft(34.24,34.56,2.07,1.83,'white')
    shaft(34.56,36.61,1.53,.81,'pearl')
    shaft(36.61,36.92,.98,1.22,'navy')
    shaft(36.92,37.06,1.26,1.36,'white')
    g.ell(px,38.61,pz,2.06,2.08,2.06,'white',16,10)
    shaft(38.57,38.65,2.09,2.09,'#99b4c3',16)
    g.solid(px,35.44,pz,2.65,3.07,2.65)
    g.solid(px,38.65,pz,3.53,3.56,3.53)
    // A ladder-backed weather mast and the horizontal scanner on either wing.
    const mx=sign*15.43,mz=pz+.32
    g.box(mx,33.86,mz,1.87,.41,2.22,'steel')
    g.tube([mx,34.04,mz],[mx,41.4,mz+.68],.48,'white',8,.136)
    g.tube([mx,41.4,mz+.68],[mx,43.7,mz+.68],.09,'chrome',6,.04)
    g.box(mx,39.71,mz+.31,3.45,.21,1.97,'pearl')
    g.box(mx,39.91,mz-.13,.89,.34,.65,'navy')
    g.box(mx,40.18,mz-.13,4.22,.27,.33,'white',sign*.17)
    g.box(mx,41.35,mz+.63,2.91,.124,.16,'white')
    g.solid(mx,37.62,mz+.31,.78,7.47,1.15)
    for(const s of [-1,1]){
      const dx=mx+s*1.33
      g.tube([mx,37.69,mz+.4],[dx,39.63,mz+.37],.089,'pearl',4)
      g.tube([dx,41.38,mz+.63],[dx,42.37,mz+.63],.058,'chrome',4,.031)
      g.box(dx,42.37,mz+.63,.137,.16,.137,sign>0?'light':'red')
    }
    // Bulkheads at the ends of the open galleries. Keep the wheelhouse
    // and upper salon doors clear, and finish the exposed edges with railings.
    for (const row of [[-113,29,34,16,25.96],[-73,34,44,14,25.55]]) {
      const z=row[0], y=row[1], h=row[2], l=row[3], r=row[4]
      const face=(a,b,lo,hi,d,m)=>g.quad([sign*a,lo,z-d],[sign*b,lo,z-d],[sign*b,hi,z-d],[sign*a,hi,z-d],m)
      // The far camera can resolve only a few centimetres of depth at
      // this range. Cut actual openings in the bulkhead. Each line of
      // sight now meets one surface, even at the chrome glazing bars.
      const left=l+.5,right=r-.5,step=(right-left)/5
      for(let k=0;k<(h-y)/5;k++){
        const floor=y+k*5,lo=floor+.87,hi=lo+2.66
        face(l,r,floor,lo-.09,.014,'pearl')
        face(l,r,hi,floor+5,.014,'pearl')
        face(l,left,lo-.09,hi,.014,'pearl')
        face(right,r,lo-.09,hi,.014,'pearl')
        face(left,right,lo-.09,lo,.014,'brass')
        // Return the sill, head and jambs into the recess. The five
        // panes and four mullions share edges on the backing plane.
        const front=z-.014,back=z+.086
        const edge=(x,Y,d)=>[sign*x,Y,d]
        for(const x of [left,right])
          g.quad(edge(x,lo,front),edge(x,hi,front),edge(x,hi,back),edge(x,lo,back),'steel')
        for(const Y of [lo,hi])
          g.quad(edge(left,Y,front),edge(right,Y,front),edge(right,Y,back),edge(left,Y,back),Y===lo?'brass':'navy')
        let cursor=left
        for(let i=1;i<=5;i++){
          const x=left+i*step
          face(cursor,i===5?right:x-.048,lo,hi,-.086,'darkglass')
          if(i<5)face(x-.048,x+.048,lo,hi,-.086,'chrome')
          cursor=x+.048
        }
      }
      g.solid(sign*(l+r)*.5,(y+h)*.5,z+.08,r-l,h-y,.18)
    }
    for (const row of [[-141,29,16,24.77],[-130,34,0,26.85]]) {
      const z=row[0],y=row[1],l=row[2],r=row[3]
      for(const h of [.34,.72,1.11]) g.tube([sign*l,y+h,z],[sign*r,y+h,z],h>1?.066:.032,h>1?'teak':'chrome',6)
      const n=Math.ceil((r-l)/2.5)
      for(let i=0;i<n;i++) {
        const x=sign*(l+(r-l)*i/n)
        g.tube([x,y,z],[x,y+1.11,z],.052,'white',5)
      }
      g.solid(sign*(l+r)*.5,y+.55,z,r-l,1.1,.12)
    }
    // Flaring white cheeks where the foredeck meets the glazed bridge.
    const cheek=contour(0,4)
    g.quad([0,27,-141],[sign*25.2,27,-141],v(cheek,29,0),[0,29,-141],'white')
    g.solid(sign*12.3,27.92,-140.79,24.6,1.84,.42)
  }
}

// On the cabins' untextured panels, a reserved RGB565 family carries a
// floor, station and bay count. One continuous piece of glass can then
// show every room's own blinds, warm interior, two sliding leaves and a
// correctly aligned reflected horizon without a new draw for each room.
function pane(k,j,n,rail){
  const w=(rail?0xa000:0xb000)|(k<<9)|(j<<4)|n
  const c=((w>>11)<<19)|(((w>>5)&63)<<10)|((w&31)<<3)
  return '#'+c.toString(16)+':0'
}

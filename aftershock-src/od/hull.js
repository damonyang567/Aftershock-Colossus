// Odyssey — frame stations run from the stem to the rounded transom.
// The changes in rake at the waterline form the projecting bulb and swim.
const frames = [
  [-182,0],[-178,3.8],[-171,9.8],[-162,16],[-152,21.4],[-141,25.2],
  [-130,27.4],[-116,28.6],[-101,29],[-80,29],[-55,29],[-21,29],
  [10,29],[42,29],[70,29],[95,29],[132,29],[143,29],[158,28.8],
  [168,28.1],[174,26.5],[178,24],[181,19.5],[182,15]
]
// Height, beam multiplier, forefoot setback, stern setback, paint above.
const strakes = [
  [-12.5,.55,27,28,'#522839'],[-12,.72,15,24,'#6c303b'],
  [-10.4,.87,9,19,'#83373e'],[-8.55,.962,6,15,'#993f3c'],
  [-6,1,5.5,12,'#953e3a'],[-3.5,1,6.3,10,'#843537'],
  [-2,1,8.2,8,'#092139'],[-.3,1,9.1,6,'navy'],
  [1.55,1,9.15,4.1,'#102f50'],[2.06,1,9.05,3.75,'#edce97:2'],
  [2.17,1,9.02,3.68,'#cad9e0:9'],[3.5,1,8.65,3,'#d3dfe4:9'],
  [6.5,1,7.2,1.9,'#dbe4e7:9'],[9,1,5.3,1.05,'#e0e7e9:9'],
  [12,1,2.65,.36,'pearl'],[14.35,1,.55,.06,'#e8edef'],
  [14.65,1,.3,.03,'white'],[15,1,0,0,'pearl'],
  [19,1,0,0,'pearl'],[25.65,1,0,0,'navy'],[25.81,1,0,0,'brass'],
  [25.9,1,0,0,'white'],[27,1,0,0,'white']
]
const mix = (a,b,t) => a + (b-a)*t
function station(side, i, k) {
  const f = frames[i], h = strakes[k], z = f[0]
  const bow = Math.max(0,(-z-101)/81), stern = Math.max(0,(z-143)/39)
  // A raked stem gives the upper decks a fine entry. Keep the boot-top and
  // the terrace edge at the original stations so water and rails meet them.
  const flare=Math.max(0,Math.min((h[0]-1.55)/13.45,(27-h[0])/12))
  const stem=5.58*Math.max(0,(-z-141)/41)**1.6*flare
  const rise=1.16-.48*((z+20)/185)**2-2.07*Math.max(0,(-z-89)/93)**2
  const height=h[0]+(k>=8&&k<=10?rise:0)
  return [side*f[1]*h[1], height, z + h[2]*bow*bow + stem - h[3]*stern*(.7+.3*stern)]
}
const shellGrid=[-1,1].map(side=>frames.map((f,i)=>strakes.map((h,k)=>station(side,i,k))))
function at(side,i,k) {
  return shellGrid[side>0?1:0][i][k]
}
// Project the trim onto the same frames as the steel skin, even on the flare.
function skin(side,z,y,lift) {
  let k = 0
  while (k < strakes.length-2 && strakes[k+1][0] < y) k++
  function section(i) {
    let j=k
    if(k>=7 && k<=10) {
      while(j>7 && at(side,i,j)[1]>y)j--
      while(j<10 && at(side,i,j+1)[1]<y)j++
    }
    const a = at(side,i,j), b = at(side,i,j+1)
    const t = (y-a[1])/(b[1]-a[1])
    return [mix(a[0],b[0],t),mix(a[2],b[2],t)]
  }
  let first=0,last=frames.length-1
  while(last-first>1) {
    const mid=(first+last)>>1
    if(section(mid)[1]<z)first=mid
    else last=mid
  }
  const a=section(first),b=section(last)
  const f=Math.min(1,(z-a[1])/(b[1]-a[1]))
  return [mix(a[0],b[0],f)+side*lift,y,z]
}
function opening(side,z) {
  if (side===1 && z>=95 && z<132) return [-2,9]
  if (side===1 && z>=-80 && z< -55) return [-3.5,-.3]
  return null
}

// Fair the plates as a continuous hull instead of lighting each quadrilateral
// as a separate flat face. Both derivatives are taken on the same stations.
function shell(g,side) {
  const grid=[]
  for(let i=0;i<frames.length;i++) {
    const column=[]
    for(let k=0;k<strakes.length;k++) {
      const p=at(side,i,k).slice()
      const a=at(side,Math.max(i-1,0),k), b=at(side,Math.min(i+1,frames.length-1),k)
      const c=at(side,i,Math.max(k-1,0)), d=at(side,i,Math.min(k+1,strakes.length-1))
      const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2]
      const rx=d[0]-c[0],ry=d[1]-c[1],rz=d[2]-c[2]
      p.push(side*(ry*dz-rz*dy),side*(rz*dx-rx*dz),side*(rx*dy-ry*dx))
      column.push(p)
    }
    grid.push(column)
  }
  for (let i=0;i<frames.length-1;i++) {
    const z=frames[i][0], cut=opening(side,z), top=z< -141 ? 22 : 17
    for (let k=0;k<top;k++) {
      const h=strakes[k]
      if (cut && h[0]>=cut[0] && h[0]<cut[1]) continue
      const a=grid[i][k], b=grid[i][k+1], c=grid[i+1][k+1], d=grid[i+1][k]
      g.quad(a,b,c,d,h[4])
    }
    // The broad bottom closes along the keel. Keep the interior hollow.
    const a=at(side,i,0), b=at(side,i+1,0)
    const c=[0,b[1],b[2]], d=[0,a[1],a[2]]
    if (i===0) g.tri(a,b,c,'#542839')
    else g.quad(a,b,c,d,'#542839')
    g.solid(b[0]*.5,-12.15,(a[2]+b[2])*.5,Math.abs(b[0]),.7,b[2]-a[2],11)
    // A thin collision shell leaves the garages and machinery decks usable.
    function wall(lo,hi) {
      const a=at(side,i,lo), b=at(side,i+1,lo)
      const c=at(side,i+1,hi), d=at(side,i,hi)
      const x0=Math.min(a[0],b[0],c[0],d[0]), x1=Math.max(a[0],b[0],c[0],d[0])
      const z0=Math.min(a[2],d[2]), z1=Math.max(b[2],c[2])
      g.solid((x0+x1)/2,(a[1]+d[1])/2,(z0+z1)/2,x1-x0+.48,d[1]-a[1],z1-z0,11)
    }
    wall(0,3)
    if (cut) {
      wall(3,cut[0]===-2?6:5)
      wall(cut[1]===9?13:7,17)
    } else {
      wall(3,8)
      wall(8,17)
    }
    if (top>17) {
      // Above 15 m the beam is constant with height, but the stem
      // moves forward. Limit both the beam step and the rake per box.
      const a=at(side,i,17), b=at(side,i+1,17), d=at(side,i,top)
      const width=Math.abs(b[0]-a[0]), strips=Math.ceil(width/1.4)
      const step=width/strips
      // Project the forward station's rake onto the panel normal.
      const rake=(a[2]-d[2])*width/Math.hypot(width,b[2]-a[2])
      const rows=Math.max(1,Math.ceil(rake/1.1))
      // Match the diagonal of each painted quad, including where a row
      // boundary falls between strakes. t runs from stem toward stern.
      function depth(t,y) {
        let k=17
        while(k+1<top && strakes[k+1][0]<y)k++
        const p=at(side,i,k), q=at(side,i+1,k)
        const r=at(side,i+1,k+1), s=at(side,i,k+1)
        const v=(y-p[1])/(s[1]-p[1])
        return t<v ? mix(p[2],s[2],v)+t*(r[2]-s[2])
                   : mix(p[2],q[2],t)+v*(r[2]-q[2])
      }
      // Cut the padded width at each strip's outer face. Carry the
      // .48 m thickness inward in depth instead of stacking steel.
      for(let j=0;j<strips;j++) {
        const x1=a[0]+side*((j+1)*step+.24)
        const w=j===0 ? step+.48 : step
        const u=j/strips, v=Math.min(1,((j+1)*step+.48)/width)
        for(let k=0;k<rows;k++) {
          const y0=mix(a[1],d[1],k/rows), y1=mix(a[1],d[1],(k+1)/rows)
          // Depth increases aft and decreases upwards throughout the bow.
          const z0=depth(u,y1), z1=depth(v,y0)
          g.solid(x1-side*w*.5,(y0+y1)*.5,(z0+z1)*.5,w,y1-y0,z1-z0,11)
        }
      }
    }
  }
}

// Corners of the coaming fold inward. The sill reflects daylight while
// the top flange shades the pane, so it still reads at tender height.
function port(g,side,z,y,w,h,round,lit) {
  const p=(x,v,d)=>skin(side,z+x*w,y+v*h,d)
  if(!round) {
    const a=p(-1,1,.065), b=p(1,1,.065), c=p(1,-1,.065), d=p(-1,-1,.065)
    const e=p(-.85,.78,.112), f=p(.85,.78,.112), l=p(.85,-.84,.112), k=p(-.85,-.84,.112)
    g.quad(a,b,f,e,'#7e8e97')
    g.quad(b,c,l,f,'#adbcc1')
    g.quad(c,d,k,l,'white')
    g.quad(d,a,e,k,'#9baeb8')
    g.quad(e,f,l,k,lit?'#ceb68c':'#09273b')
    const top=.09+.26*Math.sin(z*1.8)
    g.quad(p(-.83,top,.124),p(.83,top+.1,.124),p(.83,-.73,.124),p(-.83,-.73,.124),lit?'#f7d79a':'#245065')
    return
  }
  const ring=[]
  for(let i=0;i<8;i++) {
    const t=(i+.5)*Math.PI/4
    ring.push(p(Math.cos(t),Math.sin(t),.087))
  }
  // A chamfered pale rain brow and a shadowed lower lip.
  for(let i=1;i<7;i++)g.tri(ring[0],ring[i],ring[i+1],lit?'#ab854e':'#0a2339')
  for(let i=0;i<8;i++) {
    const t=(i+.5)*Math.PI/4, u=t+Math.PI/4
    g.quad(ring[i],ring[(i+1)%8],p(1.19*Math.cos(u),1.19*Math.sin(u),.05),p(1.19*Math.cos(t),1.19*Math.sin(t),.05),i<3?'#7d909a':i===3||i===7?'steel':'white')
  }
}

// The two pilot doors have their own glazed leaves and boarding gear.
const pilotDoors=[-47.6,48.4]
function glazing(g,side) {
  for (let i=0;i<91;i++) {
    const z=-123.1+i*3.16
    if (i%15===14 || i%23===10) continue
    port(g,side,z,10.05,.82,.96,false,i%13===4 || i%31===7)
  }
  for (let i=0;i<87;i++) {
    const z=-126+i*3.37
    if (pilotDoors.some(v=>Math.abs(v-z)<1.96)) continue
    if ((side===1 && z>94 && z<133) || i%16===4 || i%16===5) continue
    port(g,side,z,5.1,.46,.46,true,i%19===3)
  }
  // The lower service passage has small paired scuttles interrupted by
  // boarding doors, bilge risers, vents and the starboard tender opening.
  for(let j=0;j<92;j++) {
    const z=-129+j*3.24
    if(pilotDoors.some(v=>Math.abs(v-z)<1.67))continue
    if(j%13===0 || j%13===1 || (side>0 && z>94 && z<133))continue
    if([-133,-108,-79.1,-31.4,-19,19,24,78,135.7,149].some(v=>Math.abs(v-z)<2.65))continue
    const p=(dx,dy)=>skin(side,z+dx,7.18+dy,.083)
    g.quad(p(-.26,-.13),p(.26,-.13),p(.26,.125),p(-.26,.125),'#0d3048')
    g.quad(p(-.13,-.26),p(.13,-.26),p(.13,.26),p(-.13,.26),'#0d3048')
  }
  for (const z of [-166,-160,-158,-151,-146,-144,-136,-134,-130]) {
    port(g,side,z,13.15,.69,.49,false,false)
  }
  for (const z of [-138,-133,-108,-19,24,78,149]) {
    const v=(u,h,d)=>skin(side,z+u,7.55+h,d)
    g.quad(v(-1.21,-.29,.135),v(1.21,-.29,.135),v(1.21,.29,.135),v(-1.21,.29,.135),'pearl')
    for(let j=-1;j<2;j++){
      const h=j*.151
      g.quad(v(-1.065,h-.042,.159),v(1.065,h-.042,.159),v(1.065,h+.043,.16),v(-1.065,h+.043,.16),'#102735:9')
      g.quad(v(-1.065,h+.043,.16),v(1.065,h+.043,.16),v(1.065,h+.017,.231),v(-1.065,h+.017,.231),'#8ba5af:2')
    }
  }
}

// Lettering is made from individually wrapped enamel strokes, with serifs.
const lettering = {
  O:[[[.49,1],[.27,.99],[.1,.87],[.025,.63],[.025,.37],[.1,.13],[.27,.01],[.5,0],[.73,.01],[.9,.13],[.975,.37],[.975,.63],[.9,.87],[.73,.99],[.49,1]]],
  D:[[[.14,0],[.14,1]],[[0,1],[.5,1],[.72,.96],[.89,.84],[.97,.65],[.97,.36],[.89,.16],[.72,.04],[.5,0],[0,0]]],
  Y:[[[0,1],[.5,.49],[1,1]],[[.5,.5],[.5,0]],[[.29,0],[.71,0]],[[0,1],[.25,1]],[[.75,1],[1,1]]],
  S:[[[.88,.76],[.86,.94],[.63,1],[.36,.99],[.15,.91],[.08,.78],[.15,.65],[.36,.55],[.67,.45],[.88,.34],[.93,.2],[.85,.075],[.65,0],[.34,.01],[.11,.08],[.08,.25]]],
  E:[[[.95,.8],[.93,1],[0,1]],[[.14,1],[.14,0]],[[.14,.52],[.76,.52]],[[.76,.63],[.76,.41]],[[0,0],[.93,0],[.98,.2]]]
}
// Interpolate the long counters. A narrow chamfer around each navy letter
// catches light from above without an additional set of full side faces.
function ink(path,letter) {
  if(letter!=='O'&&letter!=='S'&&!(letter==='D'&&path.length>3))return path
  const n=path.length-1,curve=[]
  const point=i=>path[letter==='O'?(i+n)%n:Math.max(0,Math.min(n,i))]
  for(let j=0;j<n;j++){
    const a=point(j-1),b=point(j),c=point(j+1),d=point(j+2)
    curve.push(b)
    if(letter==='D'&&(j===0||j===n-1))continue
    curve.push([(-a[0]+9*b[0]+9*c[0]-d[0])/16,(-a[1]+9*b[1]+9*c[1]-d[1])/16])
  }
  curve.push(path[n])
  return curve
}
function nameplate(g,side) {
  const title='ODYSSEY'
  for (let i=0;i<title.length;i++) {
    const center=-158.46-side*(i-3)*3.58
    function project(x,y,d=.132) { return skin(side,center-side*x,20.92+y,d) }
    for (const stroke of lettering[title[i]]) {
      const path=ink(stroke,title[i])
      for (let j=1;j<path.length;j++) {
        const a=path[j-1], b=path[j]
        const x=(a[0]-.5)*2.23, y=a[1]*3.07, u=(b[0]-.5)*2.23, v=b[1]*3.07
        const dx=u-x, dy=v-y, len=Math.sqrt(dx*dx+dy*dy)
        const r=.079+.126*Math.abs(dy/len), nx=-dy*r/len, ny=dx*r/len
        const ex=dx*.045/len, ey=dy*.045/len
        const a0=project(x+nx-ex,y+ny-ey),a1=project(u+nx+ex,v+ny+ey)
        const b0=project(x-nx-ex,y-ny-ey),b1=project(u-nx+ex,v-ny+ey)
        g.quad(a0,a1,b1,b0,'#071933:9')
        if(ny>=0)g.quad(a0,a1,project(u+nx+ex,v+ny+ey+.042,.04),
          project(x+nx-ex,y+ny-ey+.042,.04),'#efcf8c:2')
        else g.quad(b0,b1,project(u-nx+ex,v-ny+ey+.042,.04),
          project(x-nx-ex,y-ny-ey+.042,.04),'#efcf8c:2')
      }
    }
  }
}

// The forward end of the hotel is carried by a single, rising porcelain
// cheek. Its shoulders sweep round the glass in each bay and run into the
// next sill. Keep the uninterrupted outboard seam tangent at deck changes.
function shoulders(g,side) {
  const sideAt=(z,y,d)=>skin(side,z,y,d)
  // Four ranks of loggias follow a single reverse curve from the end of the
  // service corridor to the cantilevered wheelhouse.
  const lead=y=>-144.24+.167*(y-21.67)**2
  const outer=y=>lead(y)-1.46-.15*Math.cos((y-19)*.62)
  const roll=y=>.28+.57*Math.sin(Math.PI*(y-15)/14)
  const end=-128.8
  // The raised cheek is a closed return even where the lower row of
  // balconies recedes past the last station of the steel skin at z=-141.
  for(let j=0;j<18;j++){
    const a=15+14*j/18,b=15+14*(j+1)/18
    const back=h=>sideAt(Math.min(-141.01,outer(h)-.32),h,-.065)
    const rim=h=>sideAt(outer(h),h,.042)
    g.quad(back(a),back(b),rim(b),rim(a),'#eff1ee:9')
  }
  // A molded apron terminates the cutout above the low shell.
  for(let i=0;i<4;i++){
    const a=outer(15)+(end-outer(15))*i/4,b=outer(15)+(end-outer(15))*(i+1)/4
    g.quad(sideAt(a,14.842,.024),sideAt(b,14.842,.024),sideAt(b,15.02,.35),sideAt(a,15.02,.35),'pearl')
  }
  for(let k=0;k<4;k++) {
    const y=15+k*3.5
    const slot=t=>lead(y+3.5*t)+3.66*(1-Math.sqrt(Math.max(0,4*t*(1-t))))
    const curve=(t,d)=>sideAt(slot(t),y+3.5*t,d)
    const wall=(t,d)=>sideAt(end-.5*Math.sin(t*Math.PI),y+3.5*t,d)
    const sill=(t,d)=>sideAt(outer(y+3.5*t),y+3.5*t,d)
    const segments=10
    for(let j=0;j<segments;j++){
      const u=(1-Math.cos(Math.PI*j/segments))*.5
      const v=(1-Math.cos(Math.PI*(j+1)/segments))*.5
      const rim=t=>curve(t,roll(y+3.5*t)+.25)
      const crown=t=>{
        const h=y+3.5*t
        const dist=outer(h)*.41+slot(t)*.59
        const q=sideAt(dist,h,.17+roll(h)*.81)
        const nx=side,ny=.026*(h-21),nz=-.32
        return [...q,nx,ny,nz]
      }
      const edge=t=>{
        const h=y+3.5*t
        return [...sill(t,.042),side,.048*(h-21),-.51]
      }
      const top=t=>[...rim(t),side,.022*(y+3.5*t-21),-.25]
      g.quad(edge(u),edge(v),crown(v),crown(u),'#e8edef:9')
      g.quad(crown(u),crown(v),top(v),top(u),'#f9fbfa:9')
      const lip=t=>sideAt(slot(t)+.078,y+3.5*t,.145+roll(y+3.5*t))
      const cut=t=>sideAt(slot(t)+.19,y+3.5*t,.142)
      g.quad(rim(u),rim(v),lip(v),lip(u),j<5?'#e4ecec:9':'#b4c7cd:9')
      g.quad(lip(u),lip(v),cut(v),cut(u),j<5?'#afc2c9:9':'#556e7c:9')
      const join=t=>sideAt(Math.max(-141,slot(t)+.24),y+3.5*t,.129)
      const tint=j===0||j===9?'#dce6e9:9':j<3?'#15405a:1':j<8?'#072236:9':'#172b35:9'
      g.quad(cut(u),cut(v),join(v),join(u),tint)
      g.quad(join(u),join(v),wall(v,.125),wall(u,.125),tint)
    }
    // The view into each bay is split by aluminium frames with level sill
    // caps, a recessed reveal, teal glass and a fine bronze sun visor.
    const tracks=[[.137,.188,.32,'#123a51:1'],[.188,.236,.365,'#bbd2d9:2'],
      [.287,.322,.39,'#fff0d9:9'],[.806,.831,.31,'#294651:2'],[.92,.978,.396,'#f3f2e8:9']]
    for(const [lo,hi,d,m] of tracks){
      const join=t=>sideAt(Math.max(-141,slot(t)+.34),y+3.5*t,d)
      const start=t=>sideAt(slot(t)+.28,y+3.5*t,d)
      g.quad(start(lo),start(hi),join(hi),join(lo),m)
      g.quad(join(lo),join(hi),wall(hi,d),wall(lo,d),m)
    }
    const left=Math.max(slot(.19),slot(.81))+.29
    const count=Math.max(2,Math.floor((end-left)/2.46))
    for(let j=1;j<count;j++){
      const z=left+(end-left)*j/count
      const q=(h,d,w)=>sideAt(z+w+.066*h,y+h,d)
      g.quad(q(.28,.46,0),q(.28,.46,.126),q(3.31,.46,.126),q(3.31,.46,0),'#dae4e7:9')
      g.quad(q(.28,.46,0),q(.28,.144,0),q(3.31,.144,0),q(3.31,.46,0),'#7f989f:9')
      g.quad(q(.265,.59,-.037),q(.265,.59,.130),q(1.29,.49,.13),q(1.29,.49,-.037),'#aac8d3:2')
    }
    for(let j=0;j<4;j++){
      const a=j/4,b=(j+1)/4
      const lip=(t,d,h)=>sideAt(slot(1)+(end-slot(1))*t,y+h,d)
      g.quad(lip(a,.12,3.26),lip(b,.12,3.26),lip(b,.79,3.43),lip(a,.79,3.43),'#8da6b2:9')
      g.quad(lip(a,.79,3.43),lip(b,.79,3.43),lip(b,.78,3.57),lip(a,.78,3.57),'white')
      g.quad(lip(a,.78,3.57),lip(b,.78,3.57),lip(b,.21,3.625),lip(a,.21,3.625),'#eff3f3:9')
    }
  }
}

// Weld lines disappear into the enamel at a distance. The load-line disc,
// service hatches and steel latches remain legible from a tender.
function plating(g,side) {
  function mark(z0,z1,y0,y1,d,m) {
    const p=(z,y)=>skin(side,z,y,d)
    g.quad(p(z0,y0),p(z1,y0),p(z1,y1),p(z0,y1),m)
  }
  for (const h of [3.52,8.44,12.1,16.96,24.24]) {
    let k=0
    while (strakes[k+1][0]<h) k++
    // Both edges follow the rake of each frame. Join the two strips on
    // the stem and keep the upper edge from cutting into the transom.
    const seam=(j,y)=>{
      const a=at(side,j,k), b=at(side,j,k+1)
      const z=mix(a[2],b[2],(y-a[1])/(b[1]-a[1]))
      return j===0?[0,y,z-.027]:[a[0]+side*.027,y,z]
    }
    for (let j=0;j<frames.length-1;j++) {
      if (h>15 && j>4) break
      if (h<9 && side>0 && frames[j][0]===95) continue
      g.quad(seam(j,h),seam(j+1,h),seam(j+1,h+.048),seam(j,h+.048),'#cbd7dc')
    }
  }
  for(const z of [-79.1,-31.4,19,135.7]) {
    mark(z-1.97,z+1.97,5.93,8.17,.06,'#9aacb4')
    mark(z-1.9,z+1.9,6,8.1,.086,'#e0e7e9')
    mark(z-.033,z+.033,6,8.1,.11,'steel')
    for (const u of [-1,1]) {
      mark(z+u*.19-.06,z+u*.19+.06,6.88,7.23,.13,'navy')
      for(const h of [6.24,7.61]) mark(z+u*1.87-.06,z+u*1.87+.06,h,h+.22,.14,'chrome')
    }
  }
  // Butt welds alternate on adjacent courses. The shadow side faces the
  // water, barely proud of the paint. Omit the doors and loading well.
  for(let j=0;j<30;j++) {
    const z=-167.9+j*11.26
    if(side>0 && z>94 && z<133)continue
    const off=j%2===0?1.8:0
    for(const [lo,hi,shift] of [[3.56,4.38,0],[5.86,8.36,off],[11.2,14.37,.5]]) {
      const q=z+shift
      mark(q,q+.024,lo,hi,.033,'#adc0c8:9')
    }
  }
  // Reinforced pilot ladder door and fold-away boarding steps.
  for(const z of pilotDoors){
    mark(z-1.41,z+1.41,3.58,8.27,.066,'#8198a5:9')
    mark(z-1.32,z+1.32,3.64,8.2,.079,'#e6edea:9')
    mark(z-.032,z+.032,3.69,8.22,.09,'#a2b5ba:9')
    for(const sideBar of [-1,1]) {
      const u=z+sideBar*.66
      mark(u-.34,u+.34,6.94,7.56,.103,'#18384d')
      mark(u-.31,u+.31,6.98,7.16,.118,'#456677')
      for(let k=0;k<3;k++){
        const h=4.2+k*1.7
        mark(z+sideBar*1.32-.14,z+sideBar*1.32+.14,h,h+.12,.12,'steel')
      }
    }
    mark(z-1.7,z+1.7,3.56,3.72,.128,'rubber')
    for(let j=0;j<7;j++) {
      const y=3.21-.31*j
      mark(z-.51,z+.51,y,y+.063,.125,'chrome')
    }
    for(const d of [-.47,.47])mark(z+d-.045,z+d+.045,1.24,3.52,.09,'chrome')
  }
  const circle=(i,r)=>skin(side,1.7+r*Math.cos(i*Math.PI/8),.77+r*Math.sin(i*Math.PI/8),.057)
  for(let i=0;i<16;i++) g.quad(circle(i,.39),circle(i+1,.39),circle(i+1,.327),circle(i,.327),'white')
  mark(1.06,2.34,.74,.8,.07,'white')
  mark(2.71,2.76,.12,1.43,.07,'white')
  for(let i=0;i<5;i++) mark(2.76,3.11,.14+i*.305,.195+i*.305,.07,'white')
}

function groundTackle(g,side) {
  const z=-153.5
  const p=(u,v,d)=>skin(side,z+u,7.14+v,d)
  // The recessed anchor bed has a welded skirt, a narrow rolled edge and
  // a deep return. Carry the pale hull paint over the outside of the rim.
  const outline=[[-1.74,1.49],[1.74,1.49],[1.92,1.42],[1.98,1.22],
    [1.67,-.45],[1.43,-.91],[1.18,-1.08],[-1.18,-1.08],
    [-1.43,-.91],[-1.67,-.45],[-1.98,1.22],[-1.92,1.42]]
  const bed=outline.map(([u,v])=>[p(u,v,.105),p(u*1.035,v*1.04,.315),
    p(u*1.087,v*1.105,.33),p(u*1.12,v*1.15,.24),p(u*1.14,v*1.18,-.035)])
  const center=p(0,0,.105)
  for(let i=0;i<bed.length;i++) {
    const a=bed[i], b=bed[(i+1)%bed.length]
    g.tri(center,a[0],b[0],'#273641:9')
    g.quad(a[0],b[0],b[1],a[1],i===0?'#13242e:2':'#506574:2')
    g.quad(a[1],b[1],b[2],a[2],'#95aab2:2')
    g.quad(a[2],b[2],b[3],a[3],i===6?'#9caeb7:9':'#e3eaeb:9')
    g.quad(a[3],b[3],b[4],a[4],i===0?'white':'#acbdc5:9')
  }
  // Roll the hawse pipe out from a dark bore. A polished lower bearing
  // surface catches light where the shank rubs against the bell mouth.
  const pipe=[]
  for(let i=0;i<20;i++){
    const t=i*Math.PI/10, u=.82*Math.cos(t), v=.54*Math.sin(t)
    const lip=(r,d)=>p(u*r,.84+v*r,d)
    pipe.push([lip(.64,.14),lip(.74,.366),lip(.82,.424),lip(.93,.39),lip(1,.105)])
  }
  const bore=p(0,.84,.14)
  for(let i=0;i<pipe.length;i++){
    const a=pipe[i], b=pipe[(i+1)%pipe.length]
    g.tri(bore,a[0],b[0],'#09151d:12')
    g.quad(a[0],b[0],b[1],a[1],i<10?'#142631:2':'#405665:2')
    g.quad(a[1],b[1],b[2],a[2],i<10?'steel':'#bdc8c9:2')
    g.quad(a[2],b[2],b[3],a[3],'#8fa3ad:2')
    g.quad(a[3],b[3],b[4],a[4],i<10?'#637987:2':'#364956:2')
  }
  // Galvanised hex heads stand proud of the backing plate.
  for(const s of [-1,1])for(const v of [.08,1.17]){
    const head=i=>p(s*1.47+.095*Math.cos(i*Math.PI/3),v+.095*Math.sin(i*Math.PI/3),.187)
    const base=i=>p(s*1.47+.12*Math.cos(i*Math.PI/3),v+.12*Math.sin(i*Math.PI/3),.103)
    for(let i=0;i<6;i++){
      g.quad(base(i),base(i+1),head(i+1),head(i),'#596f7b:2')
      g.tri(head(i),head(i+1),p(s*1.47,v,.187),'#a4b4bb:2')
    }
  }
  g.tube(p(0,.97,.205),p(0,-1.18,.79),.34,'steel',9,.44)
  g.tube(p(-1.25,-.81,.83),p(1.25,-.81,.83),.42,'#768994:2',10)
  g.tube(p(0,-.81,1.09),p(0,-.81,1.43),.236,'#516573:2',8,.196)
  for(const s of [-1,1]) {
    g.tube(p(s*.84,-.92,.91),p(s*1.36,.63,.79),.41,'steel',6,.12)
    const heel=p(s*.68,-.38,1.25),tip=p(s*1.51,.77,.96)
    const toe=p(s*1.56,-.62,1.14),ridge=p(s*1.23,-.33,1.45)
    g.tri(heel,tip,ridge,'#a0b2b9:2')
    g.tri(ridge,tip,toe,'#637a86:2')
    g.tri(heel,ridge,toe,'#475968:2')
    g.tri(heel,toe,tip,'#3c505e:2')
  }
  // Two hooded drains under the bed feed the salt trails in the enamel.
  // The lower sill projects past the hood to shed water clear of the skin.
  const slot=[[-.15,.09],[.15,.09],[.22,.035],[.22,-.04],
    [.16,-.09],[-.16,-.09],[-.22,-.04],[-.22,.035]]
  for(const s of [-1,1]){
    const u=s*1.19
    const drain=slot.map(([x,y])=>[p(u+x,-1.37+y,.038),
      p(u+x,-1.37+y,.218-.62*y),p(u+x*1.24,-1.37+y*1.42,.201-.62*y),
      p(u+x*1.36,-1.37+y*1.58,-.018)])
    for(let i=0;i<drain.length;i++){
      const a=drain[i], b=drain[(i+1)%drain.length]
      g.tri(p(u,-1.37,.038),a[0],b[0],'#0d202a:12')
      g.quad(a[0],b[0],b[1],a[1],i===4?'steel':'#344955:2')
      g.quad(a[1],b[1],b[2],a[2],'#c1cfd2:2')
      g.quad(a[2],b[2],b[3],a[3],i===4?'#8398a3:9':'#dae4e7:9')
    }
    // Break the stain into a broad salt wash and a narrow oxide trail.
    const drop=s<0?1.78:2.14
    const wash=(x,y,d)=>p(u+s*x,-1.46-y,d)
    g.quad(wash(-.16,0,.041),wash(.16,0,.041),wash(.084,.49,.043),wash(-.091,.49,.043),'#c1cace:9')
    g.tri(wash(-.091,.49,.043),wash(.084,.49,.043),wash(.036,drop,.048),'#cbd6d9:9')
    g.tri(wash(-.077,0,.058),wash(-.014,0,.058),wash(-.047,drop*.61,.061),'#b6aba0:9')
  }
  for (let i=0;i<12;i++) {
    const z=-164.1, y=-1.27+i*.37, d=i%3===0?.8:.4
    g.quad(skin(side,z,y,.1),skin(side,z+d,y,.1),skin(side,z+d,y+.105,.1),skin(side,z,y+.105,.1),y>2.1?'navy':'white')
  }
}

function stern(g) {
  const end=frames.length-1
  for(let k=0;k<17;k++) {
    const a=at(-1,end,k), b=at(1,end,k), c=at(1,end,k+1), d=at(-1,end,k+1)
    g.quad(a,b,c,d,strakes[k][4])
    g.solid(0,(a[1]+d[1])/2,(a[2]+d[2])/2,c[0]*2,d[1]-a[1],d[2]-a[2]+.44,11)
  }
  for(let i=-5;i<=5;i++) {
    const x=i*2.37
    // Fold the reveals round the transom. Omit the two hidden faces that
    // would otherwise sit inside the ship behind each picture window.
    const ring=(j,w,h,z)=>[x+(j===0||j===3?-w:w),11.47+(j<2?h:-h),z]
    const outer=j=>ring(j,.92,.76,181.69)
    const inner=j=>ring(j,.803,.635,181.84)
    for(let j=0;j<4;j++){
      const k=(j+1)%4
      g.quad(outer(j),outer(k),inner(k),inner(j),j===0?'#8b9fae:9':j===2?'white':'chrome')
    }
    g.quad(inner(0),inner(1),inner(2),inner(3),'darkglass')
    g.quad([x-.925,10.754,181.77],[x+.925,10.754,181.77],[x+.925,10.856,182.11],[x-.925,10.856,182.11],'white')
    g.quad([x-.925,10.856,182.11],[x+.925,10.856,182.11],[x+.925,10.757,182.11],[x-.925,10.757,182.11],'pearl')
  }
  // Reinforced landing ledge with stainless rubbing strakes.
  g.box(0,5.35,180.13,30,.67,2.9,'pearl')
  g.box(0,5.7,180.3,29.88,.09,2.66,'teak')
  g.box(0,5.35,181.62,30.12,.16,.14,'navy')
  g.solid(0,5.4,180.13,30,.7,2.9,11)
  for(const side of [-1,1]) {
    for (let i=0;i<4;i++) {
      const x=side*(6+i*2.55)
      g.tube([x,5.72,181.3],[x,6.74,181.3],.055,'chrome',6)
    }
    for(let j=0;j<3;j++) g.tube([side*6,6+j*.37,181.3],[side*13.65,6+j*.37,181.3],.052,j===2?'teak':'chrome',6)
  }
}

// The five blades twist away from the shaft and sweep back at the tips.
// Their shared pivot is also the animation origin for the two screws.
function screw(g,side) {
  const x = side*11
  g.tube([x,-10,159],[x,-10,169.8],1.52,'#752d33',14,.88)
  g.tube([x,-10,169.78],[x,-10,171.6],.66,'steel',12)
  g.tube([x,-10,168.3],[x,-6.25,165],.56,'#923e3a',8,.86)
  g.solid(x,-10,166,2.15,2.15,9.7,11)
  g.tag(21)
  g.tube([x,-10,170.91],[x,-10,172.76],.93,'brass',14,.83)
  g.tube([x,-10,172.76],[x,-10,173.8],.83,'gold',14,.18)
  const slices=[[.71,-.03,.29,.34],[1.43,0,.31,.5],[2.55,.13,.33,.47],
    [3.38,.31,.288,.32],[3.95,.46,.177,.18],[4.16,.52,.07,.07]]
  for (let blade=0;blade<5;blade++) {
    function tip(k,w) {
      const f=slices[k], t=blade*2*Math.PI/5+side*(f[1]+f[2]*w)
      return [x+Math.cos(t)*f[0],-10+Math.sin(t)*f[0],172+f[3]*w+.15*(1-w*w)]
    }
    for (let k=0;k<slices.length-1;k++) {
      g.quad(tip(k,-1),tip(k,0),tip(k+1,0),tip(k+1,-1),'#b88c46')
      g.quad(tip(k,0),tip(k,.91),tip(k+1,.91),tip(k+1,0),'brass')
      g.quad(tip(k,.91),tip(k,1),tip(k+1,1),tip(k+1,.91),'gold')
    }
  }
  g.tag(0)
}

// Foam and spray follow the moving sea in wake.js.
export function draw(g) {
  for (const side of [-1,1]) {
    shell(g,side)
    visor(g,side)
    glazing(g,side)
    shoulders(g,side)
    plating(g,side)
    nameplate(g,side)
    groundTackle(g,side)
    screw(g,side)
  }
  stern(g)
}

// The spanning bridge visor continues beyond the main hull. The stepped
// sill, windscreen, framing and roof share the same ruled surface.
const bridgeLine=[
 [0,-143.14,0,-1],[5.25,-142.79,.102,-.995],[10.5,-141.92,.153,-.988],
 [13.25,-141.76,.024,-.999],[16,-141.88,-.052,-.999],[20.94,-142.06,.056,-.998],
 [24.84,-141.88,.22,-.976],[27.12,-141.04,.537,-.844],[28.8,-139.5,.817,-.577],
 [29.7,-137.43,.969,-.247],[30.11,-134.41,.999,-.04],[30.18,-130.1,.999,.033],
 [30.03,-126.12,.997,.073],[29.68,-122.29,.994,.115],[29.12,-117.86,.994,.115],
 [28.49,-113,.992,.126]
]
function wingPoint(s,i,t,y,o) {
 const a=bridgeLine[i],b=bridgeLine[i+1]
 const q=j=>a[j]+(b[j]-a[j])*t
 return [s*(q(0)+q(2)*o),y,q(1)+q(3)*o]
}
export function wingGlass(sheet) {
 for(const s of [-1,1])for(let i=2;i<bridgeLine.length-1;i++){
  if(s<0&&(i===2||i===3))continue
  // Meet the actual sill and visor, with no hidden glass behind either.
  const p=(t,h)=>wingPoint(s,i,t,29.68+h*2.86,.15+h*.985)
  sheet(p(0,0),p(1,0),p(0,1),p(1,1),3)
 }
}

function visor(g,s) {
 // Fill the narrow corners left between the raked laminated panes and
 // the wheelhouse's stepped rectangular window sills.
 for(let i=0;i<5;i++){
  const x=6.06+.97*i
  g.solid(s*x,31.04,-143+2*(x/10.5)**2-.24,1.01,2.83,.19,10,'Bridge glazing')
 }
 // An airfoil wraps the wing tips, with a cool grey underside, ivory nose
 // and a recessed teak strip for the inspection walk above the bridge.
 const fascia=[
  [32.84,-3.64],[32.87,-.92,'#768e9d:9'],[32.93,.85,'#879fac:9'],
  [33.01,1.39,'#112634:9'],[33.108,1.4,'#152735:9'],
  [33.17,1.68,'#a1b3bf:9'],[33.39,2.01,'#d5dfe2:9'],
  [33.59,2.04,'white'],[33.78,1.77,'white'],[33.84,1.36,'pearl'],
  [33.86,1.17,'#e5cb9f:2'],[33.86,-.36,'#be925f:4'],[33.8,-3.77,'pearl']
 ]
 const base=[
  [27.07,-3.39],[27.73,-2.76,'#b6c5ca:9'],[28.12,-2.02,'#dce5e7:9'],
  [28.36,-.97,'#edf0f0:9'],[28.45,-.54,'#a2b4bf:9'],
  [28.48,-.19,'#a3b7c3:9'],[28.67,.25,'pearl'],
  [29.04,.37,'white'],[29.16,.32,'#e1d4c1:9'],[29.21,.056,'#233844:9'],
  [29.59,.12,'#081a29:9'],[29.68,.15,'#213c4b:9']
 ]
 for(let i=0;i<bridgeLine.length-1;i++){
  const hatch=s<0&&(i===2||i===3)
  const p=(t,y,o)=>wingPoint(s,i,t,y,o)
  const ring=(bands,start)=>{
   for(let j=start;j<bands.length;j++){
    const [y0,d0]=bands[j-1],[y1,d1,m]=bands[j]
    g.quad(p(0,y0,d0),p(1,y0,d0),p(1,y1,d1),p(0,y1,d1),m)
   }
  }
  ring(fascia,1)
  if(!hatch)ring(base,i<5?4:1)
  // The bridge wing brow is also a narrow observation walk. Its cantilever
  // carries a low return and a stainless rail, with a varnished teak grip.
  const a0=bridgeLine[i],a1=bridgeLine[i+1]
  const len=Math.hypot(a1[0]-a0[0],a1[1]-a0[1])
  const steps=Math.ceil(len/2.46)
  for(const [lo,d,hi,e,metal] of [
   [33.857,1.089,34.005,1.089,'pearl'],[34.36,1.052,34.398,1.052,'chrome'],
   [34.64,1.052,34.68,1.052,'chrome'],[34.89,1.1,34.982,1.1,'walnut'],
   [34.982,1.1,34.982,.963,'oak']]){
   g.quad(p(0,lo,d),p(1,lo,d),p(1,hi,e),p(0,hi,e),metal)
  }
  for(let j=0;j<steps;j++) {
   const u=j/steps,w=.092/len
   g.quad(p(u,33.86,1.06),p(u+w,33.86,1.06),p(u+w,34.94,1.06),p(u,34.94,1.06),'chrome')
   g.quad(p(u,33.86,.946),p(u,33.86,1.06),p(u,34.94,1.06),p(u,34.94,.946),'white')
  }
  // Match both faces of the tapered wing walk. These are plates, not
  // full-height obstacles: the original passage underneath stays open.
  if(i===0)g.solid(s*20.52,33.59,-135.47,9.15,.36,11.08,11,'Bridge terrace')
  const plate=(x0,x1,z0,z1)=>{
   g.solid((x0+x1)*.5,33.634,(z0+z1)*.5,x1-x0+.025,.394,z1-z0+.025,11,'Bridge terrace')
  }
  const aRoof=p(0,33.86,1.8),bRoof=p(1,33.86,1.8),cRoof=p(1,33.86,-3.77),dRoof=p(0,33.86,-3.77)
  for(let j=0;j<steps;j++){
   const u=j/steps,v=(j+1)/steps
   const A=p(u,33.86,1.052),B=p(v,33.86,1.052)
   g.solid((A[0]+B[0])*.5,34.38,(A[2]+B[2])*.5,Math.abs(A[0]-B[0])+.103,1.08,Math.abs(A[2]-B[2])+.103,11,'Bridge rail')
   if(!hatch&&i>=2){
    const l=p(u,31.3,.65),r=p(v,31.3,.65)
    g.solid((l[0]+r[0])*.5,31.28,(l[2]+r[2])*.5,Math.abs(l[0]-r[0])+.21,3.61,Math.abs(l[2]-r[2])+.21,10,'Bridge wing')
   }
  }
  // At the strongly swept corners, split across the deck as well as
  // lengthwise so the underside cannot project into the approach by sea.
  const cuts=i>=6&&i<=9?3:1
  for(let j=0;j<cuts;j++){
   const e=j/cuts,f=(j+1)/cuts
   const axis=k=>{
    const a=mix(aRoof[k],dRoof[k],e),b=mix(bRoof[k],cRoof[k],e)
    const c=mix(aRoof[k],dRoof[k],f),d=mix(bRoof[k],cRoof[k],f)
    return [Math.min(a,b,c,d),Math.max(a,b,c,d)]
   }
   const x=axis(0),z=axis(2)
   plate(x[0],x[1],z[0],z[1])
  }
  // The sculpted nose overhangs the old wheelhouse bulkhead. Extend the
  // collision under it in short swept segments, clearing the port stairs.
  if(!hatch&&i<=6){
   for(let k=0;k<steps;k++){
    const l=p(k/steps,28,.28),r=p((k+1)/steps,28,.28)
    g.solid((l[0]+r[0])*.5,27.99,(l[2]+r[2])*.5,Math.abs(l[0]-r[0])+.06,1.98,Math.abs(l[2]-r[2])+.22,11)
   }
  }
  // Narrow dark saloon windows under the forward visor. The stepped
  // coaming leads into the original hull instead of hanging in the air.
  if(!hatch&&i<6){
   const band=[[27.015,.43],[27.25,.42,'#c5d0d3:9'],[27.56,.32,'white'],
    [27.65,.145,'#728993:2'],[28.15,-.265,'#103145:1'],
    [28.24,-.34,'#263b4b:9'],[28.36,-.25,'#edf1f3:9'],[28.5,-.14,'white']]
   ring(band,1)
   for(let j=0;j<steps;j++){
    const u=j/steps,w=.085/len
    g.quad(p(u,27.625,.193),p(u+w,27.625,.193),p(u+w,28.24,-.286),p(u,28.24,-.286),'white')
   }
   // Round shoulders wrap back into the existing wing deck at both ends.
   if((i===1&&s<0)||(i===4&&s<0)||i===5){
    const end=i===4?0:1
    for(let k=1;k<band.length;k++){
     const [y,d]=band[k-1],[h,e]=band[k]
     g.quad(p(end,y,d),p(end,h,e),p(end,h,-1.77),p(end,y,-1.77),'pearl')
    }
   }
  }
  if(hatch||i<2)continue
  const a=bridgeLine[i],b=bridgeLine[i+1],length=Math.hypot(a[0]-b[0],a[1]-b[1])
  const pieces=length>3.3?2:1,du=.107/length
  for(let j=0;j<pieces;j++){
   const t=j/pieces,l=t-du*.5,r=t+du*.5
   g.quad(p(l,29.59,.184),p(r,29.59,.184),p(r,33.01,1.371),p(l,33.01,1.371),'#0d1b26:9')
   g.quad(p(l,29.59,.184),p(l,29.59,.005),p(l,33.01,1.184),p(l,33.01,1.371),'#78959e:2')
   const f=(y,d)=>p((j+1)/pieces-.035/length,y,d)
   g.quad(f(29.64,.174),p(r,29.64,.174),p(r,29.72,.209),f(29.72,.209),'#3e5967:2')
  }
  // Fringed shadow strip where black glass meets the liner's rolled brow.
  g.quad(p(0,32.54,1.135),p(1,32.54,1.135),p(1,32.96,1.277),p(0,32.96,1.277),'#092537:9')
 }
}

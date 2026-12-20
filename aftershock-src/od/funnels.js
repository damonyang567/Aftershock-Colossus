// Odyssey's two uptakes. Each station defines a full horizontal section
// [height, half beam, forward edge, aft edge, corner radius, skin below].
const sections = [
  [44,    5.87, 110.4,  128.55, 2.25],
  [44.23, 5.87, 110.4,  128.55, 2.25, 'navy'],
  [44.36, 5.71, 110.56, 128.39, 2.09, 'steel'],
  [47.25, 5.71, 110.56, 128.39, 2.09, 'pearl'],
  [47.36, 5.78, 110.49, 128.46, 2.16, 'navy'],
  [47.49, 5.88, 110.39, 128.56, 2.26, 'brass'],
  [47.75, 5.88, 110.39, 128.56, 2.26, 'white'],
  [47.94, 5.73, 110.54, 128.41, 2.11, 'pearl'],
  [47.94, 5.54, 110.73, 128.22, 1.92, 'white'],
  [48.24, 5.37, 110.96, 127.85, 1.89, '#15416b'],
  [49.15, 5.18, 111.33, 127.24, 1.91, '#12345b'],
  [52.4,  4.96, 112.28, 125.21, 2.13, '#021934:9'],
  [55.6,  4.88, 113.29, 124.9,  2.22, '#021934:9'],
  [57.6,  4.98, 113.95, 125.48, 2.37, '#06234e:9'],
  [59.2,  5.26, 114.73, 126.44, 2.48, '#0f3862'],
  [60.34, 5.59, 115.35, 127.66, 2.56, '#123e70'],
  [60.5,  5.64, 115.48, 127.84, 2.58, '#4aa1c3:9'],
  [61.13, 5.71, 115.96, 128.27, 2.55, '#0a3c72:9'],
  [61.64, 5.67, 116.65, 128.39, 2.51, '#135998:9'],
  [62.06, 5.54, 117.42, 128.24, 2.32, '#12528e:9'],
  [62.37, 5.3,  118.18, 127.85, 2.06, '#0c386f:9'],
  [62.52, 4.98, 118.88, 127.27, 1.8,  '#153a5f'],
  [62.58, 4.74, 119.15, 126.85, 1.55, 'chrome'],
  [62.66, 4.65, 119.24, 126.76, 1.46, 'navy']
]

function join(g, a, b, mat) {
  for (let i = 0; i < a.length; i++) {
    const j = (i + 1) % a.length
    g.quad(a[i], a[j], b[j], b[i], mat)
  }
}

function close(g, ring, center, mat) {
  for (let i = 0; i < ring.length; i++)
    g.tri(ring[i], ring[(i + 1) % ring.length], center, mat)
}

function casing(g, x) {
  let prev
  for (let index=0;index<sections.length;index++) {
    const [y,w,f,a,r,mat]=sections[index]
    const below=sections[Math.max(0,index-1)], above=sections[Math.min(index+1,sections.length-1)]
    const rise=above[0]-below[0]
    const ring = []
    for (let k = 0; k < 4; k++) {
      const u = x + (k === 0 || k === 3 ? w - r : r - w)
      const v = k < 2 ? a - r : f + r
      for (let i = 0; i <= 4; i++) {
        const theta = (4*k + i)*Math.PI/8
        const nx=Math.cos(theta), nz=Math.sin(theta), edge=k<2?3:2
        const q=[u+r*nx,y,v+r*nz]
        // Follow the corner radius and the raked shoulders. Keep crisp
        // boundaries across the flat cap, plinth, and gold reveal.
        if((index>=9 && index<15)||(index>=17 && index<22)){
          const slope=((above[1]-below[1])*Math.abs(nx)+(above[edge]-below[edge])*nz+
            (above[4]-below[4])*(1-Math.abs(nx)-Math.abs(nz)))/rise
          q.push(nx,-slope,nz)
        }
        ring.push(q)
      }
    }
    if (prev) join(g, prev, ring, mat)
    else close(g, ring, [x,44.08,119.475], 'navy')
    prev = ring
  }
  close(g, prev, [x, 62.66, 123], '#071625')

  // Match the rounded corner stations all the way to the service doors.
  // Otherwise a diagonal sprint from the heliport can enter the casing.
  for(const [beam,depth] of [[5.82,7.52],[5.61,7.98],[5.31,8.415],
    [4.985,8.677],[4.56,8.869],[4.17,8.966],[.82,9.16]])
    g.solid(x,46,119.475,2*beam,4,2*depth)
  g.solid(x, 50, 119.32, 10.08, 4, 14.13)
  g.solid(x, 54.5, 119.16, 9.48, 5, 11.15)
  g.solid(x, 59.82, 121.3, 10.1, 5.64, 10.43)
  for (let i = 0; i < 3; i++)
    g.solid(x, 63.98 + i*2.64, 122.35 + i*1.03, 8.5, 2.64, 3.18)

  // A cast rising sun on the raked face, above twin physical cooling slots.
  // A beveled edge catches the afternoon sun as the viewer changes decks.
  const crest=(offset,h,extrude)=>{
    const y=53.15+h
    const i=y<52.4?10:11, a=sections[i],b=sections[i+1]
    return [x+offset,y,a[2]+(y-a[0])*(b[2]-a[2])/(b[0]-a[0])-extrude]
  }
  for(let j=0;j<16;j++){
    const u=Math.PI*j/16, v=Math.PI*(j+1)/16
    const mark=(a,r,d)=>crest(r*Math.cos(a),r*Math.sin(a),d)
    g.tri(crest(0,0,.091),mark(u,1.1,.091),mark(v,1.1,.091),'gold')
    g.quad(mark(u,1.1,.091),mark(v,1.1,.091),mark(v,1.14,.024),mark(u,1.14,.024),'brass')
    const tip=mark((u+v)*.5,j%2?1.91:1.65,.119)
    g.tri(mark(u+.029,1.29,.046),tip,mark(v-.029,1.29,.046),'gold')
  }
  for(let k=0;k<3;k++){
    const h=-.11-k*.235,w=2.18-.4*k
    g.quad(crest(-w,h,.105),crest(w,h,.105),crest(w-.26,h-.114,.063),crest(-w+.26,h-.114,.063),k===0?'gold':'ivory')
  }
  // Two shallow oval scoops set into the forward face below the brow.
  for (const [y,w,h,k] of [[58.47,2.34,.36,13],[56.97,1.86,.24,12]]) {
    const a = sections[k], b = sections[k+1]
    const front = v => a[2] + (v-a[0])*(b[2]-a[2])/(b[0]-a[0])
    const oval = (scale, depth) => {
      const points = []
      for (let j = 0; j < 20; j++) {
        const theta = j*Math.PI/10, v = y+h*scale*Math.sin(theta)
        points.push([x+w*scale*Math.cos(theta),v,front(v)-depth])
      }
      return points
    }
    const rim = oval(.89,.138), throat = oval(.79,.042)
    join(g,oval(1,.018),rim,'#28537b')
    join(g,rim,throat,'#12283c')
    close(g,throat,[x,y,front(y)-.042],'#041527')
  }
}

// Slotted guards wrap the exposed ends of each bank. Interpolate along
// the pipe itself so the folded edges stay seated through the bend.
function shield(g, side, lower, middle, upper) {
  const edge = (y, lift) => {
    const [a,b] = y < 66.18 ? [lower,middle] : [middle,upper]
    const t = (y-a[0][1])/(b[0][1]-a[0][1])
    const row = []
    for (let i = -2; i <= 2; i++) {
      const k = side > 0 ? (10+i)%10 : 5-i
      const p = a[k], q = b[k], angle = i*Math.PI/5
      const r = lift && Math.abs(i) === 2 ? .12 : lift
      row.push([p[0]+t*(q[0]-p[0])+side*r*Math.cos(angle),
        p[1]+t*(q[1]-p[1]),p[2]+t*(q[2]-p[2])+r*Math.sin(angle)])
    }
    return row
  }
  const strip = (a,b,mat) => {
    for (let i = 0; i < 4; i++) g.quad(a[i],a[i+1],b[i+1],b[i],mat)
  }
  const levels = [63.48,64.31,65.21,66.18,67.04,67.8,68.43]
  let prev
  for (let i = 1; i < levels.length; i++) {
    const y = levels[i], gap = i === 1 ? 0 : i === 4 ? .26 : .19
    const foot = edge(levels[i-1]+gap,.09)
    const lip = edge(y-.085,.18), top = edge(y,.09)
    if (prev) {
      // Leave the slots open between the two narrow end straps.
      for (const j of [0,4]) {
        const tab = row => row[j].map((v,k) => v+.24*(row[j === 0 ? 1 : 3][k]-v))
        g.quad(prev[j],tab(prev),tab(foot),foot[j],'steel')
      }
    }
    strip(foot,lip,'#344f65:9')
    strip(lip,top,i === 3 ? 'brass' : 'steel')
    prev = top
  }
  for (const y of [63.48,68.43]) strip(edge(y,0),edge(y,.09),'steel')
  for (const [y,h] of [[63.48,66.18],[66.18,68.43]]) {
    const a = edge(y,0), b = edge(h,0), c = edge(h,.09), d = edge(y,.09)
    for (const j of [0,4]) g.quad(a[j],b[j],c[j],d[j],'#23394d')
  }
}

// The exhaust mouths are hollow. Their swept axes bend aft and the
// rolled lips are cut obliquely so the openings read from the air.
function uptake(g, x, side) {
  let prev, lower, middle
  for (const [y, z, w, d, slope, mat] of [
    [62.66, 121.92, .707, 1.95, 0],
    [63.03, 122.02, .686, 1.84, 0,    'steel'],
    [63.17, 122.06, .632, 1.72, 0,    'chrome'],
    [66.18, 122.99, .575, 1.55, 0,    '#050d18:9'],
    [68.66, 123.98, .546, 1.46, -.11, '#040d1e:9'],
    [69.83, 124.63, .574, 1.41, -.24, '#081523:9'],
    [70.3,  125.09, .611, 1.41, -.36, '#071324:9'],
    [70.46, 125.32, .679, 1.48, -.42, '#112940:9'],
    [70.55, 125.45, .666, 1.43, -.45, 'brass'],
    [70.65, 125.51, .655, 1.42, -.45, 'chrome'],
    [70.65, 125.51, .546, 1.27, -.45, 'steel'],
    [70.39, 125.24, .506, 1.23, -.36, 'black'],
    [68.52, 123.98, .48,  1.2,  0,    '#050b12']
  ]) {
    const ring = []
    // An elliptical, swept outlet. Tangent normals preserve the continuous
    // highlights on the steel while the rolled edge stays sharply defined.
    for (let i = 0; i < 10; i++) {
      const t = i*Math.PI/5, s = Math.sin(t)
      const p=[x+w*Math.cos(t), y+slope*s, z+d*s]
      if(y>=63.17&&y<70.65){
        const rake=y<66.18?.31:y<68.66?.365:y<69.83?.46:y<70.3?.62:1.1
        const ny=-rake*s/d; p.push(Math.cos(t)/w,ny,s/d)
      }
      ring.push(p)
    }
    if (side) {
      if (y === 63.17) lower = ring
      if (y === 66.18) middle = ring
      if (y === 68.66) shield(g,side,lower,middle,ring)
    }
    if (prev) join(g, prev, ring, mat)
    prev = ring
  }
  close(g, prev, [x, 68.52, 123.98], '#02080f')
}

// Flush curved side intake. Follow the changing beam of the casing,
// including the tumblehome below the flared upper lip.
function intake(g, x, side) {
  const edge = (y, z, offset) => {
    let k = 10
    while (y > sections[k][0]) k++
    const a = sections[k - 1], b = sections[k]
    const w = a[1] + (b[1] - a[1])*(y - a[0])/(b[0] - a[0])
    return [x + side*(w + offset), y, z]
  }
  const ends = y => {
    const t = (y - 49.15)/10.72
    const curve = Math.sqrt(Math.max(0, 1 - t*t))
    return [117.6 + 3.67*t - 2.76*curve, 117.6 + 3.67*t + 2.83*curve]
  }
  const heights = [49.15, 52.4, 55.6, 57.6, 58.38, 59.2, 59.6, 59.8, 59.86]
  for (let i = 1; i < heights.length; i++) {
    const y = heights[i - 1], h = heights[i]
    const [a,b] = ends(y), [c,d] = ends(h)
    g.quad(edge(y,a,.036), edge(y,b,.036), edge(h,d,.036), edge(h,c,.036), '#051827')
    for (const [u,v,s] of [[a,c,-1], [b,d,1]]) {
      g.quad(edge(y,u,.049),edge(h,v,.049),edge(h,v + s*.23,.049),edge(y,u + s*.23,.049),'gold')
      g.quad(edge(y,u + s*.23,.05),edge(h,v + s*.23,.05),
        edge(h,v + s*.34,.05),edge(y,u + s*.34,.05),'#44769a')
    }
  }
  const cap = heights[heights.length-1], [u,v] = ends(cap)
  g.quad(edge(cap,u-.23,.049),edge(cap,v+.23,.049),
    edge(cap+.095,v+.07,.049),edge(cap+.095,u-.07,.049),'gold')
  for (let i = 0; i < 20; i++) {
    const y = 49.47 + i*.519
    const [a,b] = ends(y), [c,d] = ends(y+.215)
    g.quad(edge(y,a+.08,.09), edge(y,b-.08,.09),
      edge(y+.17,d-.08,.23), edge(y+.17,c+.08,.23), '#294967')
    g.quad(edge(y+.17,c+.08,.23), edge(y+.17,d-.08,.23),
      edge(y+.215,d-.08,.21), edge(y+.215,c+.08,.21), 'steel')
  }
}

// Folded blades on the small grilles. Only the angled steel face and the
// bright return are exposed, with the rest folded into the navy recess.
function blades(g,x,z,dx,dz,span,rows,y) {
  for (let i = 0; i < rows; i++) {
    const level = y + .18*i
    const p = (side,out,h) =>
      [x + side*dz*span + out*dx, level+h, z - side*dx*span + out*dz]
    const a = p(-1,.105,0), b = p(1,.105,0)
    g.quad(p(-1,0,.064),p(1,0,.064),b,a,'pearl')
    g.quad(a,b,p(1,.105,-.04),p(-1,.105,-.04),'white')
  }
}

function service(g, x, end) {
  const z = end < 0 ? 110.56 : 128.39
  const panel = (offset, y, dist, w, h, d, mat) =>
    g.box(x + offset, y, z + end*dist, w, h, d, mat)
  panel(0,45.68,.042,1.53,2.62,.084,'steel')
  panel(0,45.66,.098,1.35,2.5,.04,'navy')
  panel(0,45.65,.13,1.23,2.4,.028,'white')
  for (const [r,dist,mat] of [[.315,.17,'brass'],[.248,.21,'darkglass']])
    g.tube([x,46.16,z+end*(dist-.04)], [x,46.16,z+end*dist], r, mat, 16)
  panel(.42,45.45,.188,.074,.27,.086,'steel')
  panel(.32,45.46,.252,.29,.048,.055,'brass')
  for(let i=0;i<3;i++){
    const h=44.69+i*.92
    panel(-.62,h,.162,.074,.185,.054,'chrome')
  }
  // A contrast threshold below the hatch and individual warning bars.
  panel(0,44.435,.18,1.31,.116,.074,'navy')
  for(let i=-3;i<=3;i++){
    const u=i*.173
    const p=(a,h)=>[x+u+a,44.435+h,z+end*.221]
    g.quad(p(-.067,-.05),p(.025,-.05),p(.071,.05),p(-.021,.05),'gold')
  }
  for (const s of [-1,1]) {
    panel(2.24*s,45.79,.04,2.19,1.86,.08,'steel')
    panel(2.24*s,45.79,.089,2.02,1.7,.018,'navy')
    blades(g,x+2.24*s,z+end*.098,0,end,.99,9,45.06)
    panel(1.02*s,46.29,.085,.18,.76,.17,'brass')
    panel(1.02*s,46.29,.181,.127,.62,.046,'light')
  }
}

function radios(g, x, side) {
  // An aft fairing carries the dome clear of the main ventilation path.
  const mast = x - side*2.2, z = 127.14
  const post = (cx, profile) => {
    let prev
    for (const [y,r,mat] of profile) {
      const ring = []
      const n=profile[0][1]>.5?12:8
      for (let j = 0; j < n; j++) {
        const t = j*Math.PI*2/n
        ring.push([cx+r*Math.cos(t),y,z+r*Math.sin(t)])
      }
      if (prev) join(g,prev,ring,mat)
      prev = ring
    }
    const last = profile[profile.length-1]
    close(g,prev,[cx,last[0],z],last[2])
  }
  post(mast,[[47.9,.8],[50.85,.39,'white'],[51.45,1.18,'pearl'],
    [51.57,1.18,'steel'],[51.83,1.05,'white']])
  g.ell(mast,52.74,z,1.51,1.53,1.51,'white',16,10)
  g.tube([mast,52.71,z],[mast,52.77,z],1.54,'#abc1cf',16)

  const pole = x + side*2.26
  post(pole,[[47.9,.44],[49.76,.26,'white'],[49.76,.19,'steel'],
    [56.9,.104,'pearl'],[56.9,.13,'steel'],[57.43,.13,'steel'],
    [57.43,.18,'steel'],[57.75,.18,'red'],[57.75,.048,'white'],[59.35,.019,'white']])
  for (const s of [-1,1]) {
    g.tube([pole+s*1.02,47.95,z], [pole+s*.06,51.95,z], .086, 'white')
    g.tube([pole,53.55,z], [pole+s*1.53,54.36,z], .063, 'white')
    post(pole+s*1.46,[[54.37,.085],[54.68,.085,'steel'],[54.68,.108,'steel'],[55.08,.108,'light']])
    g.tube([pole+s*.74,54.4,z],[pole+s*.74,56.15,z],.043,'white',8,.024)
  }
  g.box(pole,54.38,z,3.34,.13,.22,'white')
  g.box(pole,56.76,z,1.95,.17,.33,'white',side*.25)
}

export function draw(g) {
  for (const side of [-1,1]) {
    const x = side*10.4
    casing(g,x)
    for (let i = 0; i < 6; i++) uptake(g,x + (i-2.5)*1.49,i === 0 ? -1 : i === 5 ? 1 : 0)
    for (const face of [-1,1]) {
      intake(g,x,face)
      service(g,x,face)
      // Recessed lengthwise grilles set into the pearl-white deckhouse.
      for (const z of [115.2,119.48,123.76]) {
        g.box(x+face*5.75,45.86,z,.08,1.68,3.81,'steel')
        g.box(x+face*5.8,45.86,z,.022,1.54,3.62,'navy')
        blades(g,x+face*5.811,z,face,0,1.79,8,45.21)
      }
    }
    radios(g,x,side)
  }
}

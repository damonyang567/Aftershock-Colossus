// Machinery space, deck B2. Shaft axis points aft. The lift is at the aft port hatch.
export function draw(g) {
  const blue = '#075063:9', enamel = '#14687a:9', ink = '#112b38:9', bed = '#162632:9'
  const iron = '#455563:2', zinc = '#acb5b6:2', bone = '#b6ac98:9', ochre = '#e69b18:9'
  const orange = '#ff6514:9', heat = '#f04728:9', copper = '#bc683c:2', PI = Math.PI
  const box = (...p) => g.box(...p)
  const solid = (x,y,z,w,h,d,c) => { box(x,y,z,w,h,d,c); g.solid(x,y,z,w,h,d) }
  const deck = (x,y,z,w,d,c) => g.quad([x-w/2,y,z-d/2],[x+w/2,y,z-d/2],[x+w/2,y,z+d/2],[x-w/2,y,z+d/2],c)
  const panel = (x,y,z,w,h,c) => g.quad([x-w/2,y-h/2,z],[x+w/2,y-h/2,z],[x+w/2,y+h/2,z],[x-w/2,y+h/2,z],c)
  // Revolve a section along Z. Stepped flanges share edges, so no hidden caps.
  function lathe(x,y,profile,n=16) {
    // Build smooth barrel normals per course, preserving the flange creases.
    const at = (p,a,dz,dr) => [x+p[1]*Math.cos(a),y+p[1]*Math.sin(a),p[0],dz*Math.cos(a),dz*Math.sin(a),-dr]
    for(let i=0;i<n;i++) {
      const a=i*2*PI/n, b=(i+1)*2*PI/n
      for(let j=1;j<profile.length;j++) {
        const p=profile[j-1], q=profile[j]
        const dz=q[0]-p[0],dr=q[1]-p[1]
        if(q[1]===0) g.tri(at(p,a,dz,dr),at(p,b,dz,dr),at(q,b,dz,dr),q[2])
        else g.quad(at(p,a,dz,dr),at(p,b,dz,dr),at(q,b,dz,dr),at(q,a,dz,dr),q[2])
      }
    }
  }
  // A swept elbow in a vertical plane. The plane runs along X or Z.
  function pipe(path,r,c,n=8) {
    const dz=path[0][0]===path[path.length-1][0]
    let prev=[]
    for(let i=0;i<path.length;i++) {
      const a=path[Math.max(0,i-1)], b=path[Math.min(i+1,path.length-1)], p=path[i]
      const angle=Math.atan2(b[1]-a[1],b[dz?2:0]-a[dz?2:0]), loop=[]
      for(let j=0;j<n;j++) {
        const u=j*2*PI/n, w=r*Math.cos(u), v=r*Math.sin(u), h=-w*Math.sin(angle)
        loop.push([p[0]+(dz?v:h),p[1]+w*Math.cos(angle),p[2]+(dz?h:v),dz?v:h,w*Math.cos(angle),dz?h:v])
      }
      if(i) for(let j=0;j<n;j++) g.quad(prev[j],prev[(j+1)%n],loop[(j+1)%n],loop[j],c)
      prev=loop
    }
  }
  function wheel(x,y,z,r,col) {
    const point=(a,s,t)=>[x+r*s*Math.cos(a),y+r*s*Math.sin(a),z+t]
    for(let i=0;i<12;i++) {
      const a=i*PI/6,b=a+PI/6
      g.quad(point(a,1,0),point(b,1,0),point(b,.79,0),point(a,.79,0),col)
      g.quad(point(a,1,0),point(b,1,0),point(b,1,-.075),point(a,1,-.075),col)
    }
    for(let i=0;i<3;i++) box(x,y,z-.04,r*1.7,.058,.055,col,0,0,i*PI/3)
    g.tube([x,y,z-.19],[x,y,z+.05],r*.22,'brass',6)
  }
  // Shell, fire bulkheads and dark steel plating.
  solid(0,-5.19,51.5,34,.38,51,bed)
  solid(0,4.38,51.5,34,.24,51,ink)
  solid(0,-.37,26.16,34,9.26,.32,bone)
  // The rest of this bulkhead is built around the aft stair door.
  solid(-14.425,-.37,76.84,5.15,9.26,.32,bone)
  for(const s of [-1,1]) solid(16.81*s,-.37,51.5,.38,9.26,51,'#4d6269')
  for(let i=0;i<13;i++) for(let j=0;j<8;j++)
    deck((j-3.5)*4.14,-4.995,28.25+i*3.87,4.115,3.84,(i+j)%3===0?'#344253:2':'#303e4c:2')
  for(const s of [-1,1]) {
    for(const x of [2.42,8.58]) deck(s*x,-4.983,47.8,.105,29.6,ochre)
    for(const z of [33,62.6]) deck(s*5.5,-4.983,z,6.05,.105,ochre)
    for(const x of [1.18,11.7]) {
      deck(s*x,-4.981,51.5,.34,48,'#1a2e36')
      for(let j=0;j<34;j++) deck(s*x,-4.977,27.9+j*1.414,.35,.073,iron)
      for(const d of [-.185,.185]) deck(s*x+d,-4.978,51.5,.03,48,zinc)
    }
    for(let i=0;i<11;i++) {
      const x=s*(2.68+i*.55)
      g.quad([x,-4.98,62.7],[x+s*.25,-4.98,62.7],[x+s*.5,-4.98,63.16],[x+s*.25,-4.98,63.16],ochre)
    }
    // Recessed trenches and the black anti-vibration joint under the bedplates.
    deck(s*5.5,-4.99,47.55,5.28,25.29,'#101f2b')
    deck(s*5.5,-4.988,47.55,5.07,25.07,'#091723')
    // Longitudinal coolant and fuel mains under the outboard catwalks.
    for(const [y,r,c] of [[-3.95,.46,'steel'],[-3.12,.19,heat],[1.45,.38,'chrome'],[2.26,.16,orange]])
      pipe([[s*15.73,y,26.3],[s*15.73,y,76.7]],r,c,8)
    g.solid(s*15.73,-3.65,51.5,.91,1.50,50.4)
    for(const x of [3.5,9,13.2]) box(s*x,4.06,51.5,.24,.38,50.4,iron)
    for(const [x,y,r,c] of [[1.4,3.55,.15,'steel'],[2.12,3.42,.09,'brass'],[9.32,3.39,.085,heat],[12.6,3.46,.25,'steel'],[13.28,3.46,.12,ink]])
      pipe([[s*x,y,26.3],[s*x,y,76.7]],r,c)
    // Suspended service pipes follow the catwalk below its handrail.
    for(const [y,r,c] of [[-3.5,.175,'steel'],[-4.075,.12,'brass']])
      pipe([[s*13,y,30.5],[s*13,y,64.5]],r,c)
    for(let i=0;i<7;i++) {
      const z=28.9+7.5*i
      box(s*15.05,-.36,z,.47,9.22,.48,bone)
      box(s*13.97,2.5,z,.46,3.25,.47,bone,0,0,s*.7854)
      box(s*14.75,-1.06,z,.29,.68,.37,ink)
      box(s*14.57,-1.06,z,.14,.46,.26,i%3===0?heat:'light')
      box(s*15.05,-3.93,z,.54,2.11,.55,iron)
      deck(s*6.45,4.1,z,4.4,4.9,'#0c1b2c')
      for(let k=-2;k<=2;k++) deck(s*6.45,4.008,z+k*.87,4.04,.67,k%2?'#1b6fb4:5':'#4fa0e9:5')
      for(let k=-5;k<=5;k++) deck(s*6.45+k*.36,3.984,z,.043,4.55,ink)
      for(let k=-1;k<=1;k++) deck(s*6.45+k*1.26,3.962,z,.072,4.55,'#0b1b24')
      for(let k=-2;k<=2;k++) deck(s*6.45,3.976,z+k*.87,4.04,.057,ink)
      // Amber work lamps terminate in a lower polished lip.
      panel(s*10.8,3.695,z+.34,2.35,.083,'light')
      panel(s*10.8,3.642,z+.345,2.50,.036,ink)
      for(const b of [-1,1]) panel(s*15.12,-.37,z+b*.267,.98,9.18,'#78878d:9')
      g.solid(s*15.12,-.37,z,.98,9.18,.534)
      const upright=s*14.63
      g.quad([upright,-4.96,z-.267],[upright,-4.96,z+.267],[upright,4.22,z+.267],[upright,4.22,z-.267],bone)
      deck(s*10.8,3.685,z,2.6,.65,iron)
      panel(s*10.8,3.748,z-.321,2.6,.126,iron)
      deck(s*10.8,3.674,z,2.38,.49,'light')
    }
  }
  for(let i=0;i<7;i++) {
    const z=28.9+i*7.5
    box(0,3.73,z,30,.42,.49,iron)
    deck(0,3.51,z,30,.71,'#263740')
  }
  // Outboard service platforms, orange rails and stair nosings.
  for(const s of [-1,1]) {
    solid(13.68*s,-3.08,47.5,2.42,.24,34,iron)
    // The port handrail opens onto a second flight to the generator floor.
    // Split the collision barrier at the exact opening in the steelwork.
    const spans=s<0?[[30.5,60.16],[62.52,64.5]]:[[30.5,64.5]]
    for(const [z0,z1] of spans){
      const mid=(z0+z1)*.5
      box(12.42*s,-2.99,mid,.1,.31,z1-z0,ochre)
      for(const y of [-1.89,-2.45]) pipe([[12.47*s,y,z0],[12.47*s,y,z1]],.047,orange,8)
      g.solid(12.47*s,-2.41,mid,.12,1.11,z1-z0)
    }
    // Small apertures are filtered in the material. Model only the frame
    // so distant grilles never flicker against nearly coplanar tread strips.
    for(let i=0;i<14;i++) deck(13.68*s,-2.952,30.8+i*2.5,2.29,.047,bed)
    for(const x of [-1.16,1.16]) deck(13.68*s+x,-2.948,47.5,.042,33.94,zinc)
    for(let j=0;j<=12;j++) {
      const z=30.5+34*j/12
      if(s<0&&z>60.1&&z<62.6) continue
      pipe([[12.47*s,-2.96,z],[12.47*s,-1.89,z]],.045,orange,6)
      deck(s*12.49,-2.831,z,.161,.181,iron)
    }
    for(let j=0;j<10;j++) {
      const y=-2.96-(j+1)*.204,z=64.7+j*.4
      solid(13.68*s,y-.1,z,2.42,.2,.4,iron)
      deck(13.68*s,y+.008,z+.148,2.41,.086,ochre)
    }
    for(const x of [12.47,14.8]) {
      g.tube([s*x,-1.89,64.5],[s*x,-3.93,68.5],.054,orange,6)
      for(let j=0;j<5;j++) g.solid(s*x,-2.634-j*.408,64.9+j*.8,.115,1.12,.8)
      for(let j=0;j<3;j++) box(s*x,-2.43-j*1.02,64.5+j*2,.075,1.08,.075,orange)
    }
  }
  // Transverse upper service gallery spans the top of the forward hatch.
  solid(-10.1,.31,27.53,12.86,.25,2.32,'#a39379:9')
  g.solid(-10.1,.925,28.64,12.84,.99,.084)
  for(const y of [.83,1.41]) pipe([[-16.52,y,28.64],[-3.68,y,28.64]],.039,orange,6)
  for(let j=0;j<11;j++) {
    const x=-16.48+j*1.276
    pipe([[x,.43,28.64],[x,1.41,28.64]],.036,ochre,5)
    panel(x,.282,28.706,.243,.151,iron)
  }
  for(const x of [-13.75,-8.06,-4.82]){
    pipe([[x,-4.98,26.94],[x,4.25,26.94]],.164,'steel',8)
    for(const y of [-2.02,2.68])pipe([[x,y-.076,26.94],[x,y+.076,26.94]],.213,orange,6)
  }
  // Fan-room access stair. The stringers tuck under the plate at the top,
  // with individual non-slip nosings and a continuous welded return rail.
  for(let j=0;j<10;j++){
    const x=-12.47+(j+.5)*.355, y=-2.96-(j+1)*.204
    // Both ends of each tread terminate inside the stringers. Spend the
    // hidden end faces on the two visible sides of the steelwork instead.
    g.solid(x,y-.102,61.34,.355,.204,2.36)
    // The tenth support is inside the deck. Paint its nosing directly
    // on the floor, and seat the final riser 5 mm into the steel.
    if(j<9){
      const plate='#394756:2',bottom=j===8?-5.005:y-.204
      for(const h of [y,bottom])deck(x,h,61.34,.355,2.36,plate)
      for(const u of [x-.1775,x+.1775]){
        g.quad([u,bottom,60.16],[u,y,60.16],[u,y,62.52],[u,bottom,62.52],plate)
      }
    }
    deck(x+.134,y+.007,61.34,.074,2.31,ochre)
    deck(x+.083,y+.008,61.34,.016,2.31,ink)
  }
  for(const z of [60.16,62.52]){
    const rail=(u,h)=>[-12.47+3.55*u,-2.96+h-2.04*u,z]
    for(const h of [1.07,.51])pipe([rail(0,h),rail(1,h)],.047,orange,8)
    for(let i=0;i<=4;i++){
      const u=i*.25
      pipe([rail(u,-.23),rail(u,1.07)],.044,orange,7)
      if(i<4)g.solid(-12.47+3.55*(u+.125),-2.71-2.04*u,z,.8875,1.13,.1)
    }
    // Fold the safety stripe over a 40 mm closed section. The paint and
    // web meet at a shared edge, clear of the tread ends and landing face.
    const edge=(u,h,w)=>[-12.48+3.57*u,-2.96+h-2.04*u,z+w]
    const fold=(h,w,nextH,nextW,c)=>g.quad(edge(0,h,w),edge(1,h,w),edge(1,nextH,nextW),edge(0,nextH,nextW),c)
    for(const w of [-.02,.02]){
      fold(-.43,w,-.057,w,bone)
      fold(-.057,w,.008,w,ochre)
      fold(.008,w,.02,w*.6,ochre)
    }
    fold(.02,-.012,.02,.012,ochre)
    fold(-.43,-.02,-.43,.02,iron)
    for(const u of [0,1]){
      g.quad(edge(u,-.43,-.02),edge(u,-.43,.02),edge(u,-.057,.02),edge(u,-.057,-.02),bone)
      g.quad(edge(u,-.057,-.02),edge(u,-.057,.02),edge(u,.008,.02),edge(u,.008,-.02),ochre)
      g.quad(edge(u,.008,-.02),edge(u,.008,.02),edge(u,.02,.012),edge(u,.02,-.012),ochre)
    }
  }
  // Individual cylinder covers with bevelled shoulders.
  function head(x,z,index) {
    const points=[[-1.78,-1.41],[-1.78,-.93],[-1.36,-.27],[-1.04,-.13],[1.04,-.13],[1.36,-.27],[1.78,-.93],[1.78,-1.41]]
    const pt=(p,t)=>[x+p[0],p[1],z+t]
    const crown=(i,t)=>{
      const a=points[Math.max(0,i-1)],b=points[Math.min(7,i+1)]
      return [...pt(points[i],t),a[1]-b[1],b[0]-a[0],0]
    }
    for(let j=0;j<7;j++) {
      const p=points[j],q=points[j+1]
      g.quad(crown(j,-1.02),crown(j+1,-1.02),crown(j+1,1.02),crown(j,1.02),j===3?zinc:'chrome')
      for(const t of [-1.02,1.02]) g.tri(pt(p,t),pt(q,t),[x,-1.41,z+t],iron)
    }
    box(x,-1.5,z,3.91,.18,2.19,ink)
    // The straps follow both shoulders and seat against the base gasket.
    const strap=[[-1.793,-1.41],[-1.793,-.926],[-1.369,-.26],[-1.043,-.117],
      [1.043,-.117],[1.369,-.26],[1.793,-.926],[1.793,-1.41]]
    for(const u of [-.825,.825]){
      for(let j=0;j<7;j++) {
        const p=strap[j],q=strap[j+1]
        g.quad(pt(p,u-.032),pt(q,u-.032),pt(q,u+.032),pt(p,u+.032),iron)
      }
    }
    for(const side of [-1,1]) {
      // Work in the inclined face of the casting. The spring catches span
      // the straps and the louvres stand proud of the stamped service seat.
      const shoulder=(u,h,t)=>[x+side*(1.512727-.536875*h+.843661*t),-.51+.843661*h+.536875*t,z+u]
      const strip=(u,w,a,b,c)=>g.quad(shoulder(u-w,...a),shoulder(u+w,...a),shoulder(u+w,...b),shoulder(u-w,...b),c)
      for(const u of [-.825,.825]){
        strip(u,.102,[-.39,.017],[-.345,.086],iron)
        strip(u,.102,[-.345,.086],[-.217,.086],zinc)
        strip(u,.102,[-.217,.086],[-.174,.017],'chrome')
        strip(u,.053,[-.309,.089],[-.24,.089],bed)
      }
      if(index===0||index===4||index===7){
        // Oil filler at the ends and centre. The raised turning tab crosses
        // a phosphor-bronze rim, with a dark seal visible underneath.
        const cap=(i,r,h)=>shoulder(r*Math.cos(i*PI/4),r*Math.sin(i*PI/4),h)
        for(let i=0;i<8;i++){
          g.quad(cap(i,.211,.006),cap(i+1,.211,.006),cap(i+1,.188,.093),cap(i,.188,.093),iron)
          g.quad(cap(i,.188,.093),cap(i+1,.188,.093),cap(i+1,.138,.105),cap(i,.138,.105),'brass')
          g.tri(cap(i,.138,.105),cap(i+1,.138,.105),shoulder(0,0,.105),ink)
        }
        strip(0,.122,[-.043,.106],[-.027,.157],iron)
        strip(0,.122,[-.027,.157],[.027,.157],index===7?ochre:zinc)
        strip(0,.122,[.027,.157],[.043,.106],'chrome')
      }else{
        strip(0,.37,[-.146,.009],[.146,.009],bed)
        for(const h of [-.092,0,.092]){
          strip(0,.345,[h-.027,.089],[h+.028,.021],iron)
          strip(0,.345,[h-.043,.087],[h-.027,.089],'chrome')
        }
      }
      const u=x+side*2.01
      const port=(angle,r,t)=>[u+side*t,-3.33+r*Math.sin(angle),z+r*Math.cos(angle)]
      for(let i=0;i<8;i++) {
        const a=i*PI/4, b=(i+1)*PI/4
        g.quad(port(a,.72,-.02),port(b,.72,-.02),port(b,.59,.18),port(a,.59,.18),enamel)
        g.tri(port(a,.59,.18),port(b,.59,.18),[u+side*.18,-3.33,z],blue)
      }
      box(u,-2.05,z,.15,.73,1.96,blue)
      // Intake inspection hatches, raised faceplates and corner studs.
      if(side===-1){
        const cap=(y,l,w,h,c)=>{
          const X=u-(w<.1?.108:.099)
          g.quad([X,y-h,z+l-w],[X,y-h,z+l+w],[X,y+h,z+l+w],[X,y+h,z+l-w],c)
        }
        cap(-2.06,0,.858,.265,enamel)
        for(const i of [-1,1]) for(const j of [-1,1]) cap(-2.055+i*.22,j*.807,.031,.031,'chrome')
        for(let i=0;i<6;i++) {
          const a=i*PI/3
          g.tri(port(a-.072,.51,.195),port(a+.072,.51,.195),port(a,.59,.195),'steel')
        }
      }
      const face=u+side*.104
      g.quad([face,-1.92,z-.17],[face,-1.76,z-.17],[face,-1.76,z+.17],[face,-1.92,z+.17],'brass')
      pipe([[x+side*.83,-.2,z],[x+side*.83,.31,z],[x+side*.65,.52,z],[x+side*.29,.55,z]],.128,'chrome',5)
    }
  }
  for(const s of [-1,1]) {
    const x=s*5.5
    solid(x,-4.65,47.55,4.86,.68,24.8,'#25323e:9')
    panel(x,-4.55,59.96,4.78,.051,ink)
    panel(x,-4.83,59.96,4.78,.063,ink)
    for(const i of [-1,1]){
      const a=x+i*2.435
      for(const y of [-4.55,-4.83])g.quad([a,y,35.21],[a,y,59.88],[a,y+.044,59.88],[a,y+.044,35.21],ink)
    }
    solid(x,-3,46.97,4.01,2.94,21.8,blue)
    g.solid(x,-.89,47,3.51,1.26,20.98)
    for(const d of [-1,1]) {
      box(x+d*2.27,-4.24,47.5,.21,.18,22.96,ochre)
      pipe([[x+d*1.96,-1.34,36.3],[x+d*1.96,-1.34,57.62]],.115,'chrome',7)
      box(x+d*1.98,-2.57,47,.18,.13,21.98,ink)
    }
    for(let j=0;j<8;j++) head(x,37.85+2.59*j,j)
    pipe([[x,.56,36.2],[x,.56,57.16]],.33,'steel',12)
    // Polished rocker feed on both port-facing banks. Narrow oil return below.
    for(const [y,r,c,end] of [[-1.5,.079,'chrome',58.16],[-4.02,.11,'steel',57.82]])
      pipe([[x-2.33,y,36.32],[x-2.33,y,end-.22],[x-2.33,y-.08,end-.04],[x-2.33,y-.31,end],[x-2.33,-4.42,end]],r,c,6)
    for(let i=0;i<8;i++){
      const z=37.85+2.59*i
      lathe(x-2.33,-1.5,[[z-.084,.12],[z+.084,.12,'brass']],6)
      lathe(x-2.33,-4.02,[[z-.12,.146],[z+.12,.146,orange]],6)
      if(s<0)pipe([[x-2.32,-1.51,z],[x-2.32,-1.06,z],[x-2.19,-.89,z],[x-1.86,-.82,z],[x-1.52,-.82,z]],.078,'steel',6)
    }
    for(let j=0;j<8;j++) {
      const z=37.85+2.59*j
      lathe(x,.56,[[z-.088,.412],[z+.088,.412,'brass']],8)
    }
    // A pair of flanges compresses a dark gasket where the manifold
    // meets its removable return elbow. Hide the splice inside the joint.
    const elbow=[[x,.56,57.16]]
    for(let j=0;j<=5;j++){
      const t=j*PI/10
      elbow.push([x,-.18+.74*Math.cos(t),57.58+.74*Math.sin(t)])
    }
    elbow.push([x,-1.36,58.32])
    pipe(elbow,.335,'chrome',10)
    lathe(x,.56,[[56.96,.309],[57,.442,iron],[57.126,.442,zinc],
      [57.194,.442,ink],[57.32,.442,'brass'],[57.36,.302,iron]],12)
    g.tube([x,-.55,58.32],[x,-.39,58.32],.43,'brass',9)
    // Exhaust trunk turns outboard with bolted, painted expansion joints.
    pipe([[x,.49,36.25],[x,1.17,36.25],[x+s*.18,1.74,36.25],[x+s*.72,2.21,36.25],[x+s*1.38,2.34,36.25],[s*16.75,2.34,36.25]],.58,'steel',12)
    for(const dx of [2,6.8,8.7]) g.tube([x+s*dx,2.34,36.25],[x+s*(dx+.18),2.34,36.25],.67,orange,10)
    // Low-pressure supply arcs over the near bank, below the travelling crane rail.
    const run=48.23
    pipe([[x,.55,run],[x,1.43,run],[x+s*.063,1.726,run],[x+s*.262,2.042,run],
      [x+s*.6,2.23,run],[x+s*.918,2.29,run],[s*16.68,2.29,run]],.385,'steel',9)
    for(const d of [1.55,4.4,8.7]) {
      const p=x+s*d
      pipe([[p-s*.065,2.29,run],[p+s*.065,2.29,run]],.432,d===4.4?'brass':'#6c8186:2',8)
    }
    pipe([[x,.89,run],[x,1.03,run]],.425,orange,8)
    // Generator bell, stator housing, shaft guard and inset impeller.
    const y=-2.72
    const bellSides=s<0?28:20
    lathe(x,y,[[57.49,2.06],[58.47,2.06,blue],[58.55,2.13,iron],[58.7,2.13,iron],[58.78,2.06,blue],[59.36,1.87,enamel],[59.36,1.61,blue],[59.73,1.61,blue],[59.85,1.49,'steel'],[59.85,1.37,'chrome'],[59.7,1.37,ink],[59.7,0,'#081d27']],bellSides)
    g.solid(x,y,58.71,3.71,4.03,2.73)
    for(let j=0;j<12;j++) {
      const a=j*PI/6
      const px=x+Math.cos(a)*1.73,py=y+Math.sin(a)*1.73
      // Hex heads stand off their dark seating washers. Leave the rear
      // face open where each shank enters the solid generator flange.
      panel(px,py,59.364,.162,.162,ink)
      const nut=(k,t)=>[px+.079*Math.cos(k*PI/3+a),py+.079*Math.sin(k*PI/3+a),t]
      for(let k=0;k<6;k++){
        g.quad(nut(k,59.358),nut(k+1,59.358),nut(k+1,59.452),nut(k,59.452),iron)
        if(k>0&&k<5)g.tri(nut(0,59.452),nut(k,59.452),nut(k+1,59.452),zinc)
      }
    }
    if(s<0) g.tag(8)
    for(let j=0;j<10;j++) {
      const a=j*PI/5
      const vane=(r,t,w)=>[x+r*Math.cos(a+t),y+r*Math.sin(a+t),w]
      g.quad(vane(.31,0,60),vane(1.3,.16,59.82),vane(1.29,.54,60.03),vane(.31,.47,60.12),j%2?'#29424c':'#213a42')
      g.quad(vane(1.29,.54,60.03),vane(.31,.47,60.12),vane(.31,.47,60.03),vane(1.29,.54,59.94),ink)
    }
    lathe(x,y,[[59.69,.38],[60.15,.38,'brass'],[60.27,.27,ochre],[60.27,0,iron]],10)
    if(s<0) g.tag(0)
    // Fine mesh fan guard above the impeller. Casing sits proud of the mesh.
    lathe(x,y,[[59.84,1.50],[60.22,1.44,blue],[60.34,1.37,enamel],[60.34,1.26,'steel'],[60.24,1.26,ink]],bellSides)
    for(let i=-8;i<=8;i++){
      const d=i*.145,span=2*Math.sqrt(1.26*1.26-d*d)
      panel(x,y+d,60.295,span,.036,iron)
      if(i%2===0) panel(x+d,y,60.304,.042,span,ink)
    }
  }
  // Travelling overhead hoist and suspended chain block.
  for(const x of [-11.9,11.9]) box(x,3.22,51.5,.36,.51,49.9,iron)
  for(const z of [52.55,54.1]) {
    box(0,2.81,z,24.3,.55,.32,ochre)
    box(0,2.54,z,24.45,.12,.58,orange)
    box(0,3.085,z,24.45,.09,.58,ochre)
  }
  for(const y of [3.45,3.79]) box(0,y,54.21,23.82,.045,.047,ochre)
  for(let i=-7;i<=7;i++) panel(i*1.68,3.429,54.225,.054,.748,ochre)
  for(let i=-4;i<=4;i++){
    const x=i*1.69
    for(let j=0;j<5;j++){
      const u=j/5,v=(j+1)/5
      const cord=(t,h)=>[x+1.69*t,2.48-.45*Math.sin(t*PI)+h,54.23]
      g.quad(cord(u,0),cord(v,0),cord(v,.033),cord(u,.033),'rubber')
    }
  }
  // Red crane obstruction beacon, screened work lamp, and marked travelling beam.
  g.tube([-5.48,3.09,54.14],[-5.48,3.23,54.14],.18,iron,8)
  g.tube([-5.48,3.23,54.14],[-5.48,3.44,54.14],.117,'#ff3721:5',8,.091)
  panel(-8.38,2.81,54.273,2.06,.285,bed)
  for(let j=-3;j<=3;j++) {
    const x=-8.38+j*.252
    g.quad([x-.11,2.67,54.285],[x+.021,2.67,54.285],[x+.14,2.95,54.285],[x+.011,2.95,54.285],ochre)
  }
  box(.48,2.65,53.32,2.43,.8,2.32,ochre)
  box(.48,2.66,54.51,1.87,.54,.11,bed)
  for(let j=-2;j<=2;j++) box(.48+j*.32,2.66,54.58,.11,.46,.05,ochre,0,0,.52)
  for(const x of [.25,.71]) box(x,1.31,53.32,.046,1.91,.043,ink)
  box(.48,.25,53.32,.62,.5,.4,ochre)
  pipe([[.48,.01,53.32],[.48,-.2,53.32],[.66,-.33,53.32],[.66,-.55,53.32],[.49,-.69,53.32],[.28,-.62,53.32],[.23,-.45,53.32]],.068,'steel',6)
  // Watertight lift door and forward escape hatch.
  for(const end of [-1,1]) {
    const x=-10.4, z=end===1?76.66:26.34
    const face=(d)=>z-end*d
    for(const [cx,w] of end===1?[[-14.25,4.8],[3.85,25.6]]:[[0,33.3]]){
      panel(cx,-4.54,face(.01),w,.91,iron)
      panel(cx,-4.025,face(.014),w,.07,ochre)
    }
    panel(0,.56,face(.01),33.3,.24,ink)
    for(const u of [-14.1,-7.2,0,9.25]) panel(u,-.37,face(.09),.26,9.24,'#abb5ac:9')
    if(end<0){
      box(x,-3.11,face(.055),3.41,3.78,.11,iron)
      box(x,-3.22,face(.13),2.89,3.56,.12,ink)
      box(x,-3.19,face(.23),2.55,3.42,.12,blue)
      box(x,-2.17,face(.316),1.32,.4,.068,'darkglass')
    }
    box(x,-1.02,face(.16),1.32,.18,.19,'light')
    if(end===1) {
      panel(x,-.43,face(.04),1.91,.78,'#008670')
      panel(x,-.57,face(.053),.19,.32,'light')
      g.tri([x-.41,-.46,face(.055)],[x+.41,-.46,face(.055)],[x,-.14,face(.055)],'light')
    }
    for(const d of [-1,1]) {
      box(x+d*1.51,-3.13,face(.175),.1,3.45,.08,ochre)
      for(let k=0;k<3;k++) {
        panel(x+d*1.25,-4.38+1.16*k,face(.365),.32,.17,'chrome')
        deck(x+d*1.25,-4.295+1.16*k,face(.29),.32,.15,'steel')
      }
    }
    if(end<0)wheel(x,-3.4,face(.48),.47,ochre)
  }
  // Port-side bilge header. Handwheel lies in the horizontal plane, so its
  // viewing angle and the spun brass bonnet stand out on the service landing.
  const wx=-14.09, wz=62.72, wy=-1.925
  const post=(x,z,y,h,r,c,n=10,r2=r)=>g.tube([x,y,z],[x,y+h,z],r,c,n,r2)
  post(wx,wz,-2.96,.44,.145,'steel',12)
  post(wx,wz,-2.61,.075,.239,'brass',12)
  post(wx,wz,-2.535,.2,.202,'steel',12,.112)
  post(wx,wz,-2.335,.37,.052,'brass',8)
  post(wx,wz,wy-.071,.137,.093,'steel',12)
  post(wx,wz,wy+.065,.045,.063,'chrome',6)
  g.solid(wx,-2.49,wz,.52,.94,.52)
  function rim(a,b){
    const d=.42+.043*Math.cos(b)
    return [wx+d*Math.cos(a),wy+.043*Math.sin(b),wz+d*Math.sin(a),Math.cos(b)*Math.cos(a),Math.sin(b),Math.cos(b)*Math.sin(a)]
  }
  for(let i=0;i<24;i++){
    const a=i*PI/12,b=a+PI/12
    for(let j=0;j<6;j++){
      const u=j*PI/3,v=u+PI/3
      g.quad(rim(a,u),rim(b,u),rim(b,v),rim(a,v),orange)
    }
  }
  for(let i=0;i<3;i++){
    const dx=.412*Math.cos(i*PI/3),dz=.412*Math.sin(i*PI/3)
    g.tube([wx-dx,wy,wz-dz],[wx+dx,wy,wz+dz],.032,orange,8)
  }
  post(wx,wz,wy+.053,.014,.083,ink,12)
  post(wx,wz,wy+.107,.016,.062,'steel',6,.049)
  for(let i=0;i<6;i++) {
    const a=i*PI/3
    post(wx+.183*Math.cos(a),wz+.183*Math.sin(a),-2.545,.044,.029,'chrome',6)
  }
  // A pressure dial and its caged inspection lamp sit on a separate standpipe.
  const gx=-14.16,gz=61.57,gy=-1.18
  // Insulated riser beside the instrument pillar. Exposed clamp rings and
  // the short impulse line give the pressure transmitter a source.
  const riser=-14.78
  pipe([[riser,-4.96,gz],[riser,4.21,gz]],.311,'#e0d5bf:9',16)
  g.solid(riser,-.37,gz,.608,9.2,.608)
  for(const y of [-1.61,-.61]){
    for(const [u,r,c] of [[-.086,.357,'steel'],[0,.363,orange],[.086,.357,'steel']])
      pipe([[riser,y+u-.044,gz],[riser,y+u+.044,gz]],r,c,12)
    for(const k of [.26,.84,1.41]){
      const x=riser+.337*Math.cos(k), z=gz+.337*Math.sin(k)
      pipe([[x,y-.176,z],[x,y+.176,z]],.026,iron,5)
      if(y<gy)for(const h of [-.153,.153])post(x,z,y+h-.025,.05,.043,zinc,6)
    }
  }
  // Two wrench flats and a short ferrule connect the gauge to the riser.
  pipe([[riser+.285,gy,gz],[gx,gy,gz]],.055,'brass',8)
  const fitting=[[-.306,.051],[-.29,.104],[-.226,.104],[-.211,.082],[-.169,.082],[-.154,.051]]
  for(let j=0;j<6;j++){
    const point=(i,k)=>[gx+fitting[i][0],gy+fitting[i][1]*Math.cos(k*PI/3),gz+fitting[i][1]*Math.sin(k*PI/3)]
    for(let i=0;i<5;i++)g.quad(point(i,j),point(i,j+1),point(i+1,j+1),point(i+1,j),i===1?'brass':i===3?iron:zinc)
  }
  post(gx,gz,-2.96,3.23,.092,'#536673:2')
  pipe([[gx,.27,gz],[gx,.42,gz],[gx-.057,.532,gz],[gx-.19,.58,gz],[-16.65,.58,gz]],.092,'#536673:2',8)
  g.solid(gx,-1.345,gz,.24,3.23,.3)
  for(const y of [-2.63,-1.589,-.818])post(gx,gz,y,.085,.137,'brass',8)
  // The gauge siphon turns up under the instrument. The loop on its right
  // carries a scarlet isolation lever clear of the main bilge handwheel.
  const tapZ=gz+.091
  pipe([[-14.53,-1.925,tapZ],[-14.39,-1.925,tapZ],[-14.33,-1.913,tapZ],
    [-14.277,-1.878,tapZ],[-14.242,-1.826,tapZ],[-14.23,-1.766,tapZ],[-14.23,-1.618,tapZ]],.043,copper,8)
  g.tube([riser+.31,-1.925,tapZ],[riser+.385,-1.925,tapZ],.073,'brass',6)
  post(-14.23,tapZ,-1.702,.139,.059,'steel',6)
  const tapX=-13.84,tapY=-1.791
  g.line([[gx,-1.55,gz],[-14.005,-1.55,gz],[-13.926,-1.571,gz],[-13.862,-1.634,gz],
    [tapX,-1.715,gz],[tapX,-2.417,gz],[-13.89,-2.538,gz],[-14.01,-2.588,gz],[gx,-2.588,gz]],.037,copper,6)
  post(tapX,gz,tapY-.086,.172,.076,'brass',8)
  post(tapX,gz,tapY-.142,.058,.057,zinc,6)
  g.tube([tapX,tapY,gz+.032],[tapX,tapY,gz+.153],.049,iron,6)
  g.tube([tapX,tapY,gz+.114],[tapX,tapY,gz+.135],.064,'brass',8)
  box(tapX,tapY,gz+.15,.25,.048,.038,'#b93720:9',0,0,.61)
  for(const s of [-1,1])box(tapX+s*.096,tapY+s*.067,gz+.15,.074,.082,.046,heat,0,0,.61)
  g.tube([tapX,tapY,gz+.167],[tapX,tapY,gz+.191],.035,zinc,6)
  lathe(gx,gy,[[gz+.025,.185],[gz+.196,.185,ink],[gz+.228,.167,'chrome'],[gz+.228,.15,'brass'],[gz+.225,0,'ivory']],20)
  for(let j=0;j<=24;j++){
    const a=-.678+j*.185
    const point=(offset,r)=>[gx+r*Math.cos(a+offset),gy+r*Math.sin(a+offset),gz+.231]
    g.quad(point(-.029,.133),point(.029,.133),point(.028,j%4?.121:.102),point(-.028,j%4?.121:.102),j<5?heat:ink)
  }
  // Etched 0–8 scale and a red high-pressure sector.
  const digits=[119,93,46,123,127]
  for(let i=0;i<5;i++){
    const a=3.762-i*1.11,dx=gx+.084*Math.cos(a),dy=gy+.084*Math.sin(a)
    for(let j=0;j<7;j++){
      if(!(digits[i]&(1<<j)))continue
      if(j===0||j===3||j===6) panel(dx,dy+.012*(1-j/3),gz+.233,.014,.003,ink)
      else panel(dx+((j===1||j===4)?-.006:.006),dy+(j<3?.006:-.006),gz+.233,.003,.012,ink)
    }
  }
  for(let j=0;j<6;j++){
    const a=-.69+j*.146,b=a+.146
    const pt=(a,r)=>[gx+r*Math.cos(a),gy+r*Math.sin(a),gz+.233]
    g.quad(pt(a,.136),pt(b,.136),pt(b,.142),pt(a,.142),heat)
  }
  g.tri([gx-.042,gy-.036,gz+.236],[gx-.033,gy-.049,gz+.236],[gx+.079,gy+.089,gz+.236],ink)
  g.tube([gx,gy,gz+.231],[gx,gy,gz+.247],.017,'brass',8)
  post(gx,gz+.175,-.695,.315,.101,'light',10)
  for(const y of [-.728,-.396]) post(gx,gz+.175,y,.054,.148,'brass',10)
  for(let i=-1;i<=1;i++)box(gx+i*.11,-.533,gz+.175+(i?.064:.135),.012,.343,.012,ink)
  for(const y of [-.615,-.471]) pipe([[gx,y,gz+.175],[gx,y+.014,gz+.175]],.129,ink,12)
  // Isolation station at the foot of the port stairs.
  const vx=-12.04, vz=65.98
  pipe([[vx,-5,vz],[vx,4.26,vz]],.294,'steel',12)
  g.solid(vx,-.37,vz,.57,9.26,.57)
  for(const y of [-4.47,-2.05,1.87]) g.tube([vx,y-.075,vz],[vx,y+.075,vz],.368,orange,10)
  g.tube([vx,-3.72,vz+.21],[vx,-3.72,vz+.6],.207,'brass',8)
  wheel(vx,-3.72,vz+.69,.65,orange)
  lathe(vx,-2.69,[[vz+.2,.25],[vz+.39,.25,ink],[vz+.42,.21,'brass'],[vz+.42,0,'ivory']],14)
  box(vx+.043,-2.628,vz+.444,.025,.175,.014,heat,0,0,-.63)
  for(let i=0;i<7;i++) {
    const a=-.43+i*.667
    panel(vx+.164*Math.cos(a),-2.69+.164*Math.sin(a),vz+.439,.023,.025,ink)
  }
  // Pump risers, shutoffs and instrument cabinets against the after bulkhead.
  for(const s of [-1,1]) {
    const x=s*14.36, z=71.6
    pipe([[x,-5,z],[x,4.26,z]],.64,'steel',12)
    g.solid(x,-.37,z,1.24,9.26,1.24)
    for(const y of [-4.31,-2.35,.05,2.94]) g.tube([x,y-.095,z],[x,y+.095,z],.76,orange,12)
    wheel(x,-3.21,z+.97,.72,orange)
    const u=s*8.44
    solid(u,-3.99,56.22,.84,2.02,1.3,'pearl')
    panel(u,-3.51,56.88,.69,.56,ink)
    panel(u,-3.48,56.893,.56,.33,'screen')
    for(let i=0;i<3;i++) box(u-.21+i*.21,-4.07,56.93,.105,.11,.089,[heat,ochre,'teal'][i])
    for(const d of [-1,1]) {
      panel(u+d*.376,-3.99,56.884,.018,1.865,iron)
      panel(u+d*.317,-3.077,56.89,.048,.044,'chrome')
      panel(u+d*.317,-4.874,56.89,.048,.044,'chrome')
    }
    for(let j=0;j<6;j++)panel(u,-4.412-j*.063,56.884,.515,.034,ink)
  }
  // Outboard hydraulic cabinet, recessed handles and bright kick plate.
  const tx=-9.63, tz=55.17
  solid(tx,-4.36,tz,.91,1.14,1.21,ink)
  box(tx,-3.754,tz,.976,.082,1.286,'steel')
  for(let k=0;k<5;k++){
    const y=-3.922-.202*k
    panel(tx,y,tz+.611,.842,.168,'#1e4d61:9')
    panel(tx,y+.029,tz+.627,.704,.046,bed)
    panel(tx,y+.056,tz+.63,.718,.027,zinc)
    const xx=tx-.461
    g.quad([xx,y-.082,tz-.554],[xx,y+.082,tz-.554],[xx,y+.082,tz+.554],[xx,y-.082,tz+.554],'#1e4d61:9')
    g.quad([xx-.014,y+.021,tz-.431],[xx-.014,y+.05,tz-.431],[xx-.014,y+.05,tz+.431],[xx-.014,y+.021,tz+.431],zinc)
  }
  for(const x of [-.34,.34])box(tx+x,-4.949,tz,.16,.101,.89,'rubber')
  // Lubrication gallery across the port crankcase, with individual
  // take-offs terminating in the eight circular inspection covers.
  pipe([[-7.83,-1.5,36.74],[-7.83,-2.28,36.74],[-7.83,-2.472,36.817],
    [-7.83,-2.54,37.015],[-7.83,-2.54,57.89],[-7.83,-2.507,58.028],
    [-7.83,-2.408,58.127],[-7.83,-2.27,58.16]],.052,copper,7)
  for(let j=0;j<8;j++){
    const z=37.85+j*2.59
    lathe(-7.83,-2.54,[[z-.071,.078],[z+.071,.078,'brass']],6)
    pipe([[-7.83,-2.54,z],[-7.83,-2.769,z],[-7.789,-2.864,z],[-7.638,-2.896,z]],.034,copper,5)
    for(const y of [-1.283,-.984])
      pipe([[-7.82,y-.051,z],[-7.82,y+.051,z]],.115,j%2===0?'brass':'steel',6)
  }
  // A flexible armoured supply lands on top of the cream control box.
  const supplyZ=56.64
  pipe([[-7.06,-.86,supplyZ],[-7.87,-.86,supplyZ],[-8.096,-.905,supplyZ],
    [-8.287,-1.033,supplyZ],[-8.415,-1.224,supplyZ],[-8.46,-1.45,supplyZ],
    [-8.46,-3.04,supplyZ]],.092,copper,8)
  g.tube([-7.48,-.86,supplyZ],[-7.33,-.86,supplyZ],.133,'brass',6)
  post(-8.46,supplyZ,-2.994,.172,.136,'brass',6)
  for(let j=0;j<4;j++){
    const h=-1.596-j*.13
    pipe([[-8.46,h,supplyZ],[-8.46,h+.043,supplyZ]],.115,'steel',6)
  }
  // Pressure relief branches off the overhead header, under the third louvre.
  pipe([[-8.63,2.31,48.23],[-8.63,2.78,48.23],[-8.71,2.93,48.23],[-8.96,2.96,48.23]],.085,'chrome',8)
  pipe([[-8.63,2.71,48.23],[-8.63,2.82,48.23]],.139,orange,8)
}

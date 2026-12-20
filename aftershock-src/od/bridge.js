import {bridgeOpening,wheelhouseStair} from './wheelhouseStair.js'
// Odyssey | forward wheelhouse. The bridge is one continuous walkable deck with the wings.
import {windscreen} from './windscreen.js'

export function draw(g) {
  let station = 0
  const B = (x,y,z,w,h,d,m,a=0,p=0,r=0,b=0) => g.box(x,29+y+station,z,w,h,d,m,a,p,r,b)
  const S = (x,y,z,w,h,d) => g.solid(x,29+y,z,w,h,d)
  const T = (a,b,r,m,n=8,r2=r) => g.tube([a[0],29+a[1]+station,a[2]],[b[0],29+b[1]+station,b[2]],r,m,n,r2)
  const Q = (a,b,c,d,m) => g.quad(...[a,b,c,d].map(v=>[v[0],29+v[1]+station,v[2]]),m)
  const path = (vertices,r,m,n) => g.line(vertices.map(v=>[v[0],29+v[1]+station,v[2]]),r,m,n)
  const tau = Math.PI*2
  const navy = '#152739', rim = '#314557', tan = 'brass', light = 'light', ink = '#0b1522'
  const beam = (x,z,X,Z,y,h,w,m) => B((x+X)/2,y,(z+Z)/2,Math.hypot(X-x,Z-z),h,w,m,Math.atan2(z-Z,X-x))
  const front = x => -143+2*(x/10.5)**2
  B(0,-.15,-127,32,.30,28,'teak')
  S(0,-.15,-127,32,.30,28)
  bridgeOpening(g,true)
  wheelhouseStair(g)
  // A raised command walk gives the officer of the watch a clear line
  // over the standing radar repeaters. Three treads return on all four sides.
  for(let j=0;j<3;j++) {
    const w=9.35-j*.65,d=5.37-j*.65,z=-133.49,y=(j+1)/6
    S(0,y-1/12,z,w,1/6,d)
    B(0,y-1/12,z,w,1/6,d,'teak')
    for(const sign of [-1,1]) {
      B(0,y-.019,z+sign*d/2,w+.006,.028,.016,'brass')
      B(sign*w/2,y-.019,z,.016,.028,d,'brass')
    }
  }
  // Curved bow lights and forward-raked windscreen. Clear openings preserve the ocean view.
  for (let i=-4;i<4;i++) {
    const l=i*2.625, r=l+2.625, a=front(l), b=front(r)
    if(i===-4 || i===3) {
      const x=i===-4?r:l, z=front(x)
      g.tri([l,29,-141],[r,29,-141],[x,29,z],'teak')
      g.tri([x,28.7,z],[r,28.7,-141],[l,28.7,-141],'pearl')
    } else {
      Q([l,0,-141],[r,0,-141],[r,0,b],[l,0,a],'teak')
      Q([l,-.3,a],[r,-.3,b],[r,-.3,-141],[l,-.3,-141],'pearl')
    }
    Q([l,4.34,-141],[l,4.34,a-.94],[r,4.34,b-.94],[r,4.34,-141],'ivory')
    Q([l,4.64,-141],[r,4.64,-141],[r,4.64,b-.94],[l,4.64,a-.94],'pearl')
    const dz=-141-Math.min(a,b)
    S((l+r)/2,-.15,-141-dz/2,2.625,.3,dz)
    S((l+r)/2,2.12,(a+b)/2,2.64,4.24,.19)
    beam(l,a,r,b,.33,.77,.39,navy)
    beam(l,a+.16,r,b+.16,.12,.032,.104,'brass')
    beam(l,a,r,b,.728,.115,.54,rim)
    beam(l,a+.245,r,b+.245,.746,.038,.065,light)
    beam(l,a-.81,r,b-.81,4.24,.78,.45,navy)
    beam(l,a-.71,r,b-.71,3.90,.052,.425,'brass')
    beam(l,a-.67,r,b-.67,3.805,.145,.19,'darkglass')
    for (let j=0;j<(i===3?2:1);j++) {
      const x=j?r:l, z=j?b:a
      B(x-.174,2.325,z-.36,.19,3.33,.206,navy,0,-.226,.106,.02)
      B(x-.174,2.325,z-.251,.092,3.33,.036,'#434e5b:2',0,-.226,.106)
    }
    // A narrow sliver of the laminated edge and the twin rubber seals catch
    // the light. The glass is clear across its full viewing area.
    g.quad(windscreen(i,.783),windscreen(i+1,.783),windscreen(i+1,.825),windscreen(i,.825),'glass')
    g.quad(windscreen(i,.825),windscreen(i+1,.825),windscreen(i+1,.839),windscreen(i,.839),'rubber')
    // Narrow blue shade along the top edge.
    g.quad(windscreen(i,3.83),windscreen(i,3.55),windscreen(i+1,3.55),windscreen(i+1,3.83),'glass')
  }
  // Underside of the curved light shelf. Each course is continuous and mitred
  // so reveals stay neatly joined even from the side passage.
  const reveal=(x,j,dy,dz)=>[x,29.31+j[0],-141.95+.037*x*x+j[1],-.074*x*dy,-dz,dy]
  const lipProfile=[[3.91,-1.3],[3.26,-1.22,'navy'],[3.19,-1.11,'steel'],
    [3.155,-1.02,'brass'],[3.154,-.48,'ivory'],[3.162,-.38,'gold'],
    [3.169,-.325,'light'],[3.18,-.27,'brass'],[3.22,-.188,navy],
    [3.218,.77,'steel'],[3.2,.815,'brass'],[3.2,.895,'light'],[3.215,.95,'gold'],
    [3.264,1.01,'walnut'],[3.269,1.55,'pearl'],[3.36,1.65,'chrome'],
    [3.44,1.658,'steel'],[3.475,1.686,'brass'],[3.51,1.706,'#ffb55f:5'],[3.543,1.735,'brass'],
    [3.71,1.87,'pearl'],[4.34,1.91,'#25405a:2']]
  for(let i=-12;i<12;i++) {
    const l=.84*i,r=l+.84
    for(let j=1;j<lipProfile.length;j++) {
      const p=lipProfile[j-1],q=lipProfile[j]
      const dy=q[0]-p[0], dz=q[1]-p[1]
      g.quad(reveal(l,p,dy,dz),reveal(l,q,dy,dz),reveal(r,q,dy,dz),reveal(r,p,dy,dz),q[2])
    }
    if(i%2===0) {
      const x=l+.42,z=-142.7+.037*x*x
      T([x,3.469,z],[x,3.44,z],.094,'brass',8,.078)
      T([x,3.44,z],[x,3.43,z],.061,'light',8)
      // Recessed gimbal downlights cast the second row of highlights.
      const z2=z+1.984
      for (let k=0;k<9;k++){
        const p=(a,r,h)=>[x+r*Math.sin(a*tau/9),h,z2+r*Math.cos(a*tau/9)]
        Q(p(k,.106,3.569),p(k+1,.106,3.569),p(k+1,.065,3.562),p(k,.065,3.562),'#57330d:2')
        g.tri([x,32.561,z2],[x+.065*Math.sin(k*tau/9),32.561,z2+.065*Math.cos(k*tau/9)],
          [x+.065*Math.sin((k+1)*tau/9),32.561,z2+.065*Math.cos((k+1)*tau/9)],'#ffcc89:5')
      }
    }
  }
  // Low black rubber seals and bronze glass retainers. Kept separate from the
  // moving view through the panes, just like the tinted brow above.
  for(let j=-3;j<=3;j++) {
    const x=j*2.625,z=front(x)
    for(const k of [-1,1]){
      const a=x-.144+.082*k
      Q([a+.124,.797,z+.117],[a+.144,.797,z+.117],[a-.124,3.283,z-.452],[a-.144,3.283,z-.452],'brass')
    }
  }
  // The polished top rail and the black inset shadow below the sill
  // roll round the bridge in the same stations as the windscreen.
  for(let i=-4;i<4;i++) {
    const l=i*2.625,r=l+2.625,a=front(l)+.20,b=front(r)+.20
    for(const [y,h,m] of [[.15,.04,'steel'],[.626,.027,'brass'],[.66,.028,'#ffb56b:5']])
      Q([l,y,a],[r,y,b],[r,y+h,b],[l,y+h,a],m)
    beam(l,a+.047,r,b+.047,.701,.039,.112,'chrome')
  }
  // Inlaid margin boards frame the gloss-finished central walk.
  for(const x of [-3.04,3.04]) {
    B(x,.006,-135.34,.087,.01,12.47,'walnut')
    B(x+.028,.011,-135.34,.012,.006,12.47,'brass')
  }
  // Framed opening from the helm into the forward observation gallery. Its
  // return terminates well before the existing foredeck hatch and stairs.
  const door=-4.53,wallZ=-139.84
  for (const k of [-1,1]) {
    const x=door+k*1.275
    B(x,1.69,wallZ,.653,3.38,.36,'ivory',0,0,0,.05)
    S(x,1.69,wallZ,.653,3.38,.36)
    B(door+k*.96,1.33,wallZ,.092,2.66,.445,'steel')
    B(door+k*1.019,1.33,wallZ+.229,.024,2.66,.03,'brass')
    B(door+k*.918,1.33,wallZ+.2,.037,2.66,.049,'walnut')
    const lamp=x+.025*k
    B(lamp,1.64,wallZ+.205,.147,.662,.09,'brass')
    T([lamp,1.397,wallZ+.286],[lamp,1.883,wallZ+.286],.058,'light',8)
    for(const y of [1.384,1.895]) T([lamp,y-.042,wallZ+.286],[lamp,y+.042,wallZ+.286],.083,'gold',8)
    for(const y of [.16,.215,2.968,3.008]) B(x,y,wallZ+.187,.654,.023,.025,'brass')
    B(x,1.077,wallZ+.202,.117,.193,.061,'steel',0,0,0,.01)
    for(const y of [1.04,1.115]) {
      T([x,y,wallZ+.234],[x,y,wallZ+.256],.028,'brass',7)
      T([x,y,wallZ+.256],[x,y,wallZ+.262],.015,y>1.1?'#8ceab2:5':navy,6)
    }
  }
  B(door,3.054,wallZ,1.9,.652,.353,'ivory')
  B(door,2.884,wallZ+.195,.467,.113,.044,'brass')
  B(door,2.884,wallZ+.223,.444,.089,.022,navy)
  // Arrow and door number 01 inset in the enamel wayfinding plate.
  const mark=(x,y,w,h)=>Q([door+x,2.884+y,wallZ+.236],[door+x+w,2.884+y,wallZ+.236],
    [door+x+w,2.884+y+h,wallZ+.236],[door+x,2.884+y+h,wallZ+.236],'ivory')
  mark(-.167,-.006,.098,.012)
  for(const y of [-1,1]) {
    mark(-.145,.012*y-.005,.025,.01)
    mark(-.132,.025*y-.005,.022,.01)
    mark(.035,.027*y-.004,.042,.008)
  }
  for(const x of [.034,.073,.116])mark(x,-.029,.008,.058)
  mark(.104,.022,.02,.008)
  S(door,3.054,wallZ,1.9,.652,.353)
  B(door,2.672,wallZ,1.979,.112,.44,'steel')
  B(door,2.737,wallZ+.229,2.064,.031,.033,'brass')
  B(door,.014,wallZ,1.83,.024,.435,'steel')
  for(let i=-12;i<=12;i++) {
    const x=door+i*.068
    Q([x-.011,.029,wallZ-.18],[x+.011,.029,wallZ-.18],[x+.011,.029,wallZ+.18],[x-.011,.029,wallZ+.18],ink)
  }
  for(const k of [-1,1]) {
    const p=(i,r,d)=>[door+k*(.692+r*Math.cos(i*tau/40)),2.43+r*Math.sin(i*tau/40),wallZ+d]
    for(let i=0;i<10;i++) {
      Q(p(i,.231,.221),p(i+1,.231,.221),p(i+1,.268,.221),p(i,.268,.221),'brass')
      Q(p(i,.231,.221),p(i+1,.231,.221),p(i+1,.231,-.19),p(i,.231,-.19),'steel')
      const c=[door+k*.933,2.655,wallZ+.218]
      const u=p(i,.254,.218),v=p(i+1,.254,.218)
      g.tri([c[0],29+c[1],c[2]],[u[0],29+u[1],u[2]],[v[0],29+v[1],v[2]],'ivory')
    }
  }
  // Three concealed hinge leaves turn into the port doorway. Brushed
  // escutcheon, dog lever and latch are picked out against a dark gasket.
  const jamb=door+.925
  for(const y of [.34,1.375,2.34]){
    B(jamb-.041,y,wallZ+.075,.045,.203,.166,'#423526:2')
    T([jamb-.064,y-.105,wallZ+.142],[jamb-.064,y+.105,wallZ+.142],.026,'brass',6)
  }
  B(jamb-.029,1.068,wallZ+.173,.06,.273,.081,'steel')
  T([jamb-.045,1.131,wallZ+.185],[jamb-.045,1.131,wallZ+.301],.034,'brass',8)
  path([[jamb-.045,1.131,wallZ+.30],[jamb-.094,1.123,wallZ+.314],[jamb-.23,1.102,wallZ+.314]],.022,'chrome',6)
  for (const sign of [-1,1]) {
    const x=door+sign*.86
    B(x,1.269,wallZ+.202,.022,2.431,.028,'rubber')
    B(x-.022*sign,1.268,wallZ+.234,.011,2.43,.025,'chrome')
    const lamp=door+sign*1.3
    for (const dh of [-1,1]) {
      const u=lamp+dh*.064
      B(u,1.64,wallZ+.312,.012,.49,.016,'brass')
      B(u,1.64,wallZ+.321,.004,.46,.004,'#ffd989:5')
    }
  }
  // Carry the port jamb into the wall rather than leaving the door on its own.
  B(-8.26,1.777,wallZ,4.252,3.554,.33,'ivory')
  S(-8.26,1.777,wallZ,4.252,3.554,.33)
  B(-8.26,.397,wallZ+.173,4.252,.792,.055,'walnut')
  B(-8.26,.809,wallZ+.19,4.252,.036,.11,'brass')
  B(-8.26,2.981,wallZ+.184,4.252,.048,.068,'brass')
  B(-8.26,3.055,wallZ+.184,4.252,.046,.068,'#ffb55f:5')
  B(door,3.418,wallZ,3.218,.224,.43,'steel')
  B(door,3.316,wallZ+.029,3.225,.032,.446,'#ffb55f:5')
  // Sliding wing doors and clear side windows.
  for(const s of [-1,1]) {
    for(const [z,d] of [[-139.55,2.9],[-128.5,14.8],[-115.95,5.9]]) {
      B(15.87*s,.475,z,.26,.95,d,'ivory')
      B(15.87*s,3.96,z,.26,.76,d,navy)
      B(15.8*s,.96,z,.37,.093,d,'brass')
      B(15.87*s,3.41,z,.09,.34,d,'glass')
      S(15.87*s,2.17,z,.26,4.34,d)
      for(let j=0;j<=Math.ceil(d/3);j++) B(15.87*s,2.28,z-d/2+d*j/Math.ceil(d/3),.2,2.64,.103,navy)
    }
    for (const z of [-137,-120]) {
      B(15.84*s,3.62,z,.32,1.44,2.2,'pearl')
      B(15.83*s,2.885,z,.36,.09,2.22,'brass')
      for (const k of [-1,1]) B(15.84*s,1.45,z+k*1.067,.34,2.9,.086,'brass')
    }
    const x=13*s
    // Foredeck hatch to port, chart lockers to starboard.
    if(s<0) {
      for(const k of [-1,1]) {
        B(x+k*2.03,2.17,-140.9,1.88,4.34,.26,'ivory')
        S(x+k*2.03,2.17,-140.9,1.88,4.34,.26)
        B(x+k*1.087,1.44,-140.9,.107,2.88,.31,'brass')
        B(x+k*1.43,1.88,-140.713,.114,.70,.113,'light')
      }
      B(x,3.61,-140.9,2.24,1.46,.26,'ivory')
      B(x,2.871,-140.9,2.28,.065,.29,'brass')
      B(x,.012,-140.97,2.12,.024,.32,'steel')
    } else {
      B(x,2.17,-140.9,5.98,4.34,.26,'ivory')
      S(x,2.17,-140.9,5.98,4.34,.26)
      B(x,1.95,-140.75,4.75,2.19,.12,navy)
      for(let j=-2;j<=2;j++) {
        B(x+j*.916,1.93,-140.642,.89,1.98,.104,'oak')
        B(x+j*.916+.32,1.85,-140.522,.045,.308,.144,'brass')
      }
    }
    B(10.48*s,2.17,-141.33,.24,4.34,1.05,navy)
    B(10.48*s,4.49,-141.45,.30,.30,1.15,'pearl')
  }
  // Eleven broad steps down to the open bow.
  for (let i=0;i<11;i++) {
    const h=2-2*i/11, z=-141.21-i*.42
    B(-13,-2+h/2,z,2.34,h,.42,'pearl')
    S(-13,-2+h/2,z,2.34,h,.42)
    B(-13,h-2+.014,z,2.34,.028,.415,'teak')
    B(-13,h-2+.03,z-.177,2.34,.012,.042,'brass')
  }
  for(const x of [-14.14,-11.86]) {
    for (let i=0;i<=10;i+=2) T([x,-2*i/11,-141.21-.42*i],[x,1-2*i/11,-141.21-.42*i],.035,'chrome')
    for (const h of [.48,1]) T([x,h,-141.21],[x,h-1.98,-145.79],h===1?.054:.026,h===1?'teak':'chrome')
  }
  // The binnacle and worktop share a swept outline. Plinth, brass reveals and rolled edges.
  const edge=[[-2.52,-.47],[-2.37,-.64],[2.37,-.64],[2.52,-.47],[2.52,.68],[2.39,.79],[1.01,.585],[.53,.52],[-.53,.52],[-1.01,.585],[-2.39,.79],[-2.52,.68]]
  const lip = (y,k,i) => [edge[i][0]*k,y,-139.27+edge[i][1]*k]
  const rows=[[0,.916,navy],[.064,.916,navy],[.077,.948,'brass'],[.095,.95,light],
    [.118,.954,'brass'],[.647,.954,'#f6dcca:9'],[.667,.959,'#705543:2'],[.682,.966,'chrome'],
    [.707,.989,'brass'],[.729,.993,'#303d4a:9'],[.819,1,'#172639:9'],[.835,.999,'#0f2532:9'],[.842,.998,'chrome'],
    [.85,.997,'brass'],[.857,.995,'#f1b573:5'],[.871,.994,rim]]
  for (let i=0;i<edge.length;i++) {
    const j=(i+1)%edge.length
    for (let k=1;k<rows.length;k++) {
      const [a,b]=rows[k-1], [c,d,m]=rows[k]
      Q(lip(a,b,i),lip(a,b,j),lip(c,d,j),lip(c,d,i),m)
    }
    const v=lip(.871,.994,i), w=lip(.871,.994,j)
    g.tri([0,29.871,-139.27],[v[0],29.871,v[2]],[w[0],29.871,w[2]],navy)
  }
  S(0,.435,-139.19,4.91,.87,1.27)
  // Sight lines to the bow pass over the reduced-height machinery console.
  station=-.182
  B(0,.598,-138.757,.96,.644,.085,'#0e1723:12')
  for(const k of [-1,1]){
    B(.467*k,.58,-138.707,.012,.55,.016,'steel')
    B(.489*k,.596,-138.74,.019,.591,.065,'rubber')
  }
  for (const s of [-1,1]) {
    const x=1.4*s, yaw=-.146*s
    B(x,.57,-138.637,.5,.319,.055,'brass',yaw)
    B(x,.57,-138.601,.465,.285,.038,ink,yaw)
    for(let i=0;i<5;i++) {
      const y=.467+i*.052
      Q([x-.22,y,-138.573-.032*s],[x+.22,y,-138.573+.032*s],
        [x+.22,y+.017,-138.551+.032*s],[x-.22,y+.017,-138.551-.032*s],'steel')
      Q([x-.22,y+.017,-138.551-.032*s],[x+.22,y+.017,-138.551+.032*s],
        [x+.22,y+.025,-138.555+.032*s],[x-.22,y+.025,-138.555-.032*s],'#c89555:9')
    }
    path([[1.75*s,.964,-138.596],[1.75*s,.964,-138.46],[1.795*s,.964,-138.429],
          [2.31*s,.964,-138.354],[2.354*s,.964,-138.391],[2.354*s,.964,-138.49]],.036,'chrome',8)
    for(const a of [1.81,2.299]){
      const z=-138.429+(a-1.795)*.145
      T([a*s,.964,z],[(a+.012)*s,.964,z+.0017],.04,'brass',8)
    }
  }
  // Inclined instrument housing. All markings are drawn directly in its local plane.
  const screen=(u,v,h=0)=>[u,1.081+v*.8+h*.6,-139.207-v*.6+h*.8]
  const rect=(x,y,w,h,m,d=.012) => Q(screen(x-w/2,y-h/2,d),screen(x+w/2,y-h/2,d),screen(x+w/2,y+h/2,d),screen(x-w/2,y+h/2,d),m)
  const trace=(x,y,X,Y,w,m,d=.016) => {
    const k=w/Math.hypot(X-x,Y-y)/2, a=(Y-y)*k,b=(x-X)*k
    Q(screen(x+a,y+b,d),screen(x-a,y-b,d),screen(X-a,Y-b,d),screen(X+a,Y+b,d),m)
  }
  // Tapered control faces and their mounting plates share the panel's rake.
  const escutcheon=(x,y,w,h,d,outer,inner)=>{
    const corner=(i,k)=>screen(x+(i===0||i===3?-1:1)*(w*.5-k*.009),
      y+(i<2?-1:1)*(h*.5-k*.009),.001+(d-.001)*k)
    for(let i=0;i<4;i++){
      const j=(i+1)%4
      Q(corner(i,0),corner(j,0),corner(j,1),corner(i,1),i===2?'#717b7e:2':outer)
    }
    rect(x,y,w-.018,h-.018,inner,d)
  }
  rect(0,.335,4.47,.731,rim,0)
  B(0,1.331,-139.709,4.47,.558,.188,navy)
  B(0,1.625,-139.651,4.47,.033,.124,navy)
  // Match the lowered radar housing and its thin top lip. S omits the station offset.
  S(0,1.331+station,-139.709,4.47,.558,.188)
  S(0,1.625+station,-139.651,4.47,.033,.124)
  for(const s of [-1,1]) {
    const x=s*2.235
    Q(screen(x,-.03),screen(x,.7),[x,1.642,-139.8],[x,1.054,-139.8],navy)
    // Fold the return out to the worktop and cap it with a polished rail.
    const cheek=(q,v)=>screen(s*(2.235+q*(.151-.136*v)),v*.711-.024,.004+.013*q)
    Q(cheek(0,0),cheek(1,0),cheek(1,1),cheek(0,1),'#22394a:9')
    Q(cheek(.06,0),cheek(.14,0),cheek(.14,1),cheek(.06,1),'chrome')
    Q(cheek(1,0),cheek(1,1),[s*2.248,1.641,-139.799],[s*2.389,1.054,-139.799],navy)
    const u=s*1.47
    rect(u,.348,1.265,.665,'#080e18:12',.008)
    // Clip the glass into the black gasket at all four corners.
    rect(u,.348,1.173,.539,'#033342:9',.013)
    for(const side of [-1,1]){
      const a=.348+side*.2695, b=.348+side*.2895
      Q(screen(u-.5865,a,.013),screen(u+.5865,a,.013),
        screen(u+.5665,b,.013),screen(u-.5665,b,.013),'#033342:9')
    }
    // Folded sun hood around the radar, with a recessed rubber reveal.
    for (const side of [-1,1]){
      const a=u+.616*side,b=u+.64*side
      Q(screen(a,.031,.029),screen(a,.668,.029),screen(b,.681,.011),screen(b,.021,.011),'#1a2938:9')
      Q(screen(a,.031,.029),screen(a,.668,.029),screen(a-.012*side,.649,.014),screen(a-.012*side,.048,.014),'rubber')
    }
    Q(screen(u-.643,.676,.008),screen(u+.643,.676,.008),screen(u+.625,.681,.048),screen(u-.625,.681,.048),'steel')
    Q(screen(u-.625,.681,.048),screen(u+.625,.681,.048),screen(u+.604,.65,.016),screen(u-.604,.65,.016),'rubber')
    // Radar sweep, range rings, pips, waypoint vectors and status ladder.
    // Range rings and rotating phosphor sweep are in the optical coating.
    for(let i=0;i<8;i++) trace(u,.348,u+.248*Math.sin(i*tau/8),.348+.248*Math.cos(i*tau/8),.004,'#59a3ad',.017)
    for(let i=0;i<6;i++) {
       rect(u-.43,.509-.05*i,.139-(i%3)*.028,.012,i===1?'light':'#75c4d9',.02)
      rect(u+.396,.245+.04*i,.028+(i%4)*.032,.015,i===3?'orange':'#56ddd6',.02)
      rect(u+.158*Math.sin(i*4+s),.348+.161*Math.cos(i*2.3+s),.019,.016,'aqua',.022)
    }
    // A coastline return, a dotted route and a four-point own-ship marker.
    // The port display is north-up and the starboard repeater is course-up.
    for(let k=0;k<39;k++){
      const a=.45*s+.031*k+(s>0?.13:2.7)
      const d=.179+.014*Math.sin(k*.47)+.01*Math.sin(k*.83)+.009*Math.sin(k*1.39)
      const l=.025+.013*Math.sin(k*.41)+.009*Math.sin(k*.97)
      const xx=Math.cos(a),yy=Math.sin(a)
      trace(u+d*xx,.348+d*yy,u+(d+l)*xx,.348+(d+l)*yy,.005,'#48ebc7:5',.023)
      if(k%4===0) rect(u+(d-.013)*xx,.348+(d-.013)*yy,.009,.006,'#30b99e:5',.024)
    }
    for(let k=0;k<30;k++){
      const xx=Math.sin(k*tau/30),yy=Math.cos(k*tau/30),d=k%5===0?.226:.234
      trace(u+d*xx,.348+d*yy,u+.24*xx,.348+.24*yy,.003,'#84bfc6:5',.024)
    }
    for(let k=0;k<4;k++){
      const a=k*tau/4
      trace(u,.348,u+.024*Math.cos(a),.348+.024*Math.sin(a),.004,'screen',.025)
    }
    rect(u,.348,.012,.012,'light',.026)
    rect(u,.607,1.086,.007,'#8adfda',.022)
    // N-UP / C-UP, abbreviated as on the physical repeaters.
    const mode=s<0?[[0,0],[0,6],[4,0],[4,6]]:[[4,6],[0,6],[0,0],[4,0]]
    for(const glyph of [mode,[[6,3],[8,3]],[[10,6],[10,0],[14,0],[14,6]],[[16,0],[16,6],[20,6],[20,3],[16,3]]]){
      for(let k=1;k<glyph.length;k++){
        const [l,b]=glyph[k-1],[r,t]=glyph[k]
        trace(u-.527+l*.009,.539+b*.008,u-.527+r*.009,.539+t*.008,.008,'#67d6d4:5',.026)
      }
    }
    // A broken bearing line and a hollow waypoint diamond.
    const dx=.127*s,dv=.146, wx=u+dx, wy=.348+dv
    for(let i=1;i<6;i++)trace(u+i*dx/6,.348+i*dv/6,u+(i+.5)*dx/6,.348+(i+.5)*dv/6,.005,'#e7c374:5',.027)
    for(const a of [-1,1])for(const b of [-1,1])
      trace(wx+a*.017,wy,wx,wy+b*.017,.005,'#e7c374:5',.028)

    // Recessed gauges with machined bezels, red sectors and counterweighted needles.
    escutcheon(s*.515,.565,.444,.218,.009,'#38434e:9','#121c25:12')
    for (let j=0;j<2;j++){
      const x=s*(.411+j*.208),y=.565
      const face=(t,r,d)=>screen(x+Math.cos(t)*r,y+Math.sin(t)*r,d)
      const dial=v=>[v[0],29+station+v[1],v[2]]
      for(let k=0;k<18;k++){
        const a=k*tau/18,b=(k+1)*tau/18
        Q(face(a,.094,.009),face(b,.094,.009),face(b,.088,.033),face(a,.088,.033),'#4c5664:2')
        Q(face(a,.088,.033),face(b,.088,.033),face(b,.078,.027),face(a,.078,.027),'brass')
        g.tri(dial(face(a,.078,.027)),dial(face(b,.078,.027)),dial(screen(x,y,.027)),'#242a2d:9')
        const t=a-tau/12,h=b-tau/12,major=k%3===0,r=major?.045:.055
        if(k<12)Q(face(t,.064,.029),face(t,.072,.029),face(h,.072,.029),face(h,.064,.029),
          k<2?'#fc5423:5':'#a69776:9')
        if(k<=12)trace(x+r*Math.cos(t),y+r*Math.sin(t),x+.066*Math.cos(t),y+.066*Math.sin(t),
          major?.009:.005,major?'#ffe0a0:5':'ivory',.031)
      }
      const angle=s+j+1.26,c=Math.cos(angle),p=Math.sin(angle)
      trace(x-.019*c,y-.019*p,x+.056*c,y+.056*p,.010,'#ffb946:5',.034)
      rect(x,y,.021,.021,'brass',.036)
    }
    // Each switch pivots in a dark well. The lamp and ridges move with its cap.
    for(let j=0;j<3;j++){
      const w=.115+.135*j
      escutcheon(s*.54,w,.433,.132,.009,'#27313f:9','#182532:12')
      for(let i=0;i<3;i++){
        const v=s*(.405+.135*i),on=(2*i+j+(s<0?1:0))%4!==0
        const at=(x,y,h=0)=>screen(v+x,w+y,.033+y*(on?-.207:.207)+h)
        const base=(x,y)=>screen(v+x,w+y,.011)
        rect(v,w,.109,.106,'#060b11:12',.010)
        for(const a of [-1,1]){
          Q(base(a*.049,-.049),base(a*.049,.049),at(a*.04,.042),at(a*.04,-.042),'#5c6770:9')
          Q(base(-.049,a*.049),base(.049,a*.049),at(.04,a*.042),at(-.04,a*.042),
            a>0?'#aea088:2':'#343e48:9')
        }
        const strip=(x,y,X,Y,h,m)=>Q(at(x,y,h),at(X,y,h),at(X,Y,h),at(x,Y,h),m)
        strip(-.04,-.042,.04,.042,0,on?'#3a4146:9':'#202a34:12')
        strip(-.028,.002,.028,.033,.001,'#150d09:12')
        strip(-.022,.006,.022,.029,.002,on?(i===2&&j===0?'#ed5316:5':'#ffac31:5'):'#83451e:9')
        strip(-.025,-.026,.025,-.020,.0015,'#b3b6ad:2')
      }
    }
    // Tactile switch bank on horizontal return.
    B(s*1.426,1.059,-138.996,.953,.016,.276,'#132133:12')
    for(let i=0;i<6;i++) {
      const v=s*(1.058+.147*i)
      B(v,1.075,-139.028,.118,.043,.147,ink)
      // Seat each lens in the face of its rocker, including the reversed switches.
      const pitch=i===1||i===4?-.16:.16, c=Math.cos(pitch), t=Math.sin(pitch)
      B(v,1.106,-139.028,.08,.034,.109,i===4?'orange':'steel',0,pitch,0,.009)
      const lens=(x,z)=>[v+x,1.106+.0178*c-z*t,-139.028+.0178*t+z*c]
      Q(lens(-.023,-.034),lens(-.023,-.01),lens(.023,-.01),lens(.023,-.034),
        i===4?'#f91b09:5':i%3===0?'#ffc249:5':'#addeed:5')
      const z=-138.884
      Q([v-.028,1.069,z],[v+.029,1.069,z],[v+.029,1.069,z+.008],[v-.028,1.069,z+.008],'#bfced4:9')
    }
  }
  // Brass retaining bars break up the broad console surfaces.
  for(const s of [-1,1]) {
    const u=s*1.47
    for(const j of [-1,1]){
      rect(u+j*.595,.348,.007,.604,'#66869a:9',.0155)
      rect(u,.348+j*.298,1.195,.009,'#718399:9',.0155)
      for(const k of [-1,1])rect(u+j*.607,.348+k*.302,.012,.012,'chrome',.019)
    }
  }
  for(const s of [-1,1]){
    for(let j=0;j<3;j++)rect(s*(1.85+.059*j),.622,.033,.009,j===1?'#b16b29:5':'#008576:5',.026)
  }
  // Ship's compass in a polished gimballed housing.
  const disk=(x,z,y,r,h,m,n=12,r2=r)=>T([x,y,z],[x,y+h,z],r,m,n,r2)
  disk(0,-139.108,1.054,.245,.085,'brass',16,.209)
  disk(0,-139.108,1.139,.207,.165,'gold',16)
  disk(0,-139.108,1.304,.23,.026,'brass',16)
  disk(0,-139.108,1.33,.194,.017,ink,16)
  for (let i=0;i<16;i++) {
    const a=i*tau/16,x=Math.sin(a),z=Math.cos(a)
    const tick=(d,w)=>[d*x+z*w,1.352,-139.108+d*z-x*w]
    const start=i%4===0?.112:.139
    Q(tick(start,-.006),tick(start,.006),tick(.177,.006),tick(.177,-.006),'ivory')
  }
  B(0,1.365,-139.108,.021,.016,.198,'orange',-.44)
  const arc=[]
  for(let j=0;j<=12;j++)arc.push([.222*Math.cos(j*tau/24),1.32+.211*Math.sin(j*tau/24),-139.108])
  path(arc,.013,'brass',6)
  disk(0,-139.108,1.164,.212,.009,'#ffe297:2',16)
  disk(0,-139.108,1.248,.212,.012,'#803d12:2',16)
  disk(0,-139.108,1.286,.222,.009,'#ffe397:2',16)
  // Wood-rimmed six-spoke wheel, engine order telegraphs and guarded emergency stop.
  T([0,1.007,-138.81],[0,1.007,-138.534],.126,'brass',12,.082)
  T([0,1.007,-138.534],[0,1.007,-138.504],.064,'chrome',16)
  T([0,1.007,-138.504],[0,1.007,-138.496],.047,'brass',16,.041)
  T([0,1.007,-138.496],[0,1.007,-138.491],.022,navy,12)
  const spoke=(a,r)=>[Math.sin(a)*r,1.007+Math.cos(a)*r,-138.582]
  // Hand-turned wheel. Share normals across adjacent segments of the
  // hardwood rim, keeping the gimbal and the six ferrules separate.
  const rimPoint=(i,j)=>{
    const a=i*tau/36,b=j*tau/7,rad=.313+.029*Math.cos(b)
    return [Math.sin(a)*rad,30.007+station+Math.cos(a)*rad,-138.582+.029*Math.sin(b),
      Math.sin(a)*Math.cos(b),Math.cos(a)*Math.cos(b),Math.sin(b)]
  }
  for(let i=0;i<36;i++) {
    for(let j=0;j<7;j++)g.quad(rimPoint(i,j),rimPoint(i+1,j),rimPoint(i+1,j+1),rimPoint(i,j+1),'#8e4523:4')
    if(i%6===0) {
      const a=i*tau/36
      T(spoke(a,.065),spoke(a,.296),.018,'chrome',6,.012)
      T(spoke(a,.262),spoke(a,.305),.022,'gold',6)
      T(spoke(a,.075),spoke(a,.098),.023,'brass',6)
    }
  }
  // Two independent throttle quadrants with flared grips and indexed gates.
  B(.681,1.091,-138.94,.479,.079,.325,'brass',0,0,0,.014)
  for(const x of [.571,.784]) {
    T([x-.079,1.131,-138.94],[x+.079,1.131,-138.94],.123,rim,10)
    T([x,1.18,-138.94],[x,1.4,-139.002],.021,'chrome')
    const grip=d=>[x+d,1.4,-139.002]
    T(grip(-.068),grip(.068),.044,'#fc650c:9',8)
    for(const side of [-1,1]){
      T(grip(side*.068),grip(side*.085),.044,'#ff9320:9',8,.034)
      T(grip(side*.085),grip(side*.088),.016,'#47200c:2',6)
      const track=(u,a,r=.128)=>[x+u*side,1.131+r*Math.cos(a),-138.94+r*Math.sin(a)]
      for(let j=-3;j<3;j++){
        const a=j*tau/12,b=(j+1)*tau/12
        Q(track(.029,a),track(.029,b),track(.074,b),track(.074,a),'chrome')
        if(side<0){
          const d=j===0?.037:.050
          Q(track(d,a-.026,.129),track(d,a+.026,.129),track(.071,a+.026,.129),track(.071,a-.026,.129),
            j===0?'#ff9035:5':ink)
        }
      }
    }
    T([x-.092,1.131,-138.94],[x-.079,1.131,-138.94],.12,'chrome',12)
    T([x-.096,1.131,-138.94],[x-.092,1.131,-138.94],.042,'brass',10)
  }
  B(-1.934,1.083,-138.858,.309,.059,.267,'brass')
  for(let i=0;i<6;i++){
    const x=-2.085+.049*i
    Q([x,1.055,-138.722],[x+.024,1.055,-138.722],
      [x+.048,1.111,-138.722],[x+.024,1.111,-138.722],ink)
  }
  disk(-1.934,-138.858,1.114,.094,.033,'chrome')
  disk(-1.934,-138.858,1.147,.046,.025,'#982218:9',10,.083)
  disk(-1.934,-138.858,1.172,.083,.035,'red',10,.068)
  for(const x of [-2.063,-1.805]){
    B(x,1.185,-138.971,.015,.15,.018,'chrome')
    Q([x,1.116,-138.962],[x,1.116,-138.758],[x,1.13,-138.758],[x,1.13,-138.962],'#c9eeff:2')
  }
  B(-1.934,1.26,-138.971,.269,.018,.023,'chrome')
  for(const x of [-2.061,-1.807]) {
    B(x,1.263,-138.864,.012,.015,.221,'chrome')
    B(x,1.187,-138.749,.012,.158,.013,'chrome')
  }
  B(-1.934,1.263,-138.749,.264,.014,.014,'steel')
  for(const s of [-1,1]){
    for(const x of [.943,1.95,2.139]) {
      B(s*x,1.056,-138.957,.005,.005,.449,'steel')
      for(const z of [-139.104,-138.811]) disk(s*x,z,1.057,.012,.004,'chrome',6)
    }
    B(s*1.48,1.056,-138.819,.937,.005,.007,'steel')
  }
  // Handset and the loop of its black cord below the edge of the worktop.
  B(-.726,.978,-138.675,.143,.211,.11,'rubber')
  B(-.726,.953,-138.592,.096,.203,.065,ink,0,-.16,0,.012)
  B(-.726,1.063,-138.576,.129,.07,.08,rim,0,0,0,.016)
  B(-.726,1.074,-138.533,.063,.014,.008,'aqua')
  for(let j=0;j<5;j++){
    const y=1.037-.023*j
    B(-.726,y,-138.553,.063,.007,.008,'steel')
  }
  for(const x of [-.744,-.713]) for(const y of [.91,.885]) B(x,y,-138.547,.021,.013,.01,'#9fadac:2')
  const flex=[]
  for(let j=0;j<=20;j++)flex.push([-.824+.104*Math.cos(j*Math.PI/20),.87-.375*Math.sin(j*Math.PI/20),-138.602-.006*(j%2)])
  // Both ends terminate in strain relief boots, one in a panel socket.
  flex.push([-.928,.893,-138.623],[-.928,.903,-138.714])
  path(flex,.018,'rubber',5)
  T([-.928,.903,-138.775],[-.928,.903,-138.665],.046,'chrome',8,.039)
  T([-.928,.903,-138.665],[-.928,.903,-138.611],.035,'rubber',6,.023)
  station=0
  // Captain's swivel seat, upholstered in leather with brass piping.
  const cx=1.165, cz=-137.35
  // Bury the bottom cap just below the teak, keeping the upper joint at .061.
  disk(cx,cz,-.002,.44,.063,'chrome',16,.367)
  disk(cx,cz,.061,.191,.40,'chrome',12,.15)
  disk(cx,cz,.093,.201,.051,'brass',12,.183)
  disk(cx,cz,.355,.169,.026,'brass',12,.175)
  for (let i=0;i<10;i++){
    const a=i*tau/10
    disk(cx+.309*Math.cos(a),cz+.309*Math.sin(a),.062,.016,.009,'rubber',6)
  }
  disk(cx,cz,.461,.213,.123,navy)
  B(cx,.59,cz,.822,.134,.726,'steel')
  // Continuous leather rolls. The welt is one course of the side wall,
  // so the brass follows the corners without a second overlapping skin.
  const leather='#182a3c:11'
  const pad=(y,z,w,h,b,seat=false)=>{
    const section=seat
      ? [[-.079,.044,.12,-1],[-.066,.016,.68,-.73],[-.041,0,1,0],[-.034,0,1,0],
         [-.021,0,1,0],[.032,0,1,0],[.065,.014,.68,.73],[.081,.049,.1,1]]
      : [[-.118,.046,.1,-1],[-.104,.015,.68,-.73],[-.069,0,1,0],[-.057,0,1,0],
         [.057,0,1,0],[.069,0,1,0],[.104,.015,.68,.73],[.118,.046,.1,1]]
    const rings=section.map(([d,inset,radial,face])=>{
      const ring=[]
      for(let j=0;j<4;j++)for(let i=0;i<4;i++){
        const a=(j+i/3)*tau/4, u=Math.cos(a), v=Math.sin(a)
        const X=(w-b)*(j===0||j===3?1:-1)+(b-inset)*u
        const Y=(h-b)*(j<2?1:-1)+(b-inset)*v
        // Transform the normal by the inverse transpose of the backrest rake.
        ring.push(seat
          ? [cx+X,29+y+d,z+Y,radial*u,face,radial*v]
          : [cx+X,29+y+Y,z+d+.12*Y,radial*u,radial*v-.12*face,face])
      }
      return ring
    })
    for(let i=0;i<16;i++){
      const j=(i+1)%16
      for(let k=1;k<rings.length;k++){
        const a=rings[k-1], b=rings[k]
        const welt=seat?k===4:k===3||k===5
        g.quad(a[i],a[j],b[j],b[i],welt?'#cc8840:2':leather)
      }
      for(const s of [-1,1]){
        const r=rings[s<0?0:rings.length-1]
        const centre=seat?[cx,29+y+s*.088,z,0,s,0]:[cx,29+y,z+s*.126,0,-.12*s,s]
        g.tri(centre,r[i],r[j],leather)
      }
    }
  }
  // Keep the .764 m stitch row on the shoulder, clear of the sitting surface.
  pad(.702,cz,.424,.3935,.083,true)
  pad(1.051,cz+.343,.407,.406,.095)
  pad(1.567,cz+.405,.337,.14,.078)
  S(cx,.827,cz,.901,1.654,.883)
  for (const s of [-1,1]) {
    const x=cx+s*.438
    B(x,.782,cz+.09,.076,.408,.132,'brass',0,.19)
    B(x,.967,cz-.074,.142,.056,.653,'chrome',0,0,0,.015)
    B(x,1.014,cz-.074,.148,.089,.661,'#182a3c:11',0,0,0,.035)
    T([x,.771,cz+.304],[x,1.397,cz+.384],.017,tan)
    T([x-s*.052,.735,cz+.108],[x+s*.056,.735,cz+.108],.073,'steel',10)
    T([x+s*.056,.735,cz+.108],[x+s*.072,.735,cz+.108],.041,'brass',10)
    for(const side of [-1,1]){
      const X=x+side*.0747
      Q([X,1.015,cz-.366],[X,1.015,cz+.218],
        [X,1.023,cz+.218],[X,1.023,cz-.366],'#cb9344:11')
    }
  }
  // Compass marquetry in the chart room is aligned with the ship's bow.
  const rose=(a,r)=>[Math.sin(a)*r,29.012,-123.32-Math.cos(a)*r]
  for(let i=0;i<48;i++) {
    const a=i*tau/48,b=(i+1)*tau/48
    g.quad(rose(a,2.04),rose(a,2.22),rose(b,2.22),rose(b,2.04),i%3?'walnut':'brass')
    g.quad(rose(a,1.98),rose(a,2.012),rose(b,2.012),rose(b,1.98),'ivory')
    if(i%3===0) {
      const v=rose(a,i%12===0?1.94:i%6===0?1.46:1.1)
      g.tri(rose(a-.19635,.49),v,rose(a,0),navy)
      g.tri(rose(a,0),v,rose(a+.19635,.49),i===0?'coral':'brass')
    }
  }
  // Chart room, aft lift, and secondary navigation stations.
  B(0,2.17,-113.13,32,4.34,.26,'ivory')
  S(0,2.17,-113.13,32,4.34,.26)
  B(0,1.706,-113.346,3.77,3.412,.181,navy)
  B(0,3.24,-113.459,3.40,.038,.091,'light')
  for(const s of [-1,1]) {
    B(.688*s,1.486,-113.462,1.35,2.972,.073,'steel')
    B(1.42*s,1.522,-113.478,.082,3.044,.134,'brass')
    B(1.678*s,1.302,-113.482,.221,.485,.127,ink)
    B(1.678*s,1.375,-113.551,.068,.068,.021,'aqua')
    B(8.88*s,.202,-113.33,13.92,.4,.18,navy)
    B(8.88*s,2.181,-113.331,13.92,3.553,.183,'walnut')
    for(let j=0;j<6;j++) B((2.54+j*2.263)*s,2.181,-113.449,.037,3.53,.066,'brass')
    // Wall-mounted blueprints, shelf lighting and a pale stone service counter.
    B(8.71*s,2.181,-113.483,7.88,2.366,.086,navy)
    B(8.71*s,2.181,-113.532,7.69,2.192,.032,'#1c4d5e')
    B(8.71*s,3.436,-113.612,7.69,.049,.272,'light')
    for(let j=0;j<4;j++) {
      const y=1.59+.297*j
      B(8.71*s,y,-113.556,6.2-j*.945,.18,.019,j===0?'teal':'#a3c4c7')
      B(8.71*s,y+.025,-113.572,5.47-j*.94,.044,.019,navy)
    }
    B(8.71*s,.455,-113.781,8.29,.91,.806,'ivory')
    B(8.71*s,.948,-113.781,8.43,.076,.91,'stone')
    S(8.71*s,.493,-113.781,8.43,.986,.91)
    // Brass-capped arches define an open passage down the center.
    for(const x of [3.61*s,12.83*s]) {
      B(x,2.17,-128.6,.54,4.34,.686,'ivory')
      B(x,2.171,-128.975,.31,4.338,.079,navy)
      B(x,2.151,-129.028,.069,2.222,.051,'light')
      B(x,.263,-128.6,.574,.526,.755,'brass')
      S(x,2.17,-128.6,.54,4.34,.686)
    }
    B(8.22*s,4.002,-128.6,9.74,.676,.69,navy)
    B(8.22*s,3.664,-128.6,9.74,.038,.55,'brass')
    // The paired chart tables carry inset sea charts with triangulated island contours.
    const x=s<0?-10.25:6.65,z=-121.9
    B(x,.43,z,4.17,.86,1.81,navy)
    B(x,.849,z,4.51,.134,2.3,'brass')
    B(x,.947,z,4.451,.094,2.224,'walnut')
    B(x,.999,z,4.073,.019,1.859,'#749ba3')
    S(x,.501,z,4.451,1.002,2.224)
    for(let j=-3;j<=3;j++) Q([x+j*.5-.004,1.011,z-.925],[x+j*.5+.004,1.011,z-.925],[x+j*.5+.004,1.011,z+.925],[x+j*.5-.004,1.011,z+.925],'ivory')
    for(let j=-1;j<=1;j++) Q([x-2.025,1.011,z+j*.5-.004],[x+2.025,1.011,z+j*.5-.004],[x+2.025,1.011,z+j*.5+.004],[x-2.025,1.011,z+j*.5+.004],'ivory')
    for(let j=0;j<3;j++) {
      const u=x-1.17+j*1.147,v=z+.32*Math.cos(j*3),r=.295+j*.03
      for(let k=0;k<7;k++) {
        const p=i=>[u+r*Math.sin(i*tau/7)*(1+.37*Math.sin(i*tau*2/7)),30.019,v+r*.89*Math.cos(i*tau/7)]
        g.tri([u,30.019,v],p(k),p(k+1),'#d3cb96')
      }
    }
    // Wing repeaters and raised navigation displays.
    const w=9.18*s
    B(w,.495,-136.6,4.3,.99,1.15,'ivory')
    B(w,1.012,-136.6,4.46,.145,1.27,navy)
    B(w,.212,-135.994,4.3,.05,.088,'brass')
    S(w,.55,-136.6,4.46,1.1,1.27)
    for (let j=-1;j<=1;j++) {
      const X=w+j*1.319
      B(X,1.375,-136.746,1.213,.655,.151,ink,0,-.28)
      B(X,1.411,-136.648,1.088,.523,.061,'#0c5a6b',0,-.28)
      for (let k=0;k<4;k++){
        const u=X-.367+.231*k,h=.102+.041*((j+k+2)%4)
        const point=(dx,dy)=>[u+dx,1.408+dy*.961,-136.606-dy*.276]
        Q(point(-.054,-h/2),point(.054,-h/2),point(.054,h/2),point(-.054,h/2),k===2?'#eb940c:5':'#57dbc5:5')
      }
    }
    for (const X of [3.08,11.955]) {
      B(X*s,4.268,-123.75,.384,.127,18.88,navy)
      B(X*s,4.19,-123.75,.152,.042,18.65,'light')
    }
    B(14.62*s,4.27,-127,.146,.096,26.5,'brass')
  }
}

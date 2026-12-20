import {palm} from './plantings.js'
// The promenade runs between the pool's glass wall and the cabanas.
// All furnishings stand on the main deck at y = 44.
const PI = Math.PI
const TAU = PI * 2
const sin = Math.sin
const cos = Math.cos
// Leave the three starboard panes abreast of the pool breach free to move.
function rail(g, side, from, to, n, loose=false) {
  const x = side * 27.55, mid=(from+to)/2, length=to-from
  if(loose) g.tag(17)
  g.box(x,44.065,mid,.24,.13,length,'pearl')
  g.box(x,44.18,mid,.09,.10,length,'glass')
  g.box(x,44.88,mid,.042,.035,length,'chrome')
  g.box(x,44.48,mid,.035,.026,length,'chrome')
  g.tube([x,45.12,from],[x,45.12,to],.064,'chrome',10)
  g.box(x-side*.025,45.037,mid,.076,.046,length,'brass')
  for (let i=0;i<=n;i++) {
    const z = from+length*i/n
    if(!loose || (i>0 && i<n)) g.box(x,44.61,z,.084,1.01,.078,'steel')
    // A thin blue edge suggests the glazed panels without hiding the ocean.
    if(i<n) {
      const a = z+.05, b = z+length/n-.05
      g.quad([x,44.24,a],[x,44.24,b],[x,44.28,b],[x,44.37,a],'glass')
    }
  }
  if (loose) g.tag(0)
  else g.solid(x,44.56,mid,.2,1.12,length)
}

// Sections share vertices, including the four high-visibility tape bands.
function ring(g,side,z,loose=false) {
  const x=side*27.32, y=44.69
  const section=(i,j)=>{
    const a=TAU*i/20, b=TAU*j/6, r=.366+.098*cos(b)
    return [x+.098*sin(b),y+r*cos(a),z+r*sin(a),sin(b),cos(b)*cos(a),cos(b)*sin(a)]
  }
  if(loose) g.tag(27)
  for(let i=0;i<20;i++) {
    const mat = i%5===2 ? 'white' : 'orange'
    for(let j=0;j<6;j++)
      g.quad(section(i,j),section(i+1,j),section(i+1,j+1),section(i,j+1),mat)
  }
  for (let j=0;j<4;j++) {
    const rope=[]
    for(let k=0;k<=4;k++) {
      const a = j*PI/2+PI/4+k*PI/8
      const r = .451+.059*sin(k*PI/4)
      rope.push([x-side*.035,y+r*cos(a),z+r*sin(a)])
    }
    for(let k=0;k<4;k++) {
      const a=rope[k], b=rope[k+1]
      const c=[a[0]-side*.014,a[1]+.014,a[2]+.01]
      const d=[b[0]-side*.014,b[1]+.014,b[2]+.01]
      g.quad(a,b,d,c,'ivory')
    }
  }
  g.box(x+side*.115,45.044,z,.25,.064,.093,'steel')
  if(loose) g.tag(0)
}

// Low windbreak between the promenade and the outer sun terrace. The opening
// at its aft end is aligned with the escape path of the pool's breakaway bay.
function windbreak(g) {
  const x=17.55, start=-24.42, end=-14.82, center=(start+end)*.5
  const rail=(y,r,m,n)=>g.tube([x,y,start],[x,y,end],r,m,n)
  g.solid(x,44.56,center,.17,1.12,end-start)
  // Carry the sill under the full feet of the two terminal stanchions.
  g.box(x,44.048,center,.28,.096,end-start+.22,'pearl')
  g.box(x,44.107,center,.125,.034,end-start+.195,'steel')
  g.box(x-.069,44.107,center,.021,.027,end-start+.195,'brass')
  rail(45.137,.068,'chrome',16)
  rail(45.048,.021,'brass',8)
  for(let j=0;j<=5;j++) {
    const z=start+(end-start)*j/5
    const seg=j<2?5:8
    g.tube([x,44.135,z],[x,45.064,z],.046,'steel',seg,.042)
    g.tube([x,44.12,z],[x,44.174,z],.096,'chrome',seg,.077)
    g.tube([x,44.985,z],[x,45.088,z],.047,'chrome',seg,.061)
    g.tube([x,45.137,z-.021],[x,45.137,z+.021],.073,'steel',12)
    if(j<5){
      const a=z+.06,b=z+1.86
      for(const y of [44.187,44.968]){
        g.quad([x,y,a],[x,y,b],[x,y+.013,b],[x,y+.013,a],'glass')
        g.quad([x-.008,y+.013,a],[x-.008,y+.013,b],[x+.006,y+.013,b],[x+.006,y+.013,a],'chrome')
      }
      for(const t of [a,b]) {
        const s=t===a?a:b-.013
        g.quad([x,44.2,s],[x,44.2,s+.013],[x,44.968,s+.013],[x,44.968,s],'glass')
        for(const y of [44.304,44.855]) {
          g.box(x-.031,y,t,.067,.055,.154,'steel')
          if(j<3) continue
          g.tube([x-.063,y,t],[x-.085,y,t],.036,'rubber',6)
          g.tube([x-.085,y,t],[x-.099,y,t],.028,'chrome',6)
        }
      }
    }
  }
  // A molded buoy with four retroreflective bands and four bights of rope.
  // The grab line is an independent small-section torus, not a flat decal.
  const cx=x-.304, cy=44.613, cz=-16.42
  // Two shallow shoulders on each reflective tape show the joint where
  // it wraps the moulded shell. Rope runs through four leather retainers.
  function section(i,j,tape) {
    const a=TAU*i/40, b=TAU*j/10
    const w=tape?.108:.104
    const r=.376+w*cos(b)
    return [cx+w*sin(b),cy+r*cos(a),cz+r*sin(a),sin(b),cos(b)*cos(a),cos(b)*sin(a)]
  }
  for(let i=0;i<40;i++){
    const tape=i%10>=4&&i%10<=5
    for(let j=0;j<10;j++) {
      const m=tape?'#fffcde:9':j===0?'#da3905:9':'#ff5808:9'
      g.quad(section(i,j,tape),section(i+1,j,tape),section(i+1,j+1,tape),section(i,j+1,tape),m)
      if(i%10===4||i%10===6){
        const edge=(k,t)=>section(i,k,t).slice(0,3)
        const t=i%10===4
        g.quad(edge(j,t),edge(j+1,t),edge(j+1,!t),edge(j,!t),'#cbac89:9')
      }
    }
  }
  function cord(i,j){
    const a=TAU*i/40+PI*.25, b=TAU*j/5
    const gap=sin(PI*(i%10)/10)
    const r=.478+.061*gap+.0115*cos(b)
    return [cx-.013-.035*gap+.0115*sin(b),cy+r*cos(a)-.021*gap,cz+r*sin(a),sin(b),cos(b)*cos(a),cos(b)*sin(a)]
  }
  for(let i=0;i<40;i++)for(let j=0;j<5;j++){
    const tone=(i*2+j)%5
    g.quad(cord(i,j),cord(i+1,j),cord(i+1,j+1),cord(i,j+1),tone===2?'#c1a576:10':tone===0?'#fffbed:10':'#e2d3b6:10')
  }
  for(let j=0;j<4;j++){
    const a=j*PI*.5+PI*.25
    const loop=(t,b)=>[cx-.011+.027*sin(t),cy+(.48+.027*cos(t))*cos(a+b),cz+(.48+.027*cos(t))*sin(a+b)]
    for(let k=0;k<6;k++){
      const l=TAU*k/6,r=l+TAU/6
      g.quad(loop(l,-.039),loop(r,-.039),loop(r,.039),loop(l,.039),'#f07016:9')
    }
  }
  // A pair of rail-mounted J hooks cradle the inside of the ring.
  // Rubber sleeves carry its weight, leaving the grab line free above.
  for(const z of [cz-.165,cz+.165]){
    g.tube([x,45.137,z-.036],[x,45.137,z+.036],.079,'steel',10)
    const p=(d,y)=>[cx+d,y,z]
    g.line([p(.254,45.112),p(.15,45.112),p(.125,45.087),
            p(.125,44.831),p(.098,44.804),p(-.098,44.804),
            p(-.125,44.831),p(-.125,44.934)],.017,'chrome',7)
    g.tube(p(-.052,44.804),p(.052,44.804),.027,'rubber',8)
    g.tube(p(-.125,44.913),p(-.125,44.94),.021,'brass',7)
  }
}

// A pleated panel gathered around each corner post. Narrow waist bands
// leave all four sides open and keep clear sightlines through the pavilion.
function drape(g,x,z,side,end) {
  const section=[[44.345,.483,.07],[44.67,.323,.135],[45.19,.083,.061],[45.68,.344,.095],[46.71,.725,.02]]
  function fold(i,j) {
    const [y,w,d]=section[i],t=j/5
    const a=(j%2-.5)*.086*(.47+w)
    const curve=.048*sin(PI*t+i*.73)
    // The pleats start on the cross beam, then gather around the post.
    const reach=i===4?.018-.86*a:t*w*.69+.04-a+curve
    return [x-side*(t*w*.85+.046+a+d),y+(i===0?.023*cos(j*2.46):0),z-end*reach]
  }
  for(let i=0;i<4;i++) for(let j=0;j<5;j++){
    const m=j===4?'#f6d7ad:10':j%2?'#e8d6bd:10':'#fff8ea:10'
    g.quad(fold(i,j),fold(i,j+1),fold(i+1,j+1),fold(i+1,j),m)
  }
  // A loop of grosgrain gathers the pleats to the post. A pair of
  // short tails fan out below the knot, with a narrow satin reverse.
  const b=(a,h)=>[x-side*(.092+.187*cos(a)),45.19+h+.016*sin(a),z-end*(.061+.135*sin(a))]
  for(let j=0;j<8;j++){
    const a=j*PI*.25,c=a+.25*PI
    g.quad(b(a,-.027),b(c,-.027),b(c,.027),b(a,.027),'#d0a76d:10')
  }
  for(const k of [-1,1]){
    const tip=b(.81,-.188-.036*k)
    tip[0]-=side*(.026+.038*k)
    tip[2]-=end*(.04-.045*k)
    const f=[tip[0]+.03*side,tip[1]-.014,tip[2]-.024*end]
    g.quad(b(.68,.013),b(.963,.013),f,tip,k===1?'#e7b66c:10':'#a9733d:10')
  }
}

// Sewn envelope, rounded shoulders and a narrow contrasting welt. The face
// is lofted independently of the leaning edge, so cushions keep their volume.
function cushion(g,x,z,side,lean,material,embroidery) {
  const shape=[[-.84,-1],[0,-.927],[.86,-1],[1,-.827],[.939,0],[1,.832],[.836,1],[0,.927],[-.86,1],[-1,.835],[-.94,0],[-1,-.825]]
  function at(i,d,scale) {
    const e=shape[i%12], a=e[0]*.323*scale, b=e[1]*.266*scale
    const w=a*cos(lean)-b*sin(lean),h=a*sin(lean)+b*cos(lean)
    const loft=d>.1?.41:.92
    return [x+side*(h*.32-d),45.05+h+.14*d,z+w,-side*(1.17-loft),h*loft*3.5+.17,w*loft*3.2]
  }
  const center=[x-side*.205,45.077,z,-side,.22,0]
  for(let i=0;i<12;i++){
    const a=at(i,0,1),b=at(i+1,0,1),c=at(i+1,.019,1.007),d=at(i,.019,1.007)
    const e=at(i,.126,.845),f=at(i+1,.126,.845)
    g.quad(a,b,c,d,material==='fabric'?'#d78951:10':'#fee9cd:10')
    g.quad(d,c,f,e,material)
    // The centre pillow has a woven four-point rose. Divide the actual
    // curved front into coloured patches so the motif cannot flicker.
    if(embroidery){
      const stitch=(pt,j)=>{
        const weight=j%3===1?.775:.224
        return pt.map((v,k)=>center[k]+weight*(v-center[k]))
      }
      const u=stitch(e,i),v=stitch(f,i+1)
      g.quad(e,f,v,u,material)
      g.tri(u,v,center,i%3===1?embroidery:'#cb914e:10')
    }else g.tri(e,f,center,material)
    g.tri(a,b,[x+side*.105,45.04,z],material)
  }
}
function cabana(g,side,z,accent) {
  const x=side*24
  const p=(i,j,y)=>[x+side*i,y,z+j]
  g.box(x,44.136,z,3.34,.272,3.94,'walnut')
  g.box(x,44.302,z,3.44,.066,4.03,'teak')
  for(const v of [-1,1]){
    const t=(i,d,h)=>p(i,d,44+h)
    g.quad(t(v*1.674,-1.97,.188),t(v*1.674,1.97,.188),t(v*1.674,1.97,.215),t(v*1.674,-1.97,.215),'brass')
    g.quad(t(-1.674,v*1.974,.188),t(1.674,v*1.974,.188),t(1.674,v*1.974,.215),t(-1.674,v*1.974,.215),'brass')
  }
  g.solid(x,44.165,z,3.4,.33,4)
  for(let i=-1;i<=1;i+=2) for(let j=-1;j<=1;j+=2) {
    const px=x+side*i*1.55,pz=z+j*1.83
    g.box(px,45.52,pz,.115,2.43,.115,'oak')
    g.solid(px,45.52,pz,.14,2.43,.14)
    g.box(px,44.405,pz,.135,.14,.135,'brass')
    g.box(px,46.572,pz,.134,.115,.134,'brass')
    drape(g,px,pz,side*i,j)
  }
  for(let s=-1;s<=1;s+=2) {
    g.box(x+side*s*1.56,46.725,z,.168,.186,3.86,'walnut')
    g.box(x,46.725,z+s*1.84,3.26,.186,.16,'walnut')
    // Soft valance and stitched edge, with canvas tensioned over each hip.
    for(const hip of [true,false]){
      const seg=hip?(side>0?8:6):(side>0?6:4)
      function edge(i,h){
        const t=2*i/seg-1, sag=1-t*t, wave=.014*sag*cos(12*t+z)
        const y=46.846-.109*sag+h
        return hip?p(s*(1.85+wave),t*2.14,y):p(t*1.85,s*(2.14+wave),y)
      }
      for(let j=0;j<seg;j++){
        const a=edge(j,0),b=edge(j+1,0),m=j%2?'#ffefd3:10':'#f6dec0:10'
        if(hip)g.quad(a,b,p(0,((j+1)*2/seg-1)*.36,47.51),p(0,(j*2/seg-1)*.36,47.51),m)
        else g.tri(a,b,p(0,.36*s,47.51),m)
        g.quad(a,b,edge(j+1,-.143),edge(j,-.143),'#ffead2:10')
        g.quad(edge(j,-.143),edge(j+1,-.143),edge(j+1,-.164),edge(j,-.164),accent)
      }
    }
  }
  g.solid(x,46.77,z,3.65,.19,4.23)
  const bx=x+side*.38
  g.box(bx,44.468,z,2.07,.255,2.72,'walnut')
  // Slatted timber reveals at the toe of the daybed and a folded runner.
  const fabric=side===1?'#fff2d9:10':'#fff8e3:10'
  for(const d of [-1,1]){
    const a=d<0?-1.401:1.401
    g.quad([bx-side*.862,44.795,z+a],[bx-side*.512,44.795,z+a],[bx-side*.512,44.521,z+a],[bx-side*.862,44.54,z+a],fabric)
  }
  for(const [l,r,m] of [[-.862,-.807,fabric],[-.807,-.778,accent],[-.778,-.595,fabric],[-.595,-.565,accent],[-.565,-.512,fabric]]){
    const t=(d,v)=>[bx+side*d,44.795,z+v]
    g.quad(t(l,-1.401),t(r,-1.401),t(r,1.401),t(l,1.401),m)
  }
  const front=bx-side*1.037
  for(let k=0;k<5;k++){
    const y=44.365+.044*k
    g.quad([front,y,z-1.36],[front,y,z+1.36],[front,y+.034,z+1.36],[front,y+.034,z-1.36],k%2?'#bb7747:4':'#9a5a31:4')
  }
  g.box(bx,44.638,z,2.13,.119,2.79,'fabric')
  g.box(bx,44.741,z,2.11,.091,2.77,accent)
  g.box(x+side*1.26,45.01,z,.245,.73,2.76,'fabric',0,0,-side*.16)
  g.solid(bx,44.56,z,2.12,.45,2.78)
  for(let k=-1;k<=1;k++) {
    cushion(g,x+side*.991,z+k*.719,side,.198*k-.08+.12*sin(z+k*8.4),k===0?'fabric':accent,k===0?accent:null)
  }
}

// Rolled cotton laid across a folded towel. Contrasting terry bands and
// piping wrap the roll, with the inner coil visible from both ends.
function towelRoll(g,x,z,tint) {
  const band=[-.285,-.218,-.14,.14,.218,.285]
  function rim(i,d,r,flat=false) {
    const a=(i+.5)*TAU/9
    return flat?[x+r*cos(a),44.579+r*sin(a),z+d]:[x+r*cos(a),44.579+r*sin(a),z+d,cos(a),sin(a),0]
  }
  for(let i=0;i<9;i++) {
    for(let j=0;j<5;j++) {
      const a=band[j], b=band[j+1]
      g.quad(rim(i,a,.102),rim(i+1,a,.102),rim(i+1,b,.102),rim(i,b,.102),j%2?tint:'#fff9ee:10')
    }
    for(const d of [-.285,.285]) {
      g.quad(rim(i,d,.102,true),rim(i+1,d,.102,true),rim(i+1,d,.072,true),rim(i,d,.072,true),'fabric')
      g.tri(rim(i,d,.072,true),rim(i+1,d,.072,true),[x,44.579,z+d*.966],tint)
    }
  }
}

// A two-piece reclining chaise with teak runners and a striped towel.
function lounger(g,x,z,side,towel) {
  const at=d=>x+d*side
  for(let k=-1;k<=1;k+=2) {
    // A cut-out hardwood base. The tapered foot is integral to each runner.
    const a=z+k*.365
    const cross=[[-.992,0],[-.84,0],[-.771,.15],[.771,.15],[.84,0],[.992,0],[.92,.212],[-.92,.212]]
    const vert=(i,f)=>[x+cross[i][0],44+cross[i][1],a+.043*f]
    for(const f of [-1,1]){
      for(const [l,r,u,v] of [[0,1,2,7],[2,3,6,7],[3,4,5,6]]){
        g.quad(vert(l,f),vert(r,f),vert(u,f),vert(v,f),f===k?'#a66135:4':'walnut')
      }
    }
    // The rail above closes the top face.
    for(let i=0;i<8;i++)if(i!==6){
      const j=(i+1)%8
      g.quad(vert(i,-1),vert(i,1),vert(j,1),vert(j,-1),'walnut')
    }
    g.box(x,44.254,z+k*.365,2.07,.084,.108,'teak')
    g.box(at(.83),44.484,z+k*.323,.062,.424,.056,'brass',0,0,.23*side)
  }
  g.box(at(-.355),44.371,z,1.405,.15,.807,'fabric')
  g.box(at(.693),44.662,z,.87,.156,.807,'fabric',0,0,.67*side)
  g.box(at(.83),44.938,z,.212,.112,.716,'#f7f4f0:10',0,0,.67*side)
  g.solid(x,44.215,z,2.05,.43,.8)
  g.solid(at(.85),44.66,z,.45,.45,.8)
  if(towel) {
    towel=towel==='aqua'?'#1fbac5:10':z< -21||z>20?'#f66339:10':'#0e92a1:10'
    towelRoll(g,at(-.386),z,towel)
    g.box(at(-.43),44.462,z,.69,.032,.686,towel)
    for(let d=-1;d<=1;d+=2){
      const t=(u,v)=>[at(-.43+d*.227+u),44.479,z+v]
      g.quad(t(-.034,-.344),t(.034,-.344),t(.034,.344),t(-.034,.344),'white')
    }
  }
}

// This chaise and its towel leave separately with the wave. Their local
// origins also appear in odBreach, keeping both rotations on the object.
function waveChaise(g) {
  const x=14.75,z=-10.5,yaw=.26,c=cos(yaw),s=sin(yaw)
  const at=(u,h,w)=>[x+u*c+w*s,44+h,z+w*c-u*s]
  const beam=(u,h,w,l,d,b,m,r=0)=>g.box(...at(u,h,w),l,d,b,m,yaw,0,r)
  const linen='#fff3df:10', seam='#cfac82:10', terry='#fffdf4:10', blue='#099aa9:10'
  g.tag(16)
  for(const k of [-1,1]){
    const w=k*.363
    // Swept wooden runners with a non-marking sole under each brass shoe.
    for(const foot of [-1,1]){
      const u=.034+foot*.797
      beam(u,.101,w,.095,.20,.071,'teak',-.39*foot)
      beam(u-.029*foot,.037,w,.121,.041,.084,'brass')
      beam(u-.029*foot,.008,w,.112,.016,.078,'rubber')
    }
    beam(.026,.17,w,1.941,.056,.086,'walnut')
    beam(.026,.198,w,1.992,.014,.105,'brass')
    beam(.026,.234,w,2.045,.08,.108,'oak')
    beam(-.675,.529,w,.847,.048,.061,'teak',-.67)
    beam(-.77,.449,w,.072,.463,.05,'brass',.35)
    g.tube(at(-.344,.303,w),at(-.344,.303,k*.444),.071,'brass',10)
    g.tube(at(-.344,.303,k*.444),at(-.344,.303,k*.455),.037,'chrome',8)
    beam(-.344,.303,k*.458,.041,.008,.008,'navy',-.49)
  }
  // The first wave exposes the slatted underside. Both sets of slats
  // join their side rails and move with the chair, below the loose towel.
  for(let i=0;i<8;i++)beam(-.248+i*.168,.263,0,.094,.032,.68,'teak')
  for(const t of [-.29,-.095,.095,.29]){
    beam(-.757+t*cos(.67),.571-t*sin(.67),0,.096,.026,.70,'teak',-.67)
  }
  // Narrow drop leaf and folding scissor support. A brass liner keeps
  // the pair of recessed cup holders from staining the teak.
  const tray=-.619
  beam(.116,.462,tray,.586,.047,.357,'teak')
  beam(.116,.439,tray,.591,.013,.362,'brass')
  for(let j=0;j<4;j++){
    const a=-.168+.143*j
    const t=(d,w)=>at(a+d,.4861,tray+w)
    g.quad(t(0,-.171),t(.137,-.171),t(.137,.171),t(0,.171),j%2?'oak':'teak')
  }
  for(const u of [-.093,.328]){
    g.tube(at(u,.17,-.363),at(u,.441,-.692),.018,'chrome',6)
    g.tube(at(u,.201,-.374),at(u,.451,-.458),.023,'chrome',6)
    beam(u,.403,-.442,.06,.064,.035,'brass')
  }
  for(const u of [-.026,.252]){
    const point=(i,r,h)=>at(u+r*cos(i*TAU/14),h,tray+r*sin(i*TAU/14))
    for(let i=0;i<14;i++){
      g.quad(point(i,.069,.489),point(i+1,.069,.489),point(i+1,.057,.493),point(i,.057,.493),'brass')
      g.tri(point(i,.057,.493),point(i+1,.057,.493),at(u,.489,tray),'#362315:0')
    }
  }
  // Separate upper and lower welts round over the linen face of each pad.
  function pad(u,h,angle,a,b,d,trim) {
    const ca=cos(angle),sa=sin(angle)
    function p(l,v,w,n,t,r) {
      const j=n*ca-t*sa
      return [...at(u+l*ca-v*sa,h+l*sa+v*ca,w),j*c+r*s,n*sa+t*ca,r*c-j*s]
    }
    let prior
    for(const [inset,y,rot,tint] of [[.028,-.99,-1.31,linen],[.007,-.72,-.6,linen],
      [0,-.42,-.18,linen],[0,.34,.15,linen],[-.003,.42,.08,trim],[0,.56,.39,trim],
      [.012,.84,.91,linen],[.036,.98,1.42,linen]]){
      const row=[]
      for(let j=0;j<12;j++){
        const k=Math.floor(j/3),q=PI*.5*(k+(j%3)*.5)
        const n=cos(q),r=sin(q),radius=.052-inset
        row.push(p((k===0||k===3?1:-1)*(a-.052)+radius*n,d*y,
          (k<2?1:-1)*(b-.052)+radius*r,n*cos(rot),sin(rot),r*cos(rot)))
      }
      for(let j=0;j<12;j++){
        const i=(j+1)%12
        if(prior)g.quad(prior[j],prior[i],row[i],row[j],tint)
        else g.tri(row[j],row[i],p(0,-d,0,0,-1,0),linen)
      }
      prior=row
    }
    for(let j=0;j<12;j++)g.tri(prior[j],prior[(j+1)%12],p(.018,d+.009,0,0,1,0),linen)
  }
  pad(.342,.359,0,.70,.418,.081,seam)
  pad(-.697,.647,-.67,.45,.419,.088,seam)
  pad(-.829,.945,-.67,.129,.368,.055,blue)
  // Coral bolster with two woven ivory stripes on each end. A roll is
  // sheared very slightly across its axle so it settles into the cushion.
  const rings=[[-.352,.088],[-.344,.118],[-.29,.129],[-.278,.13],[-.247,.133],[-.215,.134],[.215,.134],[.247,.133],[.278,.13],[.29,.129],[.344,.118],[.352,.088]]
  const bolster=(j,k)=>{
    const [w,r]=rings[j],a=k*TAU/12
    const nx=cos(a),ny=sin(a),x=-.258+w*.024+r*nx,h=.574+w*.006+r*ny
    const tilt=j===0?-.705:j===rings.length-1?.705:0
    return [...at(x,h,w),c*nx+tilt*s,ny,-s*nx+tilt*c]
  }
  for(let k=0;k<12;k++){
    for(let j=0;j<rings.length-1;j++){
      const m=j===2||j===4||j===6||j===8?terry:j===0||j===10?'#d73e28:10':'#ff5937:10'
      g.quad(bolster(j,k),bolster(j,k+1),bolster(j+1,k+1),bolster(j+1,k),m)
    }
    for(const j of [0,rings.length-1]){
      const w=rings[j][0]
      g.tri(bolster(j,k),bolster(j,k+1),at(-.258+w*.024,.574+w*.006,w),'#ec4a2b:10')
    }
  }
  g.tag(28)
  // Soft folded cotton is long enough to drape over the edge of the chair.
  const bands=[[-.345,terry],[-.274,blue],[-.2,terry],[.2,blue],[.274,terry],[.345,terry]]
  const bend=[[-.447,.374],[-.435,.436],[-.406,.462],[.0,.476],[.324,.467]]
  const sheet=(u,j)=>at(.4+u,bend[j][1]+.006*sin(23*u+j),bend[j][0])
  for(let i=0;i<bands.length-1;i++)for(let j=0;j<bend.length-1;j++){
    const a=bands[i][0],b=bands[i+1][0]
    g.quad(sheet(a,j),sheet(b,j),sheet(b,j+1),sheet(a,j+1),bands[i][1])
  }
  const edge=[-.306,-.294,-.264,-.241,-.16,.16,.241,.264,.294,.306]
  const point=(a,r,w,cap=0)=>{
    const l=cos(a),v=sin(a)
    const normal=cap?[cap*s,0,cap*c]:[c*l,v,-s*l]
    return [...at(.404+l*r,.578+v*r,w),...normal]
  }
  for(let i=0;i<16;i++){
    const a=i*TAU/16,b=(i+1)*TAU/16
    for(let j=0;j<edge.length-1;j++){
      const v=edge[j],w=edge[j+1],r=.104
      g.quad(point(a,r,v),point(b,r,v),point(b,r,w),point(a,r,w),j===3||j===5?blue:j===1||j===7?'#69d7ce:10':terry)
    }
    for(const k of [-1,1]){
      const w=.306*k
      g.tri(point(a,.104,w,k),point(b,.104,w,k),point(0,0,w,k),'#e6ddc6:10')
    }
  }
  // Readable spiral on the end facing the walkway.
  for(let j=0;j<40;j++){
    const t=j*PI*.145,q=(j+1)*PI*.145
    const coil=(a,d)=>point(a,.009+a*.0048+d,-.308,-1)
    g.quad(coil(t,0),coil(t,.006),coil(q,.006),coil(q,0),blue)
  }
  g.tag(0)
}

// The pool bar sails hang from short corner strops. Separate stainless
// stays brace the exposed mastheads above the curved hems. Coordinates
// here are the bar's mast centres, including the raised terrace.
function sailStays(g){
  const head=(x,y,z)=>{
    const h=y+.72+.145, r=y>54?.126:.101
    g.tube([x,h-.052,z],[x,h+.052,z],r,'steel',10)
    return [x,h,z]
  }
  const split=head(-18.64,52.46,10.92),peak=head(-13.95,60.11,7.12)
  const waist=head(-12.06,52.55,20.74),bow=head(-17.71,51.52,1.7)
  const aft=head(-12.11,56.87,31.45),corner=head(-21.06,51.73,31.52)
  function stay(a,b){
    const dx=b[0]-a[0],dz=b[2]-a[2],d=Math.hypot(dx,dz)
    const u=dx/d,v=dz/d
    // Each transverse pin projects through the eye on a short radial lug.
    function eye(m,s){
      const p=[m[0]+s*.185*u,m[1],m[2]+s*.185*v]
      const pin=t=>[p[0]-v*t,p[1],p[2]+u*t]
      g.tube(m,p,.057,'steel',5,.045)
      g.tube(pin(-.064),pin(.064),.054,'brass',5)
      return p
    }
    const l=eye(a,1),r=eye(b,-1),length=Math.hypot(d-.37,r[1]-l[1])
    const end=(a,b)=>a.map((x,i)=>x+.34*(b[i]-x)/length)
    g.tube(l,r,.023,'#a8b5bb:2',6)
    g.tube(l,end(l,r),.046,'chrome',5,.03)
    g.tube(r,end(r,l),.046,'chrome',5,.03)
  }
  stay(bow,peak)
  stay(peak,waist)
  stay(split,waist)
  stay(waist,aft)
  stay(aft,corner)
}

// Shade over the paired sun loungers. The two pivot masts are welded to the
// rail and stay wholly clear of the breakaway section and palm promenade.
function sunshade(g){
  const x=27.55,z=-39+6*25/9
  // Both side edges are captive in the straight spars. The cloth sags
  // between them, with a soft, continuous normal across the sewn panels.
  function anchor(u,v){
    const span=1-v*v, width=6.32-.62*span, sag=.344+.414*sin(PI*u)
    const h=48.45-.965*u-sag*span+.326*u*v
    const dx=(.965+.414*PI*cos(PI*u)*span-.326*v)/width
    const dz=(2*v*sag+.326*u+1.24*u*v*dx)*9/50
    return [x-width*u,h,z+v*50/9,-dx,1,-dz]
  }
  for(const v of [-1,1]){
    const mast=anchor(0,v),tip=anchor(1,v)
    const apex=[x,49.592,mast[2]]
    g.tube([x,45.097,mast[2]],apex,.082,'white',7,.068)
    g.tube(mast,tip,.053,'ivory',6,.039)
    g.tube(apex,tip,.019,'steel',5)
    g.tube([x,49.511,mast[2]],[x,49.67,mast[2]],.083,'brass',6)
    const rise=1.68*(.965-.326*v)/6.32
    const hinge=48.45-rise
    g.tube([x,46.807,mast[2]],[x-1.68,hinge,mast[2]],.044,'chrome',6)
    g.tube([x-1.68,hinge,mast[2]-.076],[x-1.68,hinge,mast[2]+.076],.067,'brass',8)
    g.tube([x,45.086,mast[2]],[x,45.29,mast[2]],.111,'steel',7,.082)
    g.tube([tip[0]+.073,tip[1],tip[2]],[tip[0]-.074,tip[1],tip[2]],.068,'brass',6)
  }
  let previous
  for(let j=0;j<=12;j++){
    const row=[]
    for(let i=0;i<=7;i++)row.push(anchor(i/7,j/6-1))
    if(previous){
      for(let i=0;i<7;i++){
        g.quad(previous[i],row[i],row[i+1],previous[i+1],j%2?'#f3dfbd:10':'#fff4d8:10')
      }
      const l=previous[7],r=row[7]
      const edge=(p,h,turn=0)=>[p[0]+turn,p[1]+h,p[2]]
      g.quad(edge(l,0),edge(r,0),edge(r,-.138),edge(l,-.138),'#fff0dd:10')
      g.quad(edge(l,-.138),edge(r,-.138),edge(r,-.19),edge(l,-.19),'#ef593a:10')
      g.quad(edge(l,-.19),edge(r,-.19),edge(r,-.183,.03),edge(l,-.183,.03),'#bd492e:10')
    }
    previous=row
  }
}
export function draw(g) {
  sailStays(g)
  sunshade(g)
  windbreak(g)
  rail(g,-1,-39,49,32)
  rail(g,1,-39,-14,9)
  rail(g,1,-14,-7,3,true)
  rail(g,1,-7,49,20)
  ring(g,1,-11,true)
  ring(g,1,24)
  ring(g,-1,-9)
  palm(g,23.01,-15.47,5.47,2.02)
  palm(g,24.27,6.02,4.43,4.37)
  palm(g,23.54,16.61,5.98,.85)
  palm(g,24.25,29.62,5.13,3.57)
  palm(g,23.72,40.1,4.7,5.72)
  palm(g,-24.15,-18.19,5.79,1.92)
  palm(g,-23.97,-4.34,4.91,3.63)
  cabana(g,-1,1.2,'#f46549:10')
  cabana(g,1,10,'#ff573b:10')
  cabana(g,1,23,'#f74439:10')
  cabana(g,1,36,'#ec764c:10')
  cabana(g,-1,-12.85,'#1395a5:10')
  lounger(g,12.7,-24.55,-1,'aqua')
  lounger(g,12.7,-23.1,-1,'teal')
  waveChaise(g)
  for (const z of [-27.4,-22.6,-18.8,13.28,26.28]) {
    lounger(g,23.28,z,1,'teal')
    lounger(g,23.28,z+1.33,1,null)
  }
}

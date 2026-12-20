import {well} from './sternAccess.js'
import {draw as plantings} from './plantings.js'
import {draw as chaise} from './riviera.js'
// The two companionways share their cutouts with solid/odyssey.js.
const [left,front,right,back]=well
const plates=[
  [-28,-73,28,-65],[-28,-65,-22,-47],[-16,-65,28,-47],
  [-28,-47,28,-19],[-28,-19,-9,26],[13,-19,28,26],[-28,26,28,front],
  [-28,front,left,back],[right,front,28,back],[-28,back,28,174]
]
function panel(g,l,z,r,end){
  // The teak surface is also the plate's top. Under it only draw the
  // casting's underside and rim, avoiding an entire hidden top layer.
  const base=[[l,43.64,z],[r,43.64,z],[r,43.64,end],[l,43.64,end]]
  const top=[[l,44,z],[r,44,z],[r,44,end],[l,44,end]]
  for(let i=0;i<4;i++) {
    const j=(i+1)%4
    g.quad(base[i],base[j],top[j],top[i],'#895833:0')
  }
  g.quad(base[0],base[1],base[2],base[3],'#895833:0')
  // Keep the direction and pitch of the cut planks continuous across
  // plates. The deck material handles each strake, caulking and joint.
  g.quad(top[0],top[1],top[2],top[3],'teak')
}
// Margin boards and a radiused slotted overflow channel. Nothing rises
// above the walkable deck, including at the pool's breakaway pane.
function poolMargin(g) {
  const curve=[]
  // The glass maker's fourteen chords and the metalwork share each
  // radial cut, including where the straight grating meets the return.
  const chords=14
  for(const [x,z,first] of [[9.1,22.1,0],[-5.1,22.1,1],[-5.1,-15.1,2],[9.1,-15.1,3]]){
    for(let k=0;k<=chords;k++){
      const t=(first+k/chords)*Math.PI/2
      curve.push([x,z,Math.cos(t),Math.sin(t)])
    }
  }
  const at=(p,d,h)=>[p[0]+(3.9+d)*p[2],44+h,p[1]+(3.9+d)*p[3]]
  for(let i=0;i<curve.length;i++){
    const a=curve[i],b=curve[(i+1)%curve.length]
    for(const [start,end,mat,h] of [[.226,.259,'#c2b088:2',.005],[.259,.282,'#3b2f25:12',.004],[.282,.304,'chrome',.005],[.304,.484,'#ac7241:4',.004],[.484,.493,'#4b2b16:12',.004],[.493,.504,'brass',.005]]){
      g.quad(at(a,start,h),at(a,end,h),at(b,end,h),at(b,start,h),mat)
    }
    // Slender slot drains have a continuous opening with a tie bar
    // beneath each stone joint. Avoid a high-contrast ladder pattern
    // that would flicker when seen at the far end of the pool.
    const size=Math.hypot(...at(a,.3,0).map((v,j)=>v-at(b,.3,0)[j]))
    const n=Math.ceil(size/.93)
    const blend=s=>a.map((v,j)=>v+(b[j]-v)*s)
    for(let j=0;j<n;j++){
      const u=blend(j/n),v=blend(j/n+.025/size)
      g.quad(at(u,.259,.006),at(u,.282,.006),at(v,.282,.006),at(v,.259,.006),'brass')
      if(i%3===0||size>1){
        const w=blend(j/n+.006/size)
        g.quad(at(u,.098,.009),at(u,.214,.009),at(w,.214,.009),at(w,.098,.009),'#825a35:8')
      }
    }
  }
}
// The brass-jacketed scuppers sit flush with the deck. Build the slatted
// grating as a chord of the inner casting so the slots end at its edge.
function scupper(g,x,z,n){
  const h=44.006
  const ring=(i,r,y)=>[x+r*Math.sin(i*Math.PI*2/n),y,z+r*Math.cos(i*Math.PI*2/n)]
  for(let i=0;i<n;i++){
    g.quad(ring(i,.165,h),ring(i+1,.165,h),ring(i+1,.151,h+.003),ring(i,.151,h+.003),'#42301e:12')
    g.quad(ring(i,.151,h+.003),ring(i+1,.151,h+.003),ring(i+1,.124,h+.003),ring(i,.124,h+.003),'#c8aa72:2')
    g.tri(ring(i,.124,h),ring(i+1,.124,h),[x,h,z],'rubber')
  }
  // The shoulders of each cast bar roll down into the dark slot. Cut
  // both ends of each shoulder to the rim, including on the outer bars.
  for(let i=-5;i<=5;i++){
    const bar=(u,y)=>{
      const dx=i*.021+u,l=Math.sqrt(.125*.125-dx*dx)
      return [[x+dx,h+y,z-l],[x+dx,h+y,z+l]]
    }
    const [a,b]=bar(-.0075,0),[c,d]=bar(-.005,.0025)
    const [e,f]=bar(.005,.0025),[p,q]=bar(.0075,0)
    g.quad(a,b,d,c,'#ab9369:2')
    g.quad(c,d,f,e,'#c8af81:2')
    g.quad(e,f,q,p,'#ab9369:2')
  }
  for(let i=0;i<4;i++){
    const pin=ring(n*(.125+.25*i),.138,h+.004)
    ribbon(g,pin[0]-.004,pin[2],pin[0]+.004,pin[2],.006,pin[1],'rubber')
  }
}
function ribbon(g,x1,z1,x2,z2,w,y,m) {
  const d=Math.hypot(x2-x1,z2-z1), x=(z2-z1)*w*.5/d, z=(x1-x2)*w*.5/d
  g.quad([x1+x,y,z1+z],[x2+x,y,z2+z],[x2-x,y,z2-z],[x1-x,y,z1-z],m)
}
function rail(g,x1,z1,x2,z2) {
  const length=Math.hypot(x2-x1,z2-z1), count=Math.ceil(length/2.72)
  const point=(i,y)=>[x1+(x2-x1)*i/count,y,z1+(z2-z1)*i/count]
  const x=(x1+x2)*.5,z=(z1+z2)*.5,a=Math.atan2(x2-x1,z2-z1)
  g.box(x,44.065,z,.24,.13,length,'pearl',a)
  g.box(x,44.18,z,.09,.1,length,'glass',a)
  for(const h of [44.48,44.88])g.box(x,h,z,.036,.029,length,'chrome',a)
  g.tube(point(0,45.12),point(count,45.12),.064,'chrome',8)
  g.box(x,45.037,z,.075,.046,length,'brass',a)
  for(let i=0;i<count;i++){
    const p=point(i,44.61)
    g.box(p[0],p[1],p[2],.084,1.01,.078,'steel',a)
    g.quad(point(i+.022,44.24),point(i+.978,44.24),point(i+.978,44.28),point(i+.022,44.37),'glass')
  }
}
function suiteStairs(g) {
  for(let i=0;i<36;i++){
    const y=44-(i+1)*7/36,z=-65+(i+.5)*.5
    // Wall-to-wall treads. Endgrain against the stringer and the two
    // mating faces inside the step never face the player.
    const tread=(h,v,k,t,m)=>g.quad([-22,y+h,z+v],[-16,y+h,z+v],
                                      [-16,y+k,z+t],[-22,y+k,z+t],m)
    tread(-.25,-.25,-.25,.25,'pearl')
    tread(-.25,-.25,-.042,-.25,'pearl')
    tread(-.25,.25,-.042,.25,'pearl')
    tread(-.042,-.25,0,-.25,'teak')
    tread(-.042,.25,0,.25,'teak')
    tread(0,-.25,0,.25,'teak')
    // Inlaid safety strip at the outer edge of the nosing.
    ribbon(g,-21.868,z+.199,-16.132,z+.199,.059,y+.004,'brass')
  }
  for(const s of [-1,1]){
    const x=-19+s*3
    const wall=x-s*.014
    g.quad([wall,43.999,-65],[wall,43.999,-47],[wall,36.74,-47],[wall,36.74,-65],'pearl')
    // The companionway is cut into the hull. Its stone facing terminates
    // along the actual deck line, even where the railing emerges above it.
    const veneer=(t,y,d)=>[wall-s*d,Math.min(43.996,44-7*t+y),-65+18*t]
    const band=(u,v,m,d)=>{
      const a=Math.max(.0,(u+.004)/7),b=Math.max(.0,(v+.004)/7)
      const lo=veneer(a,u,d),mid=veneer(b,u,d),hi=veneer(b,v,d)
      if(b>a)g.tri(lo,mid,hi,m)
      g.quad(mid,hi,veneer(1,v,d),veneer(1,u,d),m)
    }
    band(-.21,.19,'#613821:4',.002)
    band(.19,.218,'brass',.003)
    band(.218,.894,'#c4b399:8',.002)
    band(.894,.942,'#774021:4',.003)
    band(.942,.971,'brass',.004)
    band(.971,1.012,'#613810:4',.003)
    // A narrow brass reveal separates the upper wall panels. Each one
    // ends on the diagonal trim rather than descending into the light.
    for(let i=0;i<7;i++){
      const a=(2.78+i*2.125)/18,b=a+.096/18
      g.quad(veneer(a,1.012,.006),veneer(b,1.012,.006),veneer(b,7,.006),veneer(a,7,.006),'#a28362:4')
      g.quad(veneer(a,.218,.006),veneer(b,.218,.006),veneer(b,.894,.006),veneer(a,.894,.006),'#96704b:8')
    }
    // The two cast plaques repeat the compass rose in the lido floor.
    // The folded vanes have separate gold and ivory faces and a spindle
    // standing proud of the enamel ground.
    const cx=-50.4845,cy=41.22
    const medallion=(i,r,d)=>[wall-s*d,cy+r*Math.cos(i*Math.PI/16),cx+r*Math.sin(i*Math.PI/16)]
    for(let i=0;i<32;i++){
      const ring=(r,d,t,f,m)=>g.quad(medallion(i,r,d),medallion(i+1,r,d),medallion(i+1,t,f),medallion(i,t,f),m)
      ring(.778,.002,.763,.044,'#704129:4')
      ring(.763,.044,.708,.055,'brass')
      ring(.708,.055,.676,.039,'#d0b07e:2')
      g.tri(medallion(i,.676,.039),medallion(i+1,.676,.039),medallion(0,0,.039),'#10384b:9')
      if(i%2===0){
        const r=i%4?.325:i%8?.483:.622,tip=medallion(i,r,.042),pin=medallion(i,0,.079)
        g.tri(medallion(i-1,.188,.041),tip,pin,'#bd8c42:2')
        g.tri(medallion(i+1,.188,.041),tip,pin,'ivory')
      }
    }
    g.box(wall-s*.023,43.959,-56,.044,.074,18,'walnut')
    g.box(wall-s*.049,43.94,-56,.01,.017,18,'brass')
    for(let j=0;j<8;j++){
      const z=-63.25+2.125*j, y=44.47-7*(z+65)/18
      g.box(x-s*.04,y,z,.045,.153,.476,'brass')
      g.box(x-s*.068,y,z,.016,.079,.396,'light')
    }
    const p=(t,h)=>[x-s*.158,43.9+h-7*t,-65+18*t]
    for(let j=0;j<=12;j++)g.tube(p(j/12,-.1),p(j/12,1.04),.043,'chrome',6)
    for(const h of [.48,1.04])g.tube(p(0,h),p(1,h),h===1.04?.062:.027,h===1.04?'walnut':'brass',7)
    rail(g,x+s*.061,-65,x+s*.061,-46.91)
    ribbon(g,x+s*.28,-65,x+s*.28,-46.82,.072,44.009,'brass')
  }
  rail(g,-22.06,-46.91,-15.94,-46.91)
  g.box(-19,43.802,-46.984,6,.396,.032,'pearl')
}
export function draw(g){
  g.tag(0)
  for(const p of plates)panel(g,...p)
  for(const s of [-1,1]){
    const x=s*27.55
    rail(g,x,-73,x,-39)
    rail(g,x,49,x,173.58)
    // White toe rail, contrasting margin plank and the brass inlaid reveal.
    ribbon(g,27.813*s,-73,27.813*s,173.99,.372,44.007,'white')
    ribbon(g,27.247*s,-73,27.247*s,173.43,.244,44.007,'walnut')
    ribbon(g,27.066*s,-73,27.066*s,173.43,.062,44.009,'brass')
    g.box(27.991*s,43.79,50.5,.056,.42,247,'pearl')
  }
  rail(g,-27.55,173.58,27.55,173.58)
  ribbon(g,-27.62,173.77,27.62,173.77,.43,44.008,'pearl')
  g.box(0,43.79,173.986,56,.42,.044,'pearl')
  suiteStairs(g)
  poolMargin(g)
  // Contrast margin planks by the glazed windbreak, with a narrow seam
  // between the end grain and the row of flush poolside drains.
  for(const [x,w,m] of [[17.48,.25,'walnut'],[17.339,.019,'brass'],[17.594,.009,'brass']])
    ribbon(g,x,-24.59,x,-14.65,w,m==='brass'?44.0055:44.004,m)
  scupper(g,16.746,-16.62,24)
  scupper(g,16.746,-4.02,16)
  scupper(g,16.746,8.58,16)
  scupper(g,16.746,21.18,16)
  g.tag(0)
  plantings(g)
  g.tag(0)
  chaise(g)
  g.tag(0)
}

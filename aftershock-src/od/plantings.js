// Starboard palm walk. Individual leaflets along an arched rachis give the
// sun clean gaps to project onto the teak. All variation is repeatable.
const sin=Math.sin, cos=Math.cos, tau=2*Math.PI
function pot(g,x,z,phase,quality) {
  const sides=quality?8:4
  const rim=(w,y)=>{
    const c=w*.878
    return quality ? [[x-w,y,z-c],[x-c,y,z-w],[x+c,y,z-w],[x+w,y,z-c],
      [x+w,y,z+c],[x+c,y,z+w],[x-c,y,z+w],[x-w,y,z+c]]:
      [[x-w,y,z-w],[x+w,y,z-w],[x+w,y,z+w],[x-w,y,z+w]]
  }
  let ring=rim(quality ? .515 : .42,43.995)
  function course(w,y,m){
    const next=rim(w,y)
    for(let i=0;i<sides;i++){
      const j=(i+1)%sides
      g.quad(ring[i],ring[j],next[j],next[i],m)
    }
    ring=next
  }
  if(quality){
    // The planter seats into a ribbed brass drain with a dark rubber edge.
    course(.515,44.026,'rubber')
    course(.499,44.036,'brass')
    course(.438,44.036,'#644423:2')
    course(.45,44.051,'brass')
    if(quality>1)for(let side=0;side<4;side++){
      const a=side*tau/4,u=cos(a),v=sin(a)
      const slot=(d,r)=>[x+u*r-v*d,44.037,z+v*r+u*d]
      for(let i=-4;i<=4;i++){
        const b=i*.074
        g.quad(slot(b-.014,.447),slot(b+.014,.447),slot(b+.014,.495),slot(b-.014,.495),'rubber')
      }
    }
  }
  if(quality){
    // A single straight wall wraps smoothly around the softly radiused
    // corners, with an inset toe to keep the pot grounded on the deck.
    const wall=rim(.58,44.788)
    const corner=(p,i)=>{
      const a=Math.floor((i+1)/2)*tau/4
      return [p[0],p[1],p[2],-cos(a),-.171,-sin(a)]
    }
    for(let i=0;i<8;i++){
      const k=(i+1)%8
      g.quad(corner(ring[i],i),corner(ring[k],k),corner(wall[k],k),corner(wall[i],i),'#f4ecde:9')
    }
    ring=wall
  }else course(.58,44.788,'white')
  if(quality) {
    course(.585,44.819,'pearl')
    course(.56,44.832,'white')
    course(.532,44.823,'ivory')
    course(.52,44.787,'brass')
  }
  // The earth meets the actual inner lip, including the chamfered corners.
  for(let i=1;i<sides-1;i++)g.tri(ring[0],ring[i],ring[i+1],'#2c1f15:0')
  g.solid(x,44.405,z,1.08,.81,1.08)
  // Share the palm's breeze. The wind fades out at the soil line.
  g.tag(30)
  const foliage=['#173817:6','#1b471a:6','#2c5718:6','#396d23:6','#4c7a1b:6','#68902d:6','#92aa38:6']
  const leaves=[27,49,72,98][quality],flowers=[3,5,7,9][quality]
  // A cascading skirt grows over the ceramic rim. The next layer curls
  // back towards the trunk, leaving space for the taller hibiscus stems.
  for(let i=0;i<leaves;i++){
    const a=phase+i*2.39996,u=cos(a),v=sin(a)
    const tier=i/leaves
    const r=(.735-.318*tier+.083*sin(5.11*i+phase))*(1+.71*(1-Math.max(Math.abs(u),Math.abs(v))))
    const root=.403-.224*tier+.047*cos(4.1*i)
    const height=.11+.61*tier+.08*cos(5.4*i+phase)+.042*sin(tier*32.8)
    const curl=.762-.387*tier+.153*sin(.72*i)
    const width=.122-.054*tier+.023*sin(4.11*i)
    const sweep=.142*sin(i*9.22)
    const fold=.222+.157*cos(i*7.62)
    function leaf(t,s){
      const w=s*width+sweep*t*t,d=root+(r-root)*t
      const h=44.762+height*t+curl*t*(1-t)-width*Math.abs(s)*fold
      // Curved normals give the blade a rolled shoulder and a glossy ridge.
      const tilt=s*fold*2.36+.23*sin(i*3.44)
      const slope=(height+curl*(1-2*t)+2*sweep*t*tilt)/(r-root)
      return [x+u*d-v*w,h,z+v*d+u*w,-u*slope-v*tilt,1,-v*slope+u*tilt]
    }
    const rootPoint=leaf(0,0),tip=leaf(1,0),mid=leaf(.57,0)
    const tone=Math.max(0,Math.min(5,Math.floor(1.48+3.6*tier+1.12*cos(a*3.23)+.68*sin(i*51.2))))
    for(const s of [-1,1]){
      const m=foliage[tone+(s>0?1:0)]
      const wing=leaf(.52,s)
      if(quality===0)g.tri(rootPoint,tip,wing,m)
      else if(quality===3&&i%3!==1){
        const lower=leaf(.31,.79*s),upper=leaf(.72,.83*s)
        g.tri(rootPoint,lower,mid,m)
        g.tri(mid,lower,upper,m)
        g.tri(mid,upper,tip,m)
      }else g.quad(mid,tip,wing,rootPoint,m)
    }
  }
  // Short sprays of glossy leaves trail over the lip. Each curved stalk
  // starts inside the rim and passes over it before descending.
  if(quality>1){
    const sprays=quality===3?8:4
    for(let j=0;j<sprays;j++){
      const a=phase+j*tau/sprays+.16*sin(3.73*j),u=cos(a),v=sin(a)
      const d=.582/Math.max(Math.abs(u),Math.abs(v))
      const start=[x+u*.357,44.784,z+v*.357]
      const top=[x+u*d,44.918,z+v*d]
      const len=.153+.059*cos(3.6*j+phase)
      const drift=.043*sin(2.71*j+phase)
      const sprig=(t,w,y)=>{
        const r=d+.168*t-.066*t*t
        w+=drift*t*t
        return [x+r*u-v*w,44.918-len*t*t+y,z+r*v+u*w]
      }
      g.tri(start,top,sprig(0,.016,0),'#324719:6')
      let last=top
      for(let i=0;i<4;i++){
        const t=(i+1)/4
        const p=sprig(t,0,0)
        g.quad(last,p,sprig(t,.012,0),sprig(t-.25,.012,0),'#425a23:6')
        const sign=(i+j)%2?1:-1,mid=sprig(t+.088,sign*.044,.009),end=sprig(t+.223,sign*.089,-.012)
        const l=sprig(t-.019,sign*.069,.007),r=sprig(t+.193,sign*.031,.009)
        g.quad(mid,p,l,end,foliage[(i+j)%3+2])
        g.quad(mid,end,r,p,foliage[(i+j)%3+3])
        last=p
      }
    }
  }
  // Hibiscus petals cup around the deep red throat. On the first planter
  // the pollen cluster sits at the end of a separate projecting column.
  for(let i=0;i<flowers;i++){
    const a=i*2.39996+phase-.24,u=cos(a),v=sin(a)
    const r=.536+.094*sin(i*1.42),h=45.293+.131*sin(i*2.03)+.41*(.65-r)
    const cx=x+u*r,cz=z+v*r
    const tint=i%5===0?'#ffac18:10':i%3===1?'#fe4912:10':'#ff7612:10'
    const dy=.31+.21*sin(1.36*i+phase),out=Math.sqrt(1-dy*dy)
    const scale=.861+.188*sin(i*3.65)
    function p(b,d,raise){
      const arc=d*scale*cos(b),el=d*scale*sin(b)
      const lateral=out*raise-dy*el
      // The petals rise fastest near the throat, then turn back at the rim.
      const s=d>0?3.95*d-.56:0
      const nx=s*cos(b),ny=s*sin(b)
      return [cx+v*arc+u*lateral,h+out*el+raise*dy,cz-u*arc+v*lateral,
        u*(out-dy*ny)+v*nx,dy+out*ny,v*(out-dy*ny)-u*nx]
    }
    const heart=p(0,0,0),stem=[x+u*.265,44.768,z+v*.265]
    g.tri(stem,[cx-v*.026,h+.004,cz+u*.026],heart,'leaf')
    if(quality>0)g.tri(stem,[stem[0]-v*.024,44.768,stem[2]+u*.024],[cx-v*.026,h+.004,cz+u*.026],'leaf')
    for(let j=0;j<5;j++){
      const b=tau*j/5+i,m=j===3?'#ff8911:10':tint
      const flare=1+.061*sin(b*3+phase),roll=.009*cos(b*2-phase)
      const l=p(b-.75,.092,.039),t=p(b,.143*flare,.043+roll),right=p(b+.64,.095,.028)
      if(quality===3){
        const p1=p(b-.39,.137*flare,.049+roll),p2=p(b+.36,.134*flare,.038+roll)
        const core=p(b,.037,.018)
        g.tri(heart,l,core,'#e33806:10')
        g.tri(heart,core,right,'#c92c07:10')
        g.quad(core,l,p1,t,m)
        g.quad(core,t,p2,right,m)
      }else if(quality)g.quad(heart,l,t,right,m)
      else g.tri(heart,l,right,m)
    }
    if(quality){
      const top=p(0,0,.035)
      for(let j=0;j<5;j++)g.tri(top,p(tau*j/5,.036,.023),p(tau*(j+1)/5,.036,.023),'#9d2009:10')
      if(quality>1){
        const end=p(1.48,.029,.115)
        g.quad(p(0,.005,.03),p(Math.PI,.005,.03),p(1.68,.038,.115),end,'#ffac26')
        const anther=b=>{
          const bit=p(b,.021,.009)
          return [end[0]+bit[0]-cx,end[1]+bit[1]-h,end[2]+bit[2]-cz]
        }
        for(let j=0;j<5;j++){
          const b=tau*j/5
          g.tri(end,anther(b-.42),anther(b+.42),'#ffcb2c:5')
        }
      }
    }
  }
}
function tree(g,x,z,h,phase,q) {
  pot(g,x,z,phase,q)
  const dx=.48*cos(phase),dz=.52*sin(phase)
  // The nearest crown leans out into the trade wind. Keep the first
  // two metres over the soil fixed so the walk still meets the trunk.
  const lean=q===3?1.36:0
  const crown=[x+dx+.29*lean,44+h-.135*lean,z+dz+lean]
  const steps=[6,12,17,22][q],sides=q===0?6:8
  // Each ring is used by the trunk and the scars on either side of it.
  // Build it just once, including its seam corner.
  const rings=[]
  for(let j=0;j<=steps;j++){
    const row=[]
    for(let k=0;k<=sides;k++){
      const t=j/steps,b=k*tau/sides+phase
      const r=(.135-.038*t+.063*(1-t)**5+.007*cos(j*2.73)+.062*t**12)*(1-.146*lean)
      const vx=cos(b),vz=sin(b)
      const bend=lean*t*t*t
      const ny=((.038+.315*(1-t)**4-.744*t**11)*(1-.146*lean)-2*dx*t*vx-dz*vz-3*lean*t*t*(.29*vx+vz))/(h-.785-.405*lean*t*t)
      row.push([x+dx*t*t+.29*bend+r*vx,44.785+t*(h-.785)-.135*bend+.018*sin(j*.85+2*b)*sin(t*Math.PI),z+dz*t+bend+r*vz,vx,ny,vz])
    }
    rings.push(row)
  }
  const trunk=(j,k)=>rings[j][k]
  for(let j=0;j<steps;j++)for(let k=0;k<sides;k++) {
    g.quad(trunk(j,k),trunk(j,k+1),trunk(j+1,k+1),trunk(j+1,k),
      j===steps-1?'#786331:6':j%3===1?'#a07f61:6':j%3===0?'#896448:6':'#967254:6')
    // Narrow, sloping petiole scars, in shallow relief on the bark.
    if(q>1&&j>0&&(q>2||j%2)){
      const edge=(a,t)=>{
        const p=trunk(j,a),v=trunk(j+1,a)
        const b=.074+.032*sin(2.2*j+a*tau/sides)+t
        return [p[0]+(v[0]-p[0])*b+.004*p[3],p[1]+(v[1]-p[1])*b,p[2]+(v[2]-p[2])*b+.004*p[5],
          p[3],-.18,p[5]]
      }
      g.quad(edge(k,0),edge(k+1,0),edge(k+1,.097),edge(k,.097),j%2?'#674835:6':'#79573d:6')
    }
  }
  g.solid(x+dx*.17,44.785+(h-1.03)*.5,z+dz*.35,.31,h-1.03,.31)
  // Fronds emerge from a short crownshaft. Older leaves hang below it,
  // young spears reach upward, and tips trail in the same prevailing breeze.
  const outer=!q&&x>0&&z<0
  const fronds=outer?14:[11,13,16,18][q],pieces=outer?16:[12,15,19,34][q]
  const green=['#223816:6','#2b4718:6','#455919:6','#526a1b:6','#637e1d:6','#768d22:6','#92a42d:6','#b7be3c:6','#cecc52:6']
  for(let j=0;j<fronds;j++){
    const a=phase+j*2.39996+.24*sin(j*1.37+phase),u=cos(a),v=sin(a),top=j/fronds
    const length=(2.52+.31*sin(4.82*j+phase)-1.34*top*top)*(1-.115*lean)
    const up=(.705+top*1.68+.22*sin(phase+j*3.35))*(1-.118*lean)
    const fall=(1.72-.84*top+.35*cos(7*j+phase))*(1-.105*lean)
    const sweep=.29*sin(j*3.72+phase)-.18*v
    const offset=-.16+.15*top
    // Rachis curves smoothly into the tip. Bend is calculated perpendicular
    // to the stem, so the two rows can twist as a unit without opening a gap.
    function point(t,w=0,drop=0){
      const s=t*length,b=w+sweep*t*t
      return [crown[0]+s*u-b*v+.12*t*t,crown[1]+offset+up*t*(2-t)-fall*t*t-drop,crown[2]+s*v+b*u]
    }
    const n=pieces-(j%3===0?2:0)+(q===3?4:0)
    const stalk=outer?6:[4,6,8,10][q]
    // Roots interpolate the very same straight rib segment that is drawn.
    // This avoids floating tips when a distant stalk uses fewer segments.
    const spine=[]
    for(let k=0;k<=stalk;k++)spine.push(point(k/stalk))
    function socket(t){
      const a=Math.min(stalk-1,Math.floor(t*stalk)),b=t*stalk-a
      const p=spine[a],r=spine[a+1]
      return [p[0]+b*(r[0]-p[0]),p[1]+b*(r[1]-p[1]),p[2]+b*(r[2]-p[2])]
    }
    const edge=(t,k)=>point(t,k*(.012*(1-t)+.003+.026*(1-t)**9),.008*k)
    let l=edge(0,-1),r=edge(0,1)
    for(let k=0;k<stalk;k++){
      const t=k/stalk,b=(k+1)/stalk
      const l2=edge(b,-1),r2=edge(b,1)
      const tint=k===0?'#968342:6':k===1?'#ada642:6':top>.62?'#9faf3c:6':'#7c8e2c:6'
      g.quad(l,r,r2,l2,tint)
      if(q>0&&k<3)g.quad(l,point(t,0,.064*(1-t)**4),point(b,0,.064*(1-b)**4),l2,k===0?'#725230:6':'#76712a:6')
      l=l2;r=r2
    }
    if(q>0){
      const p=[crown[0]+.12*u,crown[1]-.22+.2*top,crown[2]+.12*v]
      const c=point(.045,0,.023)
      for(const side of [-1,1]){
        const w=[p[0]-.08*v*side,p[1]+.05,p[2]+.08*u*side]
        g.tri(p,w,c,side<0?'#624326:6':'#977543:6')
        g.tri(p,w,[p[0]+.051*u,p[1]-.111,p[2]+.051*v],'#5e432b:6')
      }
    }
    for(let k=0;k<n;k++){
      const t=.082+.914*(k+.47)/n
      const width=(.546-.146*top)*sin(Math.PI*(.068+.919*k/(n-.65)))**.69
      const twist=.34*sin(t*4.76+.77*j+phase)+.13*sin(t*12.11+j)
      const tone=1.91+top*3.49+.81*sin(phase+j*3.33)+1.1*t
      for(let side=-1;side<=1;side+=2){
        // Pinnae grow in loose groups. Neighbours share a gust but their
        // sockets, widths and worn ends vary independently along the rib.
        const tuft=sin(.89*k+3.13*j+side*1.47+phase)
        const rip=cos(2.64*k+side*.81+3.51*j)
        const wear=sin(2.17*k+1.31*j+2.02*side+1.59*tuft)
        const gap=((q===3?.357:q?.396:.453)+.059*tuft+.042*rip)/n
        const reach=width*(1+.136*rip+.106*tuft+.071*wear)*(wear<-.956&&top<.8?.67:1)
        const bend=.61+.186*cos(k*5.5+side+.27*j)+.188*sin(k*13.2+side*j)
        const lead=reach/length*(.29+.28*t+.108*cos(k*.91+phase)+.135*top+.088*tuft)
        const shift=(.049*side+.114*tuft+.066*wear)/n
        // A little torsion narrows the last third of the blade. Older
        // tips curl down faster and expose their paler underside to the sun.
        const hook=(.16+.108*wear)*(1-.51*top)
        const sweepTip=(.42*wear+.35*tuft)/n
        function blade(s,w){
          const d=t+w+shift+lead*s*(1.42-.42*s)+sweepTip*s*s
          const rib=reach*s*(1.18-.18*s-.08*s*s)
          const tilt=(side*(.039+2*bend*s+3*hook*s*s)+twist)/(1.18-.36*s-.24*s*s)
          const p=s===0?socket(d):point(d,side*rib,reach*s*(.039+bend*s+hook*s*s+twist*side))
          const slope=(2*up-2*(up+fall)*d+(2*sweep-.24*v)*d*tilt)/(length+.24*u*d)
          return [p[0],p[1],p[2],-u*slope-v*tilt,1,-v*slope+u*tilt]
        }
        const tint=green[Math.max(0,Math.min(8,Math.floor(tone+.74*sin(k*1.83+j+side)+.46*side+.28*rip)))]
        const base=blade(0,-gap),root=blade(0,gap),tip=blade(1,0)
        if(q===3){
          // Spend the extra bend on the long, outboard leaves silhouetted
          // against the sky. The tucked-in blades share their curved normals.
          const curved=(u>.74||v<-.77)&&reach>.21
          const m=curved?.42:.54+.062*rip
          const near=blade(m,-gap*.9),far=blade(m,gap*.82)
          g.quad(base,near,far,root,tint)
          if(curved){
            const a=blade(.76,-gap*.56),b=blade(.76,gap*.49)
            g.quad(near,a,b,far,tint)
            g.tri(a,tip,b,tint)
          }else g.tri(near,tip,far,tint)
        }else if(q||outer||k%3===0){
          g.quad(blade(.57,-gap*.93),tip,root,base,tint)
        }else g.tri(base,tip,root,tint)
      }
    }
  }
  // Narrow, half-open fans break up the central gap between mature leaves.
  // Their folded yellow-green tips are the thinnest part of the crown.
  if(q>0)for(let j=0;j<(q>1?3:2);j++){
    const a=phase+2.39997*j+.62,u=cos(a),v=sin(a)
    const len=.72+.37*sin(j*2.74+phase),rise=1.53+.207*cos(.97*j+phase)
    const point=(t,w,drop)=>{
      const d=len*t+.12*t*t
      return [crown[0]+u*d-v*w,crown[1]-.017+rise*t*(1.88-.88*t)-drop,crown[2]+v*d+u*w]
    }
    const n=q===3?12:q===2?9:7
    for(let k=0;k<n;k++){
      const t=k/n,b=(k+1)/n,w=(.12+.032*j)*sin(Math.PI*(.91*t+.052))
      const r=point(t,0,0),p=point(b,0,0)
      for(const side of [-1,1]){
        const tip=point(b+.091,side*w,-.084*sin(t*3.27))
        g.quad(r,p,tip,point(t+.048,side*w*.69,-.066*sin(t*3.27)),green[(j+k)%2+5+(side>0?1:0)])
      }
    }
  }
  g.tag(0)
}
// Distant trees use a narrow two-triangle blade and a shorter crown.
export function palm(g,x,z,h,phase){tree(g,x,z,h,phase,0)}
export function draw(g){
  tree(g,17.85,-14.12,4.1,2.3,3)
  tree(g,18.81,-5.93,5.13,1.82,2)
  tree(g,18.73,3.08,4.62,3.52,1)
  tree(g,18.85,15.48,5.61,1.11,1)
}

// The owner's apartment. All heights are ship-local. The long gallery
// through the centre of the apartment links the stair lobby to the sea.
const pi = Math.PI
const tau = 2*pi
const cs = Math.cos
const sn = Math.sin

function block(g,x,y,z,w,h,d,m) {
  g.box(x,y,z,w,h,d,m)
  g.solid(x,y,z,w,h,d)
}

// Applied inlay, flush with the panel behind it. Small, bright lines read
// best if their depth is the surrounding joinery rather than a second box.
function strip(g,x,y,z,w,h,m) {
  g.quad([x-w/2,y-h/2,z],[x+w/2,y-h/2,z],[x+w/2,y+h/2,z],[x-w/2,y+h/2,z],m)
}
function facing(g,x,y,z,w,h,m) {
  g.quad([x,y-h/2,z-w/2],[x,y-h/2,z+w/2],[x,y+h/2,z+w/2],[x,y+h/2,z-w/2],m)
}
function inlay(g,x,y,z,w,d,m) {
  g.quad([x-w/2,y,z-d/2],[x+w/2,y,z-d/2],[x+w/2,y,z+d/2],[x-w/2,y,z+d/2],m)
}

// Turned furniture, overhead rings and curved upholstery share the same
// section builder. Each profile is swept around a vertical axis.
function sweep(g,x,z,start,span,n,profile,colors,aspect=1,soft=false) {
  // Both tangent components depend only on the cross-section. Reuse them
  // around the circumference, including on the two sides of hard seams.
  const tangent=[]
  for(let k=0;k<profile.length;k++){
    const next=Math.min(profile.length-1,k+1)
    const prev=soft?Math.max(0,k-1):k
    let dh=profile[next][1]-profile[prev][1]
    let dr=profile[next][0]-profile[prev][0]
    if(soft&&prev!==k&&next!==k){
      const a=profile[k][0]-profile[prev][0], b=profile[k][1]-profile[prev][1]
      const c=profile[next][0]-profile[k][0], d=profile[next][1]-profile[k][1]
      const u=1/Math.hypot(a,b),v=1/Math.hypot(c,d)
      dr=a*u+c*v;dh=b*u+d*v
    }
    tangent.push([dh,-dr])
  }
  const ring=[]
  for(let i=0;i<=n;i++){
    const a=start+span*i/n
    ring.push([cs(a),sn(a)])
  }
  const point=(i,k,section=k)=>{
    const r=profile[k][0],u=ring[i][0],v=ring[i][1],normal=tangent[soft?k:section]
    return [x+r*u,profile[k][1],z+aspect*r*v,normal[0]*u,normal[1],normal[0]*v/aspect]
  }
  for(let i=0;i<n;i++) {
    for(let j=0;j<profile.length-1;j++) {
      const a=point(i,j), b=point(i+1,j), c=point(i+1,j+1,j), d=point(i,j+1,j)
      const m=colors[j]
      if(!m) continue
      if(!profile[j][0]) g.tri(a,c,d,m)
      else if(!profile[j+1][0]) g.tri(a,b,c,m)
      else g.quad(a,b,c,d,m)
    }
  }
  if(span<tau) for(const i of [0,n]) {
    const cap=colors[0]
    for(let j=1;j<profile.length-2;j++) g.tri(point(i,0).slice(0,3),point(i,j).slice(0,3),point(i,j+1).slice(0,3),cap)
  }
}

function planter(g,x,z,scale) {
  const s=scale
  const y=37+.74*s
  sweep(g,x,z,0,tau,12,[[.32*s,37],[.37*s,37+.09*s],[.46*s,y-.05],[.46*s,y],[0,y]],['brass','ivory','brass','walnut'])
  g.solid(x,(37+y)*.5,z,.81*s,y-37,.81*s)
  for(let i=0;i<14;i++){
    const a=i*2.4,u=cs(a),v=sn(a),r=(.57+.57*(i%5)/4)*s,h=(1.85-1.21*(i%5)/4)*s
    const p=(l,w,t)=>{
      const side=w+.089*sn(3.4*l+.41*i)*l
      return [x+u*l*r-v*side*s,y+t*h-.16*Math.abs(w),z+v*l*r+u*side*s,
        -u*(.81-l)*1.72-v*w*2.36,.52,-v*(.81-l)*1.72+u*w*2.36]
    }
    const stem=p(.055,0,0),knee=p(.30,0,.693),crest=p(.74,0,.99),tip=p(1,0,.96-.167*(i%3))
    for(const side of [-1,1]) {
      const mid=p(.30,.106*side,.67),end=p(.74,.175*side,.927)
      const color=i===5?'#d36338:9':side<0?'#214c26:6':i%2?'#487f31:6':'#83a74c:6'
      g.tri(stem,knee,mid,color)
      g.quad(knee,crest,end,mid,color)
      g.tri(crest,tip,end,color)
    }
  }
}

// A layered silk rug under the circular conversation area. Individual
// points in the compass rose are split along their spines.
function salon(g) {
  const x=15,z=-49
  sweep(g,x,z,0,tau,48,[[0,37.016],[2.46,37.016],[2.5,37.016],[4.49,37.016],[4.55,37.016],[4.76,37.016],[4.79,37.016],[4.94,37.016]],
    ['#e7dfcf:10','#987754:10','#cbbba2:10','#fcf5db:10','#637476:10','#e0bb81:10','#405456:10'])
  const at=(r,a,h)=>[x+r*cs(a),h,z+r*sn(a)]
  for(let i=0;i<16;i++) {
    const a=tau*i/16, tip=at(i%2?1.95:2.4,a,37.025), base=at(.69,a,37.025)
    for(const s of [-1,1]) g.tri(base,tip,at(1.19,a+s*.156,37.025),s===1?'#887057:10':'#cfa574:10')
    const h=a+pi/16
    for(const s of [-1,1]){
      g.tri(at(1.43,h,37.025),at(2.32,h,37.025),at(1.84,h+s*.043,37.025),s===1?'#476766:10':'#849188:10')
      const q=h+.073*s
      g.tri(at(2.16,q,37.025),at(2.34,q-.019,37.025),at(2.34,q+.019,37.025),'#927d5f:10')
    }
  }
  // Split oak plinth, shaped linen seats and rolled upholstered backs.
  for(let k=0;k<2;k++){
    const a=k===0 ? -3.14 : -1.89
    const span=1.205
    sweep(g,x,z,a,span,15,[[2.98,37.04],[2.98,37.195],[2.97,37.23],[4.14,37.23],[4.14,37.04],[2.98,37.04]],['walnut','brass','walnut','walnut',null])
    sweep(g,x,z,a,span,15,[[3.84,37.23],[3.78,37.63],[3.835,38.03],[3.908,38.13],[4.002,38.159],[4.116,38.14],[4.209,38.04],[4.22,37.3],[4.16,37.23],[3.84,37.23]],
      ['#beac96:10','fabric','fabric','#f8ecdd:10','#f3e2d1:10','fabric','#d6c1a9:10','#af9072:10',null],1,true)
    for(let i=0;i<5;i++) {
      const angle=a+span*i/5
      // Each down-filled seat has a rolled lip with a raised stitched welt.
      sweep(g,x,z,angle+.0018,span/5-.0036,3,
        [[2.893,37.223],[2.807,37.272],[2.783,37.362],[2.783,37.488],[2.772,37.500],[2.785,37.513],[2.886,37.581],[3.17,37.605],[3.79,37.578],[3.862,37.24],[2.893,37.223]],
        ['#d8c3a8:10','#e9dbc7:10','fabric','#c6b292:10','#f8ecdd:10','fabric','#fff3e4:10','#ebdcc5:10','fabric',null],1,true)
      const t=a+span*(i+.5)/5,p=at(3.52,t,37.61)
      g.solid(p[0],37.56,p[2],1.35,1.08,1.28)
      if(i%2===0) {
        const fabrics=['#0d666c:10','#d57548:10','#5e848b:10','#d25438:10','#e7b375:10','#17656a:10']
        const loc=at(3.594,t+.026*cs(i+6*k),37.61)
        cushion(g,loc[0],loc[2],t, fabrics[k*3+i/2], k*1.9+i)
      }
    }
    if(!k) {
      // A sculpted plank closes the outside of the banquette. The ribbed
      // veneer and brass foot return follow the seat profile to the floor.
      const end=(r,h,d)=>[x-r,h,z+d]
      const curve=[[2.824,37.29],[2.833,37.526],[2.944,37.65],[3.472,37.784],[3.822,37.98],[3.94,38.09],[4.095,38.098],[4.182,38.032],[4.186,37.29]]
      for(let j=0;j<curve.length-1;j++){
        const [r,y]=curve[j],[R,Y]=curve[j+1]
        const p=(rr,h)=>end(rr,h,.10)
        const back=(rr,h)=>end(rr,h,-.018)
        if(j>0&&j<curve.length-2) {
          g.quad(p(r,37.232),p(r,y),p(R,Y),p(R,37.232),'#98623d:4')
          g.quad(back(r,37.232),back(r,y),back(R,Y),back(R,37.232),'#805031:4')
        }
        g.quad(end(r,y,-.018),end(R,Y,-.018),p(R,Y),p(r,y),'#dbb17c:2')
        g.quad(end(r,y,.102),end(R,Y,.102),end(R,Y-.024,.102),end(r,y-.024,.102),'#be8450:2')
      }
      strip(g,11.49,37.234,z+.103,1.35,.054,'brass')
      for(let j=0;j<24;j++){
        const r=2.861+.055*j
        let t=1
        while(t<curve.length-2&&curve[t+1][0]<r)t++
        const [l,y]=curve[t],[u,Y]=curve[t+1]
        const h=y+(Y-y)*(r-l)/(u-l)-37.311
        strip(g,x-r,37.27+h*.5,z+.104,.018,h,'#512a1c:4')
      }
    }
  }
  // A fluted drum with a dark stone insert and a polished brass rim.
  sweep(g,x,z,0,tau,32,[[.92,37.034],[.97,37.09],[.97,37.13],[.97,37.41],[.98,37.43],[.98,37.5],[.94,37.55],[0,37.55]],['#86502a:2','brass','#203333:2','brass','#8d522e:2','gold','#465355:8'])
  for(let i=0;i<80;i++){
    const angle=tau*i/80
    const v=(a,h)=>at(.973,angle+a,h)
    g.quad(v(-.008,37.13),v(.008,37.13),v(.008,37.41),v(-.008,37.41),i%4?'#96633b:2':'#d8aa73:2')
  }
  g.solid(x,37.29,z,1.52,.53,1.52)
  // The ice bucket, flutes and flowers are separate objects on the tray.
  sweep(g,x-.22,z,0,tau,16,[[.42,37.551],[.42,37.575],[.4,37.59],[0,37.59]],['brass','gold','navy'])
  sweep(g,x-.28,z-.09,0,tau,14,[[.101,37.59],[.124,37.61],[.163,37.87],[.16,37.89],[.148,37.89],[0,37.85]],['steel','chrome','brass','chrome','pearl'])
  g.tube([x-.29,37.84,z-.09],[x-.4,38.01,z-.12],.063,'#18382b:1',9,.037)
  g.tube([x-.4,38.01,z-.12],[x-.465,38.126,z-.137],.03,'gold',8,.024)
  for(let j=0;j<2;j++) {
    const h=x-.08+.126*j,k=z+.19-.13*j
    sweep(g,h,k,0,tau,8,[[.042,37.593],[.044,37.602],[.009,37.608],[.009,37.723],[.042,37.753],[.043,37.843],[0,37.84]],['chrome','chrome','chrome','gold','glass','gold'])
  }
  bloom(g,x+.415,37.551,z+.134,.79)
  bloom(g,17.54,38.077,-56.42,1.59)
  // Offset linen-bound folios with gilt page edges, laid to one side of
  // the drinks tray. Each book clears both the rim and the centrepiece.
  for(let k=0;k<2;k++){
    const u=x+.018*k,y=37.57+.041*k,v=z+.62-.006*k,a=-.21+.31*k
    g.box(u,y,v,.477,.036,.304,'#d6af79:8',a)
    g.box(u,y+.019,v,.492,.006,.321,k?'#185261:10':'#be683e:10',a)
    g.box(u-.164*cs(a),y+.024,v+.164*sn(a),.012,.003,.317,'brass',a)
  }
  throwRug(g)
  for(let i=0;i<2;i++) {
    const q=x+1.47+i*1.55,t=z+3.31-i*.88
    sweep(g,q,t,0,tau,20,[[.45,37.03],[.48,37.15],[.63,37.22],[.677,37.31],[.68,37.465],[.687,37.479],[.68,37.491],[.636,37.555],[.53,37.58],[0,37.60]],
      ['brass','walnut','#983f25:11','#bc6039:11','#8c3924:11','#f0ad74:11','#d26e49:11','#db7a58:11','#c7633c:11'],1,true)
    // The leather wraps around the chair and rolls down into each arm.
    const rows=[],axis=.95+(i?.06:-.09)
    for(let j=0;j<=16;j++){
      const u=j/8-1,a=axis+1.4*u,h=38.069-.319*u*u*(.47+.53*u*u)
      const profile=[[.53,37.3],[.511,37.54],[.523,h-.081],[.553,h-.029],[.593,h-.004],[.632,h],[.68,h-.017],[.724,h-.08],[.734,37.30]]
      rows.push(profile.map(([r,y])=>[q+r*cs(a),y,t+r*sn(a)]))
    }
    const leather=['#913c27:11','#b04c32:11','#c86642:11','#d97b4e:11','#efa872:11','#cb7246:11','leather','#9d432b:11']
    fittedCloth(g,rows,(_,j)=>leather[j])
    for(const end of [rows[0],rows[16]]){
      for(let j=1;j<end.length-1;j++)g.tri(end[0].slice(0,3),end[j].slice(0,3),end[j+1].slice(0,3),'#b15436:11')
    }
    const a=axis+(i?-.19:.16)
    cushion(g,q+.365*cs(a),t+.365*sn(a),a,i?'#ead9b8:10':'#f6e4c9:10',3.7+i*3.6,true)
    g.solid(q,37.45,t,1.2,.88,1.2)
  }
  // Two spiralling illuminated ribbons suspended on individual stays.
  for(let k=0;k<2;k++){
    const a=.81+k*1.27, count=40
    const twist=(i,u,v)=>{
      const t=tau*i/count, r=1.72+.39*cs(t)+.22*sn(2*t)+u*.15
      const xx=r*cs(t), zz=r*.57*sn(t)
      return [x+xx*cs(a)-zz*sn(a),40.72-.36*k+.48*sn(t+.32*k)+.24*sn(t*2)+v*.125,z+xx*sn(a)+zz*cs(a)]
    }
    const profile=[[-1,-1],[.77,-1.02],[1,-1],[1,1],[-1,1],[-1,-1]]
    const paint=['light','gold','#c49458:2','brass','#b77240:2']
    // Cache one cross-section at a time. The two neighbouring spans share
    // every tangent, but a sharp seam at the diffuser keeps two normals.
    const section=idx=>{
      const points=[],slope=[]
      for(const [u,v] of profile){
        const q=twist(idx-.3,u,v),r=twist(idx+.3,u,v)
        points.push(twist(idx,u,v))
        slope.push([r[0]-q[0],r[1]-q[1],r[2]-q[2]])
      }
      const row=[]
      for(let j=0;j<5;j++){
        const s=points[j],t=points[j+1],f=t[0]-s[0],l=t[1]-s[1],k=t[2]-s[2]
        for(let b=j;b<=j+1;b++){
          const p=points[b],[a,d,c]=slope[b]
          row.push([p[0],p[1],p[2],d*k-c*l,c*f-a*k,a*l-d*f])
        }
      }
      return row
    }
    let left=section(0)
    for(let i=0;i<count;i++) {
      const right=section(i+1)
      for(let j=0;j<5;j++){
        const a=j*2
        g.quad(left[a],right[a],right[a+1],left[a+1],paint[j])
      }
      left=right
      if(i%(count/4)===0){
        const d=twist(i,0,1)
        g.box(d[0],(d[1]+43.16)/2,d[2],.018,43.16-d[1],.018,'brass')
      }
    }
  }
}

// Join adjacent upholstery profiles between two shared end points.
function padded(g,n,front,back,profile,colors){
  const first=profile(0),last=first.length-1
  let left=first
  for(let i=1;i<=n;i++){
    const right=i===n?first:profile(i*tau/n)
    g.tri(front,right[0],left[0],colors[0])
    for(let j=0;j<last;j++)
      g.quad(left[j],right[j],right[j+1],left[j+1],colors[j+1])
    g.tri(left[last],right[last],back,colors[last+1])
    left=right
  }
}

function cushion(g,x,z,a,m,seed,lumbar=false){
  const phi=(lumbar?.116:.23)*sn(seed*2.1+.77)
  const w=lumbar?.271:.361+.023*sn(seed*7.54),ht=lumbar?.211:.345+.017*sn(seed*2.13)
  const center=lumbar?37.779:37.901
  pillow(g,x,center,z,a,phi,w,ht,lumbar?.72:1,.39,seed,m,lumbar?'#c68a55:10':'#e6be88:10',true)
}

// The salon has a raised cord. The bed linen has a narrower folded seam.
function pillow(g,x,center,z,a,phi,w,ht,depth,lean,seed,m,trim,cord=false){
  const n=w>.6?12:16
  const sq=t=>Math.sign(t)*Math.pow(Math.abs(t),.47)
  const tangent=t=>Math.sign(t)*Math.pow(Math.abs(t),1.53)
  const settle=(.031+.006*sn(seed))*(cord?1:ht/.32)
  const ca=cs(a),sa=sn(a),cp=cs(phi),sp=sn(phi)
  const profile=t=>{
    const c=cs(t),s=sn(t),u=w*sq(c),v=ht*sq(s)
    const dip=settle*Math.max(0,s)**16,fold=.013*sn(t*n/tau*2.26+seed)
    const nx=tangent(c)*(cord?1:ht/w),ny=tangent(s)
    const point=(d,scale,top)=>{
      const h=(v-dip*scale)*scale
      const y=h*cp+u*scale*sp,along=u*scale*cp-h*sp
      const off=d*depth+lean*y+fold*scale
      const side=scale*(nx*cp-ny*sp)
      const vertical=scale*(ny*cp+nx*sp)-lean*top
      return [x+off*ca-along*sa,center+y,z+off*sa+along*ca,
        top*ca-side*sa,vertical,top*sa+side*ca]
    }
    const face=point(-.145,.8,-1.35)
    if(cord) return [face,point(-.022,.994,-.55),point(-.011,1.018,0),point(0,.994,.55)]
    return [face,point(-.018,1,-.28),point(-.002,1,.28)]
  }
  const pole=(d,k)=>[x+d*depth*ca,center,z+d*depth*sa,k*ca,-k*lean,k*sa]
  padded(g,n,pole(-.197,-1),pole(.159,1),profile,cord?[m,m,trim,'#976744:10',m]:[m,m,trim,m])
}

function bloom(g,x,y,z,k) {
  sweep(g,x,z,0,tau,10,[[.096*k,y],[.157*k,y+.125*k],[.087*k,y+.237*k],[0,y+.237*k]],['chrome','glass','teal'])
  for(let i=0;i<17;i++){
    const t=i*2.399,r=k*(.14+.2*Math.abs(sn(i*15.374)))
    const c=i%4===2?'#f06026':i%3?'leaf':'#ee962a'
    const pt=(u,h,w)=>[x+u*r*cs(t)-w*k*sn(t),y+h*k,z+u*r*sn(t)+w*k*cs(t)]
    const tip=pt(1,.43+.18*sn(i*2.185),0)
    for(const side of [-1,1]){
      const edge=pt(.54,.339,.065*side)
      g.tri(pt(0,.167,0),edge,tip,c)
    }
  }
}

// Tangents follow both the curved hem and the folds. Shared normals keep
// the highlights continuous across adjacent strips of fabric or hide.
function fittedCloth(g,rows,paint){
  const n=rows.length-1,m=rows[0].length-1
  for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
    const l=rows[Math.max(0,i-1)][j],r=rows[Math.min(n,i+1)][j]
    const a=rows[i][Math.max(0,j-1)],b=rows[i][Math.min(m,j+1)]
    const x=r[0]-l[0],y=r[1]-l[1],z=r[2]-l[2]
    const u=b[0]-a[0],v=b[1]-a[1],w=b[2]-a[2]
    rows[i][j].push(y*w-z*v,z*u-x*w,x*v-y*u)
  }
  for(let i=0;i<n;i++)for(let j=0;j<m;j++)
    g.quad(rows[i][j],rows[i+1][j],rows[i+1][j+1],rows[i][j+1],paint(i,j))
}

function throwRug(g){
  // A folded cashmere throw follows the two slopes of the oak armrest.
  // Gravity straightens its folds below the lip. The hem hangs slightly
  // unevenly and each knotted fringe starts on the edge of the cloth.
  const rows=[]
  for(let i=0;i<=20;i++){
    const s=i/20,r=3.102+.626*s
    const h=r<3.472?37.65+.134*(r-2.944)/.528:37.784+.196*(r-3.472)/.35
    const fold=.021*sn(1.17*i)+.011*cs(.59*i+1.07)+.006*sn(2.02*i)
    const hem=37.201+.111*s+.015*cs(7*s)+.41*fold
    const x=15-r,z=-49
    const at=(depth,y,f)=>[x+f*(.023*sn(4*s+.39)-.013),y,z+depth]
    const drape=(d,y)=>at(.167+d+fold*(1+.34*(h-y)),y,(h-y)*1.5)
    rows.push([at(-.43,37.6+.29*fold,0),at(-.193,37.613+.21*(h-37.6)+.36*fold,0),
      at(-.081,h-.068+.28*fold,0),at(-.038,h+.018+.33*fold,0),
      at(.044,h+.036+.43*fold,0),at(.12,h+.021+.31*fold,0),
      at(.154+.54*fold,h-.028,0),drape(-.002,h-.138),
      drape(.002,hem+.151),drape(.005,hem+.129),drape(.006,hem+.105),
      drape(.009,hem+.051),drape(.011,hem+.03),drape(.013,hem)])
  }
  const ivory='#f2dfbc:10',sea='#246c6d:10'
  fittedCloth(g,rows,(i,j)=>j===8||j===11?'#ae7643:10':j===10?sea:i===0||i===19?'#d1ad7d:10':ivory)
  for(let i=0;i<20;i++){
    const a=rows[i][13].slice(0,3),b=rows[i+1][13]
    const along=f=>a.map((v,k)=>v+f*(b[k]-v))
    const tip=along(.5)
    tip[0]+=.009*sn(i*2.12);tip[1]-=.067+.013*cs(i*1.48);tip[2]+=.007
    g.tri(along(.06),along(.78),tip,'#e5cca3:10')
  }
}

// A smoked bronze mirror behind the cocktail station, framed by two
// shallow, illuminated drinks niches. The central inlay continues the
// island panorama of the dining room in hammered brass and dark malachite.
function drinks(g){
  const x=15.24,y=38.725
  strip(g,x,y,-56.999,9.46,1.28,'#804325:2')
  for(let i=0;i<9;i++){
    const t=x+(i-4)*1.048
    strip(g,t,y,-56.98,1.027,1.228,i%2?'#493e33:1':'#5f4b35:1')
  }
  strip(g,x,y,-56.932,4.33,1.235,'brass')
  strip(g,x,y,-56.922,4.272,1.179,'#acd8cc:8')
  const at=(i,j,base)=>{
    const t=i/28
    let h=38.905-.211*j+.127*sn(9.15*t+1.76*j)+.057*sn(22.8*t+1.89*j)+.048*cs(41.5*t+4.33*j)
    return [x-2.11+4.22*t,base?38.155:h,-56.91+j*.01]
  }
  for(let j=0;j<3;j++) for(let i=0;i<28;i++)
    g.quad(at(i,j,0),at(i+1,j,0),at(i+1,j,1),at(i,j,1),['#dfb574:2','#4e7877:8','#143039:8'][j])
  for(let i=0;i<20;i++){
    const sun=j=>[x+.934+.136*cs(j*tau/20),39.095+.136*sn(j*tau/20),-56.917]
    g.tri([x+.934,39.095,-56.917],sun(i),sun(i+1),'#fecd84:5')
  }
  // Broken gold leaf reflections across a narrow band of enamel sea.
  strip(g,x,38.245,-56.882,4.218,.18,'#185261:8')
  for(let i=0;i<4;i++)
    strip(g,x+.934+.033*sn(i*4),38.313-i*.042,-56.873,[.16,.291,.203,.377][i],.013,'gold')
  for(const s of [-1,1]){
    const q=x+s*3.45
    for(const d of [-1,1]) g.box(q+d*1.233,y,-56.77,.044,1.231,.493,'brass')
    g.box(q,38.664,-56.792,2.44,.047,.419,'#463327:2')
    strip(g,q,38.65,-56.572,2.423,.02,'light')
    strip(g,q,38.098,-56.552,2.43,.037,'brass')
    for(let j=0;j<2;j++) for(let i=0;i<5;i++){
      const t=q-.86+i*.266+(i>2?.522:0)+.048*sn(i+7*s)
      const h=38.08+j*.614
      const neck=h+.282+.094*cs(i*1.74+2.12*j+s*1.8)
      const m=['#164642:1','#824629:1','#8c6326:2','#163e3d:1','#394531:1'][(i+2*j+2*s+5)%5]
      const radius=.064+.016*sn(i*1.3-s)
      // Profiles use the same curved normal basis as the main pendant.
      // The timber back conceals the rear two faces of each bottle.
      const point=(u,level)=>{
        const r=level>1?radius*.39:radius,b=pi*u/4
        return [t+r*cs(b),[h,neck-.108,neck-.055,neck][level],-56.642+.036*cs(i*5)+r*sn(b),cs(b),0,sn(b)]
      }
      for(let k=0;k<4;k++) for(let n=0;n<3;n++)
        g.quad(point(k,n),point(k+1,n),point(k+1,n+1),point(k,n+1),n===2?'brass':m)
      strip(g,t,h+.093,-56.636+.036*cs(i*5)+radius,radius*1.38,.069,i%2?'#e9d1a7:10':'#ad8656:2')
    }
  }
}

// Long mohair roll. The fabric gathers into a recessed covered button
// inside each end cap, then turns over a champagne-coloured cord.
function bolster(g,x,y,z){
  const cloth='#245c60:10',cord='#edcd93:10',button='#b7794c:10'
  const colors=[button,'#367477:10',cord,'#bb915c:10',cloth,'#bb915c:10',cord,'#367477:10',button]
  // Axial distance, radius and the two components of the curved normal.
  const end=[[.724,.023,1,0],[.752,.123,1,.18],[.743,.146,.45,1],[.722,.141,0,1]]
  const profile=a=>{
    const c=cs(a),s=sn(a)
    const side=k=>end.map(([u,r,n,b])=>[x+k*u,y+.95*r*c,z+r*s,k*n,b*c/.95,b*s])
    return [...side(-1),...side(1).reverse()]
  }
  padded(g,12,[x-.724,y,z,-1,0,0],[x+.724,y,z,1,0,0],profile,colors)
}

// A shallow enamel catchall with one lifted tip and a fine gilt lip.
function dish(g,x,y,z){
  const row=i=>{
    const a=i*tau/12,u=cs(a),v=sn(a)
    const h=.054+.034*u+.019*cs(2*a)
    const p=(r,t)=>[x+r*(.174*u-.037*v),y+t,z+r*(.06*u+.105*v*(1-.32*u))]
    const foot=p(.45,0),lip=p(1,h),edge=p(.94,h+.002),well=p(.55,.017)
    // Keep the rim crisp against the curved glaze on either side.
    const dx=.174*v+.037*u,dz=.06*v-.105*(u-.32*cs(2*a))
    const slope=(q,s)=>[...q,s*dz,.016,-s*dx]
    return [slope(foot,h),slope(lip,2*h),lip,edge,slope(edge,2*(h-.015)),slope(well,.012)]
  }
  const first=row(0),base=[x,y+.012,z,0,1,0]
  let a=first
  for(let i=1;i<=12;i++){
    const b=i===12?first:row(i)
    g.quad(a[0],b[0],b[1],a[1],'#70472d:2')
    g.quad(a[2],b[2],b[3],a[3],'gold')
    g.quad(a[4],b[4],b[5],a[5],'#347778:9')
    g.tri(a[5],b[5],base,'#20575d:9')
    a=b
  }
}

function bedroom(g) {
  // The ocean-facing upper sleeping gallery is reached via a lit,
  // full-width staircase. Preserve standing headroom on both levels.
  block(g,13.5,39.81,-60.75,20.68,.38,11.82,'ivory')
  g.box(13.5,39.595,-60.75,20.58,.055,11.72,'oak')
  for(const y of [39.615,39.965]) g.box(16.89,y,-54.82,13.66,.067,.094,'brass')
  g.box(16.89,39.55,-54.84,13.66,.072,.077,'light')
  for(let i=0;i<16;i++) {
    const z=-48.64-.4*i,h=37+(i+1)*.1875,x=8.92
    block(g,x,h-.094,z,2.32,.188,.4,'oak')
    strip(g,x,h-.045,z+.204,2.32,.052,'brass')
    strip(g,x,h-.112,z+.205,2.11,.028,'light')
    if(i%3===0) for(const k of [-1,1]) {
      g.tube([x+k*1.13,h,z],[x+k*1.13,h+1,z],.032,'brass',6)
      g.solid(x+k*1.13,h+.44,z,.08,.89,1.19)
    }
  }
  for(const x of [7.79,10.05]){
    g.tube([x,38.06,-48.36],[x,41.065,-54.79],.058,'brass',10)
    g.tube([x,37.35,-48.36],[x,40.355,-54.79],.035,'brass',7)
  }
  for(const [x,w] of [[5.46,4.53],[16.92,13.70]]){
    for(const h of [40.08,40.38,41.06]) g.box(x,h,-54.89,w,h>41?.082:.025,.066,'brass')
    for(let i=0;i<=Math.round(w/1.6);i++) g.box(x-w*.5+w*i/Math.round(w/1.6),40.52,-54.89,.035,1.06,.036,'chrome')
    g.solid(x,40.52,-54.89,w,1.04,.084)
  }
  // Carbide-lit stringers close the underside of the stairs.
  for(const u of [7.94,9.9]) g.box(u,38.337,-51.63,.135,.28,7.03,'walnut',0,.438)
  // Slatted walnut headboard, pleated linen, reading lamps and a burnt
  // sienna wool runner hanging over both sides of the upper bed.
  const x=15,z=-58.42
  block(g,x,41.52,z-1.95,8.03,3,.27,'walnut')
  for(let i=-6;i<=6;i++) {
    const u=x+i*.42
    g.box(u,41.51,z-1.78,.407,2.81,.13,'#dbc7ae:10',0,0,0,0)
    strip(g,u-.201,41.51,z-1.711,.019,2.81,'#9a6d4f:10')
    strip(g,u+.192,41.51,z-1.711,.019,2.81,'#f1dbc3:10')
  }
  g.box(x,42.93,z-1.68,5.53,.042,.078,'light')
  block(g,x,40.23,z,3.62,.46,3.29,'walnut')
  g.box(x,40.523,z,3.71,.15,3.32,'brass')
  g.box(x,40.66,z,3.75,.33,3.31,'fabric')
  g.box(x,40.888,z+.31,3.81,.18,2.71,'white',0,0,0,.057)
  g.box(x,41,z+1.03,3.84,.07,.85,'#b75c3d:10',0,0,0,.028)
  for(const side of [-1,1]){
    inlay(g,x,41.039,z+1.03+side*.286,3.821,.034,'#e6b77d:10')
    inlay(g,x,41.04,z+1.03+side*.347,3.819,.012,'#ecd2a1:10')
  }
  bolster(g,x,41.104,z-.204)
  for (const k of [-1,1]){
    for(let i=0;i<7;i++) strip(g,x+k*(2.84+i*.166),41.51,z-1.802,.045,2.91,i%2?'#ae7451:4':'#b58153:2')
    pillow(g,x+k*.837,41.26,z-1.331,-pi/2-k*.036,.041*k,.795,.445,1.12,.28,k,'#f9f3e7:10','#d6bd99:10')
    pillow(g,x+k*.665,41.218,z-.938,-pi/2+k*.086,-.038*k,.625,.324,.96,.34,k+3,'#e9dac7:10','#bc936c:10')
    pillow(g,x+k*.331,41.181,z-.533,-pi/2+k*.184,.035*k,.317,.241,.76,.269,k+6,k<0?'#216568:10':'#b85d3c:10','#efc28d:10')
    g.box(x+k*1.914,40.819,z+1.03,.042,.42,.85,'#bd4e2a')
    const u=x+k*2.55
    block(g,u,40.34,z-1.05,1.03,.68,.95,'walnut')
    g.box(u,40.71,z-1.05,1.09,.064,1.01,'stone')
    for(let j=0;j<2;j++) {
      g.box(u,40.173+j*.32,z-.558,.984,.28,.047,'oak')
      g.box(u,40.20+j*.32,z-.52,.44,.029,.055,'brass')
    }
    // Bottle-green glazed lamp bodies taper into the original shades.
    sweep(g,u,z-1.05,0,tau,10,[[.143,40.742],[.153,40.775],[.189,40.89],[.163,40.98],[.052,41.144],[.039,41.29]],
      ['brass','#154549:9','#226364:9','#307270:9','brass'],.88,true)
    sweep(g,u,z-1.05,0,tau,12,[[0,41.73],[.28,41.73],[.39,41.31],[.39,41.27],[0,41.27]],['brass','fabric','brass','light'])
    if(k>0) dish(g,u+.274,40.742,z-.758)
  }
  // A potted areca crowns the overhanging corner of the sleeping loft.
  sweep(g,19.3,-56.52,0,tau,12,[[.37,40],[.42,40.12],[.485,40.76],[.475,40.80],[0,40.80]],['brass','ivory','gold','walnut'])
  g.solid(19.3,40.4,-56.52,.83,.8,.83)
  for(let j=0;j<19;j++){
    const a=j*2.399,h=1.03+.85*(j%5)/4,r=1.64-.74*(j%5)/4
    const loc=(u,w)=>[19.3+r*u*u*cs(a)-w*sn(a),40.76+h*sn(u*1.98)-.17*Math.abs(w),-56.52+r*u*u*sn(a)+w*cs(a)]
    for(let i=0;i<4;i++)for(const k of [-1,1]){
      const l=i/4,t=(i+1)/4,m=j%3?'leaf':'#477a35:6'
      const a=loc(l,0),b=loc(t,0),c=loc(t,.15*sn(t*pi)*k),d=loc(l,.15*sn(l*pi)*k)
      if(!i) g.tri(a,b,c,m)
      else if(i===3) g.tri(a,b,d,m)
      else g.quad(a,b,c,d,m)
    }
  }
  // Full-height dressing room behind the bed.
  block(g,13.6,41.42,-66.34,17.54,2.84,.72,'oak')
  for(let i=0;i<15;i++){
    const u=5.51+i*1.15
    strip(g,u,41.44,-65.958,1.132,2.8,i%2?'oak':'teak')
    g.box(u+(i%2?.49:-.49),41.41,-65.93,.038,.68,.063,'brass')
  }
  // Cocktail station and polished cabinet set into the alcove below.
  block(g,16.9,38.28,-57.17,13.66,2.56,.3,'stone')
  block(g,15.22,37.495,-56.49,9.47,.99,1.03,'walnut')
  g.box(15.22,38.03,-56.49,9.56,.093,1.11,'stone')
  for(let j=0;j<8;j++){
    const xx=11.1+1.17*j
    strip(g,xx,37.49,-55.959,1.145,.91,'oak')
    g.box(xx,37.77,-55.93,.324,.033,.062,'brass')
  }
  g.box(15.21,39.38,-56.85,9.49,.048,.11,'light')
  drinks(g)
  for(const u of [10.52,20.05,23.4]) block(g,u,38.31,-55.95,.23,2.62,1.95,'walnut')
  g.box(21.75,38.38,-56.28,2.19,2.22,.79,'brass')
  g.box(21.75,38.38,-55.874,1.96,2,.043,'black')
  for(let i=0;i<4;i++){
    g.box(21.75,37.66+i*.48,-55.77,1.88,.438,.21,'walnut')
    g.box(21.75,37.77+i*.48,-55.65,.63,.058,.065,'brass')
  }
  g.solid(21.75,38.38,-56.16,2.19,2.22,1.06)
}

function spa(g){
  // Recessed terrace whirlpool with a spillway facing the salon.
  const x=25.94,z=-50.33
  sweep(g,x,z,0,tau,28,[[1.5,37.01],[1.55,37.105],[1.61,37.66],[1.58,37.76],[1.38,37.76],[1.34,37.69],[0,37.69]],
    ['brass','stone','white','stone','pearl','water'],1.33)
  for(let i=0;i<25;i++){
    const a=i*tau/25,r=1.09+.16*sn(i*4)
    const point=(b,d,h)=>[x+d*cs(b),h,z+1.33*d*sn(b)]
    g.tri(point(a,r,37.72),point(a+.18,r*.9,37.72),point(a+.13,r,37.76+.035*cs(i*3)),'foam')
  }
  for(let i=-5;i<=5;i++){
    const edge=(k,y,r)=>[x-r*cs(k*.075),y,z+r*sn(k*.075)*1.33]
    g.quad(edge(i,37.77,1.6),edge(i+1,37.77,1.6),edge(i+1,37.096,1.75),edge(i,37.096,1.75),i%3?'#61b7bd:1':'#89d1d3:1')
  }
  g.solid(x,37.375,z,3.11,.75,3.97)
}
function dining(g) {
  const x=15.8,z=-36.96
  sweep(g,x,z,0,tau,28,[[0,37.015],[3.99,37.015],[4.08,37.015],[4.29,37.015]],['#c9d6c1','brass','#438284'],.76)
  sweep(g,x,z,0,tau,20,[[.92,37.025],[1.03,37.09],[.64,37.28],[.64,37.62],[1.19,37.76],[2.75,37.76],[2.78,37.82],[2.75,37.9],[0,37.9]],
    ['brass','walnut','walnut','brass','walnut','brass','ivory','stone'],.49)
  g.solid(x,37.46,z,5.02,.88,2.43)
  bloom(g,x,37.904,z,1.16)
  for(const side of [-1,1]) for(let i=-1;i<=1;i++) {
    const q=x+1.54*i,t=z+side*(i===0?1.84:1.61)
    sweep(g,q,t,0,tau,8,[[.337,37.026],[.327,37.072],[.084,37.109],[.079,37.442],[.375,37.446],[.466,37.489],[.461,37.559],[.387,37.61],[0,37.619]],
      ['brass','#875b3c:2','#834728:4','walnut','#155258:10','#216869:10','#377572:10','#377572:10'],.88,true)
    // Bent timber shells cup the seat. A thin polished bead traces the
    // top and wraps a layer of deep teal upholstery on the inside.
    const chair=(u,h,depth)=>{
      const a=(u/6-.5)*2.46
      const v=cs(a)
      return [q+.51*sn(a),37.448+h*(.529+.205*v),t+side*(.46*v+.094*h+depth),sn(a),-.145,side*v]
    }
    for(let j=0;j<6;j++){
      g.quad(chair(j,0,0),chair(j+1,0,0),chair(j+1,.951,0),chair(j,.951,0),'#214d4e:11')
      g.quad(chair(j,.951,0),chair(j+1,.951,0),chair(j+1,1,.014),chair(j,1,.014),'brass')
      g.quad(chair(j,1,.014),chair(j+1,1,.014),chair(j+1,1,-.075),chair(j,1,-.075),'#d3a963:2')
      g.quad(chair(j,0,-.075),chair(j+1,0,-.075),chair(j+1,1,-.075),chair(j,1,-.075),'#3f7b77:10')
    }
    for(const j of [0,6]) g.quad(chair(j,0,0),chair(j,1,.014),chair(j,1,-.075),chair(j,0,-.075),'#1b4c4e:11')
    g.solid(q,37.56,t,.91,1.12,.78)
    const dish=z+(t-z)*.52
    sweep(g,q,dish,0,tau,12,[[0,37.912],[.286,37.937],[.3,37.942]],['white','gold'])
    inlay(g,q+.37,37.91,dish,.036,.38,'chrome')
    inlay(g,q-.37,37.91,dish,.032,.38,'chrome')
  }
  // Fluted wall and floating mahogany sideboard with gold drawer pulls.
  block(g,15.8,39.93,-30.39,13,5.86,.4,'#8f5a3a')
  for(let i=0;i<26;i++) strip(g,9.55+.5*i,39.92,-30.598,.063,5.68,i%5?'oak':'brass')
  block(g,x,37.57,-31.06,9.1,1.14,.89,'walnut')
  g.box(x,38.2,-31.1,9.24,.15,.98,'stone')
  for(let i=0;i<6;i++){
    const a=x-3.75+i*1.5
    strip(g,a,37.61,-31.513,1.46,.93,'teak')
    g.box(a,37.74,-31.558,.48,.055,.1,'brass')
  }
  // Framed archipelago triptych with layered mountain silhouettes.
  for(let k=-1;k<=1;k++){
    const q=x+k*2.98
    g.box(q,40.32,-30.78,2.82,3.02,.16,'brass')
    g.box(q,40.32,-30.874,2.72,2.92,.03,'#8bdad8')
    if(k===0){
      const sun=a=>[q+.54+.375*cs(a),40.92+.375*sn(a),-30.895]
      for(let i=0;i<20;i++)
        g.tri([q+.54,40.92,-30.895],sun((i+1)*tau/20),sun(i*tau/20),'#ffcb78:9')
    }
    for(let j=0;j<3;j++) for(let i=0;i<10;i++){
      const at=(n,base)=>{
        const t=(k+1)*10+n
        const h=40.28-j*.42+.36*sn(t*.57+j*1.41)+.17*cs(t*.93+j)
        return [q-1.352+n*.2704,base?38.875:h,-30.90-.012*j]
      }
      g.quad(at(i,true),at(i,false),at(i+1,false),at(i+1,true),['#4d9fa0','#20657a','navy'][j])
    }
  }
}

function veranda(g) {
  block(g,26,36.9,-48.5,4,.2,37,'teak')
  for(let i=1;i<12;i++){
    const x=24+i/3
    g.quad([x,37.005,-66.99],[x+.015,37.005,-66.99],[x+.015,37.005,-30.01],[x,37.005,-30.01],'#765331')
  }
  const edge=27.85
  g.box(edge,37.12,-48.5,.17,.24,37,'pearl')
  for(const y of [37.43,37.73,38.04]) g.box(edge,y,-48.5,.038,.038,37,'chrome')
  g.tube([edge,38.18,-67],[edge,38.18,-30],.073,'teak',9)
  for(let i=0;i<=16;i++) g.box(edge,37.65,-66.93+36.86*i/16,.094,1.04,.085,'chrome')
  g.solid(edge,37.6,-48.5,.19,1.2,37)
  for(const z of [-66.94,-30.06]) {
    g.solid(26,40.16,z,4,6.32,.14)
    g.box(27.34,40.22,z,1.32,6.44,.11,'pearl')
  }
  // Full-height openings framed by gathered linen curtains, tied at waist
  // level. The open bays allow unobstructed movement onto the verandah.
  g.box(23.94,43.02,-48.5,.48,.87,36.97,'oak')
  g.box(23.68,42.63,-48.5,.066,.08,36.84,'light')
  for(const y of [40.31,41.89]){
    g.box(23.97,y,-48.5,.151,y>41?.061:.19,36.7,'#44332a:2')
    g.box(23.879,y-.065,-48.5,.054,.038,36.7,'brass')
  }
  for(let k=0;k<5;k++)for(let j=1;j<3;j++) g.box(24,41.451,-66.49+7.19*(k+j/3),.085,2.163,.072,'#453733:2')
  for(let k=0;k<6;k++){
    const z=-66.49+7.19*k
    block(g,24,39.8,z,.22,5.6,.27,'walnut')
    // The tied-back fabric projects past the mullion at eye level.
    // Leave the entire centre of each bay clear for the terrace.
    g.solid(23.64,38.77,z,.54,3.46,.83)
    for(const s of [-1,1]){
      if(k===0&&s<0||k===5&&s>0) continue
      const p=(i,j)=>{
        const width=[.76,.26,1.21][j],h=[37.045,38.62,42.6][j]
        return [23.69-(i%2)*.17-(j===1?.1:0),h,z+s*(.07+i*.125*width)]
      }
      for(let i=0;i<8;i++) for(let j=0;j<2;j++)
        g.quad(p(i,j),p(i+1,j),p(i+1,j+1),p(i,j+1),i%2?'ivory':'#deccb0')
      g.box(23.516,38.62,z+s*.2,.258,.122,.32,'brass')
    }
  }
  for(let i=0;i<2;i++) {
    const z=-61.05+2.17*i
    for(const s of [-1,1]) g.box(25.99,37.2,z+s*.436,2.38,.4,.089,'walnut')
    g.box(26.28,37.471,z,1.72,.182,.996,'ivory')
    g.box(25.1,37.706,z,.9,.17,.99,'ivory',0,0,-.62)
    g.box(26.45,37.586,z,.69,.052,1,'teal')
    for(const s of [-1,1]) g.box(26.45+s*.21,37.617,z,.035,.012,1,'white')
    g.solid(25.99,37.3,z,2.38,.6,1)
  }
}

function shell(g) {
  block(g,13.5,36.84,-48.5,21,.32,37,'oak')
  block(g,13.5,43.31,-48.5,21,.32,37,'ivory')
  for(const z of [-66.88,-30.12]) block(g,13.5,40.075,z,21,6.15,.24,'ivory')
  for(const x of [3.56,7.51,22.95]) {
    g.box(x,37.005,-48.5,.042,.009,36.73,'brass')
    g.box(x,43.005,-48.5,.37,.29,36.66,'oak')
    g.box(x,42.847,-48.5,.087,.027,36.6,'light')
  }
  for(let i=0;i<16;i++) {
    const z=-66.1+2.34*i
    g.quad([3.13,37.004,z],[23.98,37.004,z],[23.98,37.004,z+.014],[3.13,37.004,z+.014],'#c5b594')
    if(i%2) g.box(15.19,43.062,z,14.92,.175,.13,'oak')
  }
  for(const z of [-58.4,-42.7]) {
    g.box(15.2,42.894,z,14.97,.5,.49,'walnut')
    g.box(15.2,42.623,z,14.97,.042,.19,'brass')
  }
}

function gallery(g) {
  // Clear approach from the first stair landing. The floor and overhead
  // beam stop at the edge of the well so both flights keep their headroom.
  block(g,-19,36.84,-43.5,6,.32,7,'stone')
  block(g,-6.5,36.84,-43,19,.32,5,'stone')
  block(g,-21.87,40.06,-43.5,.26,6.12,7,'ivory')
  // Walk through to the head of the music hall stair.
  block(g,-19,41.62,-40.12,5.74,3,.24,'walnut')
  block(g,-16.12,40.06,-46.25,.24,6.12,1.5,'ivory')
  block(g,-16.12,40.06,-40.25,.24,6.12,.5,'ivory')
  block(g,-6.5,40.06,-45.38,19,6.12,.24,'ivory')
  block(g,-6.5,40.06,-40.62,19,6.12,.24,'ivory')
  block(g,-6.5,41.64,-43,19,.35,4.52,'oak')
  block(g,3.13,40.06,-56.13,.26,6.12,21.74,'ivory')
  block(g,3.13,40.06,-35.37,.26,6.12,10.74,'ivory')
  block(g,3.13,42.25,-43,.26,1.8,4.52,'walnut')
  inlay(g,-7.72,37.014,-43,21.43,3.31,'#172f49:10')
  for(const z of [-44.43,-41.57]) inlay(g,-7.72,37.023,z,21.42,.072,'#c69759:10')
  for(const z of [-45.16,-40.84]) {
    g.box(-6.5,37.24,z,18.97,.48,.18,'walnut')
    strip(g,-6.5,37.52,z+(z< -43?.09:-.09),18.97,.052,'brass')
    g.box(-6.5,41.35,z,18.97,.15,.21,'light')
    g.box(3.1,39.16,z,.49,4.32,.24,'walnut')
    g.box(3.36,39.16,z,.05,4.32,.071,'brass')
  }
  for(let i=0;i<5;i++) {
    const x=-15.54+i*4.47
    g.box(x,41.36,-43,.4,.18,4.54,'walnut')
    g.box(x,41.25,-43,.11,.046,1.23,'light')
    for(const z of [-45.14,-40.86]) g.box(x,39.45,z,.33,3.85,.21,'oak')
  }
  // Alternating reading lights and a gilded, scalloped mirror over the
  // drinks console pick up the colours of the shell over the bed.
  for(let i=0;i<4;i++) {
    const x=-13.33+i*4.47
    const z=i%2?-45.12:-40.88
    g.box(x,39.32,z,.35,.94,.16,'brass')
    g.box(x,39.32,z+(i%2?.105:-.105),.26,.73,.088,'light')
  }
  block(g,3.87,37.48,-35.88,1.09,.96,5.43,'walnut')
  g.box(3.91,38,-35.88,1.18,.116,5.53,'stone')
  for(let j=0;j<4;j++) {
    const q=-37.9+j*1.34
    facing(g,4.424,37.51,q,1.29,.79,'oak')
    g.box(4.462,37.62,q,.09,.055,.43,'brass')
  }
  for(let j=0;j<32;j++) {
    const a=j*tau/32,b=(j+1)*tau/32
    const p=(t,r)=>[3.302,39.95+1.51*r*sn(t),-35.88+2.47*r*cs(t)]
    g.tri(p(0,0),p(a,.91),p(b,.91),'glass')
    g.quad(p(a,.91),p(b,.91),p(b,1),p(a,1),j%2?'brass':'gold')
    g.tri(p(a,1),p(b,1),p((a+b)*.5,1.09),'brass')
  }
  // Portside library with illuminated shelves and leather-bound volumes.
  block(g,3.97,39.08,-50.36,1.35,4.16,7.68,'walnut')
  g.solid(4.86,38.98,-50.36,.46,3.96,7.74)
  for(let j=0;j<5;j++) {
    const y=37.46+j*.78
    g.box(4.84,y,-50.36,.48,.1,7.74,'oak')
    facing(g,5.091,y-.041,-50.36,7.72,.024,'brass')
    for(let k=0;k<4;k++){
      const z=-53.14+1.71*k+.39*sn(k*1.4+j*1.72)
      const m=['#287373','#a5532d:11','navy','#b9563b:11','teak'][(k+j)%5]
      const h=.4+.105*cs(k+j*3)
      // Shelves close the bottom, timber closes the back. Only the end
      // papers, foil spine and page block are visible from the gallery.
      const y0=y+.05,y1=y0+h
      facing(g,4.991,y0+.5*h,z,.832,h,m)
      for(const s of [-1,1]) strip(g,4.817,y0+.5*h,z+s*.416,.348,h,m)
      inlay(g,4.817,y1,z,.348,.832,'#d7c4a0:10')
      facing(g,4.997,y1-.084,z,.831,.027,'brass')
      for(const s of [-1,1]) facing(g,4.996,y0+.5*h,z+s*.142,.018,h,'#4a3524:11')
    }
  }
}
export function draw(g) {
  shell(g)
  gallery(g)
  veranda(g)
  salon(g)
  bedroom(g)
  spa(g)
  dining(g)
  for(const p of [[21.56,-64.29,.9],[21.3,-54.02,.9],[21.6,-32.08,1.09],[6.16,-54.29,.97],[5.2,-32.43,1.32]]) planter(g,p[0],p[1],p[2])
}

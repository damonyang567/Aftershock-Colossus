// The breach is a single ship-local effect. The motion pass controls the
// release, lateral advance, drawdown and fall of the sheet over the sheer.
export function draw(g) {
  const sin=Math.sin, cos=Math.cos, tau=2*Math.PI
  let seed=55871
  function rand(){seed=(seed*16807)%2147483647;return seed/2147483647}
  function drop(x,y,z,r,h,m){
    const a=[x+r,y,z-r*.32],b=[x-r*.69,y,z-r*.75],c=[x-r*.24,y,z+r]
    const d=[x+r*.27,y+h,z]
    g.tri(a,b,d,m);g.tri(b,c,d,m);g.tri(c,a,d,m);g.tri(a,c,b,m)
  }
  // Tessellate the actual aperture into tapered safety-glass chips. Points
  // start on the pane, so their apparent speed is independent of framerate.
  // Slivers of pale bevel along the broken edges catch the sunlight.
  // Seven hundredths of a millimetre in x separates neighbouring IDs.
  // The added 20 microns of bevel stay below half that interval, even
  // after the vertices round to float32. No per-particle buffer is needed.
  let chipId=0
  const chip=(a,b,c,i)=>{
    const x=13.001+.00007*chipId++
    const mid=[x,(a[1]+b[1]+c[1])/3,(a[2]+b[2]+c[2])/3]
    const cut=(q,k)=>[x,mid[1]+k*(q[1]-mid[1]),mid[2]+k*(q[2]-mid[2])]
    const k=.24+.26*Math.abs(sin((i+1)*16.2))
    const A=cut(a,k),B=cut(b,k),C=cut(c,k)
    const bevel=q=>[x+.00002,mid[1]+.915*(q[1]-mid[1]),mid[2]+.915*(q[2]-mid[2])]
    const clip=(a,b,f)=>[x,a[1]+f*(b[1]-a[1]),a[2]+f*(b[2]-a[2])]
    const V=clip(C,B,.13+.29*(.5+.5*cos(chipId*9.21)))
    const W=clip(C,A,.09+.31*(.5+.5*sin(chipId*3.23)))
    const D=bevel(A),E=bevel(B),F=bevel(V),H=bevel(W)
    g.quad(D,E,F,H,'glass')
    g.quad(A,B,E,D,i%3?'#e6ffff:2':'#8fc3d1:2')
    g.quad(B,V,F,E,'#478391:2')
    g.quad(V,W,H,F,'#e7ffff:2')
    g.quad(W,A,D,H,i%4?'#9cdded:2':'#ecfcf9:2')
  }
  g.tag(26)
  const cols=25,rows=6
  let prev
  for(let j=0;j<=rows;j++){
    const row=[]
    for(let i=0;i<=cols;i++){
      const u=(i+(i&&i<cols ? .82*(rand()-.5) : 0))/cols
      const v=(j+(j&&j<rows ? .78*(rand()-.5) : 0))/rows
      row.push([13.001,44.055+1.248*v,-13.99+6.98*u])
      if(j&&i){
        const a=prev[i-1],b=prev[i],c=row[i],d=row[i-1]
        if(rand()<.5){chip(a,b,c,i+j);chip(a,c,d,i*j)}
        else{chip(a,b,d,i+j); chip(b,c,d,i*j)}
      }
    }
    prev=row
  }
  // A bowing hydraulic jump, followed by the thin tail of the surge.
  // Offsetting adjacent sections folds the crest back over a hollow face.
  const profile=[[13,1.216],[13.38,1.113],[13.87,.871],[14.48,.633],[15.28,.444],
    [16.17,.353],[17.15,.37],[18.02,.50],[18.91,.705],[19.51,.924],
    [20.21,1.173],[20.84,1.34],[21.42,1.428],[21.99,1.372],[22.37,1.165],
    [22.43,1.012],[22.29,.947],[22.16,.824],[22.22,.61],[22.69,.39],
    [23.37,.302],[24.12,.368],[24.87,.271],[25.63,.333],[26.39,.462],
    [27.14,.564],[27.59,.456],[28.02,.366]]
  const last=profile.length-1
  function flow(i,v){
    const [x,h]=profile[i],t=(x-13)/15, w=sin(Math.PI*t)
    const bend=w*(.71-1.21*v*v+.22*sin(5.3*v+1.04)+.096*cos(14*v+i*.19))
    const side=Math.abs(v)
    const scallop=w*(.21*sin(i*.83+v*3.2)+.12*cos(i*1.57-v*1.9))
    const z=-10.5+v*(3.44+.83*w+scallop)+.27*sin(t*6.28)*w
    const edge=Math.max(0,1-side**5)
    const lip=Math.exp(-((i-13)**2)*.054)
    const body=h*(1-.26*Math.min(1,t*4))+lip*(.09+.14*sin(v*4.1-.33))
    const depth=body*(.53+.47*edge)+.048*w*sin(12*v+i*.73)+.035*w*cos(23*v+i*.22)
    // The lip rolls over in deep water. In the shallow side shoals the
    // fold opens out, avoiding an inverted crease in the thin fringe.
    const shoal=i>13&&i<19?(21.99+(i-13)*.14-x)*side**3:0
    return [x+bend+shoal,44+Math.max(.07,depth*(1-.81*side**12*w)),z]
  }
  // Offsets from an eighth-metre grid are the two radii of each bead.
  // Store a contact position, then advect its centre as one rigid particle.
  // XY/Z on the interpolated local normal gives a perspective-correct UV
  // for the glint, meniscus and silhouette, at two triangles per droplet.
  g.tag(23)
  // These tints are pattern seeds, never visible colours. Vary the spacing
  // of neighbouring flecks without consuming the scene's random sequence.
  const seeds=[]
  for(let i=0;i<128;i++){
    const rgb=0x1000000|((0x17afe2+0x9e3779*i)&0xffffff)
    seeds.push('#'+rgb.toString(16).slice(1)+':5')
  }
  function spray(x,y,z,r,h,cluster){
    const a=Math.round(x*8)/8,b=Math.round(y*8)/8
    const at=(i,j)=>[a+r*i,b+h*j,z,i,j,1]
    g.quad(at(-1,-1),at(1,-1),at(1,1),at(-1,1),cluster?seeds[Math.floor(-z*3713)%seeds.length]:'foam')
  }
  for(let j=0;j<2570;j++){
    // Three separate fans: initial rupture, crest and the spray kicked
    // over the rail. Their vertices double as compact emission records.
    const burst=j<755,edge=j>=2080
    const v=2*rand()-1
    // Give the crest four times the grid precision so even the tapering
    // ends spray from the surface. Its encoded x stays between 17 and 24.
    const p=burst?[13,44.625,-10.5+3.49*v]:edge?[28,44.625,-10.5+3.92*v]:flow(13,v)
    if(!burst&&!edge){
      p[0]=20+4*(p[0]-22)
      p[1]=44.625+4*(p[1]-44.625)
    }
    const cluster=j%7<4
    const r=cluster?.028+.028*rand():.003+.0125*rand()**2
    spray(p[0],p[1],p[2],r,Math.min(.058,r*(1.03+rand()*.67)),cluster)
  }
  // Tearing at the jambs sends two denser, curling fans above the main
  // crest. Mark their emission records with an unused grid point, so
  // they can follow separate ballistic paths without another draw pass.
  // Use a separate sequence to keep all existing glass and foam in place.
  let froth=76817
  const mist=()=>{froth=froth*16807%2147483647;return froth/2147483647}
  for(let j=0;j<462;j++){
    const z=j<154 ? -14.38+7.76*(j+mist())/154 :
      (j<339 ? -13.42 : -8.03)+.76*(mist()+mist()-1)
    const r=.031+.024*mist()**1.39
    spray(14.5,47,z,r,Math.max(r,.049+.008*mist()),true)
  }
  g.tag(9)
  // The mass behind the missing pane is exposed at impact. Until the
  // moving sheet widens, its short unconfined face rolls over the sill.
  for(let k=0;k<30;k++)for(let j=0;j<6;j++){
    const face=(i,d)=>[12.964,44.016+1.241*d/6,-14.+7*i/30,1,.46*d/6,.12*sin(i*2.1)]
    g.quad(face(k,j),face(k+1,j),face(k+1,j+1),face(k,j+1),'water')
  }
  // Run a central difference over the continuous grid. Sharing normals
  // between patches preserves the curl where the wave folds back on itself.
  const n=56
  const surface=[]
  for(let i=0;i<=last;i++){
    const row=[]
    for(let j=0;j<=n;j++)row.push(flow(i,2*j/n-1))
    surface.push(row)
  }
  for(let i=0;i<=last;i++)for(let j=0;j<=n;j++){
    const a=surface[Math.max(0,i-1)][j],b=surface[Math.min(last,i+1)][j]
    const c=surface[i][Math.max(0,j-1)],d=surface[i][Math.min(n,j+1)]
    const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2]
    const u=d[0]-c[0],v=d[1]-c[1],w=d[2]-c[2]
    surface[i][j].push(v*z-w*y,w*x-u*z,u*y-v*x)
  }
  for(let i=0;i<last;i++){
    for(let j=0;j<n;j++){
      g.quad(surface[i][j],surface[i][j+1],surface[i+1][j+1],surface[i+1][j],'water')
    }
    // A curved, thinning skirt meets the deck. The irregular final band
    // carries a broken bubble line, with a little wet wood showing through.
    for(const s of [-1,1]){
      const rim=(k,j)=>{
        const a=flow(k,s),u=j/6
        const spread=Math.min(1,Math.max(0,(a[0]-13)*1.02))
        const w=.27+.092*sin(k*1.67)+.67*sin((a[0]-13)*.207)**2
        const foam=(.024+.014*sin(k*4.27))*sin(u*Math.PI)
        return [a[0]+spread*u*.097*sin(k*3.77),
          44.008+(a[1]-44.008)*(1-u)**2+foam,
          a[2]+s*u*spread*(w+.15*sin(k*2.73+u))]
      }
      for(let j=0;j<6;j++)g.quad(rim(i,j),rim(i+1,j),rim(i+1,j+1),rim(i,j+1),j>3?'#87d7db:3':'water')
    }
  }
  // A rounded leading face prevents a ruler-straight cut through the
  // water as the surge runs across the promenade.
  for(let j=0;j<n;j++){
    const front=(u,k)=>{
      const a=flow(last,u),t=k/5
      return [a[0]+t*(.13+.16*sin(14*u)+.066*sin(37*u)-.55*u*u),
        44.01+(a[1]-44.01)*(1-t*t),
        a[2]+u*t*.38]
    }
    const va=2*j/n-1,vb=2*(j+1)/n-1
    for(let k=0;k<5;k++)g.quad(front(va,k),front(vb,k),front(vb,k+1),front(va,k+1),'water')
  }
  // Torn, tapered little sheets peel off the curling lip. Most of the
  // froth is carried by the material itself, never by a second flat sheet.
  for(let j=0;j<118;j++){
    const i=j<78?13:2
    const p=flow(i,rand()*1.96-.98),w=.002+rand()*.005
    const dx=.28+rand()*1.89,dz=(rand()-.5)*1.02
    const h=.049+rand()**2*.28
    const arc=(t,s)=>[p[0]+dx*t,p[1]+4*t*(1-t)*h-.29*t,
        p[2]+dz*t+s*w*(1-.87*t)+.03*t*sin(13*t+j)]
    for(let k=0;k<4;k++){
      const a=k/4,b=(k+1)/4
      if(k>1&&rand()<.34)continue
      g.quad(arc(a,-1),arc(a,1),arc(b,1),arc(b,-1),'foam')
    }
  }
  // A second cloud traces the overboard fall. A single card carries
  // several flecks which gather into a veil at the waterline.
  g.tag(23)
  for(let i=0;i<611;i++){
    const z=-10.5+(rand()-.5)*8.3
    const r=.032+.025*rand()
    spray(31.5,10.875,z,r,r*.95,true)
  }
  // Cascading curtains follow gravity. Adjacent streams split into ribbons
  // as they accelerate, leaving open space and a feathered white fringe.
  g.tag(25)
  const falls=40
  let previousFall
  for(let j=0;j<falls;j++){
    const v=2*(j+.5)/falls-1,phase=rand()*tau,w=.077+.119*rand()
    const origin=flow(last,v),vel=.25+.75*rand()
    const fall=(t,s)=>{
      const flutter=.26*sin(t*18+phase)+.41*sin(t*8.4+j)
      return [origin[0]+(1-Math.exp(-t*4.2))*(3.25+.85*vel)+t*flutter,
        origin[1]-(origin[1]+.18)*t*t,
        origin[2]+s*w*(1-.25*t+.28*sin(t*19+phase))+.72*t*sin(t*9+phase)+v*t*2.34]
    }
    // A connected inner sheet feeds the finer detached runnels.
    if(previousFall)for(let k=0;k<16;k++){
      // Atmospheric breakup happens per pixel; cell-sized holes read
      // as rectangles when the camera is next to the falling water.
      const u=k/16,v=(k+1)/16
      const back=p=>[p[0]-.067,p[1],p[2]]
      g.quad(back(fall(u,0)),back(previousFall(u,0)),back(previousFall(v,0)),back(fall(v,0)),
        k<10&&j%5?'water':'#d2f5ff:7')
    }
    previousFall=fall
    for(let i=0;i<21;i++){
      const a=i/21,b=(i+1)/21
      if(i>16&&rand()<.061)continue
      const A=fall(a,-1),B=fall(a,1),C=fall(b,1),D=fall(b,-1)
      g.quad(A,B,C,D,'water')
      if(j%5===0||rand()<.064){
        const p=[B[0]+.03,B[1],B[2]-.053],q=[C[0]+.02,C[1],C[2]-.038]
        g.quad(B,p,q,C,j%2?'#c5f8fc':'foam')
      }
    }
  }
  // Broken water at the foot of the fall. Uneven concentric scallops
  // surround a low crown, with a second outer sheet reconnecting to sea.
  g.tag(24)
  for(let j=0;j<8;j++){
    const z=-14.93+1.25*j,x=31.61+sin(j*1.8)*.58
    const count=15,phase=rand()*tau
    const crown=(k,r)=>{
      const a=phase+k*tau/count,rad=1+.22*cos(a*3+phase)+.16*sin(a*7)
      const height=.54+.44*cos(a*5+phase)+.25*sin(a*3)
      return [x+cos(a)*rad*r,r<.7?.03:r<1.5?.31+height*.94:.04+.15*cos(3*a),z+sin(a)*rad*r]
    }
    for(let k=0;k<count;k++){
      const a=crown(k,.34),b=crown(k+1,.34),c=crown(k+1,1.08),d=crown(k,1.08)
      g.quad(a,b,c,d,k%3?'foam':'#9decf2')
      if(rand()>.29)g.quad(d,c,crown(k+1,1.61),crown(k,1.61),k%4?'#c4f8fa':'foam')
      const r=.04+.058*rand()
      drop(d[0],d[1]+rand()*.46,d[2],r,r*(2+rand()*2),'foam')
    }
  }
  for(let j=0;j<5;j++){
    const rad=1.95+.68*j,phase=rand()*tau
    const ring=(i,s)=>{
      const a=tau*i/72
      const r=rad+.31*sin(5*a+phase)+.21*sin(13*a+phase)+s*(.035+.102*(1+cos(9*a)))
      return [31.75+r*cos(a),.09+.061*sin(3*a+phase)+.021*s,-10.5+(r+3.58)*sin(a)]
    }
    for(let i=0;i<72;i++)if(rand()>.12+.08*j)
      g.quad(ring(i,-1),ring(i,1),ring(i+1,1),ring(i+1,-1),j%2?'#b7eeee':'foam')
  }
  // The remnants use the same release as the flying chips. Their source
  // plane is 5 cm behind the acrylic so the motion pass can distinguish
  // them from the indexed chips and leave them attached after the impact.
  g.tag(26)
  for(const side of [-1,1]){
    const edge=-10.5+side*3.5
    const pane=(u,y,dx=0)=>[12.95+dx,y,edge+side*u]
    const rim=[]
    for(let j=0;j<=23;j++){
      const y=44.05+1.246*j/23
      const depth=.057+.046*rand()+.32*rand()**2
      const x=.003+.025*rand()
      rim.push([pane(.009,y,.002),pane(-depth,y,x),pane(-depth+.018,y,x-.026)])
      if(!j)continue
      const a=rim[j-1],b=rim[j]
      g.quad(a[0],b[0],b[1],a[1],j%4?'#73becd:1':'#c6f2ea:1')
      g.quad(a[1],b[1],b[2],a[2],j%3?'#c5ffff:2':'chrome')
      g.tri(a[0],b[1],b[2],j%4?'#88d5de:1':'#e8ffff:7')
    }
    // Frost fracture rays branch into the surrounding intact acrylic.
    // The inner spark is thickest. The fractured end tapers below 1 mm.
    const ray=(u,y,len,slope,width,branches)=>{
      let a=pane(u,y,.011),b=pane(u,y+width,.011)
      const steps=branches?7:4
      for(let i=1;i<=steps;i++){
        const v=i/steps, d=len/steps
        u+=d*(.65+.35*rand())
        y+=d*(slope+.98*(rand()-.5))
        if(y<44.062||y>45.28||u>.976)break
        const h=.001+width*(1-v)
        const c=pane(u,y,.011),e=pane(u,y+h,.011)
        g.quad(a,b,e,c,i%4?'#e4ffff:7':'#abf2f2:2')
        if(branches&&i>1&&i<5&&rand()<.62)
          ray(u,y,len*(.12+.33*rand()),slope+(rand()<.5?-1:1)*(.55+1.2*rand()),width*.59,false)
        a=c;b=e
      }
    }
    for(let j=0;j<19;j++){
      const y=44.085+j*.063+.035*rand()
      ray(.017,y,.14+.77*rand(),(rand()-.5)*2.6,.008+.015*rand(),true)
    }
  }
  // Small scalloped teeth embedded in the channel remain safely below
  // the stair height. Their exposed shoulders sparkle after drainage.
  for(let i=0;i<61;i++){
    const z=-13.988+i*.114,w=.033+rand()*.077
    const a=[12.936,44.047,z],b=[12.967,44.047,z+w]
    const c=[12.949,44.047+.089*rand()**2,z+w*.43]
    const d=[12.931,44.047,z+w]
    g.tri(a,b,c,i%3?'glass':'#b1e8e7:1')
    g.tri(c,b,d,i%2?'chrome':'#ddffff:7')
  }
  g.tag(0)
}

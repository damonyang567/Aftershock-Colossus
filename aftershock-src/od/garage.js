import {bays} from './parking.js'
// Odyssey · motor deck.  The open centre aisle doubles as a rolling road.
// Local heights measured above the finished deck.  All car dimensions in metres.
export function draw(g) {
  const pi=Math.PI, tau=2*pi, signs=[-1,1]
  const black='#0d1923', coal='#263a49', metal='#708592', pale='#dae5e5'
  const amber='#ffad33', paint='orange', stripe='#f1efde'
  const B=(x,y,z,w,h,d,m,a=0,p=0,r=0)=>g.box(x,5+y,z,w,h,d,m,a,p,r)
  const S=(x,y,z,w,h,d)=>g.solid(x,5+y,z,w,h,d)
  const wall=(x,y,z,w,h,d,m)=>{B(x,y,z,w,h,d,m);S(x,y,z,w,h,d)}
  const floor=(x,z,w,d,m,y=.009)=>g.quad([x-w/2,5+y,z-d/2],[x+w/2,5+y,z-d/2],[x+w/2,5+y,z+d/2],[x-w/2,5+y,z+d/2],m)
  // Flush painted panels and recessed diffusers have no hidden backs.
  const broadside=(x,y,z,d,h,m)=>g.quad([x,5+y-h/2,z-d/2],[x,5+y+h/2,z-d/2],[x,5+y+h/2,z+d/2],[x,5+y-h/2,z+d/2],m)
  const endPanel=(x,y,z,w,h,m)=>g.quad([x-w/2,5+y-h/2,z],[x-w/2,5+y+h/2,z],[x+w/2,5+y+h/2,z],[x+w/2,5+y-h/2,z],m)
  function band(r1,r2,h,mat,n=48,skip=0){
    const point=(i,r)=>[r*Math.cos(i*tau/n),5+h,61+r*Math.sin(i*tau/n)]
    for(let i=0;i<n;i++) if(!skip||i%skip===0)g.quad(point(i,r1),point(i,r2),point(i+1,r2),point(i+1,r1),mat)
  }
  wall(0,-.11,63.5,40.2,.22,47,'#44525c')
  wall(0,5.08,63.5,40.2,.22,47,'#697f8d')
  // Enamel bay numbers, painted straight onto the upper face of the side wall.
  function number(x,z,digit,s,col) {
    const masks=[119,36,93,109,46,107,123,37,127,111]
    const xy=(a,b)=>[x,8.29+b,z+s*a]
    for(let i=0;i<7;i++)if((masks[digit]>>i)&1) {
      const row=i%3===0
      const a=row?0:i%3===1?-.31:.31, b=row?.59-i*.197:i<3?.296:-.296
      const w=row?.289:.064,h=row?.063:.262
      g.quad(xy(a-w,b-h),xy(a+w,b-h),xy(a+w,b+h),xy(a-w,b+h),col)
    }
  }
  for(const s of signs){
    wall(s*20,2.485,63.5,.2,4.97,47,pale)
    // Keep one aft shoulder in this fixture's original slot. The other
    // side and lintel are added with the companionway after the ride IDs.
    if(s<0)wall(0,2.485,40.1,39.8,4.97,.2,pale)
    else wall(-12.2,2.485,86.9,15.4,4.97,.2,pale)
    B(s*19.865,1.04,63.5,.07,2.08,46.6,coal)
    B(s*19.815,2.05,63.5,.045,.115,46.6,amber)
    B(s*19.8,.24,63.5,.13,.48,46.6,'rubber')
    for(const x of s<0?[0]:[-12.15,12.15]){
      B(x,.71,63.5+s*23.26,s<0?39.6:15.3,1.42,.08,coal)
      B(x,1.43,63.5+s*23.21,s<0?39.6:15.3,.075,.06,amber)
    }
    // Slip-resistant side galleries, hanging pipe shoes and track lighting.
    for(let k=0;k<9;k++){
      const z=43.5+k*5, nr=k+1+(s<0?9:0)
      broadside(s*19.84,3.23,z,4.918,1.775,k%2?'#2d4556':'#304b5d')
      number(19.82*s,z-.457*s,Math.floor(nr/10),s,'pearl')
      number(19.82*s,z+.457*s,nr%10,s,'pearl')
      // Recessed splash shields, tapered trim and a warm wall wash.
      broadside(s*19.816,2.355,z,4.889,.04,'#c1c8c8:2')
      for(const t of signs){
        const reveal=(u,h)=>[s*(19.829-.058*u),5+h,z+t*(2.434-.081*u)]
        g.quad(reveal(0,2.36),reveal(1,2.36),reveal(1,4.108),reveal(0,4.108),'steel')
      }
      B(s*19.78,4.115,z,.24,.061,2.45,'light')
      B(s*7.94,4.202,z,1.024,.052,.14,'steel')
      // The pipe hanger is an angle section, open on the inside.
      for(const dx of [7.46,8.4]){
        broadside(s*(dx-.025),4.578,z,.062,.726,'chrome')
        endPanel(s*dx,4.578,z-.031,.05,.726,'steel')
      }
      if (k<8) {
        floor(s*10.43,z+2.48,7.513,4.84,k%2?'#394b57':'#3d505b',.004)
        for(let i=0;i<6;i++){
          const q=z+.32+i*.812
          g.quad([s*13.82,5.011,q],[s*14.27,5.011,q+.34],[s*14.27,5.011,q+.464],[s*13.82,5.011,q+.124],amber)
        }
      }
    }
    for(let i=0;i<8;i++){
      const z=43.5+5*i
      if(Math.abs(z-61)>3)floor(2.63*s,z,.024,4.975,'#29353c',.005)
      if(Math.abs(z-61)>4)floor(2.4*s,z,4.75,.023,'#29353c',.005)
    }
    // Raised sills, drainage gratings and service ducts.
    floor(s*5.72,63.5,1.18,46.55,'#24797d')
    for(const dx of [5.06,6.39,14.4,18.66]) floor(s*dx,63.5,.087,46.55,stripe)
    floor(s*4.76,63.5,.22,46.55,black)
    for(let j=0;j<54;j++)floor(s*4.76,40.65+j*.86,.216,.05,metal,.014)
    B(s*4.77,4.72,63.5,.9,.48,46.6,coal)
    B(s*4.77,4.456,63.5,.136,.05,46.6,'light')
    B(s*14.25,4.73,63.5,2.5,.46,46.6,'steel')
    for(let j=0;j<2;j++)g.tube([s*(7.7+j*.47),9.38,40.25],[s*(7.7+j*.47),9.38,86.75],.15,j?'steel':'red',8)
    for(let i=0;i<9;i++){
      const z=43.5+i*5
      floor(s*10.26,z,7.55,.085,stripe)
      for(const f of signs){
        const x=s*5.72
        g.quad([x,5.016,z+.55*s],[x+f*.4,5.016,z-.05*s],[x+f*.4,5.016,z-.28*s],[x,5.016,z+.31*s],stripe)
      }
      if(i%2)B(s*11.5,4.7,z,2.13,.527,.16,metal)
      B(s*11.5,4.375,z,2.7,.14,.34,'navy')
      floor(s*11.5,z,2.55,.26,'#deefff:5',4.298)
      // Rolled reflectors protect the optical strips in the vehicle bays.
      for(const t of signs){
        const edge=(x,u)=>[s*11.5+x,9.304+.096*u,z+t*(.134+.102*u)]
        g.quad(edge(-1.32,0),edge(1.32,0),edge(1.32,1),edge(-1.32,1),'chrome')
      }
      if(i%2===0){
        const x=s*15.45
        wall(x,2.44,z,.58,4.88,.61,'pearl')
        B(x,.62,z,.69,1.24,.72,'navy')
        for(let k=0;k<3;k++)B(x,.35+.34*k,z,.71,.12,.74,amber)
        B(x-s*.89,4.013,z,2.17,.23,.5,'pearl',0,0,-s*.63)
        B(s*10.3,4.65,z,10,.55,.42,'pearl')
      }
    }
    // Recessed service lockers at the back of the bays.
    for(const z of [48.5,63.5,78.5]){
      wall(19.25*s,1.13,z,1.06,2.26,4.35,metal)
      for(const j of [-1,0,1]){
        B(18.684*s,1.15,z+1.41*j,.064,2.1,1.36,j===0?'teal':'navy')
        B(18.619*s,1.15,z+1.41*j+.48,.09,.45,.044,'steel')
        broadside(18.64*s,1.84,z+1.41*j,.56,.1,'ivory')
      }
      B(19.08*s,2.31,z,1.41,.13,4.65,'pearl')
      B(18.44*s,2.246,z,.13,.045,4.45,'light')
    }
  }
  for(let i=0;i<12;i++){
    const z=41.5+4*i
    B(0,4.842,z,8.62,.245,.18,'pearl')
    // Folded lower flange and bolted end plates on each overhead rail.
    for(const t of signs){
      const face=z+t*.094
      endPanel(0,4.849,face,8.58,.157,'#5c707d:9')
      const lip=(x,u)=>[x,9.771-u*.046,face+t*u*.046]
      g.quad(lip(-4.29,0),lip(4.29,0),lip(4.29,1),lip(-4.29,1),'#aab5bc:2')
      for(const s of signs)endPanel(s*4.098,4.849,face+t*.005,.373,.16,'#93a5af:2')
    }
    if(Math.abs(z-61)>4)floor(0,z,4.2,.16,'#f4faff:5',4.713)
  }
  // An illuminated turntable, flush with the road so a released car can roll off.
  g.tube([0,4.99,61],[0,5.017,61],3.93,'#344854',56)
  band(3.71,3.93,.021,'steel',56)
  band(3.56,3.63,.022,'light',56)
  band(3.2,3.43,.023,amber,80,2)
  band(2.95,3.0,.024,'#667e87',56)
  band(2.83,3.47,4.37,coal)
  band(2.93,3.37,4.352,'light')
  for(const r of [2.83,3.47])for(let i=0;i<48;i++){
    const p=(a,y)=>[r*Math.cos(a*tau/48),y,61+r*Math.sin(a*tau/48)]
    g.quad(p(i,9.37),p(i+1,9.37),p(i+1,9.62),p(i,9.62),'steel')
  }
  for(const s of signs)for(const t of signs)B(2.23*s,4.79,61+2.23*t,.065,.36,.065,'steel')
  // Radial turntable joints, hatch bolts and a narrow ribbed lighting bezel.
  for(let i=0;i<28;i++){
    const a=i*tau/28,c=Math.cos(a),s=Math.sin(a)
    const v=(r,t)=>[r*c-t*s,5.027,61+r*s+t*c]
    g.quad(v(3.71,-.011),v(3.93,-.011),v(3.93,.011),v(3.71,.011),coal)
    g.quad(v(3.792,.067),v(3.856,.067),v(3.856,.132),v(3.792,.132),black)
    g.quad(v(3.792,-.067),v(3.856,-.067),v(3.856,-.132),v(3.792,-.132),black)
    if(i%2===0)g.quad(v(2.59,-.009),v(3.46,-.009),v(3.46,.009),v(2.59,.009),black)
  }
  band(2.83,2.87,4.348,'chrome')
  band(3.415,3.469,4.35,'chrome')
  // The passenger lift is the room exit. Paired chevrons identify it from the far end.
  B(3.5,1.66,40.34,3.68,3.32,.24,'navy')
  for(const s of signs){
    B(3.5+.716*s,1.436,40.5,1.39,2.872,.11,'steel')
    B(3.5+1.56*s,1.53,40.498,.094,3.04,.12,'light')
    B(3.5+1.29*s,1.48,40.565,.048,2.75,.025,'chrome')
    B(3.5+s*.235,3.77,40.365,.68,.14,.12,'teal',0,0,-s*.62)
  }
  B(3.5,3.064,40.486,1.13,.25,.07,'black')
  B(3.5,3.069,40.538,.76,.088,.05,'aqua')
  B(5.82,1.22,40.355,.35,.64,.21,'navy')
  B(5.82,1.3,40.469,.162,.16,.049,'aqua')
  floor(3.5,41.4,3.25,1.54,coal,.016)
  // Freight shutter with inset aluminium slats and a contrasting hazard surround.
  B(0,3.61,86.57,10.88,1.22,.25,black)
  for(let i=0;i<4;i++) B(0,3.143+i*.282,86.405,9.46,.257,.16,metal)
  for(const s of signs){
    B(5.12*s,2.02,86.405,.54,4.04,.21,amber)
    for(let j=0;j<7;j++)B(5.12*s,.26+j*.56,86.28,.65,.237,.045,black,0,0,.54*s)
    B(4.85*s,4.32,86.44,.44,.29,.27,'red')
    B(s*2.28,3.42,86.305,3.64,.57,.05,'darkglass')
    B(s*2.28,3.62,86.273,3.53,.042,.025,'glass')
  }
  B(0,4.11,86.31,9.48,.12,.1,'light')

  // Marine-rated ventilation banks, fire cabinets and watertight service
  // doors are recessed into the bulkhead outside the manoeuvring lanes.
  for(const side of signs)for(const wallEnd of signs){
    const z=63.5+23.275*wallEnd
    const panel=(x,y,inset,w,h,col)=>endPanel(x*side,y,z-inset*wallEnd,w,h,col)
    const shell=(x,y,inset,w,h,d,col)=>B(x*side,y,z-inset*wallEnd,w,h,d,col)
    shell(10.89,3.38,.067,5.59,1.68,.15,'#84939d:2')
    panel(10.89,3.38,.148,5.48,1.57,black)
    for(let j=0;j<9;j++){
      const y=2.671+j*.174
      panel(10.89,y,.159,5.35,.088,'#415762:2')
      panel(10.89,y+.047,.162,5.35,.018,'#a5b7bb:9')
    }
    for(const q of [-1,0,1])panel(10.89+q*1.33,3.38,.171,.047,1.541,'steel')
    shell(6.93,1.575,.159,1.148,1.72,.217,'#931c15:9')
    panel(6.93,1.58,.271,.981,1.57,'#fd3819:9')
    panel(6.93,1.639,.277,.801,.096,'ivory')
    panel(6.539,1.32,.282,.052,.331,'chrome')
    panel(6.93,2.819,.049,.854,.602,'#c32913:9')
    panel(6.93,2.819,.056,.098,.405,'pearl')
    panel(6.93,2.819,.056,.416,.096,'pearl')
    shell(15.52,1.58,.131,2.42,3.16,.163,'#283c4b:2')
    panel(15.52,1.488,.225,2.065,2.96,'#496371:9')
    panel(15.52,2.16,.229,1.454,.754,'#152534:2')
    panel(15.52,2.16,.235,1.345,.66,'#111d24:1')
    panel(15.52,2.388,.241,1.282,.035,'#9eb9cf:9')
    panel(15.52,1.261,.24,1.806,.102,'chrome')
    panel(15.52,.24,.245,1.919,.39,'steel')
    shell(15.52,3.37,.228,1.6,.125,.17,'#c8f5ff:5')
    for(const x of [8.044,13.758,17.24])shell(x,2.3,.1,.139,4.583,.189,'#a4bac3:9')
    for(const x of [7.29,17.16]){
      panel(x,4.54,.151,1.56,.207,'#293d48:9')
      panel(x,4.54,.154,1.43,.081,'#fbf7df:5')
    }
    shell(10.75,1.102,.17,5.4,.112,.076,'#859499:2')
    for(let k=0;k<5;k++)panel(8.36+k*1.201,1.725,.014,.03,1.34,'#859499:2')
  }

  // A wall-mounted route marker aligned with the lift landing. Chevrons
  // are inset into the face rather than placed in the walking lane.
  B(-2.22,2.367,40.295,5.68,1.24,.145,'#102939:9')
  endPanel(-2.22,2.367,40.375,5.498,1.087,'#073844:9')
  for(let i=0;i<4;i++)for(const side of signs){
    const x=-4.35+1.107*i
    const point=(u,v)=>[x+u,7.367+side*v,40.386]
    g.quad(point(0,.428),point(.323,.428),point(.763,0),point(.44,0),'#77cec4:5')
  }
  endPanel(-2.24,1.914,40.389,5.431,.016,'#81d1c8:5')
  for(const s of signs){
    endPanel(4.85*s,4.311,86.299,.34,.145,'#ff2807:5')
    for(const t of signs){
      const z=63.5+22.93*t
      endPanel(6.93*s,1.212,z,.781,.298,'#891a1b:9')
      for(let i=0;i<3;i++)endPanel(6.93*s,1.149+i*.066,z-.006*t,.542,.024,'#fff1dc:9')
    }
  }

  // Sculpted coachwork. Each longitudinal station has its own sill height,
  // so the fender follows the tyre and the shoulder can flare independently.
  function coupe(cx,cz,yaw,m,hero){
    const c=Math.cos(yaw), s=Math.sin(yaw), base=hero?5.021:5.004
    const P=(x,y,z,nx,ny,nz)=>nx==null?[cx+x*c+z*s,base+y,cz-x*s+z*c]:
      [cx+x*c+z*s,base+y,cz-x*s+z*c,c*nx+s*nz,ny,c*nz-s*nx]
    const box=(x,y,z,w,h,d,col,a=0,p=0,r=0)=>g.box(...P(x,y,z),w,h,d,col,yaw+a,p,r)
    const Q=(a,b,c,d,col)=>g.quad(P(...a),P(...b),P(...c),P(...d),col)
    const T=(a,b,r,col,n=10,r2=r)=>g.tube(P(...a),P(...b),r,col,n,r2)
    // Dense penumbra directly below the chassis, bound to the same ride tag.
    const shadow=(w,d,y,col)=>{
      const step=(i)=>{const u=tau*i/16,a=Math.cos(u),b=Math.sin(u);return [w*Math.sign(a)*Math.sqrt(Math.abs(a)),y,d*Math.sign(b)*Math.sqrt(Math.abs(b))]}
      for(let j=1;j<15;j++)g.tri(P(...step(0)),P(...step(j)),P(...step(j+1)),col)
    }
    shadow(1.115,2.375,.001,'#293840:12')
    shadow(1.045,2.245,.002,'#141c21:12')
    const body=hero?[
      [-2.51,.76,.44,.17],[-2.32,.966,.59,.14],[-1.96,1.035,.758,.13],
      [-1.9,1.06,.79,.38],[-1.81,1.074,.848,.64],[-1.66,1.082,.889,.785],
      [-1.47,1.08,.905,.829],[-1.28,1.062,.887,.785],[-1.13,1.028,.87,.64],
      [-1.04,1.01,.85,.38],[-.985,1,.84,.13],[-.65,.997,.82,.125],
      [.45,1.015,.844,.125],[.99,1.055,.899,.155],[1.04,1.069,.942,.395],
      [1.13,1.076,.971,.64],[1.28,1.087,.99,.785],[1.47,1.089,1.01,.83],
      [1.66,1.08,1,.785],[1.81,1.06,.983,.64],[1.9,1.051,.97,.395],
      [1.97,1.043,.95,.19],[2.32,.98,.913,.21],[2.415,.862,.85,.23]
    ]:[[-2.43,.75,.49,.18],[-2.15,.965,.67,.15],[-1.47,1,.874,.17],[-.65,.953,.842,.14],[.52,.966,.859,.14],[1.47,1.025,.977,.17],[2.25,.957,.91,.19],[2.36,.84,.85,.22]]
    // Add intermediate samples only around the outer, visible sweep of
    // each wheel opening. Reuse the original tangencies at the sills.
    if(hero){
      for(const i of [19,18,16,15,8,7,5,4]){
        const a=body[i],b=body[i+1]
        const z=(a[0]+b[0])*.5
        const dz=Math.abs(z)-1.47
        const h=Math.sqrt(Math.max(0,.447*.447-dz*dz))+.382
        const arch=(a[3]+b[3])*.5
        body.splice(i+1,0,[z,.5*(a[1]+b[1])+.0015,.5*(a[2]+b[2])+.001,.6*arch+.4*h])
      }
    }
    const profile=([z,w,h,b],f)=>[
      [f*w*(hero&&b>.34?1.005:.94),b,z],[f*w,b+(h-b)*.62,z],[f*w*.955,h,z],[f*w*.68,h-.034,z],[0,h-.049,z]]
    for(const f of signs){
      // Tangents along the wheel arches are computed separately from those
      // on the hood. A smooth shoulder rolls over into a crisp inset grille.
      const forms=body.map(station=>profile(station,f))
      const skin=forms.map((row,i)=>row.map((q,j)=>{
        const u=forms[Math.max(0,i-1)][j],v=forms[Math.min(forms.length-1,i+1)][j]
        const nx=f*[.82,1,.575,.016,0][j],ny=[-.31,.116,.81,1,1][j]
        const nz=-(nx*(v[0]-u[0])+ny*(v[1]-u[1]))/(v[2]-u[2])
        return [...q,nx,ny,Math.max(-1.08,Math.min(1.08,nz))]
      }))
      for(let i=1;i<body.length;i++){
        const a=forms[i-1],b=forms[i]
        for(let j=0;j<4;j++)Q(skin[i-1][j],skin[i-1][j+1],skin[i][j+1],skin[i][j],m)
        if(hero&&(a[0][1]>.35||b[0][1]>.35)){
          Q(a[0],b[0],[f*.74,b[0][1],b[0][2]],[f*.74,a[0][1],a[0][2]],black)
          const flare=p=>[p[0]+f*.009,p[1]+.003,p[2]]
          const lip=p=>[p[0]+f*.008,p[1]+.024,p[2]]
          Q(flare(a[0]),flare(b[0]),lip(b[0]),lip(a[0]),'#120e0d:12')
        }
      }
      for(const k of [0,body.length-1]){
        const a=profile(body[k],f)
        for(let j=0;j<3;j++)g.tri(P(...a[j]),P(...a[j+1]),P(...a[4]),m)
        g.tri(P(...a[0]),P(...a[4]),P(0,a[0][1],a[0][2]),m)
      }
      // Two rooflines distinguish the low track cars from the longer GTs.
      const touring=!hero&&(cz===46||cz===66||cz===76)
      const canopy=touring?
        [[-1.08,.835,.809],[-.283,.73,1.324],[.206,.717,1.411],[.965,.715,1.384],[1.696,.822,.989]]:
        [[-1.03,.836,.797],[-.21,.704,1.295],[.16,.686,1.362],[.716,.69,1.334],[1.38,.829,.976]]
      const roof=([z,w,h])=>[[f*.9,.774+.04*(z+1),z],[f*w,h-.075,z],[f*w*.824,h-.014,z],[0,h,z]]
      const windshield=(pt,i,j)=>{
        if(j===0)return [...pt,f,.41,-.047+pt[2]*.094]
        // Reflect the light ring at the actual rake of each pane. The
        // screen tapers into the roof and has a slight crown across it.
        const [z0,w0,h0]=canopy[i-1], [z1,w1,h1]=canopy[i]
        const nx=.29*pt[0],dx=pt[0]*(w1-w0)/(pt[2]===z0?w0:w1)
        return [...pt,nx,1,-(h1-h0+nx*dx)/(z1-z0)]
      }
      for(let i=1;i<canopy.length;i++){
        const a=roof(canopy[i-1]),b=roof(canopy[i])
        for(let j=0;j<3;j++){
          if(j===0||i===1||i===4){
            Q(windshield(a[j],i,j),windshield(a[j+1],i,j),windshield(b[j+1],i,j),windshield(b[j],i,j),j===0?'#102333:1':'#13334b:1')
          }else Q(a[j],a[j+1],b[j+1],b[j],hero?black:m)
        }
        if(hero)T(a[1],b[1],.028,m,6)
        if(!hero&&i===3){
          const post=(j,t)=>a[j].map((v,k)=>v+(b[j][k]-v)*t+(k===0?f*.006:0))
          Q(post(0,.79),post(0,.9),post(1,.84),post(1,.73),'#0a1116:12')
        }
        if(i===1) {
          // Deep black frit band and a continuous seal around the windscreen.
          const mid=(p,q,u)=>p.map((v,j)=>v*(1-u)+q[j]*u+(j===1?.009:0))
          for(const k of [1,2]){
            Q(mid(a[k],b[k],0),mid(a[k+1],b[k+1],0),mid(a[k+1],b[k+1],.086),mid(a[k],b[k],.086),black)
            Q(mid(a[k],b[k],.936),mid(a[k+1],b[k+1],.936),mid(a[k+1],b[k+1],1),mid(a[k],b[k],1),black)
          }
        }
      }
      if(hero){
        // A ceramic windscreen border, a satin quarter-light surround,
        // four vents in the rear glass and a fine brushed sill.
        const darkSeal='#0a1116:12'
        const sillGlass=canopy.map(row=>roof(row)[0])
        for(let i=1;i<canopy.length;i++){
          const a=sillGlass[i-1],b=sillGlass[i]
          const inner=pt=>[pt[0]+f*.004,pt[1]+.023,pt[2]]
          const outer=pt=>[pt[0]+f*.006,pt[1]-.008,pt[2]]
          Q(outer(a),outer(b),inner(b),inner(a),darkSeal)
        }
        for(let i=0;i<4;i++){
          const rear=(x,t)=>[f*x*(.5685+.1145*t),1.342-.358*t-.014*x,.716+.664*t]
          const t=.14+i*.183
          Q(rear(0,t),rear(.965,t),rear(.965,t+.042),rear(0,t+.042),'#0a151b:12')
        }
        box(f*.385,.949,.374,.54,.419,.201,'rubber',0,.161)
        box(f*.385,1.156,.474,.299,.157,.13,'rubber',0,.118)
        for(const u of signs)box(f*.385+u*.198,.971,.262,.043,.33,.02,'leather',0,.161)
        box(f*.4,.837,-.706,.785,.079,.31,'rubber',0,.028)
        T([f*.905,.841,.676],[f*.695,1.263,.627],.038,darkSeal,6)
        T([f*.858,.879,-.56],[f*1.076,.965,-.548],.026,black,7)
        // A swept body-colour mirror cap rolls onto a black lower shell.
        // The rear lens sits inside a separate rubber retaining ring.
        const mirror=(j,r,z,tilt)=>{
          const u=Math.cos(tau*j/12),v=Math.sin(tau*j/12)
          const point=[f*(1.105+.162*r*u),.983+r*(.063*v+.013*u),z-.024*r*u]
          return tilt==null?point:[...point,f*(.6*u-.14*v),v,tilt]
        }
        for(let j=0;j<12;j++){
          const shell=j<6?m:darkSeal
          const cap=i=>mirror(i,.55,-.623,-1.09)
          const seam=i=>mirror(i,1,-.532,-.14)
          const rim=i=>mirror(i,.924,-.467)
          const glass=i=>mirror(i,.786,-.472)
          g.tri(P(f*1.105,.983,-.643,0,0,-1),P(...cap(j)),P(...cap(j+1)),shell)
          Q(cap(j),cap(j+1),seam(j+1),seam(j),shell)
          Q(seam(j),seam(j+1),mirror(j+1,.924,-.467,.23),mirror(j,.924,-.467,.23),shell)
          Q(rim(j),rim(j+1),glass(j+1),glass(j),darkSeal)
          g.tri(P(f*1.105,.983,-.471),P(...glass(j)),P(...glass(j+1)),'#a2bac4:2')
        }
        // Flush sill blades and narrow panel gaps follow the same flank
        // profile as the painted shell. No flat wedge through the door.
        const flank=(z,h,gap=.006)=>{
          const index=z<-.65?14:z<.45?15:16
          const a=body[index],b=body[index+1],k=(z-a[0])/(b[0]-a[0])
          const lerp=i=>a[i]+(b[i]-a[i])*k
          const u=(h-lerp(3))/(lerp(2)-lerp(3))
          const offset=u<.62?.94+.06*u/.62:1-.045*(u-.62)/.38
          return [f*(lerp(1)*offset+gap),h,z]
        }
        const sill=[[-.93,.217],[-.65,.239],[.12,.286],[.45,.374],[.71,.529],[.928,.608]]
        for(let a=1;a<sill.length;a++){
          const [j,y]=sill[a-1],[k,w]=sill[a]
          Q(flank(j,.19),flank(k,.19),flank(k,w),flank(j,y),'#101a22:12')
          Q(flank(j,y,.009),flank(k,w,.009),flank(k,w+.016,.009),flank(j,y+.016,.009),'#ff952c:9')
        }
        for(const z of [-.76,.543]){
          for(const [a,b] of [[.21,.532],[.532,.567],[.567,.791]])Q(flank(z,a,.013),flank(z,b,.013),flank(z+.01,b,.013),flank(z+.01,a,.013),'#542518:12')
        }
        for(let k=0;k<3;k++){
          const z=.606+k*.072
          Q(flank(z,.235,.012),flank(z+.031,.235,.012),flank(z+.072,.409+.047*k,.012),flank(z+.054,.409+.047*k,.012),'#56646b:2')
        }
        box(f*.992,.145,0,.122,.072,1.957,black)
        box(f*1.003,.734,.354,.038,.035,.191,'chrome')
        // Fit each inset to the same two bonnet facets as the fender.
        // The machined perimeter returns around a dark bed of three LEDs.
        const lens=(u,t,rise=0)=>{
          const z=-2.31+.388*t+u*(-.019+.023*t)
          const x=.518+.118*t+u*(.344-.028*t)
          const i=z< -2.32?0:z< -1.96?1:2,a=body[i],b=body[i+1]
          const q=(z-a[0])/(b[0]-a[0]),w=a[1]+q*(b[1]-a[1]),h=a[2]+q*(b[2]-a[2])
          const v=x/w
          return [f*x,h-.034+(v-.68)*(v<.68?.015/.68:.034/.275)+.008+rise,z]
        }
        const lampPanel=(a,b,c,d,lift,col)=>Q(lens(a,b,lift),lens(c,b,lift),lens(c,d,lift),lens(a,d,lift),col)
        lampPanel(0,0,1,1,0,'#485461:2')
        lampPanel(.036,.029,.968,.971,.004,'#07121b:12')
        for(let j=0;j<3;j++){
          const t=.098+j*.271
          lampPanel(.092,t,.917,t+.131,.008,'#627a89:2')
          lampPanel(.119,t+.023,.89,t+.111,.011,'#e2f5ff:5')
        }
        lampPanel(.914,.09,.941,.902,.009,'#9fbed2:2')
        Q([f*.37,.791,-1.83],[f*.43,.812,-1.59],[f*.514,.816,-1.589],[f*.476,.79,-1.831],black)
        for(let j=0;j<4;j++){
          const z=-1.45+j*.084
          Q([f*.66,.884-j*.015,z],[f*.875,.899-j*.015,z+.045],[f*.879,.899-j*.015,z+.075],[f*.657,.883-j*.015,z+.026],black)
        }
        for(let i=1;i<body.length;i++){
          if(body[i][0]>-1.03&&body[i-1][0]<1.38)continue
          const edge=(k,t)=>{const [z,w,h]=body[k];return [f*t,h-.042+t*.015/(w*.68),z]}
          Q(edge(i-1,.046),edge(i-1,.192),edge(i,.192),edge(i,.046),black)
        }
        // The splitter wraps around the bumper and rises below each intake.
        // Each station supplies the outboard edge and its inboard return.
        const splitter=[
          [0,-2.566,0,-2.464,.133],[.49,-2.566,.47,-2.437,.133],
          [.749,-2.553,.71,-2.409,.136],[.883,-2.468,.814,-2.36,.14],
          [.976,-2.356,.898,-2.297,.143],[1.019,-2.224,.934,-2.201,.151],
          [1.043,-2.034,.968,-2.029,.174],[1.042,-1.968,.973,-1.967,.208]]
        const blade=splitter.map(([x,z,u,v,y])=>[
          [f*u,y+.019,v],[f*x,y+.01,z],[f*x,y-.005,z],[f*(x-.012*(x>.85)),y-.036,z+.011]])
        for(let j=1;j<blade.length;j++){
          const a=blade[j-1],b=blade[j]
          for(let k=0;k<3;k++)Q(a[k],b[k],b[k+1],a[k+1],['#10191e:9','#536169:2','#070f14:12'][k])
        }
        const cheek=(u,y,gap=0)=>[f*u,y,-2.521+Math.max(0,u-.749)*.865-gap]
        for(const [lo,hi] of [[.517,.749],[.749,.899]]) {
          Q(cheek(lo,.178),cheek(hi,.178),cheek(hi,.397),cheek(lo,.397),'rubber')
          Q(cheek(lo,.396,.002),cheek(hi,.396,.002),cheek(hi,.425,.002),cheek(lo,.425,.002),'light')
          for(let j=0;j<3;j++) {
            const a=.22+.052*j
            Q(cheek(lo,a-.005,.004),cheek(hi,a-.005,.004),cheek(hi,a+.009,.004),cheek(lo,a+.009,.004),'steel')
          }
        }
        Q(cheek(.883,.231,.006),cheek(.901,.209,.006),cheek(.901,.424,.006),cheek(.883,.424,.006),'light')
        Q(cheek(.506,.148,.007),cheek(.749,.148,.007),cheek(.749,.181,.007),cheek(.506,.181,.007),black)
        Q(cheek(.749,.148,.007),cheek(.914,.148,.007),cheek(.914,.181,.007),cheek(.749,.181,.007),black)
        // The two stacked driving-light lenses sit ahead of a recessed
        // blade. Thin return faces catch the overhead strip from the side.
        for(let i=0;i<2;i++){
          const y=.261+.048*i
          Q(cheek(.561,y,.007),cheek(.672,y,.007),cheek(.678,y+.014,.007),cheek(.561,y+.014,.007),'#c9edff:5')
        }
        const marker=(k,u)=>{
          const [z,w,h,b]=body[k]
          return [f*(w*.987+.005),b+(h-b)*u,z]
        }
        Q(marker(1,.634),marker(2,.65),marker(2,.714),marker(1,.734),'#ff781a:5')
        box(f*.752,.24,2.374,.32,.147,.151,black)
        // Rolled stainless exhaust lips around a genuinely recessed bore.
        const pipe=(r,z)=>Array.from({length:10},(_,i)=>{
          const a=tau*(i+.5)/10
          return [f*.717+r*Math.cos(a),.265+r*Math.sin(a),z]
        })
        let ring=pipe(.084,2.428)
        for(const [r,z,col] of [[.091,2.505,'steel'],[.086,2.514,'chrome'],[.073,2.514,'#9caeb9:2'],[.068,2.505,'#445563:2'],[.062,2.466,'#182028:12']]){
          const next=pipe(r,z)
          for(let i=0;i<10;i++){
            const j=(i+1)%10
            Q(ring[i],ring[j],next[j],next[i],col)
          }
          ring=next
        }
        for(let i=1;i<9;i++)g.tri(P(...ring[0]),P(...ring[i]),P(...ring[i+1]),'#040709:12')
      }
      for(const wz of [-1.47,1.47]){
        const wheel=(a,b,r,col,n)=>T([f*a,.382,wz],[f*b,.382,wz],r,col,n)
        wheel(.766,1.056,.382,'rubber',hero?24:10)
        wheel(1.055,1.071,.289,hero?'chrome':'steel',hero?16:8)
        if(!hero){
          const spoke=j=>[f*1.075,.382+.155*Math.cos(j*pi/3),wz+.155*Math.sin(j*pi/3)]
          Q(spoke(0),spoke(1),spoke(2),spoke(3),coal)
          Q(spoke(3),spoke(4),spoke(5),spoke(0),coal)
          for(let j=0;j<5;j++){
            const at=(r,b)=>[f*1.077,.382+r*Math.cos(j*tau/5+b),wz+r*Math.sin(j*tau/5+b)]
            Q(at(.038,-.45),at(.238,-.09),at(.238,.12),at(.038,.27),'chrome')
          }
        }
        if(hero){
          // The arch liner closes the gap above the tread when viewed
          // across the wheel through a low oblique sight line.
          for(let j=0;j<12;j++){
            const point=i=>[f*.849,.382+.453*Math.sin(i*pi/12),wz+.439*Math.cos(i*pi/12)]
            g.tri(P(f*.849,.382,wz),P(...point(j)),P(...point(j+1)),'#070e13:12')
          }
          wheel(1.07,1.079,.257,black,16)
          wheel(1.076,1.089,.183,'#50616b:2',12)
          wheel(1.086,1.107,.083,'chrome',10)
          wheel(1.103,1.113,.05,black,8)
          // Caliper and clips sit behind the split spokes, clear of the rotor.
          box(f*1.093,.409,wz+.155,.008,.192,.064,'red')
          for(const y of [.365,.453]){
            const clip=(h,d)=>[f*1.098,h,wz+d]
            Q(clip(y-.004,.132),clip(y-.004,.178),clip(y+.004,.178),clip(y+.004,.132),'steel')
          }
          for(let j=0;j<24;j++){
            const a=tau*j/24,b=tau*(j+1)/24
            const side=(r,q,x)=>[f*x,.382+r*Math.cos(q),wz+r*Math.sin(q)]
            Q(side(.382,a,1.056),side(.382,b,1.056),side(.365,b,1.069),side(.365,a,1.069),'rubber')
            Q(side(.365,a,1.069),side(.365,b,1.069),side(.29,b,1.069),side(.29,a,1.069),'#172127')
            Q(side(.317,a,1.07),side(.317,b,1.07),side(.314,b,1.07),side(.314,a,1.07),'#475358')
          }
          for(let j=0;j<6;j++){
            const a=tau*j/6
            const v=(r,t,x=1.099)=>[f*x,.382+r*Math.cos(a+t),wz+r*Math.sin(a+t)]
            const inRidge=v(.057,-.09,1.106),outRidge=v(.264,-.093,1.106)
            Q(v(.057,-.39),v(.264,-.139),outRidge,inRidge,'steel')
            Q(inRidge,outRidge,v(.264,-.047),v(.057,.21),'chrome')
            Q(v(.101,-.142),v(.264,.21),v(.264,.285),v(.096,.12),'chrome')
            const hole=(r,t)=>[f*1.095,.382+r*Math.cos(a+t),wz+r*Math.sin(a+t)]
            for(const t of [.222,.418,.641]){
              Q(hole(.132,t-.049),hole(.148,t-.049),hole(.148,t+.049),hole(.132,t+.049),black)
            }
            const stud=(r,t)=>[f*1.11,.382+r*Math.cos(a+t),wz+r*Math.sin(a+t)]
            Q(stud(.059,-.184),stud(.076,-.117),stud(.076,.117),stud(.059,.184),'#24323b:2')
          }
        }
      }
      if(hero){
        // Smoked light bar, red perimeter guides, brake segments and a
        // vented diffuser give the chase view the same detail as the nose.
        box(f*.45,.715,2.427,.87,.153,.044,'#190c13:1')
        for(const y of [.66,.768])box(f*.435,y,2.453,.775,.018,.008,'#ff230f:5')
        for(let j=0;j<5;j++){
          const x=.47+.069*j
          Q([f*x,.678,2.455],[f*(x+.037),.678,2.455],[f*(x+.081),.75,2.455],[f*(x+.044),.75,2.455],'#f5220d:5')
        }
        for(let j=0;j<3;j++)box(f*(.13+.145*j),.199,2.348,.027,.136,.23,'rubber',0,-.22)
        box(f*.393,.408,2.437,.282,.046,.017,black)
        box(f*.399,.414,2.448,.253,.012,.005,'chrome')
        box(f*.976,1.145,2.033,.036,.119,.336,black,0,-.096)
        box(f*.978,1.167,2.061,.04,.017,.189,paint,0,-.096)
      }else box(f*.477,.712,2.39,.762,.085,.064,'red')
      if(!hero){
        // Bright window reveals on the touring cars. The track versions
        // have a pair of narrow louvres stamped into the front wings.
        if(touring){
          for(let i=1;i<canopy.length;i++){
            const a=roof(canopy[i-1])[1],b=roof(canopy[i])[1]
            const trim=(p,h)=>[p[0]+f*.009,p[1]+h,p[2]]
            Q(trim(a,-.009),trim(b,-.009),trim(b,.013),trim(a,.013),'chrome')
          }
        }else{
          for(const z of [-1.77,-1.66]){
            const vent=(u,t)=>{
              const q=(z+t+2.15)/.68,w=.965+.035*q,h=.67+.204*q
              return [f*w*u,h-.028+.034*(u-.68)/.275,z+t]
            }
            Q(vent(.704,0),vent(.896,.012),vent(.896,.065),vent(.704,.043),black)
          }
        }
        // Twin recessed running lights and a tapered mirror housing.
        const eye=(u,t,rise=0)=>[f*(.439+.286*u+.113*t),.498+.165*t+.014*u+rise,-2.441+.244*t+.033*u]
        Q(eye(0,0),eye(1,0),eye(1,1),eye(0,1),'#091422:12')
        for(const t of [.136,.542]){
          Q(eye(.073,t,.007),eye(.932,t,.007),eye(.932,t+.159,.007),eye(.073,t+.159,.007),'#e5edfb:5')
        }
        Q(eye(.936,.036,.008),eye(.992,.036,.008),eye(.992,.883,.008),eye(.936,.883,.008),'#ff9320:5')
        Q([f*.853,.817,-.54],[f*.859,.905,-.59],[f*1.132,.98,-.49],[f*1.083,.887,-.46],m)
        Q([f*.859,.905,-.59],[f*.884,.958,-.417],[f*1.095,.989,-.413],[f*1.132,.98,-.49],m)
        Q([f*.884,.958,-.417],[f*1.095,.989,-.413],[f*1.083,.887,-.46],[f*.853,.817,-.54],'darkglass')
      }
    }
    box(0,.301,hero?-2.511:-2.431,.978,.17,.05,black)
    box(0,.158,hero?-2.436:-2.36,1.67,.058,.21,black)
    box(0,.459,hero?2.413:2.355,1.53,.248,.044,coal)
    box(0,.493,hero?2.443:2.389,.432,.147,.028,'ivory')
    if(hero){
      box(0,.262,.01,1.58,.228,4.264,black)
      box(0,.297,2.406,1.76,.102,.11,'rubber')
      box(0,.709,2.457,.079,.059,.016,'chrome',0,0,.785)
      // Recessed plate and inspection studs.
      box(0,.489,2.462,.366,.092,.013,'navy')
      for(const f of signs)box(f*.191,.495,2.461,.017,.017,.008,'chrome')
      for(const j of [-2,-1,0,1,2])box(j*.05,.495,2.472,.029,.041,.009,'pearl')
      for(const f of signs)box(f*.672,1.009,2.034,.05,.228,.165,black)
      box(0,1.138,2.037,2.039,.054,.281,black,0,-.098)
      // Recessed diffuser, lower vanes and separate high centre stop lamp.
      box(0,.277,2.479,.817,.055,.018,'#190d13:12')
      box(0,.278,2.492,.477,.018,.006,'#ff1b05:5')
      for(const f of signs){
        for(let i=0;i<5;i++){
          const x=.376+.046*i
          Q([f*x,.355,2.468],[f*(x+.024),.355,2.468],[f*(x+.054),.555,2.468],[f*(x+.034),.555,2.468],'#0a1117:12')
        }
        Q([f*.038,1.132,2.181],[f*.928,1.132,2.181],[f*.928,1.148,2.181],[f*.038,1.148,2.181],'#d22f10:5')
        const hood=(i,k)=>{
          const [z,w,h]=body[i]
          return [f*w*k,h-.049+.015*k/.68+.005,z]
        }
        for(let i=1;i<=13;i++){
          Q(hood(i-1,.458),hood(i-1,.468),hood(i,.468),hood(i,.458),'#753416:9')
          const u=body[i-1][0]
          if(u<-1.957)continue
          Q(hood(i-1,.214),hood(i-1,.219),hood(i,.219),hood(i,.214),'#ffb256:9')
        }
      }
      for(let j=-6;j<=6;j++)box(j*.071,.299,-2.546,.012,.149,.018,'steel')
      for(let j=0;j<4;j++)box(0,.248+j*.036,-2.548,.912,.007,.015,coal)
      // Diamond enamel emblem, visibly inset in the nose.
      Q([-.043,.478,-2.425],[0,.503,-2.386],[.043,.478,-2.425],[0,.457,-2.47],'gold')
    }else g.solid(cx,5.65,cz,4.83,1.3,2.13,11,'',true)
  }
  const tones=['#477b9b:9','ivory','#a73530:9','teal','#cedeeb:9','#d09537:9','white']
  for(let i=0;i<tones.length;i++){
    const [x,z]=bays[i]
    coupe(x,z,Math.sign(x)*pi/2,tones[i],false)
  }
  g.tag(13)
  coupe(0,61,0,paint,true)
  g.tag(0)
}

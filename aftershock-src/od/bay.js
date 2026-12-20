// The marina opens through Odyssey's starboard waterline. Ski coordinates are
// relative to the centre of flotation, with their bows facing positive X.
const graphite='#14202a', carbon='#33434b', trim='#526a77', yellow='#ffb72d'
const signs=[-1,1]
function ski(g,lane) {
  const z=104+lane*8
  const paint=['#ff5705:9','#ff4802:9','#ff6109:9'][lane]
  const p=(x,y,w)=>[x+23,y,z+w]
  const b=(x,y,w,W,H,D,m,a=0,f=0,r=0)=>g.box(x+23,y,z+w,W,H,D,m,a,f,r)
  const q=(a,b,c,d,m)=>g.quad(p(...a),p(...b),p(...c),p(...d),m)
  const t=(a,b,r,m,n=7,R=r)=>g.tube(p(...a),p(...b),r,m,n,R)
  g.tag(10+lane)
  // Join matching chine lines, cap the cut transom, then close the nose.
  function loft(stations,section,paints,smooth=100) {
    for(const s of signs) {
      const rows=stations.map(st=>section(st,s))
      // Interpolate along the mould, but retain the creases between
      // adjacent hull strakes. All normals stay attached to the vehicle.
      const point=(i,k,d)=>{
        const u=rows[Math.max(0,i-1)][k],v=rows[Math.min(rows.length-1,i+1)][k]
        const round=d>=smooth
        const a=rows[i][round?Math.max(smooth-1,k-1):d-1]
        const c=rows[i][round?Math.min(rows[i].length-1,k+1):d]
        const tx=v[0]-u[0],ty=v[1]-u[1],tz=v[2]-u[2],dy=round&&k===rows[i].length-1?0:c[1]-a[1],dz=c[2]-a[2]
        const pos=p(...rows[i][k])
        return [pos[0],pos[1],pos[2],ty*dz-tz*dy,-tx*dz,tx*dy]
      }
      for(let i=1;i<rows.length;i++) {
        for(let k=1;k<rows[i].length;k++)
          g.quad(point(i-1,k-1,k),point(i-1,k,k),point(i,k,k),point(i,k-1,k),paints[k-1])
      }
      for (const row of [rows[0],rows[rows.length-1]]) {
        // Carry the rub rail and each coat of paint straight across the stern.
        for(let j=1;j<row.length;j++){
          const a=row[j-1],b=row[j],m=paints[j-1]
          const l=p(a[0],a[1],0),r=p(b[0],b[1],0)
          if(a[2]&&a[1]!==b[1])g.tri(l,p(...a),p(...b),m)
          if(b[2]&&a[1]!==b[1])g.tri(l,p(...b),r,m)
        }
      }
    }
  }
  loft([[-2.09,.471,-.13,.23],[-2.073,.559,-.15,.232],[-2.036,.623,-.18,.235],[-1.96,.68,-.22,.24],[-1.52,.75,-.32,.25],
    [-.72,.795,-.37,.27],[.3,.8,-.35,.32],[.91,.75,-.29,.42],[1.49,.56,-.11,.52],
    [1.704,.432,.005,.562],[1.86,.31,.11,.59],[2.09,.078,.4,.64]],([x,w,k,h],s)=>{
    const r=s*w
    return [[x,k,0],[x,k+(h-k)*.34,r*.76],[x,h-.095,r*.96],[x,h-.077,r*.986],
      [x,h-.054,r*1.004],[x,h-.024,r*1.011],[x,h+.011,r*1.005],[x,h+.033,r*.987],
      [x,h+.042,r*.957],[x,h+.094,r*.914],[x,h+.115,r*.858],[x,h+.121,0]]
  },['#101e28','#183948','chrome','#13232a:12','#20323d:12','#111e29:12',
    '#24333b:12',carbon,paint,'#ff751a:9',graphite],3)
  // One raised line runs from the tail fairing through the narrow waist to
  // the forward cowl. The recess outside this line is the rider's foot well.
  const cowl=[[-1.8,.42,.33,.59],[-1.57,.52,.34,.72],[-1.23,.49,.35,.8],[-.58,.33,.37,.66],
    [-.1,.31,.4,.73],[.22,.39,.42,.99],[.62,.58,.48,1.19],[.89,.59,.53,1.14],
    [1.22,.51,.57,.98],[1.57,.374,.64,.86],[1.88,.183,.71,.8]]
  loft([[-1.856,.247,.33,.489],[-1.839,.339,.33,.544],...cowl],([x,w,h,H],s)=>{
    const r=w*s
    return [[x,h,0],[x,h+.018,r],[x,h+(H-h)*.68,r*.925],[x,h+(H-h)*.821,r*.837],[x,h+(H-h)*.949,r*.61],[x,H,0]]
  },[carbon,paint,paint,'#ff7111:9',graphite],2)
  // Sculpted two-place seat with a welt and a stepped pillion.
  loft([[-1.698,.112,.616,.749],[-1.665,.221,.624,.821],[-1.596,.303,.65,.909],[-1.51,.341,.69,.97],[-1.42,.358,.728,1.006],[-1.34,.363,.75,1.016],
    [-1.01,.356,.72,.986],[-.82,.34,.702,.953],[-.74,.33,.68,.906],[-.68,.32,.66,.864],
    [-.55,.307,.658,.833],[-.36,.29,.648,.833],[-.095,.265,.7,.895],[.115,.183,.796,.991]],
    ([x,w,h,H],s)=>[[x,h,0],[x,h+.015,s*w*.91],[x,H-.097,s*w],[x,H-.087,s*w*1.002],
      [x,H-.042,s*w*.946],[x,H-.011,s*w*.705],[x,H,0]],
      [graphite,'rubber','#d98848','#25323a:11','#35434a:11','#2d393f:11'],4)
  for(const s of signs) {
    // Follow the changes in beam and sheer so the intake surrounds sit
    // flush on the curved panel. The pale pinstripe crests at the console.
    const face=(j,a,d=.014)=>{
      const [x,w,h,H]=cowl[j]
      return [x,h+.018+(H*.68+h*.32-h-.018)*a,s*(w*(1-.075*a)+d)]
    }
    const panel=(j,a,b,c,d,m)=>q(face(j,a),face(j,b),face(j+1,c),face(j+1,d),m)
    panel(5,.21,.27,.8,.07,graphite)
    panel(6,.07,.8,.8,.28,graphite)
    panel(7,.28,.8,.77,.63,graphite)
    panel(6,.86,.943,.941,.871,'ivory')
    panel(7,.871,.941,.883,.85,'ivory')
    panel(1,.31,.75,.67,.54,graphite)
    for(let i=0;i<3;i++) {
      const x=.627+i*.067, w=s*(.58+.002*i)
      q([x,.625,w],[x+.041,.81,w],[x+.069,.811,w],[x+.025,.626,w],trim)
    }
    // Rear boarding platform, stern handles and patterned foot trays.
    t([-1.69,.649,s*.421],[-1.32,.77,s*.455],.038,'rubber',6)
    t([-1.32,.77,s*.455],[-1.19,.722,s*.417],.033,'rubber',6)
    // An inset rubber footboard with moulded tread and a narrow pinstripe.
    q([-1.12,.403,s*.426],[.27,.45,s*.434],[.27,.45,s*.686],[-1.12,.403,s*.626],carbon)
    for(let i=0;i<9;i++) {
      const x=-1.11+i*.15,y=.407+.0051*i
      q([x,y,s*.459],[x+.013,y+.001,s*.459],[x+.062,y+.003,s*.62],[x+.043,y+.002,s*.62],'rubber')
    }
    panel(2,.12,.16,.33,.27,'#ffd9ae')
    panel(3,.27,.33,.46,.43,'#ffd9ae')
    panel(4,.43,.46,.17,.14,'#ffd9ae')
    // The intake grille wraps around the cowl to a backwards facing lip.
    for(let i=0;i<4;i++){
      const x=.928+i*.054, y=.675+i*.013, v=.55-i*.014
      q([x,y,s*v],[x+.019,y+.117-i*.021,s*(v-.026)],[x+.031,y+.117-i*.021,s*(v-.026)],[x+.014,y,s*(v+.001)],'steel')
    }
    q([.79,1.166,s*.29],[1.27,.975,s*.27],[1.72,.851,s*.118],[1.3,.983,s*.158],'#3d4a50')
    q([.9,1.155,s*.223],[1.26,.992,s*.087],[1.69,.86,s*.055],[1.26,.99,s*.123],'chrome')
    // Swept aluminium bar, grip, throttle paddle, and outboard mirrors.
    t([.46,1.169,0],[.305,1.241,.349*s],.042,'steel')
    t([.31,1.237,.32*s],[.223,1.267,.578*s],.051,'rubber',8)
    t([.312,1.238,.316*s],[.29,1.247,.38*s],.068,paint,6)
    t([.307,1.208,.384*s],[.292,1.186,.546*s],.018,'chrome',5)
    // Ribbed, replaceable sleeve over the throttle tube.
    for(let j=0;j<4;j++){
      const a=.415+j*.036, l=(a-.32)/.258
      const x=.31-.087*l,y=1.237+.03*l
      // Only the outer arc is exposed. Leave the rubber below intact.
      const rib=(k,d)=>{
        const theta=k*.75
        return [x-.003*d-.052*Math.cos(theta),y+.001*d+.053*Math.sin(theta),
          s*(a+.008*d-.019*Math.cos(theta)-.006*Math.sin(theta))]
      }
      for(let k=-1;k<2;k++)q(rib(k,0),rib(k+1,0),rib(k+1,1),rib(k,1),carbon)
    }
    t([.301,1.244,s*.352],[.297,1.246,s*.369],.071,'chrome',6)
    t([.233,1.264,s*.551],[.225,1.268,s*.58],.058,carbon,7)
    // A swept pod and a bevelled reflecting insert, tilted towards the rider.
    t([.69,1.033,s*.416],[.709,1.184,s*.638],.03,'rubber',6)
    const visor=[[-.525,-.23],[-.515,.21],[-.4,.39],[-.13,.48],[.37,.46],[.52,.255],[.485,-.22],[.30,-.438],[-.32,-.398]]
    const frame=(j,scale,x)=>{
      const v=visor[j%visor.length],u=.274*scale*v[0],h=.165*scale*v[1]
      return [.65+x-.29*u-.16*h,1.212+h,s*(.661+u)]
    }
    for(let j=0;j<visor.length;j++){
      q(frame(j,1,0),frame(j+1,1,0),frame(j+1,.66,.085),frame(j,.66,.085),j===2||j===3?paint:graphite)
      q(frame(j,1,0),frame(j+1,1,0),frame(j+1,.84,-.01),frame(j,.84,-.01),'rubber')
      q(frame(j,.84,-.01),frame(j+1,.84,-.01),frame(j+1,.79,-.004),frame(j,.79,-.004),'chrome')
      g.tri(p(...frame(j,.79,-.004)),p(...frame(j+1,.79,-.004)),p(.646,1.212,s*.661),'#3983ad:1')
      g.tri(p(...frame(j,.66,.085)),p(...frame(j+1,.66,.085)),p(.749,1.212,s*.661),graphite)
    }
  }
  // The dash faces aft, visible below the rider's normal sight line.
  loft([[.322,.209,1.152,1.312],[.378,.263,1.123,1.356],[.538,.269,1.134,1.355],[.73,.216,1.159,1.284],[.866,.145,1.163,1.224]],
    ([x,w,h,H],s)=>[[x,h,0],[x,h+.029,w*s],[x,H-.043,w*s],[x,H,w*s*.692],[x,H,0]],
    [graphite,'rubber',paint,paint])
  const screen=(y,w,d=.29)=>[d+.22*y,y+1.242,w]
  const bezel=[[-.074,-.126],[-.038,-.198],[.028,-.201],[.061,-.167],[.072,-.074],
    [.072,.074],[.061,.167],[.028,.201],[-.038,.198],[-.074,.126]]
  const border=(j,d,r)=>{
    const [a,h]=bezel[j%bezel.length]
    return screen(a*r,h*r,d)
  }
  for(let j=0;j<bezel.length;j++){
    const next=(j+1)%bezel.length
    q(border(j,.344,1.42),border(next,.344,1.42),border(next,.303,1.21),border(j,.303,1.21),j>=2&&j<7?paint:graphite)
    q(border(j,.303,1.21),border(j+1,.303,1.21),border(j+1,.276,1.13),border(j,.276,1.13),'#192027:12')
    q(border(j,.276,1.13),border(j+1,.276,1.13),border(j+1,.275,1.09),border(j,.275,1.09),'chrome')
    q(border(j,.275,1.09),border(j+1,.275,1.09),border(j+1,.29,1),border(j,.29,1),'rubber')
    g.tri(p(...border(j,.29,1)),p(...border(j+1,.29,1)),p(...screen(0,0)),'#001623:0')
  }
  // Continuous tubular handle with a moulded centre pad and a pair of collars.
  g.line([[.294,1.247,-.338],[.235,1.19,-.252],[.177,1.131,-.151],
    [.163,1.121,-.097],[.163,1.121,.097],[.177,1.131,.151],
    [.235,1.19,.252],[.294,1.247,.338]].map(a=>p(...a)),.052,'rubber',7)
  g.box(23.137,1.125,z,.111,.137,.277,'#121c27:12',0,0,-.123,.028)
  for(const s of signs){
    t([.247,1.202,.27*s],[.255,1.211,.283*s],.056,'steel',6)
    t([.185,1.14,.164*s],[.192,1.147,.176*s],.056,graphite,6)
    // A central spine and an outer moulding give the cowl a racing profile.
    const ridge=[[.329,1.361,.073],[.39,1.376,.104],[.533,1.372,.133],[.733,1.301,.096],[.884,1.237,.039]]
    for(let j=0;j<ridge.length-1;j++){
      const pt=(i,u,h)=>[ridge[i][0],ridge[i][1]+h,s*ridge[i][2]*u]
      q(pt(j,0,0),pt(j,1,-.009),pt(j+1,1,-.009),pt(j+1,0,0),graphite)
      q(pt(j,1,-.009),pt(j,1.14,-.017),pt(j+1,1.14,-.017),pt(j+1,1,-.009),'#ff993b:9')
    }
    for(const u of [-1,1]){
      const bolt=(j,r,d)=>screen(.041*u+r*Math.cos(j*1.04719755),.212*s+r*Math.sin(j*1.04719755),d)
      for(let j=1;j<5;j++){
        g.tri(p(...bolt(0,.009,.263)),p(...bolt(j,.009,.263)),p(...bolt(j+1,.009,.263)),'steel')
        g.tri(p(...bolt(0,.004,.262)),p(...bolt(j,.004,.262)),p(...bolt(j+1,.004,.262)),graphite)
      }
    }
    // Separately tooled rocker cap with a recessed slot and backlight.
    g.box(23.264,1.247,z+s*.337,.097,.168,.097,'#17212c:12',0,0,-.084,.014)
    t([.218,1.274,s*.336],[.195,1.278,s*.336],.026,s>0?'#f32b06:9':'#038499:9',12,.023)
    q([.193,1.276,s*.326],[.193,1.276,s*.346],[.193,1.28,s*.346],[.193,1.28,s*.326],'white')
  }
  b(-1.894,.37,0,.31,.028,.851,'rubber')
  for(let j=0;j<16;j++){
    const w=(j-7.5)*.049
    q([-2.02,.385,w],[-1.794,.385,w+.026],[-1.794,.385,w+.036],[-2.02,.385,w+.01],carbon)
  }
  for(const s of signs){
    // Stern grab handle and recessed reflectors.
    t([-1.713,.605,s*.272],[-1.818,.641,s*.239],.025,'chrome',6)
    t([-1.818,.641,s*.239],[-1.818,.641,0],.025,'rubber',6)
    t([-2.085,.169,s*.353],[-2.127,.168,s*.353],.047,'chrome',6)
  }
  t([-2.028,.024,0],[-2.2,.024,0],.155,'steel',9,.124)
  t([-2.2,.024,0],[-2.216,.024,0],.096,'black',8)
  for (const s of signs) {
    // The towing eyes are a continuous swept shackle, pinned into the
    // transom. The bottom catches water as the stern rocks in its slip.
    b(-2.099,.238,s*.351,.033,.065,.171,'rubber')
    b(-2.118,.239,s*.351,.013,.037,.146,'#b6240c:9')
    const swept=(k,j)=>{
      const a=k*Math.PI/4, theta=j*Math.PI*.4
      const dy=Math.sin(a),dz=Math.cos(a),u=Math.cos(theta),v=Math.sin(theta)
      const y=.132-.065*dy
      return [23-2.156+.014*u+.15*(y-.132),y-.014*dy*v,z+s*.351+dz*(.059+.014*v),u,-dy*v,dz*v]
    }
    for(let k=0;k<8;k++)for(let j=0;j<5;j++)
      g.quad(swept(k,j),swept(k,j+1),swept(k+1,j+1),swept(k+1,j),'chrome')
    t([-2.119,.168,s*.351],[-2.165,.168,s*.351],.029,'steel',5,.024)
    // The wet black pad has a recessed orange border, wrapped round
    // the rear corners of the boarding platform.
    q([-2.043,.386,s*.414],[-2.017,.386,s*.425],[-1.813,.386,s*.425],[-1.813,.386,s*.408],paint)
    q([-2.043,.386,s*.414],[-2.043,.386,0],[-2.026,.386,0],[-2.026,.386,s*.417],paint)
  }
  rider(g,z)
  g.tag(0)
}

// The same grip, glove and sleeve turn with the vehicle. The cloth subset
// is visible only on the occupied ski. The right hand belongs to the weapon.
function rider(g,z) {
  const black='#121923:10',shell='#202938:10',trim='#323a42:10',binding='#080e15:10',tape='#f05c14:10'
  const make=(path,n)=>{
    let previous
    for(let i=0;i<path.length;i++){
      const [x,y,w,r,d,m]=path[i],a=path[Math.max(0,i-1)],b=path[Math.min(path.length-1,i+1)]
      const dx=b[0]-a[0],dy=b[1]-a[1],k=1/Math.hypot(dx,dy)
      const u=-dy*k,v=dx*k
      const row=[]
      for(let j=0;j<n;j++){
        const theta=j*2*Math.PI/n,c=Math.cos(theta),s=Math.sin(theta)
        row.push([23+x+u*r*c,y+v*r*c,z+w+d*s,u*c*d,v*c*d,s*r])
      }
      if(i){
        for(let j=0;j<n;j++){
          const h=(j+1)%n
          g.quad(previous[j],previous[h],row[h],row[j],m)
        }
      }
      if(i===path.length-1)for(let j=2;j<n;j++)g.tri(row[0],row[j-1],row[j],m)
      previous=row
    }
  }
  // The wetsuit continues beneath the helmet even during a full
  // look-back. The upper sleeve is inserted inside the shoulder seam.
  make([[-.563,.77,0,.157,.214,black],[-.616,.965,0,.156,.229,black],
    [-.617,1.16,0,.183,.234,shell],[-.61,1.32,0,.186,.272,black],
    [-.612,1.393,0,.154,.254,shell],[-.614,1.416,0,.135,.193,binding]],10)
  for(const side of signs){
    make([[-.589,.895,.137*side,.107,.111,black],[-.361,.891,.292*side,.092,.101,black],
      [-.091,.819,.367*side,.084,.079,shell],[-.073,.743,.397*side,.089,.082,binding],
      [-.228,.448,.445*side,.058,.068,black]],7)
  }
  // An articulated elbow, fitted sleeve, reflective piping and wrist seal.
  make([[-.634,1.349,-.135,.086,.093,black],[-.567,1.326,-.227,.107,.108,shell],[-.479,1.224,-.334,.092,.098,shell],
    [-.333,1.038,-.435,.093,.092,black],[-.229,1.012,-.472,.086,.083,shell],
    [-.077,1.099,-.495,.082,.081,black],[.047,1.176,-.501,.065,.068,shell],
    [.057,1.181,-.501,.068,.071,binding],[.068,1.187,-.501,.068,.071,tape],
    [.084,1.199,-.501,.062,.064,binding],[.104,1.213,-.503,.065,.064,black],
    [.115,1.22,-.503,.062,.061,trim]],8)
  // The back of the hand widens across the four metacarpals.
  make([[.089,1.206,-.499,.055,.056,binding],[.121,1.235,-.493,.062,.061,black],
    [.151,1.269,-.488,.052,.072,shell],[.177,1.296,-.476,.046,.081,black],
    [.212,1.312,-.469,.039,.082,shell],[.245,1.315,-.464,.027,.077,binding]],8)
  // Four separate, staggered fingers curl over the front of the grip.
  for(let i=0;i<4;i++){
    const w=-.407-i*.038, x=.31+.337*(w+.32), y=1.237-(w+.32)*.116
    const r=[.021,.022,.021,.018][i]
    make([[x-.087,y+.044,w-.013,r*.94,r,binding],
      [x-.054,y+.067,w-.006,r*1.19,r*1.09,shell],
      [x-.018,y+.068,w,r,r,trim],[x+.025,y+.053,w+.007,r,r,black],
      [x+.052,y+.017,w+.011,r*.955,r*.99,shell],
      [x+.053,y-.023,w+.012,r*.79,r*.84,binding]],6)
  }
  // Opposable thumb tucks under the inboard side, clear of the stop switch.
  make([[.146,1.227,-.456,.034,.042,black],[.181,1.226,-.421,.032,.035,shell],
    [.211,1.216,-.399,.029,.027,black],[.259,1.196,-.399,.025,.024,trim],
    [.296,1.199,-.408,.019,.022,black]],6)
}

function finger(g,z) {
  const top=(x,w,d,h,m)=>g.quad([x-w/2,.654,z+d-h/2],[x+w/2,.654,z+d-h/2],
    [x+w/2,.654,z+d+h/2],[x-w/2,.654,z+d+h/2],m)
  g.box(22.525,.353,z,9.65,.594,2.25,'steel')
  g.solid(22.525,.353,z,9.65,.594,2.25)
  // The steel tray stops above the water. Its inset float stays immersed
  // through the trough of a wave, including at the exposed end of the slip.
  g.box(22.525,-.124,z,9.61,.414,2.224,'#18323b:9')
  top(22.525,9.53,0,1.912,'#30424b:2')
  for(let i=0;i<9;i++) {
    const x=18.25+1.064*i
    g.quad([x-.504,.662,z-.92],[x+.504,.662,z-.92],[x+.504,.662,z+.92],[x-.504,.662,z+.92],i%2?'#536e77:9':'#607b82:9')
    for(const s of signs) g.quad([x-.485,.663,z+s*.64],[x+.485,.663,z+s*.64],
      [x+.485,.663,z+s*.67],[x-.485,.663,z+s*.67],'#172e39:12')
    // An inset nonskid pad for each gangway tile, clipped at the corners.
    const pad=(u,v)=>[x+u,.664,z+v]
    const edge=[[-.422,-.486],[-.344,-.554],[.344,-.554],[.422,-.486],[.422,.486],[.344,.554],[-.344,.554],[-.422,.486]]
    const pp=j=>pad(...edge[j])
    const dark=i%2?'#394d56:12':'#3c535e:12'
    g.quad(pp(0),pp(1),pp(2),pp(3),dark)
    g.quad(pp(0),pp(3),pp(4),pp(7),dark)
    g.quad(pp(4),pp(5),pp(6),pp(7),dark)
    for(const s of signs){
      const u=x+s*.289
      g.quad([u-.013,.666,z-.402],[u+.013,.666,z-.402],
        [u+.013,.666,z+.402],[u-.013,.666,z+.402],'#243940:12')
    }
    if(i%3===1){
      for(const s of signs)g.quad([x+.118,.666,z],
        [x-.043,.666,z+s*.155],[x-.113,.666,z+s*.155],[x+.039,.666,z],yellow)
    }
  }
  for(const s of signs) {
    top(22.52,9.53,s*1.014,.094,'#ffae23:9')
    for(let i=0;i<9;i++){
      const x=17.85+i*1.064
      g.quad([x,.657,z+.955*s],[x+.14,.657,z+1.076*s],[x+.282,.657,z+1.076*s],[x+.142,.657,z+.955*s],graphite)
    }
    // Double-folded edge, drain slots and countersunk fasteners.
    for(let j=0;j<9;j++) {
      const x=18.25+1.064*j
      for(const u of [-1,1]){
        const xx=x+.447*u,v=z+s*.809,r=.038
        g.quad([xx-r,.668,v],[xx,.668,v-r],[xx+r,.668,v],[xx,.668,v+r],'#465c6b:2')
      }
      g.quad([x-.35,.665,z+.744*s],[x+.35,.665,z+.744*s],[x+.329,.665,z+.78*s],[x-.329,.665,z+.78*s],'#162e38:12')
    }
    g.box(22.525,.606,z+s*1.126,9.625,.084,.045,'chrome')
    g.box(22.525,.438,z+s*1.127,9.61,.092,.039,'#314755:2')
    g.box(22.52,.233,z+s*1.12,9.5,.189,.071,'rubber')
    const waterline=z+s*1.128
    g.quad([17.71,.056,waterline],[27.34,.056,waterline],
      [27.34,.143,waterline],[17.71,.143,waterline],'#203c42:9')
    for(const x of [19.31,25.67]) {
      // The inboard half of each fender is inside the pontoon. Only
      // skin and cap the exposed half instead of drawing four buried caps.
      const arc=(j,t,r)=>{
        const a=(j/5-.5)*Math.PI,dy=Math.sin(a),dz=s*Math.cos(a)
        return [x+t,.247+r*dy,z+s*1.12+r*dz,0,dy,dz]
      }
      for(let j=0;j<5;j++){
        const skin=j<2?'#13232d:9':'rubber'
        g.quad(arc(j,-.49,.173),arc(j,.49,.173),arc(j+1,.49,.173),arc(j+1,-.49,.173),skin)
        for(const u of signs){
          g.tri([x+.49*u,.247,z+1.12*s],arc(j,.49*u,.173),arc(j+1,.49*u,.173),skin)
          g.quad(arc(j,.38*u,.179),arc(j,.455*u,.179),arc(j+1,.455*u,.179),arc(j+1,.38*u,.179),'#516976:2')
        }
      }
      mooringCleat(g,x,z+s*.945)
    }
  }
  g.box(27.35,.364,z,.074,.326,2.23,'rubber')
  for(const s of signs){
    g.box(27.399,.422,z+s*.83,.024,.114,.244,'light')
    // Reflective chevrons face the approaching rider, between the lamps.
    for(let j=0;j<3;j++){
      const a=z+s*(.034+j*.208)
      g.quad([27.391,.492,a],[27.391,.492,a+s*.098],
        [27.391,.235,a+s*.226],[27.391,.235,a+s*.128],yellow)
    }
  }
}

function mooringCleat(g,x,z) {
  // Tapered, upturned horns cast in one piece. Neither the feet nor
  // the joins between the horns and barrel need internal caps.
  g.box(x,.668,z,.414,.04,.162,'#384d57:2')
  const section=(u,lo,hi,w)=>[[x+u,lo,z-w],[x+u,lo,z+w],[x+u,hi,z+w],[x+u,hi,z-w]]
  const join=(a,b,m)=>{
    for(let j=0;j<4;j++){
      const k=(j+1)%4
      g.quad(a[j],a[k],b[k],b[j],m)
    }
  }
  const left=section(-.153,.822,.891,.052),right=section(.153,.822,.891,.052)
  join(left,right,'chrome')
  for(const s of signs){
    const tip=section(s*.278,.866,.902,.026)
    join(s<0?left:right,tip,'chrome')
    g.quad(tip[0],tip[1],tip[2],tip[3],'chrome')
    const foot=(y,w,d)=>[[x+s*.119-w,y,z-d],[x+s*.119+w,y,z-d],
      [x+s*.119+w,y,z+d],[x+s*.119-w,y,z+d]]
    join(foot(.685,.04,.054),foot(.826,.028,.04),'steel')
  }
}

function ring(g,x,y,z,side) {
  const pt=(i,r,d)=>[x+Math.cos(i*Math.PI/10)*r,y+Math.sin(i*Math.PI/10)*r,z+d*side]
  for(let i=0;i<20;i++) {
    const m=i%5===0?'ivory':'orange'
    g.quad(pt(i,.402,.064),pt(i,.47,.184),pt(i+1,.47,.184),pt(i+1,.402,.064),m)
    g.quad(pt(i,.47,.184),pt(i,.606,.18),pt(i+1,.606,.18),pt(i+1,.47,.184),m)
    g.quad(pt(i,.606,.18),pt(i,.683,.059),pt(i+1,.683,.059),pt(i+1,.606,.18),m)
  }
}
function crane(g) {
  const x=19.42,z=127.93
  const shaft=(a,b,r,m,R=r)=>g.tube([x,a,z],[x,b,z],r,m,12,R)
  shaft(.65,.95,.712,'steel')
  shaft(.95,1.54,.638,'chrome',.412)
  shaft(1.54,6.08,.382,'steel')
  for(const y of [1.58,5.61]) shaft(y,y+.17,.46,'chrome')
  g.solid(x,3.5,z,1,5.7,1)
  g.box(22.78,6.098,z,7.595,.622,.802,'steel')
  g.box(22.83,6.068,z-.408,7.33,.25,.046,'chrome')
  g.box(22.84,5.725,z,7.566,.136,.706,graphite)
  g.tube([x,3.83,z],[22.235,5.82,z],.162,'chrome',8)
  for(const x1 of [20.3,25.9]) g.box(x1,6.1,z-.445,.275,.55,.088,yellow)
  g.box(25.29,5.671,z,1.05,.511,.863,'rubber')
  for(const a of [-1,1]) g.tube([25.29+a*.213,5.48,z],[25.29+a*.064,4.08,z],.026,'black',5)
  g.box(25.29,4.043,z,.338,.359,.33,yellow)
  g.line([[25.29,3.93,z],[25.29,3.69,z],[25.15,3.582,z],[25.026,3.653,z],[25.026,3.758,z]],.046,'rubber',6)
}

function station(g) {
  const block=(x,y,z,w,h,d,m)=>{
    g.box(x,y,z,w,h,d,m)
    g.solid(x,y,z,w,h,d)
  }
  // Drainable teak landing, dry service wings, and the well below the waves.
  block(12.35,.34,113.5,10.7,.62,37,'walnut')
  block(23.35,.34,96.9375,11.3,.62,3.875,'#9ca8a7')
  block(23.35,.34,128.5625,11.3,.62,6.875,'#9ca8a7')
  block(23.35,-2.16,113.5,11.3,.32,37,'#164553')
  block(17.485,-.99,113.5,.43,2.04,37,'#254451')
  block(7.12,4.82,113.5,.24,8.6,37,'pearl')
  block(18,9.15,113.5,22,.3,37,'pearl')
  // Set the drain just proud of the decking at each gangway entrance.
  g.box(17.49,.629,113.5,.37,.068,36.6,'chrome')
  const wood=['teak','teak','oak','teak','teak']
  for(let i=0;i<36;i++) {
    const x=7.26+i*.278
    const offset=[0,1.83,-1.83,.915,-.915][i%5]
    const cuts=[95.2,104.35+offset,113.5+offset,122.65+offset,131.8]
    for(let j=0;j<4;j++) {
      const z=cuts[j],end=cuts[j+1]-.024
      g.quad([x,.66,z],[x+.265,.66,z],[x+.265,.66,end],[x,.66,end],wood[(i+2*j)%5])
    }
  }
  for(const s of signs) {
    const z=113.5+18.35*s
    // The aft companionway continues through the bulkhead. The rest
    // of this frame follows the parked craft in the fixed stock list.
    if(s>0)block(10.75,4.7,z,7.5,8.7,.3,'pearl')
    else block(18,4.7,z,22,8.7,.3,'pearl')
    block(23.35,-.813,z,11.3,2.374,.3,'#426273')
    g.box(17.98,1.063,z-.174*s,21.73,.797,.067,trim)
    g.box(17.98,1.48,z-.18*s,21.73,.059,.08,'brass')
    for(let i=0;i<6;i++) {
      const x=8.08+i*3.72
      if(s<0||x<14.5||x>17.4)g.box(x,5.12,z-.173*s,.068,7.12,.079,'#b6c8c9')
      g.box(x,8.73,z-.293*s,.205,.551,.443,'ivory')
    }
    ring(g,s<0?18.87:18.25,2.69,z-.18*s,-s)
    // Twin hydraulic arms behind a radiused portal frame.
    const arch=[[0,.65],[.04,5.84],[.28,6.76],[.77,7.53],[1.53,8.09],[2.68,8.39],[3.36,8.42]]
    const v=(a,b)=>[a,b[1],z-s*(.66+b[0])]
    for(let i=1;i<arch.length;i++) {
      const a=arch[i-1],b=arch[i]
      g.quad(v(28.96,a),v(28.96,b),v(27.95,b),v(27.95,a),'ivory')
      for(const x of [27.95,28.96]) g.quad(v(x,a),v(x,b),[x,8.99,v(x,b)[2]],[x,8.99,v(x,a)[2]],'pearl')
    }
    g.box(28.46,4.814,z-s*.443,1.01,8.37,.444,'white')
    g.solid(28.46,4.794,z-s*.547,1.01,8.38,.68)
    g.tube([27.87,1.09,z-.79*s],[27.87,5.34,z-1.22*s],.15,graphite,10)
    g.tube([27.87,5.29,z-1.22*s],[27.87,8.27,z-2.18*s],.089,'chrome',9)
    for(let j=0;j<4;j++) g.box(27.872,1.28+j*.397,z-.426*s,.085,.172,.519,j%2?'rubber':yellow,0,.27*s)
    g.box(27.774,2.22,z-s*.642,.22,.88,.469,'steel')
    for(let i=0;i<3;i++) g.tube([27.661,2.48-.23*i,z-s*.642],[27.6,2.48-.23*i,z-s*.642],.077,['red','gold','teal'][i],8)
    // Tools, orange flotation cases, and the slats on the drawer faces.
    const cx=s>0?23.4:13.5, cz=z-1.02*s
    block(cx,1.48,cz,4.84,1.65,1.29,trim)
    g.box(cx,2.34,cz,4.97,.106,1.41,'chrome')
    for(let j=0;j<3;j++) {
      const x=cx+1.58*(j-1)
      g.box(x,1.486,cz-.664*s,1.522,1.52,.053,'steel')
      for (let k=0;k<4;k++) g.box(x,.998+k*.328,cz-.712*s,1.316,.055,.066,graphite)
      g.box(x,2.68,cz,1.29,.567,.891,'orange')
      for(const f of signs) g.box(x+f*.416,2.702,cz,.078,.574,.923,'rubber')
      g.box(x,2.76,cz-.452*s,.42,.088,.089,graphite)
    }
    // Recessed naval-blue ribbing and a luminous edge behind the lift.
    const end=z-.193*s
    const wall=(x,y,w,h,off,m)=>g.quad([x-w*.5,y-h*.5,end-s*off],[x+w*.5,y-h*.5,end-s*off],
     [x+w*.5,y+h*.5,end-s*off],[x-w*.5,y+h*.5,end-s*off],m)
    wall(cx,4.787,5.883,6.508,.052,'#183345:9')
    wall(cx,6.003,5.528,3.68,.063,'#112632:9')
    for(let i=0;i<9;i++)wall(cx-2.48+i*.62,5.98,.049,3.58,.073,'#345866:2')
    wall(cx,7.95,5.906,.069,.082,'#8beaff:5')
    wall(cx,3.48,4.98,.069,.082,'#efb553:5')
    g.box(cx,4.01,z-.349*s,4.91,.366,.407,'steel')
    g.box(cx,3.93,z-.579*s,4.518,.119,.101,'light')
  }
  // A painted three-colour swell over the inboard launch lockers.
  const crest=(k,h)=>{
    const z=95.32+k*1.818
    const y=6.072+.407*Math.sin(.362*z)+.159*Math.sin(.604*z)
    return [7.258,y+h*(.754+.27*Math.cos(z*.286)),z]
  }
  for(let j=0;j<20;j++) {
    for(const [a,b,m] of [[-.82,-.45,'#244754'],[-.348,.29,'teal'],[.405,.493,'brass']]) {
      g.quad(crest(j,a),crest(j+1,a),crest(j+1,b),crest(j,b),m)
    }
  }
  // Passenger lift and call station in the inboard bulkhead.
  g.box(7.271,2.428,108,.056,3.556,4.466,'navy')
  for(const s of signs) {
    g.box(7.327,2.32,108+s*.861,.034,3.33,1.686,'steel')
    g.box(7.352,2.304,108+s*1.883,.034,3.325,.074,'light')
    g.box(7.372,2.324,108+s*.144,.054,2.096,.056,'chrome')
    g.box(7.468,4.488,108+s*.219,.086,.118,.566,'teal',0,s*.588)
  }
  g.box(7.294,2,110.69,.084,.646,.372,'navy')
  g.box(7.352,2.112,110.69,.042,.123,.224,'aqua')
  for(const z of [100,117,124]) {
    block(7.858,2.1,z,1.129,2.9,4.553,'#3d5b6b')
    for(let j=0;j<3;j++) {
      const u=z+(j-1)*1.5
      g.box(8.45,2.111,u,.098,2.728,1.422,j===1?'teal':'navy')
      g.box(8.526,2.06,u+.488,.073,.459,.069,'chrome')
      g.box(8.516,3.055,u,.063,.116,.556,'white')
    }
  }
}

function hatch(g) {
  // Retracted overhead door and its stainless runners. The well underneath
  // remains completely open from the transom-side quay to the sea.
  for(const x of [8.17,14.39,19.33,28.54]) {
    g.box(x,8.736,113.5,.41,.529,36.5,'steel')
    g.box(x,8.459,113.5,.142,.042,35.87,'light')
  }
  for(let i=0;i<9;i++) {
    const z=96.941+i*4.125
    g.box(13.43,8.779,z,11.65,.42,.242,'pearl')
    g.box(13.48,8.553,z,8.55,.031,.091,'light')
  }
  g.tag(20)
  g.box(24,8.654,113.5,8.429,.361,34.872,'#aec4ca')
  for(let i=0;i<8;i++) {
    const z=98.456+i*4.298
    g.box(24,8.449,z,8.26,.063,4.16,i%2?'#c2dddb':'#bbd6d7')
    for(const x of [20.82,27.29]) {
      const lamp=(k,r,h)=>[x+Math.sin(k*Math.PI/4)*r,h,z+Math.cos(k*Math.PI/4)*r]
      for(let k=0;k<8;k++) {
        g.quad(lamp(k,.19,8.418),lamp(k+1,.19,8.418),lamp(k+1,.141,8.33),lamp(k,.141,8.33),'chrome')
        g.tri([x,8.33,z],lamp(k,.141,8.33),lamp(k+1,.141,8.33),'light')
      }
    }
    if(i%2===1) {
      g.box(22.62,8.264,z,.068,.076,1.038,'chrome')
      for(const s of signs) g.box(22.62,8.33,z+s*.488,.068,.174,.069,'steel')
    }
    for(const side of signs){
      const v=z+side*1.864
      g.quad([20.052,8.408,v],[27.962,8.408,v],[27.962,8.408,v+.054],[20.052,8.408,v+.054],'#516571:2')
      g.quad([21.247,8.405,v],[26.621,8.405,v],[26.621,8.405,v+.04],[21.247,8.405,v+.04],'#ccebff:5')
    }
    // The satin ceiling reflects the water below in the room lighting pass.
    // Panel seams and the narrow brushed rails along the exposed edge.
    for(const x of [20.116,28.02]){
      g.quad([x,8.404,z-2.065],[x,8.404,z+2.065],[x+.085,8.404,z+2.065],[x+.085,8.404,z-2.065],'chrome')
    }
  }
  g.tag(0)
}

// Lighted service stairs rise from the teak landing to a working gantry.
function serviceStair(g){
  const x=15.944,z=121.53,w=2.52,d=.3875,h=.2
  for(let j=0;j<20;j++){
    const a=z+j*d,y=.65+(j+1)*h
    g.box(x,y-h*.5,a+d*.5,w,h,d,'ivory')
    g.solid(x,(y+.65)*.5,a+d*.5,w,y-.65,d,9)
    g.quad([x-w*.5,y+.003,a],[x+w*.5,y+.003,a],[x+w*.5,y+.003,a+d],[x-w*.5,y+.003,a+d],'teak')
    g.quad([x-1.195,y-.043,a-.008],[x+1.195,y-.043,a-.008],[x+1.195,y-.079,a-.008],[x-1.195,y-.079,a-.008],'light')
    g.quad([x-1.245,y-.014,a-.009],[x+1.245,y-.014,a-.009],[x+1.245,y-.044,a-.009],[x-1.245,y-.044,a-.009],'brass')
  }
  g.box(x,4.548,130.418,w,.204,2.276,'teak')
  g.solid(x,4.548,130.418,w,.204,2.276,9)
  g.box(x,7.75,131.57,2.97,.2,.26,'navy')
  for(const s of signs){
    const u=x+s*1.247
    g.box(x+s*1.36,6.15,131.56,.2,3,.28,'steel')
    g.box(x+s*1.36,6.15,131.41,.075,3,.04,'light')
    g.box(x+s*1.36,4.89,131.39,.23,.48,.09,'brass')
    const a=[u,.775,z+.05],b=[u,4.66,z+20*d]
    g.tube(a,b,.111,'pearl',7)
    for(const k of [0,5,10,15,20]){
      const y=.781+h*k,p=z+k*d
      g.tube([u,y,p],[u,y+1.008,p],.042,'chrome',6)
      g.tube([u,y-.02,p],[u,y+.121,p],.081,'steel',6)
    }
    for(const h1 of [.48,.982]){
      const y=.78+h1
      g.tube([u,y,z],[u,y+4,z+20*d],h1>.8?.057:.027,'chrome',8)
      g.tube([u,y+4,z+20*d],[u,y+4,131.48],h1>.8?.057:.027,'chrome',7)
    }
    g.quad([u,.66,z],[u,4.649,z+20*d],[u,4.649,131.49],[u,.66,131.49],'pearl')
  }
  g.box(x,2.59,130.43,w-.04,4.066,2.28,'pearl')
  g.solid(x,2.59,130.43,w-.04,4.066,2.28)
}
function quay(g) {
  serviceStair(g)
  // Brushed stainless deck drainage channel with staggered scuppers.
  for(let j=0;j<99;j++){
    const z=95.43+j*.364
    g.quad([17.357,.667,z],[17.627,.667,z],[17.627,.667,z+.07],[17.357,.667,z+.07],'#1d3440:12')
  }
  for(const z of [100.42,109.7,117.64,121.126]) {
    const x=16.241
    g.box(x,.658,z,1.43,.036,.834,'chrome')
    g.box(x,.671,z,1.36,.023,.773,'teak')
    g.box(x-.49,.689,z,.129,.014,.18,'steel')
    g.box(x-.49,.698,z,.049,.012,.12,graphite)
  }
  // Bent stainless reboarding ladder bolted to the middle slip.
  const middle=111.58
  for(const s of signs){
    const z=middle+s*.388
    const arc=[[17.23,.66,z]]
    for(let i=0;i<=8;i++){
      const a=i*Math.PI/8
      arc.push([17.606-.376*Math.cos(a),1.225+.376*Math.sin(a),z])
    }
    arc.push([17.982,-1.02,z])
    g.line(arc,.048,'chrome',6)
    g.solid(17.23,.982,z,.096,.644,.096)
    g.tube([17.23,.66,z],[17.23,.711,z],.109,'steel',8)
  }
  for(let k=0;k<5;k++) {
    const y=.626-k*.334
    g.tube([17.982,y,middle-.388],[17.982,y,middle+.388],.039,'steel',6)
  }
  // Bird of paradise leaves at the ends of the teak landing.
  for(const z of [97.27,122.13]) {
    const x=z<100?9.39:13.906
    g.tube([x,.66,z],[x,1.543,z],.366,'chrome',10,.499)
    g.tube([x,1.515,z],[x,1.599,z],.534,'brass',10)
    g.solid(x,1.125,z,.914,.95,.914)
    for(let i=0;i<12;i++) {
      const a=i*2.401,r=.552+.176*(i%4),h=1.307+.319*(i%3)
      const leaf=(u,y,w)=>[x+u*r*Math.sin(a)+w*Math.cos(a),1.599+y*h,z+u*r*Math.cos(a)-w*Math.sin(a)]
      const b=leaf(.012,0,0),m=leaf(.42,.692,0),e=leaf(1,.94-.096*(i%3),0)
      for (const s of signs) {
        const v=leaf(.485,.608,.168*s)
        const c=i===6||i===11?'coral':s<0?'leaf':'leaf2'
        g.tri(b,v,m,c)
        g.tri(m,v,e,c)
      }
    }
  }
}

export function draw(g) {
  station(g)
  hatch(g)
  crane(g)
  quay(g)
  for (const z of [100,108,116,124]) finger(g,z)
  for (let i=0;i<3;i++) ski(g,i)
}

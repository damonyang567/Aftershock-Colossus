// Full-size cane chaise in the dry crescent beyond the forward pool curve.
// Instruments and seat geometry use the same reference point as the two solids.
export function draw(g) {
  const x=13.15, z=-18.24, tau=2*Math.PI
  const sin=Math.sin, cos=Math.cos
  const place=(u,h,v)=>[x-u,44+h,z+v]
  const join=(a,b,mat)=>{
    for(let i=0;i<a.length;i++){
      const j=(i+1)%a.length
      g.quad(a[i],a[j],b[j],b[i],typeof mat==='string'?mat:mat(i))
    }
  }
  const cap=(a,p,m)=>{
    for(let i=0;i<a.length;i++)g.tri(p,a[i],a[(i+1)%a.length],m)
  }
  // A stepped foot, a dark shadow line and a narrow champagne metal reveal.
  g.box(x,44.052,z,1.46,.104,.82,'walnut')
  g.box(x,44.092,z,1.5,.019,.866,'brass')
  g.solid(x,44.238,z,1.64,.476,.978)
  g.solid(x-.639,44.684,z,.354,.421,.945)
  // Rounded outline, subdivided along the straight portions for the cane.
  function outline(a,b,r,n,u,v,point){
    const out=[]
    for(let i=0;i<4;i++){
      const su=(i===0||i===3)?1:-1, sv=i<2?1:-1
      for(let j=0;j<=n;j++){
        const t=tau*(i+j/n)*.25
        out.push(point(su*(a-r)+r*cos(t),sv*(b-r)+r*sin(t),cos(t),sin(t),out.length))
      }
      const k=i%2?v:u
      for(let j=1;j<k;j++){
        const q=1-2*j/k
        if(i%2)out.push(point(a*su,(b-r)*sv*q,su,0,out.length))
        else out.push(point((a-r)*su*q,b*sv,0,sv,out.length))
      }
    }
    return out
  }
  // Two strands pass over each pair of uprights, shifting one place
  // on each course. The basket flares slightly where it meets the seat.
  const reeds=['#ab7144:10','#d09a66:10','#b97c4d:10','#dfac78:10','#a66c42:10','#cd935e:10']
  let prev
  for(let k=0;k<=9;k++){
    const r=k===0?-.009:.0024*k
    const row=outline(.82+r,.501+r,.074+r,4,26,14,(a,b,n,m,i)=>{
      const offset=((i+k)&2)?-.0032:.0032
      return place(a+n*offset,.102+k*.025,b+m*offset)
    })
    if(k)join(prev,row,i=>reeds[2*((Math.floor(i/2)+Math.floor(k/3))%3)+(((i+k)&2)?0:1)])
    else cap(row,place(0,.102,0),'walnut')
    prev=row
  }
  // Wrap the upper rail continuously, including the short ends. Each
  // binding leans into the next as it turns under the cushion.
  for(const [r,height,slant,light,shade] of [
    [.03,.333,0,'#b77843:10','#8c542e:10'],
    [.036,.350,.005,'#d9a471:10','#b37747:10'],
    [.023,.365,.009,'#f1c592:10','#d19762:10'],
    [-.019,.352,.013,'#cb935f:10','#a76b40:10']
  ]){
    const rim=outline(.82+r,.501+r,.074+r,4,26,14,(l,w,n,m,i)=>{
      const cord=i%2?.0027:-.0027
      return place(l+n*cord-m*slant,height+cord*.6,w+m*cord+n*slant)
    })
    join(prev,rim,i=>i%2?light:shade)
    prev=rim
  }
  cap(prev,place(0,.352,0),'oak')
  let prior
  for(const [h,r,m] of [[-.01,-.002,'walnut'],[-.005,.003,'#89583a:10'],[.003,.004,'#bf8355:10'],[.009,-.002,'#a86c43:10']]){
    const edge=outline(.82+r,.501+r,.074+r,4,1,1,(l,w)=>place(l,.112+h,w))
    if(prior)join(prior,edge,m)
    prior=edge
  }
  // Rounded upholstery with continuous welt cord and slightly crowned centres.
  const rollU=-.35,rollW=.185,ac=.9863,as=.165
  function pad(u,h,pitch,a,b,d,r,seat=false) {
    const c=cos(pitch),s=sin(pitch)
    const at=(l,y,w)=>place(u+l*c-y*s,h+l*s+y*c,w)
    let last
    for(const [inset,y,m,angle] of [[.037,-1,'fabric',-1.57],[.011,-.84,'#d6bc95:10',-.86],[0,-.55,'fabric',-.22],
      [.001,.39,'fabric',.07],[-.004,.46,'#b89670:10',-.52],[-.005,.56,'#fff6e8:10',.16],[.003,.64,'#dfc7a8:10',.59],
      [.01,.83,'fabric',.72],[.028,.967,'fabric',1.22],[.051,1,'fabric',1.495]]){
      const side=cos(angle),rise=sin(angle)
      const row=outline(a-inset,b-inset,r-inset*.57,4,1,1,(l,w,n,m)=>
        [...at(l,y*d,w),s*rise-c*side*n,c*rise+s*side*n,side*m])
      if(last)join(last,row,m)
      else cap(row,[...at(0,-d,0),-s,-c,0],m)
      last=row
    }
    if(seat){
      // Local deformation under the roll. Shade the compressed contact
      // crease in the weave, with a tiny raised edge in the loose linen.
      for(const [length,width,rad,top,lean,tint] of [
        [.371,.154,.068,.531,0,'fabric'],
        [.351,.111,.047,.536,.025,'fabric'],
        [.33,.066,.032,.529,-.16,'#e3cdb5:10'],
        [.313,.043,.022,.519,-.13,'#b49b82:10']
      ]){
        const fold=outline(length,width,rad,4,1,1,(l,w,n,m)=>
          [...place(rollU+l*ac-w*as,top,rollW+l*as+w*ac),-(n*ac-m*as)*lean,1,(n*as+m*ac)*lean])
        join(last,fold,tint)
        last=fold
      }
      cap(last,[...place(rollU,.517,rollW),0,1,0],'#927964:10')
    }else cap(last,[...at(0,d+.012,0),s,c,0],'fabric')
  }
  pad(-.276,.438,0,.548,.488,.085,.085,true)
  pad(.559,.691,.74,.397,.488,.084,.08)
  pad(.630,.932,.74,.125,.388,.053,.085)
  // Teak backrest, polished recliner hinges and inset slotted screws.
  for(const s of [-1,1]){
    g.box(x-.62,44.608,z+s*.425,.755,.055,.052,'oak',0,0,-.74)
    g.tube(place(.337,.382,s*.422),place(.337,.382,s*.502),.059,'brass',14)
    g.tube(place(.337,.382,s*.502),place(.337,.382,s*.51),.027,'chrome',10)
    g.box(x-.337,44.382,z+s*.511,.034,.005,.005,'walnut',0,0,-.35)
    g.tube(place(.67,.35,s*.418),place(.61,.603,s*.418),.021,'brass',8)
  }

  // A rolled pool towel, set slightly askew, with contrasting terry stripes,
  // a raised hem and a continuous ivory spiral stitched over the teal lining.
  const cloth=(angle,r,along)=>{
    // Individual hems never sit perfectly flat against the rolled linen.
    // The end curls gently near the edge and converges to a single centre.
    const ripple=Math.min(1,r/.108)
    const depth=along+ripple*(.0026*cos(angle*4+.5)+.0017*sin(7*angle+along*4))
    const across=r*cos(angle)
    const squeeze=.939+.034*cos(along*19.5)
    const y=.622+Math.max(-.105,r*sin(angle)*squeeze+ripple*.0024*sin(along*23+angle))
    return place(rollU+across*as+depth*ac,y,rollW+depth*as-across*ac)
  }
  const white='#fffdf8:10', blue='#0997a6:10', hem='#84d7cd:10'
  // The double herringbone selvage catches a thin glint on both ends.
  // Alternate broad turquoise and milk-white bands over a soft crown.
  const band=[[-.319,.108,white],[-.315,.115,'fabric'],[-.307,.117,white],
    [-.302,.115,hem],[-.298,.113,white],[-.293,.113,blue],
    [-.284,.115,hem],[-.23,.116,blue],[-.18,.114,blue],
    [-.175,.114,hem],[-.11,.117,white],[-.059,.116,white],
    [-.054,.116,hem],[.002,.118,'#0c9da8:10'],[.061,.116,blue],
    [.065,.116,hem],[.121,.115,white],[.177,.117,white],
    [.181,.116,hem],[.24,.116,'#11a2b2:10'],[.285,.114,blue],
    [.292,.113,hem],[.297,.113,blue],[.302,.116,white],[.306,.117,hem],
    [.312,.115,white],[.318,.108,'fabric']]
  let edge
  for(const [t,r,m] of band){
    const ring=[]
    for(let j=0;j<28;j++){
      const a=tau*j/28
      const terry=r+.0017*sin(a*6+t*17)+.0014*cos(a*11-t*23)+.0008*sin(13*a-t*81)
      const loft=.077*sin(a*8+12*t)+.051*cos(a*12-55*t)
      const seam=.044*cos(45*t)+.065*sin(6*a+87*t)
      ring.push([...cloth(a,terry,t),-as*cos(a+loft)-ac*seam,sin(a+loft)/.945,-ac*cos(a+loft)+as*seam])
    }
    if(edge)join(edge,ring,m)
    if(t===-.319||t===.318){
      const dir=Math.sign(t)
      cap(ring.map(p=>p.slice(0,3)),cloth(0,0,t),'#398182:10')
      // A rounded cloth edge rises on both sides of each turn of the
      // spiral, with the coloured reverse visible in the narrow crease.
      let last
      for(let i=0;i<=72;i++){
        const a=tau*i/24+.5,rad=.0015+i*.00113
        const lift=.0085+.0016*cos(3*a)+.0006*sin(7*a)
        const roll=(dr,depth,lean)=>[
          ...cloth(a,rad+dr,t+dir*depth),
          -ac*dir-as*cos(a)*lean,sin(a)*lean/.945,as*dir-ac*cos(a)*lean
        ]
        const arc=[roll(0,.0018,-1.2),roll(.006,lift,-.31),roll(.018,lift,.31),roll(.024,.0018,1.2)]
        if(i){
          g.quad(last[0],last[1],arc[1],arc[0],'#d8e4dd:10')
          g.quad(last[1],last[2],arc[2],arc[1],white)
          g.quad(last[2],last[3],arc[3],arc[2],'#f7ebdb:10')
        }
        last=arc
      }
    }
    edge=ring
  }
}

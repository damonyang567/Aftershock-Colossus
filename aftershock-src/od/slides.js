import {radius,routes,route,frame,ease} from './slideRoute.js';

function local(f, u, v) {
  return [f.x + f.nx * u, f.y + v, f.z + f.nz * u];
}

// Exact tube normals, including the changing pitch, keep reflections flowing
// over the junctions. Both the dry-side and the rider share this shell.
function ring(f,i,r=radius){
  const a=i*Math.PI/10,u=Math.sin(a),v=-Math.cos(a),h=-v*f.slope;
  return [f.x+f.nx*u*r,f.y+1.5+v*r,f.z+f.nz*u*r,
    f.nx*u+f.nz*h,v,f.nz*u-f.nx*h];
}
function band(g,a,b,j,material,r=radius){
  g.quad(ring(a,j,r),ring(a,j+1,r),ring(b,j+1,r),ring(b,j,r),material);
}
function stations(p){
  const sections=[];
  // The pitch changes rapidly just beyond the launch. Spend the extra
  // cross sections where the camera is inches above the water film.
  for(let j=0;j<20;j++)sections.push(j*14/20);
  for(let j=0;j<=106;j++)sections.push(14+(p.length-14)*j/106);
  // Seventeen equal acrylic bays, each bent over its own middle station.
  // The two ferrules now meet the clear span at exactly 18 and 72 metres.
  if(!p.lane){
    sections[21]=16;
    for(let j=0;j<=34;j++)sections[22+j]=18+54*j/34;
  }
  return sections;
}
// Optical acrylic spans the outboard corner. Share every station with the
// opaque sill so the sheet cannot pull away from its collars on tight bends.
export function slideGlass(sheet,kind=5){
  const p=route(0),sections=stations(p);
  for(let i=0;i<sections.length-1;i++){
    const d=sections[i];
    if(d<18||d>=72)continue;
    const a=frame(p,d),b=frame(p,sections[i+1]);
    for(let j=1;j<19;j++){
      sheet(ring(a,j),ring(a,j+1),ring(b,j),ring(b,j+1),kind,i,j);
    }
  }
}
// At the launch end the moulding continues inside the first acrylic bay.
// The edge cuts diagonally across four facets, ending at the water sill.
// Use the actual panel chords for the cut so it cannot pierce the glazing.
function entryLiner(g,p,sections,paint,sun){
  for(const side of [-1,1]){
    const lip=[];
    for(let i=22;i<24;i++){
      const a=frame(p,sections[i]),b=frame(p,sections[i+1]);
      const high=5-2*(i-22),low=high-2;
      const point=(f,j)=>ring(f,side*j,radius-.008);
      const m=point(a,high-1),n=point(b,high-1);
      const mid=m.map((x,k)=>(x+n[k])*.5);
      for(let j=1;j<low;j++){
        g.panel?.(i,side>0?j:-1-j);
        g.quad(point(a,j),point(a,j+1),point(b,j+1),point(b,j),paint);
      }
      g.panel?.(i,side>0?low:-1-low);
      g.quad(point(a,low),m,mid,point(b,low),paint);
      g.tri(m,point(a,high),mid,paint);
      if(i===22)lip.push(point(a,high));
      lip.push(mid,point(b,low));
    }
    g.line(lip,.046,sun,6);
  }
}
export function flume(g,lane){
  const p=route(lane);
  const paint=lane?'#0099b1:9':'#ff5007:9',trim=lane?'#006077:9':'#ab3005:9';
  const sun=lane?'#15ced5:9':'#ff6609:9';
  const sections=stations(p);
  if(!lane)entryLiner(g,p,sections,paint,sun);
  // The shallow flow has a curved meniscus. It climbs the outside of each
  // bank on the same side as the rider, and recedes when the run straightens.
  const flow=sections.map((d,i)=>{
    const f=frame(p,d);
    const a=frame(p,Math.max(0,d-2)),b=frame(p,Math.min(p.length,d+2));
    const turn=Math.max(-1,Math.min(1,2.4*(a.nx*b.nz-a.nz*b.nx)));
    const row=[];
    // Carry lateral offset and route distance through the glass joints
    // and switchbacks. Neighbouring panels share the same three samples.
    const wet=(u,y)=>[...local(f,u,y),u,d];
    for(const side of [-1,1]){
      const crest=.044*Math.sin(i*2.13+side*2.4)+.029*Math.cos(i*3.71);
      const w=.83+crest+.104*side*turn;
      const y=Math.max(.022,.51*(w-.519)-.09);
      row.push(wet(w*side,y));
    }
    row.push(wet(.078*Math.sin(1.49*i),.01+.011*Math.sin(3.75*i)));
    return row;
  });
  for(let i=0;i<sections.length-1;i++){
    const d=sections[i],end=sections[i+1],a=frame(p,d),b=frame(p,end);
    // Back the orange launch wall facing the other lane. Leave the first
    // span clear of the boarding lip and step out along the two upper facets.
    if(!lane&&(i===1||i===2)){
      const low=ring(a,-3),high=ring(a,-4),rim=ring(a,-5);
      const midX=(low[0]+high[0])*.5,midY=(low[1]+high[1])*.5;
      const strip=(x,y0,y1)=>g.solid(x-.06,(y0+y1+b.y-a.y)*.5,(a.z+b.z)*.5,
        .12,y1-y0,a.z-b.z);
      strip(midX,low[1],midY);
      strip(high[0],midY,high[1]);
      strip(rim[0],high[1],rim[1]);
    }
    const clear=!lane&&d>=18&&d<72;
    const roof=(lane?d>=15:d>=18)&&end<p.length-12;
    const joint=(end>=p.length-12&&d<p.length-12)||(!lane&&d>=18&&sections[i-1]<18)||(!lane&&d>=72&&sections[i-1]<72)||
      (lane&&d>=15&&sections[i-1]<15);
    // A gasket shared by the inside and outside of the moulded shell.
    // Cutting it into the existing strip avoids overlapping surfaces.
    const seal=roof&&!clear&&!joint&&d>=17&&i%4===0;
    const inner=seal?frame(p,d+.195):a;
    for(let j=-5;j<(roof?15:5);j++){
      if(clear&&(j< -1||j>0))continue;
      g.panel?.(i,j);
      if(seal){
        g.quad(ring(a,j),ring(a,j+1),ring(inner,j+1,radius+.048),ring(inner,j,radius+.048),trim);
        g.quad(ring(inner,j,radius+.048),ring(inner,j+1,radius+.048),ring(b,j+1),ring(b,j),paint);
      }else band(g,a,b,j,clear?'glass':paint);
    }
    for(const side of [-1,1]){
      g.panel?.(i,side>0?4:-5);
      const rim=(f,r,y,u,v)=>[...local(f,side*r,y),side*u*f.nx-f.nz*f.slope*v,v,side*u*f.nz+f.nx*f.slope*v];
      if(!lane&&d<18){
        // A folded return gives the exposed orange edge a rounded crown
        // and a shaded underside. The taller bank tapers into the ferrule.
        const roll=(f,d)=>{
          const rise=(side>0?.124:.024)*(1.-ease((d-6)/10));
          return [rim(f,radius,1.5,-1,0),rim(f,1.683,1.532+rise,-.96,.27),
            rim(f,1.711,1.57+rise,-.57,.82),rim(f,1.767,1.575+rise,.36,.94),
            rim(f,1.805,1.525+rise,.98,.18),rim(f,1.787,1.443,.86,-.51),
            rim(f,1.666,1.412,-.12,-.99)];
        };
        const x=roll(a,d),y=roll(b,end);
        for(let j=0;j<6;j++)g.quad(x[j],x[j+1],y[j+1],y[j],j===2?sun:j===5?trim:paint);
        if(!i||end===18){
          const cap=(!i?x:y).map(q=>q.slice(0,3));
          for(let j=1;j<6;j++)g.tri(cap[0],cap[j],cap[j+1],paint);
        }
      }else if(!roof){
        // A rolled fibreglass hem catches a glancing highlight along the
        // entire descent, including the side facing the player's eye.
        const roll=f=>[rim(f,1.68,1.492,-1,0),rim(f,1.705,1.55,-.38,.92),
          rim(f,1.773,1.544,.6,.8),rim(f,1.794,1.47,.98,-.2)];
        const x=roll(a),y=roll(b);
        for(let j=0;j<3;j++)g.quad(x[j],x[j+1],y[j+1],y[j],j===1?sun:paint);
      }else{
        // Two halves of the mould meet at a narrow standing seam.
        const q=seal?.048:0;
        if(seal)g.quad(rim(a,1.678,1.549,0,1),rim(a,1.737,1.465,1,0),
          rim(inner,1.737+q,1.465,1,0),rim(inner,1.678+q,1.549,0,1),trim);
        g.quad(rim(inner,1.678+q,1.549,0,1),rim(inner,1.737+q,1.465,1,0),
          rim(b,1.737,1.465,1,0),rim(b,1.678,1.549,0,1),clear?'chrome':seal?paint:sun);
      }
      const k=side>0?1:0;
      const water=clear?'#69bacd:3':lane?'#03a9c6:3':'#ff6211:3';
      g.quad(flow[i][k],flow[i][2],flow[i+1][2],flow[i+1][k],water);
    }
    if(!seal&&((i<20?i%5===0:clear?i%2===0:i%4===0&&i<124)||i===125||joint)){
      const width=joint?.34:d<17?.102:clear?.168:.233;
      // The sheet spans a chord. Seat the back of each collar on that
      // same chord so its slender inner lining cannot dive into the wall.
      const at=t=>{
        const f={};
        for(const k of ['x','y','z','nx','nz','slope'])f[k]=a[k]+(b[k]-a[k])*t;
        return f;
      };
      const c=at(width/(end-d)),centre=at(.5*width/(end-d));
      const moulded=!lane&&d>0&&d<17;
      const lead=moulded?at(.19*width/(end-d)):a,trail=moulded?at(.81*width/(end-d)):c;
      for(let j=-5;j<(roof||joint?15:5);j++){
        g.panel?.(i,j);
        band(g,a,c,j,clear||joint?'chrome':trim,radius+.101);
        if(moulded){
          // Shallow shoulders on each flange leave the bolt heads proud.
          g.quad(ring(a,j,radius-.012),ring(a,j+1,radius-.012),
            ring(lead,j+1,radius-.024),ring(lead,j,radius-.024),trim);
          band(g,lead,trail,j,'#e4450b:9',radius-.024);
          g.quad(ring(trail,j,radius-.024),ring(trail,j+1,radius-.024),
            ring(c,j+1,radius-.012),ring(c,j,radius-.012),sun);
        }else if(d<17||clear||joint)band(g,a,c,j,joint?'chrome':clear?'#657987:2':trim,radius-.012);
        if(clear||joint){
          const edge=(f,j,r)=>ring(f,j,r).slice(0,3);
          const lo=radius-.012,hi=radius+.101;
          g.quad(edge(a,j,lo),edge(a,j+1,lo),edge(a,j+1,hi),edge(a,j,hi),joint?'chrome':'steel');
          g.quad(edge(c,j,hi),edge(c,j+1,hi),edge(c,j+1,lo),edge(c,j,lo),'steel');
        }
        if(d<16&&(j===-4||j===-2||j===2||j===4)){
          g.tube(ring(centre,j,radius-.009),ring(centre,j,radius-.031),.041,'steel',6,.035);
          if(d>0&&d<11)g.tube(ring(centre,j,radius-.03),ring(centre,j,radius-.043),.025,'chrome',6,.020);
        }
        if(!joint&&!clear&&(d<15||j%3===0)){
          const edge=(j,r)=>ring(a,j,r).slice(0,3);
          g.quad(edge(j,radius-.012),edge(j+1,radius-.012),edge(j+1,radius+.101),edge(j,radius+.101),sun);
        }
        if(clear&&j%2===0&&j!==0){
          // Four facets of a countersunk fastener in the rider-facing
          // brushed metal ring. They remain fixed as the rider rounds it.
          const rivet=(u,r,depth)=>{
            const v=ring(a,j+.5+u,1.703+r);
            return [v[0]-a.nz*depth,v[1]-a.slope*depth,v[2]+a.nx*depth];
          };
          const left=rivet(-.059,0,.003),right=rivet(.059,0,.003);
          const low=rivet(0,-.032,.003),high=rivet(0,.032,.003),hub=rivet(0,0,.024);
          g.tri(left,low,hub,'navy');g.tri(low,right,hub,'steel');
          g.tri(right,high,hub,'chrome');g.tri(high,left,hub,'#35475d:2');
        }
      }
    }
  }
}
function supports(g,lane){
  const p=route(lane);
  // Keep the water park suspended over the glass pool and outside railing.
  // All masts remain on deck, paired with a plated haunch below the saddle.
  for(let i=0;i<14;i++){
    const f=frame(p,p.length*(i+.72)/14);
    const mount=Math.max(-23.5,Math.min(23.5,f.x));
    const x=Math.abs(mount-17)<1?18.35:Math.abs(mount-20)<1?21.35:mount;
    const z=Math.max(29.6,f.z);
    const y=f.y-.46;
    if(y<44.22)continue;
    let blocked=false;
    for(const other of routes){
      for(const q of other.points){
        if(Math.abs(x-q.x)>2.4||Math.abs(z-q.z)>2.4)continue;
        if(Math.hypot(x-q.x,z-q.z)<2.32&&frame(other,q.length).y<y-.3)blocked=true;
      }
    }
    if(blocked)continue;
    g.tube([x,44,z],[x,y,z],.48,'white',9,.345);
    if(y>47){
      // Raked, bifurcated shoes lock the run to both sides of the column.
      for(const side of [-1,1]){
        const along=frame(p,Math.min(p.length,p.length*(i+.72)/14+side*2.85));
        g.tube([x,y-2.75,z],[along.x,along.y-.198,along.z],.145,'pearl',6,.21);
      }
      g.tube([x,y-2.94,z],[x,y-2.64,z],.455,'steel',8);
    }
    g.solid(x,(44+y)/2,z,.62,y-44,.62);
    g.tube([x,44.005,z],[x,44.2,z],.57,'steel',8,.48);
    if(Math.hypot(x-f.x,z-f.z)>.2){
      g.tube([x,y,z],[f.x,y,f.z],.265,'white',7);
      g.tube([x,Math.max(44.21,y-3.8),z],[f.x,y,f.z],.19,'pearl',7);
    }
    // A formed stainless saddle connects the transverse beam to the
    // curved skin. Tabs above the beam reach the shell on both sides.
    const ds=p.length*(i+.72)/14;
    const front=frame(p,ds-.21),back=frame(p,ds+.21);
    // Keep the sight line through the clear shell open beyond the sill.
    const arc=(!lane&&ds>=17&&ds<74)?1:3;
    for(let j=-arc;j<arc;j++)band(g,front,back,j,'steel',radius+.049);
    // Nest the beam in the shoe, below the wet face even on the drop.
    const barY=-.194-.27*Math.hypot(1,f.slope);
    g.tube(local(f,-.79,barY),local(f,.79,barY),.27,'steel',7);
    if(y>46)g.tube([x,y-.34,z],[x,y-.14,z],.355,'chrome',7);
  }
}

function runout(g, lane) {
  const x = lane ? 7 : 12;
  const paint = lane ? '#00aabc' : '#ff6720';
  // A flared spillway fans the stream into a grated return at deck level.
  g.box(x,44.082,51.66,3.38,.164,3.24,'pearl');
  g.solid(x,44.082,51.66,3.38,.164,3.24);
  g.quad([x-.73,44.36,53],[x+.73,44.36,53],[x+1.35,44.19,50.62],[x-1.35,44.19,50.62],lane?'#03a9c6:3':'#ff6211:3');
  g.box(x,44.17,50.34,2.8,.01,.55,'navy');
  for (let i = 0; i < 7; i++) {
    const z = 50.1 + i * .08;
    g.quad([x-1.4,44.18,z],[x+1.4,44.18,z],[x+1.4,44.18,z+.041],[x-1.4,44.18,z+.041],'chrome');
    const u = (i - 3) * .17;
    g.tri([x+u,44.383,53],[x+u+.095,44.383,53],[x+u*1.9,44.23+.017*(i%3),50.9+.2*(i%3)],lane?'#03a9c6:7':'#ff6211:7');
  }
  for (const s of [-1,1]) {
    const a = x+s*radius, b = x+s*1.44;
    g.quad([a,45.85,53],[a,44.2,53],[b,44.16,50.13],[b,44.44,50.13],paint);
    g.tube([a,45.85,53],[b,44.44,50.13],.074,paint,6);
    g.solid((a+b)/2,44.42,51.6,.18,.84,2.83);
  }
}

function tower(g) {
  // The upper landing sits flush against both flume entrances.
  g.box(9.8,60.69,101.8,11.6,.52,7.6,'white');
  g.box(9.8,60.975,101.8,11.6,.05,7.6,'teak');
  g.solid(9.8,60.7,101.8,11.6,.6,7.6);
  g.box(9.8,60.37,101.8,11.42,.15,7.42,'navy');
  g.box(10.45,52.16,102,4.2,16.32,4.2,'darkglass');
  g.solid(10.45,52.16,102,4.2,16.32,4.2);
  for (const x of [8.35,12.55]) for (const z of [99.9,104.1]) {
    g.tube([x,44,z],[x,60.38,z],.16,'white',8);
  }
  for (let i = 0; i < 5; i++) {
    g.box(10.45,44.2 + 3.9 * i,102,4.33,.17,4.33,'steel');
  }
  for (const z of [101.43,102.57]) g.box(12.61,45.34,z,.16,2.68,1.11,'chrome');
  g.box(12.65,46.81,102,.24,.13,2.34,'aqua');
  for (const x of [4.38,15.22]) for (const z of [98.32,105.22]) {
    g.tube([x,44,z],[x,60.43,z],.23,'pearl',7);
    g.solid(x,52.2,z,.42,16.4,.42);
  }
  for (const z of [98.36,105.24]) {
    for (const x of [4.38,15.22]) g.tube([x,54.5,z],[9.8,60.3,z],.13,'white',6);
  }
  // Four open switchback flights. Deck-height steps have matching collision
  // and the landing at each end spans the gap between the two flights.
  for (let flight = 0; flight < 4; flight++) {
    const sign = flight % 2 === 0 ? -1 : 1;
    const z = sign < 0 ? 100 : 102.3;
    const y = 44 + flight * 4.25;
    for (let i = 0; i < 17; i++) {
      const x = sign * (-3.825 + (i + .5) * .45);
      const top = y + (i + 1) * .25;
      // A folded stair pan, with one continuous soffit under each flight.
      const a=x-sign*.225,b=x+sign*.225;
      g.quad([a,top,z-1.09],[b,top,z-1.09],[b,top,z+1.09],[a,top,z+1.09],'teak');
      g.quad([a,top,z-1.09],[a,top-.25,z-1.09],[a,top-.25,z+1.09],[a,top,z+1.09],'ivory');
      for(const dz of [-1.09,1.09])g.tri([a,top-.25,z+dz],[a,top,z+dz],[b,top,z+dz],'white');
      g.solid(x,top - .125,z,.45,.25,2.18);
    }
    const lo=-sign*3.825,hi=sign*3.825;
    g.quad([lo,y,z-1.09],[lo,y,z+1.09],[hi,y+4.25,z+1.09],[hi,y+4.25,z-1.09],'pearl');
    const width = flight === 3 ? .175 : 2.2;
    const x = sign * (3.825 + width / 2);
    g.box(x,y + 4.1,101.15,width,.3,4.48,'white');
    g.solid(x,y + 4.1,101.15,width,.3,4.48);
    if (flight !== 3) {
      g.box(sign*5.95,y+5.36,101.15,.075,.075,4.47,'chrome');
      g.solid(sign*5.95,y+4.8,101.15,.1,1.1,4.47);
      for (const side of [-1,1]) {
        g.box(sign*5.95,y+4.8,101.15+2.2*side,.08,1.1,.08,'white');
        g.box(x,y+5.36,101.15+2.2*side,width,.075,.075,'chrome');
      }
    }
    for (const side of [-1,1]) {
      const rz = z + side * 1.045;
      g.tube([-sign * 3.825,y + .01,rz],[sign * 3.825,y + 4.26,rz],.1,'steel',6);
      g.tube([-sign * 3.825,y + 1.13,rz],[sign * 3.825,y + 5.38,rz],.052,'chrome',6);
      for (let i = 0; i <= 2; i++) {
        const q = sign * (i - 1) * 3.825;
        g.tube([q,y + 2.125 * i,rz],[q,y + 2.125 * i + 1.13,rz],.04,'chrome',5);
      }
    }
  }
  for (const z of [99.07,103.23]) {
    g.tube([-5.73,44,z],[-5.73,56.7,z],.17,'white',7);
    g.solid(-5.73,50.35,z,.34,12.7,.34);
  }
  // Profiled safety rail with a handhold gap for each launch.
  for (const h of [.49,1.11]) {
    g.box(9.8,61+h,105.51,11.54,.075,.075,'chrome');
    g.box(15.51,61+h,101.8,.075,.075,7.48,'chrome');
    for (const x of [4.73,9.5,14.63]) g.box(x,61+h,98.08,1.54,.075,.075,'chrome');
  }
  for (const x of [4.1,7,9.8,12.6,15.5]) {
    g.box(x,61.55,105.51,.08,1.1,.08,'white');
  }
  for (const x of [4.1,5.34,8.66,10.34,13.66,15.5]) {
    g.box(x,61.55,98.08,.08,1.1,.08,'white');
  }
  for (const z of [100.5,103]) g.box(15.51,61.55,z,.08,1.1,.08,'white');
  g.solid(9.8,61.55,105.51,11.54,1.1,.11);
  g.solid(15.51,61.55,101.8,.11,1.1,7.48);
  // The last flight lands between z=101.21 and 103.39. Guard the full
  // seventeen-metre drop on either side while leaving that stairway open.
  for(const [a,b] of [[98.08,101.15],[103.45,105.51]]){
    for(const h of [.49,1.11])g.box(4.1,61+h,(a+b)/2,.075,.075,b-a,'chrome');
    g.box(4.1,61.55,a<100?b:a,.08,1.1,.08,'white');
    g.solid(4.1,61.55,(a+b)/2,.11,1.1,b-a);
  }
  for(const x of [4.73,9.5,14.63])g.solid(x,61.55,98.08,1.54,1.1,.11);
  for (const x of [7,12]) {
    const m = x === 7 ? 'aqua' : 'orange';
    for (const dx of [-1,1]) {
      g.box(x + dx * 1.38,61.03,99.32,.14,.058,2.6,m);
      g.tube([x + dx * 1.48,61.01,98.32],[x + dx * 1.48,62.4,98.32],.078,'steel',6);
    }
    for (let i = 0; i < 3; i++) {
      const z = 99.08 + i * .79;
      g.tri([x-.47,61.012,z+.39],[x,61.012,z-.1],[x+.47,61.012,z+.39],m);
    }
  }
}

// A working switchback stair climbs inside the folds of the slides. A
// two-level steel truss supports an open lookout beneath the intake wings.
function lookout(g){
  const mid=1.3,z=35.55;
  const rail=(a,b,r=.052,m='chrome')=>g.tube(a,b,r,m,6);
  for(let i=0;i<6;i++){
    const dir=i%2?-1:1;
    const y=44+3.25*i,cz=z-dir*.85;
    const a=mid-dir*3.6,b=mid+dir*3.6;
    for(let j=0;j<13;j++){
      const x=a+dir*j*7.2/13,x1=a+dir*(j+1)*7.2/13,top=y+.25*(j+1);
      g.quad([x,top,cz-.8],[x1,top,cz-.8],[x1,top,cz+.8],[x,top,cz+.8],'teak');
      g.quad([x,top,cz-.8],[x,top-.25,cz-.8],[x,top-.25,cz+.8],[x,top,cz+.8],'ivory');
      g.solid((x+x1)/2,top-.125,cz,7.2/13,.25,1.6);
    }
    for(const side of [-1,1]){
      const at=cz+side*.79;
      rail([a,y-.05,at],[b,y+3.2,at],.159,'white');
      rail([a,y+1.04,at],[b,y+4.29,at],.065,'chrome');
      for(let j=0;j<=3;j++){
        const x=a+(b-a)*j/3,h=y+3.25*j/3;
        rail([x,h,at],[x,h+1.04,at],.044,'white');
      }
    }
    const x=b+dir*.95;
    g.box(x,y+3.09,z,1.9,.32,3.48,'white');
    g.box(x,y+3.25,z,1.9,.029,3.48,'teak');
    g.solid(x,y+3.09,z,1.9,.32,3.48);
    g.box(x+dir*.89,y+3.81,z,.095,1.12,3.43,'glass');
    g.box(x+dir*.89,y+4.38,z,.118,.081,3.51,'chrome');
  }
  for(const side of [-1,1]){
    const x=mid+side*5.65;
    for(const sign of [-1,1]){
      const zz=z+sign*1.88;
      g.tube([x,44,zz],[x,63.44,zz],.34,'pearl',8,.215);
      g.solid(x,53.72,zz,.51,19.44,.51);
      g.tube([x,44,zz],[x,44.36,zz],.52,'steel',8,.44);
      for(let j=0;j<3;j++){
        const y=44.2+j*6.5;
        rail([x,y,zz],[x,y+6.1,z-sign*1.88],.117,'white');
        g.tube([x,y+5.95,zz],[x,y+6.2,zz],.364,'chrome',7);
      }
    }
    // An open saddle under the high cyan lane, fixed to the lookout piers.
    const r=route(1),f=frame(r,r.length*(side<0?.479:.54));
    g.tube([x,f.y-3.74,z-1.88],[f.x,f.y-.33,f.z],.21,'white',8);
    g.tube([x,f.y-.81,z-1.88],[f.x,f.y-.33,f.z],.18,'pearl',8);
    // A swept intake housing continues the uprights of the stair. Keep
    // the inside face outboard of the landing until it clears headroom.
    const cx=mid+side*7.22;
    let lastWing;
    for(const [height,offset,w,h,rake,material] of [
      [57.88,5.84,.24,1.84,0,'white'],
      [59.6,6.02,.42,1.89,.02,'white'],
      [60.1,6.17,.57,1.94,.04,'chrome'],
      [61.24,6.42,.82,2.02,.07,'#082542:9'],
      [63.14,7.13,1.52,2.05,.08,'#093458:9'],
      [63.28,7.22,1.6,2.13,.08,'#96abbd:2'],
      [64.74,7.72,2.15,1.94,-.06,'#09375e:9'],
      [65.5,7.51,2.96,1.71,-.20,'#062340:9']
    ]){
      const current=[];
      for(let i=0;i<12;i++){
        const a=i*Math.PI/6,u=Math.cos(a),v=Math.sin(a);
        current.push([mid+side*(offset+w*u),height,z+rake+h*v,
          side*u,-.42*(1+u)*Math.abs(u),v*w/h]);
      }
      if(lastWing)for(let i=0;i<12;i++){
        const k=(i+1)%12;
        g.quad(lastWing[i],lastWing[k],current[k],current[i],material);
      }
      lastWing=current;
    }
    let prev;
    for(const [y,w,h,rake,paint] of [
      [65.11,2.61,1.34,-.36,'#17334e:9'],
      [65.34,3.18,1.69,-.27,'white'],
      [65.43,3.31,1.74,-.23,'chrome'],
      [65.54,3.4,1.81,-.17,'#0d284b:9'],
      [66.25,3.67,1.98,.16,'#07315b:9'],
      [66.72,3.59,1.89,.52,'#0c467c:9'],
      [66.93,3.4,1.63,.82,'#0a2340:9'],
      [67.01,3.18,1.48,.88,'chrome']
    ]){
      const row=[];
      for(let j=0;j<12;j++){
        const a=j*Math.PI/6,u=Math.cos(a),v=Math.sin(a);
        const point=[cx+w*u,y,z+h*v+rake];
        if(y>65.42&&y<66.91)point.push(u*.55,y>66.5?.66:-.41,v);
        row.push(point);
      }
      for(let j=0;j<12;j++){
        const k=(j+1)%12;
        if(prev)g.quad(prev[j],prev[k],row[k],row[j],paint);
        if(!prev||y===67.01)g.tri([cx,y,z+rake],row[j],row[k],prev?'#041426:9':'pearl');
      }
      prev=row;
    }
    // Individually staggered, curved vanes. A narrow polished top edge
    // catches the sun and reveals the hollow, oblique mouth of each intake.
    for(let k=-2;k<=2;k++){
      const x0=cx+k*1.08;
      let last;
      for(const [y,d,r,m] of [[66.95,.59,.44,'navy'],[68.32,1.41,.414,'#092c52:9'],
          [69.34,2.12,.425,'#0b2843:9'],[69.52,2.37,.445,'chrome']]){
        const row=[];
        for(let j=0;j<6;j++){
          const a=j*Math.PI/3,u=Math.cos(a),v=Math.sin(a);
          row.push([x0+r*u-.29*(d-.59),y-.18*v-.05*k*k,z+d+r*1.53*v,u,-.46*v+.18*u,.78*v]);
        }
        for(let j=0;j<6;j++){
          const n=(j+1)%6;
          if(last)g.quad(last[j],last[n],row[n],row[j],m);
          if(y===69.13)g.tri([x0-.29*(d-.59),y-.15-.05*k*k,z+d],row[j],row[n],'#061223:12');
        }
        last=row;
      }
    }
  }
  // Upper gallery behind the final flight leaves the stair exit open.
  g.box(mid,63.34,z-.86,7.21,.32,1.73,'pearl');
  g.solid(mid,63.34,z-.86,7.21,.32,1.73);
  for(const side of [-1,1]){
    g.box(mid,63.29,z+side*1.8,11.59,.32,.22,'white');
    g.box(mid,63.53,z+side*1.8,11.59,.087,.195,'navy');
    g.box(mid,64.58,z+side*1.8,11.55,.083,.087,'chrome');
    for(let k=0;k<=6;k++)g.box(mid+(k-3)*1.85,64.04,z+side*1.8,.079,1.05,.079,'white');
  }
  // The shallow brow links both crowns above the observation landing.
  const wing=(i,h,d)=>{
    const t=i/6-1;
    return [mid+5.9*t,66.52-.65*t*t+h,z+d*(2.04-.52*t*t)-.55+.53*t*t];
  };
  for(let i=0;i<12;i++){
    g.quad(wing(i,0,-1),wing(i+1,0,-1),wing(i+1,0,1),wing(i,0,1),'white');
    for(const d of [-1,1]){
      g.quad(wing(i,0,d),wing(i+1,0,d),wing(i+1,-.22,d),wing(i,-.22,d),'pearl');
      g.quad(wing(i,-.22,d),wing(i+1,-.22,d),wing(i+1,-.26,d),wing(i,-.26,d),'brass');
    }
  }
}

export function draw(g) {
  lookout(g);
  tower(g);
  for (let lane = 0; lane < 2; lane++) {
    g.slide?.(lane);
    supports(g, lane);
    runout(g, lane);
    g.tag(3);
    flume(g, lane);
    g.tag(0);
  }
}

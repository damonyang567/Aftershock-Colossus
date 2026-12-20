// Share the material's latest crater records with skinned meshes. All three
// passes see the exact excavation tick, including during replay and pause.
export const COOLING=14;
export function copyEmitters(target,offset,city){
  target.fill(0,offset,offset+8);
  if(!city||city[48]<=0)return;
  let end=offset;
  for(let j=0;j<Math.min(city[51],8)&&end<offset+8;j++){
    const k=16+4*j;
    if(city[k+2]<=0||city[k+3]<0||city[k+3]>=COOLING)continue;
    for(let i=0;i<4;i++)target[end++]=city[k+i];
  }
}
// Approximate a broad, hot basin. The underside receives more light than
// the exposed top. The glow stays over the crater when the player leaves.
export function groundBounce(rows,position,normal){
  return /* wgsl */`
  var rebound=0.;
  if(${rows}[0].z>0.&&${rows}[0].w<14.){
    for(var j=0u;j<2u;j++){
      let vent=${rows}[j];
      if(vent.z<=0.||vent.w>=14.){break;}
      let offset=vent.xy-${position}.xz;
      let rr=dot(offset,offset)/(vent.z*vent.z);
      if(rr>2.18){continue;}
      let h=max(.18*vent.z,${position}.y+.27*vent.z);
      let beam=normalize(vec3f(offset.x*.71,-h,offset.y*.71));
      let facingHeat=max(0.,dot(beam,${normal}));
      let spread=1.-smoothstep(.18,2.18,rr);
      let cooling=(1.-smoothstep(.9,14.,vent.w))*smoothstep(.0,.27,vent.w);
      let flicker=.966+.028*sin(7.7*vent.w+offset.y*.13)+.014*sin(12.1*vent.w-offset.x*.17);
      let power=spread*cooling*flicker/(1.+.78*h*h/(vent.z*vent.z));
      rebound+=power*(.31+.69*facingHeat);
    }
    rebound=min(1.,rebound);
  }
  `;
}

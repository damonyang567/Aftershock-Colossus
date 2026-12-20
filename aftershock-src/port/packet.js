// North pier packet, 34.6 m overall. The waterline is the origin.
// Each strake fairs into a stem; the passenger deck above is set
// inboard of the rubbing band and carried on separate stanchions.
const bulkhead=[.769,.749,.643],roof=[.587,.607,.541],window=[.066,.146,.177,1],
 cream=[.595,.567,.48],rail=[.371,.385,.396],dark=[.029,.039,.047],
 blue=[.028,.079,.128],blue2=[.05,.215,.323],red=[.678,.091,.031],ochre=[.748,.407,.074],
 lit=[1.,.751,.453,2],port=[.967,.043,.018,2],starboard=[.073,.958,.327,2];
export function packet({box,part,face,tube,steel,rail:line}){
 part(1);
 const stations=[[-16.9,1.83],[-15.54,3.23],[-11.38,4.52],[-7.44,4.77],[7.24,4.77],[11.72,4.26],[14.76,3.031],[16.39,1.631],[17.7,.143]];
 const layers=[[-2.63,.57,red],[-.023,.91,red],[.214,.94,blue],[1.694,1.,bulkhead],[1.861,1.013,dark],[2.13,1.,blue2],[2.427,1.,cream]];
 const frame=(j,layer,s)=>{
  const [z,x]=stations[j],[base,width]=layers[layer];
  const rise=Math.max(0,z-7.24);
  return [x*width*s,base+rise*rise*.0063,z-Math.max(.0,1-base)*rise*.039];
 };
 for(let i=0;i<stations.length-1;i++){
  const j=i+1;
  for(const s of [-1,1]){
   for(let k=1;k<layers.length;k++){
    face(frame(i,k-1,s),frame(i,k,s),frame(j,k,s),frame(j,k-1,s),layers[k-1][2]);
   }
   const a=frame(i,6,s),b=frame(j,6,s),y=v=>[v[0],v[1]+1.02,v[2]];
   line(a,y(a),.066,roof);line(y(a),y(b),.081,bulkhead);
  }
  face(frame(i,6,1),frame(j,6,1),frame(j,6,-1),frame(i,6,-1),cream);
 }
 for(const j of [0,stations.length-1])for(let k=0;k<6;k++){
  face(frame(j,k,1),frame(j,k,-1),frame(j,k+1,-1),frame(j,k+1,1),layers[k][2]);
 }
 // Recess the glass into its own opening. There is no hidden
 // second skin just behind it to fight in the depth buffer.
 box(0,2.938,-.214,7.77,1.028,23.35,bulkhead);
 box(0,4.117,-.214,7.544,1.33,23.132,window);
 box(0,4.979,-.214,7.77,.394,23.35,bulkhead);
 box(0,5.282,-.28,8.89,.211,24.411,blue2);
 box(0,5.407,-.28,8.642,.072,24.31,roof);
 for(const s of [-1,1]){
  for(let j=0;j<18;j++){
   const z=j*1.313-11.326;
   box(s*3.832,4.124,z,j%6===0?.23:.182,1.383,j%6===0?.292:.129,cream);
   if(j%3===0){
    box(s*4.282,3.728,z,.104,2.813,.123,roof);
    if(j>2&&j<16){
     tube([s*4.716,1.108,z],[s*4.89,1.108,z],.611,dark,10);
     tube([s*4.902,1.108,z],[s*4.94,1.108,z],.299,blue,8);
    }
   }
  }
  for(const z of [-10.36,-7.43,-4.5]){
   tube([s*3.521,5.875,z-.833],[s*3.521,5.875,z+.833],.39,cream,8);
   box(s*3.521,5.98,z,.813,.136,.221,red);
  }
  if(s===1)for(let i=-4;i<=4;i++){
   const x=i*.826;
   for(const a of [11.422,-11.851])box(x,4.13,a,.116,1.37,.247,bulkhead);
  }
  for(const z of [3.844,10.711])box(s*3.221,6.62,z,.179,2.47,.164,bulkhead);
  for(const z of [-2.21,1.61]){
   const x=s*2.874;
   tube([x,5.41,z],[x,8.17,z-.55],.458,blue,9);
   tube([x,7.124,z-.354],[x,7.63,z-.464],.483,ochre,9);
  }
  box(s*3.91,7.916,9.56,.187,.358,.28,s===1?starboard:port);
  for(let i=-5;i<=5;i++){
   const z=i*2.286;
   line([s*4.118,5.413,z],[s*4.118,6.51,z],.066,rail);
  }
  line([s*4.118,6.003,-11.71],[s*4.118,6.003,11.7],.054,rail);
  for(const z of [-8.1,1.1]){
   for(let i=0;i<12;i++){
    const angle=i*Math.PI/6;
    const at=u=>[s*4.243,3.258+.481*Math.cos(u),z+.481*Math.sin(u)];
    tube(at(angle),at(angle+Math.PI/6),.106,i%3?red:bulkhead,5);
   }
  }
  for(let j=-5;j<=4;j++)tube([s*4.68,.966,j*1.52],[s*4.766,.966,j*1.52],.146,dark,7);
  steel([s*2.013,2.679,13.041],[s*2.042,3.042,13.162],.193,dark);
  line([s*2.82,2.651,12.23],[s*2.82,3.662,12.23],.069,bulkhead);
  line([s*4.118,6.51,-11.71],[s*4.118,6.51,11.7],.076,rail);
 }
 // Bridge wrap and sloped pilot-house glazing.
 box(0,6.06,7.08,6.08,1.31,6.44,cream);
 box(0,7.14,7.08,6.693,1.076,6.593,window);
 box(0,7.809,7.07,7.884,.278,7.33,bulkhead);
 for(let i=-3;i<=3;i++)box(i*1.09,7.136,10.414,.136,1.149,.175,bulkhead);
 for(const s of [-1,1])for(const z of [3.9,5.57,7.17,8.806,10.308])box(s*3.35,7.121,z,.161,1.134,.157,cream);
 tube([0,7.95,6.28],[0,12.867,5.779],.147,dark,8,.06);
 box(0,10.797,6.008,3.026,.105,.151,rail);
 box(0,9.58,6.344,2.297,.409,.422,bulkhead);
 box(0,12.859,5.779,.232,.294,.211,lit);
 for(const i of [-1,1])line([i*2.547,7.95,4.028],[0,11.184,5.85],.042,dark);
 tube([0,5.45,-3.87],[0,7.35,-3.87],1.335,bulkhead,12,.93);
 for(const i of [-1,1])box(i*1.8,5.769,-9.21,1.927,.623,2.783,red);
 part(0);
}

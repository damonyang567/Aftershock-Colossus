// Return across the end of the first launch cabinet. The recessed side
// opens aft, before the lift jamb. Keep the pier and ski berths clear.
export function marinaLocker(g,solid){
 const trim='#3d5b6b:2',steel='#526a77:2',graphite='#14202a:2';
 function panel(x,y,z,w,h,d,m){
  solid?.(x,y,z,w,h,d,11,'Marina locker');
  g?.box(x,y,z,w,h,d,m);
 }
 panel(9.55,2.025,103.91,.275,2.75,3.27,trim);
 panel(8.325,2.025,102.37,2.175,2.75,.19,steel);
 panel(8.4875,3.475,103.925,2.50,.15,3.30,'ivory');
 if(!g)return;
 // The two end bays continue the three scupper vents, nickel latches
 // and warm spill lighting of the marina's existing navy lockers.
 for(const s of [-1,1]){
  const z=103.91+s*1.067;
  g.box(9.708,2.026,z,.045,2.50,1.021,'navy');
  g.box(9.738,1.93,z+.36*s,.042,.474,.065,'chrome');
  for(const y of [1.103,2.786])for(let j=0;j<3;j++){
   g.box(9.738,y+j*.079,z,.014,.036,.673,'#071827:2');
   g.box(9.746,y+.026+j*.079,z,.026,.016,.69,'steel');
  }
  for(const y of [1.294,2.648])g.box(9.739,y,z-.481*s,.053,.148,.049,'chrome');
 }
 g.box(9.711,2.026,103.91,.05,2.50,1.05,'#08798a:9');
 for(const y of [.76,3.267])g.box(9.731,y,103.91,.038,.064,3.266,'chrome');
 g.box(9.751,3.375,103.91,.052,.052,3.30,'light');
 g.box(9.55,2.026,105.56,.249,2.634,.044,'navy');
 g.box(9.55,2.031,105.59,.044,2.375,.025,'#a7eee5:5');
 // White reflective patches are integrated in the buoy's tubes rather
 // than floating decals. Their centres sit on the door mounting brackets.
 g.box(9.762,2.041,103.91,.085,.71,.094,graphite);
 const ring=(j,k,r=.368)=>{
  const a=Math.PI*j/12,b=Math.PI*k/4,R=r+.102*Math.cos(b);
  return [9.822+.102*Math.sin(b),2.075+R*Math.cos(a),103.91+R*Math.sin(a)];
 };
 for(let j=0;j<24;j++)for(let k=0;k<8;k++)
  g.quad(ring(j,k),ring(j+1,k),ring(j+1,k+1),ring(j,k+1),j%6===0||j%6===5?'ivory':'#ff5a0e:9');
 // Rubber kick plate and a flush rail inside the service alcove.
 g.box(9.405,.78,103.98,.024,.249,3.10,'rubber');
 g.box(9.391,1.675,103.98,.062,.065,2.796,'brass');
 for(let j=0;j<4;j++)g.box(9.369,1.626,103.04+j*.604,.087,.156,.043,'chrome');
 g.box(8.438,3.388,103.89,.189,.035,2.313,'light');
}

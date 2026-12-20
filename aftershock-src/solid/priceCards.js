// Price slips are cut into the same stock as the stand. Each figure
// owns one strip of the card, so shooting a corner out of a price does
// not blank the whole sign. Local widths and rises are in shop cells.
const slips=[
 // copy, widths, height, rise across price, support, marker, accent
 ['89¢',[13,13,10],21, 1,57,56,32],
 ['65¢',[12,12,9],20,-1,35,39,23],
 ['4/$1',[12,7,9,9],18, 1,63,56,32],
 ['75¢',[14,13,10],23,-1,57,32,56],
 ['59¢',[13,13,9],21,-1,56,39,23],
 ['95¢',[12,12,10],20, 1,57,56,32],
 ['99¢',[19,19,16],28,1,56,39,23],
 ['FRESH',[11,12,11,11,11],18,1,56,39,39]
];
export function priceCard(p,x,y,z,layout){
 const [,widths,height,rise,paper]=slips[layout];
 const w=widths.reduce((a,b)=>a+b),l=x-w/160;
 let at=0,j=0;
 for(const width of widths){
  const b=y+rise*j/80;
  const label=p(l+at/80,b,z,l+(at+width)/80,b+height/80,z+.0125,paper);
  label[10]=5;label[8]=paper===57?.14:.058;
  at+=width;j++;
 }
 if(layout>=6)return; // Lettered directly on the chalkboard.
 // The bail hooks over the edge. A pair of old drawing pins holds
 // the bigger buff slips flat on the crate's rough-sawn face.
 if(layout===0||layout===3||layout===5){
  for(const u of [l+.025,l+(w-4)/80]){
   const b=y+(height-3+(u>x?rise*(widths.length-1):0))/80;
   p(u,b,z+.0125,u+.025,b+.025,z+.025,55)[8]=.083;
  }
 }else{
  const b=y+(height-1+rise)/80;
  p(x-.044,b-.025,z+.0125,x+.044,b+.025,z+.0375,54)[8]=.079;
  p(x-.025,b+.025,z,x+.025,b+.0375,z+.0375,29)[8]=.061;
 }
}
// A broad chisel nib. Control points follow the hand around each
// bowl, with separate strokes for a bar or an upturned serif.
const paths={
 F:[[1.8,1,1.9,12.8],[1.2,12.2,8.7,12.7],[1.4,7.1,7.2,7.5]],
 R:[[1.7,1,1.9,12.9],[1.5,12.2,5.1,12.6,7.3,12,8.1,10.3,7.6,8.3,6,7.1,2,6.8],[4.1,7,8.8,1]],
 E:[[1.9,1,1.8,13],[1.2,12.4,8.6,12.8],[1.5,7.2,7.1,7.6],[1.3,1.5,8.7,1.8]],
 S:[[8.4,11.6,6.3,12.7,3.5,12.3,1.8,10.8,2.2,8.8,4.5,7.5,7.6,6.3,8.4,4.6,7.5,2.6,5.3,1.4,2.9,1.6,1.3,2.5]],
 H:[[1.9,1.1,1.8,12.6],[8,1.4,7.9,13],[1.8,7,7.9,7.5]],
 1:[[1.6,9.9,6.3,12.5],[5.9,13,5.1,1.5],[1.6,1.2,8.3,1.4]],
 4:[[6,12.6,1.3,5,8.7,5.6],[7.1,10,6.5,1.2]],
 5:[[8.7,12.6,2.5,12,1.9,7.5,4.7,8.1,7.1,7.6,8.4,6.1,8.3,4.1,7,2.2,4.8,1.3,2.6,1.5,1.3,2.5]],
 6:[[8,12,6.3,12.7,4,11.9,2.1,9.5,1.5,6.6,1.8,3.7,3.1,1.9,5.4,1.3,7.5,2.4,8.4,4.3,7.9,6.3,6.2,7.6,4,7.2,1.8,5.6]],
 7:[[1,12.2,4.6,12.1,8.9,12.6],[8.2,12.9,5.9,8.7,3.9,4.9,2.8,1.2],[3.1,7.3,7.2,7.8]],
 8:[[5,7.5,2.4,9,1.9,10.8,3.1,12.4,5.5,12.7,7.7,11.9,8,10.1,6.9,8.4,2.7,6.5,1.5,4.2,2.2,2.2,4.5,1.3,6.6,1.6,8.2,3.1,8.3,5,7,6.6,4.5,7.8]],
 9:[[8.1,8.2,6,6.8,3.6,6.9,1.8,8.2,1.6,10.2,3.1,12.1,5.5,12.7,7.6,12,8.4,10,8.1,6.9,7.1,4.1,5.2,2,3.1,1.2]],
 '/':[[1.4,1.4,8.7,12.5]],
 '$':[[8.3,10.9,5.7,11.8,2.8,11,1.9,9.4,3.1,7.9,6.7,6.5,8.1,4.9,7.5,3.3,5.1,2.4,1.8,3],[5.6,13.3,4.6,.8]],
 '¢':[[8.5,10,6.2,11.2,3.6,10.5,1.9,8.5,1.6,6,2.7,3.8,4.8,3,7,3.4,8.4,4.6],[6.4,13.3,3.9,.7]]
};
export function priceForms(runs,layout){
 const [copy,widths,height,rise,paper,ink,accent]=slips[layout];
 const side=layout<2||layout>=6?2:layout<4?1:0;
 const labels=runs.filter(a=>a[6]===paper&&a[10]===5&&a[4]-a[1]===height&&(a[8]===.14||a[8]===.058));
 labels.sort((a,b)=>side===2?b[3]-a[3]:side?b[5]-a[5]:a[0]-b[0]);
 const forms=layout===6?priceForms(runs,7):new Map();
 if(labels.length!==widths.length)return forms;
 for(let j=0;j<labels.length;j++){
  const a=labels[j],glyph=copy[j],points=[],faces=[];
  // Facing the street is +Z on King, -Z at the market and +X on
  // its return. The turn also rotates the signs' four thin edges.
  const face=[5,1,4,0],front=face[side],back=face[(side+2)&3];
  const dx=a[3]-a[0],dz=a[5]-a[2],dy=a[4]-a[1];
  function point(u,v,w){
   const x=side===0?a[0]+dx*u:side===1?a[0]+w:a[3]-dx*u;
   const z=side===0?a[2]+w:side===1?a[5]-dz*u:a[5]-w;
   // The sheared top and bottom join exactly at the next section.
   const y=a[1]+(dy-1)*v+(rise>0?u:1-u);
   return points.push([x/80,y/80,z/80])-1;
  }
  for(const k of [0,.86]){
   point(0,0,k);point(1,0,k);point(1,1,k);point(0,1,k);
  }
  faces.push([0,3,2,1,paper,back,5],[4,5,6,7,paper,front,5],
   [1,2,6,5,paper,face[(side+1)&3],5],[0,4,7,3,paper,face[(side+3)&3],5],
   [0,1,5,4,paper,2,5],[3,7,6,2,paper,3,5]);
  const mark=glyph==='¢'||glyph==='$'?accent:ink;
  const italic=[.098,.054,.082,.142,.081,.131,.125,.08][layout];
  const high=glyph==='¢'?.6:.864;
  for(const path of paths[glyph]){
   let last;
   for(let i=0;i<path.length;i+=2){
    const h=Math.min(i+2,path.length-2),k=Math.max(0,i-2);
    const dx=path[h]-path[k],dy=path[h+1]-path[k+1];
    const nib=(.921+.105*Math.sin(i*.87+j)+.112*Math.abs(dy)/Math.hypot(dx,dy))/Math.hypot(dx,dy);
    const row=[-1,1].map(sign=>{
     const x=path[i]-dy*nib*sign,y=path[i+1]+dx*nib*sign;
     const u=.5+.085*(x-5+italic*(y-7)),v=.5+(y-7)*high/14+(glyph==='¢'?.093:0);
     return point(u,v,1);
    });
    if(last)faces.push([last[0],row[0],row[1],last[1],mark,front,mark===39?5:0]);
    last=row;
   }
  }
  if(glyph==='¢'&&layout!==1){
   const bar=[[.09,.077],[.88,.114],[.81,.182],[.14,.143]].map(([u,v])=>point(u,v,1));
   faces.push([...bar,mark,front,0]);
  }
  forms.set(a,{points,faces});
 }
 return forms;
}

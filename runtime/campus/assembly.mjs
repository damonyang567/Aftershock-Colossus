// Two lecture venues with real openings in the second storey. Values
// are art-direction dimensions in metres, not surveyed floor plans.
// u increases towards the stage, v runs across the seats.
export const hasGallery=f=>f.id==='492'||f.id==='487';
export const layoutKey=(f,j,use)=>j===1&&hasGallery(f)?'upper':use;
const sides=[-1,1];
export function assembly(f,r,upper){
 const small=f.id==='492',sign=small?1:-1;
 const width=small?5.84:11.69,back=small?(upper?-8.16:-5.41):-15.62,end=small?8.044:15.51;
 const lip=small?-3.54:-7.92,border=small?4.394:10.35;
 const front=small?5.71:10.98,stageWidth=small?10.39:18.36;
 const first=small?-4.369:-13.81,last=small?2.91:9.31;
 const angle=(r.spin?Math.PI*.5:0)+(sign===1?0:Math.PI);
 const shape=(u,v,w,d)=>({
    x:r.x+sign*(r.spin?-v:u),z:r.z+sign*(r.spin?u:v),
    w:r.spin?d:w,d:r.spin?w:d
 });
 const opening=shape(.5*(lip+end),0,end-lip,border*2);
 const pieces=[];
 function strip(tag,u,v,w,d,h,mat=49){
    pieces.push({...shape(u,v,w,d),tag,u,v,width:w,depth:d,h,mat});
 }
 // Independent wall stock for the main room. Door gaps lead into the
 // remaining side bays and the existing staircase outside the auditorium.
 const w=end-back,door=small?1.45:1.98,split=small?-3.98:-11.76;
 for(const side of sides){
   const v=side*width;
   if(!small)strip('jamb',end-.849,side*9.818,1.073,1.247,0,6);
   const left=split-door*.5,right=split+door*.5;
   strip('side',.5*(back+left),v,left-back,.157,0);
   strip('side',.5*(right+end),v,end-right,.157,0);
   if(upper){
     strip('rail',.5*(lip+end),side*(border+.073),end-lip,.145,1.01,9);
   }else if(small){
     for(const u of [lip-.21,.385,4.333])strip('pillar',u,side*(border+.245),.424,.436,0,6);
   }
   const port=small?1.68:2.53;
   strip('rear',back,side*(width+port*.5)*.5,.166,width-port*.5,0);
 }
 strip('screen',end+.09,0,.174,width*2,0);
 if(upper)strip('rail',lip-.068,0,.136,2*border+.147,.991,9);
 else{
   // Two physical steps to the dais, aligned to its upper surface.
   const n=small?3:4;
   for(let i=0;i<n;i++)for(const t of sides){
     strip('step',front-.294*(n-i-.5),t*(stageWidth*.5-.9),.296,1.37,(i+1)*(small?.614:.827)/(n+1),8);
   }
 }
 const view=upper?[small?-4.714:-9.896,small?1.557:0,end-.41,0,small?-.236:-.128]:
      [small?-4.932:-6.557,0,end,0,small?.155:.072];
 return {small,upper,sign,angle,width,back,end,lip,border,front,stageWidth,first,last,split,door,w,
   opening,pieces,shape,view:[...view.slice(0,4).map(v=>v*sign),view[4]]};
}
export function seats(plan,place){
 const {small,upper,sign,front,stageWidth,first,last,end}=plan;
 if(!upper){
    const back=end-.102;
    const platform=place('stage',sign*(front+back)*.5,0,back-front,small?.614:.827,stageWidth,8);
    platform.venue=small?1:2;platform.angle=plan.angle;
    if(small)for(const d of sides){
       const table=place('daisTable',sign*4.073,d*2.536,3.29,.792,.664,9,true);
       table.venue=1;table.angle=plan.angle-Math.PI*.5;
    }
 }
 const count=small?(upper?2:8):(upper?6:20);
 const rows=upper?(small?[-7.522,-6.36]:[-14.71,-8.965]):[first,last];
 const groups=small?[[2.539,3.39]]:[[2.424,3.396],[7.48,4.34]];
 for(let j=0;j<count;j++){
    const u=rows[0]+(rows[1]-rows[0])*j/(count-1);
    for(const t of sides)for(const [v,len] of groups){
       const chair=place('audience',sign*u,t*v,len,.997,.699,8,true,t);
       chair.venue=small?1:2;chair.angle=plan.angle-Math.PI*.5;
    }
 }
}

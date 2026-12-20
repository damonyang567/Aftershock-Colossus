// Pavement centre lines in metres. The regular walk turns at the last
// public stop. An alarm continues around the corner to an exit instead.
// The hotel porter uses the opening between the two brass doors.
const paths=[
 [0,1.01,1.08,1.44, .17,2.51, [[2.41,-6.47],[.41,-6.61],[-.104,-7.12],[-.104,-10.23],[-.104,-11.43],[1.14,-12.15]]],
 [1,.98,1.34,2.47, .31,8.21, [[7.161,-6.81],[7.231,-9.38],[8.16,-13.93],[8.454,-15.38],[8.454,-17.82],[7.178,-20.79],[7.121,-22.02],[4.55,-22.38]]],
 [2,1.04,1.47,4.1, .41,8.46, [[-2.63,-7.611],[-7.33,-7.568],[-11.72,-7.562],[-12.016,-8.12],[-12.081,-13.24]]],
 [3,1.012,1.38,1.17, .19,12.97, [[6.316,7.138],[-3.17,7.163],[-8.84,7.096],[-9.613,7.66],[-9.628,13.25]]],
 [4,.934,1.38,1.48, .25,12.97, [[6.316,8.016],[-3.17,8.087],[-7.46,8.071],[-8.545,8.413],[-8.722,13.34]]],
 [5,.962,1.28,7.38, .32,15.0, [[20.628,-7.617],[27.06,-7.562],[35.512,-7.5],[36.078,-8.43],[36.099,-15.7]]],
 [6,1.055,1.548,18.2, .11,15.51, [[20.69,7.231],[30.06,7.207],[36.119,7.221],[36.891,7.807],[36.88,14.1]]],
 [7,1.023,1.235,8.8, .26,10.94, [[-15.247,-7.422],[-23.7,-7.366],[-26.396,-7.497],[-26.474,-7.989],[-26.496,-14.31]]]
];
const unit=x=>Math.min(1,Math.max(0,x));
const ease=x=>unit(x)**2*(3-2*unit(x));
const pi=Math.PI;
function line(i,size,pace,offset,lag,end,points){
 let length=0;
 const stations=[0];
 for(let k=1;k<points.length;k++){
  const [x,z]=points[k],p=points[k-1];
  length+=Math.hypot(x-p[0],z-p[1]);stations.push(length);
 }
 return {i,size,pace,offset,lag,end,points,stations,length,half:end/pace+.62,run:3.62+((i*13)%9)*.108};
}
export const routes=paths.map(p=>line(...p));
function coordinate(r,d,k){
 const len=r.stations;
 let j=1;
 while(j<len.length-1&&len[j]<d)j++;
 const t=(d-len[j-1])/(len[j]-len[j-1]);
 return r.points[j-1][k]+t*(r.points[j][k]-r.points[j-1][k]);
}
function sample(r,d,k){
 // An arc joining two stretches keeps the shoulder and hips moving
 // continuously through a turn. Stay inside the measured refuge lane.
 return coordinate(r,d,k)*.5+.25*(coordinate(r,d-.245,k)+coordinate(r,d+.245,k));
}
export function walkLine(p,r,time,alarm=-1){
 const alert=alarm<0?-1:time-alarm-r.lag;
 const at=Math.max(0,time-Math.max(0,alert))+r.offset;
 const trips=Math.floor(at/r.half),back=trips&1;
 const t=at-trips*r.half,brake=Math.min(t,r.half-t),v=r.pace;
 const edge=Math.min(1,brake/.62);
 const ramp=v*(brake<.62?.5*brake*edge:brake-.31);
 const distance=t*2<r.half?ramp:r.end-ramp;
 let along=back?r.end-distance:distance;
 let walked=r.end*trips+distance,run=0;
 let speed=v*edge*(back?-1:1);
 let turn=(back?pi:0)+pi*.5*(ease((t-r.half+.48)/.48)+ease(t/.48)-1);
 if(alert>0){
  const dur=back?.987:.698;
  const a=Math.min(dur,alert);
  const forward=speed*a+(r.run-speed)*a*a/(2*dur)+Math.max(0,alert-dur)*r.run;
  along+=forward;run=ease((alert-.097)/dur);
  const reverse=Math.max(0,-speed*dur/(r.run-speed));
  const negative=Math.min(a,reverse);
  const reverseStep=-(speed*negative+(r.run-speed)*negative*negative/(2*dur));
  const foot=forward+2*reverseStep;
  walked+=(foot-(1-1.423/2.248)*Math.max(0,alert-dur*.66)*r.run);
  turn=Math.atan2(Math.sin(turn),Math.cos(turn))*(1-ease(alert/(back?.48:.21)));
  speed+=(r.run-speed)*a/dur;
 }
 const x=sample(r,along,0),z=sample(r,along,1);
 const dx=coordinate(r,along+.326,0)-coordinate(r,along-.326,0);
 const dz=coordinate(r,along+.326,1)-coordinate(r,along-.326,1);
 p.x=x;p.z=z;p.y=.15+(r.i===0?.0375*ease((-z-7.39)*4)*(1-ease((-z-8.12)*4)):0);p.scale=r.size;p.yaw=Math.atan2(dx,dz)+turn;
 p.d=along;p.speed=Math.abs(speed);p.run=run;p.fade=along<r.length?1:0;
 p.cycle=walked/(1.423*r.size)+r.i*.2021;
 p.startle=ease((alert+.058)/.164)*(1-ease((alert-.269)/.623));
 p.age=alert;
 return p;
}

// Public render states sent with each native city snapshot.
export const PERSON=Object.freeze({WALK:0,WAIT:1,ALERT:2,FLEE:3,AIR:4,DOWN:5,RECOVER:6,SHELTER:7});
export const PERSON_ROW=16;
export const DO=Object.freeze({IDLE:0,CHAT:1,SHOP:2,BUS:3,LOOK:4});
export const PEOPLE_COUNT=Object.freeze({2:288,100:192,103:432});
export const HIT=Object.freeze(['wave','stomp','body','collapse','debris','vehicle','explosion','fall']);

// The worker's contact probes and the graphics pass use the same joint
// angles and gait phase. Keep the existing 16-float packet unchanged.
export function writePerson(data,i,p,time){
  data[i]=p.x;data[i+1]=p.y;data[i+2]=p.z;data[i+3]=p.yaw;
  data[i+4]=p.speed;data[i+5]=p.cycle;data[i+6]=p.run;data[i+7]=p.startle;
  data[i+8]=p.offMap?0:p.scale;data[i+9]=p.style;data[i+10]=p.state;data[i+11]=p.roll;
  data[i+12]=p.state===PERSON.WAIT?p.routine:p.fallYaw;
  // Upright walkers never roll. Carry a controlled landing in the same
  // slot, outside the [-.5, .5] interval used by involuntary flight.
  data[i+13]=p.hop?-1-p.hopT:p.bank;data[i+14]=time-p.started;data[i+15]=p.phase;
}

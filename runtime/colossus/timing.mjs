import {clamp,ease,RANGE} from './rig.mjs';

// Shot timing is in real, unpaused seconds. The burst is the frame 160
// landmark of the 60 fps transformation cut. Integrate the rate analytically
// so that a shader stutter cannot move the blast or accumulate clock drift.
export const FIRE=160/60;
export const READY=FIRE+3.57;
export const FRONT_DURATION=2.84;
export const FRONT_START=28;
export const BAND=8;
export function waveRadius(age) {
  return FRONT_START+(RANGE-FRONT_START)*ease(clamp(age/FRONT_DURATION,0,1)**.69);
}
const HOLD=1.75, RECOVER=3.5, MIN_RATE=.18;
const afterRamp=HOLD*MIN_RATE+RECOVER*(1+MIN_RATE)*.5;
export const CONTROL_AT=FIRE+HOLD+RECOVER+(READY-FIRE-afterRamp);
export function birthTime(t){
  const h=t-FIRE;
  if(h<0)return t;
  if(h<=HOLD)return FIRE+h*MIN_RATE;
  if(h>=HOLD+RECOVER)return FIRE+afterRamp+h-HOLD-RECOVER;
  const a=(h-HOLD)/RECOVER;
  return FIRE+HOLD*MIN_RATE+RECOVER*(MIN_RATE*a+(1-MIN_RATE)*a*a*a*(1-.5*a));
}
export function birthRate(t) {
  if(t<FIRE)return 1;
  return MIN_RATE+(1-MIN_RATE)*ease(clamp((t-FIRE-HOLD)/RECOVER,0,1));
}

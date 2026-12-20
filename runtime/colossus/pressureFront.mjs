import {FIRE,FRONT_DURATION,BAND,waveRadius} from './timing.mjs';
import {ease} from './rig.mjs';
export const planeRadius=(radius,height)=>Math.sqrt(Math.max(0,radius*radius-height*height));

// Both maps describe the ground projection of the last confirmed band.
// While waiting for a new birth, discard any prior burst at this location.
export function streetRadius(st,phase,seed,pressure){
  if(!st?.lastBlast||phase==='charge'||!(st.wave>0))return 0;
  if(phase==='emerge'&&seed!=null&&seed!==pressure?.seed)return 0;
  return planeRadius(st.wave,st.lastBlast[1]);
}

// The ignition, camera, fireball and music share a local unpaused clock.
// A street can only react to the pressure front once the city has actually
// simulated that tick. Never show a delayed packet from a previous birth.
export function sampleFront(giant,fx,prior=null){
  const source=fx?.pressure;
  const local=giant.elapsed-FIRE;
  if(!giant.g||!giant.origin||local<0||!source||
    (giant.waveSeed!=null&&giant.waveSeed!==source.seed))return null;
  const {start,seed,age:tickAge,radius:limit}=source;
  if(!(tickAge>=0)||!(limit>0)||fx.tick>start+Math.ceil(FRONT_DURATION*60)+2)return null;
  let age=tickAge;
  if(prior&&prior.seed===seed&&prior.start===start&&prior.local<=local&&prior.tickAge<=tickAge){
    // At 0.18x several render frames share one structural packet. Advance
    // between those packets without predicting any unconfirmed damage.
    const next=prior.age+local-prior.local;
    age=Math.min(tickAge,Math.max(next,tickAge-1/72));
  }
  const radius=age===tickAge?limit:Math.min(limit,Math.max(limit-BAND,waveRadius(age)));
  const height=giant.origin[1];
  // The spherical front intersects street level later during an airburst.
  // Dust cannot start at the height of a rooftop or below a crater floor.
  const street=planeRadius(radius,height);
  const strength=(1-ease((age-1.83)/(FRONT_DURATION-1.83)))*ease(age/.045);
  return {seed,start,local,age,tickAge,radius,street,strength};
}

// Advance exactly once per drawn frame. The material pass, expanding
// ribbons and dust all consume the resulting immutable sample.
export function createFrontTracker(){
  let last=null;
  return (giant,fx)=>(last=sampleFront(giant,fx,last));
}

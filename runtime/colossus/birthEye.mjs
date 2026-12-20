import {clamp,ease,mix,rotate} from './rig.mjs';
import {FIRE} from './timing.mjs';

// Body vertices grow about the rig base. Begin exactly at the player's
// previous eye (including stairs or flight), then arrive at that rig's eyes
// before it finishes straightening up. The origin of the blast never moves.
export function firstFrame(c,entry,api,eyePitch,manual,tremor){
 const g=api.g,r=api.rig,age=api.elapsed-FIRE,active=api.phase==='active';
 const t=active?1:clamp(api.growth,0,1);
 const start=entry?.at||r.eye;
 const fov=clamp(c.fov+.29,1.25,1.84);
 const charge=clamp(c.fov,1,1.68)*(1-.16*ease(api.elapsed/FIRE));
 // Looking down while the arms unfurl provides scale. A single deliberate
 // tilt hands vertical control to the player and cancels the remainder.
 const lift=ease((age-.112)/1.31),rise=ease((age-1.82)/1.51);
 const tilt=active||manual?eyePitch:mix(entry?.pitch??-.11,-1.083,lift)+rise*.513;
 const lean=ease((-tilt-.36)/.78)*3.7;
 const off=rotate([0,-.41+Math.min(.21,tremor*.27),lean+.45],g.yaw);
 const at=r.eye.map((v,i)=>v+off[i]);
 c.at=t===1?at:start.map((v,i)=>mix(v,at[i],t));
 c.yaw=g.yaw;
 c.pitch=clamp(tilt+tremor*.004,-1.548,1.28);
 c.giantFov=active?fov:mix(charge,fov,ease(age/.81));
 return tilt;
}

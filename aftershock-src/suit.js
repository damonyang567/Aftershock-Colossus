import {tracks} from './games/crewCapture.js';
export const buffers={crewCapture:tracks};
import {roundMap} from './games/rounds.js';
import {cachedCrewBody as crewBody} from './games/crewPattern.js';
import {crewArms,dressArms,crewArmWGSL} from './games/crewArms.js';
import {crewTools} from './games/crewTools.js';
import {crewMotion} from './games/crewMotion.js';
import {crewPhoto,textures as plates} from './games/crewPhoto.js';
import {crewFace} from './games/crewFace.js';
import {crewFabric,textures as wardrobe} from './games/crewFabric.js';
import {dressCrew as fit,crewTier} from './games/playerDetail.js';
export function dressCrew(guests,eye,pitch){
 if(!guests?.length)return;
 dressArms(guests);
 fit(guests,eye,pitch);
}
export const textures={...wardrobe,...plates};
export const schema={entered:"u32",loaded:"u8",orderFrom:"u32",orderTick:"u32",orderKey:"u32",radioID:"u32",radioAt:"u32",rounds:"u32[56]",linked:"u8",mode:"u8",mine:"u8",pitch:"f32",stride:"f32",pace:"f32",weapon:"u8",kick:"f32",crouch:"f32",grapple:"u8",anchorX:"f32",anchorY:"f32",anchorZ:"f32",tier:"u8",crossStep:"f32",backStep:"f32",downPose:"f32",dragStep:"f32",held:"u8",finish:"u8",sight:"f32",phaseLead:"f32",swing:"f32",portrait:"u8",capture:"u8",clearTurn:"u32",clearMark:"u32"};
export const local=["mine","linked","tier","crossStep","backStep","downPose","dragStep","held","finish","sight","phaseLead","swing","portrait","capture"];
// Include the helmet and a fully elevated launcher when the wearer’s
// feet and lower body have slipped past the bottom of the screen.
export const bounds=[2.64,5.62,2.64];
export const attributes={part:"float32x2",side:"float32x3"};

// The same operator is used in the town, on deck and in Outbreak. The
// mesh key contains discrete equipment and LOD only. Motion, identity and
// visibility are per-player shader inputs, never new copies of this mesh.
export function mesh(m,lod,thing){
 const suit=thing?.suit;
 if(thing&&(!suit?.linked||!roundMap(suit.mode)))return;
 const weapon=suit?suit.weapon:null;
 if(weapon!==null&&(weapon===12||weapon>14))return;
 const tier=suit?crewTier(suit):0;
 // Keep the hands and prop on the same equipment if the room changes
 // slots before the next cached mesh is ready. The joint stays in the
 // integer part of the existing float. The six spare bits are exact.
 const slot=(weapon===0||weapon===9)&&suit.held>0&&suit.held<19?suit.held/64:0;
 crewBody(m,tier,weapon,slot);
 if(slot){
  const pen=m;
  m={vertex(x,y,z,paint,joint,nx,ny,nz){
   pen.vertex(x,y,z,paint,joint+slot,nx,ny,nz);
  }};
 }
 if(!crewArms(m,tier,suit))crewTools(m,tier,weapon);
}
export const shader=`
struct VertexOutput{at:vec3f,paint:f32,n:vec3f,tailoring:vec3f,original:vec3f,@interpolate(flat) joint:u32,@interpolate(flat) identity:f32}
${crewArmWGSL}
${crewMotion}
${crewPhoto}
${crewFace}
${crewFabric}
`;

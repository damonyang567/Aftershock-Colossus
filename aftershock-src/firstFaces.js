import {lengthOf} from './coverage.js';
// The faces that the last picture listed (coverage.js), drawn first: what
// stands behind them is not in sight. Each is a live row of the one table of
// spans, drawn where it is now, so a wall that was cut away hides nothing.
export const local=true;
export const pointerEvents="none";
export const schema="bool";
export const vertexCount=4;
export const pipeline={topology:"triangle-strip"};
export const instances=lengthOf('faces');
spawn({firstFaces:true,at:[1,0,9,0],size:[1100,660,1100]});
export const shader=`
struct VertexOutput{@builtin(position) to:vec4f}
fn vertex(v:VertexInput,k:Thing,index:u32)->VertexOutput{
 var o=VertexOutput(vec4f(0.,0.,0.,-1.));
 if(index>=seenTotal[0]){return o;}
 let face=seenFaces[index];let row=face>>2u;let axis=face&3u;
 // Last picture's row can be gone or on another piece after a cut.
 let base=cityFxSight[1];
 if(row>=cityFxSight[0]||axis>=3u){return o;}
 if(select(row>=arrayLength(&cityFxSolids),row-base>=arrayLength(&cityFxLoose),row>=base)){return o;}
 let words=sightSpan(row);
 if(words.w==0u||underFoot(words,mainCamera.at.y)){return o;}
 // An unpressed span cannot hide anything with the two sides the eye
 // now lies between. Apply the same eligibility test as facesSeen.
 let body=(words.w>>8u)&8191u;
 if(body>=arrayLength(&cityFxFrames)){return o;}
 if(pressedOut(words.w)==0.){
  var eye=mainCamera.at[axis];
  if(body>0u){
   let pose=cityFxFrames[body];
   eye=dot(mainCamera.at-pose[3].xyz,pose[axis].xyz);
  }
  let ends=gridEnds(words.xyz);
  if(eye>=ends[0][axis]&&eye<=ends[1][axis]){return o;}
 }
 let j=v.vertexIndex%4u;
 o.to=streetEyeClip(solidFace(words,axis*6u+select(j,5u,j==3u)).at);
 return o;
}
fn cityFirst(c:VertexOutput)->bool{return true;}
fn fragment(c:VertexOutput)->vec4f{discard;return vec4f(0.);}
`;

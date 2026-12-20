// The shadow of a walker, which crowd.js sets in place and sends away.
import {figure} from './figure.js';
export const schema={row:'u32',whole:'f32'};
export const pointerEvents='none';
export const local=true;
export const pipeline={topology:'triangle-strip'};
export const vertexCount=1852;
// It shrinks to their feet before it goes.
export const shader=figure({table:'companyPlate',corners:1852,row:'walkerShade_row(k)',
 last:` let root=pedestrianFrames[entry];
 o.at=mix(vec3f(root[3].x,root[0].w,root[3].z),o.at,walkerShade_whole(k));
`,views:`fn stirShade(c:VertexOutput)->bool{return true;}
fn fragment(c:VertexOutput)->vec4f{discard;return vec4f(0.);}
`});

// Everyone in a mirror and an aperture, and down the street, where a person
// is a few pixels wide. crowd.js sets them in place, and draws those in
// full who are not plain enough for the eye.
import {passersby} from './shapes.js';
import {figure} from './figure.js';
export const schema={out:'u32',plain:'u32',row:'u32'};
export const pointerEvents='none';
export const local=true;
export const pipeline={topology:'triangle-strip'};
export const vertexCount=1852;
export const instances="company_out";
export const buffers={companyPlate:passersby};
export const shader=figure({table:'companyPlate',corners:1852,row:'company_row(k)',
 first:` if(company_plain(k)==0&&all(camera.at==mainCamera.at)){
  var gone:VertexOutput;gone.at=camera.at-camera.forward;return gone;
 }
`,views:`fn inPool(c:VertexOutput)->vec4f{return streetLight(c);}
fn inWindow(c:VertexOutput)->vec4f{return streetLight(c);}
fn throughFold(c:VertexOutput)->vec4f{
 if(!beyondFold(c.at)){discard;}
 return streetLight(c);
}
fn fragment(c:VertexOutput)->vec4f{return streetLight(c);}
`});

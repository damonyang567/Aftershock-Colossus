import {roomTitles,interior} from './interior.mjs';
import {ENTRY_RECORDS,entryCuts} from './entryCuts.mjs';
import {MAX_RECORDS} from './damage.mjs';
import {streetArt} from './streetArt.mjs';
import {fixtures} from './fixtures.mjs';
import {skyline} from './horizon.mjs';
import {canopy} from './canopy.mjs';
import {Mesh} from './mesh.mjs';
import {architecture} from './architecture.mjs';
import {inscriptions} from './signs.mjs';
import {features,SLOTS} from './records.mjs';
import {wgsl,fragment} from './material.mjs';

export async function campusRenderer(device,res,format,depthFormat){
 const shader=device.createShaderModule({label:'SYSU / campus',code:wgsl+fragment});
 const errors=(await shader.getCompilationInfo()).messages.filter(m=>m.type==='error');
 if(errors.length)throw Error('校园材质编译错误 '+errors.map(m=>m.lineNum+' '+m.message).join(' / '));
 const layout=[{arrayStride:32,attributes:[{shaderLocation:0,offset:0,format:'float32x4'},
   {shaderLocation:1,offset:16,format:'float32x2'},{shaderLocation:2,offset:24,format:'uint32x2'}]}];
 const descriptor=sh=>({layout:'auto',label:sh?'SYSU / shadow':'SYSU / walls',
   vertex:{module:shader,entryPoint:sh?'shadow':'shape',buffers:layout},
   ...sh?{fragment:{module:shader,entryPoint:'shadowCut',targets:[]}}:{fragment:{module:shader,entryPoint:'colour',targets:[{format}]}},
   primitive:{topology:'triangle-list',cullMode:'none'},
   depthStencil:{format:depthFormat,depthWriteEnabled:true,depthCompare:'less',...sh?{depthBias:2,depthBiasSlopeScale:1.35}:{}}});
 const pipelines=Promise.all([false,true].map(sh=>device.createRenderPipelineAsync(descriptor(sh))));
 const m=Mesh(),sign=inscriptions();
 architecture(m,sign);streetArt(m,sign);skyline(m);
 const result=m.finish(),labels=roomTitles(sign),ink=sign.upload(device);
 const {vertices,data,parts}=result;
 const buffer=(label,size,mode)=>device.createBuffer({label:'SYSU / '+label,size,usage:mode|GPUBufferUsage.COPY_DST});
 const support=buffer('surviving faces',SLOTS*4,GPUBufferUsage.STORAGE);
 const cuts=buffer('openings and rigid poses',(MAX_RECORDS+ENTRY_RECORDS)*16,GPUBufferUsage.STORAGE);
 const prepare=entryCuts();
 const stream=buffer('masonry, columns and foliage',data.byteLength,GPUBufferUsage.VERTEX);
 const lights=buffer('light and wave',64,GPUBufferUsage.UNIFORM);
 device.queue.writeBuffer(stream,0,data);
 const [main,shadow]=await pipelines;
 const sampler=device.createSampler({minFilter:'linear',magFilter:'linear',mipmapFilter:'linear'});
 let mainEntries,shadowEntries;
 function drawGroup(pipe,sh){
  const entries=[{binding:0,resource:{buffer:sh?res.buffers.sunCamera:res.buffers.camera}},
    {binding:1,resource:{buffer:support}},{binding:8,resource:{buffer:cuts}}];
  if(!sh)entries.push({binding:2,resource:{buffer:res.buffers.eye}},
    {binding:3,resource:res.shadowDepthView},{binding:4,resource:res.samplers[28]},
    {binding:5,resource:{buffer:lights}},{binding:6,resource:ink.createView()},{binding:7,resource:sampler});
  if(sh)shadowEntries=entries;else mainEntries=entries;
  return {pipeline:pipe,bindGroups:[device.createBindGroup({layout:pipe.getBindGroupLayout(0),entries})],
    vertexBuffers:[stream],instanceCount:1};
 }
 const normal=drawGroup(main,false),cast=drawGroup(shadow,true);
 for(const p of parts){
   p.row={...normal,rowOffset:p.offset,vertexCount:p.count};
   p.shadow={...cast,rowOffset:p.offset,vertexCount:p.count};
 }
 const [grove,rooms]=await Promise.all([canopy(device,wgsl+fragment,descriptor,res,mainEntries),
    interior(device,descriptor,mainEntries,shadowEntries,labels)]);
 const info={rooms:rooms.info,grove:grove.info,features:features.length,fixtures:fixtures.length,inscriptions:sign.words.size,triangles:vertices/3,bytes:data.byteLength,slots:SLOTS};
 let previous=null,stamp=-1;
 const factors=new Float32Array(16);
 return {info,draw(state,view,giant,sun,shadows,front,drawCalls,shadowCalls){
   if(!state?.bits)return;
   if(previous!==state.bits||stamp!==state.version){
     const extra=prepare(state);
     device.queue.writeBuffer(support,0,extra.mask);
     device.queue.writeBuffer(cuts,MAX_RECORDS*16,extra.data);
     if(state.damage)device.queue.writeBuffer(cuts,0,state.damage);
     previous=state.bits;stamp=state.version;
     info.moving=state.moving||0;info.openings=state.openings||0;info.damageBytes=state.damage?.byteLength||0;
   }
   factors.set(sun);factors[3]=shadows?1:0;
   factors.set(giant.origin||[0,0,0],4);factors[7]=(giant.glow||0)*(giant.first?.105:1);
   factors.set(giant.origin||[0,0,0],8);factors[11]=front?.strength||0;
   factors[12]=front?.radius||0;factors[13]=front?.strength||0;
   device.queue.writeBuffer(lights,0,factors);
   const eye=view.at,dir=view.forward,r=view.right,up=view.up;
   const s=Math.tan(view.fov*.5),t=s*view.aspect,sw=Math.hypot(1,t),sh=Math.hypot(1,s);
   const gx=giant.g?.x??eye[0],gz=giant.g?.z??eye[2];
   rooms.draw(state,view,shadows,drawCalls,shadowCalls);
   const closed=rooms.info.sealed;
   let shown=0,rows=0;
   for(const cell of parts){
     const u=cell.x-eye[0],v=cell.z-eye[2],w=19-eye[1],rad=cell.radius;
     if(closed&&u*u+v*v>(97+rad)**2)continue;
     if(cell.range===1&&u*u+v*v+w*w>(108+rad)**2)continue;
     if(cell.range===2&&u*u+v*v+w*w>(329+rad)**2)continue;
     const d=u*dir[0]+v*dir[2]+w*dir[1];
     if(d> -rad&&Math.abs(u*r[0]+v*r[2])<=t*d+rad*sw&&Math.abs(u*up[0]+v*up[2]+w*up[1])<=s*d+rad*sh){
       drawCalls.push(cell.row);shown+=cell.count;rows++;
     }
     if(shadows&&cell.range!==3&&(cell.x-gx)**2+(cell.z-gz)**2<(192+rad)**2)shadowCalls.push(cell.shadow);
   }
   grove.draw(state.bits,view,giant,shadows,drawCalls,shadowCalls,closed);
   info.shown=shown/3;info.ranges=rows;info.version=state.version;
 }};
}

import {sharedBytes} from "./atlas.js";

// Outbreak's instance matrix and tint take 19 floats. The rest of each
// read-only pose layout is shared by all its shapes and both levels of detail.
function pose(fields){
 const slots={};
 let stride=19;
 for(const name in fields){
  const width=fields[name];
  slots[name]=[stride,width];
  stride+=width;
 }
 return {slots,stride};
}
const rigid=pose({}),shoe=pose({stride:1});
const hand=pose({yokeX:4,elbowFlex:4}),arm=pose({elbowFlex:4,drift:1});
const neck=pose({drift:1,yokeX:4,yokeY:4,yokeZ:4});
const shirt=pose({stride:4,yokeX:4,yokeY:4,yokeZ:4,elbowFlex:4});
const sleeve=pose({yokeX:4,yokeY:4,elbowFlex:4});
const leg=pose({stride:3,yokeX:4,yokeY:4,yokeZ:4});
const face=pose({jawPose:4,portraitFit:4});
const floor=pose({leftPrint:4,rightPrint:4,leftGrade:4,rightGrade:4,streetFrame:4});

// Vertex planes between float positions and 16-bit indices. A plane's
// name, components, storage type and normalization describe every vertex.
const float="Float32Array",uint="Uint16Array",short="Int16Array",byte="Int8Array";
function plane(name,width,kind=float,normalized=false){
 const bytes=width*(kind===float?4:kind===byte?1:2);
 return {name,width,kind,normalized,bytes};
}
const uv=plane("uv",2),color=plane("color",3),normal=plane("normal",3);
const anchor=plane("anchor",4),blood=plane("bloodCoord",3,uint,true);
const plain=[uv,color,normal],skin=[uv,color,normal,anchor];
const fabric=[uv,color,normal,blood,anchor],collar=[normal,uv,color,anchor];
const denim=[uv,color,anchor,normal,plane("bloodCoord",3)];
const portrait=[
 plane("uv",2,uint,true),plane("color",3,short,true),plane("snarl",4,byte,true),
 plane("normal",3,short,true),plane("boneShape",4,byte,true),plane("expression",4,byte,true),
 plane("groom",4,byte,true),plane("fittedStudy",4,uint)
];
const decal=[normal,uv],hide=[normal,uv,color];
const cloth="infectedCloth",knit="infectedKnit",buckskin="infectedBuckskin";
const infectedFace="infectedFace",infectedHide="infectedHide";

function buildLayout(){
 const layout=[],channels=[];
 // Expand once at module load. The shoe solver needs both sets of positions
 // in Auto, so the Max shoe's remaining planes start in the second buffer.
 function part(start,vertices,triangles,mat,rig,planes,type="MeshStandardMaterial",afterPosition=0){
  const id=layout.length;
  layout.push({id,mat,type,slots:rig.slots,vertices,triangles,stride:rig.stride});
  const table={position:[start,float,3,false,vertices*3]};
  let at=afterPosition||start+vertices*12;
  for(let i=0;i<planes.length;i++){
   const {name,kind,width,normalized,bytes}=planes[i];
   table[name]=[at,kind,width,normalized,vertices*width];
   at=(at+vertices*bytes+3)&~3;
  }
  table.index=[at,uint,1,false,triangles*3];
  channels.push(table);
 }

 // Order is the pose slot used by actorMotion and the wear shaders.
 // Position byte offset, vertices, triangles, material, pose and planes.

 // Caps and shoes
 part(0,1649,2560,cloth,rigid,plain);
 part(87916,435,784,cloth,rigid,plain);
 part(111760,229,328,cloth,shoe,plain);
 part(123804,1501,2660,cloth,shoe,plain,undefined,sharedBytes);

 // Hands, forearms and neck
 part(141816,467,728,knit,hand,skin);
 part(1307980,2962,5360,knit,hand,skin);
 part(174204,524,836,buckskin,hand,fabric);
 part(1517860,3704,6816,buckskin,hand,fabric);
 part(213804,467,728,knit,hand,skin);
 part(1803220,2962,5360,knit,hand,skin);
 part(246192,524,836,buckskin,hand,fabric);
 part(2013100,3704,6816,buckskin,hand,fabric);
 part(285792,600,980,knit,arm,skin);
 part(2298460,4446,8272,knit,arm,skin);
 part(327672,600,980,knit,arm,skin);
 part(2614852,4446,8272,knit,arm,skin);
 part(369552,120,196,knit,neck,collar);
 part(2931244,7062,13780,knit,neck,collar);

 // Shirts
 part(377928,546,836,cloth,shirt,fabric);
 part(3437644,14958,28092,cloth,shirt,fabric);
 part(418980,1016,1560,cloth,shirt,fabric);
 part(4593424,20706,38494,cloth,shirt,fabric);
 part(495396,848,1280,cloth,shirt,fabric);
 part(6190984,17984,33560,cloth,shirt,fabric);
 part(559044,722,1108,cloth,shirt,fabric);
 part(7579288,15990,29888,cloth,shirt,fabric);

 // Sleeves
 part(613344,195,336,cloth,sleeve,fabric);
 part(8813956,1845,3520,cloth,sleeve,fabric);
 part(628232,308,540,cloth,sleeve,fabric);
 part(8956848,4428,8560,cloth,sleeve,fabric);
 part(651800,242,420,cloth,sleeve,fabric);
 part(9300456,3567,6880,cloth,sleeve,fabric);
 part(670292,308,540,cloth,sleeve,fabric);
 part(9577160,4428,8560,cloth,sleeve,fabric);

 // Seat and paired thigh/shin panels
 part(693860,91,144,cloth,rigid,plain);
 part(9920768,1485,2816,cloth,rigid,plain);
 part(698728,169,288,cloth,leg,denim);
 part(712624,234,408,cloth,leg,denim);
 part(10003004,2331,4464,cloth,leg,denim);
 part(10197620,2294,4392,cloth,leg,denim);
 part(731920,169,288,cloth,leg,denim);
 part(745816,234,408,cloth,leg,denim);
 part(10389140,2331,4464,cloth,leg,denim);
 part(10583756,2294,4392,cloth,leg,denim);

 // Heads
 part(765112,1127,1900,infectedFace,face,portrait);
 part(10775276,38876,65314,infectedFace,face,portrait);
 part(835120,1487,2292,infectedFace,face,portrait);
 part(13188712,45908,74262,infectedFace,face,portrait);
 part(926200,1067,1852,infectedFace,face,portrait);
 part(16021500,34511,58148,infectedFace,face,portrait);
 part(992800,1127,1900,infectedFace,face,portrait);
 part(18164964,36579,60638,infectedFace,face,portrait);

 // Contacts and special strains
 part(1062808,121,200,"",floor,decal,"ShaderMaterial");
 part(1067880,176,270,infectedHide,rigid,hide);
 part(1077244,40,42,infectedHide,rigid,hide);
 part(1079256,27,12,"",rigid,decal);
 part(1080192,40,42,"",rigid,decal,"MeshBasicMaterial");
 part(1081724,4,2,"",rigid,decal,"ShaderMaterial");
 part(1081864,325,576,infectedHide,rigid,plain);
 part(1099620,943,1760,infectedHide,rigid,plain);
 part(1151672,364,600,infectedHide,rigid,plain);
 part(1171288,1325,2400,infectedHide,rigid,plain);
 return {layout,channels};
}
const table=buildLayout();
export const layout=table.layout,channels=table.channels;

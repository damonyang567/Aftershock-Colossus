// Bind character geometry from the town to the desktop shader for each material.
export function cutFor(i){
 if(i<4)return "Sleeve";
 if(i<18)return [6,7,10,11].includes(i)?"Palm":"Skin";
 if(i<26)return "Torso";
 if(i<34)return "Sleeve";
 if(i<44)return "Denim";
 if(i<52)return "Head";
 if(i===52)return "Floor";
 if(i===57)return "Haze";
 if(i>=53&&i<62)return "Strain";
 return null;
}
export function castBinding(program,shape,layout){
 let src="var attributes:"+program.tag+"Args;\n";
 const constants={instanceColor:"castTint",axisA:"castModel[0]",axisB:"castModel[1]",axisC:"castModel[2]",center:"castModel[3]",toCamera:"vec4f(eye-castModel[3].xyz,0.)"};
 for(const [name,typ] of Object.entries(program.input)){
  const field=name[0].toUpperCase()+name.slice(1);
  let value=constants[name];
  if(shape[name])value="model"+field;
  const row=layout.slots[name];
  if(row){
   value="pose"+field;
   if(row[1]===3&&typ==="vec4f")value="vec4f("+value+",1.)";
   if(row[1]===1&&typ==="vec4f")value="vec4f("+value+",0.,0.,1.)";
  }
  if(!value){
   if(!["drift","bloodCoord","elbowFlex","stride","anchor","yokeX","yokeY","yokeZ"].includes(name))throw Error("Unknown channel "+name);
   value=typ==="f32"?"0.":name==="elbowFlex"?"vec4f(0.,0.,0.,1.)":typ+"(0.)";
  }
  src+="attributes.m"+name+"="+value+";\n";
 }
 return src+"let warped="+program.tag+"Warp(attributes);\n";
}

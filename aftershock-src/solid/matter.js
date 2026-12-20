// Material data shared by the solver, impact audio and surface renderer.
// name, dry colour (sRGB), density (kg/m³), resistance relative to brick,
// shear failure (m/s at one metre), roughness, fuel.
export const matter=[
 ['Air',0,0,0,0,1],
 ['Foundation',0x514d4b,2600,100,20,.91],
 ['Soil',0x584335,1740,.47,2,.95],
 ['Turf',0x637544,350,.33,1.2,.88],
 ['Asphalt',0x434549,2350,1.45,4.8,.84],
 ['Concrete',0xa8a498,2340,1.38,4.4,.83],
 ['Reinforced concrete',0xbeb8a9,2480,2.07,6.4,.74],
 ['Brick',0x954f39,1770,1,3.65,.83],
 ['Timber',0x825436,615,.68,4.5,.69,1],
 ['Oak',0xbb8453,620,.71,4.25,.65,1],
 ['Window glass',0x8cabba,2470,.16,1.1,.041],
 ['Steel',0x38424b,7850,2.65,10.1,.38],
 ['Plaster',0xe8dfca,905,.52,2.4,.9],
 ['Roof tile',0x864738,1810,.67,2.8,.76],
 ['Foliage',0x53603b,24,.21,1.2,.74,1],
 ['Bark',0x57483c,645,.73,6,.82,1],
 ['Aggregate',0x7a7872,2200,.74,3,.98],
 ['Fuel',0xbc2923,900,.31,2,.52,2],
 ['Bulb',0xffe1a9,340,.15,1,.21],
 ['Char',0x302824,334,.25,1.8,.93],
 ['Granite',0x938f88,2680,1.6,5.04,.69],
 ['Paving',0xb5b1a8,2220,1.14,3.6,.85],
 ['Road paint',0xf6f1dd,1170,.6,2,.65],
 ['Yellow paint',0xe6ae41,1130,.6,2,.6],
 ['Copper',0x986339,7220,1.73,9.1,.42],
 ['Buff brick',0xb99972,1710,.97,3.5,.82],
 ['Clinker',0x643b34,1820,1.1,3.76,.8],
 ['Stucco',0xcfbea5,1270,.65,2.6,.84],
 ['Portland stone',0xd9cfba,2330,1.54,4.35,.66],
 ['Cast iron',0x252c30,7300,2.12,7.1,.54],
 ['Oxidized steel',0x72412e,7200,2.28,7.4,.74],
 ['Taxi enamel',0xe6a12c,3100,1.46,6.4,.28],
 ['Signal red',0xb72c27,2200,1.4,5.7,.31],
 ['Blue enamel',0x344f63,2740,1.55,6.1,.25],
 ['Porcelain',0xe8e8dc,2380,1.4,5.8,.32],
 ['Bottle green',0x204b46,2500,1.4,5.8,.39],
 ['Zinc',0x8e9ca2,3520,1.46,5.5,.35],
 ['Rubber',0x222327,1060,.85,4.7,.72,1],
 ['Red canvas',0xc14934,245,.28,1.85,.78,1],
 ['Linen',0xffefd5,215,.28,1.85,.82,1],
 ['Walnut',0x54352a,640,.71,4.25,.66,1],
 ['Painted trim',0xf2ecdd,622,.69,4.3,.66,1],
 ['Ivy',0x314832,19,.22,1.2,.74,1],
 ['Slate',0x424c53,1930,1.14,3.8,.7],
 ['Gravel',0x6f736c,1880,.66,3,.96],
 ['Tile',0xc8b59e,1850,.85,3.1,.49],
 ['Fabric',0x776854,148,.28,1.86,.93,1],
 ['Tinted glass',0x38596a,2450,.18,1.22,.051],
 ['Carpet',0x635454,195,.36,1.98,.99,1],
 ['Drywall',0xded7c8,720,.34,2.3,.91],
 ['Fluorescent',0xd7ecff,420,.19,1.5,.22],
 ['Sandstone',0xbca690,2120,1.08,3.57,.86],
 ['Neon',0xff4326,410,.18,1.5,.37],
 ['Green signal',0x55f29a,380,.14,1.1,.21],
 ['Brushed aluminium',0xb6bbba,2660,1.57,6.1,.32],
 ['Bronze',0xa48554,7250,1.9,7.9,.32],
 ['Black paint',0x1b2328,2720,1.57,6.2,.25],
 ['Paper',0xefe9d9,170,.22,1.2,.86,1],
 ['Hedge',0x798049,27,.19,1,.87,1],
 ['Moss',0x536340,85,.22,1.7,.98],
 ['Sunshade',0x254439,210,.33,1.8,.92,1],
 ['Insulation',0xbfb7a2,78,.17,1.8,.9,1],
 ['Turquoise',0x52cec2,530,.22,1.84,.35],
 ['Ochre paint',0xc08f55,1920,.91,3.2,.72]
];
export const transparent=m=>m===10||m===47;
export const plant=m=>m===14||m===42||m===58;
export const density=matter.map(a=>a[2]);
export const hardness=matter.map(a=>a[3]);
// Relative yield of suspended fines. Bending sheet metal, wet fuel,
// fabric and unbroken glass displace air but cannot generate stone dust.
export const fines=new Float32Array(64);
for(const i of [1,2,5,6,7,13,16,20,21,25,26,28,43,44,45,51])fines[i]=1;
for(const i of [12,27,49])fines[i]=1.55;
for(const i of [4,8,9,15,19,34,40,41,61])fines[i]=.19;
export const failure=matter.map(a=>a[4]);
export const combustible=matter.map(a=>a[6]||0);
export function hash(x,y,z){
 let a=Math.imul(x,1597334677)^Math.imul(y,3812015801)^Math.imul(z,2798796415);
 a=Math.imul(a^(a>>>16),2246822519);a=Math.imul(a^(a>>>13),3266489917);
 return ((a^(a>>>16))>>>0)/4294967296;
}
export function sequence(seed){
 let n=seed|0;return ()=>{n=(Math.imul(n,1664525)+1013904223)|0;return (n>>>0)/4294967296;};
}
export const limit=(n,min,max)=>Math.min(max,Math.max(min,n));
export const length=(x,y,z)=>Math.sqrt(x*x+y*y+z*z);

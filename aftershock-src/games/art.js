// Shared menu and HUD art. Each strip is one request, including the
// highlighted variants, so switching tools never loads a new picture.
export const logo="cdn/value.a3ca1d8364908401c507857ea19d2129315dcbd3b4dc145b923490e69820c812.webp";
export const panorama={
 2:"cdn/value.e1735d4a2253aa4aa431690a5ff98c2e68f2b9947226a31da626b1a51a0f1b4b.webp",
 4:"cdn/value.7ab2097610543d838f75d0b1dc9b3e9d6f06b63c08c4dcda246d0ef586ce12df.webp",
 5:"cdn/value.6ff316e211e0b987e7570ab0d95cd25b09296ce0113a1750e3a4916fa11077f2.webp"
};
const marks="cdn/value.df34302e998c2f165337dca7065ca9a58725a587aa60b4240e4b5a8774e6c85d.png";
const lettering="cdn/value.55f2aa519ee8e690248f0974739cefc89d62616b2608d978e67010aea255a16d.png";
const gear="cdn/value.dad0ab4487464c6e123174e3fae6db28eb165cc272e2f727e3ad47dbcb58965b.png";
const icons=['help','box','burst','skull','right','check','person','people','yt','mail','db','external','timer','hamb','grid','mouse','close','home','play','target'];
const words=['meridian','riptide','capsize','demolition','zombies','weapons','how','paused','menu','meridianOn','riptideOn','capsizeOn','demolitionOn','zombiesOn','play','coop','fire','joining'];
const widths=[311,255,268,392,276,620,437,251,180,311,255,268,392,276,604,373,138,319];
export const hide='display:none;pointer-events:none;',flex='display:flex;align-items:center;',center=flex+'justify-content:center;';
export const press='pointer-events:auto;cursor:pointer;',ink='#0a111a',paper='#fffaf0',accent='#ff623d';
export const plate='background:linear-gradient(145deg,#242423eb,#0c0d0df5 85%);border:1px solid #ffffff35;box-shadow:0 6px 20px #03091247;border-radius:3px;';
export const clamp=(a,b,n)=>Math.min(b,Math.max(a,n));
export const box=(style=hide,children=[])=>spawn({style,children});
export const label=(text,style=hide)=>spawn({text,style});
export const button=(children=[],style=hide)=>spawn({style,children,press:{}});
function strip(file,i,n,w,h,scale=100){
 return 'pointer-events:none;flex:none;width:'+w+'px;height:'+h+'px;background:url("'+file+'") 50% '+(i*100/(n-1)).toFixed(5)+'% / '+scale+'% '+(n*100)+'% no-repeat;';
}
// 0 = ivory, 1 = vermilion, 2 = ink.
export function icon(name,px,tint=0){
 const k=icons.indexOf(name)+tint*icons.length;
 return strip(marks,k,icons.length*3,px,px);
}
export function weapon(id,px,tint=0){
 return strip(gear,id+16*tint,48,px,px*.4);
}
export function word(name,px){
 const i=words.indexOf(name),w=widths[i]+24;
 return strip(lettering,i,words.length,w*px/87,106*px/87,73000/w);
}
export function brand(px){
 return 'pointer-events:none;flex:none;width:'+px+'px;height:'+(px*.156)+'px;background:url("'+logo+'") 50% 50% / 100% auto no-repeat;filter:drop-shadow(0 5px 7px #04020095);';
}

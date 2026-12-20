// Outbreak, opening.js and readout.js. Print a fresh sheet only on a
// round change. The brush has its own seed and never advances the room RNG.
export const slamAt=.2,beat=.28,stringsAt=slamAt+4*beat;
const unit=x=>x>0?Math.min(1,x):0;
const chalkTally=['','I','II','III','IV','V'];
const roundNumber=n=>Number.isFinite(+n)?Math.max(1,Math.floor(+n)):1;
// Chalk tallies for the opening five rounds, numerals thereafter.
export function roundTallyLabel(n){
  const r=roundNumber(n);
  return r<=5?chalkTally[r]:String(r);
}
// Let the white-gold of a new round bleed back to crimson.
export function roundTransitionColor(age,reduced){
  if(reduced||!(age>=0)||age>=1.8)return {color:'#d91b24',glow:'0 0 10px #9e0b14cc,0 2px 5px #090305'};
  if(age<.32){
    const k=age/.32;
    return {color:'#fff8dc',glow:'0 0 '+Math.round(18-4*k)+'px #ffe094ee,0 0 8px #ff5238cc,0 2px 5px #090305'};
  }
  const t=unit((age-.32)/1.48);
  const r=Math.round(255+(217-255)*t);
  const g=Math.round(248+(27-248)*(t**0.72));
  const b=Math.round(220+(36-220)*(t**0.62));
  const hex='#'+((1<<24)|(r<<16)|(g<<8)|b).toString(16).slice(1);
  const glowPx=Math.round(16-6*t);
  return {color:hex,glow:'0 0 '+glowPx+'px '+(t<.45?'#ff6838d8':'#b30e18d8')+',0 2px 5px #090305'};
}
// Only the number moves. Keep the menu and the countdown anchored.
export function roundPulse(age,reduced){
  if(reduced||!(age>=0&&age<.42))return '';
  const k=1-age/.42;
  return 'transform:translateY('+(-5*k*k)+'px) scale('+(1+.24*k*k)+');';
}
// Both the small dial and expanded chart must show the same second even
// after a long match or a float32 checkpoint restoration.
export function breakSeconds(next,now){
  const ticks=Math.round(next*20)-Math.round(now*20);
  return Number.isFinite(ticks)?Math.max(0,Math.ceil(ticks/20)):0;
}
function brush(c,x,y,u,v,width,seed){
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const dx=u-x,dy=v-y,length=Math.hypot(dx,dy),a=-dy/length,b=dx/length;
  for(let i=0;i<46;i++){
    const edge=i/45-.5,offset=edge*width,drag=.74+.28*rand()+.12*(1-2*Math.abs(edge));
    const start=rand()*.095+edge*.09,bend=(rand()-.56)*width*.22;
    c.strokeStyle=i%7===0?'#f7e6d4':i%4===0?'#8a0d14':'#d11924';
    c.lineWidth=(.02+rand()*.068)*width;
    c.globalAlpha=Math.abs(edge)>.43?.52:.87;
    c.beginPath();
    c.moveTo(x+offset*a+start*dx,y+offset*b+start*dy);
    c.quadraticCurveTo(x+dx*.32+(offset+bend)*a,y+dy*.32+(offset+bend)*b,
      x+drag*dx+offset*a*.57,y+drag*dy+offset*b*.57);
    c.stroke();
  }
  c.globalAlpha=1;
}
// The clear uses the same sheet as the opening. Set the two pieces
// independently so the punched-out word stays wide at triple digits.
function clearPrint(c,title){
  c.save();
  c.transform(1,0,-.14,1,16,0);
  c.textAlign='center';c.font='1000 182px Arial, sans-serif';
  c.save();
  c.translate(369,171);c.scale(506/(c.measureText(title).width||1),1);
  c.fillStyle=c.strokeStyle='#fff5dc';c.lineWidth=7;
  c.strokeText(title,0,0);c.fillText(title,0,0);
  c.restore();
  c.fillStyle='#92ffda';
  c.fillRect(644,26,395,161);
  c.fillRect(1050,26,19,161);c.fillRect(1080,26,8,161);
  c.fillRect(80,40,14,132);c.fillRect(60,40,7,132);
  c.translate(841,161);c.scale(353/(c.measureText('CLEAR').width||1),.86);
  c.fillStyle=c.strokeStyle='#0b201e';c.lineWidth=7;
  c.strokeText('CLEAR',0,0);c.fillText('CLEAR',0,0);
  c.restore();
}
export function banner(canvas,n,clear,c=canvas.getContext('2d')){
  const title='ROUND '+roundTallyLabel(n);
  c.clearRect(0,0,1160,240);
  if(clear)clearPrint(c,title);
  else{
    c.save();
    c.translate(580,168);c.transform(1,0,-.09,1,0,0);
    c.font='1000 198px Arial, sans-serif';c.textAlign='center';
    c.scale(Math.min(1.08,775/(c.measureText(title).width||1)),1);
    c.fillStyle=c.strokeStyle='#ffd6c9';c.lineWidth=5;
    c.strokeText(title,0,0);c.fillText(title,0,0);
    c.restore();
  }
  c.save();
  c.globalCompositeOperation='destination-out';
  for(let i=0;i<(clear?1120:2200);i++){
    const x=clear?60+(i*399.487)%1040:175+(i*399.487)%815,y=18+(i*28.731)%160;
    c.globalAlpha=.29+(i%8)*.08;
    c.fillRect(x,y,i%73===0?17:1+i%3,1+i%2);
  }
  c.restore();
  brush(c,clear?100:166,215,clear?707:948,194,clear?19:15,n+17);
  brush(c,409,225,751,211,5,n+71);
  if(clear)return;
  for(const sign of [-1,1]){
    const x=580+sign*435;
    brush(c,x,109,x+sign*103,109,6,n+21);
    brush(c,x,127,x+sign*54,127,3,n+55);
  }
}
export function openingPrint(canvas,c=canvas.getContext('2d')){
  c.clearRect(0,0,1160,240);
  c.save();
  c.transform(1,0,-.12,1,15,0);
  c.save();
  c.translate(164,156);
  c.font='1000 159px Arial, sans-serif';
  c.scale(512/(c.measureText('ROUND').width||1),1);
  c.fillStyle=c.strokeStyle='#fff2d7';c.lineWidth=6;
  c.strokeText('ROUND',0,0);c.fillText('ROUND',0,0);
  c.restore();
  function cut(points){
    c.moveTo(points[0],points[1]);
    for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
    c.closePath();
  }
  c.beginPath();
  cut([707,44,739,12,837,12,864,39,864,192,834,222,736,222,707,193]);
  cut([761,65,771,55,801,55,810,64,810,169,800,179,770,179,761,170]);
  cut([887,51,939,12,992,12,992,222,932,222,932,78,887,108]);
  c.fillStyle='#ff783e';c.fill('evenodd');
  c.save();c.clip('evenodd');
  c.fillStyle='#ffbe70';c.fillRect(702,12,300,6);
  c.fillStyle='#e44824';c.rotate(-.058);c.fillRect(680,226,330,65);
  c.restore();
  brush(c,124,198,689,182,19,116);
  brush(c,319,212,618,200,5,12);
  // Break up the solid ink and kick a few chips out past either edge.
  c.globalCompositeOperation='destination-out';
  let seed=4213;
  const grain=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  for(let i=0;i<940;i++){
    c.globalAlpha=.22+.64*grain();
    c.fillRect(154+grain()*850,12+grain()*212,i%41?1+grain()*3:14,1+grain()*1.6);
  }
  c.restore();
  for(const s of [-1,1]){
    const x=s<0?133:1020;
    brush(c,x,101,x+96*s,98,7,83);
    brush(c,x,118,x+51*s,116,3,17);
  }
}
export const titleEnd=stringsAt+.4;
export function slamTitle(sting,caption,age,reduced){
  if(!Number.isFinite(age))age=titleEnd;
  const leave=unit((age-stringsAt)/.4),fall=unit(age/slamAt);
  const hit=Math.max(0,age-slamAt);
  const kick=Math.cos(hit*27)*Math.exp(-hit*13)*fall**6;
  const zoom=1+.52*(1-fall**2)-.15*leave**3+.025*age;
  sting.style.opacity=unit(.15+fall*1.5)*(1-leave**3);
  sting.style.transform=reduced?'translate(-50%,-50%)':
    'translate(-50%,'+(-50-13*(1-fall)+5*kick-12*leave**3)+'%) scale('+(zoom+.04*kick)+','+(zoom-.12*kick)+')';
  caption.style.opacity=unit((age-slamAt-.06)*6)*(1-leave);
}
// Leave the first beat to the last hit. The clear lands on the
// second note of the existing chord (160 ms), then holds still.
export function clearTitle(sting,caption,age,reduced,delay=0){
  const at=age-delay,fall=unit(at/.16),leave=unit((age-1.94)/.46);
  const drop=(1-fall)**2,press=unit(1-Math.abs(at-.16)/.1);
  sting.style.opacity=(reduced?1:unit(fall*1.6))*(1-leave*leave);
  sting.style.transform=reduced?'translate(-50%,-50%)':
    'translate(-50%,'+(-50-14*drop+3*press-7*leave*leave)+'%) scale('+
    (1+.18*drop+.035*press)+','+(1+.18*drop-.11*press)+')';
  caption.style.opacity=reduced?1:unit((at-.18)*5);
}
function desktopLayer(w,h,frequent=false){
  try{
    const image=new OffscreenCanvas(w,h);
    const pen=frequent?image.getContext("2d",{willReadFrequently:true}):image.getContext("2d");
    return pen&&!pen.isContextLost?.()?{image,pen}:null;
  }catch{return null}
}
export function tally(n) {
  const count = Math.min(60, roundNumber(n)), rows = Math.ceil(count / 15), cols = Math.ceil(count / rows / 5);
  const width = rows === 1 && count % 5 ? (cols - 1) * 64 + 18 + count % 5 * 13 : cols * 64;
  const sheet=desktopLayer(width*3,rows*222);
  if(!sheet)return null;
  const c=sheet.pen;
  c.scale(3, 3);
  for (let i = 0; i < count; i++) {
    const group = Math.floor(i / 5), x = group % cols * 64, y = Math.floor(group / cols) * 74, j = i % 5;
    if (j === 4) brush(c, x + 4, y + 55, x + 57, y + 16, 8, i + 73);
    else {
      const k = x + 18 + j * 12;
      brush(c, k, y + 5 + i * 7 % 8, k - 11 + i * 5 % 6, y + 61 - i * 5 % 7, j === 0 ? 10 : 8.5, i * 431 + 25);
    }
  }
  return sheet.image;
}
export const paths=[
 '<path d="M9 9 2 5l1 6-2 6 7-1m15 7 7 4-1-6 2-6-7 1"/><g transform="rotate(-32 16 16)"><rect x="7" y="7" width="18" height="18" rx="5"/><path d="M14 10h4v4h4v4h-4v4h-4v-4h-4v-4h4z" fill="#18201f"/></g>',
 '<g fill="none" stroke="currentColor" stroke-width="2.4"><path d="m16 2 5 5-5 5-5-5zm0 18 5 5-5 5-5-5zM2 16l5-5 5 5-5 5zm18 0 5-5 5 5-5 5z"/><path d="M14 16h4m-2-2v4" stroke-width="4"/></g>',
 '<path d="M18 1h8l4 5-2 1-4-3h-6zM12 8l4-5 6 5-2 4zm-5 3 4-2 10 5v4l-4 7-5 3-8-4-1-5zM12 12l-3 5 3 2 3-5z" fill-rule="evenodd"/><path d="m23 19 6-3m-7 8 7 2m-11 1 2 4" stroke="currentColor" stroke-width="2"/>',
 '<path d="m2 25 10-10-1-6 3-3 12 12-3 3-6-1-10 10zM17 5l5-4 1 5zm8 10 6-5-1 7zm-3-6 7-7-3 10z"/>'
];
export const colors=["#ff9181","#85ede9","#ffca73","#fff8ce"];

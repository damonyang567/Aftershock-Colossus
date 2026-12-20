// The input mode can change when a keyboard is attached. A phone still
// needs the same view and room model while it waits for the next touch.
// Only real touches can press a thumb control.
export function touchPointer(){
  if(typeof pointer!=='undefined'&&pointer?.touch)return true;
  if(typeof pointers!=='undefined'&&pointers){
    for(let i=0;i<pointers.length;i++)if(pointers[i]?.touch)return true;
  }
  return false;
}
// A notch or rail normally identifies a phone before the first input.
// On an unobstructed screen remember a real touch across empty samples or
// a paired keyboard. A small desktop window alone is never evidence.
let touchedEdge=0,touchedShort=0;
// On a compact launch Spawn can reserve its whole side rail even
// before the player touches it. The same rail occurs on desktops.
// Use it only for a provisional choice until input settles the issue.
function sideMargin(w,safe){
 if(!safe)return false;
 const left=safe.x??safe[0]??0,right=w-left-(safe.width??safe[2]??w);
 const gap=Math.max(left,right);
 return gap>=12&&gap<=Math.min(112,w*.24)&&Math.min(left,right)>=-1;
}
// A new canvas can briefly report an incomplete size between real views.
export function measuredView(w,h){
 return Number.isFinite(w)&&Number.isFinite(h)&&w>1&&h>1;
}
export function phoneLayout(){
  const touch=touchPointer();
  if(typeof canvas==='undefined'||!canvas)return touch;
  const w=canvas.width,h=canvas.height,safe=canvas.safeArea,cuts=canvas.cutouts;
  if(!measuredView(w,h))return touch||!!touchedEdge;
  const wide=w>h&&h<=480&&w<=1024,tall=w<=480&&h>=1.35*w;
  const edge=wide?w:tall&&h<=1024?h:0,short=Math.min(w,h);
  // A browser toolbar can change the long edge in portrait. Keep the
  // compact wardrobe across that resize or a rotation, but release it
  // on a move to a different display. Never synthesise a touch press.
  if(!edge||edge!==touchedEdge&&short!==touchedShort)touchedEdge=touchedShort=0;
  const stable=!cuts?.length||sideMargin(w,safe);
  if(touch&&edge&&stable){touchedEdge=edge;touchedShort=short;}
  if(touch||touchedEdge&&stable)return true;
  if(!safe)return false;
  const left=safe.x??safe[0],right=left+(safe.width??safe[2]);
  const bottom=(safe.y??safe[1])+(safe.height??safe[3]);
  // In landscape a notch and home indicator can consume the edges even
  // when the side rail is already outside the safe area. A desktop rail
  // alone has neither the opposite inset nor the bottom inset.
  if(wide&&left>12&&w-right>12&&h-bottom>=8)return true;
  // In portrait the editor's middle rail can overlap the narrow title
  // before the first tap. Landscape controls must never open underneath.
  if(!cuts?.length||!wide&&!tall)return false;
  for(let i=0;i<cuts.length;i++){
    const c=cuts[i];if(!c)continue;
    const x=c.x??c[0],width=c.width??c[2],height=c.height??c[3];
    if(!(width>0&&width<w*.22&&height>=(tall?Math.min(300,h*.5):h*.8)))continue;
    if(x<=12&&x+width>left+12||x+width>=w-12&&x<right-12)return true;
  }
  return false;
}

export function compactStreet(){return phoneLayout()}

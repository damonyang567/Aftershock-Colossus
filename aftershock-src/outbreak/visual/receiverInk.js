// The original milk-glass sign and Line 4 display. Reserve one pixel
// until the receiver actually comes into view, then repaint on changes.
function image(){
 if(typeof OffscreenCanvas!=='function')return null;
 // A transient allocation failure may clear immediately. Spawn binds
 // these sources on import, so never replace them during a frame.
 for(let i=0;i<2;i++)try{return new OffscreenCanvas(1,1);}catch{}
 return null;
}
export const legend=image(),dial=image();
let previous,c,ctx;
export function receiverInk(echoes,flash,recording,display,paw=false,offline=paw){
 if(!legend||!dial)return false;
 const key=paw?'paw':offline?'offline':display?.sign||(echoes+4*(+flash)+8*(+recording));
 try{
  if(previous===key&&ctx&&c&&!c.isContextLost?.()&&!ctx.isContextLost?.())return true;
  c=legend.getContext('2d');ctx=dial.getContext('2d');
  if(!c||!ctx||c.isContextLost?.()||ctx.isContextLost?.()){previous=null;return;}
  if(legend.width!==864||legend.height!==244){legend.width=864;legend.height=244;}
  if(dial.width!==512||dial.height!==246){dial.width=512;dial.height=246;}
  const q={echoes,powered:!offline,calls:display},calls=!!display,east=true;
  const line=offline?'OFFLINE':display?.sign||(echoes===3?'COPIED':flash?'JUMP':'LINE 4');
  const label=offline?'LINE 4':display?'COLLECT':echoes===3?'LINE 4':recording?'ON AIR':'ANSWER';
    c.fillStyle=q.powered?'#b5e4d1':'#f6c16b';c.fillRect(0,0,864,244);
    // The rolled gasket casts a short shadow on the ribbed milk glass.
    c.fillStyle='#302419';
    for(let j=0;j<22;j++){
      c.globalAlpha=.18*(1-j/22);
      c.fillRect(0,j,864,1);
      c.fillRect(0,243-j,864,1);
    }
    c.globalAlpha=.09;
    for(let j=0;j<864;j+=6)c.fillRect(j,0,1,244);
    c.globalAlpha=1;
    c.fillStyle='#182426';
    c.textAlign='center';c.font='900 204px Arial, sans-serif';
    c.fillText(label,432,195,803);
    if(paw){
      const tau=2*Math.PI;
      // The power is still out. A little paper paw is stuck to the dial.
      ctx.fillStyle='#ffebbb';ctx.fillRect(0,0,512,246);
      ctx.fillStyle='#8f4223';
      for(const [x,y,r] of [[171,89,23],[222,51,26],[290,51,26],[341,89,23],
          [256,122,42],[222,143,31],[290,143,31]]){
        ctx.beginPath();ctx.arc(x,y,r,0,tau);ctx.fill();
      }
      ctx.textAlign='center';ctx.font='bold 45px monospace';ctx.fillText('OFFLINE',256,224);
    }else{
      ctx.fillStyle=flash?'#dbfff5':'#0a1d23';ctx.fillRect(0,0,512,246);
      ctx.fillStyle=flash?'#0a1d23':q.powered?'#94ffe1':'#ffcd78';ctx.textAlign='center';
      ctx.font='bold 36px monospace';ctx.fillText(calls?'C O L L E C T   C A L L':east?'L A S T   C A L L':'M A I N   S U P P L Y',256,45);
      ctx.font='900 125px Arial, sans-serif';ctx.fillText(line,256,170,466);
      for(let i=0;i<3;i++){
        ctx.globalAlpha=(calls?(q.calls.left||3)>i:!east||q.echoes>i||flash)?1:.22;
        ctx.fillRect(32+154*i,201,138,16);
      }
      ctx.globalAlpha=1;
    }
  previous=key;return true;
 }catch(e){
  previous=null;
  if(!['InvalidStateError','RangeError','OperationError','UnknownError','AbortError','QuotaExceededError'].includes(e?.name))throw e;
 }
}

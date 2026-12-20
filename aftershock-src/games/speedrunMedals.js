// Fastest first. Gold, silver and bronze match the podium in speedrun.js.
function targets(platinum,gold,silver,bronze){
 return Object.freeze([
  Object.freeze({tier:'platinum',label:'PLATINUM',color:'#80f4ff',ms:platinum}),
  Object.freeze({tier:'gold',label:'GOLD',color:'#ffbf58',ms:gold}),
  Object.freeze({tier:'silver',label:'SILVER',color:'#dce6f2',ms:silver}),
  Object.freeze({tier:'bronze',label:'BRONZE',color:'#e3a978',ms:bronze})
 ]);
}

// Inclusive finish times in ms. The 60 Hz benchmarks below use scripted
// aim points. The targets leave room for players to move and line up shots.
export const MEDALS=Object.freeze({
 2:   targets(  6000, 20000, 60000,150000), // Meridian · citywide charges ~3.7s
 4:   targets( 40000, 60000,100000,180000), // Riptide · 16 targeted demolitions ~27s
 5:   targets( 20000, 30000, 45000, 75000), // Capsize · Sink + hull hits ~16s, Sink alone ~36s
 101: targets(105000,150000,240000,360000)  // Sweet Hollow · column charges + cleanup strikes ~75s
});

// Normally the stopwatch truncates to hundredths. Reserve an exact cutoff
// for an actual tie: 6001 ms must not look like a 6.00 Platinum finish.
// This is for display only. Awards and saved times retain every millisecond.
export function clockMs(map,ms){
 const shown=Math.floor(ms/10)*10;
 const medals=MEDALS[map];
 if(ms>shown&&Array.isArray(medals)&&medals.some(m=>m.ms===shown))return shown+10;
 return shown;
}

const unranked=Object.freeze({tier:null,label:'',color:'',nextTier:null,nextMs:0,toNextMs:0});

// tier is the award for finishing now. nextTier takes over once the clock
// passes nextMs, so a tie still earns the faster medal with zero time left.
// Bronze counts down to no medal. For a cumulative split, pass goalProgress(demo)
// as the third argument to use the same fraction of par as the HUD's PB pace.
export function medalFor(map,timeMs,progress=1){
 const medals=MEDALS[map];
 if(!Array.isArray(medals)||!Number.isFinite(timeMs)||timeMs<0||
    !Number.isFinite(progress)||progress<=0||progress>1)return unranked;
 for(let i=0;i<medals.length;i++){
  const {tier,label,color,ms}=medals[i];
  const nextMs=Math.round(ms*progress);
  if(timeMs<=nextMs){
   return {tier,label,color,nextTier:medals[i+1]?.tier??null,nextMs,toNextMs:nextMs-timeMs};
  }
 }
 return unranked;
}

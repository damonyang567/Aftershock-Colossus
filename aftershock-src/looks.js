import {pipeline as street} from './cityView.js';
import {paint} from './cityPaint.js';
import {pipeline as stone} from './citySketch.js';
import {pipeline as tower} from './sketchTower.js';
import {pipeline as paving} from './sketchPaving.js';
import {pipeline as coach} from './sketchCoach.js';
import {pipeline as fitting} from './sketchFitting.js';
import {pipeline as print} from './sketchPrint.js';
import {pipeline as loose} from './looseView.js';
import {pipeline as headset} from './headsetCity.js';
import {xr} from './games/headset.js';
import {streetBudget} from './games/vrDetail.js';
import {state as s} from './state.js';
import {afloat} from './games/scenery.js';
import {zombies} from './outbreak/enter.js';
// The program of the finished street is by far the longest to make,
// many seconds of work on some phones. A person plays in its sketch
// till then: the same city in the light of the mirrors. The browser is
// asked for the finished look once the sketch is on the screen, and it
// takes over when its program is ready.
const sketch={citySketch:stone,sketchTower:tower,sketchPaving:paving,sketchCoach:coach,sketchFitting:fitting,sketchPrint:print};
const view=spawn({...Object.fromEntries(Object.keys(sketch).map(k=>[k,true])),at:[1,0,9,0]});
const budget=streetBudget();
if(typeof on==='function')on('frame',(_,dt)=>{
 budget.sample(xr.active,s.ready&&!s.loading&&!s.entering&&!s.syncing&&!s.hidden&&!s.lobby?.menu,dt,detail);
 // Size the volumes before the first blast, even if the room is still loading.
 // Keep this independent of when the lighter city program is ready.
 if(!xr.active)s.vrSmallVolumes=false;
 else if(budget.light||detail>0&&detail<.69)s.vrSmallVolumes=true;
});
// A page that draws no frames of its own, as a play's, makes nothing and
// has nothing to wait for.
// A room switch can begin before the headset exits. When the six
// sketches are asleep, the live headset draw supplies their proof.
const streetReady=()=>s.vrStreet&&view.headsetCity&&headset.ran||Object.values(sketch).every(p=>p.ran);
export const sketched=()=>canvas.drawn!==false&&afloat(s.game)&&(!s.zombies||!!zombies())&&(!canvas.making||!!(s.found&&streetReady()&&loose.ran));
export function finish(){
 const light=canvas.drawn!==false&&xr.active&&(s.game===2||s.game===4||s.game>=100)&&budget.light;
 if(light){
  if(!view.headsetCity)view.headsetCity=true;
  // Keep the last working path until the new program has actually drawn.
  if(!headset.ran)return;
  if(!s.vrStreet){
   s.vrStreet=true;s.streetPainted=false;
   if(view.cityView)view.cityView=false;
   for(const k in sketch)view[k]=false;
  }
  return;
 }
 if(view.headsetCity){
  view.headsetCity=false;
  if(s.vrStreet){
   s.vrStreet=false;
   for(const k in sketch)view[k]=true;
  }
 }
 // A phone stays in the sketch: an iPhone that made the five programs of
 // the finish before lost its GPU, and then its page.
 if(pointer.touch)return;
 if(!view.cityView){view.cityView=true;paint.ask();return;}
 const rough=!(paint.ran&&street.ran);
 s.streetPainted=!rough;
 if(view.citySketch!==rough)for(const k in sketch)view[k]=rough;
}

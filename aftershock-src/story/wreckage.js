// The hotel's corner can collapse after the entrance shot. A sign leaving
// the standing grid alone proves nothing: its six bolts may still hold.
// Track the red enamel behind the top, middle and bottom letters in the
// same confirmed poses as the moving collision shapes (solid/marquee.js).
import {decodeRun,U} from '../solid/runs.js';

const x=6.2,z=-7.075,heights=[14.125,15.85,18.75];
const moving=1000000;

export function observeWreckage(s,q,data){
 if(s.game!==2||q.mission?.id!==1||q.obj?.kind!=='hit'||
    !q.impacts?.length||q.epoch!==data.resetTick||!data.transforms||!s.parts)return;
 const survey=q.hotelSurvey;
 if(survey&&survey.epoch===q.epoch&&data.stats?.removed>survey.removed&&Number.isFinite(data.stats.tick)){
  survey.tick=data.stats.tick;
  // A quiet map, a replay or an incomplete collision grid isn't a breach.
  if(survey.door!=null&&!survey.doorCut||survey.sign!=null&&!survey.signCut)for(const p of data.patches||[]){
   if(p.id===survey.door)survey.doorCut=true;
   if(p.id===survey.sign)survey.signCut=true;
  }
 }
 // Until the original sign is cut there is no loose enamel to look up.
 if(q.hotelDown||survey?.sign!=null&&!survey.signCut)return;
 const marks=q.hotelMarks??=[null,null,null];
 // A fresh cut replaces the shape, even when it reuses the body number.
 // Find the new owner of each sample by its original material coordinates.
 for(let i=0;i<3;i++)if(marks[i]&&s.parts.get(marks[i].id)!==marks[i])marks[i]=null;
 if(marks.includes(null))for(const patch of data.patches||[]){
  const id=patch.id-moving,raw=patch.data;
  if(id<=0||!raw)continue;
  for(let j=0;j<raw.length;j+=4){
   if((raw[j+3]&127)!==32)continue;
   const a=decodeRun(raw,j);
   if(x*U<a[0]||x*U>=a[3]||z*U<a[2]||z*U>=a[5])continue;
   const part=s.parts.get(id);
   if(part?.raw!==raw)continue;
   for(let i=0;i<3;i++)if(heights[i]*U>=a[1]&&heights[i]*U<a[4])marks[i]=part;
  }
 }
 const f=data.transforms;
 for(let i=0;i<3;i++){
  if(!marks[i])return;
  const k=marks[i].id*16,y=heights[i];
  if(f[k+15]!==1)return;
  const now=f[k+1]*x+f[k+5]*y+f[k+9]*z+f[k+13];
  // Require the whole face to fall at least one letter pitch. A swinging
  // bottom edge, one torn scrap or a blank pose cannot finish the job.
  if(!Number.isFinite(now)||now>y-1.25)return;
 }
 q.hotelDown=true;q.hotelMarks=null;
}

// The revolving door's middle is open at spawn. Look for a NEW opening
// through a wing or its stone jamb, not a shot through that original gap.
// [x, z, material] inside the brass stiles, glass, reveal and stone post.
const doorways=[
 [[-.825,-7.52,55],[-1.225,-8.42,55],[-1.5,-8.46,10]],
 [[.625,-7.52,55],[1.025,-8.42,55],[1.3,-8.46,10]],
 [[-1.5,-8.46,10],[-1.86,-8.4,28],[-2.2,-8.4,6]],
 [[1.3,-8.46,10],[1.65,-8.4,28],[2,-8.4,6]]
];
const doorwayY=[.55,1.25,2.05];
const mount=[[6.05,-8.4,6],[6.2,z,32],[6.35,-8.4,6]],mountY=[13.71,16.41,19.11];

export function surveyHotel(s,q,grid,aim){
 if(s.game!==2||q.mission?.id!==1||q.hotelSurvey||q.shots||q.impacts?.length||
    typeof grid?.at!=='function'||typeof aim!=='function'||!Number.isFinite(s.stats?.removed))return;
 const range=s.status?.hotelRange;
 if(!range||!Number.isFinite(q.epoch))return;
 function owner(u,y,v,m){
  const p=grid.at(u,y,v),id=p?.owner?.id??p?.owner;
  return p?.a?.[6]===m&&id>=range[0]&&id<range[1]?id:null;
 }
 function intact(columns,rows){
  for(const [u,v,m] of columns)for(const y of rows)if(owner(u,y,v,m)==null)return false;
  return true;
 }
 // Partial loads can certify only the sections actually witnessed intact.
 const wings=doorways.filter(cols=>intact(cols,doorwayY));
 const first=wings[0]?.[0],door=first?owner(first[0],1.25,first[1],first[2]):null;
 const sign=intact(mount,mountY)?owner(x,15.85,z,32):null;
 if(door==null&&sign==null)return;
 q.hotelSurvey={grid,aim,door,sign,wings,epoch:q.epoch,removed:s.stats.removed,tick:-1,nextDoor:0,nextSign:0};
}

// Called after the frame is presented. The standing checks usually end
// at the first sample. Only then trace through live debris and rubble.
function empty(h,columns,rows){
 if(h.grid.parts?.size===0)return false;
 for(const [u,v] of columns)for(const y of rows)if(h.grid.at(u,y,v)!==null)return false;
 return true;
}
function clearPath(h,columns,rows,front,depth){
 for(const [u] of columns)for(const y of rows)if(h.aim(u,y,front,0,0,-1,depth)!==null)return false;
 return true;
}
export function entranceOpen(q,o){
 const h=q.hotelSurvey;
 if(!h||h.epoch!==q.epoch||!h.doorCut||q.mission?.id!==1||o.kind!=='hit'||
    o.at[0]!==2||o.at[1]!==2.3||o.at[2]!==-8.09)return false;
 if(h.open)return true;
 if(h.tick<h.nextDoor)return false;
 h.nextDoor=h.tick+5;
 for(const cols of h.wings)if(empty(h,cols,doorwayY)&&clearPath(h,cols,doorwayY,-7.2,1.65)){
  h.open=true;return true;
 }
 return false;
}
export function signDown(q,o){
 if(q.mission?.id!==1||o.kind!=='hit'||o.at[0]!==x||o.at[1]!==heights[1]||o.at[2]!==-7.05)return false;
 if(q.hotelDown)return true;
 // A pulverized panel may have no surviving enamel to follow. Require
 // all three pairs of sockets and the old target to be physically empty.
 const h=q.hotelSurvey;
 if(!h||h.epoch!==q.epoch||!h.signCut||h.tick<h.nextSign||q.hotelMarks?.every(Boolean))return false;
 h.nextSign=h.tick+5;
 if(!empty(h,mount,mountY)||!clearPath(h,mount,mountY,-6.35,2.55)||h.aim(x,15.85,-6.35,0,0,-1,2.55)!==null)return false;
 q.hotelMarks=null;q.hotelDown=true;return true;
}

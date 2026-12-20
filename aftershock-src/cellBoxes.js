import {spanNews} from './stage.js';
import {spanLimit} from './spans.js';
// The box of each cell of 32 rows of the city's two tables, made again when
// a row of it was written. The eye's lists (coverage.js) and the sun's
// (sunMaps.js) both leave out whole cells by it. It is made ahead of either
// and reads nothing of theirs: the browser's order of the passes follows who
// reads what, and a circle of them would be cut open in the middle of a list.
export const cell=32,limit=spanLimit;
const stale=new Uint32Array(limit/cell),due=new Uint32Array(limit/cell),done=new Uint32Array(1);
// Each entry keeps its complete cell address in the low three bytes.
// The high byte tracks eight pending cells, independent of queue order,
// so a late GPU readback cannot retire a newer edit to a high cell.
let fresh=0,turn=0,asked=false,changed=0;
function queueCell(i,c){stale[i]=(stale[i]&0xff000000)|c;}
function togglePending(c){
 const word=c>>>3;
 stale[word]^=0x1000000<<(c&7);
 changed=Math.max(changed,word+1);
}
export const buffers={staleCells:stale,cellBox:()=>limit/cell*32,boxesDone:done};
// The cells with a row that was written. Steps and drawn frames are not
// one for one, so a cell is handed in until the GPU says that it has made
// the boxes of this list: the list has a number, and the GPU writes down
// the number it has done.
function renew(base){
 const news=spanNews();
 if(!news.length)return;
 turn++;
 for(let i=0;i<news.length;i+=2){
  const shift=news[i]<2**24?0:base-2**24;
  for(let c=(news[i]+shift)>>>5,end=(news[i+1]+shift+cell-1)>>>5;c<end;c++){
   if(!due[c]){queueCell(fresh++,c);togglePending(c);}
   due[c]=turn;
  }
 }
 news.length=0;
 gpu.writeBuffer(stale,0,Math.max(fresh,changed));changed=0;
}
function boxed(list){
 let n=0;
 for(let i=0;i<fresh;i++){
  const c=stale[i]&0xffffff;
  if(due[c]<=list){due[c]=0;togglePending(c);}else queueCell(n++,c);
 }
 if(n&&n<fresh)gpu.writeBuffer(stale,0,n);
 fresh=n;
}
// Which list of changed cells the GPU has done.
function measure(){
 if(asked||!fresh)return;
 asked=true;
 gpu.readBuffer(done).then(a=>{asked=false;boxed(a[0]);},()=>{asked=false;});
}
// Loose rows begin at 'base'. Says the number of the newest list.
export function renewBoxes(base,held){renew(base);if(held)measure();return turn;}
export const boxesRan=()=>passes[0].ran;
export const passes=[{label:'Boxes of the changed cells',shader:'boxCells',ahead:true,count:()=>passes[0].ran?fresh:Math.max(1,fresh)}];
export const shader=`
var<storage,read> staleCells:array<u32>;
var<storage,read_write> cellBox:array<vec4f>;
var<storage,read_write> boxesDone:array<u32>;
// The box of 32 rows in the frame of their piece, with all that the press
// adds to them, the piece, and whether the cell holds a row (0) or none (-1).
fn boxCells(i:u32){
 // A table that grew can come to the GPU a frame behind the list of its
 // changed cells. Until it is there the list is not done: a street whose
 // boxes were made of nothing was never drawn.
 if(arrayLength(&cityFxSolids)<cityFxSight[2]||arrayLength(&cityFxLoose)<cityFxSight[0]-cityFxSight[1]){return;}
 boxesDone[0]=cityFxSight[3];
 let cell=staleCells[i]&0xffffffu;
 var lo=vec3f(1e9);var hi=vec3f(-1e9);var id=0u;var holds=-1.;
 for(var k=0u;k<32u;k++){
  let words=keptSpan(cell*32u+k);
  if(words.w==0u){continue;}
  let pad=pressedOut(words.w);let body=(words.w>>8u)&8191u;
  let ends=gridEnds(words.xyz);
  // Rows of two pieces in one cell: it is in view wherever it is.
  if(holds>=0.&&body!=id){lo=vec3f(-1e6);hi=vec3f(1e6);}
  id=body;lo=min(lo,ends[0]-pad);hi=max(hi,ends[1]+pad);
  holds=0.;
 }
 cellBox[cell*2u]=vec4f(lo,f32(id));
 cellBox[cell*2u+1u]=vec4f(hi,holds);
}
`;

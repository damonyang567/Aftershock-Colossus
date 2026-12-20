// The bridge roof overlaps the salon floor. Both follow this one opening,
// so the stair is visible and has full standing room in both directions.
const x=-5.375, half=1.25, head=-114.4, run=.425, rise=.2, upper=16, count=25
const lip=head-upper*run, foot=head-count*run, outer=2*half+.25
const salon=[44,-73,-130,33.78,.44,'stone']
const roof=[32,-113,-141,33.49,.30,'pearl']
export function bridgeOpening(g,onRoof,append=false){
  const [width,near,far,y,h,finish]=onRoof?roof:salon
  let index=0
  const plate=(left,right,front,back)=>{
    const cx=(left+right)/2,cz=(front+back)/2,w=right-left,d=back-front
    if(!append)g.box(cx,y,cz,w,h,d,finish)
    // Keep the original plate's construction ID for its largest section.
    if((index++>0)===append)g.solid(cx,y,cz,w,h,d)
  }
  if(onRoof)plate(-width/2,width/2,far,lip)
  plate(-width/2,width/2,head,near)
  if(!onRoof)plate(-width/2,width/2,far,lip)
  plate(-width/2,x-half,lip,head)
  plate(x+half,width/2,lip,head)
}

export function wheelhouseStair(g,solid=()=>{}){
  const dark='#153444', glow='#ffcf88:5'
  // A cream-coloured stringer, solid teak treads and recessed strip lights.
  // The last rise meets the existing bridge floor. Do not duplicate that surface.
  for(let j=0;j<count-1;j++){
    const z=head-j*run, y=34-(j+1)*rise, l=x-half,r=x+half
    g.quad([l,y,z],[r,y,z],[r,y,z-run],[l,y,z-run],'teak')
    g.quad([l,y,z-run],[r,y,z-run],[r,y-rise,z-run],[l,y-rise,z-run],'ivory')
    g.quad([l,y+.004,z-run+.034],[r,y+.004,z-run+.034],
      [r,y+.004,z-run+.066],[l,y+.004,z-run+.066],'brass')
    if(j%2===0)g.quad([l+.14,y-.025,z-run-.006],[r-.14,y-.025,z-run-.006],
      [r-.14,y-.054,z-run-.006],[l+.14,y-.054,z-run-.006],glow)
    solid(x,y-.125,z-run*.5,half*2,.25,run,9,'Bridge stairs')
  }
  // The outboard face of the stair enclosure meets the chart room.
  const depth=head-lip,mid=(head+lip)*.5
  for(const side of [-1,1]){
    const edge=x+side*half,post=edge+side*.0625
    g.box(post,31.17,mid,.125,4.34,depth,'ivory')
    solid(post,31.17,mid,.125,4.34,depth,11,'Bridge stairwell')
    for(const [h,t,m] of [[29.18,.36,dark],[29.38,.04,'brass'],[32.69,.09,'walnut'],[32.78,.06,glow]])
      g.box(post+.073*side,h,mid,.03,t,depth,m)
    // Hide the overlapping edges of the roof and floor behind one lining.
    const face=edge-side*.012
    g.quad([face,33.22,head],[face,33.22,lip],[face,34.005,lip],[face,34.005,head],'ivory')
    g.quad([face-side*.008,33.28,head],[face-side*.008,33.28,lip],
      [face-side*.008,33.32,lip],[face-side*.008,33.32,head],'brass')
    // Upper guard. Set all posts outboard of the opening.
    solid(post,34.525,mid,.125,1.05,depth,11,'Bridge stair rail')
    g.box(post,34.085,mid,.14,.17,depth,'ivory')
    for(const [y,h,m] of [[34.19,.035,'brass'],[34.63,.045,'chrome'],[35.005,.093,'walnut']])
      g.box(post,y,mid,.112,h,depth,m)
    for(let j=0;j<=4;j++){
      const z=head-depth*j/4
      g.box(post,34.57,z,.091,.86,.091,'chrome')
      g.box(post,34.236,z,.136,.177,.136,'brass')
      if(j===0)g.box(post,35.055,z,.168,.126,.168,glow)
    }
    // The rails continue through the opening, turning out at the bottom.
    const point=(j,h,d)=>[edge-side*d,34-j*rise+h,head-j*run]
    g.tube(point(0,.94,.114),point(count,.94,.114),.05,'walnut',6)
    g.tube(point(0,.875,.114),point(count,.875,.114),.022,'brass',5)
    for(let j=0;j<count;j+=3){
      const a=point(j,.875,.114)
      g.tube(a,j<upper?point(j,.875,-.006):point(j,-.185,.114),.027,'chrome',5)
    }
    // Below the lintel the rail and sloping cheek guard the free edge.
    g.quad(point(upper,-.235,0),point(count,-.235,0),point(count,.18,0),point(upper,.18,0),'ivory')
    g.quad(point(upper,.18,0),point(count,.18,0),point(count,.25,0),point(upper,.25,0),'brass')
    for(let j=upper;j<count;j++){
      const y=34-j*rise
      solid(post,y+.24,head-(j+.5)*run,.125,1.28,run,11,'Bridge stair rail')
    }
  }
  g.box(x,31.17,head+.055,outer,4.34,.11,'ivory')
  solid(x,31.17,head+.055,outer,4.34,.11,11,'Bridge stairwell')
  g.box(x,34.51,lip-.0625,outer,1.02,.125,dark)
  solid(x,34.525,lip-.0625,outer,1.05,.125,11,'Bridge stair rail')
  g.box(x,35.005,lip-.0625,outer,.093,.139,'walnut')
  g.box(x,34.904,lip+.008,2*half,.033,.021,'brass')
  g.box(x,33.66,lip+.007,half*2,.68,.026,'ivory')
  g.box(x,33.24,lip-.054,outer,.20,.126,dark)
  g.box(x,33.151,lip-.119,2*half-.05,.037,.029,glow)
  solid(x,33.24,lip-.054,outer,.2,.126,11,'Bridge stair lintel')
  g.quad([x-half,33.75,head],[x+half,33.75,head],[x+half,28.75,foot],[x-half,28.75,foot],'ivory')
}

// Append new contacts after the existing ship. Gate, vehicle and checkpoint
// IDs must stay the same for clients joining a room during a release.
export function appendWheelhouse(solid){
  const skip=()=>{}, g={box:skip,tube:skip,quad:skip,solid}
  bridgeOpening(g,false,true)
  bridgeOpening(g,true,true)
  wheelhouseStair(g,solid)
}

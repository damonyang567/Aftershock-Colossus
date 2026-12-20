// Distant city, outside the playable streets. The street axes continue
// through several blocks. Mid-rise perimeters, service roofs and set-back
// towers break the skyline at different depths. No entries in the ledger.
import {quayside,waterfront} from './harbour.js';
import {pen,letters,cylinder,stock} from './kit.js';
import {box,cell,merge} from './runs.js';
import {hash,sequence} from './matter.js';
const axisX=[[-245,-211],[-201,-170],[-159,-139],[-128,-101],[-91,-65],[-55,-38.8],[-27.85,7.97],[20,38.1],[49.9,70.6],[81.4,110.2],[121,143.2],[153.1,176.3],[188,217],[226,252]];
const axisZ=[[-241,-218],[-208,-176],[-165,-139],[-129,-104],[-93,-66],[-55,-35.7],[-24.1,-6.9],[6.9,24.1],[36.2,57.4],[67,98],[110,141],[152,179],[191,216],[223,251]];
const pitch=3.328;
const level=n=>.18+n*pitch;
// Sample the original lot stream before the harbour rejects or caps a
// building. New architectural choices use the parcel coordinates instead,
// so changing a crown cannot move the rest of the block.
function services(r,near,setback,levels){
 const roof=r()>.47?76:77;
 if(!near)return {roof,rise:r()>.28?1.5+r()*4.71:0};
 const inset=setback?1.89+r()*2:0,extra=setback?2+Math.floor(r()*5):0;
 const dx=r()-.5,dz=r()-.5,a=1.6+r()*2.32,b=1.1+r()*1.56,rise=1.3+r()*2.01;
 const aerial=r()<.51?2+r()*6:0;
 const tank=!setback&&r()>.71&&levels<11?1.73+r()*1.24:0;
 return {roof,inset,extra,dx,dz,a,b,rise,aerial,tank};
}
// Timber staves, hoops and a shallow tin cone. Each course begins at
// the end of the preceding one, including on the 12.5 mm drawing grid.
function timberTank(d,x,y,z,legs){
 const foot=y+legs;
 for(const i of [-1,1])for(const j of [-1,1])d(x+i-.1,y,z+j-.1,x+i+.1,foot,z+j+.1,11);
 let bottom=foot;
 function course(radius,rise,mat,strips){
  cylinder(d,x,bottom,z,radius,rise,mat,strips);
  bottom+=rise;
 }
 course(1.74,.16,11,7);
 course(1.69,1.37,40,7);
 course(1.74,.12,11,7);
 course(1.69,1.45,40,7);
 course(1.74,.13,11,7);
 for(let j=0;j<4;j++)course(1.93-j*.438,.202,29,7-j);
}
// The window shader fits whole groups of lights between these piers.
// Only the profiles that cast a shadow or change the silhouette need
// spans. The panes, jambs, reveals and blinds stay in the facade shader.
function piers(d,x,z,w,b,y,top,module,mat){
 const depth=mat===54?.145:.225,half=mat===54?.065:.145;
 for(const hand of [-1,1]){
  const side=x+hand*w,front=z+hand*b;
  const nx=Math.round(2*w/module),nz=Math.round(2*b/module);
  const lo=Math.min(0,hand*depth),hi=Math.max(0,hand*depth);
  for(let j=1;j<nx;j++){
   const u=x-w+2*w*j/nx;
   d(u-half,y,front+lo,u+half,top,front+hi,mat);
  }
  for(let j=1;j<nz;j++){
   const v=z-b+2*b*j/nz;
   d(side+lo,y,v-half,side+hi,top,v+half,mat);
  }
 }
}
// A string course occupies its own slice of a storey. The wall and
// its piers both stop at the underside and resume above the ledge.
function shaft(d,x,z,w,b,bottom,first,end,top,mat,trim,stride,fluted){
 const glass=mat>=72;
 function wall(lo,hi){
  d(x-w,lo,z-b,x+w,hi,z+b,mat);
  if(fluted)piers(d,x,z,w,b,lo,hi,mat===68?3.88:glass?3.36:4.68,glass?54:51);
 }
 for(let f=first+stride;f<end-1;f+=stride){
  const h=level(f);
  wall(bottom,h-.17);
  d(x-w-.235,h-.17,z-b-.235,x+w+.235,h+.095,z+b+.235,glass?29:trim);
  bottom=h+.095;
 }
 wall(bottom,top);
}
// South of the market the narrow stone office shaft and the broad
// printing works share a floor datum. Their terraces replace whole
// storeys of the plain mass, so the main view and the roof survey see
// the same skyline. Sizes below are half-spans in metres.
function marketRoof(d,base,roof,x,z,w,b,count){
 const stone=base[6]===68,h=level(count),end=count-(stone?15:6);
 const top=level(end),shoulder=top+.21;
 shaft(d,x,z,w,b,base[1]/80,0,end,top,base[6],stone?28:51,stone?5:3,stone);
 d(x-w-.24,top,z-b-.24,x+w+.24,shoulder,z+b+.24,roof);
 const wing=(cx,cz,a,c,bottom,top)=>{
  d(cx-a,bottom,cz-c,cx+a,top,cz+c,base[6]);
  if(stone)piers(d,cx,cz,a,c,bottom,top,3.88,51);
  d(cx-a-.27,top,cz-c-.27,cx+a+.27,top+.25,cz+c+.27,77);
  return top+.25;
 };
 if(stone){
  // A pair of deeper returns face the end of the avenue. The upper
  // shaft narrows twice, leaving maintenance terraces at the shoulders.
  // The lower offices follow the east lot line. Above the first
  // terrace the stone piers step back towards the lift core, leaving
  // a deep sun terrace on one corner and a tight return on the other.
  const ledge=wing(x+.098*w,z+.121*b,w*.856,b*.804,shoulder,h-10*pitch);
  const deck=wing(x+.2*w,z+.298*b,w*.704,b*.598,ledge,h-4*pitch);
  const cx=x+.343*w,cz=z+.433*b;
  const crown=wing(cx,cz,w*.516,b*.434,deck,h);
  const z0=cz-3.94,z1=cz+2.98;
  d(cx-2.63,crown,z0,cx+2.63,h+3.12,z1,78);
  d(cx-2.75,h+3.12,z0-.11,cx+2.75,h+3.43,z1+.11,77);
  d(cx-2.11,h+.64,z0-.1,cx+2.11,h+2.86,z0,80);
  return;
 }
 // The sawtooth of the print works is asymmetric. The taller
 // stair and lift bay is on the east end, with paired flues over
 // the old boiler room at the other end of the long terrace.
 const ledge=wing(x+.058*w,z+.036*b,w*.818,b*.79,shoulder,h-3*pitch);
 const bay=x+.454*w;
 const deck=wing(bay,z+.109*b,w*.315,b*.519,ledge,h);
 d(bay-2.31,deck,z-.65,bay+2.31,h+2.87,z+4.26,78);
 d(bay-2.48,h+2.87,z-.81,bay+2.48,h+3.12,z+4.42,77);
 const stack=x-.514*w;
 d(stack-2.39,ledge,z-4.1,stack+2.39,ledge+2.42,z+1.73,78);
 d(stack-2.54,ledge+2.42,z-4.23,stack+2.54,ledge+2.64,z+1.88,77);
 for(const hand of [-1,1]){
  const u=stack+hand*1.22,head=ledge+7.21-hand*.47;
  d(u-.47,ledge+2.64,z-2.64,u+.47,head,z-1.63,26);
  d(u-.57,head,z-2.74,u+.57,head+.37,z-1.53,29);
 }
}
// The upper service floor is inset even on two-storey freight buildings.
// Keep tanks on a free end of the roof and flues on their boiler house.
function crown(d,x,z,w,b,y,mat,plant,form,offset,spire,mill){
 const glass=mat>=72;
 const tank=!spire&&!mill&&!glass&&Math.max(w,b)>5.3&&Math.min(w,b)>2.9&&
  (plant.tank||((mat===64||mat===67||mat===69)&&form<.23));
 const radio=mat===75&&y>29&&form>.62;
 const alongX=w>b;
 const dx=tank&&alongX?-.38:spire?0:(plant.dx??form-.5)*.79;
 const dz=tank&&!alongX?-.38:spire?0:(plant.dz??offset)*.78;
 const u=x+w*dx,v=z+b*dz;
 const a=Math.min(w*.46,plant.a??(glass?4.1:2.87)+offset);
 const c=Math.min(b*.45,plant.b??(glass?2.6:2.23)+form);
 // A whole pump enclosure above the lift, a shallow fan bank
 // or the old flat motor room. Reuse the same walls, lip and grille.
 const original=Math.min(3.95,plant.rise||1.83+form);
 const top=y+(radio?3.85:spire||tank||mill||y<10?original:
  form<.32?1.14+.31*form:form>.69?3.45+2.6*(form-.69):original);
 d(u-a,y,v-c,u+a,top,v+c,glass?79:78);
 d(u-a-.14,top,v-c-.14,u+a+.14,top+.21,v+c+.14,77);
 d(u-a*.81,y+.34,v+c,u+a*.81,top-.21,v+c+.08,80);
 const deck=top+.21;
 if(tank)timberTank(d,x+(alongX?w-2.45:0),y,z+(alongX?0:b-2.45),plant.tank||1.71+form);
 if(mill){
  for(const hand of [-1,1]){
   const p=u+hand*a*.51;
   d(p-.58,deck,v-.58,p+.58,deck+4.1,v+.58,26);
   d(p-.72,deck+4.1,v-.72,p+.72,deck+4.63,v+.72,29);
  }
 }else if(spire){
  // A copper lantern steps down to a steel needle, on the lift core.
  const r=Math.min(a,c)*.84;
  d(u-r,deck,v-r,u+r,deck+1.35,v+r,80);
  d(u-r*.89,deck+1.35,v-r*.89,u+r*.89,deck+1.67,v+r*.89,24);
  for(let i=0;i<5;i++){
   const s=r*(.81-i*.138),h=deck+1.67+.36*i;
   d(u-s,h,v-s,u+s,h+.36,v+s,35);
  }
  d(u-.25,deck+3.47,v-.25,u+.25,deck+4.65,v+.25,24);
  if(y>35)d(u-.097,deck+4.65,v-.097,u+.097,deck+8+5*form,v+.097,54);
 }else if(radio){
  // The stainless fins on the west offices turn into the louvred
  // radio room. Its narrow mast is offset towards the cable riser.
  for(const hand of [-1,1])for(const f of [-.81,0,.81]){
   const p=u+hand*a,q=v+f*c;
   d(p+Math.min(0,hand*.15),y,q-.09,p+Math.max(0,hand*.15),top,q+.09,54);
  }
  const p=v+c*.38;
  d(u-a*.73,deck,v-c*.74,u+a*.73,deck+1.06,v+c*.74,80);
  d(u-.39,deck+1.06,p-.39,u+.39,deck+2.62,p+.39,36);
  d(u-.117,deck+2.62,p-.117,u+.117,deck+6.76,p+.117,29);
  d(u-.056,deck+6.76,p-.056,u+.056,deck+9.68,p+.056,54);
 }else if(plant.aerial||form>.84){
  const high=deck+(plant.aerial||3.2+form*3.7);
  d(u-.085,deck,v-.085,u+.085,high,v+.085,29);
  d(u-.55,high,v-.071,u+.55,high+.085,v+.071,54);
 }else if(glass&&a>1.55){
  d(u-a*.7,deck,v-c*.61,u+a*.7,deck+.58,v+c*.61,79);
 }
}
// Keep the service wing on one end of the long axis. The long
// elevation faces town, with a different hand on neighbouring lots.
function parcel(d,base,x,z,w,b){
 const along=w>=b;
 const dir=hash(base[0],base[2],37)<.5?-1:1,front=(along?z:x)<0?1:-1;
 return function bay(l,low,k,r,high,f,mat){
  const u=dir>0?l:-r,U=dir>0?r:-l,v=front>0?k:-f,V=front>0?f:-k;
  if(along)d(x+u,low,z+v,x+U,high,z+V,mat);
  else d(x+v,low,z+u,x+V,high,z+U,mat);
 };
}
// Low estuary sheds have a single tall dispatch bay. Long roof lights
// alternate with service courts and a boiler room on the older sites.
// Keep the harbour's height limit and the open sightline to the water.
function freight(d,base,plant,x,z,w,b,count,form,hand){
 const bay=parcel(d,base,x,z,w,b),a=Math.max(w,b),c=Math.min(w,b);
 const y=level(count-1),top=level(count),office=base[6],inner=office>=72?66:office;
 bay(-a,base[1]/80,-c,a,y-.17,c,inner);
 bay(-a-.18,y-.17,-c-.18,a+.18,y+.11,c+.18,plant.roof);
 const edge=a*(.17+.42*form),tail=c*(.24+.46*hand);
 bay(-a+.32,y+.11,-tail,-edge,top,c-.34,office);
 bay(-a+.14,top,-tail-.14,-edge+.12,top+.19,c-.17,77);
 const v=-c+.48,V=c-.49;
 if(hand<.55||form>.74){
  // One long monitor or a pair of narrower ones. Service access
  // remains clear of the dispatch office at the end of the roof.
  const n=c<7||hand>.42?1:2;
  for(let i=0;i<n;i++){
   const p=v+(V-v)*(i+.5)/n,r=(V-v)*.27/n;
   const left=.67-edge+i*.51,end=a-.95-form*1.32;
   bay(left,y+.11,p-r,end,y+1.43,p+r,80);
   bay(left-.17,y+1.43,p-r-.21,end+.17,y+1.62,p+r+.21,77);
  }
 }else{
  const l=a*.14,h=a*.77,r=c*.65,lip=y+2.31;
  bay(l,y+.11,-r,h,lip,r,78);
  bay(l-.12,lip,-r-.12,h,lip+.16,r+.12,77);
  for(const i of [-1,1]){
   const u=(l+h)*.5,t=c*i*.32,head=top+.68+hand+i*.28;
   bay(u-.54,lip+.16,t-.54,u+.54,head,t+.54,26);
   bay(u-.65,head,t-.65,u+.65,head+.29,t+.65,29);
  }
 }
}
// A street podium carries two different leases. A stair and lift wing
// reaches the roof independently of the office slab. One may end several
// floors below its neighbour, leaving a second terrace and a long return.
// Use each lot's long axis, so it also works on a narrow corner site.
function annex(d,base,plant,x,z,w,b,count,form,hand){
 const m=base[6],glass=m>=72;
 const length=Math.max(w,b),width=Math.min(w,b);
 const bay=parcel(d,base,x,z,w,b);
 const top=level(count),start=level(count<9?2:3+Math.floor(hand*3));
 const terra=m===72||m===74,trim=glass?(terra?36:29):51;
 const core=glass?(terra?71:68):form>.5?73:66;
 const edge=-length*(.48-.29*form);
 const depth=width*(.49+.258*hand);
 const taller=hand>.54;
 const wingTop=top-(taller?0:Math.min(count-4,2+Math.floor(4*form))*pitch);
 const slabTop=top-(taller?(count>8?2:1)*pitch:0);
 // The base extends to the original street corners. Each apron ends at
 // the common joint. No two wall skins occupy the same volume.
 bay(-length,base[1]/80,-width,length,start-.22,width,glass?core:m);
 bay(-length-.22,start-.22,-width-.22,length+.22,start+.14,width+.22,trim);
 const floor=start+.14;
 const left=-length+.285;
 bay(left,floor,-depth,edge,wingTop,width-.26,core);
 bay(left-.15,wingTop,-depth-.15,edge,wingTop+.24,width-.11,77);
 // A pair of standing fins frame the stair windows. They project past
 // the setback and terminate in the actual roof coping.
 if(terra||!glass){
  for(const a of [left+.12,edge-.33])bay(a,floor,width-.26,a+.19,wingTop,width-.075,trim);
 }
 const rear=-width+.223,face=width*(.61+.23*form),right=length-.287;
 const terrace=slabTop-pitch*(count>13?3:1);
 const cut=count>=8&&terrace>floor+pitch;
 let a=edge,c=rear,r=right,f=face;
 if(cut){
  bay(a,floor,c,r,terrace-.143,f,m);
  bay(a,terrace-.143,c-.14,r+.14,terrace+.121,f+.14,trim);
  a+=.26+form*.88;c+=.21+.77*hand;r-=length*(.085+.165*hand);f-=width*(.13+.28*form);
 }
 bay(a,cut?terrace+.121:floor,c,r,slabTop,f,m);
 bay(a,slabTop,c-.139,r+.136,slabTop+.238,f+.141,plant.roof);
 // Pair the panes between these uprights on the front of the office.
 if(glass&&count>=8&&Math.max(Math.abs(x),Math.abs(z))<136){
  const end=cut?terrace-.143:slabTop,module=[3.12,4.32,3.70,3.36][m-72];
  const modules=Math.max(1,Math.round((right-edge)/module));
  for(let i=1;i<modules;i++){
   const u=edge+(right-edge)*i/modules;
   bay(u-.061,floor,face,u+.061,end,face+.182,m===73?29:54);
  }
 }
 // Split cooling banks and the separate lift motor room with a zinc cap.
 const floorA=slabTop+.238,floorB=wingTop+.24;
 const bank=(r-a)*(.264+.177*form);
 if(count>8||!taller){
  bay(a+.38,floorA,c+.45,a+bank,floorA+1.12+1.46*hand,f-.45,79);
  bay(a+bank+.31,floorA,c+.45,r-.57,floorA+.7+.6*form,c+(f-c)*(.31+.256*hand),79);
 }
 const l=left+.33,h=edge-.42,v=-depth+.63,V=width*.537;
 const cap=floorB+1.125+2.59*hand+.54*form;
 bay(l,floorB,v,h,cap,V,glass?79:78);
 bay(l,cap,v,h,cap+.169,V,77);
 if(m===75&&count>=9&&form>.62){
  // Radio offices have an aerial fixed to a concrete plinth.
  const p=l+(h-l)*.59,z=v+(V-v)*.69,deck=cap+.169;
  bay(p-.55,deck,z-.55,p+.55,deck+1.74,z+.55,80);
  bay(p-.189,deck+1.74,z-.189,p+.189,deck+6.64,z+.189,29);
  bay(p-.072,deck+6.64,z-.072,p+.072,deck+10.74,z+.072,54);
 }else if(taller&&count>=9&&hand>.81){
  const p=l+(h-l)*.41;
  bay(p-.28,cap+.169,v+.44,p+.28,cap+1.56,v+.97,80);
  bay(p-.072,cap+1.56,v+.63,p+.072,cap+3.72+3.74*form,v+.77,54);
 }
}
// Whole floors retreat from the street line. A masonry office rises
// in successively narrower shafts, a curtain wall in offset slabs. In
// both cases the projected belts replace wall courses, never cover them.
function highrise(d,base,plant,near){
 let x=(base[0]+base[3])/160,z=(base[2]+base[5])/160;
 let w=(base[3]-base[0])/160,b=(base[5]-base[2])/160;
 const mat=base[6],glass=mat>=72,stone=mat===68;
 const form=hash(base[0],base[2],73),offset=hash(base[0],base[2],37)-.5;
 const mill=x>181&&z>-65&&z<65&&form>.36&&form<.5;
 const floors=Math.floor((base[4]/80-.18+.00625)/pitch);
 const count=floors+(plant.extra||0);
 const spire=!mill&&count>=9&&(stone||mat===65||mat===71)&&form>.57;
 const trim=glass?(mat===75?54:36):mat===67||mat===64||mat===71?51:28;
 const west=x< -65&&x> -155&&z<0&&z> -100;
 const fluted=stone||mat===71||mat===75;
 // A sawtooth print works and a narrow stone office terminate the
 // two streets south of the market. Keep their bespoke profiles.
 if(z>105&&z<190&&x> -63&&x<32&&count>=16&&(stone||mat===69)){
  marketRoof(d,base,plant.roof,x,z,w,b,count);return;
 }
 const hand=hash(base[0],base[2],391);
 const sheds=(z< -160&&x> -100)||(z< -65&&x>181)||(x< -65&&x> -94&&z< -101);
 if(sheds&&count>=2&&count<=6&&mat!==69&&!plant.tank&&!mill&&Math.min(w,b)>4){
  freight(d,base,plant,x,z,w,b,count,form,hand);return;
 }
 // Wide window walls admit a separate lift wing. Keep water-tower
 // decks, the harbour sunbreaks and the masonry lanterns on their seats.
 if(count>=6&&Math.min(w,b)>4.25&&!spire&&!mill&&!plant.tank&&
   ((glass&&(x<181||z>0)&&(hand>.21||mat===75&&count>12))||(mat===71&&form<.52)||(mat===67&&(form>.62&&z>0||west&&z< -65)))){
  annex(d,base,plant,x,z,w,b,count,form,hand);return;
 }
 const stops=[];
 if(plant.extra)stops.push(floors);
 else if(count>=4){
  const upper=Math.max(1,Math.round(count*(glass?.23+.26*form:.33+.22*form)));
  stops.push(count-upper);
  if(upper>=(west?4:5)&&(!glass||form>.68))stops.push(count-Math.round(upper*.39));
  if(upper>=10&&!glass&&form>.38)stops.push(count-1);
 }
 stops.push(count);
 const stride=glass?(near||west?2:4):mat===69?3:5;
 let bottom=base[1]/80,first=0;
 for(const end of stops){
  const final=end===count,height=level(end),cornice=height-(final?.24:.14);
  const ribs=fluted&&(near||west||spire||final&&count>=12);
  shaft(d,x,z,w,b,bottom,first,end,cornice,mat,trim,stride,ribs);
  d(x-w-.26,cornice,z-b-.26,x+w+.26,height+.045,z+b+.26,trim);
  bottom=height+(final?.42:.24);
  d(x-w-.19,height+.045,z-b-.19,x+w+.19,bottom,z+b+.19,plant.roof);
  if(final)break;
  const side=glass?.33+.16*form:.17+.09*form;
  const insetX=plant.inset||Math.min(Math.max(w*.12,w-2.25),w*(glass&&w>b?.18:side));
  const insetZ=plant.inset||Math.min(Math.max(b*.12,b-2.25),b*(glass&&b>=w?.18:side));
  x+=insetX*(glass?.68:spire?.08:.43)*(form>.5?1:-1);
  z+=insetZ*offset*(glass?1.51:.8);
  w-=insetX;b-=insetZ;first=end;
 }
 if(near||spire||mat===69){
  const rim=bottom+.51;
  for(const hand of [-1,1]){
   const u=x+hand*w,v=z+hand*b;
   d(u-.105,bottom,z-b+.105,u+.105,rim,z+b-.105,29);
   d(x-w-.105,bottom,v-.105,x+w+.105,rim,v+.105,29);
  }
 }
 crown(d,x,z,w,b,bottom,mat,plant,form,offset,spire,mill);
}
// An outside stair is open between landings. A passage against the
// brick connects the two windows, leaving a full flight in front of
// it. The same pitched cast-iron shapes serve the cuttable walkups.
function fireStair(d,x,z,out,floors){
 const fit=(a,y,k,b,t,v,m)=>d(x+a,y,z+(out>0?k:-v),x+b,t,z+(out>0?v:-k),m);
 const deck=j=>level(j)+.2375;
 for(let j=1;j<=floors;j++){
  const y=deck(j);
  fit(-2.375,y-.0875,0,2.375,y,.6,11);
  fit(-2.375,y-.175,1.475,2.375,y,1.575,29);
  for(const u of [-2.375,1.4]){
   fit(u,y-.0875,.6,u+.975,y,1.475,11);
   fit(u+.425,y-.2,0,u+.55,y-.0875,1.475,29);
   const a=u<0?u:u+.9;
   fit(a,y,0,a+.075,y+1.,.075,29);
   fit(a,y+1.,0,a+.075,y+1.075,1.475,29);
   fit(a,y,.725,a+.075,y+1.,.7875,29);
   fit(a,y+.45,.075,a+.075,y+.5125,.725,29);
   fit(a,y+.45,.7875,a+.075,y+.5125,1.475,29);
  }
  if(j===1)fit(-1.4,y-.0875,.6,1.4,y,1.475,11);
  for(let i=0;i<=12;i++){
   const u=-2.375+i*4.675/12;
   fit(u,y,1.475,u+.075,y+1.,1.55,29);
  }
  fit(-2.375,y+1.,1.475,2.375,y+1.075,1.5625,29);
  fit(-2.375,y+.3625,1.55,2.375,y+.425,1.6,29);
  if(j===floors)continue;
  const rise=deck(j+1)-y;
  for(let i=0;i<14;i++){
   const u=i*.2-1.4,b=y+rise*(i+1)/14;
   fit(u,b-.0625,.7,u+.2,b,1.325,11);
  }
  // A full length of rail can be pressed at once here. There is
  // no cutting ledger for buildings beyond the end of the avenue.
  for(const [k,g,offset] of [[.6,.1,0],[1.325,.1,0],[1.375,.05,.8875]]){
   fit(-1.4,y+offset,k,1.4,y+rise+offset+g,k+g,29)[10]=5;
  }
  for(let i=0;i<=4;i++){
   const u=-1.4+i*.7,b=y+rise*i/4;
   fit(u-.025,b,1.425,u+.025,b+.9375,1.475,29);
  }
 }
 // A retracted ladder leaves the shop entry clear below.
 const y=deck(1);
 for(const u of [-2.375,-1.725])fit(u,2.15,1.6,u+.075,y+1.075,1.675,29);
 for(let j=0;j<9;j++)fit(-2.3,2.25+.3*j,1.6,-1.725,2.3+.3*j,1.6625,29);
 for(const u of [-2.375,-1.725])fit(u,y-.15,1.575,u+.075,y,1.6,29);
}
// The lodging house faces the clock. Its projecting blade is read from
// both directions along the avenue. The box, rolled edges, opal
// letters and fixing straps all have their own depth.
function lodging(d,base,upper){
 const x=base[3]/80,z=base[2]/80,bay=(base[3]-base[0])/(80*7);
 const u=x+1.225,v=z+.4875;
 for(const y of [4.475,8.775,13.0625]){
  d(x,y,v-.1,u-.6875,y+.175,v+.1,29);
  d(x,y-.25,v-.175,x+.1,y,v+.175,29);
 }
 d(u-.6875,3.925,v-.1625,u+.6875,13.925,v+.1625,35);
 for(const a of [u-.7625,u+.6875])d(a,3.925,v-.2,a+.075,13.925,v+.2,55);
 for(const y of [3.825,13.925])d(u-.8,y,v-.225,u+.8,y+.1,v+.225,55);
 const enamel=(a,b,k,c,h,r,m)=>{
  d(u+a,b,v+k,u+c,h,v+r,m);d(u-c,b,v-r,u-a,h,v-k,m);
 };
 for(let j=0;j<5;j++)letters(enamel,'HOTEL'[j],0,11.9875-1.8875*j,.1625,.2,18);
 // A bronze and opal marquee spans two shop bays. The corner pier
 // separates the transom from the projecting blade.
 const a=x-2*bay;
 d(a,2.8125,z-1.9625,x,2.975,z,29);
 d(a-.0875,2.975,z-2.05,x+.0875,3.2375,z,35);
 d(a-.15,3.2375,z-2.1125,x+.15,3.3125,z,55);
 d(a+.125,2.8375,z-2.0125,x-.125,2.9375,z-1.9625,18);
 for(const p of [a+.15,x-.15]){
  d(p-.15,.15,z-.2875,p+.15,2.8125,z,28);
  d(p-.2125,.15,z-.4,p+.2125,.5125,z-.2875,20);
  d(p-.0625,3.3125,z-1.675,p+.0625,3.575,z-1.55,55);
  d(p-.0625,3.575,z-1.675,p+.0625,3.675,z,29);
 }
 // Seven paired bays below the terrace and six above. The wall
 // sleeves carry the same 0.072-bay offset as the paired sashes.
 for(const [f,i] of [[1,0],[2,1],[4,0],[4,3],[5,1],[7,0],[8,1]]){
  const wall=f<5?base:upper,count=f<5?7:6,w=(wall[3]-wall[0])/(80*count);
  const j=count-1-i,p=wall[0]/80+(j+.5+(j%2?-.072:.072))*w;
  const y=level(f)+.7125,b=wall[2]/80;
  d(p-.45,y,b-.5625,p+.45,y+.425,b,36);
  d(p-.3875,y+.025,b-.6125,p+.3875,y+.3875,b-.5625,80);
  d(p-.4875,y+.425,b-.625,p+.4875,y+.4875,b,41);
 }
 // The setback leaves a usable terrace. The iron guards sit on the
 // lower roof and return to the wall, clear of all the windows.
 const floor=upper[1]/80,l=upper[0]/80,r=upper[3]/80,b=upper[2]/80;
 const y=upper[4]/80+.6625,middle=(l+r)*.5;
 for(const edge of [l,r]){
  d(edge-.1125,floor,z-.1125,edge+.1125,floor+1.075,b,51);
  d(edge-.1625,floor+1.075,z-.1625,edge+.1625,floor+1.2125,b,28);
 }
 for(const h of [.125,.575,.9875])d(l,floor+h,z-.0625,r,floor+h+.0875,z+.0375,29);
 for(let j=1;j<28;j++){
  const p=l+(r-l)*j/28;
  if(j%7)d(p-.03125,floor,z+.0375,p+.03125,floor+1.075,z+.1,29);
  else{
   d(p-.1375,floor,z-.1125,p+.1375,floor+1.075,z+.2,51);
   d(p-.1875,floor+1.075,z-.1625,p+.1875,floor+1.2125,z+.25,28);
  }
 }
 // Paired lights between sandstone piers. A cast cornice runs the
 // whole width of the attic above the heads of the top casements.
 for(let j=0;j<=3;j++){
  const p=l+.1375+(r-l-.275)*j/3;
  d(p-.1375,floor,b-.2125,p+.1375,y-.8375,b,51);
  d(p-.2375,y-.8375,b-.3125,p+.2375,y-.6625,b,28);
 }
 d(l-.1,y-.6625,b-.55,r+.1,y-.475,b,28);
 d(l-.15,y-.475,b-.65,r+.15,y-.3875,b,55);
 for(const [width,bottom,h] of [[6.85,0,.675],[4.95,.675,1.0625],[2.45,1.0625,1.45]]){
  d(middle-width,y+bottom,b-.15,middle+width,y+h,b+.3,51);
 }
 for(const p of [upper[0]/80+.375,upper[3]/80-.375]){
  d(p-.3375,y,b+.3,p+.3375,y+1.3125,b+.975,28);
  d(p-.4125,y+1.3125,b+.225,p+.4125,y+1.525,b+1.05,55);
 }
}
// The limestone building's last four storeys form a single lantern.
// Four projecting piers break the cornice and continue above the deck.
function lantern(d,x,z,w,b,low,roof,plant){
 for(const hand of [-1,1])for(const side of [-1,1]){
  const a=x+hand*(w-.3125),c=z+side*(b-.3125);
  d(a-.3125,low,c-.3125,a+.3125,roof+1.425,c+.3125,28);
  const p=x+hand*(w+.15),v=z+side*(b+.15);
  d(p-.15,low,c-.3125,p+.15,roof+1.425,c+.3125,28);
  d(a-.3125,low,v-.15,a+.3125,roof+1.425,v+.15,28);
  d(a-.4,roof+1.425,c-.4,a+.4,roof+1.75,c+.4,55);
 }
 const a=z-.5125;
 d(x-2.3,plant,a-2.45,x+2.3,plant+.45,a+2.45,28);
 d(x-1.9625,plant+.45,a-2.1,x+1.9625,plant+3.025,a+2.1,80);
 for(const p of [-1.7,0,1.7])for(const hand of [-1,1]){
  const u=x+hand*2.0875,v=a+hand*2.225;
  d(u-.125,plant+.45,a+p-.15625,u+.125,plant+3.025,a+p+.15625,28);
  d(x+p-.15625,plant+.45,v-.125,x+p+.15625,plant+3.025,v+.125,28);
 }
 let y=plant+3.025;
 for(const r of [2.3,1.9,1.475,1.05,.625]){
  d(x-r,y,a-r,x+r,y+.425,a+r,r===2.3?55:24);y+=.425;
 }
 d(x-.175,y,a-.175,x+.175,y+2.95,a+.175,54);
}
// A brise-soleil turns around the exposed corner of the east quay
// offices. The aluminium noses sit outside the steel cantilevers.
function sunBreaks(d,base){
 const x=base[0]/80,z=base[5]/80,w=(base[5]-base[2])/80;
 for(let i=1;i<6;i++){
  const h=level(i+1)-.39;
  d(x-.925,h,z-w,x,h+.1125,z,11);
  d(x-.925,h,z,x+8.875,h+.1125,z+.925,11);
  d(x-1.025,h-.0875,z-w,x-.925,h+.2,z+1.025,54);
  d(x-.925,h-.0875,z+.925,x+8.875,h+.2,z+1.025,54);
 }
}
// Continue the pavements up to the shop thresholds and return the
// kerb along both sides of the next stretch of Garden Avenue.
function entrance(d,base,side){
 const l=base[0]/80,r=base[3]/80,z=base[2]/80,b=base[1]/80,end=base[5]/80;
 const wall=side>0?r:l,kerb=wall+1.85*side;
 d(l,b,z-2.0875,r,.15,z,21);
 d(l,b,z-2.25,r,.15,z-2.0875,20);
 d(Math.min(kerb,wall),b,z-2.25,Math.max(kerb,wall),.15,end,21);
 d(Math.min(kerb,kerb+.15*side),b,z-2.25,Math.max(kerb,kerb+.15*side),.15,end,20);
 if(side>0)return;
 const w=(r-l)/3;
 for(let j=0;j<5;j++){
  const y=2.9375-.1125*j;
  d(l+.175,y-.1375,z-.2625*(j+1),l+w-.175,y,z-.2625*j,60);
 }
 d(l+.175,2.125,z-1.3125,l+w-.175,2.35,z-1.25,60);
 for(const u of [l+.25,l+w-.375])d(u,2.35,z-1.3125,u+.125,2.4125,z,29);
}
// A few named parcels have a second use. Derive the metalwork from
// their actual finished walls. No changes to the lot stream, playable
// stock, or the terraces and glass shared with the roof survey.
function streetFront(base,block){
 const m=base[6],x=base[0]/80,z=base[2]/80;
 const lot=Math.floor(x),row=Math.floor(z);
 // The last wall of a given cladding is the upper terrace. The last
 // zinc sheet on the limestone tower is the cap of the lift core.
 function last(material){
  for(let i=block.length-1;i>=0;i--)if(block[i][6]===material)return block[i];
 }
 let draw;
 if(row===110&&lot===20&&m===64){
  draw=pen();entrance(draw,base,-1);
  fireStair(draw,x+(base[3]/80-x)/6,z,-1,4);
 }else if(row===110&&lot===-10&&m===66){
  draw=pen();entrance(draw,base,1);
  lodging(draw,base,last(m));
 }else if(row===110&&lot===-55&&m===68){
  const upper=last(m),roof=last(77);
  draw=pen();
  lantern(draw,(upper[0]+upper[3])/160,(upper[2]+upper[5])/160,
   (upper[3]-upper[0])/160,(upper[5]-upper[2])/160,upper[1]/80,upper[4]/80+.25,roof[4]/80);
 }else if(lot===188&&row===-55&&m===73){
  draw=pen();sunBreaks(draw,base);
 }else if(lot===254&&row===-68&&m===65){
  const upper=last(m);
  const a=upper[0]/80+3.2,b=upper[5]/80-3.25,h=upper[4]/80+.6625;
  draw=pen();timberTank(draw,a,h,b,3.85);
  for(const hand of [-1,1]){
   const q=b+hand;
   draw(a-1.1,h+3.5,q-.1375,a+1.1,h+3.85,q+.1375,29);
   draw(a-.9,h+.32,q-.075,a+.9,h+3.5,q+.075,29)[10]=hand>0?5:6;
  }
 }else if(lot===-128&&row===-55&&m===67){
  draw=pen();fireStair(draw,base[3]/80-3.1625,base[5]/80,1,4);
 }else return [];
 // A pitched rail's bounding box includes the air above the treads.
 // Trim only rectilinear stock. Keep the pressed rail intact.
 const solid=[],rails=[];
 for(const a of draw.take())(a[10]?rails:solid).push(a);
 return merge(stock(solid,block)).concat(rails);
}
export function horizon(roofsOnly=false,outerAvenues=false){
 const r=sequence(1405701),d=pen(),urban=[];
 const tool=pen();
 // Leave the Lofts and Market approaches clear in Meridian and its
 // reflection map. Other streets can still use the original backdrop.
 const westWalk=(x,z,X,Z)=>(outerAvenues||roofsOnly)&&x>=-64&&X<=-52&&z> -25&&Z<25;
 function tower(x0,z0,x1,z1,l,facade,near,setback,seam=0){
  const plant=services(r,near,setback,l);
  // The South Market and the rail yard have their own active stock.
  if(z0>=52.5&&z1<=63.8&&x0<52&&x1> -52)return;
  if(x0>=52.5&&x0<64&&z0>5&&z1<26)return;
  if(westWalk(x0,z0,x1,z1))return;
  if(z0>=67&&z1<=98&&x0<64&&x1> -64)return;
  const base=box(x0,-.044,z0,x1,level(l),z1,facade);
  if(!quayside([base],x0,z0,x1,z1))return;
  // The quay lowers positive endpoints. Set the pavement datum and
  // reserve both cornice projections only after testing the original lot.
  if(near)base[1]=cell(.165);
  if(seam){
   if(x0<seam)base[3]=Math.min(base[3],cell(seam-.28));
   else base[0]=Math.max(base[0],cell(seam+.28));
  }
  // Street Life extended the west avenue from x=-64 to -78. Move
  // its displaced shops to the service lane behind the offices before
  // fitting their terraces, so no scenic wall encloses a working stop.
  if(x0>=-78&&x1<=-64&&z0<82&&z1> -48){
   base[0]=cell(x0-20);base[3]=cell(-91.55);
  }
  highrise(tool,base,plant,near);
  const block=tool.take();
  urban.push(...block,...streetFront(base,block));
 }
 for(const [u,U] of axisX)for(const [v,V] of axisZ){
  if(u<49&&U> -38&&v<36&&V> -35)continue;
  const distance=Math.hypot((u+U)*.5,(v+V)*.5);
  if(distance>281)continue;
  let a=u,b=v,A=U,B=V;
  // Keep the region players can enter free of off-site geometry.
  if(a<52&&A> -52&&b<52&&B> -52){
   if(v<=-35&&v< -52){B=-52.5;b=-61.8;}
   else if(V>52&&v>34){b=52.5;B=63.8;}
   else if(u>47){a=52.5;}
   else if(u< -52){A=-52.5;a=-61.9;}
   else continue;
  }
  const split=A-a>=25.6&&distance<148?2:1;
  const near=distance<112;
  for(let i=0;i<split;i++){
   const x0=a+(A-a)*i/split+.05+r()*.38,x1=a+(A-a)*(i+1)/split-.12;
   const z0=b+r()*.71,z1=B-r()*.51;
   const clustered=Math.sin(u*.024+v*.032)*.53+Math.sin(v*.084)*.34;
   const low=distance<71;
   const l=low?2+Math.floor(r()*5):distance<126?3+Math.floor((.72+clustered*.29)*r()*12):5+Math.floor((.83+.46*clustered)*r()*23);
   const face=64+Math.floor(r()*(low?6:12));
   tower(x0,z0,x1,z1,l,face,near,l>6&&near&&r()>.66&&Math.min(x1-x0,z1-z0)>14,split>1?(a+A)*.5:0);
  }
  if(b===52.5&&a<52&&A> -52)continue;
  if(a===52.5&&b>5&&B<26)continue;
  if(westWalk(a,b,A,B))continue;
  if(b===67&&a<64&&A> -64)continue;
  if(!roofsOnly&&near&&quayside([],a,b,A,B)){
   const avenue=a===-91&&b<82&&B> -48;
   d(avenue?-99:a-1.56,-.044,b-1.5,avenue?-78:A+1.58,.165,B+1.5,21);
  }
 }
 // Terminating cross streets far down each avenue. The street does not
 // stop at the edge of the active material region.
 // Leave a service alley behind the last block and turn the corners
 // inside the east and west rows. Roof lips fit within each 28 m lot.
 for(const k of [-1,1]){
  for(let j=-9;j<=9;j++){
   const p=28*j+(k>0?3.16:11.7),z=k>0?264:-260;
   // Share the last frontage between two buildings, reserving at
   // least 16 m for the corner instead of leaving a narrow sliver.
   const start=Math.max(-253,Math.min(237,p-14.6));
   const end=j===9?253:Math.min(236.2,p+12.6);
   tower(start,z-12,end,z+12,6+Math.floor(r()*18),64+Math.floor(r()*11),false,false);
   tower(266*k-12,p-15.1,266*k+12,p+12.1,4+Math.floor(r()*16),64+Math.floor(r()*11),false,false);
  }
 }
 if(roofsOnly)return urban;
 // The ferry basin is excavated between the two quays.
 // The active road and the north yard carry their own ground and
 // lane markings. A blast must not reveal a second intact surface.
 d(-355,-.46,-355,-78,-.044,355,4);
 d(-78,-.46,-355,-64,-.044,-48,4);
 d(-78,-.46,82,-64,-.044,355,4);
 d(-64,-.46,-355,64,-.044,-160,4);
 d(-64,-.46,104,64,-.044,355,4);
 d(181.5,-.46,-355,355,-.044,355,4);
 d(64,-.46,35.7,181.5,-.044,355,4);
 d(64,-.46,-355,181.5,-.044,-294,4);
 for(let i=0;i<16;i++){
  const z=66.3+i*4.1,x=-z;
  if(z>105)for(const road of [13.8,-33.1,44.1]){
   d(road-.065,-.044,z-1.28,road+.065,.001,z+1.29,23);
  }
  if(x+1.29<=-78)for(const road of [-30,0,30])d(x-1.28,-.044,road-.057,x+1.29,.001,road+.057,23);
 }
 // Fit the street slabs to the quay and its piles. The tidal surface
 // comes first, so trimming submerged stock leaves one continuous sheet.
 return urban.concat(stock(waterfront().concat(d.take())));
}

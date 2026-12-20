import {historical} from './records.mjs';
import {writer} from './roomArt.mjs';
import {useOf} from './spaces.mjs';
import {threshold,head,soffit,panel,jamb,travelMask,stopped} from './entry.mjs';

// The cheap distant set closes the opening with the same sliding leaves.
// Detailed stops have double-sided handles, recessed glazing, a runner,
// lined reveals on the inner wall and a separately supported threshold.
export function entryArt(d,code,lod,labels){
 const {bind,add,finish}=writer();
 const {nx,nz,angle,cx,cy,cz,width:w,f}=d;
 const rear=(d.back-d.leaf)/40,bottom=threshold/40,hi=soffit/40,top=head/40;
 const shift=(code&travelMask)/40,old=historical.has(f.style);
 const trim=old?0x632a1c:0x2d4947,frame=old?0x78412b:0x365654;
 const bright=old?0xc89545:0xa7b6ae,light=old?0xd6c298:0xcccbb9;
 const finishMat=old?42:44;
 const box=(u,y,v,W,H,D,color,k=finishMat,prop=0)=>
   add(cx+u*nz+v*nx,cy+y,cz-u*nx+v*nz,W,H,D,color,k,angle,prop);
 bind(d.slot,jamb);
 box(0,0,(rear+.15)*.5,2*w,bottom+.004,.15-rear,0xbeb297,43);
 for(const s of [-1,1]){
   box(s*(w-.037),bottom,(rear-.075)*.5,.081,hi-bottom,-rear-.072,light,43);
 }
 box(0,hi,(rear+.11)*.5,w*2,top-hi,.115-rear,light,43);
 if(lod<2){
   // Stonework and the glass stop are separate from the sliding track.
   for(const s of [-1,1]){
     const x=s*(w-.014);
     box(x,.025,-.114,.144,hi-.022,.084,trim);
     box(x,.025,rear-.088,.178,hi,.211,frame);
     box(s*(w+.057),-.118,-.226,.271,hi+.305,.286,light,43);
     if(lod===0){
       box(x,.042,-.073,.079,hi-.021,.016,bright,44);
       box(x,.04,rear-.197,.072,hi,.018,bright,44);
       box(s*(w-.061),.04,rear-.194,.058,hi,.021,trim);
       box(s*(w+.058),-.118,-.225,.33,.344,.387,0x998874,43);
       box(s*(w+.062),hi-.142,-.238,.299,.158,.338,light,43);
     }
   }
   box(0,hi,rear-.119,2*w+.19,.189,.165,frame);
   box(0,hi,.027,4*w+.074,.177,.248,trim);
   box(0,hi+.177,.021,4*w+.144,.044,.303,bright,44);
   box(0,hi-.01,.061,4*w-.035,.026,.087,0x343930,44);
   box(0,hi+.054,.153,2*w+.061,.035,.021,0xe3e2bc,47);
   box(0,.026,.121,2*w-.046,.009,.041,bright,44);
   if(lod===0){
     for(const s of [-1,1])box(0,.028,s*.038,2*w-.061,.009,.009,0x3c413c,44);
     box(0,.014,(rear-.139)*.5,1.736*w,.019,-rear-.172,0x697369,45);
     const lit=code&stopped?0xb65232:shift>0?0x6cf0a8:0xffc760;
     box(0,hi-.084,.053,.209,.099,.093,0x253634,44);
     box(0,hi-.068,.106,.136,.031,.011,lit,code&stopped?44:47);
     const room=labels[useOf(f,0)];
     if(room!==undefined){
       box(0,hi+.026,rear-.218,.708,.152,.041,0xffffff,54,room);
       box(0,hi+.017,.17,.685,.161,.028,0xffffff,54,room);
     }
   }
 }
 bind(d.slot,panel);
 for(const s of [-1,1]){
   const x=s*(w*.5+shift);
   box(x,bottom,0,w-.002,hi-bottom,.104,frame);
   if(lod===2)continue;
   const paneW=w-.168;
   for(const side of [-1,1]){
     const pane=(u,y,v,W,H,D,c,k,seed)=>box(x+u,y,side*v,W,H,D,c,k,seed);
     const sill=old?.862:.331;
     pane(0,sill-.027,.057,paneW+.055,hi-sill-.075,.021,trim);
     pane(0,sill,.068,paneW,hi-sill-.125,.019,old?0x779482:0x49726b,57,f.index*.17+(s+1)*.25);
     pane(0,.031,.065,w-.02,.132,.03,old?0x582b1e:0xa6b2aa,finishMat);
     pane(-s*(w*.5-.099),.83,.118,.039,.571,.046,bright,44);
     if(lod===0){
       for(const y of [.858,1.333])pane(-s*(w*.5-.098),y,.093,.054,.043,.071,bright,44);
       pane(-s*(w*.5-.013),.055,.06,.014,hi-.064,.028,0x1f2a24,44);
       if(old){
         // Timber lattice and rebated kick panel.
         pane(0,.192,.061,paneW+.032,.534,.032,0x512417,42);
         pane(0,.223,.08,paneW-.028,.465,.022,0x8a492b,42);
         pane(0,.249,.092,paneW-.081,.401,.013,0x75371f,42);
         pane(0,1.694,.091,paneW+.035,.04,.039,trim);
         for(const p of [-1,1]){
           pane(p*paneW*.188,sill-.005,.092,.031,hi-sill-.12,.041,trim);
           pane(0,1.967+.128*p,.089,paneW+.054,.022,.028,trim);
         }
       }else{
         pane(0,1.14,.08,paneW,.093,.013,0xacc6bc,44);
         pane(0,1.27,.08,paneW,.016,.012,0xd6ded2,44);
         pane(0,.202,.072,paneW,.074,.025,0x486566,44);
       }
     }
   }
 }
 return finish();
}

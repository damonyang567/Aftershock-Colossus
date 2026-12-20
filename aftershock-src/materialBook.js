// Each material has 32 combinations of finish family, orientation,
// rolled stock and curvature. Finishes 0 to 4 share the base recipe.
// Only concrete and stone change this recipe when a fracture opens.
// Their freshly cut sides and the porcelain in Miami each get one bank.
export const stockCount=67*32;
export function paintSheet(){
 const paints=new Float32Array(stockCount*4);
 for(let family=0;family<67;family++){
  const m=family===64?34:family===65?5:family===66?28:family;
  const fresh=family>=65;
  for(let row=0;row<32;row++){
   const finish=4+(row&3),flat=(row&4)!==0,rolled=(row&8)!==0;
   const curved=(row&16)!==0;
   const panel=!rolled&&((m===34&&finish>=5)||(m===54&&finish===7));
   const rupture=fresh&&!curved&&!rolled&&(m===5||m===6);
   let scan=0,period=4.72,grain=0,relief=1,mode=0;
   if(panel){
    if(family!==64||finish!==5){scan=1;period=4.03;grain=.324;relief=.267;}
   }else if(m===4){grain=.53;relief=.573;period=2.44;}
   else if(m===6||m===5||m===51||m===28||m===27||m===12||m===49){
    scan=1;period=3.68;grain=(m===12||m===49) ? .41 : .83;relief=1.76;
   }else if(m===20||m===21||m===45){scan=2;period=4.962;grain=m===45 ? .22 : .68;relief=.68;}
   else if(m===7||m===25||m===26){scan=3;grain=.73;period=.596;relief=1.07;}
   else if(m===11||m===29||m===30||m===24||m===54||m===55){
    scan=4;period=2.92;grain=m===30 ? .79 : .125;relief=.318;
   }else if(m===8||m===9||m===15||m===40||m===41){
    scan=5;period=2.5;grain=m===41 ? .24 : .654;relief=m===41 ? .48:1;
   }else if(m<=3||m===16||m===44){scan=6;period=1.93;grain=.85;relief=.989;}
   else if(m===43||m===13||m===46||m===48){scan=7;period=2.97;grain=.42;relief=.91;}
   // Match the separate single-precision multiplication in the shader.
   if(curved){
    period=Math.fround(period)*Math.fround(.217);
    relief=Math.fround(relief)*Math.fround(.81);
   }
   if(rupture){period=.763;grain=.685;relief=2.29;}

   if((m===5||m===6)&&finish===6&&flat)mode=4;
   else if(m===28||m===51)mode=!flat&&!fresh?5:6;
   else if(m===12||m===27)mode=7;
   else if(m===5||m===6||m===20||m===21||m===45)mode=8;
   else if(m===22&&finish===7)mode=9;
   else if(m===4)mode=10;
   else if(m===15)mode=11;
   else if(m===8||m===9||m===40)mode=12;
   else if(finish===5&&!rolled&&(m===57||m===63))mode=13;
   else if(finish===5&&!rolled&&(m===31||m===32||m===23||m===38))mode=14;
   else if(m===60)mode=15;
   else if(m===39&&finish===5&&!rolled)mode=16;
   else if(m===36&&finish===5&&!rolled)mode=17;
   else if(m===13||m===43)mode=18;
   else if(m===14||m===42||m===58)mode=19;
   else if((m===39||m===46)&&finish===7&&!rolled&&!flat)mode=20;
   else if(m===18||m===50||m===52||m===53)mode=21;
   else if(panel)mode=22;
   else if((m>=31&&m<=35)||m===56)mode=23;
   else if((m===46||m===39)&&finish===6&&!rolled&&!flat)mode=24;
   else if(m===37)mode=25;
   else if(m===11||m===29||m===54||m===55||m===24||m===30)mode=26;
   const index=(family*32+row)*4;
   paints[index]=mode*8+scan;paints[index+1]=period;
   paints[index+2]=grain;paints[index+3]=relief;
  }
 }
 return paints;
}

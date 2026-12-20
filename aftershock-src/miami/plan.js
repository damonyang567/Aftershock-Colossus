// The entire street plan, in walking metres. Frontage is the long axis,
// building width is 18m unless noted. A pair of exits to each block leaves
// a choice between the avenue, the service alley and the inside route.
export const floorHeight=3.6,base=.15,club=12;
export const yAt=i=>base+i*floorHeight;
export const sailZ=-65;
export const coast=90;
export const avenues=[-28,11,44],streets=[-100,-42,16,74];
export const xRoad=avenues.map(x=>x===44?[38,50]:[x-5,x+5]);
export const zRoad=streets.map(z=>[z-6,z+6]);
export const streetside=[-113,-82,-62,-24,-3,34,55,93,113];
export const parcels=[];
function lot(name,x,z,side,floors,style,use,paint,canopy,half=8.65,depth=7.2){
 const id=parcels.length+1;
 parcels.push({id,name,x,z,side,floors,style,use,paint,canopy,a:half,b:depth});
}
// Coral, mint, ivory, turquoise and glazed white. The two wings are
// independently supported. The pool lands on the twelfth floor of both.
lot('SOLANA',28,-3,1,3,'deco','hotel',27,38,9.25);
lot('CRESCENT',28,-24,1,4,'deco','cafe',51,35,8.9);
lot('LUCIA',28,34,1,3,'deco','gelato',12,62,9);
lot('MARLIN',28,55,1,5,'deco','jazz',63,38,9.4);
lot('SAIL WEST',28,sailZ,1,17,'sail','resort',34,62,10.75,7.5);
lot('SAIL EAST',60,sailZ,3,21,'sail','resort',34,62,10.75,7.5);
lot('NAUTILUS',28,-85.25,1,6,'terrace','spa',12,35,7.35);
lot('SURF',28,-115.5,1,2,'deco','surf',63,62,7.9);
lot('AZUL',28,93,1,5,'terrace','hotel',51,62,9.3);
lot('VISTA',28,114,1,3,'deco','art',12,38,8.6);
// Collins has the department stores, the cinema, a radio studio and
// a genuine working floor in the business district behind the beach.
lot('STARLIGHT',-2.45,-3,1,4,'theatre','cinema',12,38,9.2,5.75);
lot('ATLANTIC',-2.45,-24,1,11,'glass','bank',34,35,9.05,5.75);
lot('ORCHID',-2.45,-60,1,8,'terrace','spa',27,38,9,5.75);
lot('CHANNEL',-2.45,-82,1,12,'glass','studio',34,62,9,5.75);
lot('CAMERA',-2.45,-115.5,1,3,'loft','art',51,62,7.75,5.75);
lot('HAVANA',-2.45,34,1,3,'deco','jazz',51,38,9,5.75);
lot('LIMON',-2.45,55,1,2,'villa','cafe',12,35,9,5.75);
lot('COAST',-2.45,93,1,7,'terrace','resort',63,35,9,5.75);
lot('VERSO',-2.45,114,1,3,'loft','boutique',27,38,8.75,5.75);
// The canal side. Cross the courtyards behind Collins into a second
// street with small local, late night and maritime businesses.
lot('OCHO',-15.55,-3,3,3,'loft','market',63,62,8.8,4.75);
lot('MANGO',-15.55,-24,3,2,'deco','gelato',27,38,8.65,4.75);
lot('FLORA',-15.55,-60,3,3,'villa','boutique',12,35,8.5,4.75);
lot('WAVE',-15.55,-82,3,3,'loft','surf',51,62,8.5,4.75);
lot('BIRD',-15.55,-115.5,3,2,'loft','market',27,38,7.55,4.75);
lot('INK',-15.55,34,3,2,'loft','art',63,35,8.5,4.75);
lot('CAFE 8',-15.55,55,3,2,'villa','cafe',27,38,8.5,4.75);
lot('OASIS',-15.55,93,3,4,'terrace','spa',51,35,8.6,4.75);
lot('SOUND',-15.55,114,3,2,'loft','studio',12,38,8.25,4.75);
lot('MARINA',-43,-3,1,5,'terrace','cafe',12,35,8.85);
lot('BISCAYNE',-43,-24,1,10,'glass','office',34,62,9.15);
lot('CORAL',-43,-60,3,5,'terrace','hotel',27,38,9.25);
lot('ESTRELLA',-43,-82,3,3,'villa','resort',12,35,9);
lot('ANCHOR',-43,-115.5,1,2,'loft','surf',63,62,7.75);
lot('LAGO',-43,34,3,3,'villa','cafe',51,35,9.1);
lot('YACHT CLUB',-43,55,3,5,'terrace','jazz',12,62,9.35);
lot('DOCK 9',-43,93,1,3,'loft','market',63,38,9);
lot('RADIO',-43,114,1,4,'glass','studio',34,62,8.25);
// A second island, reached across the three breakable causeways.
lot('SUNDIAL',-106,-115,1,5,'terrace','resort',12,35,7.5);
lot('DELTA',-106,-82,1,14,'glass','office',34,62,9.35,8.15);
lot('VENUS',-106,-60,1,8,'terrace','boutique',51,38,9.15,8.15);
lot('BRICKELL',-106,-24,1,16,'glass','bank',34,35,9.35,8.15);
lot('PALOMA',-106,-3,1,10,'terrace','resort',27,62,9.3,8.15);
lot('DEPOT',-106,36,1,3,'loft','market',12,38,9.1,8.15);
lot('RECORDS',-106,56,1,2,'loft','studio',63,62,8.1,8.15);
lot('DRY DOCK',-106,108,1,3,'loft','surf',51,35,10.25,8.15);
// From the beach to the mainland is a second reach of open water.
// Sparse broad avenues at the west end make the tallest skyline readable.
lot('ONE BAY',-180,-24,1,24,'glass','bank',34,62,10.15,8.8);
lot('BAYFRONT',-180,-60,1,12,'terrace','spa',12,35,10.1,8.5);
lot('MIRAMAR',-180,-86,1,7,'terrace','hotel',27,62,7.1,8.6);
lot('FREEDOM',-180,-128,1,12,'glass','office',34,62,10.6,8.5);
lot('PAVILION',-180,38,1,3,'theatre','cinema',12,38,10.8,8.5);
lot('SONAR',-180,97,1,8,'terrace','jazz',51,38,10.6,8.5);
lot('FIN',-180,128,1,5,'loft','surf',63,62,10.5,8.5);
lot('METRO',-216,-116,1,18,'glass','studio',34,35,9.1,8.85);
lot('PULSE',-216,-72,1,4,'loft','art',12,38,10.5,8.85);
lot('CLOUD',-216,-11,1,15,'terrace','hotel',51,62,11,9.2);
lot('PEARL',-216,46,1,9,'glass','office',34,35,11,9.2);
lot('NOCTURNE',-216,109,1,6,'deco','jazz',63,38,10,9.1);
lot('CABANA',27,-143,1,3,'deco','cafe',51,35,9.3);
lot('SPORT',-2.45,-143,1,2,'loft','surf',27,62,8.9,5.75);
lot('KITE',-43,-143,1,3,'villa','resort',12,38,9);
lot('ISLANDER',27,134,1,2,'villa','hotel',27,35,7.85);
lot('PIER',-43,134,1,2,'loft','market',63,62,7.7);
export const keys=[-121,-76,-31,14,59];
for(const [i,x] of keys.entries()){
 lot(['VERDE','MIRA','NINA','CASA','ISLA'][i],x,-208,1,2+i%2,'villa','resort',[51,12,27,63,12][i],i%2?38:35,7.7,6.95);
}

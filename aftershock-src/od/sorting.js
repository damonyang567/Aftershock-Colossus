// Which draw of plating.js takes which of the ship's surfaces.
export const draws=6,batchRoom=16384;
// 0 teak and metal, 1 paint, cloth and glass, 2 water and what glows,
// 3 to 5 three parts of her rooms, whatever they are made of.
export const groups=[[],['dock'],['bar','atrium','suite','bridge','salon'],['vault','casino','hall'],['engine','garage']];
// Each room's corners: x, y and z from and to.
const boxes={
 dock:[7,28.95,-.42,8.8,95,132],bar:[-20.2,-11.94,43.98,48.06,11,23.5],
 atrium:[-22.1,22.1,33.96,48.5,-130.2,-72.95],suite:[-22.2,24.4,36.96,43.48,-67.2,-29.8],
 bridge:[-16.1,16.1,28.985,33.45,-144,-112.95],salon:[4,29.01,-4.04,1.56,-85.1,-49.9],
 vault:[-5.9,2.93,15.995,23.98,-3.06,3.06],casino:[-26.04,-5.9,15.97,28.64,-24.1,24.1],
 hall:[-8.05,17.51,23.97,34.43,-30.1,35.1],engine:[-16.85,16.85,-5.1,4.33,26.25,76.75],
 garage:[-20.07,20.07,4.97,10.01,39.96,87]
};
// The casino's loft stops short of the hall beside it.
const also={casino:'&&(p.y<23.98||p.x< -8.)'};
export const rooms=groups.flat().map((name,k)=>({id:k+1,name,box:boxes[name],more:also[name]??'',group:groups.findIndex(g=>g.includes(name))}));
// Which draws may hold a surface of this box: bits of the first three by
// what it is made of, bits of the rooms it reaches into, and 64 where a
// part of it can lie in no room.
export function inRooms(x,y,z,X,Y,Z){
 let found=64;
 for(const {box:b,group,more} of rooms)if(X>=b[0]&&x<=b[1]&&Y>=b[2]&&y<=b[3]&&Z>=b[4]&&z<=b[5]){
  if(group>1)found|=2<<group;
  if(x>b[0]&&X<b[1]&&y>b[2]&&Y<b[3]&&z>b[4]&&Z<b[5]&&!more&&group>1)found&=~64;
 }
 return found;
}
export function madeOf(tag,m){
 if(tag===9||(tag>=23&&tag<=26)||tag===31||tag===5||m===5||(m===3&&(tag===2||tag===3)))return 4;
 if(m===4||m===2)return 1;
 // Slides, baths and the pool's panes are water where they stand.
 return m===3||m===7||m===1?6:2;
}

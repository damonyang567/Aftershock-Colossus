import {missile} from './tube.js';
import {longProfile} from '../dart.js';
import {bellProfile} from './bell.js';
import {flightGear,flightRows} from './flightGear.js';
import {buildJet,jetRows} from './falcon.js';
import {modelPack} from './limpet.js';
// Everything that flies, one model behind another in one table.
export const modelVertices=2016,hardware=11+flightRows+jetRows;
export function models(){
 const stock=new Float32Array(modelVertices*8*(hardware+1));
 let head=0;
 missile({vertex(x,y,z,nx,ny,nz,paint,edge){
  stock[head++]=x;stock[head++]=y;stock[head++]=z+.5;stock[head++]=paint;
  stock[head++]=nx;stock[head++]=ny;stock[head++]=nz;stock[head++]=edge;
 }});
 longProfile(stock,modelVertices*8);
 bellProfile(stock,modelVertices*64);
 flightGear(stock,modelVertices*88);
 buildJet(stock,modelVertices*8*(11+flightRows));
 modelPack(stock,modelVertices*8*hardware);
 return stock;
}

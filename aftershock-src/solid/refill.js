// Lists that are filled anew each step. An array that is emptied and filled
// again is a new array each time, in every browser, and a fight made a
// megabyte of them a step. These keep their storage, and nothing that they
// held before is kept alive by them.
export class Refill{
 constructor(){this.at=[];this.n=0;}
 push(v){this.at[this.n++]=v;}
 clear(){const {at}=this;for(let i=0;i<this.n;i++)at[i]=null;this.n=0;}
 // Filled from the front again, and then read as a plain array.
 begin(){this.n=0;return this;}
 end(){const {at,n}=this;if(at.length!==n)at.length=n;return at;}
 // What it holds as a list of its own, of just that size, and it is empty.
 take(){const list=this.at.slice(0,this.n);this.clear();return list;}
}
// What presses where: one row a point, written over the next time.
export class Loads{
 constructor(){this.rows=[];this.n=0;}
 add(on,force,x,y,z){
  const q=this.rows[this.n++];
  if(!q){this.rows.push({on,force,x,y,z});return;}
  q.on=on;q.force=force;q.x=x;q.y=y;q.z=z;
 }
 clear(){const {rows}=this;for(let i=0;i<this.n;i++)rows[i].on=null;this.n=0;}
}

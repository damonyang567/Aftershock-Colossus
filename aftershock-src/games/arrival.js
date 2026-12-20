// The room clock never waits for this page. Only this player's first
// view does: it opens when the city can be drawn, in its sketch if the
// finished street is still being made.
export class Arrival{
 constructor(){this.begin=-1;this.end=-1;}
 get open(){return this.end>=0;}
 start(now){this.begin=now;this.end=-1;}
 wait(drawn,now){
  if(this.begin<0||this.end>=0)return false;
  if(now<this.begin)this.begin=now;
  if(!drawn)return true;
  this.end=now;return false;
 }
 summary(){return Math.max(0,this.end-this.begin)+" ms";}
}

// Room for patches in pages of one length. A patch takes the lowest that
// are free and keeps them until it goes, so no patch moves for another
// and the buffer is no longer than it must be.
export class Pages{
 constructor(most){this.owner=new Int32Array(most);this.clear();}
 clear(){
  this.owner.fill(-1);this.left=this.owner.length;this.low=this.end=0;
  this.holes=null;this.directory=null;
 }
 // A street open during a live edit can already have interior holes
 // from the previous allocator. Index those pages once, before either
 // the next claim or a release changes the owner table.
 indexHoles(){
  const owner=this.owner,holes=this.holes=new Uint32Array(Math.ceil(owner.length/32));
  const dir=this.directory=new Uint32Array(Math.ceil(holes.length/32));
  for(let i=this.low;i<this.end;i++)if(owner[i]<0){
   holes[i>>>5]|=1<<(i&31);dir[i>>>10]|=1<<((i>>>5)&31);
  }
 }
 // A burst of broken glass can keep surrendering a single low page
 // and immediately replacing it with three or four pieces. Searching
 // every occupied row on each such replacement is quadratic. Index just
 // the reusable holes, preserving the previous lowest-free-page order.
 take(n,id,pages=[]){
  if(!n)return pages;
  const owner=this.owner,used=owner.length-this.left;
  const gaps=Math.min(n,this.end-used);
  let page=this.low;
  if(gaps){
   if(!this.directory)this.indexHoles();
   const words=this.holes,dir=this.directory;
   let g=page>>>10;
   for(let j=0;j<gaps;j++){
    while(!dir[g])g++;
    const group=dir[g],w=(g<<5)+31-Math.clz32(group&-group);
    const bits=words[w];
    page=(w<<5)+31-Math.clz32(bits&-bits);
    words[w]=bits&(bits-1);
    if(!words[w])dir[g]=group&(group-1);
    owner[page]=id;pages.push(page);
   }
   this.low=page+1;
  }
  if(gaps<n){
   const end=this.end+n-gaps;
   for(let i=this.end;i<end;i++){owner[i]=id;pages.push(i);}
   this.low=this.end=end;
  }
  this.left-=n;
  return pages;
 }
 get gaps(){return this.left-this.owner.length+this.end;}
 free(page){
  const owner=this.owner;
  if(!this.directory&&this.gaps)this.indexHoles();
  owner[page]=-1;this.left++;
  if(page<this.low)this.low=page;
  if(page+1===this.end){
   // Trailing space is implicit. Retire any holes it absorbed.
   this.end=page;
   while(this.end&&owner[this.end-1]<0){
    const i=--this.end,w=i>>>5;
    this.holes[w]&=~(1<<(i&31));
    if(!this.holes[w])this.directory[w>>>5]&=~(1<<(w&31));
   }
   return;
  }
  const w=page>>>5;
  if(!this.holes||w>=this.holes.length){
   // The owner table can grow without moving a single page.
   const holes=new Uint32Array(Math.ceil(owner.length/32));
   const directory=new Uint32Array(Math.ceil(holes.length/32));
   if(this.holes){holes.set(this.holes);directory.set(this.directory);}
   this.holes=holes;this.directory=directory;
  }
  this.holes[w]|=1<<(page&31);
  this.directory[w>>>5]|=1<<(w&31);
 }
}
// The runs of pages side by side: visit(first place in the list, behind the last).
export function runs(pages,visit){
 for(let i=0,j;i<pages.length;i=j){
  j=i+1;while(j<pages.length&&pages[j]===pages[j-1]+1)j++;
  visit(i,j);
 }
}

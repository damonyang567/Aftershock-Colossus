// The order of rows by one number each, those that are alike as they came.
// It is worked out over their places and makes nothing: Array.sort takes an
// array as long as the list for every call, and a function beside it.
let other=new Uint32Array(1024);
export function rank(ids,key,n){
 const short=12;
 for(let from=0;from<n;from+=short){
  const to=Math.min(n,from+short);
  for(let i=from+1;i<to;i++){
   const id=ids[i],k=key[id];let j=i;
   while(j>from&&key[ids[j-1]]>k){ids[j]=ids[j-1];j--;}
   ids[j]=id;
  }
 }
 if(n>other.length)other=new Uint32Array(n*2);
 let a=ids,b=other;
 for(let size=short;size<n;size*=2){
  for(let from=0;from<n;from+=2*size){
   const mid=Math.min(n,from+size),to=Math.min(n,mid+size);
   let i=from,j=mid;
   for(let k=from;k<to;k++)b[k]=i<mid&&(j>=to||!(key[a[i]]>key[a[j]]))?a[i++]:a[j++];
  }
  const t=a;a=b;b=t;
 }
 if(a!==ids)for(let i=0;i<n;i++)ids[i]=a[i];
 return ids;
}

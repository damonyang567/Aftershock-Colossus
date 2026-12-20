// Find the continuous, load-bearing section shared by the broadest
// layers. Fractional steel strips and interior material boundaries
// aren't extra collision planes. Keep the real footprint at each face.
export function bearingBand(runs){
 let y=Infinity,Y=-Infinity,rows=0;
 for(const a of runs){if(a[1]<y)y=a[1];if(a[4]>Y)Y=a[4];rows|=a[1]*8|a[4]*8;}
 if(!(Y>y))return null;
 // Only refine the vertical bins on a refined deck. The projected
 // areas can also be fractional when all layer heights are integral.
 const scale=rows&7?8:1,area=new Float64Array((Y-y)*scale+1);
 for(const a of runs){
  const d=(a[3]-a[0])*(a[5]-a[2]);
  area[(a[1]-y)*scale]+=d;area[(a[4]-y)*scale]-=d;
 }
 let peak=0,j=0;
 for(let i=0,carry=0;i<area.length;i++){
  carry+=area[i];area[i]=carry;
  if(carry>peak){peak=carry;j=i;}
 }

 let lo=j,hi=j+1;
 while(lo>0&&area[lo-1]>=peak*.5)lo--;
 while(hi<area.length&&area[hi]>=peak*.5)hi++;
 return {y,lo:lo/scale,hi:hi/scale,peak,area,step:1/scale};
}

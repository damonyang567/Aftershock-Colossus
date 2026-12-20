// Rock dove, in metres. The breast points along +X. Body, head,
// tail, feet, two arms and two hands are eight independent frames.
// Both wings use the same feather coordinates, reflected at the joint.
export function plumage(){
 const data=[];
 function point(p,n,b,m){data.push(p[0],p[1],p[2],b,n[0],n[1],n[2],m);}
 function tri(a,b,c,j,m,n=[0,1,0]){point(a,n,j,m);point(b,n,j,m);point(c,n,j,m);}
 function quad(a,b,c,d,j,m,n){tri(a,b,c,j,m,n);tri(b,c,d,j,m,n);}
 function ring(bone,along,profile,slots){
  let start=null;
  for(let j=0;j<profile.length;j++){
   const [d,c,r,h,m]=profile[j];
   const a=profile[Math.max(0,j-1)],b=profile[Math.min(profile.length-1,j+1)];
   const row=[];
   for(let k=0;k<slots;k++){
    const q=k*2*Math.PI/slots,u=Math.cos(q),v=Math.sin(q);
    const tilt=((a[2]-b[2])*(u*u)+(a[3]-b[3])*(v*v)+(a[1]-b[1])*u)/(b[0]-a[0]);
    const n=along?[tilt,u,v]:[u,tilt,v];
    const p=along?[d,c+u*r,v*h]:[c+u*r,d,v*h];
    row.push({p,n});
   }
   if(start)for(let k=0;k<slots;k++){
    const l=(k+1)%slots;
    const a=start[k],b=start[l],c=row[k],d=row[l];
    point(a.p,a.n,bone,m);point(b.p,b.n,bone,m);point(c.p,c.n,bone,m);
    point(b.p,b.n,bone,m);point(c.p,c.n,bone,m);point(d.p,d.n,bone,m);
   }
   start=row;
  }
 }
 // A round keel with a raised crop, narrowing at the tail.
 ring(0,true,[[-.117,-.023,.002,.003,0],[-.078,-.017,.026,.027,10],
  [-.019,-.006,.046,.046,0],[.031,.004,.055,.049,0],[.069,.013,.041,.038,0],[.088,.022,.004,.006,1]],9);
 // Moving the neck from inside the breast leaves no air gap during
 // a peck. The two bands of iridescent coverts have different hues.
 ring(1,false,[[-.047,-.014,.024,.024,1],[-.019,-.005,.036,.035,10],
  [.009,.006,.031,.031,4],[.032,.016,.024,.024,3],[.047,.023,.021,.022,1]],8);
 ring(1,true,[[-.008,.047,.002,.003,1],[.002,.049,.02,.022,1],
  [.022,.051,.027,.027,1],[.04,.048,.023,.021,1],[.052,.046,.009,.008,1]],8);
 ring(1,true,[[.041,.041,.007,.01,5],[.06,.039,.006,.007,5],[.079,.033,.0004,.0008,6]],5);
 for(const h of [-1,1]){
  // Flush copper iris and pupil on the actual head, either side of
  // the cere. Scales down to a single glint on a distant perch.
  const p=[.031,.052,h*.0255];
  for(let k=0;k<6;k++){
   const eye=(i,r,d)=>[p[0]+Math.cos(i*Math.PI/3)*r,p[1]+Math.sin(i*Math.PI/3)*r,h*d];
   const a=eye(k,.0046,.0255),b=eye(k+1,.0046,.0255),c=eye(k,.00255,.0261),d=eye(k+1,.00255,.0261);
   quad(a,b,c,d,1,7,[0,0,h]);tri(c,d,eye(0,0,.02635),1,6,[0,0,h]);
  }
  // Staggered shanks and a low, splayed fan of toes. Each forward
  // toe has a broad base at the joint and narrows into the pavement.
  const z=h*.022,ankle=-.009,foot=.006;
  quad([.009,-.032,z],[-.003,-.032,z],[ankle+.004,-.069,z],[ankle-.004,-.069,z],3,8,[0,0,h]);
  quad([ankle+.004,-.069,z],[ankle-.004,-.069,z],[foot+.003,-.102,z],[foot-.003,-.102,z],3,8,[0,0,h]);
  quad([ankle,-.069,z-.003],[ankle,-.069,z+.003],[foot,-.102,z-.003],[foot,-.102,z+.003],3,8,[1,0,0]);
  for(const j of [-1,0,1])tri([foot-.003,-.1,z-.003],[foot+.003,-.1,z+.003],[foot+.027-.01*Math.abs(j),-.104,z+j*.008],3,8);
  const upper=h<0?4:6,hand=upper+1;
  // The two bars cross the shield on a curve around the wrist.
  // Share normals across the bands so they do not read as separate
  // ridged plates, even with a low sun along the street.
  const edge=(u,t)=>[.041-.123*t-.014*u,.004*u-.013*(1-u*.65)*Math.sin(t*Math.PI),.128*u];
  const cuts=[0,.266,.429,.532,.688,.795,1];
  const cover=(u,t,m)=>{
   const r=u+.54*t*u*(1-u);
   point(edge(r,t),[1.31*t-.67,1,.33-r*.64],upper,m);
  };
  for(let w=0;w<3;w++)for(let j=0;j<cuts.length-1;j++){
   const a=w/3,b=(w+1)/3;
   const u=cuts[j],v=cuts[j+1],m=[0,9,2,9,2,10][j];
   cover(u,a,m);cover(v,a,m);cover(u,b,m);
   cover(v,a,m);cover(u,b,m);cover(v,b,m);
  }
  // Individual secondaries. The overlap is at the root. Tips on the
  // trailing edge have different lengths and curl down independently.
  for(let j=0;j<8;j++){
   const d=j/8;
   const p=edge(d,.82),q=edge(d+.125,.82);
   const u=[-.117-.023*d,-.007,p[2]-.001],v=[-.115-.023*d,-.009,q[2]-.002];
   quad(p,q,u,v,upper,j%3?10:0,[.46,1,.2-.53*d]);
  }
  // Cover the wrist, then fan the ten primaries across the hand.
  quad([.027,.004,0],[-.096,.004,0],[.034,.001,.056],[-.093,.008,.052],hand,10);
  for(let j=0;j<10;j++){
   const v=j/9;
   const x=.035-.158*v,z=.207-.154*v*v;
   const a=[.026-.121*v,.004,0],b=[.012-.121*v,.004,0];
   const c=[x+.001,.012-.024*v,z*.76],d=[x-.025,.009-.024*v,z*.753];
   const end=[x-.019,.01-.034*v,z];
   quad(a,b,c,d,hand,j<2?1:10,[-v*.34,1,.08]);
   tri(c,d,end,hand,j%3?2:1,[-.15,1,.14]);
  }
 }
 // Separate tail feathers with a charcoal terminal band.
 for(let k=-4;k<=4;k++){
  const z=k*.0119,len=.123-Math.pow(k/4,2)*.02;
  const a=[0,0,z*.58-.0061],b=[0,0,z*.58+.0061];
  const c=[-len+.015,-.002,z-.0065],d=[-len+.015,-.002,z+.0065];
  const y=-.003-.00045*Math.abs(k);
  quad(a,b,c,d,2,Math.abs(k)===4?0:10);
  quad(c,d,[-len,y,z-.0056],[-len,y,z+.0056],2,2);
 }
 return new Float32Array(data);
}

import {paths,courtsAndWater,features,byKey} from './records.mjs';
const tau=Math.PI*2;
const line=(p,list,close=false)=>{
  p.beginPath();p.moveTo(list[0],list[1]);
  for(let j=2;j<list.length;j+=2)p.lineTo(list[j],list[j+1]);
  if(close)p.closePath();
};
const fill=(p,list,color)=>{line(p,list,true);p.fillStyle=color;p.fill();};
function stripe(p,r,w,col,dash=[]){
  line(p,r);p.strokeStyle=col;p.lineWidth=w;p.setLineDash(dash);p.stroke();p.setLineDash([]);
}
function rect(p,x,z,w,h,fill,stroke=null,sw=.22){
  if(fill){p.fillStyle=fill;p.fillRect(x,z,w,h);}
  if(stroke){p.strokeStyle=stroke;p.lineWidth=sw;p.strokeRect(x,z,w,h);}
}
function ring(p,x,z,r,fill,stroke,w=.24){
  p.beginPath();p.arc(x,z,r,0,tau);
  if(fill){p.fillStyle=fill;p.fill();}
  if(stroke){p.strokeStyle=stroke;p.lineWidth=w;p.stroke();}
}
export function courtFrame(coords){
  const n=coords.length/2;
  let x=0,z=0,max=0,angle=0;
  for(let i=0;i<coords.length;i+=2){
    const j=(i+2)%coords.length,dx=coords[j]-coords[i],dz=coords[j+1]-coords[i+1];
    const len=Math.hypot(dx,dz);
    if(len>max){max=len;angle=Math.atan2(dz,dx);}
    x+=coords[i];z+=coords[i+1];
  }
  const b=angle>Math.PI/2?angle-Math.PI:angle< -Math.PI/2?angle+Math.PI:angle;
  return [x/n,z/n,b,max];
}
// Standard 400 m, eight lane track. Lane centres, stagger marks and football
// paint are drawn in metres on the same cuttable surface as the paths.
export function track(p){
  const R=36.5,L=84.39,H=L*.5;
  function oval(r){
    p.beginPath();p.arc(H,0,r,-Math.PI/2,Math.PI/2);
    p.arc(-H,0,r,Math.PI/2,1.5*Math.PI);p.closePath();
  }
  oval(R+12.2);p.fillStyle='#848a70';p.fill();
  oval(R+10.65);p.fillStyle='#b3644e';p.fill();
  rect(p,-89,36,178,10.4,'#b3644e');
  oval(R);p.fillStyle='#83a163';p.fill();
  for(let j=0;j<=8;j++){
    oval(R+j*1.22);p.strokeStyle=j%4?'#e7ae93':'#fff3d1';p.lineWidth=j%4?.122:.21;p.stroke();
    stripe(p,[-89,R+j*1.22,89,R+j*1.22],.13,'#e7b4a1');
    if(j<8){
      const a=Math.PI/2-j*.174;
      stripe(p,[H+Math.cos(a)*(R+j*1.22),Math.sin(a)*(R+j*1.22),
                H+Math.cos(a)*(R+(j+1)*1.22),Math.sin(a)*(R+(j+1)*1.22)],.22,'#fff4d5');
    }
  }
  for(const x of [-66,-56,-36,-16,4,24,44,64])stripe(p,[x,R,x,R+9.8],.12,'#f2d6bb');
  stripe(p,[44,R,44,R+10.6],.31,'#fcf6dd');
  for(let i=0;i<12;i++)rect(p,-52.5+i*8.75,-33.4,8.83,66.8,i%2?'#68985a':'#78a263');
  const white='#f6f5d8';
  rect(p,-52.5,-33.4,105,66.8,null,white,.21);
  stripe(p,[0,-33.4,0,33.4],.22,white);ring(p,0,0,9.15,null,white);ring(p,0,0,.47,white);
  for(const sign of [-1,1]){
    p.save();p.scale(sign,1);
    rect(p,36,-20.16,16.5,40.32,null,white);
    rect(p,47,-9.16,5.5,18.32,null,white);
    rect(p,52.5,-3.66,2,7.32,null,white);
    ring(p,41.5,0,.48,white);
    p.beginPath();p.arc(41.5,0,9.15,Math.PI-.92,Math.PI+.92);p.stroke();
    for(const side of [-1,1]){
      p.beginPath();p.arc(52.5,side*33.4,1.12,Math.PI*(side>0?1:.5),Math.PI*(side>0?1.5:1));p.stroke();
    }
    p.restore();
  }
}
function match(p,kind,x,z,a=0,scale=1){
  p.save();p.translate(x,z);p.rotate(a);p.scale(scale,scale);
  const lineColor='#efe8c9';
  if(kind==='tennis'){
    rect(p,-17,-8.5,34,17,'#aa604c','#ead7ad',.17);
    rect(p,-11.9,-5.48,23.8,10.96,'#517663',lineColor);
    rect(p,-11.9,-4.1,23.8,8.2,null,lineColor);
    rect(p,-6.4,-4.1,12.8,8.2,null,lineColor);
    stripe(p,[-6.4,0,6.4,0],.18,lineColor);
    stripe(p,[0,-6.35,0,6.35],.38,'#eadcb8');
  }else{
    rect(p,-15.85,-8.45,31.7,16.9,'#52776a');
    rect(p,-14,-7.5,28,15,kind==='green'?'#588375':'#aa5b49',lineColor);
    stripe(p,[0,-7.5,0,7.5],.21,lineColor);
    ring(p,0,0,1.8,'#6f9287',lineColor,.18);
    for(const sign of [-1,1]){
      p.save();p.scale(sign,1);
      rect(p,8.2,-2.45,5.8,4.9,'#64867a',lineColor,.17);
      ring(p,8.2,0,1.8,null,lineColor,.17);
      p.beginPath();p.arc(12.43,0,6.75,Math.PI/2,Math.PI*1.5);p.stroke();
      stripe(p,[12.75,-.9,12.75,.9],.21,'#ffead7');
      p.restore();
    }
  }
  p.restore();
}
// Court markings, backboards and nets use the same oriented survey.
export function matches(kind,put){
  if(kind==='tennis3'||kind==='tennis2'){
    const n=kind==='tennis3'?3:2;
    for(let i=0;i<n;i++)put('tennis',(i-(n-1)*.5)*20,0,Math.PI*.5,1);
  }
  if(kind==='north')for(const x of [-32,-11,11,32]){
    put('tennis',x,18,Math.PI*.5,.97);
    put('red',x,-18,Math.PI*.5,1.08);
  }
  if(kind==='red'||kind==='green')for(const x of [-32.6,0,32.6])for(const z of [-10,10])put(kind,x,z,0,1);
  if(kind==='east')for(const x of [-16,16])for(const z of [-9,9])put('green',x,z,0,1);
  if(kind==='courtrow')for(const x of [-47,-16,16,47])put('green',x,0,0,.92);
  if(kind==='south')for(let j=0;j<5;j++)put('green',(j-2)*12.6,0,Math.PI/2,.73);
}
function sport(p,kind,area){
  const [x,z,angle]=courtFrame(area);
  p.save();p.translate(x,z);p.rotate(angle);
  if(kind==='track')track(p);
  if(kind==='pool'){
    const w=Math.max(Math.hypot(area[2]-area[0],area[3]-area[1]),Math.hypot(area[4]-area[2],area[5]-area[3]));
    const h=w<36?18.5:25;
    rect(p,-w/2-3,-h/2-3,w+6,h+6,'#e7dcc1','#938374',.4);
    rect(p,-w/2,-h/2,w,h,'#308994','#f1ebd4',.5);
    for(let i=1;i<10;i++){
      const z=h*(i/10-.5);
      stripe(p,[-w*.5,z,w*.5,z],.26,i%3?'#467695':'#e8ca88',[1.2,.3]);
    }
  }
  if(kind==='tennis3'||kind==='tennis2')rect(p,-33,-18,66,36,'#a45d4a');
  if(kind==='north')rect(p,-44,-36,88,72,'#809a73');
  if(kind==='red'||kind==='green')rect(p,-49,-24,98,48,kind==='red'?'#b9634c':'#c2b999');
  if(kind==='east')rect(p,-32,-20,64,40,'#cfb088');
  matches(kind,(...args)=>match(p,...args));
  if(kind==='yard'){
    rect(p,4,-18,36,35,'#819e59','#f9f1d1');
    rect(p,4,-6,5,12,null,'#eeeccb');rect(p,35,-6,5,12,null,'#eeeccb');
    ring(p,22,0,4.2,null,'#eeeccb');
  }
  if(kind==='small')rect(p,-8,-5,16,10,'#b89e7d','#fff');
  p.restore();
}
export function drawLandscape(p,mini=false){
  p.fillStyle=mini?'#273f36':'#7e994f';
  p.fillRect(-452,-729,904,1458);
  let seed=1367;
  function rnd(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
  if(!mini){
    p.save();
    // Broad clumps create subtle variation across the lawns at roof height.
    for(let j=0;j<6100;j++){
      p.globalAlpha=.032+.044*rnd();
      ring(p,rnd()*896-448,rnd()*1440-720,2+21*rnd(),rnd()>.52?'#394d30':'#c5d491');
    }
    p.restore();
  }
  for(const f of features){
    if(f.style==='monument')continue;
    const w=f.district?4:2.5;
    for(const a of f.rings){
      line(p,a,true);p.lineWidth=w*2;p.strokeStyle=mini?'#425452':f.district?'#b4b29a':'#aaa499';p.stroke();
    }
  }
  const {x:gx,z:gz}=byKey.get('PAI');
  p.save();p.translate(gx,gz);p.rotate(.187);
  rect(p,-24,-33,48,98,mini?'#75786b':'#cabfa9');
  for(const t of [-1,1])for(let z=7;z<=44;z+=18)rect(p,t*16-4.8,z,9.6,15,mini?'#305a46':'#729243','#b7ad8e',.52);
  ring(p,.1,44,7.5,mini?'#305a46':'#5c8939','#4b733a',.85);
  p.restore();
  const {x:px,z:pz}=byKey.get('XT');
  p.save();p.translate(px,pz);p.rotate(.202);
  rect(p,-22.5,-181,45,384,mini?'#345747':'#8ba954');
  rect(p,-160,-25,247,50,mini?'#345747':'#84a251');p.restore();
  p.lineJoin='round';p.lineCap='round';
  for(const w of [0,1,2,3]){
    for(const [type,width,points] of paths){
      const big=type==='avenue'||type==='boulevard',small=type==='path',smooth=type==='axis';
      if(w<3){
        const border=w===0?3.2:w===1?.74:0;
        if(!w&&small)continue;
        const col=w===0?'#adaf99':w===1?'#817b6f':small?'#d6c7a8':smooth?'#b3ada3':big?'#666b70':'#999792';
        if(mini&&w!==2)continue;
        stripe(p,points,width+border,mini?(big?'#67777f':small?'#57695a':'#74827b'):col);
      }else if(big&&!mini){
        stripe(p,points,.26,'#f7ca6f');
        for(const side of [-1,1])for(let i=1;i<=(type==='boulevard'?3:1);i++){
          const shifted=[];
          for(let j=0;j<points.length;j+=2){
            const a=Math.max(0,j-2),b=Math.min(points.length-2,j+2);
            const dx=points[b]-points[a],dz=points[b+1]-points[a+1],r=side*i*3.27/Math.hypot(dx,dz);
            shifted.push(points[j]+dz*r,points[j+1]-dx*r);
          }
          stripe(p,shifted,.22,'#e8e5d6',i===3?[]:[3.4,5.3]);
        }
      }
    }
  }
  if(!mini){
    for(const [x,z,w,a] of [[-155,-614,18,.025],[-113,-605,21,.03],[-379,702,21,.26],[302,313,21,-.57],[-65,679,18,-.38]]){
      p.save();p.translate(x,z);p.rotate(a);
      for(let i=-w/2;i<w/2;i+=1.1)rect(p,-2.7,i,5.4,.52,'#eee9d3');p.restore();
    }
  }
  for(const id of ['Q','XT','BT','YXB','492']){
    const f=byKey.get(id),r=id==='XT'?16.9:id==='BT'?10.2:id==='YXB'?9.2:id==='Q'?22:5;
    if(id==='492')continue;
    ring(p,f.x,f.z,r,mini?'#917d59':'#c2b69f','#958568',.57);
    ring(p,f.x,f.z,r*.83,null,mini?'#bea877':'#9b886f',.39);
  }
  for(const [type,a] of courtsAndWater){
    if(type.startsWith('lake')){
      line(p,a,true);p.lineWidth=3.5;p.strokeStyle=mini?'#61756b':'#afa383';p.stroke();
      fill(p,a,mini?'#377689':'#326974');
      line(p,a,true);p.lineWidth=.7;p.strokeStyle='#7ca29a';p.stroke();
    }else sport(p,type,a);
  }
}

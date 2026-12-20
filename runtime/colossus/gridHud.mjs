import {RANGE} from './rig.mjs';
import {sightGlyph} from './observerMark.mjs';

// A 3 x 3 sector diagram. Each axis uses its own metres-to-pixels
// conversion, including the two axes of a moving pressure ring.
export function createGridHud(){
  const byId=name=>document.getElementById(name);
  const surface=byId('districtDiagram'),p=surface.getContext('2d');
  const id=byId('districtId'),title=byId('districtName'),note=byId('districtData');
  const street=byId('streetStatus'),here=byId('localPeople'),moving=byId('localFlee');
  let last='';
  p.scale(2,2);
  return (plan,g,c,st,phase,ring,observer,team)=>{
    const x=g?.x??c.at[0],z=g?.z??c.at[2],yaw=g?.yaw??c.yaw;
    const zone=plan.sector(x,z),loc=plan.sectors[zone];
    const loss=st.damage||Array(9).fill(0),n=loss.filter(v=>v>.00001).length;
    const percent=v=>v>0&&v<1?'<1%':Math.round(v)+'%';
    const wave=st.wave??0;
    const present=st.crowd?.zones[zone],escaping=st.crowd?.escaping[zone];
    const state=[plan.id,phase,!!team,zone,x.toFixed(1),z.toFixed(1),yaw.toFixed(2),Math.round(wave),Math.round(ring),
      observer?.[0].toFixed(1),observer?.[2].toFixed(1),n,st.transforms,present,escaping,...loss.map(percent)].join('/');
    if(state===last)return;
    last=state;
    id.textContent=loc.code;title.textContent=loc.name;
    street.hidden=present==null;
    if(!street.hidden){
      here.textContent=present;moving.textContent=escaping;
      street.classList.toggle('busy',escaping>0);
    }
    const propagation=ring>0?'波前  '+Math.round(wave).toLocaleString('en-US')+' m':
      wave>0&&wave<RANGE?'空中扩散':'正在起爆';
    note.textContent=phase==='charge'?'冲击半径  '+RANGE.toLocaleString('en-US')+' m':phase==='emerge'?
      propagation:n?
      '本区损失 '+percent(loss[zone])+' · '+n+'/9 区':plan.width+' × '+plan.depth+' m';
    const W=124,H=108,a=W/3,b=H/3;
    const X=v=>W*(.5+v/plan.width),Z=v=>H*(.5+v/plan.depth);
    p.clearRect(0,0,W,H);
    p.textAlign='center';p.textBaseline='middle';p.font='bold 11px Consolas,monospace';
    for(const cell of plan.sectors){
      const l=cell.i%3*a,t=Math.floor(cell.i/3)*b;
      const current=cell.i===zone,m=loss[cell.i],hit=m>.00001;
      p.fillStyle=m>=65?'#ab4129':m>=30?'#86412a':m>=12?'#684434':hit?'#463c38':'#29323d';
      p.fillRect(l+1,t+1,a-2,b-2);
      if(current){
        p.strokeStyle='#ffb475';p.lineWidth=1.25;
        p.strokeRect(l+1.3,t+1.3,a-2.6,b-2.6);
      }
      p.fillStyle=current?'#fff2d8':hit?'#ffc79e':'#b1bdca';
      p.font='bold 11px Consolas,monospace';
      const labelX=current?l+(X(x)-l<a/2?a-10:10):l+a/2;
      const labelY=current?t+(Z(z)-t<b/2?b-9:9):hit?t+11:t+b/2;
      p.fillText(cell.code,labelX,labelY);
      if(hit&&!current){
        p.font='bold 10.5px Consolas,monospace';p.fillStyle='#ffeade';
        p.fillText(percent(m),l+a/2,t+25);
      }
    }
    if(st.lastBlast&&phase!=='charge'){
      const u=X(st.lastBlast[0]),v=Z(st.lastBlast[2]);
      if(ring>0&&wave<RANGE){
        p.beginPath();p.ellipse(u,v,ring*W/plan.width,ring*H/plan.depth,0,0,2*Math.PI);
        p.fillStyle='#ff954325';p.fill();p.strokeStyle='#ffd485';p.lineWidth=1.4;p.stroke();
      }
      p.strokeStyle='#ff874b';p.lineWidth=1.5;p.beginPath();
      p.moveTo(u-2.5,v-2.5);p.lineTo(u+2.5,v+2.5);p.moveTo(u+2.5,v-2.5);p.lineTo(u-2.5,v+2.5);p.stroke();
    }
    if(team){
      p.save();p.fillStyle='#ffab64';p.strokeStyle='#3b1d17';p.lineWidth=.75;
      const size=Math.min(1.58,Math.max(.87,12*W/plan.width));
      for(const {pose:v} of team.members){
        if(!plan.contains(v.x,v.z))continue;
        p.beginPath();p.arc(X(v.x),Z(v.z),size,0,Math.PI*2);p.fill();p.stroke();
      }
      p.restore();
    }
    if(observer)sightGlyph(p,X(observer[0]),Z(observer[2]),X(x),Z(z),true);
    if(plan.contains(x,z)){
      p.save();p.translate(Math.max(5,Math.min(W-5,X(x))),Math.max(6,Math.min(H-6,Z(z))));
      p.rotate(Math.atan2(Math.sin(yaw)/plan.width,-Math.cos(yaw)/plan.depth));
      p.beginPath();p.moveTo(0,-6.5);p.lineTo(4.9,4.7);p.lineTo(0,2.6);p.lineTo(-4.9,4.7);p.closePath();
      p.lineWidth=2.6;p.strokeStyle='#0b1016';p.stroke();p.fillStyle='#fff5d5';p.fill();p.restore();
    }
  };
}

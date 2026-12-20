const $=s=>document.getElementById(s);
const causes={wave:'冲击波',stomp:'踩踏',body:'身体撞击',collapse:'楼体坠落',debris:'碎块',vehicle:'车辆',explosion:'其他爆炸',fall:'地面塌陷'};
const put=(id,value)=>{const el=$(id),v=String(value);if(el.textContent!==v)el.textContent=v;};
export function createReport(focus){
  let active=false,latest=null;
  const list=$('atlasCauses');
  const rows=Object.entries(causes).map(([key,name])=>{
    const row=document.createElement('div');
    row.innerHTML='<span>'+name+'</span><i><em></em></i><b>0</b>';
    list.append(row);
    return {key,bar:row.querySelector('em'),count:row.querySelector('b')};
  });
  function select(show){
    active=show;
    $('atlasLandmarks').setAttribute('aria-pressed',String(!show));
    $('atlasReport').setAttribute('aria-pressed',String(show));
    $('atlasConditions').hidden=!show;
    $('atlasList').hidden=show;
    document.querySelector('#atlasSheet .mapHint').textContent=show?
      '每人只计一次，冲击按事件分别统计':'选择地标或点击地图标记目的地';
  }
  $('atlasLandmarks').addEventListener('click',()=>select(false));
  $('atlasReport').addEventListener('click',()=>select(true));
  $('atlasLatest').addEventListener('click',()=>{if(latest)focus(latest.x,latest.z,4.5);});
  function update(crowd,plan){
    latest=crowd.lastHit;if(!active)return;
    const peak=Math.max(1,...Object.values(crowd.hits));
    put('atlasTotal',crowd.total);put('atlasFleeing',crowd.fleeing);put('atlasRecovered',crowd.recovered+' 次');
    for(const {key,count,bar} of rows){
      const n=crowd.hits[key]||0;
      if(count.textContent!==String(n))count.textContent=n;
      bar.style.width=(100*n/peak)+'%';
    }
    $('atlasLatest').disabled=!latest;
    put('atlasLatest',latest?'最近 · '+plan.sectors[plan.sector(latest.x,latest.z)].code+' '+causes[latest.cause]:'当前还没有冲击记录');
    const route=(crowd.detours?'绕开残骸 '+crowd.detours+' 次。':'')+
      (crowd.descents?'跳下车顶 '+crowd.descents+' 次。':'');
    put('atlasNote','已受冲击 '+crowd.affected+' 人，二次受击 '+(crowd.secondary||0)+' 次。坠物预警 '+crowd.roofWarnings+' 次，因遮挡推迟起身 '+(crowd.heldDown||0)+' 次。'+route);
  }
  return {update,active:()=>active,latest:()=>active?latest:null,reset(){latest=null;select(false);}};
}

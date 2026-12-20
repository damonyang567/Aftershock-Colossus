import {Exposure} from '../../aftershock-src/subframe.js';

// The offline stage owns its interpolation instance. Capture just that
// instance on first schedule, then restore the native class immediately.
// Each boot announces its actual packet format. Other maps and zombies
// continue to use the layouts chosen by the stage.
export function followGrainFormat(stage,s){
  const view=stage.grainRows();
  const schedule=Exposure.prototype.schedule;
  const sync=exposure=>{
    if(s.status?.colossus?.grainLayout===2&&!s.zombies){
      exposure.wide=view.wide=stage.deposits.piles.wide=2;
    }
  };
  function first(...args){
    if(this.stream===view.stream){
      if(Exposure.prototype.schedule===first)Exposure.prototype.schedule=schedule;
      this.schedule=function(...args){
        sync(this);return schedule.apply(this,args);
      };
      sync(this);
    }
    return schedule.apply(this,args);
  }
  Exposure.prototype.schedule=first;
}

// The old high-water mark contains free pages, especially when piles
// are regrouped. Each word describes up to 128 occupied physical slots.
export function rowList(view,limit){
  const n=Math.min(view.held,view.blocks.length);
  let active=0,high=0;
  for(let k=0;k<n;k++){
    const row=view.blocks[k],count=row>>>24;
    active+=count;high=Math.max(high,(row&0xffffff)+count);
  }
  return {blocks:n,active,high,valid:active===view.last&&high<=limit&&n===view.held};
}

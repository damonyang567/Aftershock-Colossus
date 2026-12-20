// This is the only part of the catalogue needed by a worker or a lobby.
// Keep the full invitation secret and strictly separate from public matches.
const roomKey=/^\.solo-da-([1-9][0-9]?)-([0-9a-z]{1,7})-([0-9a-f]{32})(?:-(home|[1-9a-q])(?:-([1-9a-z][0-9a-z]{0,5}))?)?$/;
export function actOf(id){return 1+Math.floor(id>64?(id-65)/4:(id-1)/8);}
export function mapOf(id){
 if(!(id>=1&&id<=96&&Number.isInteger(id)))return 0;
 if(id>=49&&id<=56)return [101,4,5,102][(id-49)>>1];
 if(id>=89&&id<=92)return [101,4,5,102][id-89];
 return [2,101,4,5,102,2,0,2][actOf(id)-1];
}
export function storyRoom(name){
 const m=roomKey.exec(name||'');
 if(!m)return null;
 const id=+m[1],seed=parseInt(m[2],36),map=mapOf(id);
 if(!map||seed>0xffffffff||seed.toString(36)!==m[2]||seed&&m[4])return null;
 if(!m[4])return {id,seed,map};
 // Only a main-story title launch may follow a newer save in transit.
 if(m[4]==='home')return id<=64&&!m[5]?{id,seed,map,home:true}:null;
 const mode=parseInt(m[4],36);
 if(!m[5])return {id,seed,map,mode};
 // Only a rehearsal carries this optional set number. Existing modes,
 // saved runs and packed clock progress keep their original meaning.
 if(mode<3&&/^p[1-9a-o]$/.test(m[5]))return {id,seed,map,mode,study:parseInt(m[5][1],36)};
 // During a failed local rebuild Spawn can replace the whole page.
 // The fresh private invitation must carry the same clock and tools.
 const n=parseInt(m[5],36),ms=Math.floor(n/2048);
 if(mode<3||!ms||ms>600000||n.toString(36)!==m[5])return null;
 return {id,seed,map,mode,spent:ms/1000,used:(n>>>2)&511,leg:1+((n>>>1)&1),repair:!!(n&1)};
}
export function storyName(id,seed=0,mode=0,carry){
 if(!mapOf(id)||seed!==(seed>>>0)||!Number.isInteger(mode)||mode<0||mode>26||seed&&mode)return null;
 let tail='';
 if(carry?.home){
  if(id>64||seed||mode||carry.leg||carry.study!=null)return null;
  tail='-home';
 }else if(carry?.study!=null){
  if(mode<1||mode>2||carry.leg||!Number.isInteger(carry.study)||carry.study<1||carry.study>24)return null;
  tail='-p'+carry.study.toString(36);
 }else if(carry?.leg){
  const {leg,spent,used,repair}=carry;
  if(mode<3||leg!==1&&leg!==2||!(spent>0&&spent<=600)||!Number.isInteger(used)||used<0)return null;
  // Round up to the millisecond. Reconnecting can never buy extra time.
  const packed=Math.ceil(spent*1000-1e-7)*2048+Math.min(511,used)*4+(leg-1)*2+(repair?1:0);
  tail='-'+packed.toString(36);
 }
 const nonce=Array.from(crypto.getRandomValues(new Uint32Array(4)),n=>n.toString(16).padStart(8,'0')).join('');
 return '.solo-da-'+id+'-'+seed.toString(36)+'-'+nonce+(mode?'-'+mode.toString(36):'')+tail;
}

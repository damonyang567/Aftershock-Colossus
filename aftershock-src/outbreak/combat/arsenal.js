// Outbreak v3 magazines, upgrade curve and Gale weights. The starter
// triggers and pump land on whole 50 ms writer steps. At shoot()'s 2.25x
// head damage, Ember clears a 100 HP walker and Dusk clears a 122 HP one.
// IDs are also used by the view, sound and recovery snapshots. Only the two
// ordinary slots are replaceable. Aftershock's launcher always lives in slot 2.
const patterns = [
  {name:"EMBER",type:"RIFLE",frame:0,size:26,damage:45,delay:.1,duration:1.15},
  {name:"DUSK",type:"PISTOL",frame:1,size:12,damage:58,delay:.15,duration:.85},
  {name:"ROCKET",type:"LAUNCHER",energy:"rocket",frame:2,size:1,damage:420,delay:.52,duration:1.65,radius:5},
  {name:"SALT KITE",weight:21,frame:1,size:20,damage:48,delay:.1,duration:.8,paint:2525578,light:6881261,fins:3},
  {name:"COPPER LARK",weight:18,frame:0,size:36,damage:42,delay:.08,duration:1.2,paint:12210736,light:16755529,fins:5},
  {name:"FROST CHOIR",weight:14,frame:0,size:18,damage:106,delay:.175,duration:1.1,paint:10403798,light:7719679,fins:2},
  {name:"BELLFALL",type:"RESONATOR",weight:12,frame:0,size:9,damage:151,delay:.3,duration:1.35,paint:7349566,light:16750689,fins:2,patternId:"bell"},
  {name:"LOOMSWIFT",type:"DOUBLE BEAT",weight:13,frame:0,size:32,damage:45,delay:.125,duration:1.05,paint:1537129,light:9764797,fins:5,patternId:"shuttle",pairGap:.05},
  {name:"WICK MOTH",type:"FLUTTER",weight:10,frame:1,size:22,damage:56,delay:.095,duration:.9,paint:4215163,light:16764275,fins:4,patternId:"moth"},
  {name:"ORCHID FLARE",weight:9,frame:1,size:14,damage:155,delay:.15,duration:.95,paint:9848414,light:16745429,fins:6,rare:true},
  {name:"NOON TIDE",weight:3,frame:0,size:48,damage:93,delay:.075,duration:1.3,paint:15053903,light:16769925,fins:7,rare:true},
  {name:"MOSS COMET",type:"PULSE PISTOL",energy:"comet",weight:3,frame:1,size:10,damage:345,delay:.2,duration:1.2,light:4390776,rare:true},
  {name:"TIDEGLASS",type:"KATANA",energy:"blade",weight:7,frame:0,size:0,damage:208,delay:.32,duration:0,light:3599103,rare:true,reach:3},
  // Last Ride Out retail/catalog.js and the Outbreak garage rack.
  // Direct purchases have no reel weight and never enter a Gale draw.
  {name:"ZIPLINE",type:"RAPID",frame:0,paint:0xc45125,light:0xffad4b,fins:4,size:38,damage:43,delay:.075,duration:1.25,price:650,refill:250},
  {name:"QUARRY",type:"HEAVY",frame:1,paint:0x395da1,light:0x74d7ff,fins:2,size:11,damage:139,delay:.2,duration:1.05,price:1200,refill:350},
  {name:"SUNSPOT",type:"PULSE",frame:1,energy:"comet",light:0xff7fcf,size:7,damage:245,delay:.25,duration:1.35,price:2800,refill:600},
  {name:"RIVET SUN",type:"SHOTGUN",frame:0,paint:2258290,light:16760150,fins:3,size:7,damage:176,delay:.45,duration:1.35,price:1250}
];
const tiers = [
  {capacity:1,reload:1},
  {capacity:2,reload:.85,prefix:"IRIS",names:["IRIS WAKE","VIOLET PEAL"]},
  {capacity:2.5,reload:.73,prefix:"RIME",names:["FROST CURRENT","GLACIER CHIME"]},
  {capacity:3,reload:.62,prefix:"CINDER",names:["CINDER REEF","SCARLET DRIFT"]},
  {capacity:3.5,reload:.53,prefix:"JADE",names:["JADE SQUALL","FERN FLARE"]},
  {capacity:4,reload:.45,prefix:"SOLAR",names:["SOLAR LOOM","GILDED DUSK"]}
];
const spectrum = [0,12415487,4705535,16735032,11534135,16764487];
const catalog = [];
export function stats(id,tier=0) {
  if (!Number.isInteger(id) || !patterns[id] || !Number.isInteger(tier) || !tiers[tier]) return null;
  const key = id*6+tier;
  if (catalog[key]) return catalog[key];
  const base = patterns[id], upgrade = tiers[tier];
  const name = tier ? upgrade.names[id] || upgrade.prefix+" "+base.name : base.name;
  const w = {...base,id,tier,name,baseName:base.name,rare:!!base.rare,
    type:base.type || (base.rare?"RARE":"GALE"),damage:base.damage*(tier+1),
    size:Math.round(base.size*upgrade.capacity),duration:base.duration*upgrade.reload};
  if (w.energy === "comet") w.radius = 2.65+.55*tier;
  if (tier && w.energy) w.light = spectrum[tier];
  catalog[key] = Object.freeze(w);
  return catalog[key];
}

// Keep every time in seconds and every snapshot value numeric. No closures,
// object references or global random stream are needed to resume a transaction.
export function newArsenal(seed=1) {
  // Keep the original checkpoint column order. Both stock magazines
  // and the launcher start loaded with three more magazines in reserve.
  const a0=patterns[0].size,a1=patterns[1].size,a2=patterns[2].size;
  return {g0:0,t0:0,a0,r0:a0*3,g1:1,t1:0,a1,r1:a1*3,g2:2,t2:0,a2,r2:a2*3,
    slot:0,points:0,cooldown:0,reload:0,cycle:0,post:0,postTime:0,prize:0,
    misses:0,declined:0,seed:seed>>>0,armor:0,shell:0,recharge:0};
}
// The longest timer is 20 s. At 360,000 units/s, one unit is larger
// than a float32 step even at 20 s, so reloading a checkpoint recovers
// the exact integer. Donor decimals and 20/30/60/90/120/144 Hz fit exactly.
const hz = 360000;
const units = seconds => Math.round(seconds*hz);
function active(p,i=p.slot) {
  return stats(p["g"+i],p["t"+i]);
}
export function weapon(p) {
  const i = p.slot;
  return {...active(p),ammo:p["a"+i],reserve:p["r"+i]};
}
function equip(p,id,tier) {
  const i = p.slot, w = stats(id,tier);
  p["g"+i] = id;
  p["t"+i] = tier;
  p["a"+i] = w.size;
  p["r"+i] = 3*w.size;
  p.reload = 0;
  p.cooldown = .18;
  p.draw = .19;
}
// One quote drives the HUD and the accepted spend. Search both ordinary
// slots so an upgraded gun can be refilled without drawing or replacing it.
export function wallOffer(g,kind) {
  const id=kind==='zipline'?13:kind==='quarry'?14:kind==='sunspot'?15:kind==='rivet'?16:0;
  if (!id) return null;
  const base=patterns[id],slot=g.g0===id?0:g.g1===id?1:g.slot;
  const owned=slot<2&&g["g"+slot]===id,refill=owned&&!!base.refill;
  const full=owned&&g["r"+slot]>=3*active(g,slot).size;
  const blocked=g.cycle?'Vesper charging':owned&&!refill?'Already owned':
    full?'Ammo full':slot===2?'Switch off rockets':'';
  return {id,name:base.name,slot,price:refill?base.refill:base.price,refill,owned,full,blocked};
}
export function buyWall(g,kind) {
  const offer=wallOffer(g,kind);
  if (!offer||offer.blocked||!pay(g,offer.price)) return 0;
  if (offer.refill) {
    g["r"+offer.slot]=3*active(g,offer.slot).size;
    return 113;
  }
  equip(g,offer.id,0);
  return 108;
}
function selectable(p,i) {
  return !p.cycle && Number.isInteger(i) && i>=0 && i<=2 && i!==p.slot;
}
// Desktop, pad and phone apply a weapon change before a fresh knife tap.
// A number key for the already equipped slot still allows the knife.
export function drawRequested(p,input) {
  return selectable(p,input.swap?(p.slot+1)%3:input.slot);
}
export function select(p,i) {
  if (!selectable(p,i)) return false;
  p.slot = i;
  p.draw = .19;
  p.reload = 0;
  p.cooldown = .18;
  return true;
}
// Last Ride Out's emergency reserve. Count only time spent completely
// unarmed, including the step that spent the last round. A blade, even
// stowed, always leaves a usable weapon. Normal reload timing still applies.
export function emergencyAmmo(g,dt) {
  if (g.cycle || g.a0 || g.r0 || g.a1 || g.r1 || g.a2 || g.r2 ||
      active(g,0).energy==='blade' || active(g,1).energy==='blade') {
    g.emptyDelay=0;
    return false;
  }
  const elapsed=units(g.emptyDelay||0)+units(dt);
  if (elapsed<=4*hz) {
    g.emptyDelay=elapsed/hz;
    return false;
  }
  g.emptyDelay=0;
  g.r1=12;
  return select(g,1);
}
export function reload(p,instant=false) {
  const i = p.slot, w = active(p);
  if (p.cycle || p.reload || !p["r"+i] || p["a"+i] >= w.size) return false;
  if (instant) refill(p);
  else p.reload = w.duration;
  return true;
}
function refill(p) {
  const a = "a"+p.slot, r = "r"+p.slot;
  const n = Math.min(p[r],active(p).size-p[a]);
  p[a] += n;
  p[r] -= n;
}
// Outbreak shoot() measures the alternating gap after spending a round.
// A guest can supply the map's Vesper interval for the long beat. Round
// it on the same clock as the writer, including on partial magazines.
export function shotInterval(w,ammo,delay=w.delay) {
  return w.pairGap && (w.size-ammo)%2 ? w.pairGap : units(delay)/hz;
}
export function fire(p) {
  if (p.cooldown > 0 || p.reload || p.cycle) return null;
  const w = active(p), a = "a"+p.slot;
  if (w.energy !== "blade") {
    if (p[a] <= 0) return null;
    p[a]--;
  }
  const delay = shotInterval(w,p[a]);
  // Even a full step of carry cannot spend both halves of a pair at once.
  p.cooldown = Math.max(1,units(p.cooldown+delay))/hz;
  return {...w,ammo:p[a],reserve:p["r"+p.slot]};
}

export function gain(p,amount) {
  if (!Number.isSafeInteger(amount) || amount <= 0 || !Number.isSafeInteger(p.points+amount)) return 0;
  p.points += amount;
  return amount;
}
function pay(p,amount) {
  if (!Number.isSafeInteger(p.points) || p.points < amount) return false;
  p.points -= amount;
  return true;
}
// Hit credit belongs to the target, even when another survivor finishes it.
// Only the remaining base value and one finishing bonus are paid on death.
export function award(p,enemy,finish="",multiplier=1) {
  const paid = enemy.credit || 0;
  if (paid >= 100) return 0;
  const dead = enemy.dead || enemy.hp <= 0;
  if (!dead && paid+10 >= 100) return 0;
  // The live contact path supplies a boolean head flag. Donor replays
  // use the named finish from run.js. Close Call is a knife finish only.
  const bonus = finish === "head" || finish === true ? 25 : finish === "close" ? 40 : 0;
  const amount=gain(p,(dead ? 100-paid+bonus : 10)*multiplier);
  if (amount) enemy.credit = dead ? 100 : paid+10;
  return amount;
}
export function clearBonus(p,wave) {
  return gain(p,50*wave);
}
// Last Ride Out's free ammunition drop loads the weapons as well as the
// reserves. Leave an unneeded drop for the next survivor. Vesper already
// returns its print full, so the slot in the machine doesn't count.
export function collectAmmo(g) {
  let changed=false;
  for (let i=0;i<3;i++) {
    if (g.cycle && i===g.slot) continue;
    const size=active(g,i).size;
    if (!size || g['a'+i]>=size && g['r'+i]>=3*size) continue;
    g['a'+i]=size;
    g['r'+i]=3*size;
    changed=true;
  }
  if (changed) g.reload=g.emptyDelay=g.dry=0;
  return changed;
}
// Last Ride Out encounters/scoring.js restockState, with the launcher slot.
export function restockState(g) {
  if (g.reload) return 'wait';
  return [0,1,2].every(i=>g.cycle&&i===g.slot||g['r'+i]>=active(g,i).size*3)?'full':'open';
}
export function restock(p,free=false) {
  if (!free && restockState(p)!=='open') return false;
  let changed = false;
  for (let i=0;i<3;i++) {
    // Vesper owns this slot until it returns the upgraded weapon full.
    if (p.cycle && i===p.slot) continue;
    const full = 3*active(p,i).size;
    if (p["r"+i] >= full) continue;
    if (!changed && !free && !pay(p,100)) return false;
    p["r"+i] = full;
    changed = true;
  }
  return changed;
}
const shellCost = [1500,4000,8000], blockSeconds = [0,20,12,7];
export function perk(p,id) {
  if (id === "armor" && !p.armor && pay(p,1750)) {
    p.armor = 1;
    return true;
  }
  if (id !== "shell" || p.shell >= 3 || !pay(p,shellCost[p.shell])) return false;
  if (p.shell) p.recharge = Math.round(units(p.recharge)*blockSeconds[p.shell+1]/blockSeconds[p.shell])/hz;
  p.shell++;
  return true;
}
export function incoming(p,amount) {
  if (!(amount > 0)) return 0;
  if (p.shell && !p.recharge) {
    p.recharge = blockSeconds[p.shell];
    return 0;
  }
  return p.armor ? Math.ceil(.7*amount) : amount;
}

export function upgradePrice(p) {
  const tier = p["t"+p.slot];
  return tier < 5 ? (tier+1)*1000 : 0;
}
export function vesper(p) {
  const price = upgradePrice(p);
  if (p.cycle || !price || !pay(p,price)) return false;
  p.reload = 0;
  p.cycle = 2.8;
  return true;
}
// Match the reel and its price card. Declines and both held prints
// change the real odds. Looking at the card never advances the run seed.
function eligible(p,id) {
  const item=patterns[id];
  return item.weight && id!==p.declined && id!==p.g0 && id!==p.g1 &&
    (p.misses<3 || item.rare);
}
// Outbreak galePost uses the same candidates for the draw and preview.
// Keep the original catalog order so saved seeds still pick the same gun.
export function galePool(p) {
  const pool=[];
  for(let id=3;id<patterns.length;id++)if(eligible(p,id))pool.push(stats(id));
  return pool;
}
export function galeOdds(p) {
  let all=0,rare=0;
  for(let id=3;id<patterns.length;id++)if(eligible(p,id)){
    all+=patterns[id].weight;
    if(patterns[id].rare)rare+=patterns[id].weight;
  }
  return Math.round(100*rare/all);
}
export function keepFee(tier) {
  // 60% of the cumulative Vesper spend, not of the next upgrade.
  return 300*tier*(tier+1);
}
export function coil(p) {
  if (p.cycle || !upgradePrice(p)) return false;
  equip(p,p['g'+p.slot],p['t'+p.slot]+1);
  return true;
}
function draw(p) {
  let total = 0;
  const pool = galePool(p);
  for (const item of pool) total += item.weight;
  // Mix adjacent player seeds before sampling. A new seed is consumed only
  // on a paid draw, never by the preview, HUD or an unsuccessful interaction.
  p.seed = (Math.imul(p.seed,1664525)+1013904223)>>>0;
  let h = Math.imul(p.seed^(p.seed>>>16),0x7feb352d);
  h = Math.imul(h^(h>>>15),0x846ca68b);
  let ticket = ((h^(h>>>16))>>>0)/4294967296*total;
  for (const item of pool) if ((ticket -= item.weight) < 0) return item.id;
}
function closePost(p) {
  p.post = 3;
  p.postTime = .48;
  p.prize = 0;
}
export function gale(p,keepTier=false,free=false) {
  if (p.cycle || p.slot === 2) return false;
  if (p.post === 0) {
    if (keepTier || !free && !pay(p,500)) return false;
    p.prize = draw(p);
    p.post = 1;
    p.postTime = 2.85;
    return true;
  }
  if (p.post !== 2) return false;
  const tier = keepTier ? p["t"+p.slot] : 0;
  if (keepTier && !tier || !pay(p,keepFee(tier))) return false;
  equip(p,p.prize,tier);
  closePost(p);
  return true;
}
export function passPost(p) {
  if(p.post!==2)return false;
  p.declined=p.prize;
  closePost(p);
  return true;
}
function tickPost(p,ticks) {
  // Consume leftover time across phase edges, including a long recovery step.
  while (p.post && ticks >= units(p.postTime)) {
    ticks -= units(p.postTime);
    if (p.post === 1) {
      p.declined = 0;
      p.misses = patterns[p.prize].rare ? 0 : p.misses+1;
      p.post = 2;
      p.postTime = 10;
    } else if (p.post === 2) {
      passPost(p);
    } else {
      p.post = p.postTime = 0;
    }
  }
  if (p.post) p.postTime = (units(p.postTime)-ticks)/hz;
}
function remaining(time,ticks) {
  return Math.max(0,units(time)-ticks)/hz;
}
export function tickArsenal(p,dt,held=false,instant=false,switching=false) {
  if (!Number.isFinite(dt) || dt <= 0) return;
  const ticks = units(dt);
  if (p.post) tickPost(p,ticks);
  if (p.recharge) p.recharge = remaining(p.recharge,ticks);
  if (p.draw) p.draw = remaining(p.draw,ticks);
  const before = units(p.cooldown);
  p.cooldown = Math.max(0,before-ticks)/hz;
  if (p.cycle) {
    p.cycle = remaining(p.cycle,ticks);
    if (!p.cycle) {
      equip(p,p["g"+p.slot],p["t"+p.slot]+1);
      p.cooldown = .2;
    }
    return;
  }
  // Selection is a key edge in Last Ride Out. It cancels even the
  // last fraction of a magazine before this step can transfer rounds.
  if (switching) {p.reload=0;return;}
  let start=0;
  if (!p.reload && !p.cooldown && !p["a"+p.slot] && p["r"+p.slot]) {
    reload(p,instant);
    start=Math.max(0,before);
  }
  // Automatic reload follows the last cooldown. Manual reload overlaps it.
  const ready=p.reload&&!instant?Math.max(before,start+units(p.reload)):before;
  if (p.reload) {
    // Snap can arrive while the old magazine is already out. Use the
    // same reserve-limited refill as a fresh instant reload.
    p.reload = instant ? 0 : remaining(p.reload,ticks-start);
    if (!p.reload) refill(p);
  }
  // Preserve the fractional interval across the magazine boundary too.
  // The first post-reload round still waits for the entire reload. Only
  // a held trigger can carry the leftover time into the next interval.
  if (held && !p.reload && ready>0 && ready<ticks) {
    p.cooldown = Math.max(-.05,(ready-ticks)/hz);
  }
}

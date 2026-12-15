// ===== MAPA, COLISÃO E ESTADO =====
const key = (x,y) => x + ',' + y;
const inR = (x,y,[a,b,w,h]) => x>=a && y>=b && x<a+w && y<b+h;

const LAND  = [[5,4,27,20],[4,8,2,12],[9,3,14,2],[10,23,13,4],[36,8,10,12],[38,7,6,14],[3,28,4,3],[29,28,5,3],
  [10,31,14,10],[8,33,3,6],[29,33,16,10],[31,32,12,2],[7,46,18,9],[9,45,13,2],[31,48,14,7],[33,47,10,9]];
const HOLES = [[7,10,3,2],[19,49,3,2]];            // laguinhos
const PLATS = [[20,5,8,4,[23,24]],[32,33,8,5,[35,36]]];   // morros: x, y, largura, altura, escada
const PEN = [20,11,9,8], GATE = [20,14];          // cercado
const HOUSE = {x:12, y:9, door:14};
const NESTS = [[21,12],[22,12],[23,12],[21,17],[22,17]];
const BIN = [11,10], STALL = [17,18], STALL_Y = 11;

// interior da casa: fica fora do mapa, na mesma grade
const ROOM = {x:60, y:6, w:9, h:7, door:[64,12]};
const KITCHEN=[65,9], BED=[61,7], DRESSER=[63,7], ROOM_SOLID=[[61,7],[62,7],[63,7],[67,7],[65,9],[66,9],[61,11]];
const inside = () => S.px>55*T;
const has = (l,x,y) => l.some(([a,b])=>a===x&&b===y);
const npcAt = (x,y) => NPCS.find(n=>n.x===x&&n.y===y);
const isWater = (x,y) => x<55 && !isLand(x,y) && !isBridge(x,y);
const canMax = () => S.up.regador2 ? 40 : CAN_MAX;

const isLand = (x,y) => LAND.some(r=>inR(x,y,r)) && !HOLES.some(r=>inR(x,y,r));
const inPen = (x,y) => inR(x,y,PEN);
const isFence = (x,y) => inPen(x,y) && !inR(x,y,[PEN[0]+1,PEN[1]+1,PEN[2]-2,PEN[3]-2]) && !(x===GATE[0]&&y===GATE[1]);
const plat = (x,y) => PLATS.find(p=>inR(x,y,p));
const isStair = (x,y) => { const p=plat(x,y); return !!p && y===p[1]+p[3]-1 && p[4].includes(x); };
const isCliff = (x,y) => { const p=plat(x,y); return !!p && y===p[1]+p[3]-1 && !p[4].includes(x); };
const elev = (x,y) => plat(x,y) ? 1 : 0;
const bridgeAt = (x,y) => BRIDGES.find(b => b.v ? x===b.x && y>=b.y && y<b.y+b.len : y===b.y && x>=b.x && x<b.x+b.len);
const isBridge = (x,y) => !!bridgeAt(x,y);
const aberta = b => b.id==='pomar' ? S.bridge : !!S.pontes[b.id];
const ilhaEm = (x,y) => ILHAS.find(i=>inR(x,y,i.r));
const naIlha = (id,x,y) => inR(x,y,ILHAS.find(i=>i.id===id).r);
const isPath = (x,y) => (x===HOUSE.door && y>HOUSE.y && y<HOUSE.y+4);
const hash = (x,y) => { let h = (x*374761393 + y*668265263)|0; h = Math.imul(h^(h>>>13),1274126177); return ((h^(h>>>16))>>>0)/4294967296; };

const SOLID_OBJ = {tree:1, small:1, apple:1, bush:1, rock:1, rock2:1, chest:1, chest2:1, sun:1};
let S = null, objAt = new Map(), placedAt = new Map();
const reindex = () => { objAt = new Map(S.objs.map(o=>[key(o.x,o.y),o])); placedAt = new Map(S.placed.map(o=>[key(o.x,o.y),o])); };

function newState(){
  const objs = [];
  const add = (t, list) => list.forEach(([x,y]) => objs.push({t,x,y,...(t==='tree'||t==='small'||t==='apple'?{hp:3}:{}), ...(t==='apple'||t==='bush'?{fruit:true}:{})}));
  add('tree',  [[6,6],[9,5],[5,13],[6,17],[19,21],[24,21],[30,9],[30,20],[12,25],[20,25],[38,9],[43,18],[4,29],[31,29]]);
  add('small', [[7,8],[11,5],[5,20],[8,21],[27,22],[30,17],[17,24],[37,16],[44,12]]);
  add('apple', [[18,5],[22,22],[40,11],[43,9],[39,17],[42,14]]);
  add('bush',  [[21,6],[26,6],[14,25],[37,12],[41,19]]);
  add('rock',  [[26,7],[29,21],[44,16]]);
  add('rock2', [[10,8],[17,22],[38,18]]);
  add('sun',   [[11,8],[18,9],[24,6],[40,8]]);
  add('chest', [[41,9]]);
  add('log',   [[8,7],[16,21],[28,20]]);
  add('weed',  [[10,13],[17,14],[7,15],[18,17],[12,22],[29,12],[26,20],[16,13]]);
  add('mush',  [[22,7],[8,5],[29,18],[39,13]]);
  const soil = {};
  for (let y=15;y<17;y++) for (let x=9;x<13;x++) soil[key(x,y)] = {wet:false, crop:y===15?'trigo':null, age:x<11?2:1};
  return {v:1, day:1, min:6*60, coins:30, energy:100, can:CAN_MAX, slot:0, bar:['sTrigo','sBeterraba','sAbobora','maca'], placed:[], seen:{}, rain:false, px:HOUSE.door*T+8, py:(HOUSE.y+1)*T+12, dir:0,
    inv:{sTrigo:6, sBeterraba:2, maca:2}, objs, soil, up:{}, hearts:{}, orders:{}, talk:{}, deco:1, today:0, pontes:{}, bridge:false, eggs:[1,1,0,0,0], chest:false,
    hens:[{x:24.5,y:14.5},{x:23,y:15.5}], cows:[{x:25.5,y:16,milk:true}], q:0, stats:{}};
}

function solid(x,y){
  const pl = placedAt.get(key(x,y)); if (pl && ITEMS[pl.id].solid) return true;
  if (x>=55) return !(x===ROOM.door[0]&&y===ROOM.door[1]) && (x<=ROOM.x||x>=ROOM.x+ROOM.w-1||y<=ROOM.y||y>=ROOM.y+ROOM.h-1||has(ROOM_SOLID,x,y));
  if (npcAt(x,y)) return true;
  const br = bridgeAt(x,y); if (br) return !aberta(br);
  if (!isLand(x,y)) return true;
  if (isFence(x,y) || isCliff(x,y)) return true;
  if (x>HOUSE.x && x<HOUSE.x+5 && y<=HOUSE.y && y>HOUSE.y-4) return true;
  if (x>=25 && x<=27 && (y===11||y===12)) return true;                       // galinheiro
  if (x===BIN[0]&&y===BIN[1] || STALL.includes(x)&&y===STALL_Y) return true;
  if (NESTS.some(n=>n[0]===x&&n[1]===y)) return true;
  const o = objAt.get(key(x,y));
  return !!(o && SOLID_OBJ[o.t] && !o.stump);
}
function canStand(px,py){
  let e = -1;
  for (const x of [Math.floor((px-4)/T), Math.floor((px+3.9)/T)]) for (const y of [Math.floor((py-5)/T), Math.floor((py-.1)/T)]) {
    if (solid(x,y)) return false;
    if (isStair(x,y)) continue;
    if (e>=0 && e!==elev(x,y)) return false;
    e = elev(x,y);
  }
  return true;
}
const stepOK = (x,y,a,b) => !solid(a,b) && (isStair(x,y)||isStair(a,b)||elev(x,y)===elev(a,b));

// busca em largura: caminho até o alvo, ou até um vizinho dele quando é sólido
function findPath(sx,sy,tx,ty,beside){
  const prev = new Map([[key(sx,sy),null]]), q=[[sx,sy]];
  while (q.length) {
    const [x,y] = q.shift();
    const near = Math.abs(x-tx)+Math.abs(y-ty);
    if (beside ? near===1 : near===0) {
      const out=[]; let k=key(x,y);
      while (prev.get(k)) { out.unshift(k.split(',').map(Number)); k=prev.get(k); }
      return out;
    }
    for (const [dx,dy] of [[0,1],[0,-1],[-1,0],[1,0]]) {
      const a=x+dx,b=y+dy,k=key(a,b);
      if (a<0||b<0||a>=ROOM.x+ROOM.w||b>=MH||prev.has(k)||!stepOK(x,y,a,b)) continue;
      prev.set(k,key(x,y)); q.push([a,b]);
    }
  }
  return null;
}
const freeGrass = (x,y) => isLand(x,y) && !solid(x,y) && !objAt.has(key(x,y)) && !placedAt.has(key(x,y)) && !S.soil[key(x,y)] && !inPen(x,y) && !isPath(x,y) && !isStair(x,y) && !isStair(x,y-1);

// faz brotar coisas em espaços livres
function grow(t,max,n,r=[4,4,42,22]){
  let have=S.objs.filter(o=>o.t===t&&inR(o.x,o.y,r)).length;
  for(let i=0;i<80&&n>0&&have<max;i++){
    const x=r[0]+Math.floor(Math.random()*r[2]), y=r[1]+Math.floor(Math.random()*r[3]);
    if(freeGrass(x,y)&&y!==HOUSE.y+1&&!(x>6&&x<19&&y>12&&y<21&&Math.random()<.85)&&!(inside()?false:Math.hypot(x*T+8-S.px,y*T+8-S.py)<20)){ S.objs.push({t,x,y}); reindex(); n--; have++; }
  }
}
function brotar(dia){                              // cada ilha com o que é dela
  const I=id=>ILHAS.find(i=>i.id===id).r, k=dia?1:3;
  grow('flor',16,5*k,I('flores')); grow('weed',4,2*k,I('flores')); grow('rock',9,2*k,I('pedras')); grow('rock2',6,2*k,I('pedras')); grow('mush',3,k,I('pedras'));
  grow('weed',5,2*k,I('sol')); grow('log',3,k,I('sol')); grow('mush',5,k,I('tesouro')); grow('flor',5,k,I('tesouro'));
}
function povoar(){                                 // coloca árvores e pedras nas ilhas novas (também em fazendas antigas)
  const add=(t,l)=>l.forEach(([x,y])=>{ if(!objAt.has(key(x,y))) S.objs.push({t,x,y,...(['tree','small','apple'].includes(t)?{hp:3}:{}),...(t==='apple'||t==='bush'?{fruit:true}:{})}); });
  add('tree',[[11,32],[22,32],[21,40],[30,40],[43,34],[8,47],[23,54],[32,49],[43,49],[32,54],[43,54]]);
  add('small',[[9,35],[12,40],[44,38],[31,42],[24,48],[8,53],[35,48],[40,48],[35,55],[41,55]]);
  add('apple',[[10,54],[23,46],[34,52],[42,52]]); add('bush',[[22,37],[10,38],[17,54],[36,50],[40,50]]);
  add('sun',[[13,37],[14,33],[18,32],[9,46],[12,45],[17,45],[20,46],[37,50],[39,50]]);
  add('rock',[[33,34],[38,34],[36,35],[41,33],[42,39],[34,40],[39,41]]); add('rock2',[[30,34],[38,36],[40,38],[33,39],[43,41]]);
  add('chest2',[[38,52]]); reindex(); brotar();
}
function canPlace(x,y,it){
  if(x>=55 ? (solid(x,y)||placedAt.has(key(x,y))||y>=ROOM.door[1]||(x===ROOM.door[0]&&y===ROOM.door[1]-1)||(it.id&&['cerca','colmeia','aspersor'].includes(it.id))) : !freeGrass(x,y)) return false;
  if(it.solid) for(const o of Net.others.values()) if(o.x+5>x*T&&o.x-5<x*T+T&&o.y>=y*T&&o.y-6<=y*T+T) return false;
  return !it.solid || S.px+5<x*T || S.px-5>x*T+T || S.py<y*T || S.py-6>y*T+T;
}

// pedido do dia de cada vizinho
function newOrders(faltam){
  for(const n of NPCS){ if(faltam&&S.orders[n.id]) continue; const ok=n.pede.filter((id,i)=>i<3||S.seen[id]), id=ok[Math.floor(Math.random()*ok.length)], q=ITEMS[id].sell>30?1+Math.floor(Math.random()*2):2+Math.floor(Math.random()*3);
    S.orders[n.id]={id, q, pay:Math.round(ITEMS[id].sell*q*1.6/5)*5+10, done:false}; }
}

const SAVE = 'vale-do-broto-v1';
function save(){ if(Net.guest&&Net.on) return; try { localStorage.setItem(SAVE, JSON.stringify(S)); } catch(e){} }
function load(){ try { const s = JSON.parse(localStorage.getItem(SAVE)); if(!s||s.v!==1) return null;
  const d={up:{},hearts:{},orders:{},talk:{},deco:1,today:0,placed:[],seen:{},pontes:{},bar:['sTrigo','sBeterraba','sAbobora','maca']}; for(const k in d) s[k]??=d[k];      // saves antigos
  s.objs=s.objs.filter(o=>!npcAt(o.x,o.y)); for(const n of NPCS) delete s.soil[key(n.x,n.y)];
  return s; } catch(e){ return null; } }

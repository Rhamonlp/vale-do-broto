// ===== LÓGICA E DESENHO =====
const cv = document.getElementById('cv'), g = cv.getContext('2d');
const IMG = {};
let VW=320, VH=180, SC=3, playing=false, modal=false, clock=0, camX=0, camY=0, fade=0, fading=false;
let ground, wetDirt, houseImg;
const keys = new Set(), parts=[], pops=[];
const P = {act:null, at:0, path:null, then:null, moving:false, hold:0};
const DIRS = [[0,1],[0,-1],[-1,0],[1,0]];
const rnd = (a,b) => a+Math.random()*(b-a);
const mk = (w,h) => { const c=document.createElement('canvas'); c.width=w; c.height=h; return c; };
const spr = (c,s,cx,cy,x,y,w=1,h=1) => c.drawImage(IMG[s],cx*T,cy*T,w*T,h*T,Math.round(x),Math.round(y),w*T,h*T);

function resize(){
  const d=window.devicePixelRatio||1, W=innerWidth*d, H=innerHeight*d;
  SC=Math.max(1,Math.round(Math.min(Math.max(W/350,W<H?W/210:0),H/200)));
  VW=Math.ceil(W/SC); VH=Math.ceil(H/SC); cv.width=VW; cv.height=VH;
  cv.style.width=VW*SC/d+'px'; cv.style.height=VH*SC/d+'px'; SC/=d;
}

// autotile por quadrantes de 8px (bloco 3x3 + cantos internos do tile 8,4)
function auto(c,s,has,x,y){
  if(!has(x,y)) return;
  for(const qx of [0,1]) for(const qy of [0,1]){
    const dx=qx?1:-1, dy=qy?1:-1, h=has(x+dx,y), v=has(x,y+dy), d=has(x+dx,y+dy);
    let tx=1,ty=1;
    if(h&&v){ if(!d){tx=8;ty=4;} } else { if(!h) tx=qx?2:0; if(!v) ty=qy?2:0; }
    c.drawImage(IMG[s],tx*T+qx*8,ty*T+qy*8,8,8,x*T+qx*8,y*T+qy*8,8,8);
  }
}
const hasSoil = (x,y) => !!S.soil[key(x,y)];
const hasWet = (x,y) => !!S.soil[key(x,y)]?.wet;

function buildStatic(){
  wetDirt=mk(IMG.dirt.width,IMG.dirt.height); let c=wetDirt.getContext('2d');
  c.drawImage(IMG.dirt,0,0); c.globalCompositeOperation='source-atop'; c.fillStyle='rgba(122,72,74,.42)'; c.fillRect(0,0,999,999);
  IMG.wet=wetDirt;
  houseImg=mk(96,96); c=houseImg.getContext('2d');
  for(let i=0;i<6;i++){ const sx=(i===0?0:i===5?2:1)*T; c.drawImage(IMG.house,sx,54,16,10,i*T,86,16,10); c.drawImage(IMG.house,sx,54,16,10,i*T,76,16,10); }
  c.fillStyle='#f6e3a1'; c.fillRect(4*T+3,82,10,8); spr(c,'house',1,0,4*T,78);
  spr(c,'house',3,1,2*T,80);
  for(let i=0;i<6;i++) for(let r=0;r<5;r++) spr(c,'roof',i===0?0:i===5?2:1,r,i*T,10+r*T);
  spr(c,'roof',6,0,3.5*T,18);
}
function buildGround(){
  ground=mk(MW*T,MH*T); const c=ground.getContext('2d');
  for(let y=0;y<MH;y++) for(let x=0;x<MW;x++){
    auto(c,'grass',isLand,x,y);
    let inner=true; for(let a=-1;a<2;a++) for(let b=-1;b<2;b++) if(!isLand(x+a,y+b)) inner=false;
    const h=hash(x,y);
    if(inner && h<.3) spr(c,'grass',Math.floor(h*20)%6,h*50%1<.5?5:6,x*T,y*T);
  }
  for(const [px,py,pw,ph,st] of PLATS){
  for(let y=0;y<ph;y++) for(let x=0;x<pw;x++) spr(c,'hills',x===0?0:x===pw-1?2:1,y===0?0:y===ph-1?2:1,(px+x)*T,(py+y)*T);
  for(let i=0;i<2;i++) for(let r=0;r<3;r++) spr(c,'hills',9+i,4+r,(st[0]+i)*T,(py+ph-2+r)*T);
  }
  for(let i=0;i<3;i++) spr(c,'paths',0,i,HOUSE.door*T,(HOUSE.y+1+i)*T);
  // florzinhas fixas
  for(let y=4;y<MH;y++) for(let x=3;x<MW;x++) { const h=hash(x+91,y+17); if(h<.035 && freeGrass(x,y)) spr(c,'biom',6,h*400%2<1?2:3,x*T,y*T); }
  for(const k in S.soil){ const [x,y]=k.split(',').map(Number); auto(c,'dirt',hasSoil,x,y); }
  for(const k in S.soil){ const [x,y]=k.split(',').map(Number); if(hash(x,y)<.4) spr(c,'dirt',Math.floor(hash(y,x)*4),4,x*T,y*T); auto(c,'wet',hasWet,x,y); }
}

// ---------- efeitos ----------
function burst(x,y,cols,n=8,up=30){ for(let i=0;i<n;i++) parts.push({x:x+rnd(-5,5),y:y+rnd(-4,2),vx:rnd(-25,25),vy:rnd(-up*1.6,-up*.5),g:120,l:rnd(.3,.6),c:cols[i%cols.length],s:i%3?1:2}); }
// fumacinha que sai dos pés: nasce pequena, cresce, sobe um pouco e some
const fumaca=[];
function rastro(o,x,y,d,mv,dt){
  if(!mv){ o.fum=.09; return; }                     // a primeira sai logo que começa a andar
  if((o.fum=(o.fum||0)+dt)<.085) return; o.fum=0; o.lado=-(o.lado||1);
  const [dx,dy]=DIRS[d], l=o.lado*2.5;
  for(const r of [rnd(3,4.2),rnd(1.6,2.8)]) fumaca.push({x:x-dx*4+(dy?l:0)+rnd(-2.5,2.5), y:y-dy*2-1+(dx?l*.4:0)+rnd(-2,1), vx:-dx*rnd(3,9)+rnd(-5,5), vy:-dy*rnd(2,5)-rnd(4,10), t:0, v:rnd(.4,.62), r});
}
const BOLA=[[[0,0,1,1]],[[-1,-1,2,2]],[[-1,-2,2,4],[-2,-1,4,2]],[[-2,-3,4,6],[-3,-2,6,4]],[[-2,-4,4,8],[-4,-2,8,4],[-3,-3,6,6]]];
function drawFumaca(add,room){
  for(const f of fumaca) if((f.x>55*T)===room) add(f.y-2,()=>{
    const p=f.t/f.v, n=Math.max(1,Math.min(4,Math.round(f.r*(.45+p*.65)))), x=Math.round(f.x), y=Math.round(f.y), chuva=S.rain&&!room;
    g.globalAlpha=.7*(1-p*p); g.fillStyle=chuva?'#8fc4c4':'#d9c79c'; for(const [a,b,w,h] of BOLA[n]) g.fillRect(x+a,y+b+1,w,h);
    g.fillStyle=chuva?'#d8f3ee':'#fffaf0'; for(const [a,b,w,h] of BOLA[n]) g.fillRect(x+a,y+b,w,h); g.globalAlpha=1; });
}
function pop(id,n,x,y){ pops.push({id,n,x,y,t:0}); }
function give(id,n,x,y){ S.inv[id]=(S.inv[id]||0)+n; pop(id,n,x,y); UI.hud(); }
function quest(k,n=1){
  S.stats[k]=(S.stats[k]||0)+n;
  let won=0, q;
  while((q=QUESTS[S.q])&&(S.stats[q.k]||0)>=q.n){ won+=q.coins; S.q++; }   // conta também o que foi feito antes
  if(won){ S.coins+=won; Som.play('quest'); UI.toast(S.q<QUESTS.length?`Missão cumprida! +${won} moedas`:'Todas as missões cumpridas! O vale agradece.'); }
  UI.hud();
}

// ---------- ações ----------
function tool(kind,row){
  if(S.energy<ENERGY[kind]){ UI.toast('Sem energia. Coma uma maçã ou vá dormir.'); Som.play('no'); return false; }
  S.energy-=ENERGY[kind]; P.act=row; P.at=0; UI.hud(); return true;
}
function animalAt(wx,wy,r=13){
  for(const c of S.cows) if(Math.hypot(c.x*T-wx,(c.y*T-6)-wy)<r+4) return ['cow',c];
  for(const h of S.hens) if(Math.hypot(h.x*T-wx,(h.y*T-5)-wy)<r-3) return ['hen',h];
  return null;
}
// retorna o que há no tile, sem agir (para clique e destaque)
function special(x,y){
  const pl=placedAt.get(key(x,y));
  if(pl){ if(pl.id==='colmeia'&&pl.mel) return 'mel'; return cur().id==='machado'?'guardar':null; }
  if(x>=55) return has([BED,[BED[0]+1,BED[1]]],x,y)?'cama':x===DRESSER[0]&&y===DRESSER[1]?'comoda':x===KITCHEN[0]&&y===KITCHEN[1]?'cozinha':null;
  if(npcAt(x,y)) return 'npc';
  if(y<=HOUSE.y&&y>HOUSE.y-2&&x===HOUSE.door) return 'porta';
  if(x===BIN[0]&&y===BIN[1]) return 'venda';
  if(STALL.includes(x)&&y===STALL_Y) return 'loja';
  if(NESTS.some((n,i)=>n[0]===x&&n[1]===y)) return 'ninho';
  const br=bridgeAt(x,y); if(br&&!aberta(br)) return 'ponte';
  const o=objAt.get(key(x,y)); if(o&&!o.stump&&o.t!=='sun') return 'obj';
  const s=S.soil[key(x,y)], id=cur().id;
  if(s&&(ripe(s)||(id==='regador'&&!s.wet)||(cur().crop&&!s.crop))) return 'solo';
  if(id==='regador'&&S.can<canMax()&&isWater(x,y)) return 'agua';
  return null;
}
const ripe = s => s.crop && s.age>=CROPS[s.crop].stages.length-1;

function act(x,y,an){
  if(P.act!==null) return;
  const cx=x*T+8, cy=y*T+8, slot=cur(), sp=special(x,y), k=key(x,y);
  an = an || (sp?null:animalAt(cx,cy));
  if(an){
    const [t,a]=an;
    if(t==='hen'){ Som.play('hen'); pops.push({heart:1,x:a.x*T,y:a.y*T-14,t:0}); return; }
    if(!a.milk){ Som.play('moo'); pops.push({heart:1,x:a.x*T,y:a.y*T-20,t:0}); UI.toast('Ela já deu leite hoje.'); return; }
    if(!S.inv.capim){ Som.play('moo'); UI.toast('A vaca quer capim. Colha os matinhos verdes pelo vale.'); return; }
    S.inv.capim--; a.milk=false; Som.play('moo'); give('leite',1,a.x*T,a.y*T-20); quest('leite'); return;
  }
  if(sp==='porta') return warp(true);
  if(sp==='cama') return UI.sleep();
  if(sp==='cozinha') return UI.open('cozinha');
  if(sp==='guardar'){ const o=placedAt.get(k); S.placed.splice(S.placed.indexOf(o),1); reindex(); Som.play('pick'); return give(o.id,1,cx,cy-6); }
  if(sp==='mel'){ placedAt.get(k).mel=0; Som.play('pick'); return give('mel',1,cx,cy-8); }
  if(sp==='comoda'){ S.deco=(S.deco+1)%3; Som.play('plant'); return UI.toast(['Quarto verde-broto','Quarto azul-lago','Quarto rosa-amora'][S.deco]); }
  if(sp==='npc'){ Som.play('sel'); return UI.talk(npcAt(x,y),true); }
  if(sp==='venda') return UI.open('vender');
  if(sp==='loja') return UI.open('comprar');
  if(sp==='ponte') return UI.bridge(bridgeAt(x,y));
  if(sp==='ninho'){
    const i=NESTS.findIndex(n=>n[0]===x&&n[1]===y);
    if(!S.eggs[i]) return UI.toast('Ninho vazio. As galinhas botam de manhã.');
    S.eggs[i]=0; Som.play('pick'); { const ouro=Math.random()<.07; give(ouro?'ovoOuro':'ovo',1,cx,cy-6); if(ouro) UI.toast('Um ovo dourado! Que sorte.'); } quest('ovo'); return;
  }
  if(sp==='obj'){
    const o=objAt.get(k), rm=()=>{ const i=S.objs.indexOf(o); if(i>=0) S.objs.splice(i,1); reindex(); };
    if(o.t==='weed'){ rm(); Som.play('pick'); burst(cx,cy,['#6b9d78','#8fc08a']); return give('capim',1,cx,cy-6); }
    if(o.t==='mush'){ rm(); Som.play('pick'); return give((x+y)%4>1?'cogRoxo':'cogumelo',1,cx,cy-6); }
    if(o.t==='flor'){ rm(); Som.play('pick'); burst(cx,cy,['#f3b6b0','#f0e08a','#8fc08a'],6); return give(['florAmarela','florRosa','florAzul'][(x*7+y)%3],1,cx,cy-6); }
    if(o.t==='rock'||o.t==='rock2'){
      if(slot.id!=='enxada') return UI.toast('Use a enxada para quebrar pedras.');
      if(!tool('enxada',0)) return;
      P.hit=()=>{ if(objAt.get(k)!==o) return; o.hp=(o.hp??(o.t==='rock'?3:2))-1; o.shake=.25; Som.play('chop'); burst(cx,cy,['#b9c0b4','#8d978f','#fff'],8); if(o.hp<=0){ rm(); give('pedra',o.t==='rock'?4:2,cx,cy-6); if(Math.random()<(naIlha('pedras',x,y)?.45:.2)){ give('cristal',1,cx,cy-24); UI.toast('Você achou um cristal!'); } } };
      return;
    }
    if(o.t==='log'){ rm(); Som.play('pick'); give('madeira',2,cx,cy-6); return quest('madeira',2); }
    if(o.t==='chest'){
      if(S.chest) return UI.toast('O baú já está vazio.');
      S.chest=true; o.open=.01; Som.play('quest'); S.coins+=200; give('sBeterraba',10,cx,cy-14); UI.toast('Um tesouro! 200 moedas e 10 sementes de beterraba.'); return quest('tesouro');
    }
    if(o.t==='chest2'){
      if(S.pontes.bau) return UI.toast('O grande baú já está vazio.');
      S.pontes.bau=1; o.open=.01; Som.play('quest'); S.coins+=1000; give('cristal',5,cx-10,cy-14); give('sBerinjela',10,cx+10,cy-14); give('estatua',1,cx,cy-26); toBar('estatua'); burst(cx,cy-6,['#f6d978','#fff6dc','#e0a94e'],34,60); UI.toast('O tesouro do vale! 1000 moedas, cristais, sementes e um coelho dourado.'); return quest('tesouro2');
    }
    if(o.fruit && slot.id!=='machado'){ o.fruit=false; Som.play('pick'); burst(cx,cy-12,['#8fc7a0','#bfe0a8']); return give(o.t==='bush'?'amora':'maca',3,cx,cy-16); }
    if(o.t==='bush') return UI.toast(o.fruit?'Guarde o machado para colher as amoras.':'As amoras voltam em alguns dias.');
    if(slot.id!=='machado') return UI.toast('Use o machado para cortar a árvore.');
    if(!tool('machado',4)) return;
    P.hit=()=>{ if(objAt.get(k)!==o||o.stump) return; o.hp-=S.up.machado2?3:1; o.shake=.3; Som.play('chop'); burst(cx,cy-14,['#8fc7a0','#6b9d88','#c69a6d'],10);
      if(o.hp<=0){ o.stump=true; o.back=S.day+4; const n=o.t==='small'?2:4; burst(cx,cy-12,['#8fc7a0','#bfe0a8','#6b9d88'],24,50); give('madeira',n,cx,cy-10); quest('madeira',n); if(o.fruit){o.fruit=false;give('maca',2,cx+8,cy-22);} } };
    return;
  }
  const s=S.soil[k];
  if(s&&ripe(s)){ const c=s.crop; s.crop=null; s.age=0; Som.play('pick'); burst(cx,cy,['#f3e08a','#c0d470']); give(c,(Math.random()<.25?2:1)+(naIlha('sol',x,y)?1:0),cx,cy-8); if(c==='abobora') quest('abobora'); return quest('colher'); }
  if(slot.place){
    if(!S.inv[slot.id]) return UI.toast('Acabou. Faça mais na mochila ou compre na banca.');
    if(!canPlace(x,y,slot)){ Som.play('no'); return UI.toast('Não dá para colocar aqui.'); }
    S.inv[slot.id]--; S.placed.push({id:slot.id,x,y}); reindex(); Som.play('plant'); burst(cx,cy+4,['#e8cfa6','#c69a6d'],6); UI.hud(); return quest('enfeitar');
  }
  if(slot.food) return eat(slot.id);
  if(slot.id==='enxada'){
    if(s) return UI.toast(s.crop?'Já tem algo crescendo aqui.':'Esta terra já está arada.');
    if(!freeGrass(x,y)||elev(x,y)) return Som.play('no');
    if(!tool('enxada',0)) return;
    const row=line(x,y,S.up.enxada2).filter(([a,b])=>freeGrass(a,b)&&!elev(a,b)); P.hit=()=>{ for(const [a,b] of row) if(!S.soil[key(a,b)]) S.soil[key(a,b)]={wet:S.rain,crop:null,age:0}; buildGround(); Som.play('till'); burst(cx,cy+4,['#c69a6d','#e8cfa6','#c0d470']); quest('arar',row.length); };
    return;
  }
  if(slot.id==='regador'){
    if(isWater(x,y)){ S.can=canMax(); P.act=8; P.at=0; P.hit=()=>{Som.play('water');burst(cx,cy,['#c8efe4','#fff'],10);}; UI.toast('Regador cheio.'); return UI.hud(); }
    if(!s) return UI.toast('Regue a terra arada.');
    if(s.wet) return UI.toast('A terra já está molhada.');
    if(S.can<=0){ Som.play('no'); return UI.toast('Regador vazio. Encha no lago ou no mar.'); }
    if(!tool('regador',8)) return;
    const row=line(x,y,S.up.regador2).map(([a,b])=>[a,b,S.soil[key(a,b)]]).filter(q=>q[2]&&!q[2].wet).slice(0,S.can);
    S.can-=row.length; UI.hud();
    P.hit=()=>{ for(const [a,b,q] of row){ q.wet=true; burst(a*T+8,b*T+8,['#9bd4c3','#c8efe4','#fff'],9); } buildGround(); Som.play('water'); quest('regar',row.length); };
    return;
  }
  if(slot.crop){
    if(!s) return UI.toast('Sementes precisam de terra arada. Use a enxada.');
    if(s.crop) return UI.toast('Já tem algo crescendo aqui.');
    if(!S.inv[slot.id]) return UI.toast('Acabaram as sementes. Compre mais na banca.');
    S.inv[slot.id]--; s.crop=slot.crop; s.age=0; Som.play('plant'); burst(cx,cy,['#f3e08a','#e8cfa6'],5); UI.hud(); quest('plantar');
  }
}
function eat(id){
  if(!S.inv[id]) return UI.toast('Você não tem mais '+ITEMS[id].n.toLowerCase()+'.');
  if(S.energy>=100) return UI.toast('Você está cheio de energia.');
  S.inv[id]--; S.energy=Math.min(100,S.energy+ITEMS[id].food); Som.play('plant'); UI.toast(`Que delícia! +${ITEMS[id].food} de energia`); UI.hud();
}
const line = (x,y,up) => { const d=DIRS[S.dir]; return up?[0,1,2].map(i=>[x+d[0]*i,y+d[1]*i]):[[x,y]]; };
function warp(inn){
  if(fading) return; fading=true; keys.clear(); P.path=P.chase=null; Som.play('door'); UI.fade(true,'','',true);
  setTimeout(()=>{ if(inn){ S.px=ROOM.door[0]*T+8; S.py=(ROOM.door[1]-1)*T+12; S.dir=1; } else { S.px=HOUSE.door*T+8; S.py=(HOUSE.y+1)*T+12; S.dir=0; } snap=true; UI.fade(false); fading=false; },260);
}
const pTile = () => [Math.floor(S.px/T), Math.floor((S.py-3)/T)];
function front(){ const [x,y]=pTile(), d=DIRS[S.dir]; return [x+d[0],y+d[1]]; }
function useFront(){
  const [x,y]=front(), [a,b]=pTile(), d=DIRS[S.dir], an=animalAt(S.px+d[0]*14,S.py-6+d[1]*12,14);
  if(!an && !special(x,y) && special(a,b)) return act(a,b);
  act(x,y,special(x,y)?null:an);
}
function face(dx,dy){ S.dir=Math.abs(dx)>Math.abs(dy)?(dx<0?2:3):(dy<0?1:0); }

function click(wx,wy){
  if(P.act!==null) return;
  const x=Math.floor(wx/T), y0=Math.floor(wy/T), [a,b]=pTile();
  const an=animalAt(wx,wy,11); let y=y0;
  // clicar na copa conta como clicar na árvore
  if(!special(x,y)) for(const [ox,oy] of [[0,1]]) { const o=objAt.get(key(x+ox,y+oy)); if(o&&!o.stump&&['tree','small','apple'].includes(o.t)) y=y+oy; }
  if(x===HOUSE.door&&y===HOUSE.y-1) y=HOUSE.y;
  if(an){
    const t=an[1], go=()=>{ face(t.x*T-S.px,t.y*T-S.py); act(x,y,an); };
    if(Math.hypot(t.x*T-S.px,t.y*T-S.py)<26) return go();
    const p=findPath(a,b,Math.floor(t.x),Math.floor(t.y-.1),false); if(p){ P.path=p; P.then=()=>{}; P.chase=[t,go]; } return;
  }
  P.chase=null;
  const d=Math.abs(x-a)+Math.abs(y-b), sp=special(x,y);
  if(d<=1){ if(d) face(x-a,y-b); return act(x,y); }
  const beside=!!sp||solid(x,y), p=findPath(a,b,x,y,beside);
  if(!p) return Som.play('no');
  P.path=p; P.then=sp?()=>{ const [m,n]=pTile(); face(x-m,y-n); act(x,y); }:null; P.mark=[x,y];
}

// ---------- virar o dia ----------
function nextDay(pass){
  if(fading) return; fading=true; P.path=P.chase=P.act=P.hit=null; P.drag=null;
  if(Net.on){ if(!Net.guest) Net.todos({t:'dia',pass}); Net.zz=false; for(const g of Net.conns) g.zz=false; Net.ready=[0,1+Net.conns.length]; if(modal) UI.close(); } keys.clear(); Som.play('sleep');
  UI.fade(true, `Dia ${S.day+1}`, (pass?'Você cochilou de cansaço e acordou em casa.':'Bom dia! O vale acordou.')+(S.today?`<br>Ontem você ganhou ${S.today} moedas em vendas e pedidos.`:''));
  setTimeout(()=>{
    S.energy=pass?60:100; S.px=(BED[0]+1)*T+8+(Net.on?Net.me*T:0); S.py=(BED[1]+1)*T+12; S.dir=0; snap=true;
    if(Net.guest) return UI.hud();
    S.day++; S.min=6*60; S.today=0; S.talk={}; newOrders(); S.rain=Math.random()<.22;
    for(const k in S.soil){ const s=S.soil[k]; if(s.crop&&s.wet) s.age=Math.min(s.age+1,CROPS[s.crop].stages.length-1); s.wet=S.rain; }
    for(const o of S.objs){
      if(o.stump&&S.day>=o.back){ const [a,b]=pTile(); if(!(a===o.x&&b===o.y)){ o.stump=false; o.hp=3; } }
      if((o.t==='apple'||o.t==='bush')&&!o.fruit&&!o.stump&&Math.random()<.45) o.fruit=true;
    }
    grow('weed',12,4); grow('mush',6,2); grow('log',4,1); grow('flor',12,4); grow('rock',7,1); grow('rock2',6,1); brotar(true);
    for(const o of S.placed){ if(o.id==='aspersor') for(let a=-1;a<2;a++) for(let b=-1;b<2;b++){ const s=S.soil[key(o.x+a,o.y+b)]; if(s) s.wet=true; } if(o.id==='colmeia'&&!o.mel){ o.t=(o.t||0)+1; if(o.t>=2){ o.mel=1; o.t=0; } } }
    S.hens.forEach((h,i)=>{ S.eggs[i]=1; }); S.cows.forEach(c=>c.milk=true);
    reindex(); buildGround(); quest('dormir'); save(); UI.hud();
  },900);
  setTimeout(()=>{ UI.fade(false); fading=false; if(S.rain) UI.toast('Está chovendo: a terra já amanheceu regada.'); },2300);
}

// ---------- atualização ----------
let snap=true;
function tryMove(dx,dy){ let m=false; if(dx&&canStand(S.px+dx,S.py)){S.px+=dx;m=true;} if(dy&&canStand(S.px,S.py+dy)){S.py+=dy;m=true;} return m; }
function update(dt){
  clock+=dt;
  for(let i=parts.length;i--;){ const p=parts[i]; p.l-=dt; p.x+=p.vx*dt; p.y+=p.vy*dt; p.vy+=p.g*dt; if(p.l<=0) parts.splice(i,1); }
  for(let i=fumaca.length;i--;){ const f=fumaca[i]; if((f.t+=dt)>=f.v){ fumaca.splice(i,1); continue; } f.x+=f.vx*dt; f.y+=f.vy*dt; f.vx*=1-dt*3; }
  for(let i=pops.length;i--;) if((pops[i].t+=dt)>1.1) pops.splice(i,1);
  for(const o of S.objs){ if(o.shake>0) o.shake-=dt; if(o.open&&o.open<1) o.open=Math.min(1,o.open+dt*2); }
  if(Math.random()<dt*2.2) parts.push({x:HOUSE.x*T+66,y:(HOUSE.y+1)*T-74,vx:rnd(1,5),vy:rnd(-13,-8),g:0,l:1.8,c:'#f4f0e4',s:2});
  if(!Net.guest){ for(const a of S.hens) roam(a,dt,.9,11); for(const a of S.cows) roam(a,dt,.55,18); }
  if(Net.on) Net.andar(dt);
  if(!playing||fading) return;
  if(modal) P.moving=false;                       // sozinho, abrir um painel pausa; em grupo, o tempo corre
  if(!modal||Net.on){ S.min+=dt*MIN_PER_SEC; if(S.min>=24*60){ if(Net.guest) S.min=24*60-1; else return nextDay(true); } }
  if(modal) return;
  P.moving=false;
  if(P.act!==null){ P.at+=dt; if(P.at>.26&&P.hit){ const h=P.hit; P.hit=null; h(); } if(P.at>.46) P.act=null; return; }
  let dx=0,dy=0; const K=(...a)=>a.some(k=>keys.has(k));
  if(K('arrowleft','a'))dx--; if(K('arrowright','d'))dx++; if(K('arrowup','w'))dy--; if(K('arrowdown','s'))dy++;
  const sp=(ITEMS[placedAt.get(key(...pTile()))?.id]?.flat&&!inside()?88:70)*dt;
  if(P.drag&&clock-P.drag.t>.2&&!dx&&!dy){ const wx=P.drag.x/SC+camX-S.px, wy=P.drag.y/SC+camY-S.py+8, l=Math.hypot(wx,wy); P.drag.on=true; if(l>8){ P.path=P.chase=null; face(wx,wy); tryMove(wx/l*sp,wy/l*sp); P.moving=true; } }
  if(dx||dy){ P.path=P.chase=null; face(dx,dy||0); if(dx&&dy){ S.dir=dx<0?2:3; } const l=dx&&dy?.72:1; tryMove(dx*sp*l,dy*sp*l); P.moving=true; }
  else if(P.path){
    if(P.chase&&Math.hypot(P.chase[0].x*T-S.px,P.chase[0].y*T-S.py)<22){ const go=P.chase[1]; P.path=P.chase=null; go(); }
    else if(!P.path.length){ const f=P.then; P.path=P.then=null; if(P.chase){ const [t,go]=P.chase; P.chase=null; if(Math.hypot(t.x*T-S.px,t.y*T-S.py)<34) go(); } else if(f) f(); }
    else { const [x,y]=P.path[0], gx=x*T+8, gy=y*T+12, ex=gx-S.px, ey=gy-S.py, l=Math.hypot(ex,ey);
      if(l<=sp){ S.px=gx; S.py=gy; P.path.shift(); } else { S.px+=ex/l*sp; S.py+=ey/l*sp; face(ex,ey); } P.moving=true; }
  }
  if(P.moving&&(P.st=(P.st||0)+dt)>.26){ P.st=0; Som.play('step'); }
  rastro(P,S.px,S.py,S.dir,P.moving,dt);
  if(inside()){ const [x,y]=pTile(); if(x===ROOM.door[0]&&y===ROOM.door[1]) return warp(false); }
  if(keys.has(' ')||keys.has('e')||P.hold) { if(!P.lock){ P.lock=true; useFront(); } else if(P.act===null && ['enxada','regador','machado'].includes(cur().id) && (P.rep=(P.rep||0)+dt)>.25){ P.rep=0; const [x,y]=front(), o=objAt.get(key(x,y)), id=cur().id, s=S.soil[key(x,y)]; if((id==='machado'&&o&&o.hp>0&&!o.stump)||(id==='enxada'&&freeGrass(x,y)&&!elev(x,y))||(id==='regador'&&s&&!s.wet&&S.can>0)) useFront(); } } else P.lock=false;
}
function roam(a,dt,sp,m){
  a.w=(a.w??rnd(0,3))-dt;
  if(a.w<=0){ if(a.tx!==undefined&&a.tx!==null){ a.tx=null; a.w=rnd(1,4); } else { a.tx=rnd(21.7,27.3); a.ty=rnd(13.6,17.6); a.w=rnd(1,3.5); } }
  if(a.tx==null) return;
  const dx=a.tx-a.x,dy=a.ty-a.y,l=Math.hypot(dx,dy); if(l<.1){ a.tx=null; a.w=rnd(1,4); return; }
  const nx=a.x+dx/l*sp*dt, ny=a.y+dy/l*sp*dt, r=m/32;
  if([nx-r,nx+r].some(x=>solid(Math.floor(x),Math.floor(ny-.15)))||Math.hypot(nx*T-S.px,ny*T-S.py)<r*T+3){ a.tx=null; a.w=rnd(.3,1); return; }
  a.x=nx; a.y=ny; a.flip=dx<0;
}

// ---------- desenho ----------
function shadow(x,y,w){ g.fillStyle='rgba(60,90,70,.22)'; g.fillRect(Math.round(x-w/2+1),Math.round(y-1),w-2,3); g.fillRect(Math.round(x-w/2),Math.round(y),w,1); }
function drawMarker(){
  if(playing&&!modal){ const [x,y]=P.path&&P.mark?P.mark:front(); const hot=special(x,y)||(P.path&&P.mark);
    const id=cur().id; if(hot||(id==='enxada'&&freeGrass(x,y)&&!elev(x,y))){ g.fillStyle=hot?'#fff':'rgba(255,255,255,.6)'; const X=x*T,Y=y*T; for(const [a,b,w,h] of [[0,0,4,1],[0,0,1,4],[12,0,4,1],[15,0,1,4],[0,15,4,1],[0,12,1,4],[12,15,4,1],[15,12,1,4]]) g.fillRect(X+a,Y+b,w,h); } }
}
function drawBridges(c){
  for(const b of BRIDGES){ const ok=aberta(b); for(let i=0;i<b.len;i++){ const p=i===0?0:i===b.len-1?2:1; if(!ok&&p===1) continue; if(b.v) spr(c,'bridge',0,p,b.x*T,(b.y+i)*T); else spr(c,'bridge',2+p,0,(b.x+i)*T,b.y*T); } }
}
const isF=(x,y)=>isFence(x,y)||placedAt.get(key(x,y))?.id==='cerca';
function fence(x,y){ const l=isF(x-1,y),r=isF(x+1,y),u=isF(x,y-1),d=isF(x,y+1); spr(g,'fences',r?(l?2:1):l?3:0,d?(u?1:0):u?2:3,x*T,y*T); }
function drawItem(id,x,y){ const i=ITEMS[id]; if(id==='cerca') fence(x,y); else if(i.tall) spr(g,i.s,i.c,i.r,x*T,y*T-18,1,2); else spr(g,i.s,i.c,i.r,x*T,y*T+(i.light?3:i.s==='itens'&&!i.flat?-2:0)); }
function drawFlat(){ for(const o of S.placed) if(ITEMS[o.id].flat&&(o.x>=55)===(playing&&inside())) drawItem(o.id,o.x,o.y); }
function drawPlaced(add,room){ for(const o of S.placed) if(!ITEMS[o.id].flat&&(o.x>=55)===room) add(o.y*T+(o.id==='cerca'?11:13),()=>{ drawItem(o.id,o.x,o.y); if(o.mel){ const i=ITEMS.mel; g.drawImage(IMG.itens,i.c*T,i.r*T,T,T,o.x*T+3,o.y*T-13-(Math.sin(clock*4)>0?1:0),10,10); } if(o.id==='aspersor'&&playing&&S.min<450&&Math.random()<.25) parts.push({x:o.x*T+8,y:o.y*T+2,vx:rnd(-32,32),vy:rnd(-40,-15),g:110,l:.5,c:'#c8efe4',s:1}); }); }
function ghost(){ const c=cur(); if(!playing||modal||!c.place||P.path||!S.inv[c.id]) return; const [x,y]=front(); if(!canPlace(x,y,c)) return; g.globalAlpha=.55; drawItem(c.id,x,y); g.globalAlpha=1; }
function coelho(x,y,dir,act,at,mv,id){ const X=Math.round(x)-24,Y=Math.round(y)-32; shadow(x,y-1,9);
  if(act!==null) g.drawImage(roupa('actions',id),(at>.22?1:0)*48,(act+dir)*48,48,48,X,Y,48,48);
  else g.drawImage(roupa('hero',id),(mv?2+Math.floor(clock*7)%2:Math.floor(clock*2+id)%2)*48,dir*48,48,48,X,Y-(mv&&Math.floor(clock*14)%2?1:0),48,48);
}
function drawHero(){ coelho(S.px,S.py,S.dir,P.act,P.at,P.moving,Net.on?Net.me:0); }
function drawParts(){ for(const p of parts){ g.globalAlpha=Math.min(1,p.l*3)*(p.g?1:.6); g.fillStyle=p.c; g.fillRect(Math.round(p.x),Math.round(p.y),p.s,p.s); } g.globalAlpha=1; }
function light(x,y,r,c,a){ const q=g.createRadialGradient(x,y,2,x,y,r); q.addColorStop(0,`rgba(${c},${a})`); q.addColorStop(1,`rgba(${c},0)`); g.fillStyle=q; g.fillRect(x-r,y-r,r*2,r*2); }

function lamps(ox,oy,n,room){ for(const o of S.placed) if(ITEMS[o.id].light&&(o.x>=55)===room) light(o.x*T+8-ox,o.y*T+6-oy,50,'255,205,125',.36*n); }
// ---------- interior da casa ----------
function drawRoom(){
  const R=ROOM; camX=(R.x+R.w/2)*T-VW/2; camY=(R.y+R.h/2)*T-VH/2+(VH<260?16:0); const ox=Math.round(camX), oy=Math.round(camY);
  g.setTransform(1,0,0,1,-ox,-oy); g.imageSmoothingEnabled=false; g.fillStyle='#4a3548'; g.fillRect(ox,oy,VW+1,VH+1);
  for(let y=0;y<R.h;y++) for(let x=0;x<R.w;x++){ const X=(R.x+x)*T,Y=(R.y+y)*T, door=R.x+x===R.door[0]&&y===R.h-1;
    if(door){ spr(g,'house',1,2,X,Y); spr(g,'house',3,0,X,Y); continue; }
    spr(g,'house',x===0?0:x===R.w-1?2:1,y===0?1:y===R.h-1?3:2,X,Y); }
  const n=Math.max(0,Math.min(1,(S.min/60-17)/3)), at=(c,r,x,y,w,h)=>spr(g,'furniture',c,r,x*T,y*T,w,h), d=S.deco;
  g.fillStyle=n>.6?'#5f6ea8':n>.2?'#f0b98a':S.rain?'#a9c4c9':'#bfe6e0'; g.fillRect(64*T+3,R.y*T+3,10,11); spr(g,'house',1,0,64*T,R.y*T);
  at(0,0,61.2,5.8); at(2,0,65.1,5.8); at(6,3,66.4,5.95);
  at([3,7,5][d],5,62.5,9.2,2,1);                                             // tapete
  drawFlat(); drawMarker(); ghost();
  const L=[[8*T,()=>at(d,1,61,6.3,1,2)],[8*T,()=>{ at(4,3,62,7); at([3,4,5][d],1,62,6.5); }],[8*T,()=>at(3,2,63,6.9)],[8*T,()=>at(3,0,67,7)],[12*T-2,()=>at(5,0,61,11)],
    [10*T,()=>at(3,3,65,9)],[10*T-1,()=>at(5,2,66,9)],[S.py,drawHero]];
  L.push([10*T+1,()=>g.drawImage(IMG.itens,0,0,T,T,65*T+2,9*T-5,12,12)]); drawPlaced((y,f)=>L.push([y,f]),true); Net.desenhar((y,f)=>L.push([y,f]),true); drawFumaca((y,f)=>L.push([y,f]),true);
  L.sort((a,b)=>a[0]-b[0]).forEach(l=>l[1]()); drawParts();
  if(n>0){ g.globalCompositeOperation='multiply'; g.fillStyle=`rgb(${255-95*n},${255-100*n},${255-55*n})`; g.fillRect(ox,oy,VW+1,VH+1); g.globalCompositeOperation='screen'; light(62*T+8,7*T,70,'255,200,120',.55*n); lamps(0,0,n,true); g.globalCompositeOperation='source-over'; }
}

// ---------- vida no vale ----------
const FLY=Array.from({length:20},(_,i)=>({x:(8+i*9.7%36)*T,y:(8+i*7%46)*T,p:i*1.7,c:['#fff6dc','#f3b6b0','#f0e08a'][i%3]}));
function butterflies(){ for(const f of FLY){ const x=Math.round(f.x+Math.sin(clock*.35+f.p)*34+Math.sin(clock*1.9+f.p)*5), y=Math.round(f.y+Math.cos(clock*.3+f.p*2)*22+Math.sin(clock*3+f.p)*3), o=Math.floor(clock*9+f.p)%2;
  g.fillStyle='rgba(60,90,70,.18)'; g.fillRect(x-1,y+9,3,1); g.fillStyle=f.c; if(o){ g.fillRect(x-2,y-1,2,3); g.fillRect(x+1,y-1,2,3); } else { g.fillRect(x-1,y-2,3,4); } if(o){ g.fillStyle='#8a6a70'; g.fillRect(x,y-1,1,3); } } }
function fireflies(ox,oy,n){ for(let i=0;i<80;i++){ const x=Math.round((6+hash(i,1)*40)*T+Math.sin(clock*.5+i)*16-ox), y=Math.round((7+hash(i,2)*48)*T+Math.cos(clock*.4+i*2)*12-oy), a=Math.max(0,Math.sin(clock*1.6+i*1.3))*n; if(a<.05||x<-9||y<-9||x>VW+9||y>VH+9) continue;
  g.fillStyle=`rgba(240,240,130,${a*.22})`; g.fillRect(x-2,y-1,5,3); g.fillRect(x-1,y-2,3,5); g.fillStyle=`rgba(255,255,190,${a})`; g.fillRect(x,y,1,1); } }
let cloudImg;
function clouds(ox,oy){ if(!cloudImg){ cloudImg=mk(150,64); const c=cloudImg.getContext('2d'); c.fillStyle='#2f5a58'; for(let y=0;y<64;y+=2) for(let x=0;x<150;x+=2) if([[34,36,28,16],[66,28,34,24],[100,34,32,20],[124,40,22,12]].some(([a,b,p,q])=>((x-a)/p)**2+((y-b)/q)**2<1)) c.fillRect(x,y,2,2); }
  g.globalAlpha=.075; for(let i=0;i<9;i++){ const W=MW*T+320; g.drawImage(cloudImg,Math.round((i*230+clock*7)%W-170),i*113%(MH*T-40)); } g.globalAlpha=1; }
// copa das árvores balança com o vento
function tree(c,X,Y,w){ const s=Math.sin(clock*1.3+X*.05+Y*.03)>.55?1:0, W=w*T; g.drawImage(IMG.biom,c*T,20,W,12,X,Y+20,W,12); g.drawImage(IMG.biom,c*T,0,W,20,X+s,Y,W,20); }

function draw(dt){
  if(playing&&inside()) return drawRoom();
  const tx=playing?S.px:(23+Math.sin(clock*.09)*6)*T, ty=playing?S.py-8:(12.5+Math.cos(clock*.07)*2)*T;
  const cl=(v,s,m)=>m<s?(m-s)/2:Math.max(0,Math.min(m-s,v));
  const gx=cl(tx-VW/2,VW,MW*T), gy=cl(ty-VH/2,VH,MH*T), e=snap?1:Math.min(1,dt*7); snap=false;
  camX+=(gx-camX)*e; camY+=(gy-camY)*e;
  const ox=Math.round(camX), oy=Math.round(camY);
  g.setTransform(1,0,0,1,-ox,-oy); g.imageSmoothingEnabled=false;
  const f=Math.floor(clock*3)%4;
  for(let y=Math.floor(oy/T);y<=(oy+VH)/T;y++) for(let x=Math.floor(ox/T);x<=(ox+VW)/T;x++) if(!isLand(x,y)||!isLand(x-1,y)||!isLand(x+1,y)||!isLand(x,y-1)||!isLand(x,y+1)||!isLand(x-1,y-1)||!isLand(x+1,y+1)||!isLand(x-1,y+1)||!isLand(x+1,y-1)) g.drawImage(IMG.water,f*T,0,T,T,x*T,y*T,T,T);
  const bob=Math.sin(clock*1.5)>0?1:0;
  for(const [x,y,c] of [[8,10,7],[33,18,8],[34,17,7],[7,26,8],[25,26,7],[2,12,8],[47,14,8],[20,49,7],[26,33,8],[5,36,7],[46,40,8],[27,50,7],[5,50,8],[29,45,7],[46,52,8],[20,43,7]]) spr(g,'biom',c,4,x*T,y*T+bob);
  for(const [x,y,c] of [[33,9,5],[34,10,6],[2,20,5],[25,29,6],[47,21,5],[16,1,6],[26,40,5],[6,42,6],[34,45,6],[28,56,5],[47,46,5],[12,57,6],[25,30,6]]) spr(g,'biom',c,4,x*T,y*T);
  g.drawImage(ground,0,0);
  drawBridges(g);
  // plantas rasas e marcador de alvo
  drawFlat(); drawMarker(); ghost();
  const L=[]; const add=(y,fn)=>{ if(y>oy-20&&y<oy+VH+100) L.push([y,fn]); };
  for(const k in S.soil){ const s=S.soil[k]; if(!s.crop) continue; const [x,y]=k.split(',').map(Number), c=CROPS[s.crop], st=c.stages[s.age];
    add(y*T+13,()=>{ if(st) spr(g,c.s||'plants',st,c.row,x*T,y*T-3); else { g.fillStyle='#a06a5c'; for(const [a,b] of [[4,5],[10,6],[6,10],[11,11]]) g.fillRect(x*T+a,y*T+b,2,1); } }); }
  for(const o of S.objs){ const X=o.x*T+(o.shake>0?Math.round(Math.sin(o.shake*60)):0), Y=o.y*T; add(Y+14+(o.t==='weed'?-8:0),()=>{
    if(o.stump) return spr(g,'biom',o.t==='small'?3:4,2,X,Y);
    switch(o.t){
      case'tree': shadow(X+8,Y+14,18); return tree(1,X-8,Y-16,2);
      case'apple': shadow(X+8,Y+14,18); return tree(o.fruit?3:1,X-8,Y-16,2);
      case'small': shadow(X+8,Y+11,10); return tree(0,X,Y-18,1);
      case'bush': shadow(X+8,Y+14,14); return spr(g,'biom',o.fruit?0:1,3,X,Y);
      case'rock': return spr(g,'biom',8,1,X,Y);
      case'rock2': return spr(g,'biom',7,1,X,Y);
      case'sun': return spr(g,'biom',8,2,X,Y-18,1,2);
      case'log': return spr(g,'biom',5,2,X,Y);
      case'weed': return spr(g,'biom',6,1,X,Y);
      case'mush': return spr(g,'biom',[5,6,7,8][(o.x+o.y)%4],0,X,Y);
      case'flor': return spr(g,'biom',[7,7,5][(o.x*7+o.y)%3],[2,3,3][(o.x*7+o.y)%3],X,Y);
      case'chest2': return chest(X,Y,S.pontes.bau?Math.round((o.open||1)*4):0);
      case'chest': return chest(X,Y,S.chest?Math.round((o.open||1)*4):0);
    } }); }
  add((HOUSE.y+1)*T-1,()=>{ shadow(HOUSE.x*T+48,(HOUSE.y+1)*T,72); g.drawImage(houseImg,HOUSE.x*T,(HOUSE.y+1)*T-96); });
  const fen=(x,y)=>isFence(x,y);
  for(let y=PEN[1];y<PEN[1]+PEN[3];y++) for(let x=PEN[0];x<PEN[0]+PEN[2];x++) if(fen(x,y)) add(y*T+11,()=>fence(x,y));
  drawPlaced(add,false);
  add(13*T-3,()=>{ shadow(26.5*T,13*T-3,36); g.drawImage(IMG.coop,25*T,10*T); });
  NESTS.forEach(([x,y],i)=>add(y*T+10,()=>spr(g,'nest',S.eggs[i]?2:3,0,x*T,y*T-2)));
  add(BIN[1]*T+14,()=>chest(BIN[0]*T,BIN[1]*T,modal==='vender'?4:0));
  add(STALL_Y*T+14,()=>{ for(const x of STALL){ spr(g,'furniture',3,3,x*T,STALL_Y*T); } spr(g,'plants',0,0,STALL[0]*T,STALL_Y*T-8); spr(g,'plants',0,1,STALL[1]*T,STALL_Y*T-8); });
  for(const h of S.hens) add(h.y*T,()=>{ const w=h.tx!=null, fr=w?Math.floor(clock*8)%4:Math.floor(clock*1.6+h.x)%6?0:1; shadow(h.x*T,h.y*T-1,9); flip(h.flip,h.x*T,()=>g.drawImage(IMG.hen,fr*16,w?16:0,16,16,-8,Math.round(h.y*T)-14,16,16)); });
  for(const c of S.cows) add(c.y*T,()=>{ const w=c.tx!=null, fr=w?Math.floor(clock*4)%2:Math.floor(clock*1.5+c.x)%5?0:2; shadow(c.x*T,c.y*T-1,18); flip(c.flip,c.x*T,()=>g.drawImage(IMG.cow,fr*32,w?32:0,32,32,-16,Math.round(c.y*T)-28,32,32)); if(c.milk&&playing&&Math.sin(clock*3)>-.4) { g.drawImage(IMG.milk,32,0,16,16,Math.round(c.x*T)-5,Math.round(c.y*T)-36,10,10); } });
  if(playing) add(S.py,drawHero);
  Net.desenhar(add,false); drawFumaca(add,false);
  for(const n of NPCS) add((n.y+1)*T-4,()=>{ const X=n.x*T+8, Y=(n.y+1)*T-4, dx=S.px-X, dy=S.py-Y, near=playing&&Math.hypot(dx,dy)<48, dir=near?(Math.abs(dx)>Math.abs(dy)?(dx<0?2:3):dy<0?1:0):0, o=S.orders[n.id];
    shadow(X,Y-1,9); g.drawImage(IMG[n.s],(Math.floor(clock*1.8+n.x)%2)*48,dir*48,48,48,X-24,Y-32,48,48);
    if(playing&&o&&!o.done){ const b=Math.sin(clock*4)>0?1:0, i=ITEMS[o.id]; g.fillStyle='#7d5a52'; g.fillRect(X-9,Y-38-b,18,17); g.fillRect(X-2,Y-21-b,4,3); g.fillStyle='#fff6dc'; g.fillRect(X-8,Y-37-b,16,15); g.fillRect(X-1,Y-22-b,2,2); g.drawImage(IMG[i.s],i.c*T,i.r*T,T,T,X-7,Y-36-b,14,13); } });
  L.sort((a,b)=>a[0]-b[0]).forEach(l=>l[1]());
  drawParts();
  const hr=playing?S.min/60:12; if(!S.rain||!playing){ if(hr<17.5) { clouds(ox,oy); butterflies(); } }
  // noite e chuva
  g.setTransform(1,0,0,1,0,0);
  const m=S.min/60, n=!playing?0:m<7?(7-m)*.12:m>17?Math.min(1,(m-17)/4):0;
  if(S.rain&&playing){ g.fillStyle='rgba(96,120,150,.2)'; g.fillRect(0,0,VW,VH); g.fillStyle='rgba(232,248,250,.6)'; for(let i=0;i<VW*VH/900;i++){ const s=hash(i,7),t=hash(i,3); g.fillRect(Math.floor((s*VW*1.3-clock*40+1e5*VW)%VW),Math.floor((t*VH+clock*(190+s*60)-oy%VH+VH)%VH),1,4); } }
  if(n>0){ const mix=(a,b)=>Math.round(a+(b-a)*n); g.globalCompositeOperation='multiply'; g.fillStyle=`rgb(${mix(255,98)},${mix(m>17&&n<.6?238:255,104)},${mix(m>17&&n<.6?214:255,172)})`; g.fillRect(0,0,VW,VH);
    g.globalCompositeOperation='screen'; for(const [x,y,r,c] of [[(HOUSE.x+4.5)*T-ox,(HOUSE.y+.6)*T-oy,46,'255,196,110'],[S.px-ox,S.py-8-oy,38,'210,170,120'],...[...Net.others.values()].filter(o=>o.x<55*T).map(o=>[o.x-ox,o.y-8-oy,34,'210,170,120'])]){ const q=g.createRadialGradient(x,y,2,x,y,r); q.addColorStop(0,`rgba(${c},${.5*n})`); q.addColorStop(1,`rgba(${c},0)`); g.fillStyle=q; g.fillRect(x-r,y-r,r*2,r*2); }
    lamps(ox,oy,n,false); if(!S.rain&&m>17) fireflies(ox,oy,n);
    g.globalCompositeOperation='source-over'; }
  g.setTransform(1,0,0,1,-ox,-oy);
  for(const p of pops){ const y=Math.round(p.y-Math.min(1,p.t*3)*10-4), x=Math.round(p.x); g.globalAlpha=Math.min(1,(1.1-p.t)*4);
    if(p.heart){ g.fillStyle='#6b4b5b'; for(const [a,b,w,h] of [[-4,0,9,3],[-3,-1,3,6],[1,-1,3,6],[-1,0,3,7]]) g.fillRect(x+a,y+b,w,h); g.fillStyle='#e88f94'; for(const [a,b,w,h] of [[-3,0,3,3],[1,0,3,3],[-2,1,5,3],[0,4,1,1],[-1,3,3,1]]) g.fillRect(x+a,y+b,w,h); }
    else { const i=ITEMS[p.id]; spr(g,i.s,i.c,i.r,x-8,y-8); if(p.n>1){ g.font='12px VT323,monospace'; g.fillStyle='#4a3548'; g.fillText('x'+p.n,x+9,y+5); g.fillStyle='#fff'; g.fillText('x'+p.n,x+8,y+4); } } }
  g.globalAlpha=1;
}
const flip=(f,x,fn)=>{ g.save(); g.translate(Math.round(x),0); if(f) g.scale(-1,1); fn(); g.restore(); };
const chest=(X,Y,fr)=>{ shadow(X+8,Y+14,14); g.drawImage(IMG.chest,fr*48+8,6,32,32,X-8,Y-11,32,32); };

// ---------- dica de ação sobre o alvo ----------
function hint(){
  if(!playing||modal||fading||P.act!==null||P.path) return null;
  let [x,y]=front(); let sp=special(x,y); const d=DIRS[S.dir], an=!sp&&!inside()&&animalAt(S.px+d[0]*14,S.py-6+d[1]*12,14);
  if(an) return [an[0]==='hen'?'Acariciar':an[1].milk?(S.inv.capim?'Dar capim':'Quer capim'):'Acariciar', an[1].x*T, an[1].y*T-(an[0]==='hen'?18:38)];
  if(!sp){ const [a,b]=pTile(); sp=special(a,b); if(!sp) return null; x=a; y=b; }
  const o=objAt.get(key(x,y)), s=S.soil[key(x,y)], ax=cur().id==='machado';
  const t={porta:'Entrar',cozinha:'Cozinhar',guardar:'Guardar',mel:'Pegar mel',cama:'Dormir',comoda:'Mudar cores',npc:'Conversar',venda:'Vender',loja:'Comprar',ponte:'Consertar',agua:'Encher regador',ninho:'Recolher ovo'}[sp]
    || (sp==='solo'?(ripe(s)?'Colher':cur().id==='regador'?'Regar':'Plantar'):null)
    || (o&&({rock:cur().id==='enxada'?'Quebrar':'Precisa da enxada',rock2:cur().id==='enxada'?'Quebrar':'Precisa da enxada',flor:'Colher flor',weed:'Colher capim',mush:'Colher cogumelo',log:'Pegar madeira',chest:S.chest?null:'Abrir',chest2:S.pontes.bau?null:'Abrir'}[o.t] || (o.t.startsWith('chest')?null:ax&&o.t!=='bush'?'Cortar':o.fruit?'Colher fruta':o.t==='bush'?null:'Precisa do machado')));
  if(sp==='ninho'&&!S.eggs[NESTS.findIndex(n=>n[0]===x&&n[1]===y)]) return null;
  const up=sp==='porta'?4:sp==='npc'?(S.orders[npcAt(x,y).id]?.done?16:32):o&&['tree','apple','small'].includes(o.t)?24:o&&o.t.startsWith('chest')?14:6;
  return t&&[t,x*T+8,y*T-up];
}

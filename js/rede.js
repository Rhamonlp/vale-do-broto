// ===== FAZENDA COMPARTILHADA =====
// O navegador de quem cria a sala é o "dono": ele guarda a fazenda e confere cada mudança.
// Os amigos jogam numa cópia e mandam só as diferenças. A conexão é direta (WebRTC, via PeerJS).
const SITE = 'https://vale-do-broto-ruby.vercel.app/';
const REDE_V = 2, MAX_JOG = 4, PREFIXO = 'vale-do-broto-';
const CORES = [null, [196,84,84], [62,128,104], [196,128,50]];        // roupa dos jogadores 2, 3 e 4
const ETIQUETA = ['#5c4e92', '#a84444', '#2f7a5e', '#a3661d'];
const OBJ_T = ['tree','small','apple','bush','rock','rock2','sun','chest','chest2','log','weed','mush','flor'];

const Net = {
  on:false, guest:false, code:'', peer:null, conns:[], up:null, me:0, name:'', others:new Map(), base:null, ep:0, zz:false, ready:[0,1], bolha:new Map(),

  // ---------- fotografia do que é compartilhado: n = números (somam), k = chaves (trocam de valor) ----------
  snap(){
    const n={coins:S.coins,today:S.today}, k={};
    for(const f of ['inv','stats','hearts']) for(const i in S[f]) if(S[f][i]) n[f+':'+i]=+S[f][i];
    for(const f of ['day','q','deco']) k['v:'+f]=JSON.stringify(S[f]);
    for(const f of ['rain','bridge','chest']) k['v:'+f]=JSON.stringify(!!S[f]);
    for(const i in S.soil){ const s=S.soil[i]; k['s:'+i]=JSON.stringify([s.wet?1:0,s.crop||null,s.crop?s.age||0:0]); }
    for(const o of S.objs) k['o:'+key(o.x,o.y)]=JSON.stringify([o.t,o.hp??null,o.fruit??null,o.stump??null,o.back??null]);
    for(const o of S.placed) k['p:'+key(o.x,o.y)]=JSON.stringify([o.id,o.mel||0,o.t||0]);
    S.eggs.forEach((e,i)=>k['e:'+i]=e?'1':'0');
    S.hens.forEach((h,i)=>k['hen:'+i]='1'); S.cows.forEach((c,i)=>k['cow:'+i]=c.milk?'1':'0');
    for(const i in S.orders){ const o=S.orders[i]; k['ord:'+i]=JSON.stringify([o.id,o.q,o.pay,o.done?1:0]); }
    for(const f of ['up','talk','seen','pontes']) for(const i in S[f]) if(S[f][i]) k[f+':'+i]='1';
    return {n,k};
  },
  diff(a,b){
    const d={n:{},k:{}}; let any=false;
    for(const i of new Set([...Object.keys(a.n),...Object.keys(b.n)])){ const v=(b.n[i]||0)-(a.n[i]||0); if(v){ d.n[i]=v; any=true; } }
    for(const i of new Set([...Object.keys(a.k),...Object.keys(b.k)])) if(a.k[i]!==b.k[i]){ d.k[i]=[a.k[i]??null,b.k[i]??null]; any=true; }
    return any?d:null;
  },
  merge(v,d){ for(const i in d.n) v.n[i]=(v.n[i]||0)+d.n[i]; for(const i in d.k) if(d.k[i][1]===null) delete v.k[i]; else v.k[i]=d.k[i][1]; },

  // confere tudo o que chega de fora antes de usar; devolve uma função que aplica, ou null
  readN(i,v){
    if(typeof v!=='number'||!isFinite(v)) return null;
    if(i==='coins'||i==='today') return ()=>{ S[i]+=v; };
    const [f,id]=i.split(':');
    if(!(f==='inv'&&Object.hasOwn(ITEMS,id)||f==='stats'&&QUESTS.some(q=>q.k===id)||f==='hearts'&&NPCS.some(n=>n.id===id||n.id+'g'===id))) return null;
    return ()=>{ S[f][id]=(S[f][id]||0)+v; };
  },
  readK(i,js){
    let v=null; if(js!==null){ if(typeof js!=='string'||js.length>200) return null; try{ v=JSON.parse(js); }catch(e){ return null; } }
    const p=i.indexOf(':'), f=i.slice(0,p), id=i.slice(p+1), num=x=>typeof x==='number'&&isFinite(x), xy=/^\d{1,2},\d{1,2}$/.test(id)?id.split(',').map(Number):null;
    const lista=(L,mapa,novo)=>{ const o=mapa.get(id); if(js===null){ if(o) L.splice(L.indexOf(o),1); } else if(o){ for(const c in novo) o[c]=novo[c]; } else L.push({x:xy[0],y:xy[1],...novo}); };
    if(f==='v'){ if(['rain','bridge','chest'].includes(id)) return ()=>{ S[id]=!!v; }; if(['day','q','deco'].includes(id)&&num(v)&&v>=0) return ()=>{ S[id]=id==='deco'?v%3:Math.floor(v); }; return null; }
    if(f==='s'){ if(!xy) return null; if(js===null) return ()=>{ delete S.soil[id]; };
      if(!Array.isArray(v)||(v[1]!==null&&!Object.hasOwn(CROPS,v[1]))||!num(v[2])) return null;
      const age=v[1]?Math.max(0,Math.min(CROPS[v[1]].stages.length-1,Math.floor(v[2]))):0; return ()=>{ S.soil[id]=Object.assign(S.soil[id]||{},{wet:!!v[0],crop:v[1],age}); }; }
    if(f==='o'){ if(!xy) return null; if(js!==null&&(!Array.isArray(v)||!OBJ_T.includes(v[0]))) return null;
      return ()=>{ const o={}; if(v){ o.t=v[0]; if(num(v[1])) o.hp=v[1]; if(v[2]!==null) o.fruit=!!v[2]; if(v[3]!==null) o.stump=!!v[3]; if(num(v[4])) o.back=v[4]; } lista(S.objs,objAt,o); reindex(); }; }
    if(f==='p'){ if(!xy) return null; if(js!==null&&(!Array.isArray(v)||!Object.hasOwn(ITEMS,v[0])||!ITEMS[v[0]].place)) return null;
      return ()=>{ lista(S.placed,placedAt,v?{id:v[0],mel:v[1]?1:0,t:num(v[2])?v[2]:0}:{}); reindex(); }; }
    if(f==='e') return +id>=0&&+id<NESTS.length?()=>{ S.eggs[+id]=v?1:0; }:null;
    if(f==='hen'||f==='cow'){ const L=f+'s', n=+id; if(!(n>=0&&n<6)||js===null) return null; return ()=>{ if(!S[L][n]) S[L][n]={x:24,y:15.5}; if(f==='cow') S[L][n].milk=!!v; }; }
    if(f==='ord'){ if(!NPCS.some(n=>n.id===id)||!Array.isArray(v)||!Object.hasOwn(ITEMS,v[0])||!num(v[1])||!num(v[2])) return null; return ()=>{ S.orders[id]={id:v[0],q:v[1],pay:v[2],done:!!v[3]}; }; }
    if(f==='pontes'&&(id==='bau'||BRIDGES.some(b=>b.id===id))) return ()=>{ if(v) S.pontes[id]=1; };
    if(['up','talk','seen'].includes(f)&&(Object.hasOwn(ITEMS,id)||NPCS.some(n=>n.id===id)||SHOP.some(s=>s.id===id))) return ()=>{ if(v) S[f][id]=1; else delete S[f][id]; };
    return null;
  },
  read(d){
    if(!d||typeof d.n!=='object'||typeof d.k!=='object'||!d.n||!d.k) return null;
    const fs=[]; for(const i in d.n){ const f=this.readN(i,d.n[i]); if(!f) return null; fs.push(f); }
    for(const i in d.k){ const f=Array.isArray(d.k[i])&&this.readK(i,d.k[i][1]); if(!f) return null; fs.push(f); }
    return fs;
  },
  // aplica no jogo e mostra o efeito do que o amigo fez
  apply(d,fs,quiet){
    const q=S.q; fs.forEach(f=>f());
    const ks=Object.keys(d.k); if(ks.some(k=>k[0]==='s'&&k[1]===':'||k.startsWith('p:')||k.startsWith('o:'))) buildGround();
    if(!quiet&&!fading){
      let n=0; for(const k of ks) if(/^[sop]:/.test(k)&&n++<6){ const [x,y]=k.slice(2).split(',').map(Number); burst(x*T+8,y*T+8,k[0]==='s'?['#c8efe4','#e8cfa6','#c0d470']:['#e8cfa6','#8fc7a0'],6); }
      if(S.q>q){ Som.play('quest'); UI.toast('A turma cumpriu uma missão!'); }
      for(const b of BRIDGES) if(d.k[b.id==='pomar'?'v:bridge':'pontes:'+b.id]) UI.toast(`A ponte da ${b.n} foi consertada!`);
    }
    UI.hud(); UI.refresh();
  },

  // ---------- conexão ----------
  async lib(){ if(window.Peer) return; await new Promise((ok,no)=>{ const s=document.createElement('script'); s.src='js/peerjs.min.js'; s.onload=ok; s.onerror=()=>no(Error('lib')); document.head.append(s); }); },
  novoCodigo(){ const a='ABCDEFGHJKMNPQRSTUVWXYZ23456789', r=crypto.getRandomValues(new Uint8Array(5)); return [...r].map(x=>a[x%a.length]).join(''); },
  abrir(id){ return new Promise((ok,no)=>{ const p=new Peer(id,window.PEER_OPTS||{debug:0}); const t=setTimeout(()=>{ p.destroy(); no(Error('tempo')); },15000);
    p.on('open',()=>{ clearTimeout(t); ok(p); }); p.on('error',e=>{ clearTimeout(t); if(!p.open) p.destroy(); no(e); }); }); },

  async criar(){
    await this.lib(); let code=S.sala||this.novoCodigo(), p=null;
    for(let i=0;i<4&&!p;i++) try{ p=await this.abrir(PREFIXO+code); }catch(e){ if(e.type!=='unavailable-id') throw e; if(i<2) await new Promise(r=>setTimeout(r,2500)); else code=this.novoCodigo(); }
    if(!p) throw Error('sala');
    Object.assign(this,{on:true,guest:false,peer:p,code,me:0,conns:[],others:new Map()}); S.sala=code; save();
    p.on('connection',c=>this.chegou(c)); p.on('disconnected',()=>{ if(this.on&&!p.destroyed) setTimeout(()=>{ try{ p.reconnect(); }catch(e){} },2000); });
    this.ligar();
  },
  chegou(c){
    const g={c,id:0,name:'',view:null,ep:0,seen:Date.now(),st:null,zz:false};
    c.on('data',m=>{ try{ this.doHost(g,m); }catch(e){ console.warn('rede',e); } });
    const fora=()=>this.saiu(g); c.on('close',fora); c.on('error',fora);
    setTimeout(()=>{ if(!g.id) c.close(); },15000);
  },
  saiu(g){ const i=this.conns.indexOf(g); if(i<0) return; this.conns.splice(i,1); this.others.delete(g.id); try{ g.c.close(); }catch(e){} UI.toast(g.name+' saiu da fazenda.'); this.todos({t:'tchau',id:g.id,n:g.name}); this.dormiram(); UI.sala(); },
  todos(m,menos){ for(const g of this.conns) if(g!==menos&&g.c.open) g.c.send(m); },
  inteiro(g,novo){ g.ep++; g.view=this.snap(); g.c.send({t:'ini',ep:g.ep,you:g.id,novo:!!novo,snap:this.diff({n:{},k:{}},g.view)||{n:{},k:{}},min:S.min,host:this.name}); },

  doHost(g,m){                                      // dono recebe de um amigo
    if(!m||typeof m!=='object') return; g.seen=Date.now();
    if(m.t==='oi'&&!g.id){
      const nao=w=>{ g.c.send({t:'nao',w}); setTimeout(()=>g.c.close(),600); };
      if(m.v!==REDE_V) return nao('versao'); if(this.conns.length>=MAX_JOG-1) return nao('cheia');
      g.id=[1,2,3].find(i=>!this.conns.some(h=>h.id===i)); g.name=nomeLimpo(m.name); this.conns.push(g); this.inteiro(g,true);
      UI.toast(g.name+' chegou na fazenda!'); Som.play('quest'); this.todos({t:'ola',n:g.name},g); return UI.sala();
    }
    if(!g.id) return;
    if(m.t==='m') g.st=this.pos(m);
    if(m.t==='p'&&m.ep===g.ep){
      const cur=this.snap(), fs=this.read(m.d);
      const ok=fs&&Object.entries(m.d.k).every(([k,v])=>(cur.k[k]??null)===v[0])&&Object.entries(m.d.n).every(([k,v])=>v>0||(cur.n[k]||0)+v>=0);
      if(!ok) return this.inteiro(g);               // dois mexeram na mesma coisa: vale a versão do dono
      this.apply(m.d,fs); this.merge(g.view,m.d);
    }
    if(m.t==='zz'){ g.zz=!!m.on; this.dormiram(); }
    if(m.t==='fala'){ const x=falaLimpa(m.x); if(x){ this.falou(g.id,x); this.todos({t:'fala',id:g.id,x},g); } }
  },
  pos(m){ const n=(v,a,b)=>typeof v==='number'&&isFinite(v)?Math.max(a,Math.min(b,v)):a; return {x:n(m.x,0,1200),y:n(m.y,0,MH*T),d:Math.floor(n(m.d,0,3)),mv:!!m.mv,a:m.a===null||m.a===undefined?null:[0,4,8].includes(m.a)?m.a:null}; },

  async entrar(code){
    await this.lib(); const p=await this.abrir(); this.code=code;
    await new Promise((ok,no)=>{
      const c=p.connect(PREFIXO+code,{reliable:true,serialization:'json'}), t=setTimeout(()=>{ p.destroy(); no(Error('tempo')); },15000);
      p.on('error',e=>{ clearTimeout(t); if(this.peer!==p){ p.destroy(); no(e); } });
      c.on('open',()=>c.send({t:'oi',name:this.name,v:REDE_V}));
      c.on('data',m=>{ if(!m||typeof m!=='object') return;
        if(m.t==='nao'){ clearTimeout(t); p.destroy(); return no(Error(m.w)); }
        if(m.t==='ini'&&this.peer!==p){ clearTimeout(t); Object.assign(this,{peer:p,up:c,guest:true,on:true}); this.visto=Date.now(); this.doGuest(m); this.ligar(); return ok(); }
        if(this.peer===p) try{ this.doGuest(m); }catch(e){ console.warn('rede',e); } });
      c.on('close',()=>{ clearTimeout(t); if(this.peer===p) this.caiu(); else no(Error('tempo')); });
    });
  },
  doGuest(m){                                       // amigo recebe do dono
    this.visto=Date.now();
    if(m.t==='ini'){
      const fs=this.read(m.snap); if(!fs) return;
      const eu=S&&this.jogando?{px:S.px,py:S.py,dir:S.dir,energy:S.energy,can:S.can,slot:S.slot,bar:S.bar}:{px:(HOUSE.door+1)*T+8,py:(HOUSE.y+2)*T+12};
      const s=newState(), an=this.jogando?[S.hens,S.cows]:[[],[]]; Object.assign(s,{objs:[],soil:{},placed:[],hens:an[0],cows:an[1],inv:{},stats:{},seen:{},coins:0,today:0,eggs:[0,0,0,0,0]},eu);
      S=s; this.ep=m.ep; this.me=m.you; S.min=+m.min||360; P.hit=null; reindex(); fs.forEach(f=>f()); S.stats={...S.stats}; this.base=this.snap();
      if(!this.jogando){ this.jogando=true; start(S,true); UI.toast(`Bem-vindo à fazenda de ${nomeLimpo(m.host)}!`); } else { buildGround(); UI.hud(); UI.refresh(); }
    }
    if(!this.jogando) return;
    if(m.t==='p'){ const fs=this.read(m.d); if(fs){ this.merge(this.base,m.d); this.apply(m.d,fs); } }
    if(m.t==='w'){
      if(typeof m.min==='number'&&Math.abs(m.min-S.min)>2) S.min=m.min;
      const vi=new Set(); for(const j of Array.isArray(m.pl)?m.pl.slice(0,4):[]) if(j.id!==this.me&&Number.isInteger(j.id)&&j.id>=0&&j.id<4){ vi.add(j.id); this.mover(j.id,nomeLimpo(j.n),this.pos(j)); }
      for(const i of this.others.keys()) if(!vi.has(i)) this.others.delete(i);
      if(Array.isArray(m.an)) [...S.hens,...S.cows].forEach((a,i)=>{ const v=m.an[i]; if(Array.isArray(v)&&isFinite(v[0])&&isFinite(v[1])) a.net=[+v[0],+v[1],!!v[2],!!v[3]]; });
      if(Array.isArray(m.zz)&&(m.zz[0]!==this.ready[0]||m.zz[1]!==this.ready[1])){ this.ready=[+m.zz[0]||0,+m.zz[1]||1]; this.esperando(); }
    }
    if(m.t==='dia'){ this.zz=false; nextDay(!!m.pass); }
    if(m.t==='fala'){ const x=falaLimpa(m.x); if(x) this.falou(m.id,x); }
    if(m.t==='ola') UI.toast(nomeLimpo(m.n)+' chegou na fazenda!');
    if(m.t==='tchau') UI.toast(nomeLimpo(m.n)+' saiu da fazenda.');
  },
  async caiu(){
    if(!this.on||this.voltando) return; this.voltando=true; clearInterval(this.tm); try{ this.peer.destroy(); }catch(e){}
    UI.show('Conexão perdida','<p>Tentando voltar para a sala. Se quem criou a sala fechou o jogo, é preciso esperar essa pessoa abrir de novo.</p><div class="acts"><button data-sair>Sair da sala</button></div>','caiu');
    while(this.voltando){ try{ this.peer=null; await this.entrar(this.code); this.voltando=false; if(modal==='caiu'){ modal='voltou'; UI.close(); } UI.toast('Conectado de novo!'); }catch(e){ await new Promise(r=>setTimeout(r,3500)); } }
  },
  mover(id,n,st){ let o=this.others.get(id); if(!o) this.others.set(id,o={id,x:st.x,y:st.y,at:0,a:null}); if(st.a!==null&&o.a===null) o.at=0; Object.assign(o,{n,tx:st.x,ty:st.y,d:st.d,mv:st.mv}); if(st.a!==null) o.a=st.a; },

  ligar(){
    clearInterval(this.tm); this.tm=setInterval(()=>{
      const eu={x:Math.round(S.px*10)/10,y:Math.round(S.py*10)/10,d:S.dir,mv:P.moving,a:P.act}, agora=Date.now();
      if(this.guest){
        if(agora-this.visto>20000) return this.caiu(); if(!this.up.open) return;
        const s=JSON.stringify(eu); if(s!==this.ult||agora-this.ultT>900){ this.ult=s; this.ultT=agora; this.up.send({t:'m',...eu}); }
        if(!fading){ const cur=this.snap(), d=this.diff(this.base,cur); if(d){ this.base=cur; this.up.send({t:'p',ep:this.ep,d}); } }
      } else {
        for(const g of [...this.conns]) if(agora-g.seen>20000) this.saiu(g); else if(g.st) this.mover(g.id,g.name,g.st);
        if(!this.conns.length) return;
        const cur=this.snap(), pl=[{id:0,n:this.name,...eu},...this.conns.filter(g=>g.st).map(g=>({id:g.id,n:g.name,...g.st}))];
        const an=[...S.hens,...S.cows].map(a=>[Math.round(a.x*100)/100,Math.round(a.y*100)/100,a.flip?1:0,a.tx!=null?1:0]);
        for(const g of this.conns) if(g.c.open){ const d=this.diff(g.view,cur); if(d){ g.view={n:{...cur.n},k:{...cur.k}}; g.c.send({t:'p',d}); } g.c.send({t:'w',min:S.min,pl,an,zz:this.ready}); }
      }
    },110); UI.sala();
  },
  parar(){ this.voltando=false; clearInterval(this.tm); const p=this.peer; this.on=false; try{ p&&p.destroy(); }catch(e){} Object.assign(this,{peer:null,conns:[],up:null,zz:false}); this.others.clear(); UI.sala(); },

  // ---------- dormir juntos ----------
  dormir(on){ this.zz=on; if(this.guest) this.up.send({t:'zz',on}); else this.dormiram(); if(on&&!fading) this.esperando(); },
  dormiram(){ if(this.guest||!this.on) return; const n=(this.zz?1:0)+this.conns.filter(g=>g.zz).length, t=1+this.conns.length; this.ready=[n,t]; if(n===t&&n>0) nextDay(false); else this.esperando(); },
  esperando(){ if(this.zz) UI.show('Boa noite',`<p>Na cama: ${this.ready[0]} de ${this.ready[1]}. O dia vira quando todos deitarem.</p><div class="acts"><button data-x>Levantar</button></div>`,'zz'); },
  falou(id,x){ this.bolha.set(id,{x,t:clock+6}); Som.play('sel'); },
  falar(x){ x=falaLimpa(x); if(!x) return; this.falou(this.me,x); if(this.guest) this.up.send({t:'fala',x}); else this.todos({t:'fala',id:0,x}); },

  // ---------- desenho dos amigos ----------
  andar(dt){ for(const o of this.others.values()){ const l=Math.hypot(o.tx-o.x,o.ty-o.y), e=l>60?1:Math.min(1,dt*13); o.x+=(o.tx-o.x)*e; o.y+=(o.ty-o.y)*e; rastro(o,o.x,o.y,o.d,o.mv&&o.a===null,dt); if(o.a!==null&&(o.at+=dt)>.46) o.a=null; }
    if(this.guest) for(const a of [...S.hens,...S.cows]) if(a.net){ const e=Math.min(1,dt*9); a.x+=(a.net[0]-a.x)*e; a.y+=(a.net[1]-a.y)*e; a.flip=a.net[2]; a.tx=a.net[3]?1:null; } },
  desenhar(add,room){ for(const o of this.others.values()) if((o.x>55*T)===room) add(o.y,()=>coelho(o.x,o.y,o.d,o.a,o.at,o.mv,o.id)); },
};
const nomeLimpo = n => String(n??'').replace(/[\p{C}<>&"]/gu,'').trim().slice(0,14)||'Amigo';
const falaLimpa = x => String(x??'').replace(/\p{C}/gu,'').trim().slice(0,60);

// troca a cor da roupa do coelho para cada jogador
const roupas={};
function roupa(folha,id){
  const c=CORES[id]; if(!c) return IMG[folha]; const k=folha+id; if(roupas[k]) return roupas[k];
  const im=IMG[folha], v=mk(im.width,im.height), x=v.getContext('2d'); x.drawImage(im,0,0);
  try{ const d=x.getImageData(0,0,v.width,v.height), a=d.data; for(let i=0;i<a.length;i+=4) if(a[i+3]&&a[i+2]>a[i]+30&&a[i+2]>a[i+1]+30){ const f=a[i+2]/158; for(let j=0;j<3;j++) a[i+j]=Math.min(255,c[j]*f); } x.putImageData(d,0,0); }catch(e){}
  return roupas[k]=v;
}

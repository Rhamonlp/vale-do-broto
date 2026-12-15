// ===== INTERFACE, CONTROLES E INÍCIO =====
const $ = s => document.querySelector(s);
const ico = (i,z=2) => `<i class="ico" style="width:${16*z}px;height:${16*z}px;background:url(assets/${i.s}.png) -${i.c*16*z}px -${i.r*16*z}px/${IMG[i.s].width*z}px auto"></i>`;
let toastT;
const UI = {
  hud(){
    let novo=0; if(!Net.guest) for(const k of COLECAO) if(S.inv[k]>0&&!S.seen[k]) S.seen[k]=novo=1;
    if(novo){ S.stats.colecao=COLECAO.filter(k=>S.seen[k]).length; return quest('colecao',0); }
    $('#bar').innerHTML=slots().map((s,i)=>{ const q=i>2?(S.inv[s.id]||0):s.id==='regador'?S.can:''; return `<button class="slot${i===S.slot?' on':''}${q===0?' zero':''}" data-i="${i}" aria-label="${s.n}" aria-pressed="${i===S.slot}">${ico(s)}<b>${q}</b><small>${i+1}</small></button>`; }).join('');
    $('#toolname').textContent=cur().n;
    $('#coins').textContent=S.coins; $('#en').style.width=S.energy+'%'; $('#en').parentNode.setAttribute('aria-valuenow',S.energy); $('#en').classList.toggle('low',S.energy<25);
    const q=QUESTS[S.q];
    $('#quest').innerHTML=q?`<span>${q.t}</span><b>${Math.min(S.stats[q.k]||0,q.n)}/${q.n}</b>`:'<span>Vida livre no vale</span>';
  },
  time(){ const m=Math.floor(S.min/10)*10; const t=`Dia ${S.day}, ${String(Math.floor(m/60)%24).padStart(2,'0')}:${String(m%60).padStart(2,'0')}`; if(t!==this.last) $('#time').textContent=this.last=t; },
  toast(t){ const e=$('#toast'); e.textContent=t; e.classList.add('on'); clearTimeout(toastT); toastT=setTimeout(()=>e.classList.remove('on'),2600); },
  fade(on,a,b,quick){ const e=$('#fade'); if(on) e.classList.toggle('quick',!!quick); if(on) e.innerHTML=`<h2>${a}</h2><p>${b}</p>`; e.classList.toggle('on',on); },
  show(title,html,kind=true){ if(modal!==kind) $('#panel').scrollTop=0; modal=kind; keys.clear(); P.drag=null; P.hold=0; P.path=null; $('#mt').textContent=title; $('#mb').innerHTML=html; $('#modal').hidden=false; if(!this.semFoco) ($('#mb input')||$('#mb button:not(:disabled)')||$('#mx')).focus({preventScroll:true}); },
  refresh(){ if(['mochila','criar','cozinha','colecao','vender','comprar','fazenda','moveis'].includes(modal)){ this.semFoco=true; this.open(modal); this.semFoco=false; } },
  close(){ const era=modal; if(era==='caiu') return; if(era==='zz'&&Net.zz) Net.dormir(false); modal=false; $('#modal').hidden=true; if(playing) document.activeElement?.blur(); save(); },
  tabs(l,on){ return `<div class="tabs">${l.map(([k,t])=>`<button data-tab="${k}" class="${k===on?'on':''}" aria-pressed="${k===on}">${t}</button>`).join('')}</div>`; },
  recipes(l){ return l.map(r=>{ const it=ITEMS[r.id], ok=Object.entries(r.need).every(([k,n])=>(S.inv[k]||0)>=n);
    return `<div class="row">${ico(it)}<div><b>${it.n}${r.q>1?' x'+r.q:''}</b><span class="need">${Object.entries(r.need).map(([k,n])=>`<em class="${(S.inv[k]||0)>=n?'':'no'}">${ico(ITEMS[k],1)}${ITEMS[k].n} ${S.inv[k]||0}/${n}</em>`).join('')}</span><span>${r.d||`Vale ${it.sell} moedas, +${it.food} de energia`}</span></div><button data-make="${r.id}" ${ok?'':'disabled'}>Fazer</button></div>`; }).join(''); },
  open(tab){
    const BAG=[['mochila','Itens'],['criar','Criar'],['colecao','Coleção']], LOJA=[['comprar','Sementes'],['fazenda','Fazenda'],['moveis','Móveis']];
    const have=Object.keys(ITEMS).filter(k=>S.inv[k]>0); let h='', t='';
    if(tab==='vender'){ t='Baú de vendas'; const l=have.filter(k=>ITEMS[k].sell);
      h=l.length?l.sort((a,b)=>ITEMS[b].sell-ITEMS[a].sell).map(k=>`<div class="row">${ico(ITEMS[k])}<div><b>${ITEMS[k].n}</b><span>Você tem ${S.inv[k]}, vale ${ITEMS[k].sell} cada</span></div><button data-sell="${k}" data-n="1">1</button><button data-sell="${k}" data-n="all">Tudo</button></div>`).join(''):'<p>Nada para vender ainda. Colha, recolha ovos ou corte madeira e volte aqui.</p>'; }
    if(LOJA.some(l=>l[0]===tab)){ t='Banca do vale'; h=this.tabs(LOJA,tab)+SHOP.map((s,i)=>{ if(tab!==(s.movel?'moveis':s.animal||s.up?'fazenda':'comprar')) return ''; const it=s.s?s:ITEMS[s.id], n=s.animal?S[s.animal+'s'].length:S.inv[s.id]||0, full=s.up?S.up[s.id]:s.animal&&n>=s.max; return `<div class="row">${ico(it)}<div><b>${s.n}</b><span>${s.up?(full?'Você já tem esta melhoria':s.d):full?'Não cabe mais no cercado':s.d+'. Você tem '+n}</span></div><button data-buy="${i}" data-n="1" ${full||S.coins<s.price?'disabled':''}>${s.price} moedas</button>${s.animal||s.up?'':`<button data-buy="${i}" data-n="5" ${S.coins<s.price*5?'disabled':''}>x5</button>`}</div>`; }).join(''); }
    if(tab==='mochila'){ t='Mochila'; if(!(S.inv[this.pick]>0)) this.pick=have[0]; const p=this.pick, it=ITEMS[p], use=p&&(it.crop||it.place||it.food);
      h=this.tabs(BAG,tab)+(have.length?`<div class="row pick">${ico(it)}<div><b>${it.n}</b><span>${it.crop?'Plante em terra arada':it.place?'Escolha e posicione. Recolha com o machado':it.food?`+${it.food} de energia. Vale ${it.sell} moedas`:`Vale ${it.sell} moedas`}</span></div>${it.food?`<button data-eat="${p}">Comer</button>`:''}${use?`<button data-bar="${p}">Pôr na barra</button>`:''}</div><div class="bag">`+have.map(k=>`<button data-pick="${k}" class="${k===p?'on':''}">${ico(ITEMS[k])}<b>${S.inv[k]}</b><span>${ITEMS[k].n}</span></button>`).join('')+'</div>':'<p>A mochila está vazia.</p>'); }
    if(tab==='criar'){ t='Mochila'; h=this.tabs(BAG,tab)+this.recipes(CRIAR); }
    if(tab==='cozinha'){ t='Cozinha'; h=this.recipes(COZINHA); }
    if(tab==='colecao'){ t='Mochila'; h=this.tabs(BAG,tab)+`<p>Você descobriu ${COLECAO.filter(k=>S.seen[k]).length} de ${COLECAO.length} itens.</p><div class="bag">`+COLECAO.map(k=>`<div class="${S.seen[k]?'':'hid'}">${ico(ITEMS[k])}<span>${S.seen[k]?ITEMS[k].n:'???'}</span></div>`).join('')+'</div>'; }
    this.show(t,`<p class="purse">${S.coins} moedas</p>`+h,tab);
  },
  sleep(){ this.show('Sua casa','<p>Dormir até amanhã? As plantas regadas crescem durante a noite.</p><div class="acts"><button data-sleep>Dormir</button><button data-x>Ainda não</button></div>'); },
  talk(n,fresh){
    const h=S.hearts[n.id]||0, o=S.orders[n.id], f=n.falas[h<2?0:h<4?1:2]; if(fresh) this.line=f[Math.floor(Math.random()*f.length)];
    const it=ITEMS[o.id], have=S.inv[o.id]||0;
    this.show(n.n,`<div class="who"><span class="face">${ico({s:n.s,c:1,r:1},5)}</span><div><span class="hearts" aria-label="Amizade: ${h} de 5">${[0,1,2,3,4].map(i=>`<i class="${i<h?'f':''}"></i>`).join('')}</span><p>${this.line}</p></div></div>`
      +(o.done?'<p>Pedido de hoje entregue. Amanhã tem outro.</p>':`<div class="row">${ico(it)}<div><b>Pedido: ${o.q}x ${it.n}</b><span>Você tem ${have}. Paga ${o.pay} moedas</span></div><button data-give="${n.id}" ${have<o.q?'disabled':''}>Entregar</button></div>`)
      +(S.inv.buque&&!S.talk[n.id]&&h<5?`<div class="row">${ico(ITEMS.buque)}<div><b>Dar um buquê</b><span>Um presente por dia</span></div><button data-gift="${n.id}">Presentear</button></div>`:'')
      +`<div class="acts">${n.id==='nina'?'<button data-shop>Ver a banca</button>':''}<button data-x>Até logo</button></div>`,'npc');
  },
  // ---------- jogar com amigos ----------
  amigos(erro){
    if(Net.on) return this.show('Sua sala',`<p>Mande este código para até ${MAX_JOG-1} amigos:</p><p class="codigo">${Net.code}</p><ul class="turma">${[[Net.me,Net.name],...(Net.guest?[...Net.others.values()].map(o=>[o.id,o.n]):Net.conns.map(g=>[g.id,g.name]))].sort((a,b)=>a[0]-b[0]).map(([i,n])=>`<li><i style="background:${ETIQUETA[i]}"></i>${n}${i===Net.me?' (você)':''}${i===0?', dono da fazenda':''}</li>`).join('')}</ul>
      <p>${Net.guest?'A fazenda fica salva com quem criou a sala.':'Deixe o jogo aberto enquanto seus amigos jogam: a fazenda fica salva aqui com você.'}</p><div class="acts"><button data-convite>Copiar convite</button><button data-sair>${Net.guest?'Sair da sala':'Fechar a sala'}</button></div>`,'sala');
    if(!window.RTCPeerConnection||/claude/.test(location.hostname)) return this.show('Jogar com amigos',`<p>Salas funcionam no site do jogo:</p><p><a href="${SITE}">${SITE.slice(8,-1)}</a></p>`,'amigos');
    this.show('Jogar com amigos',`<label>Seu nome<input id="nome" maxlength="14" autocomplete="off" value="${Net.name}"></label>
      <div class="dupla"><div><h3>Criar uma sala</h3><p>Seus amigos entram na sua fazenda. Moedas e itens são de todos.</p><button data-criar>Criar sala</button></div>
      <div><h3>Entrar em uma sala</h3><label>Código<input id="cod" maxlength="5" autocomplete="off" autocapitalize="characters" value="${this.convite||''}"></label><button data-entrar>Entrar</button></div></div><p id="aviso" role="status">${erro||''}</p>`,'amigos');
  },
  sala(){ const b=$('#sala'); b.hidden=!Net.on; b.textContent=`Sala ${Net.code}`; $('#falar').hidden=!Net.on; if(modal==='sala'){ this.semFoco=true; if(Net.on) this.amigos(); else this.close(); this.semFoco=false; } },
  falar(){ this.show('Falar com a turma',`<div class="acts">${['Oi!','Vem cá!','Preciso de ajuda','Vamos dormir?','Boa!'].map(x=>`<button data-diz="${x}">${x}</button>`).join('')}</div><label>Escrever<input id="diz" maxlength="60" autocomplete="off"></label><div class="acts"><button data-enviar>Enviar</button></div>`,'falar'); },
  bridge(b){ this.show('Ponte quebrada',`<p><b>${b.n}</b><br>${b.d}</p>`+Object.entries(b.need).map(([k,n])=>{ const t=k==='coins'?S.coins:S.inv[k]||0; return `<div class="row">${k==='coins'?'<i class="moeda"></i>':ico(ITEMS[k])}<div><b>${k==='coins'?'Moedas':ITEMS[k].n}</b><span class="${t>=n?'':'falta'}">${t} de ${n}</span></div></div>`; }).join('')+`<div class="acts"><button data-bridge="${b.id}" ${podePagar(b.need)?'':'disabled'}>Consertar</button><button data-x>Voltar</button></div>`,'ponte'); },
  mapa(){
    this.show('Mapa','<div class="mapa"><canvas></canvas></div><p>Conserte as pontes para chegar às outras ilhas.</p>','mapa'); const c=$('.mapa canvas'), x=c.getContext('2d'), W=MW*T, H=MH*T; c.width=W; c.height=H; x.fillStyle='#9bd4c3'; x.fillRect(0,0,W,H); x.drawImage(ground,0,0); drawBridges(x);
    for(const o of S.objs) if(!o.stump&&['tree','small','apple','bush'].includes(o.t)) o.t==='small'?spr(x,'biom',0,0,o.x*T,o.y*T-18,1,2):o.t==='bush'?spr(x,'biom',0,3,o.x*T,o.y*T):spr(x,'biom',o.t==='apple'?3:1,0,o.x*T-8,o.y*T-16,2,2);
    x.drawImage(houseImg,HOUSE.x*T,(HOUSE.y+1)*T-96);
    const m=$('.mapa'), por=(px,py,e)=>{ e.style.left=px/W*100+'%'; e.style.top=py/H*100+'%'; m.append(e); };
    for(const l of ILHAS){ const b=BRIDGES.find(b=>b.id===l.id), e=document.createElement('span'); e.className='ilha'+(b&&!aberta(b)?' fechada':''); e.textContent=l.n; por((l.r[0]+l.r[2]/2)*T,(l.r[1]+l.r[3]/2)*T,e); }
    for(const [id,px,py] of [...[...Net.others.values()].map(o=>[o.id,o.x,o.y]),[Net.on?Net.me:0,S.px,S.py]]){ const e=document.createElement('i'), dentro=px>55*T; e.style.background=ETIQUETA[id]; por(dentro?HOUSE.door*T+8:px,dentro?HOUSE.y*T:py,e); }
  },
  menu(){ this.show('Pausa',`<p><b>Andar:</b> WASD, setas ou clique no chão. Segure para ir andando.<br><b>Usar:</b> espaço, E ou clique ao lado do coelho.<br><b>Ferramentas:</b> teclas 1 a 7 ou a barra.<br><b>Mochila:</b> tecla B. <b>Mapa:</b> tecla M.</p><p>O jogo salva sozinho neste navegador.</p><div class="acts"><button data-x>Continuar</button><button data-mute>${Som.on?'Desligar som':'Ligar som'}</button><button data-mapa>Ver mapa</button><button data-amigos>${Net.on?'Ver sala':'Jogar com amigos'}</button>${Net.on?'':'<button data-reset>Recomeçar do zero</button>'}</div>`); },
};
// põe um item na barra; sem force, só ocupa um espaço vazio
function toBar(id,force){
  let i=S.bar.indexOf(id);
  if(i<0){ i=S.bar.findIndex(k=>!S.inv[k]); if(i<0&&force) i=S.slot>2?S.slot-3:3; if(i<0) return; S.bar[i]=id; }
  if(force) S.slot=i+3; UI.hud();
}
const podePagar = need => Object.entries(need).every(([k,n])=>(k==='coins'?S.coins:S.inv[k]||0)>=n);
function sel(i){ S.slot=(i+7)%7; Som.play('sel'); UI.hud(); }

$('#modal').addEventListener('click',e=>{
  if(e.target.id==='modal') return UI.close();
  const b=e.target.closest('button'); if(!b) return; const d=b.dataset;
  if('x' in d||b.id==='mx') return UI.close();
  if(d.sell&&!(S.inv[d.sell]>0)) return UI.open('vender');
  if(d.sell){ const n=d.n==='all'?S.inv[d.sell]:1, v=n*ITEMS[d.sell].sell; S.inv[d.sell]-=n; S.coins+=v; S.today+=v; Som.play('coin'); quest('vender',v); UI.hud(); UI.open('vender'); }
  if(d.buy){ const s=SHOP[d.buy], n=+d.n; if(S.coins<s.price*n) return; S.coins-=s.price*n; Som.play('coin');
    if(s.up){ S.up[s.id]=true; if(s.id==='regador2') S.can=40; Som.play('quest'); quest('melhoria'); } else if(s.animal) S[s.animal+'s'].push({x:24,y:15.5,milk:true}); else { S.inv[s.id]=(S.inv[s.id]||0)+n; toBar(s.id); } UI.hud(); UI.open(s.movel?'moveis':s.animal||s.up?'fazenda':'comprar'); }
  if(d.eat){ eat(d.eat); UI.open('mochila'); }
  if('shop' in d) UI.open('comprar');
  if(d.tab) UI.open(d.tab);
  if(d.pick){ UI.pick=d.pick; UI.open('mochila'); }
  if(d.bar){ toBar(d.bar,true); UI.close(); UI.toast(ITEMS[d.bar].n+' na barra.'); }
  if(d.make){ const coz=modal==='cozinha', r=(coz?COZINHA:CRIAR).find(x=>x.id===d.make); if(!Object.entries(r.need).every(([k,n])=>(S.inv[k]||0)>=n)) return;
    for(const k in r.need) S.inv[k]-=r.need[k]; S.inv[r.id]=(S.inv[r.id]||0)+(r.q||1); if(ITEMS[r.id].place) toBar(r.id); Som.play('pick'); UI.toast(`${ITEMS[r.id].n} na mochila!`); quest(coz?'cozinhar':'criar'); UI.open(coz?'cozinha':'criar'); }
  if(d.gift){ const n=NPCS.find(x=>x.id===d.gift); if(!S.inv.buque||S.talk[n.id]) return; S.inv.buque--; S.talk[n.id]=1; S.hearts[n.id]=Math.min(5,(S.hearts[n.id]||0)+1); Som.play('quest'); UI.line='Flores para mim? Vou colocar na janela agora mesmo!'; UI.hud(); UI.talk(n); }
  if(d.give){ const n=NPCS.find(x=>x.id===d.give), o=S.orders[n.id]; if(o.done||(S.inv[o.id]||0)<o.q) return; S.inv[o.id]-=o.q; o.done=true; S.coins+=o.pay; S.today+=o.pay; const h=S.hearts[n.id]=Math.min(5,(S.hearts[n.id]||0)+1);
    Som.play('coin'); UI.line=['Muito obrigado! Era isso mesmo.','Perfeito! Você me salvou hoje.','Que capricho! Vale cada moeda.'][h%3];
    if(h===3&&!S.hearts[n.id+'g']){ S.hearts[n.id+'g']=1; S.inv.sAbobora=(S.inv.sAbobora||0)+5; UI.line='Já somos amigos! Leve 5 sementes de abóbora, presente meu.'; }
    if(h===5&&S.hearts[n.id+'g']!==2){ S.hearts[n.id+'g']=2; S.coins+=200; UI.line='Você é da família. Aceite estas 200 moedas para a fazenda.'; }
    quest('entrega'); UI.hud(); UI.talk(n); }
  if('sleep' in d){ UI.close(); if(Net.on) Net.dormir(true); else nextDay(false); }
  if(d.bridge){ const b=BRIDGES.find(x=>x.id===d.bridge); if(aberta(b)||!podePagar(b.need)) return UI.close();
    for(const k in b.need) if(k==='coins') S.coins-=b.need.coins; else S.inv[k]-=b.need[k];
    if(b.id==='pomar') S.bridge=true; else S.pontes[b.id]=1;
    UI.close(); for(let n=0;n<b.len;n++) burst((b.x+(b.v?0:n))*T+8,(b.y+(b.v?n:0))*T+8,['#c69a6d','#e8cfa6','#fff6dc'],12,45); UI.toast(`Ponte consertada! Explore a ${b.n}.`); quest(b.id==='pomar'?'ponte':'pontes'); UI.hud(); save(); }
  if('mapa' in d) UI.mapa();
  if('amigos' in d) UI.amigos();
  if('criar' in d||'entrar' in d) conectar('criar' in d);
  if('convite' in d){ const u=SITE+'?sala='+Net.code, f=()=>UI.toast('Copie o código: '+Net.code); try{ navigator.clipboard.writeText(`Vem jogar Vale do Broto comigo! Código ${Net.code}: ${u}`).then(()=>UI.toast('Convite copiado!'),f); }catch(e){ f(); } }
  if('sair' in d) sairDaSala();
  if(d.diz||'enviar' in d){ Net.falar(d.diz||$('#diz').value); UI.close(); }
  if('mute' in d){ Som.on=!Som.on; UI.menu(); }
  if('reset' in d) UI.show('Recomeçar?','<p>A fazenda atual será apagada e não dá para recuperar.</p><div class="acts"><button data-x>Manter fazenda</button><button data-wipe>Apagar e recomeçar</button></div>');
  if('wipe' in d){ start(newState()); UI.close(); }
});
$('#modal').addEventListener('keydown',e=>{ if(e.key==='Enter'&&e.target.tagName==='INPUT'){ e.preventDefault(); if(e.target.id==='diz') $('[data-enviar]').click(); if(e.target.id==='cod') conectar(false); } if(e.key==='Escape'&&!playing) UI.close(); });
const NOME='vale-do-broto-nome';
try{ Net.name=nomeLimpo(localStorage.getItem(NOME)||'Coelho'); }catch(e){ Net.name='Coelho'; }
async function conectar(criar){
  const av=$('#aviso'); if(!av||Net.ocupado) return; Net.name=nomeLimpo($('#nome').value); try{ localStorage.setItem(NOME,Net.name); }catch(e){}
  const cod=$('#cod').value.toUpperCase().replace(/[^A-Z0-9]/g,''); UI.convite=cod; if(!criar&&cod.length!==5) return av.textContent='O código tem 5 letras ou números.';
  Net.ocupado=true; av.textContent=criar?'Criando a sala...':'Entrando na sala...'; $('#modal').querySelectorAll('[data-criar],[data-entrar]').forEach(b=>b.disabled=true); if(playing) save();
  try{
    if(criar){ await Net.criar(); if(!playing) start(S); UI.amigos(); }
    else { await Net.entrar(cod); modal='entrou'; UI.close(); }
  }catch(e){ console.warn('sala',e); const t={cheia:'A sala está cheia.',versao:'As versões do jogo são diferentes. Recarreguem a página.','peer-unavailable':'Não achei essa sala. Confira o código e se quem criou está com o jogo aberto.'}[e.type||e.message]||'Não consegui conectar. Confira a internet e tente de novo.'; UI.amigos(t); }
  Net.ocupado=false;
}
function sairDaSala(){ const g=Net.guest; Net.parar(); if(g) location.href=location.pathname; else { modal='sala'; UI.close(); UI.toast('Sala fechada. A fazenda continua com você.'); } }
$('#bar').addEventListener('click',e=>{ const b=e.target.closest('.slot'); if(b){ sel(+b.dataset.i); } });
$('#menu').onclick=()=>UI.menu(); $('#sala').onclick=()=>UI.amigos(); $('#falar').onclick=()=>UI.falar(); $('#bag').onclick=()=>UI.open('mochila'); $('#mapa').onclick=()=>UI.mapa();
const use=$('#use'); use.addEventListener('pointerdown',e=>{ e.preventDefault(); use.setPointerCapture(e.pointerId); P.hold=1; });
['pointerup','pointercancel'].forEach(n=>use.addEventListener(n,()=>setTimeout(()=>P.hold=0,40)));
use.addEventListener('click',e=>{ if(e.detail===0&&playing&&!modal) useFront(); });

addEventListener('keydown',e=>{
  if(!playing||e.ctrlKey||e.metaKey) return; const k=e.key.toLowerCase();
  if(modal){ if(k==='escape'||(k==='m'&&modal==='mapa')||(k==='b'&&['mochila','criar','colecao'].includes(modal))) UI.close();
    if(k==='tab'){ const f=[...$('#modal').querySelectorAll('button:not(:disabled),input,a')], i=f.indexOf(document.activeElement); e.preventDefault(); f[(i+(e.shiftKey?-1:1)+f.length)%f.length]?.focus(); } return; }
  if(fading) return;
  if((k===' '||k==='enter')&&document.activeElement?.tagName==='BUTTON') return;
  if(k==='escape') return UI.menu(); if(k==='b') return UI.open('mochila'); if(k==='m') return UI.mapa(); if(k==='t'&&Net.on){ e.preventDefault(); return UI.falar(); }
  if(k>='1'&&k<='7') return sel(+k-1);
  if([' ','e','w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'].includes(k)){ e.preventDefault(); keys.add(k); }
});
addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
addEventListener('blur',()=>{ keys.clear(); P.hold=0; });
addEventListener('resize',()=>{ resize(); snap=true; });
document.addEventListener('visibilitychange',()=>{ if(document.hidden&&playing) save(); });
cv.addEventListener('pointerdown',e=>{ if(!playing||modal||fading) return; document.activeElement?.blur(); cv.setPointerCapture(e.pointerId); P.drag={x:e.clientX,y:e.clientY,t:clock}; });
cv.addEventListener('pointermove',e=>{ if(P.drag){ P.drag.x=e.clientX; P.drag.y=e.clientY; } });
cv.addEventListener('pointerup',e=>{ const d=P.drag; P.drag=null; if(d&&!d.on&&playing&&!modal&&!fading) click(e.clientX/SC+camX,e.clientY/SC+camY); });
cv.addEventListener('pointercancel',()=>P.drag=null);
cv.addEventListener('wheel',e=>{ if(playing&&!modal&&Math.abs(e.deltaY)>4){ const n=Date.now(); if(n-(UI.w||0)>90){ UI.w=n; sel(S.slot+Math.sign(e.deltaY)); } } },{passive:true});

function start(state,visita){
  S=state; if(!visita) S.stats.colecao=COLECAO.filter(k=>S.seen[k]).length; reindex(); if(!visita) newOrders(true); if(!visita&&!S.v2){ S.v2=1; grow('flor',12,10); grow('rock',6,3); }
  if(!visita&&!S.v3){ const antiga=S.day>1||S.q>0; S.v3=1; povoar(); if(antiga) setTimeout(()=>UI.toast('Novas ilhas apareceram ao sul! Veja no mapa.'),900); } buildGround(); P.act=P.path=P.chase=null; playing=true; modal=false; snap=true;
  document.body.classList.add('play'); Som.start(); UI.hud(); UI.time(); document.activeElement?.blur(); save();
}
let last=0, hintT='';
let ilhaAtual='';
function chegada(){ if(inside()) return; const [x,y]=pTile(), l=ilhaEm(x,y); if(l&&isLand(x,y)&&l.id!==ilhaAtual){ if(ilhaAtual&&!fading) UI.toast(l.n); ilhaAtual=l.id; } }
function showHint(){ const h=hint(), e=$('#hint'), t=h?h[0]:''; if(t!==hintT){ hintT=t; e.textContent=t; e.classList.toggle('on',!!t); } if(h) e.style.transform=`translate(${Math.round((h[1]-Math.round(camX))*SC)}px,${Math.round((h[2]-Math.round(camY))*SC)}px) translate(-50%,-100%)`; }
const plaquinhas=[0,1,2,3].map(()=>{ const e=document.createElement('div'); e.className='placa'; e.append(document.createElement('p'),document.createElement('b')); $('#hud').prepend(e); return e; });
function nomes(){
  const aqui=inside();
  plaquinhas.forEach((e,i)=>{ const eu=i===Net.me, o=eu?{x:S.px,y:S.py,n:Net.name}:Net.others.get(i), b=Net.bolha.get(i), fala=b&&b.t>clock?b.x:'', ver=Net.on&&o&&(o.x>55*T)===aqui&&(!eu||fala);
    e.hidden=!ver; if(!ver) return; const [p,n]=e.children; if(p.textContent!==fala) p.textContent=fala; p.hidden=!fala; if(n.textContent!==o.n) n.textContent=o.n; n.hidden=eu; n.style.background=ETIQUETA[i];
    e.style.transform=`translate(${Math.round((o.x-Math.round(camX))*SC)}px,${Math.round((o.y-20-Math.round(camY))*SC)}px) translate(-50%,-100%)`; });
}
function loop(t){ const dt=Math.min(.05,(t-last)/1000||0); last=t; update(dt); draw(dt); if(playing){ UI.time(); showHint(); nomes(); chegada(); } Som.music(); requestAnimationFrame(loop); }

Promise.all(SHEETS.map(n=>new Promise((ok,no)=>{ const i=new Image(); i.onload=()=>{IMG[n]=i;ok();}; i.onerror=()=>no(n); i.src=`assets/${n}.png`; }))).then(()=>{
  const old=load(); S=old||newState(); reindex(); resize(); buildStatic(); buildGround();
  const go=$('#go'), nw=$('#novo');
  go.disabled=false; go.textContent=old?'Continuar':'Jogar'; go.onclick=()=>start(S);
  nw.hidden=!old; nw.onclick=()=>{ if(nw.dataset.ok) start(newState()); else { nw.dataset.ok=1; nw.textContent='Apagar a fazenda salva?'; } };
  $('#amigos').onclick=()=>UI.amigos(); $('#amigos').disabled=false;
  const conv=new URLSearchParams(location.search).get('sala'); if(conv&&/^[A-Za-z0-9]{5}$/.test(conv)){ UI.convite=conv.toUpperCase(); UI.amigos(); }
  setInterval(()=>{ if(playing&&!fading) save(); },15000);
  requestAnimationFrame(loop);
}).catch(n=>{ $('#go').textContent='Falta a imagem '+n; });

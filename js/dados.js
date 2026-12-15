// ===== DADOS DO JOGO: ajuste preços, tempos e missões aqui =====
const T = 16, MW = 50, MH = 60;

const SHEETS = ['grass','dirt','hills','water','fences','house','roof','plants','biom','tools','coop','egg','milk',
  'bridge','paths','furniture','chest','hero','actions','cow','hen','nest','plants2','plants3','itens','nina','tonho','lia','beto'];

// item: nome, folha de sprites, coluna, linha, preço de venda
const ITEMS = {
  trigo:     {n:'Trigo',      s:'plants', c:5, r:0, sell:15},
  beterraba: {n:'Beterraba',  s:'plants', c:5, r:1, sell:34},
  abobora:   {n:'Abóbora',    s:'plants2',c:5, r:0, sell:72},
  ovo:       {n:'Ovo',        s:'egg',    c:0, r:0, sell:12},
  leite:     {n:'Leite',      s:'milk',   c:2, r:0, sell:26},
  maca:      {n:'Maçã',       s:'biom',   c:2, r:2, sell:7, food:25},
  amora:     {n:'Amora',      s:'biom',   c:4, r:3, sell:6, food:15},
  cogumelo:  {n:'Cogumelo',   s:'biom',   c:5, r:0, sell:9},
  madeira:   {n:'Madeira',    s:'tools',  c:2, r:1, sell:4},
  capim:     {n:'Capim',      s:'milk',   c:3, r:0, sell:1},
  lavanda:   {n:'Lavanda',    s:'plants3',c:5, r:0, sell:24},
  tomate:    {n:'Tomate',     s:'plants3',c:5, r:1, sell:46, food:20},
  berinjela: {n:'Berinjela',  s:'plants3',c:5, r:2, sell:105},
  ovoOuro:   {n:'Ovo dourado',s:'itens',  c:2, r:2, sell:90},
  cogRoxo:   {n:'Cogumelo roxo', s:'biom',c:7, r:0, sell:14},
  florAmarela:{n:'Flor amarela', s:'itens',c:4, r:1, sell:8},
  florRosa:  {n:'Flor rosa',  s:'itens',  c:5, r:1, sell:10},
  florAzul:  {n:'Flor azul',  s:'itens',  c:6, r:1, sell:12},
  mel:       {n:'Mel',        s:'itens',  c:1, r:2, sell:40, food:30},
  pedra:     {n:'Pedra',      s:'tools',  c:0, r:1, sell:5},
  cristal:   {n:'Cristal',    s:'itens',  c:1, r:1, sell:80},
  // feitos na cozinha ou na mochila
  pao:       {n:'Pão',        s:'itens',  c:0, r:0, sell:60, food:40},
  omelete:   {n:'Omelete',    s:'itens',  c:2, r:0, sell:48, food:45},
  queijo:    {n:'Queijo',     s:'itens',  c:1, r:0, sell:75, food:35},
  geleia:    {n:'Geleia de amora', s:'itens', c:7, r:1, sell:40, food:30},
  suco:      {n:'Suco de maçã', s:'itens',c:0, r:2, sell:36, food:30},
  torta:     {n:'Torta de maçã', s:'itens',c:3, r:0, sell:95, food:60},
  salada:    {n:'Salada',     s:'itens',  c:5, r:0, sell:110, food:55},
  cha:       {n:'Chá de lavanda', s:'itens', c:7, r:0, sell:120, food:60},
  sopa:      {n:'Sopa de abóbora', s:'itens', c:4, r:0, sell:145, food:80},
  pizza:     {n:'Pizza',      s:'itens',  c:6, r:0, sell:210, food:100},
  buque:     {n:'Buquê',      s:'itens',  c:0, r:1, sell:45},
  // sementes
  sTrigo:    {n:'Semente de trigo',     s:'plants', c:0, r:0},
  sBeterraba:{n:'Semente de beterraba', s:'plants', c:0, r:1},
  sAbobora:  {n:'Semente de abóbora',   s:'plants2',c:0, r:0},
  sLavanda:  {n:'Semente de lavanda',   s:'plants3',c:0, r:0},
  sTomate:   {n:'Semente de tomate',    s:'plants3',c:0, r:1},
  sBerinjela:{n:'Semente de berinjela', s:'plants3',c:0, r:2},
  // para posicionar no mapa ou em casa (solid: bloqueia, flat: dá para pisar, light: acende à noite)
  cerca:     {n:'Cerca',            s:'fences', c:0, r:3, place:1, solid:1},
  caminho:   {n:'Caminho de madeira', s:'paths', c:0, r:1, place:1, flat:1},
  piso:      {n:'Piso de pedra',    s:'itens', c:3, r:2, place:1, flat:1},
  aspersor:  {n:'Aspersor',         s:'itens', c:2, r:1, place:1, solid:1},
  colmeia:   {n:'Colmeia',          s:'itens', c:3, r:1, place:1, solid:1},
  lumVerde:  {n:'Luminária verde',  s:'furniture', c:3, r:1, place:1, solid:1, light:1},
  lumAzul:   {n:'Luminária azul',   s:'furniture', c:4, r:1, place:1, solid:1, light:1},
  lumRosa:   {n:'Luminária rosa',   s:'furniture', c:5, r:1, place:1, solid:1, light:1},
  vasoSol:   {n:'Vaso de girassol', s:'furniture', c:3, r:0, place:1, solid:1},
  vasoFolha: {n:'Vaso de folhas',   s:'furniture', c:4, r:0, place:1, solid:1},
  vasoAzul:  {n:'Vaso de flor azul',s:'furniture', c:5, r:0, place:1, solid:1},
  mesa:      {n:'Mesa',             s:'furniture', c:3, r:3, place:1, solid:1},
  cadeira:   {n:'Cadeira',          s:'furniture', c:4, r:2, place:1, solid:1},
  banquinho: {n:'Banquinho',        s:'furniture', c:4, r:3, place:1, solid:1},
  tapVerde:  {n:'Tapete verde',     s:'furniture', c:0, r:5, place:1, flat:1},
  tapRosa:   {n:'Tapete rosa',      s:'furniture', c:1, r:5, place:1, flat:1},
  tapAzul:   {n:'Tapete azul',      s:'furniture', c:2, r:5, place:1, flat:1},
  girassol:  {n:'Girassol',         s:'biom', c:8, r:2, place:1, solid:1, tall:1},
  estatua:   {n:'Coelho dourado',   s:'itens', c:4, r:2, place:1, solid:1},
  arbusto:   {n:'Arbusto',          s:'biom', c:1, r:3, place:1, solid:1},
};

// stages: coluna do sprite a cada dia regado (0 = só as sementinhas)
const CROPS = {
  trigo:     {row:0, stages:[1,2,3,4],   seed:'sTrigo'},
  beterraba: {row:1, stages:[0,1,2,3,4], seed:'sBeterraba'},
  abobora:   {row:0, stages:[0,1,2,3,3,4], seed:'sAbobora', s:'plants2'},
  lavanda:   {row:0, stages:[1,2,3,4],       seed:'sLavanda',   s:'plants3'},
  tomate:    {row:1, stages:[0,1,2,3,4],     seed:'sTomate',    s:'plants3'},
  berinjela: {row:2, stages:[0,1,2,2,3,3,4], seed:'sBerinjela', s:'plants3'},
};

for (const c in CROPS) ITEMS[CROPS[c].seed].crop = c;
const COLECAO = Object.keys(ITEMS).filter(k => !ITEMS[k].crop && !ITEMS[k].place);

// barra: 3 ferramentas fixas + 4 espaços que o jogador escolhe na mochila
const TOOLS = [
  {id:'enxada',  n:'Enxada',  s:'tools', c:2, r:0},
  {id:'regador', n:'Regador', s:'tools', c:0, r:0},
  {id:'machado', n:'Machado', s:'tools', c:1, r:0},
];
const slots = () => [...TOOLS, ...S.bar.map(id => ({...ITEMS[id], id}))];
const cur = () => S.slot<3 ? TOOLS[S.slot] : {...ITEMS[S.bar[S.slot-3]], id:S.bar[S.slot-3]};

// receitas: need = ingredientes, q = quantidade que rende
const COZINHA = [
  {id:'pao',     need:{trigo:3}},             {id:'suco',   need:{maca:3}},
  {id:'geleia',  need:{amora:4}},             {id:'omelete',need:{ovo:2, cogumelo:1}},
  {id:'queijo',  need:{leite:2}},             {id:'torta',  need:{trigo:2, maca:2, ovo:1}},
  {id:'salada',  need:{tomate:1, beterraba:1}}, {id:'cha',  need:{lavanda:2, mel:1}},
  {id:'sopa',    need:{abobora:1, leite:1}},  {id:'pizza',  need:{trigo:2, tomate:1, queijo:1}},
];
const CRIAR = [
  {id:'cerca',    q:4, need:{madeira:2}, d:'Liga sozinha com as vizinhas'},
  {id:'caminho',  q:4, need:{madeira:2}, d:'Você anda mais rápido em cima'},
  {id:'piso',     q:4, need:{pedra:2},   d:'Você anda mais rápido em cima'},
  {id:'aspersor', q:1, need:{madeira:4, pedra:6}, d:'Rega os 8 espaços em volta toda manhã'},
  {id:'colmeia',  q:1, need:{madeira:10, florAmarela:2}, d:'Dá mel a cada 2 dias'},
  {id:'buque',    q:1, need:{florAmarela:1, florRosa:1, florAzul:1}, d:'Presente que aumenta a amizade'},
];

const SHOP = [
  {id:'sTrigo',     n:'Semente de trigo',     d:'Colhe em 3 dias regados', price:5},
  {id:'sBeterraba', n:'Semente de beterraba', d:'Colhe em 4 dias regados', price:14},
  {id:'sAbobora',   n:'Semente de abóbora',   d:'Colhe em 5 dias regados', price:30},
  {id:'sLavanda',   n:'Semente de lavanda',   d:'Colhe em 3 dias regados', price:9},
  {id:'sTomate',    n:'Semente de tomate',    d:'Colhe em 4 dias regados', price:20},
  {id:'sBerinjela', n:'Semente de berinjela', d:'Colhe em 6 dias regados', price:42},
  {id:'galinha',    n:'Galinha', d:'Bota um ovo por dia', price:120, s:'hen', c:0, r:0, animal:'hen', max:5},
  {id:'vaca',       n:'Vaca',    d:'Troca capim por leite', price:300, s:'milk', c:2, r:0, animal:'cow', max:3},
  {id:'regador2', up:true, n:'Regador grande', d:'Rega 3 espaços em linha e guarda 40 de água', price:220, s:'tools', c:0, r:0},
  {id:'enxada2',  up:true, n:'Enxada larga',   d:'Ara 3 espaços em linha de uma vez', price:180, s:'tools', c:2, r:0},
  {id:'machado2', up:true, n:'Machado afiado', d:'Derruba árvores com um golpe só', price:150, s:'tools', c:1, r:0},
  ...Object.entries({lumVerde:40,lumAzul:40,lumRosa:40,vasoFolha:20,vasoAzul:30,vasoSol:35,mesa:60,cadeira:35,banquinho:25,tapVerde:30,tapRosa:30,tapAzul:30,girassol:40,arbusto:25})
    .map(([id,price]) => ({id, price, movel:true, n:ITEMS[id].n, d:ITEMS[id].light?'Acende à noite':ITEMS[id].flat?'Dá para pisar':'Para casa ou jardim'})),
];

// pontes: x,y = começo; len = tamanho; v = vertical. need = custo do conserto
const BRIDGES = [
  {id:'pomar',   n:'Ilha do Pomar',   x:32, y:13, len:4, need:{madeira:15, coins:80},  d:'Do outro lado há um pomar e um velho baú.'},
  {id:'flores',  n:'Ilha das Flores', x:16, y:27, len:4, v:1, need:{madeira:20, coins:150}, d:'Flores nascem lá todos os dias. Dizem que alguém mora entre elas.'},
  {id:'pedras',  n:'Ilha das Pedras', x:24, y:36, len:5, need:{madeira:25, pedra:15, coins:300}, d:'Uma ilha de rochas, onde os cristais aparecem com mais facilidade.'},
  {id:'sol',     n:'Ilha do Sol',     x:14, y:41, len:4, v:1, need:{madeira:30, pedra:20, coins:500}, d:'Terra dourada: cada colheita feita lá rende um a mais.'},
  {id:'tesouro', n:'Ilha do Tesouro', x:37, y:43, len:4, v:1, need:{madeira:40, pedra:30, cristal:3, coins:1000}, d:'Ninguém pisa lá há cem anos. Há um brilho no meio das árvores.'},
];
const ILHAS = [
  {id:'vale',    n:'Vale do Broto',   r:[4,3,28,24]},
  {id:'pomar',   n:'Ilha do Pomar',   r:[36,7,10,14]},
  {id:'flores',  n:'Ilha das Flores', r:[8,31,16,10]},
  {id:'pedras',  n:'Ilha das Pedras', r:[29,32,16,11]},
  {id:'sol',     n:'Ilha do Sol',     r:[7,45,18,10]},
  {id:'tesouro', n:'Ilha do Tesouro', r:[31,47,14,9]},
];
const ENERGY = {enxada:2, regador:1, machado:3};
const CAN_MAX = 20;
const MIN_PER_SEC = 3;         // minutos do jogo por segundo real (um dia ≈ 6 min)

const QUESTS = [
  {k:'arar',     n:3,  t:'Are a terra com a enxada', coins:10},
  {k:'plantar',  n:3,  t:'Plante sementes na terra arada', coins:10},
  {k:'regar',    n:5,  t:'Regue a plantação', coins:15},
  {k:'madeira',  n:6,  t:'Corte árvores e junte madeira', coins:20},
  {k:'dormir',   n:1,  t:'Durma em casa para o dia virar', coins:10},
  {k:'ovo',      n:2,  t:'Recolha ovos nos ninhos', coins:20},
  {k:'leite',    n:1,  t:'Dê capim à vaca e ganhe leite', coins:25},
  {k:'colher',   n:5,  t:'Faça uma boa colheita', coins:30},
  {k:'vender',   n:100,t:'Ganhe moedas vendendo no baú', coins:30},
  {k:'ponte',    n:1,  t:'Conserte a ponte a leste', coins:40},
  {k:'tesouro',  n:1,  t:'Abra o baú da ilha do pomar', coins:100},
  {k:'entrega',  n:2,  t:'Entregue pedidos para Nina ou Tonho', coins:50},
  {k:'melhoria', n:1,  t:'Compre uma melhoria de ferramenta', coins:60},
  {k:'abobora',  n:3,  t:'Colha abóboras', coins:120},
  {k:'cozinhar', n:2,  t:'Cozinhe na mesa da sua casa', coins:60},
  {k:'criar',    n:2,  t:'Crie objetos pela mochila', coins:60},
  {k:'enfeitar', n:5,  t:'Posicione objetos no vale ou em casa', coins:80},
  {k:'colecao',  n:20, t:'Descubra itens para a coleção', coins:200},
  {k:'pontes',   n:1,  t:'Conserte a ponte ao sul, para a Ilha das Flores', coins:100},
  {k:'pontes',   n:3,  t:'Conserte as pontes das Pedras e do Sol', coins:300},
  {k:'pontes',   n:4,  t:'Conserte a ponte da Ilha do Tesouro', coins:500},
  {k:'tesouro2', n:1,  t:'Abra o grande baú da Ilha do Tesouro', coins:500},
  {k:'colecao',  n:COLECAO.length, t:'Complete a coleção', coins:1000},
];

// ===== VIZINHOS =====
// falas: uma lista para cada nível de amizade (0-1, 2-3, 4-5 corações)
const NPCS = [
  {id:'nina', n:'Nina', s:'nina', x:17, y:10, pede:['trigo','ovo','maca','cogumelo','beterraba','amora','leite','lavanda','tomate','pao','geleia','suco','torta','cha'],
   falas:[['Oi! Você é o novo fazendeiro? Minhas sementes são as melhores do vale.','Terra regada hoje, planta maior amanhã. É o único truque que existe.','Os matinhos verdes? A vaca adora. Leve alguns para ela.'],
          ['Que bom ver você! Guardei um lugar na banca para a sua colheita.','Quando chove, eu durmo até mais tarde. Você também devia.','O Tonho mora do outro lado da ponte. Faz tempo que não o vejo.'],
          ['O vale ficou mais bonito desde que você chegou.','Sabe o girassol ao lado da sua casa? Fui eu que plantei.']]},
  {id:'tonho', n:'Tonho', s:'tonho', x:38, y:14, pede:['beterraba','abobora','leite','madeira','cogumelo','trigo','pedra','cogRoxo','mel','berinjela','queijo','sopa','pizza'],
   falas:[['Alguém consertou a ponte! Eu já estava conversando com as macieiras.','Este pomar era da minha avó. Pode colher à vontade.','Aquele baú? Está trancado há anos. Tente a sorte.'],
          ['Uma abóbora bem cuidada leva cinco dias. Paciência é adubo.','De noite os vaga-lumes descem até a água. Venha ver.'],
          ['Você é de casa agora. As macieiras concordam.','Minha avó teria gostado da sua fazenda.']]},
  {id:'lia', n:'Lia', s:'lia', x:19, y:35, pede:['florAmarela','florRosa','florAzul','lavanda','mel','buque','cha','geleia'],
   falas:[['Visitas! As flores ficaram curiosas. Eu também.','Com uma flor de cada cor, dá para fazer um buquê.','A ponte do sul leva a uma terra que brilha ao meio-dia.'],
          ['As colmeias adoram flores amarelas. Já fez a sua?','O Beto vive na ilha das pedras. Ele finge que não gosta de flores.'],
          ['Plantei uma flor com o seu nome.','Este lugar ficou mais alegre com você por perto.']]},
  {id:'beto', n:'Beto', s:'beto', x:41, y:36, pede:['pedra','pao','omelete','cogumelo','suco','cristal','sopa','pizza'],
   falas:[['Cuidado com o pé. Aqui tudo é pedra.','Cristal bom se esconde em pedra grande.','Trabalhar dá fome. Você não teria um pão aí?'],
          ['Ouvi um estalo hoje cedo. Era cristal, tenho certeza.','Ao sul tem uma ilha que ninguém visita. A ponte vai precisar de cristais.'],
          ['Se contar para a Lia que eu gosto das flores dela, eu nego.','Você quebra pedra melhor do que eu.']]},
];

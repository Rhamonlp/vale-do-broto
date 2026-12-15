# Vale do Broto

Jogo de fazendinha em pixel art, em HTML, CSS e JavaScript puros. Abra `index.html` no navegador para jogar; não precisa instalar nada.

Jogue online: https://vale-do-broto-ruby.vercel.app

## Controles
- Andar: WASD, setas, ou clique/toque no chão
- Usar: espaço, E, ou clique/toque ao lado do coelho
- Ferramentas: 1 a 7, roda do mouse ou barra
- Mochila: B. Pausa: Esc

## Onde mexer
- `js/dados.js`: preços, plantas, missões, receitas, objetos, vizinhos e falas, energia, velocidade do dia
- `js/mundo.js`: mapa (ilhas, lago, morro, cercado), posição dos objetos, colisão e salvamento
- `js/jogo.js`: ações, animais, virada do dia e desenho
- `js/interface.js`: painéis, loja, controles
- `js/som.js`: música e efeitos
- `assets/`: sprites 16x16

## Jogar com amigos
Em "Jogar com amigos", uma pessoa cria a sala e manda o código de 5 letras; até 3 amigos entram na mesma fazenda.
- O navegador de quem criou a sala guarda a fazenda, então o jogo dessa pessoa precisa ficar aberto.
- Moedas e mochila são de todos. O dia vira quando todos deitam. T ou "Falar" manda mensagens.
- A conexão é direta entre os navegadores (WebRTC), com PeerJS e o servidor público dele só para apresentar os jogadores. Não há banco de dados.
- Código em `js/rede.js`. PeerJS: licença MIT.

## Ilhas
As pontes e os custos ficam em `BRIDGES`, em `js/dados.js`; o formato das ilhas, em `LAND`, em `js/mundo.js`.

## Objetos
Escolha em Mochila > Pôr na barra e use no espaço à frente. Para recolher, use o machado.

## Créditos e licença
Sprites Sprout Lands, de Cup Nooble: uso não comercial, com crédito. Veja `CREDITOS.txt`.
Fontes Pixelify Sans e VT323, licença OFL.

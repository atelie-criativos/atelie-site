# Ateliê Produções: site estático

Site de livros e conteúdo editorial do Ateliê Produções, publicado pelo GitHub Pages a partir da branch `main`.
Endereço: https://atelie.temcabimento.com.br (o arquivo `CNAME` define o domínio; não apagar).
Não há build nem framework: são páginas HTML estáticas. Cada mudança na `main` vai ao ar em 1 a 2 minutos.

## Estrutura

- `index.html`: página inicial do Ateliê (vitrine de livros).
- `tem-cabimento.html`: página do livro *Tem cabimento?*.
- `manual-expressao-grafica.html`: página do livro *Manual de Expressão Gráfica, Volume I*.
- `imagens/`: imagens novas, como arquivos. Referenciar por caminho relativo (`imagens/arquivo.jpg`). Não embutir novas imagens em base64 nos HTML.
- Os links entre páginas são relativos. Não usar endereços absolutos do site.

## Regras de conteúdo (valem para qualquer pessoa ou ferramenta que edite)

- Preços sempre no formato `R$00,00` (ex.: `R$77,94`, `R$24,99`).
- O nome do IFS (Instituto Federal de Sergipe) não pode aparecer em nenhum texto de divulgação. Conferir antes de publicar: textos das páginas e textos dentro das imagens.
- Não citar instituições federais nas páginas dos livros.
- Não alterar `www.temcabimento.com.br`: é um Google Site separado, com os vídeos do livro (os QR Codes do livro apontam para ele). Este repositório responde só por `atelie.temcabimento.com.br`.

## Preços e links vigentes (só mudar com confirmação do dono)

- *Tem cabimento?* na UICLAP: R$77,94, link `https://loja.uiclap.com/titulo/ua236056/`.
- *Tem cabimento?* em Kindle: R$24,99. A KDP pode definir outro valor (possivelmente R$31,77). Não alterar sem confirmação.
- Links ainda não informados ficam como `href="#"`: Kindle e Amazon impresso de *Tem cabimento?*, Kindle do Manual.

## Fluxo de trabalho

- Nenhuma alteração vai para o GitHub sem aprovação explícita do dono do projeto (Pablo).
- Antes de cada commit, mostrar o diff e esperar o OK.
- Não publicar nada novo (página, livro, preço ou link) sem confirmação.
- Mudanças feitas por outras pessoas entram por pull request e só são mescladas na `main` com a aprovação do dono.
- Mudanças pontuais: editar só o que foi pedido, sobre a versão publicada, sem reorganizar páginas, CSS ou layout.

## Ao editar

- Testar abrindo a página localmente (`python3 -m http.server` na raiz do projeto) e conferir no celular (largura ~390px) e no desktop.
- Antes de enviar, conferir: preços no formato `R$00,00`, ausência do nome do IFS, links de compra corretos.

## Pendências conhecidas

- A FAQ de *Tem cabimento?* diz que a UICLAP é mais barata que a Amazon. Confirmar o preço da Amazon antes de manter essa frase.
- Os cartões de preço e a faixa de glossário citam o "Dicionário de Presepadas". Confirmar se o glossário existe no livro.
- A imagem da quarta capa do Manual cita "Rede Federal de Ensino" (não nomeia o IFS). Decisão do dono pendente.

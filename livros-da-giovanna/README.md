# Livros da Giovanna

Diário de leituras **privado** (com livros animados, voz para falar em vez de digitar e organizar o texto, e um espaço para reportar erros e melhorias): estante em carrosséis, histórico de leitura, resenhas com nota de 0 a 5 estrelas (com meia estrela), publicações, jornal editável e perfil com foto. Tudo fica salvo no aparelho, sem conta e sem servidor.

## Rodar
```bash
npm start            # http://localhost:3000   (PORT=8080 npm start para trocar a porta)
```
Só precisa do Node 16+, sem `npm install`. Também funciona abrindo `Livros-da-Giovanna.html` com dois cliques (versão em arquivo único).

## Instalar no celular (ícone na tela inicial)
O app é um PWA: precisa estar publicado em **HTTPS** (veja "Publicar").
- **iPhone (Safari):** abrir o endereço → botão Compartilhar → **Adicionar à Tela de Início**.
- **Android (Chrome):** abrir o endereço → menu ⋮ → **Instalar app** (ou "Adicionar à tela inicial").

A logomarca e o conjunto de ícones estão em `icons/` (veja `icons/preview.png`; o logo com o nome está em `icons/logo-horizontal.png`). Depois da primeira abertura, o app funciona **sem internet**.

## Publicar
Basta hospedar estes arquivos, em qualquer hospedagem estática com HTTPS: `index.html`, `style.css`, `app.js`, `manifest.webmanifest`, `sw.js` e as pastas `icons/` e `fonts/`.
- **Netlify / Cloudflare Pages / Vercel:** arrastar a pasta (ou o `.zip`) para o painel.
- **GitHub Pages:** colocar os arquivos na raiz de um repositório próprio e ativar Pages.
- Os caminhos são relativos, então funciona também dentro de uma subpasta.

Para publicar uma versão nova para quem já instalou, troque o `VERSION` em `sw.js`.

## Capas
O app busca a capa de cada livro na internet (Google Livros e, se não achar, Open Library) e guarda uma cópia reduzida no próprio aparelho, então elas continuam aparecendo sem internet. Dá para enviar uma capa própria em **Editar livro → Enviar capa**. Os 3 livros de exemplo têm uma capa ilustrada de reserva.

## Selinho de livro lido
Quem já foi lido ganha um selinho de renda com um check roxo no canto da capa, em todo lugar em que a capa aparece (estante, destaques, perfil, página do livro). Ele aparece sozinho quando ela conclui a leitura.

## Sinopse e capa automáticas
Ao cadastrar um livro, o app procura **a sinopse em português** e a capa na internet: primeiro no Google Livros (que traz a descrição da editora) e, para a sinopse, na Wikipédia como reserva. A comparação usa **título** (ignora acentos, maiúsculas e subtítulo), **autor** (aceita só o sobrenome e descarta livros de outro autor), **editora** e **ano** (opcionais, em Editar livro; servem para escolher a capa da edição certa). A sinopse vem da melhor correspondência, mesmo que de outra edição. Só preenche o que estiver vazio, mostra a fonte e a edição consultada, e ela pode editar à vontade em Editar livro. Se não achar, o botão **Buscar a sinopse na internet** fica na janela da capa. Sem internet, o app tenta de novo na próxima abertura (até 5 vezes).

## Falar em vez de digitar
- **Estante:** o botão **Falar**, ao lado de **+ Livro**. Também no **+**, na página do livro e dentro do campo "Como está sendo?".
- O app ouve (reconhecimento de voz do navegador, em português), escreve e **organiza o texto sozinho**: tira "ééé", "né" e palavras repetidas, pontua, separa frases e parágrafos. Dá para **Desfazer**.
- Pontuação falada: *vírgula*, *ponto final*, *ponto de interrogação*, *ponto de exclamação*, *novo parágrafo*.
- A organização é por regras, não por inteligência artificial: ela não entende o contexto nem reescreve o sentido.
- Se o aparelho não ouvir a voz (por exemplo, app instalado no iPhone), o app abre o teclado sozinho para ela usar o microfone dele, e o botão Organizar texto continua funcionando.

## Backup (não perder nada)
Os dados ficam no aparelho. Se o app for **desinstalado** ou o celular trocado, eles se perdem, a menos que exista um backup.
- **Perfil → Seus dados → Salvar backup:** abre o menu de compartilhar do celular (WhatsApp, Google Drive, Arquivos). O arquivo leva livros, histórico, resenhas, publicações, foto, capas e os áudios gravados.
- **Lembrete:** na Estante aparece um aviso quando ela tem dados dela e faz mais de 7 dias sem backup (ou nunca salvou).
- **Restaurar:** na primeira tela de boas-vindas ("Já usei o app antes? Restaurar meu backup") ou em Perfil → Restaurar backup.
- Para salvar sozinho na nuvem, a cada mudança, seria preciso um serviço com login (por exemplo Firebase ou Supabase). O app ainda não tem isso.

## Privacidade
- Os dados ficam no `localStorage` do navegador. Use **Perfil → Seus dados → Exportar backup** de tempos em tempos (ou para levar tudo a outro aparelho).
- O **PIN** (Perfil → Editar perfil) esconde o app ao abrir. Ele **não criptografa** os dados: quem usar o mesmo navegador consegue ver o armazenamento.
- Os **áudios** gravados em Erros e melhorias ficam só no aparelho (IndexedDB) e não entram no backup. O **ditado** usa o serviço de voz do navegador (precisa de internet e pode não existir em todo aparelho).
- O app só se conecta à internet para buscar as capas dos livros. As fontes (Inter e Fredoka, licença OFL) já vêm junto, na pasta `fonts/`.

## Estrutura
| Arquivo | Para quê |
| --- | --- |
| `index.html`, `style.css`, `app.js` | o app |
| `manifest.webmanifest`, `sw.js`, `icons/`, `fonts/` | instalação no celular, logomarca, fontes e uso offline |
| `server.js` | servidor local simples (`npm start`) |
| `build.js` | gera `Livros-da-Giovanna.html` (`npm run build`) |
| `tools/make-icons.js` | regenera a logomarca e os ícones (`npm run icons`, precisa do `playwright`) |
| `tests/smoke.js` | teste automático opcional (precisa do `playwright`) |

Depois de mudar `index.html`, `style.css` ou `app.js`, rode `npm run build` para atualizar o arquivo único.

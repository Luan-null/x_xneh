# X_XNEH — Seven City Underground

Site estático, sem dependências de build. O deploy deve servir a raiz do repositório.

- index.html: estrutura e entrada especial via ?gift=2026.
- css/style.css: design responsivo, vinil e animação.
- js/main.js: navegação, catálogo, player, galeria e revelação.
- data/tracks.json: catálogo. Os títulos foram informados pelo responsável pelo projeto; as quatro publicações sem nome ficam em Outras prévias.
- assets/: cenas conceituais originais, fontes OFL e rótulo personalizado.

## Atualizar músicas
Adicione à lista uma entrada com title, category, image, audio e url.
audio precisa ser um arquivo autorizado, local ou HTTPS. Com audio nulo e postId (string contendo o ID do vídeo), o site abre o player incorporado oficial do TikTok sob demanda. url é a publicação original exata e serve como alternativa em caso de bloqueio ou falta de suporte ao embed. Sem URL nem áudio, a faixa permanece em preparação. untitled: true envia a publicação para Outras prévias, sem afirmar que se trata de uma faixa distinta. Os perfis públicos foram autorizados pelo responsável pelo projeto; mantenha a localização específica fora do site.
Não utilize samples, beats ou imagens sem permissão.

## Desenvolvimento local
Execute python -m http.server 8000 a partir da raiz e abra http://localhost:8000.
O acesso especial do presente fica em http://localhost:8000/?gift=2026 e não é privado.
O site tem noindex neste estágio para reduzir a indexação antes da revelação.
The Lab está previsto para uma atualização futura.

## Teste privado de MP3
Acesse `/?teste=audio#musicas` e escolha os MP3 no seletor de arquivos. O navegador cria URLs locais temporárias por nome de faixa; os arquivos não são transmitidos, persistidos ou adicionados ao GitHub. Recarregue a página para descartar essa sessão de teste. Os oito MP3 fornecidos foram vinculados ao catálogo após confirmação da autorização do artista pelo responsável do projeto. Novos arquivos autorizados podem ser colocados em assets/audio/ e vinculados ao campo audio da faixa correspondente. As publicações sem título continuam usando o player oficial do TikTok.

Ícones de redes sociais: Simple Icons (https://github.com/simple-icons/simple-icons), marcas de seus respectivos proprietários. Usados apenas para identificar os links de perfil.

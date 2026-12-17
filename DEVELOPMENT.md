# X_XNEH — Seven City Underground

Site estático, sem dependências de build. O deploy deve servir a raiz do repositório.

- index.html: estrutura e entrada especial via ?gift=2026.
- css/style.css: design responsivo, vinil e animação.
- js/main.js: navegação, catálogo, player, galeria e revelação.
- data/tracks.json: catálogo. Os títulos são identificações preliminares das publicações.
- assets/: cenas conceituais originais, fontes OFL e rótulo personalizado.

## Atualizar músicas
Adicione à lista uma entrada com title, category, image, audio e url.
audio precisa ser um arquivo autorizado, local ou HTTPS; enquanto for nulo, não há reprodução simulada. url pode apontar para a publicação original exata. Sem URL e sem arquivo de áudio, a faixa permanece em preparação. Os links dos perfis oficiais e a localização serão adicionados somente após confirmação.
Não utilize samples, beats ou imagens sem permissão.

## Desenvolvimento local
Execute python -m http.server 8000 a partir da raiz e abra http://localhost:8000.
O acesso especial do presente fica em http://localhost:8000/?gift=2026 e não é privado.
O site tem noindex neste estágio para reduzir a indexação antes da revelação.
The Lab está previsto para uma atualização futura.

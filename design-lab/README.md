# Design Lab — Caderno de Campo (Portfólio)

Laboratório isolado (branch `design-lab`, sem alterar `main`) para prototipar e refinar cada componente visual do portfólio com calma antes da migração para **Astro + React + MDX + Tailwind**.

> **Conceito central:** *"Um caderno de anotações de RPG, não um currículo."* Realismo tátil onde faz sentido (papel amarelado vivido, sem 3D), contraste WCAG AA preservado no centro de leitura e micro-interações sutis.

---

## Estrutura de pastas

```text
design-lab/
├── README.md                  # Esta documentação
├── styles/
│   ├── tokens.css             # Variáveis de cor, sombras, baseline grid (32px), --mug-size (184px) e dimensões A4
│   ├── textures.css           # Texturas SVG (grão, amassado, dobra), manchas, queimado lateral, rasgos, fitas, orelha dobrada e cursores
│   └── global.css             # Reset, palco da mesa (.desk-stage), :focus-visible e prefers-reduced-motion
├── components/
│   ├── sheet.css              # Folha base oficial (.sheet-stack, .back-sheet, .paper-sheet, .paper-sheet__shadow, .paper-sheet__bg, .paper-sheet__content)
│   ├── paperclip.css          # Componente independente: clipe metálico em 2 camadas + posição sutil por folha + animação ao clicar
│   ├── bookmarks.css          # Componente independente: 4 marca-páginas diferentes (desktop lateral / mobile barra superior)
│   ├── pencil-canvas.js       # Componente independente: desenho a lápis grafite + borracha contínua sem lag (60fps)
│   └── paper-sfx.js           # Componente independente: sons táteis sutis via Web Audio API (clipe, folha, orelha, lápis, borracha)
├── vendor/
│   └── perfect-freehand.js    # Biblioteca perfect-freehand v1.2.3 (MIT, 4.6 KB) vendored para uso offline/local
└── pages/
    └── 00-folha.html          # Bancada interativa das 6 variações da folha oficial + lápis/borracha + sons
```

---

## Arquitetura dos componentes (e mapeamento futuro para Astro + React)

Para facilitar manutenção e reuso, a folha não é um bloco monolítico — ela é composta por **5 peças independentes**:

| Componente no `design-lab` | Responsabilidade | Mapeamento futuro (Astro + React) |
| --- | --- | --- |
| **Folha (`sheet.css` + `textures.css`)** | Papel pautado amassado, dobra central orgânica, linha de margem, folhas de fundo, orelha dobrada interativa e camadas de desgaste por `data-sheet`. | `<NotebookSheet variant="ficha \| diario \| capitulo \| grimorio \| guilda \| notas">` (`.astro`) |
| **Clipe (`paperclip.css`)** | Clipe metálico em 2 camadas (`z-index: 1` atrás da folha e `z-index: 6` na frente), deslocamento bem sutil (`±4px`, `±0.8°`) entre páginas e balanço suave ao clicar. | `<Paperclip />` (`.astro` + micro-script leve) |
| **Lápis e Borracha (`pencil-canvas.js` + `perfect-freehand.js`)** | Camada opcional sobre a folha (`pointer-events: none` por padrão). Lápis grafite com pressão simulada + borracha contínua que borra na 1ª passada e apaga 100% ao esfregar. | `<PencilOverlay client:idle />` (ilha React lazy-loaded dentro de `.paper-sheet__canvas-slot`) |
| **Sons táteis (`paper-sfx.js`)** | Síntese sutil via Web Audio API (zero MP3 externo) para clipe, virar página, orelha dobrada, risco de lápis e fricção de borracha, com botão de ligar/silenciar. | Módulo utilitário `lib/paper-sfx.ts` com preferência salva em `localStorage` |
| **Marca-páginas (`bookmarks.css`)** | Navegação principal entre as 4 seções com formatos e materiais distintos; vira barra superior fixa em telas `<= 860px`. | `<Bookmarks current={...} />` (`.astro`) |

---

## Regras fixas da Folha Oficial

1. **Base uniforme em todas as 6 páginas:** mesmo papel amarelado, pauta de caderno (`--line-step: 32px`), textura amassada (`opacity: 0.27`), dobra horizontal orgânica no meio e clipe metálico no topo.
2. **Alinhamento ao baseline grid:** toda a tipografia futura deve seguir múltiplos de `--line-step: 32px` dentro de `.paper-sheet__content` (a letra segue a pauta, nunca o contrário).
3. **Diâmetro físico padronizado do copo:** todos os anéis de café usam exatamente `--mug-size: 184px`.
4. **Queimado lateral sutil:** sempre nas bordas laterais (nunca nos cantos de 90°), composto por halo tostado + camada caramelizada + borda fina escurecida.
5. **Fitas adesivas como conserto real:** sempre coladas exatamente sobre um rasgo visível e recortadas rente à borda da folha via `.sheet-tapes` (`overflow: hidden`), como fita dobrada para trás da página.
6. **Orelha dobrada sem fresta:** `clip-path` da folha e tamanho do botão `.corner-dogear` compartilham a mesma variável `--dogear-size` (`52px` -> `59px` no hover/foco), com verso fosco de papel.

### As 6 variações (`data-sheet`)

| Preset | Uso previsto | Orelha dobrada | Fita conserto | Queimado lateral | Destaques |
| --- | --- | :---: | :---: | :---: | --- |
| `1. ficha` | Perfil / Início (`/`) | Sim | Não | Não | Anel topo-dir, gotas, umidade, tinta, foxing, 6 rasgos |
| `2. diario` | Lista de projetos (`/projetos`) | Não | Esquerda | Não | Café na borda inf-esq, anel lateral, borrado, umidade |
| `3. capitulo` | Página de projeto (`/projetos/[slug]`) | Sim | Não | Direita | Anel inf-esq, borrado lateral, umidade, tinta, rasgos |
| `4. grimorio` | Certificados (`/certificados`) | Sim | Topo | Direita baixa | Anel topo-dir, café no topo, umidade, tinta, rasgos |
| `5. guilda` | Contato (`/contato`) | Sim | Não | Direita | Anel inf-esq, café no topo, tinta, umidade, rasgos |
| `6. notas` | Páginas extras / 404 / notas | Não | Esq + Dir | Esq + Dir | Anéis duplos (mesmo copo), café na borda, folha mais vivida |

---

## Notas de performance do Lápis e Borracha (por que não trava)

- **Dois canvases empilhados:** `#pencil-committed` guarda o desenho consolidado e `#pencil-live` desenha apenas o traço atual, limitado a `requestAnimationFrame` (máx. 60fps). Desenhar um traço novo é sempre **O(1)**, independente de quantos traços já existam.
- **Sombra da folha isolada (`.paper-sheet__shadow`):** o `filter: drop-shadow(...)` envolve apenas `.paper-sheet__bg`, e **não** o `.paper-sheet` inteiro. Assim, repintar o canvas nunca força o navegador a recalcular o `drop-shadow` nem os filtros SVG do papel.
- **Borracha sem `ctx.filter('blur')`:** usa um pincel radial granulado pré-renderizado uma única vez na inicialização + micro-borrado por 4 cópias leves de um recorte `40×40px` (acelerado por GPU).
- **Undo O(1):** pilha de até 15 snapshots em memória por folha (instantâneo, sem re-executar histórico).
- **Isolamento de composição:** `.paper-sheet__canvas-slot` usa `contain: strict; isolation: isolate; will-change: transform;` e DPR limitado a `1.5`.

---

## Marca-Páginas Oficiais (`components/bookmarks.css` · `pages/01-bookmarks.html`)

- **Intercalação real de pilha:** `<nav class="bookmarks">` fica **dentro** de `.sheet-stack` (sem `z-index` próprio). Os marcadores inativos ficam em `z-index: 1` (**atrás** de `.paper-sheet` `z-index: 2`), e somente o marcador da folha atual (`.bm-wrap.is-active`) sobe para `z-index: 5` (**na frente** da folha, com sua fita/grampo/cola visível sobre o papel).
- **Física em 2 partes:** cada botão tem `.bm__stuck` (100% imóvel sobre a folha) + `.bm__free` (sobrepõe `10px` na borda e faz dobra suave apenas na ponta externa com vinco de luz e sombra difusa).
- **Mobile (`<= 860px` e `[data-view="mobile"]`):** mesma pilha real de folhas no topo (`top: -100px` alinhado no pixel exato da borda superior), texto vertical **de baixo para cima**, fitas/grampos 100% dentro da folha e rolagem horizontal quando há mais de 4 itens.

### As 8 variações prontas

| Classe | Tipo | Fixação | Uso padrão |
| --- | --- | --- | --- |
| `.bm--postit-amarelo` | Post-it amarelo amassado | Cola própria (faixa mais escura, sem fita) | **Ficha** (`Perfil`) |
| `.bm--fita-bordo` | Fita gorgurão bordô (ponta em V) | `.bm-tape--vert` | **Diário** (`Projetos`) |
| `.bm--fita-musgo` | Fita linho verde-musgo (chanfrada) | `.bm-tape--horiz` | **Grimório** (`Certificados`) |
| `.bm--postit-kraft` | Post-it kraft amassado | Cola própria (faixa mais escura, sem fita) | **Guilda** (`Contato`) |
| `.bm--rasgado` | Papel quadriculado rasgado dos dois lados | `.bm-staples` (2 grampos) | Extra (`Notas`) |
| `.bm--fita-ocre` | Fita algodão ocre (chanfrada invertida) | `.bm-staples` (2 grampos) | Extra (`Capítulo`) |
| `.bm--couro` | Tira de couro marrom costurada | `.bm-tape--vert` | Extra (`Rascunhos`) |
| `.bm--bilhete` | Bilhete/canhoto picotado dos dois lados | `.bm-tape--vert` | Extra (`Inventário`) |

---

## Acessibilidade obrigatória

- Contraste WCAG AA garantido no centro de leitura (todas as manchas têm opacidade controlada e ficam concentradas nas margens/bordas).
- Modo lápis desligado por padrão (`pointer-events: none`), sem bloquear seleção de texto, links ou rolagem; tecla `Esc` sai do modo desenho.
- `prefers-reduced-motion: reduce` desativa transições e animações do clipe e da orelha dobrada.
- Navegação por teclado com `:focus-visible` explícito em todos os controles interativos.

---

## Próximos passos (próxima sessão)

- [x] **00 — Folha Oficial + Clipe + Lápis/Borracha + Sons** (`pages/00-folha.html`)
- [x] **01 — Marca-páginas** (`pages/01-bookmarks.html` · 8 variações prontas, física em 2 partes com levantamento suave, desgaste/amassado, intercalação real de pilha de folhas e mobile vertical de baixo para cima)
- [ ] **02 — Tipografia + Rasura a grafite** (fontes alinhadas ao grid de `32px`, títulos, notas de margem, variação de texto rasurado)
- [ ] **03 — Blocos da Ficha** (cabeçalho de personagem, atributos/skills, experiência, resumo)
- [ ] **04 — Grimório** (cards de certificados + selos/credenciais)
- [ ] **05 — Guilda** (cartão de contato, links e ações)
- [ ] *(Depois)* **Diário de Projetos**, modo escuro e migração para **Astro + React + MDX + Tailwind**.

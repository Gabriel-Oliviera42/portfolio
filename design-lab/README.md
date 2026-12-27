# Design Lab — Caderno de Campo (Portfólio)

Laboratório isolado (branch `design-lab`, sem alterar `main`) para projetar, testar e aprovar cada peça do portfólio antes da migração para **Astro + React + MDX + Tailwind v4**.

> **Conceito central:** *"Um caderno de anotações de RPG, não um currículo."* Realismo tátil na medida certa (papel amarelado vivido, ficha impressa preenchida à mão, sem 3D artificial), acessibilidade WCAG AA e performance 60fps.

> **Padrões e regras de arquitetura:** leia [STANDARDS.md](./STANDARDS.md) antes de criar qualquer novo componente ou página (taxonomia *"o que vira o quê"*, CSS `@layer`, contrato da pauta `2rem`, checklist e mapa de migração Astro).

---

## Estrutura oficial do `design-lab/`

```text
design-lab/
├── index.html                           # Hub visual do laboratório (links e status)
├── README.md                            # Esta visão geral
├── STANDARDS.md                         # Padrões, taxonomia, regras de pauta/CSS e checklist
│
├── foundations/                         # Regras globais e tokens (NÃO são componentes)
│   ├── layers.css                       # Ordem das CSS Cascade Layers (@layer)
│   ├── tokens.css                       # Fonte única de tokens (3 níveis: superfície, escrita/tintas, texturas)
│   ├── reset.css                        # Reset, .desk-stage, :focus-visible, .sr-only, reduced-motion
│   ├── typography.css                   # Tipografia oficial (Lora + Handlee + Caveat + Mono) + 5 tintas
│   ├── baseline.css                     # Contrato da pauta de 2rem (.bl-*, .sheet-overlay, debug grid)
│   └── svg-defs.js                      # Fonte única de <svg><defs> (filtros, gradientes e símbolos)
│
├── components/                          # Peças visuais reutilizáveis (1 pasta por componente)
│   ├── notebook-sheet/                  # Folha oficial + 6 presets de desgaste + orelha dobrada
│   │   ├── notebook-sheet.css
│   │   └── notebook-sheet.js
│   ├── paperclip/                       # Clipe metálico em 2 camadas + wiggle suave ao clicar
│   │   ├── paperclip.css
│   │   └── paperclip.js
│   ├── bookmarks/                       # 8 marca-páginas físicos (intercalação real + mobile vertical)
│   │   └── bookmarks.css
│   ├── pencil-overlay/                  # [Ilha interativa] Lápis 2B + borracha 3–4 passadas + texto apagável
│   │   ├── pencil-overlay.css
│   │   └── pencil-canvas.js
│   └── desk-props/                      # [Ilha interativa modular] Objetos flat-lay reais sobre a folha
│       ├── assets/                      # 5 recortes .webp fotorrealistas (~27 KB total, 0% WebGL)
│       │   ├── pencil.webp              # Lápis escolar verde surrado Nº 2 · HB
│       │   ├── eraser.webp              # Borracha branca nua com rabisco de BIC
│       │   ├── d20.webp                 # Dado d20 bordô marmorizado (face central livre)
│       │   ├── coin-sound-on.webp       # Moeda D&D ouro/bronze antigo — Som LIGADO (Cara)
│       │   └── coin-sound-off.webp      # Moeda D&D ferro/prata oxidado — Som SILENCIADO (Coroa)
│       ├── props-base.css               # Sombras no papel, hover lift, tooltips nivelados e selos ativos
│       ├── sound-coin.css / .js         # Subcomponente isolado: createSoundCoin() (giro 2.5D de 540°)
│       ├── dice-d20.css / .js           # Subcomponente isolado: createDiceD20() (física real de 4 quiques)
│       ├── writing-tools.css / .js      # Subcomponentes isolados: createPencilProp, createEraserProp, createUndoSlips
│       ├── desk-props.css               # Apenas layout/posicionamento estratégico (controlado via CSS vars)
│       └── desk-props.js                # Orquestrador leve: initDeskProps() compondo os 4 módulos
│   └── inline-marks/                    # [Kit paginado] Marcações táteis & campos vivos (Pág. 1: #01–#03)
│       ├── assets/                      # 4 recortes .webp fotorrealistas de corretivo líquido (~27.6 KB total)
│       ├── inline-marks.css
│       ├── inline-marks.js              # Registro extensível + rabisco diagonal 1:1 (perfect-freehand) + Errorex
│       └── README.md                    # Guia rápido de uso HTML, paginação por marca-páginas e mapeamento MDX
│
├── lib/                                 # Motores JS sem UI (no Astro -> src/lib/)
│   ├── paper-sfx.js                     # Sons táteis sutis via Web Audio API (zero MP3)
│   └── handwriting.js                   # Micro-imperfeições determinísticas por palavra ([data-hand])
│
├── vendor/                              # Bibliotecas externas (no Astro -> package.json)
│   └── perfect-freehand.js              # perfect-freehand v1.2.3 (MIT, 4.6 KB)
│
├── lab/                                 # Infraestrutura exclusiva do laboratório (não vai para produção)
│   ├── lab-shell.css                    # Barra .lab-bar/.lab-btn + toggles de depuração
│   └── bundle.py                        # Gera previews HTML standalone com CSS minificado, JS e imagens .webp embutidos
│
└── pages/                               # Bancadas interativas por módulo
    ├── 00-folha.html                    # 6 variações da folha + clipe + lápis/borracha + sons
    ├── 01-bookmarks.html                # 8 variações de marca-páginas (desktop + celular)
    ├── 02-tipografia.html               # Tipografia oficial + pauta 2rem + 5 instrumentos
    ├── 03-desk-props.html               # Objetos reais sobre a folha: Lápis Nº 2, Borracha, d20 e Moeda D&D
    └── 04-inline-marks.html             # Marcações 1 · Memória & Correção (#01–#03) com paginação por marca-páginas
```

---

## Mapeamento rápido para produção (Astro + React + Tailwind v4)

| Peça no `design-lab/` | Tipo | Destino no Astro |
| --- | --- | --- |
| `foundations/*.css` | Fundações & tokens | `src/styles/` (`@theme` + `@layer`) |
| `foundations/svg-defs.js` | Sprite SVG global | `src/components/SvgDefs.astro` (montado no `BaseLayout.astro`) |
| `components/notebook-sheet/` | Componente estático | `src/components/NotebookSheet.astro` |
| `components/paperclip/` | Componente estático + micro-JS | `src/components/Paperclip.astro` |
| `components/bookmarks/` | Componente estático | `src/components/Bookmarks.astro` |
| `components/pencil-overlay/` | **Ilha React interativa** | `src/components/islands/PencilOverlay.tsx` (`client:idle`) |
| `components/desk-props/` | **Ilhas React modulares** | `src/components/islands/desk-props/{SoundCoin,DiceD20,WritingTools,DeskProps}.tsx` + `public/assets/desk-props/*.webp` |
| `components/inline-marks/` | **Componentes MDX reutilizáveis** | `src/components/marks/{Reescrito,Rabiscado,Corrigido,Errorex,...}.astro` + `public/assets/inline-marks/*.webp` |
| `lib/paper-sfx.js` | Utilitário puro | `src/lib/paper-sfx.ts` |
| `lib/handwriting.js` | Utilitário puro | `src/lib/handwriting.ts` |
| `vendor/perfect-freehand.js` | Dependência | `npm install perfect-freehand` |
| `lab/*` e `pages/*` | Apenas laboratório | Não migra |

---

## Inventário dos módulos aprovados

### 00 — Folha Oficial, Clipe, Lápis/Borracha e Sons (`pages/00-folha.html`)
- **Base uniforme:** papel amarelado, pauta de `2rem` (`32px`), amassado (`opacity: 0.27`), dobra central orgânica, anel de copo padronizado (`--mug-size: 184px`), queimado lateral sutil (nunca nas quinas), fitas de conserto recortadas rente sobre rasgos reais e orelha dobrada sem fresta (`--dogear-size: 52px → 59px`).
- **6 variações (`data-sheet`):** `ficha`, `diario`, `capitulo`, `grimorio`, `guilda`, `notas`.
- **Lápis 2B & Borracha 60fps:** 2 canvases (`#pencil-committed` + `#pencil-live`), DPR até `2`, `getCoalescedEvents()`, `rAF`, zero `ctx.filter('blur')`, padrão procedural 64×64 de dente do papel, borracha progressiva em 3–4 passadas com arrasto borrado direcional e apagamento pixel-a-pixel em textos `[data-erasable]`.

### 01 — Marca-Páginas (`pages/01-bookmarks.html`)
- **Intercalação real de pilha:** `<nav class="bookmarks">` vive dentro de `.sheet-stack`; inativos em `z-index: 1` (atrás de `.paper-sheet` `z-index: 2`), ativo em `z-index: 5` (na frente da folha com cola/fita/grampos visíveis).
- **Física em 2 partes:** `.bm__stuck` (100% imóvel) + `.bm__free` (dobra suave na borda sem degrau).
- **8 variações prontas:** 2 post-its sem fita (`.bm--postit-amarelo`, `.bm--postit-kraft`) + 6 modelos com fita larga ou grampos (`.bm--fita-bordo`, `.bm--fita-musgo`, `.bm--rasgado`, `.bm--fita-ocre`, `.bm--couro`, `.bm--bilhete`).
- **Mobile (`<= 860px`):** pilha no topo (`top: -100px`), texto vertical de baixo para cima e fixações 100% dentro da folha.

### 02 — Tipografia Oficial & 5 Instrumentos (`pages/02-tipografia.html`)
- **Modo Ficha Impressa + Preenchimento à Mão:** `Lora` (títulos `h1`/`h2`), `IBM Plex Mono` (rótulos/carimbos), `Handlee` (canetas com micro-variação natural via `lib/handwriting.js`) e `Caveat` (lápis 2B).
- **Pauta de `2rem`:** todo texto pousa sempre **acima** da linha da pauta, no desktop e no mobile, escalando proporcionalmente com as configurações do navegador.
- **5 tintas calibradas (WCAG AA/AAA):** `.ink-nanquim`, `.ink-bic`, `.ink-red`, `.ink-pencil` e `.ink-stamp`.

### 03 — Objetos da Mesa (`pages/03-desk-props.html`)
- **Arquitetura 100% modular e reutilizável (0% WebGL/3D, ~27 KB total, 60fps):** cada objeto vive em seu próprio par `.css/.js` (`sound-coin`, `dice-d20`, `writing-tools`) sobre `props-base.css`, posicionado via CSS custom properties em `desk-props.css` — permitindo reutilizar apenas a moeda ou o d20 em qualquer página.
- **Moeda de D&D dupla-face (`sound-coin.js`):** cara em ouro/bronze martelado com alto-falante em relevo (som ligado) e coroa em ferro/prata oxidado riscado (silenciado); gira 540° no ar em 2.5D com separação real da sombra no papel, reflexo metálico e som metálico sincronizado (`sfx.coinFlip`).
- **Dado d20 com física de quiques (`dice-d20.js`):** 4 quiques parabólicos desacelerando com gravidade real, trajetória curva, separação de sombra proporcional à altura `z`, som sincronizado em cada impacto (`sfx.diceBounce`), brilho especular na resina, faíscas douradas + harmônico no **20 natural** e tremor + batida seca no **1**.
- **Lápis Nº 2, Borracha rabiscada e Tirinhas (`writing-tools.js`):** ao selecionar, lápis e borracha saem suavemente da folha (ou levantam no mobile), exibem selo clicável `Lápis em uso · guardar` / `Borracha ativa · guardar` e trocam o cursor para um lápis verde / borracha branca reais. Sem barra escura flutuante em nenhuma largura.

### 04 — Marcações & Campos Vivos (`pages/04-inline-marks.html`) *(Paginado via Marca-Páginas · Página 1 em revisão)*
- **Paginação física real:** usa os próprios marca-páginas do módulo 01 (`Marc. 1 · Memória`, `Marc. 2 · Ênfase`, `Marc. 3 · Ficha`, `Marc. 4 · Extras`) sem abas artificiais no meio da folha.
- **Página 1 · Memória & Correção (`#01`–`#03`):**
  - `#01 Palimpsesto` (`.mark-erased`, `data-old="NV. 22|NV. 23"`): apagamento irregular por erosão procedural SVG, grão seco de borracha e tooltip de histórico.
  - `#02 Rabisco Diagonal Fechado + Correção por Cima` (`.mark-strike` + `.mark-fix`): zigue-zague diagonal fechado em pixels reais 1:1 (`perfect-freehand`, ida e volta fechando o miolo) tampando de verdade a palavra antiga, com correção escrita logo acima.
  - `#03 Corretivo Líquido ("Errorex")` (`.mark-whiteout`, `data-under`, `--thick`): 4 recortes `.webp` fotorrealistas (~27.6 KB total) aplicados fisicamente sobre a palavra antiga real e sobre a pauta, com nova escrita a caneta por cima + tooltip revelando o que foi coberto.

---

## Como gerar previews standalone

```bash
# Empacotar uma bancada específica
python3 design-lab/lab/bundle.py pages/04-inline-marks.html /tmp/lab_04_inline_marks.html

# Empacotar todas as bancadas de uma vez
python3 design-lab/lab/bundle.py --all /tmp/design-lab-builds
```

---

## Roadmap

- [x] **00 — Folha Oficial + Clipe + Lápis 2B/Borracha + Sons** (`pages/00-folha.html`)
- [x] **01 — Marca-Páginas Físicos (8 variações + mobile)** (`pages/01-bookmarks.html`)
- [x] **02 — Tipografia Oficial + Pauta `2rem` + 5 Instrumentos** (`pages/02-tipografia.html`)
- [x] **Reorganização & Padrões do Design System** (`foundations/`, `components/`, `lib/`, `lab/`, `STANDARDS.md`)
- [x] **03 — Objetos da Mesa Modulares** (`pages/03-desk-props.html` · Lápis Nº 2, Borracha, Dado d20 e Moeda D&D)
- [ ] **04 — Marcações & Campos Vivos** (`pages/04-inline-marks.html` · Paginado — Pág. 1 `#01–#03` em revisão)
- [ ] **05 — Blocos da Ficha** (cabeçalho de personagem, atributos/skills, experiência, resumo)
- [ ] **06 — Grimório** (cards de certificados + selos/credenciais)
- [ ] **07 — Guilda** (cartão de contato, links e ações)
- [ ] **08 — Diário de Projetos** (cards, relatos e linha do tempo)
- [ ] *(Depois)* Modo escuro, `AGENTS.md` + skill `novo-relato-diario`, migração para **Astro + React + MDX + Tailwind v4**.

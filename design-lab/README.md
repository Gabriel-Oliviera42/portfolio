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
│   └── inline-marks/                    # [Kit paginado · 4 abas] 13 marcações táteis & campos vivos (#01–#13)
│       ├── inline-marks.css / .js       # Núcleo (InlineMarksCore + registry) + Marc. 1 (#01–#03: Palimpsesto, Rabisco 2B, Errorex)
│       ├── marks-emphasis.css / .js     # Marc. 2 · Ênfase (#04–#07: Marca-texto, Sublinhado, Circulado, Caixa)
│       ├── marks-sheet.css / .js        # Marc. 3 · Ficha & Carimbos (#08–#10: Carimbo gasto, Check interativo, Campo apagável)
│       ├── marks-extras.css / .js       # Marc. 4 · Extras (#11–#13: Fita crepe/washi, Nota + Seta à mão, Censurado revelável)
│       └── README.md                    # Catálogo completo HTML + mapeamento MDX das 13 marcações
│   └── sheet-blocks/                    # [Kit paginado · 4 abas] 12 divs & containers físicos do caderno (#01–#12)
│       ├── sheet-blocks.css / .js       # Núcleo (SheetBlocksCore + fita/grampo) + Divs 1 (#01–#03: Post-it, Rasgado, Ficha pautada)
│       ├── blocks-drawn.css / .js       # Divs 2 · Desenhados à Mão (#04–#06: Caixa esboçada, Moldura ornamentada, Callout)
│       ├── blocks-rpg.css / .js         # Divs 3 · Blocos Ficha RPG (#07–#09: Stat Block D&D, Dossiê carimbado, Pergaminho)
│       ├── blocks-doodles.css / .js     # Divs 4 · Desenhos de Canto & Extras (#10–#12: 6 Doodles de canto, Polaroid, Bilhete dobrado)
│       └── README.md                    # Catálogo completo das 12 divs + mapeamento Astro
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
│   └── bundle.py                        # Gera previews HTML standalone com CSS minificado, JS enxugado e imagens .webp embutidos
│
└── pages/                               # Bancadas interativas por módulo
    ├── 00-folha.html                    # 6 variações da folha + clipe + lápis/borracha + sons
    ├── 01-bookmarks.html                # 8 variações de marca-páginas (desktop + celular)
    ├── 02-tipografia.html               # Tipografia oficial + pauta 2rem + 5 instrumentos
    ├── 03-desk-props.html               # Objetos reais sobre a folha: Lápis Nº 2, Borracha, d20 e Moeda D&D
    ├── 04-inline-marks.html             # Catálogo completo das 13 Marcações (#01–#13) paginado pelos 4 Marca-Páginas físicos
    └── 05-sheet-blocks.html             # Catálogo completo das 12 Divs & Containers (#01–#12) paginado pelos 4 Marca-Páginas físicos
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
| `components/inline-marks/` | **Kit MDX modular (13 marcas)** | `src/components/marks/{Reescrito,Rabiscado,Corrigido,Errorex,Destaque,Sublinhado,Circulado,Caixa,Carimbo,Check,CampoLapis,EtiquetaFita,NotaSeta,Censurado}.astro` |
| `components/sheet-blocks/` | **Kit modular de Containers (12 divs)** | `src/components/blocks/{PostitCard,TornPaperCard,IndexCard,SketchBox,OrnateFrame,NoteCallout,StatBlock,QuestDossier,RibbonHeader,DoodleCard,PolaroidCard,FoldedNote}.astro` |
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

### 04 — Marcações & Campos Vivos (`pages/04-inline-marks.html`) *(4 Marca-Páginas · `#01`–`#13` completos)*
- **Paginação física real:** usa os marca-páginas físicos do módulo 01 (`Marc. 1 · Memória`, `Marc. 2 · Ênfase`, `Marc. 3 · Ficha`, `Marc. 4 · Extras`) sem abas artificiais no meio da folha, renderizando cada aba em Canvas `2x` DPR sob demanda.
- **Marc. 1 · Memória & Correção (`inline-marks.{css,js}`):** `#01 Palimpsesto`, `#02 Rabisco a Lápis 2B + Correção por Cima`, `#03 Corretivo Líquido "Errorex"` moldado à silhueta das letras.
- **Marc. 2 · Ênfase (`marks-emphasis.{css,js}`):** `#04 Marca-Texto Gasto`, `#05 Sublinhado à Mão`, `#06 Circulado à Mão`, `#07 Caixa Rabiscada`.
- **Marc. 3 · Ficha & Carimbos (`marks-sheet.{css,js}`):** `#08 Carimbo de Tinta Gasta`, `#09 Quadradinho de Check Interativo`, `#10 Campo de Lápis Apagável & Editável`.
- **Marc. 4 · Extras (`marks-extras.{css,js}`):** `#11 Fita Crepe / Kraft / Washi Rasgada`, `#12 Nota de Margem + Seta Curva à Mão`, `#13 Trecho Censurado Revelável`.

### 05 — Divs & Containers do Caderno (`pages/05-sheet-blocks.html`) *(4 Marca-Páginas · `#01`–`#12` completos)*
- **Divs 1 · Papéis & Colagens (`sheet-blocks.{css,js}`):** `#01 Bloquinho Post-it` (4 cores, navegação clicável, tachinha e fita), `#02 Recorte Rasgado + Fita Crepe` (quadriculado, kraft e pautado), `#03 Ficha Pautada de Arquivo Grampeada` (linha vermelha dinâmica + pauta azul `28px` + grampos metálicos).
- **Divs 2 · Desenhados à Mão (`blocks-drawn.{css,js}`):** `#04 Caixa Esboçada` (quinas cruzadas `┼`, traço duplo e sombra hachurada 2B), `#05 Moldura Ornamentada à Nanquim` (filigranas de canto + abertura medida para rótulo), `#06 Callout Rabiscado` (aquarela translúcida + barra chanfrada/hachurada + ícones à mão).
- **Divs 3 · Blocos de Ficha RPG (`blocks-rpg.{css,js}`):** `#07 Caixa de Atributo / Stat Block D&D` (cantos côncavos, escudo CA, hexágono + sub-oval), `#08 Painel de Missão / Dossiê Carimbado`, `#09 Pergaminho / Faixa Dobrada à Mão`.
- **Divs 4 · Desenhos de Canto & Extras (`blocks-doodles.{css,js}`):** `#10 Div com Desenho de Canto` (6 rabiscos à mão: `compass`, `d20`, `sword`, `coffee`, `quill`, `stars`), `#11 Polaroid / Miniatura` (cantoneiras de álbum ou fita crepe), `#12 Bilhete Dobrado Interativo` (desdobra com vinco real e som).

---

## Como gerar previews standalone

```bash
# Empacotar uma bancada específica
python3 design-lab/lab/bundle.py pages/05-sheet-blocks.html /tmp/lab_05_sheet_blocks.html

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
- [x] **04 — Marcações & Campos Vivos** (`pages/04-inline-marks.html` · 4 abas completas `#01–#13`)
- [ ] **05 — Divs & Containers do Caderno** (`pages/05-sheet-blocks.html` · 4 abas completas `#01–#12` — em revisão)
- [ ] **06 — Composição das Páginas Reais** (Ficha de Personagem, Grimório, Guilda e Diário de Projetos)
- [ ] *(Depois)* Modo escuro, `AGENTS.md` + skill `novo-relato-diario`, migração para **Astro + React + MDX + Tailwind v4**.

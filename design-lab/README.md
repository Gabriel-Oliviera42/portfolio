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
│   └── desk-props/                      # [Ilha interativa] Objetos flat-lay reais na mesa (Lápis, Borracha, d20, Moeda)
│       ├── assets/                      # 4 recortes .webp fotorrealistas (~33 KB total, 0% WebGL)
│       │   ├── pencil.webp
│       │   ├── eraser.webp
│       │   ├── d20.webp
│       │   └── coin.webp
│       ├── desk-props.css
│       └── desk-props.js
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
│   └── bundle.py                        # Gera previews HTML standalone com CSS, JS e imagens .webp embutidos
│
└── pages/                               # Bancadas interativas por módulo
    ├── 00-folha.html                    # 6 variações da folha + clipe + lápis/borracha + sons
    ├── 01-bookmarks.html                # 8 variações de marca-páginas (desktop + celular)
    ├── 02-tipografia.html               # Tipografia oficial + pauta 2rem + 5 instrumentos
    └── 03-desk-props.html               # Mesa limpa com objetos reais flat-lay: Lápis Nº 2, Borracha, d20 e Moeda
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
| `components/desk-props/` | **Ilha React interativa** | `src/components/islands/DeskProps.tsx` (`client:idle`) + `public/assets/desk-props/*.webp` |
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

### 03 — Objetos da Mesa (`pages/03-desk-props.html`) *(Em revisão)*
- **Objetos reais pousados em cima da folha em todas as larguras (0% WebGL/3D, ~33 KB total, 60fps):** 4 recortes `.webp` fotorrealistas (`pencil.webp`, `eraser.webp`, `d20.webp`, `coin.webp`) com sombra quente de contato direto no papel — **sem nenhuma barra escura ou fila de botões** em nenhum dispositivo.
- **Desktop (`>= 861px`):** Lápis escolar verde surrado `Nº 2 · HB` pousado na margem esquerda da folha (desliza pra madeira ao ativar), Borracha branca nua com rabisco de BIC no topo-direita perto do café (desliza pra borda superior ao ativar), Moeda antiga de bronze na margem esquerda abaixo do clipe, Dado d20 bordô marmorizado na margem direita (rola pela borda sem invadir texto, com reação no `20` natural / `1`) e tirinhas rasgadas `Desfazer / Restaurar` no topo ao lado do clipe (ocultas até riscar/apagar).
- **Painel médio & Celular (`<= 860px`):** Os mesmos 4 objetos continuam espalhados organicamente nos cantos livres do topo da folha (abaixo das abas e acima do título, respeitando o baseline de `2rem`), sem nunca cobrir o texto.

---

## Como gerar previews standalone

```bash
# Empacotar uma bancada específica
python3 design-lab/lab/bundle.py pages/03-desk-props.html /tmp/lab_03_desk_props.html

# Empacotar todas as bancadas de uma vez
python3 design-lab/lab/bundle.py --all /tmp/design-lab-builds
```

---

## Roadmap

- [x] **00 — Folha Oficial + Clipe + Lápis 2B/Borracha + Sons** (`pages/00-folha.html`)
- [x] **01 — Marca-Páginas Físicos (8 variações + mobile)** (`pages/01-bookmarks.html`)
- [x] **02 — Tipografia Oficial + Pauta `2rem` + 5 Instrumentos** (`pages/02-tipografia.html`)
- [x] **Reorganização & Padrões do Design System** (`foundations/`, `components/`, `lib/`, `lab/`, `STANDARDS.md`)
- [ ] **03 — Objetos da Mesa** (`pages/03-desk-props.html` · Lápis 2B, Borracha, Dado d20 e Moeda de Som — em revisão)
- [ ] **04 — Blocos da Ficha** (cabeçalho de personagem, atributos/skills, experiência, resumo)
- [ ] **05 — Grimório** (cards de certificados + selos/credenciais)
- [ ] **06 — Guilda** (cartão de contato, links e ações)
- [ ] **07 — Diário de Projetos** + marcações especiais (palimpsesto, rasura, marca-texto, notas de margem)
- [ ] *(Depois)* Modo escuro, `AGENTS.md` + skill `novo-relato-diario`, migração para **Astro + React + MDX + Tailwind v4**.

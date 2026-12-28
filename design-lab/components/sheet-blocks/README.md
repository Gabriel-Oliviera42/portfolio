# SheetBlocks — Catálogo Completo de Divs & Containers do Caderno (`#01`–`#12`)

Kit modular de **12 containers físicos** organizados nos **4 marca-páginas físicos** (`Divs 1` a `Divs 4`), renderizados em **Canvas `2x` DPR + CSS `@layer components`** — 0% WebGL, 60fps, contraste WCAG 2.2 AA/AAA e `0px` overflow em desktop, painel 660px e mobile 390px.

## Arquitetura modular dos arquivos

```text
components/sheet-blocks/
├── sheet-blocks.css / .js      # Núcleo (SheetBlocksCore + registry + fita/grampo/traço) + Divs 1 (#01–#03)
├── blocks-drawn.css / .js      # Divs 2 · Desenhados à Mão (#04–#06)
├── blocks-rpg.css / .js        # Divs 3 · Blocos de Ficha RPG (#07–#09)
├── blocks-doodles.css / .js    # Divs 4 · Desenhos de Canto & Extras (#10–#12)
└── README.md                   # Este guia
```

---

## Divs 1 · Papéis & Colagens (`sheet-blocks.{css,js}`)

| # | Container | Uso no HTML | Variações / Futuro componente Astro |
| --- | --- | --- | --- |
| 01 | **Bloquinho Post-it Colado** | `<div class="block-postit block-postit--amarelo">...</div>` | `--kraft`, `--salvia`, `--rosa`, `--pin`, `--tape` + lista `.postit-nav` · `<PostitCard>` |
| 02 | **Recorte Rasgado + Fita Crepe** | `<div class="block-torn block-torn--quadriculado">...</div>` | `--kraft`, `--pautado`, `--tape-top` · `<TornPaperCard>` |
| 03 | **Ficha Pautada Grampeada** | `<div class="block-index-card">...</div>` | `--pair` (2 grampos no topo), pauta azul `28px` + linha vermelha dinâmica · `<IndexCard>` |

## Divs 2 · Desenhados à Mão (`blocks-drawn.{css,js}`)

| # | Container | Uso no HTML | Variações / Futuro componente Astro |
| --- | --- | --- | --- |
| 04 | **Caixa Esboçada à Mão** | `<div class="block-sketch block-sketch--hatch">...</div>` | `--double`, `--bic`, `--red`, `--nanquim`, `--hatch` (sombra diagonal 2B) · `<SketchBox>` |
| 05 | **Moldura Ornamentada à Nanquim** | `<div class="block-ornate block-ornate--sepia"><span class="block-ornate__badge">...</span>...</div>` | `--red`, `--bic`, abertura automática para o rótulo no topo · `<OrnateFrame>` |
| 06 | **Callout Rabiscado + Aquarela** | `<aside class="block-callout block-callout--warn">...</aside>` | `--tip`, `--warn`, `--info`, `--pencil` (barra chanfrada/hachurada + ícone à mão) · `<NoteCallout>` |

## Divs 3 · Blocos de Ficha RPG (`blocks-rpg.{css,js}`)

| # | Container | Uso no HTML | Variações / Futuro componente Astro |
| --- | --- | --- | --- |
| 07 | **Caixa de Atributo / Stat Block** | `<div class="block-stat block-stat--shield">...</div>` | padrão (cantos côncavos), `--shield` (escudo CA), `--hex` + `__label`, `__val`, `__sub` · `<StatBlock>` |
| 08 | **Painel de Missão / Dossiê** | `<section class="block-dossier block-dossier--sepia"><span class="block-dossier__tab">...</span>...</section>` | `--sepia`, `--red`, `--ok` + `__meta` · `<QuestDossier>` |
| 09 | **Pergaminho / Faixa Dobrada** | `<div class="block-ribbon block-ribbon--pencil">Título</div>` | padrão (sépia), `--pencil`, `--red` · `<RibbonHeader>` |

## Divs 4 · Desenhos de Canto & Extras (`blocks-doodles.{css,js}`)

| # | Container | Uso no HTML | Variações / Futuro componente Astro |
| --- | --- | --- | --- |
| 10 | **Div com Desenho de Canto** | `<div class="block-doodle" data-doodle="compass">...</div>` | `compass`, `d20`, `sword`, `coffee`, `quill`, `stars` + `--red`, `--bic` · `<DoodleCard>` |
| 11 | **Polaroid / Miniatura** | `<figure class="block-photo"><div class="block-photo__frame">...</div><figcaption class="block-photo__cap">...</figcaption></figure>` | cantoneiras de álbum (padrão) ou `--tape` (fita crepe) · `<PolaroidCard>` |
| 12 | **Bilhete Dobrado Interativo** | `<div class="block-folded">...</div>` | `.is-open` inicia desdobrado; clicar desdobra com vinco central + som de papel · `<FoldedNote>` |

# Padrões de Arquitetura — Design System (Caderno de Campo)

Este guia é a **fonte oficial de regras** para criar e evoluir os módulos do portfólio (`03`, `04`, `05`, `06`...) no `design-lab` e migrá-los **1 para 1** para **Astro + React + MDX + Tailwind v4** sem retrabalho.

---

## 1. "O que vira o quê?" (Taxonomia Oficial)

Sempre que surgir um elemento novo, decida onde ele mora usando esta tabela:

| Pergunta | Categoria no `design-lab/` | Destino no Astro + React + Tailwind v4 | Exemplos reais |
| --- | --- | --- | --- |
| É uma cor, tamanho, fonte, sombra, textura ou regra global do caderno? | **`foundations/`** *(não é componente)* | `src/styles/` (`@theme` + `@layer base/utilities`) + `SvgDefs.astro` | `tokens.css`, `typography.css`, `baseline.css`, `svg-defs.js` |
| Tem estrutura HTML + visual próprio e será reutilizado em páginas/seções, **sem estado complexo**? | **`components/<nome>/`** *(componente estático + micro-JS opcional)* | `src/components/<Nome>.astro` *(zero JS de framework!)* | `notebook-sheet/`, `paperclip/`, `bookmarks/`, futuros `sheet-blocks/`, `certificate-card/`, `guild-card/` |
| Precisa de **estado contínuo no cliente** (canvas, desenho, filtros interativos, formulários dinâmicos)? | **`components/<nome>/`** *(marcado como Ilha Interativa)* | `src/components/islands/<Nome>.tsx` (`client:idle` ou `client:visible`) | `pencil-overlay/` (`<PencilOverlay client:idle />`) |
| É lógica/motor JS puro **sem HTML nem CSS próprio**, usado por vários componentes? | **`lib/`** *(utilitário/serviço)* | `src/lib/<nome>.ts` | `paper-sfx.js` (Web Audio), `handwriting.js` (variação por palavra) |
| É código de terceiros? | **`vendor/`** | `package.json` (dependência npm) | `perfect-freehand.js` |
| Serve apenas para testar/depurar no laboratório (barra de toggles, simulador mobile, bundler)? | **`lab/`** e **`pages/`** | **Descartado** na migração para produção | `lab-shell.css`, `bundle.py`, `00..05-*.html` |

> **Regra prática:** *Co-location* — cada componente em `components/` tem **sua própria pasta** (`components/<nome>/<nome>.css` + `<nome>.js` se precisar). Nunca misture utilitários puros (`lib/`) nem estilos de laboratório (`lab/`) dentro de `components/`.

---

## 2. CSS Cascade Layers (`@layer`)

`foundations/layers.css` declara a ordem única de prioridade e **deve ser sempre o primeiro CSS importado**:

```css
@layer reset, tokens, base, layout, components, utilities, lab;
```

- **`reset`** (`foundations/reset.css`): box-sizing, body, `:focus-visible`, `.sr-only`, `prefers-reduced-motion`.
- **`tokens`** (`foundations/tokens.css`): todas as variáveis CSS em 3 níveis (superfície/geometria → semântico/tipografia/tintas → texturas procedurais). **Proibido criar `:root` solto com tokens globais em arquivos de componente** (variáveis privadas locais do componente, como `--clip-x` ou `--tilt`, ficam escopadas no seletor do próprio componente).
- **`base`** (`foundations/typography.css`): tipografia oficial e classes das 5 tintas (`.ink-*`).
- **`layout`** (`foundations/reset.css`): palco `.desk-stage` e grids de macro-layout.
- **`components`** (`components/*/*.css`): estilos encapsulados de cada peça visual.
- **`utilities`** (`foundations/baseline.css`): utilitários de pauta (`.bl-*`, `.sheet-overlay`) que sempre vencem defaults de `base` e `components` sem precisar de `!important`.
- **`lab`** (`lab/lab-shell.css` e `<style>` local das bancadas): barra de testes e toggles de inspeção.

> **Alinhamento Tailwind v4:** no Astro, Tailwind v4 usa `@layer theme, base, components, utilities` + `@theme` CSS-first. Nossa estrutura entra sem reescrita e sem briga de especificidade.

---

## 3. Contrato da Pauta (`--line-step: 2rem`)

Todo componente dentro de `.paper-sheet__content` obedece a **uma das duas categorias**:

1. **Escrito diretamente sobre a folha** (títulos, parágrafos, campos de ficha, listas, experiência):
   - `line-height`, `margin-top`, `margin-bottom` e `min-height` são **múltiplos exatos de `var(--line-step)` (`2rem` = `32px` no padrão `16px`)**.
   - **Nunca usar `border-top` / `border-bottom` de `1px`** no fluxo (desloca todas as linhas abaixo). Usar `.bl-field-line` (`box-shadow: inset 0 -1px 0 ...`) ou `.bl-divider` (`height: var(--line-step)`).
   - O ajuste fino para o texto pousar **sempre acima da pauta** usa `position: relative; top: var(--bl-*)` (deslocamento visual puro, sem alterar o fluxo).
   - Usar sempre `rem` (e `var(--line-step)`) para que pauta e texto escalem juntos se o usuário aumentar a fonte do navegador.
2. **Objeto colado por cima da folha** (cards de certificado do Grimório, post-its, fotos, selos):
   - Recebe a classe `.sheet-overlay` (cobre as linhas da pauta com fundo próprio e mantém margem externa múltipla de `var(--line-step)`, devolvendo o texto seguinte na linha exata).

---

## 4. Tipografia Oficial & 5 Instrumentos de Escrita

Modo oficial: **Ficha Impressa + Preenchimento à Mão**.

| Papel | Fonte | Classe(s) | Uso |
| --- | --- | --- | --- |
| Títulos impressos da ficha | `Lora` (600, 700) | `.sheet-h1`, `.sheet-h2` + `.ink-nanquim .ink-organic` | Estrutura impressa da página |
| Rótulos / Carimbos técnicos | `IBM Plex Mono` (400, 600) | `.sheet-h3`, `.ink-stamp` | Labels de campo (`CLASSE`, `NÍVEL`), datas, códigos |
| Preenchimento à caneta | `Handlee` (400) | `.sheet-p`, `.sheet-list` + `data-hand` | Conteúdo principal escrito à mão |
| Anotações a lápis 2B | `Caveat` (400..700) | `.ink-pencil` + `data-hand` *(+ `data-erasable` se apagável)* | Valores dinâmicos, notas de margem e rascunhos |

**Os 5 instrumentos calibrados (WCAG AA/AAA sobre papel `#ecdcb8`):**
- `.ink-nanquim` — Caneta nanquim preta (`.ink-organic` apenas em `h1`/`h2`, nunca em parágrafos longos).
- `.ink-bic` — Caneta esferográfica azul BIC.
- `.ink-red` — Caneta vermelha/bordô (revisões e destaques pontuais).
- `.ink-pencil` — Lápis grafite 2B (quando leva `data-erasable`, é carimbado no `#pencil-committed` mantendo o HTML real transparente e 100% selecionável/acessível por baixo).
- `.ink-stamp` — Carimbo/máquina levemente gasto.

> **Evolução futura (caligrafia própria):** como as fontes vivem apenas em tokens (`--font-body`, `--font-pencil`) em `foundations/tokens.css`, trocar para uma fonte `.woff2` gerada com a sua própria letra (ex.: Calligraphr) exige alterar **1 única linha**.

---

## 5. Performance & Acessibilidade Obrigatórias

- **Zero filtro SVG em blocos longos ou animações:** `feTurbulence` só entra em títulos curtos (`.ink-organic`) e manchas estáticas em `.paper-sheet__bg`.
- **Isolamento do Canvas:** `drop-shadow` da folha fica exclusivamente em `.paper-sheet__shadow` (nunca em `.paper-sheet`), evitando recomposição pesada ao desenhar a 60fps.
- **Lápis/Borracha:** 2 canvases empilhados (`#pencil-committed` + `#pencil-live`), `rAF`, zero `ctx.filter('blur')`, `pointer-events: none` quando desligado, tecla `Esc` desativa a ferramenta.
- **WCAG 2.2 AA:** contraste mínimo `4.5:1` em toda área de leitura; `:focus-visible` explícito; `prefers-reduced-motion: reduce` respeitado; elementos puramente decorativos (manchas, rasgos, clipe traseiro, SVG defs) sempre com `aria-hidden="true"`.
- **Responsividade (desktop `> 860px` e mobile `<= 860px`):** toda bancada nova deve ser auditada visualmente em `1280px` e `390px` (com e sem `data-debug-grid="on"`).

---

## 6. Checklist para Criar um Novo Componente (`03`, `04`, `05`, `06`...)

1. **Decidir a categoria** usando a tabela da Seção 1 (`components/<nome>/` vs `lib/` vs `foundations/`).
2. **Criar a pasta co-localizada:** `design-lab/components/<nome>/<nome>.css` (dentro de `@layer components { ... }`) + `<nome>.js` apenas se houver interação própria.
3. **Consumir apenas tokens existentes** de `foundations/tokens.css`. Se precisar de token verdadeiramente novo e compartilhado, adicionar no nível certo de `foundations/tokens.css`.
4. **Se precisar de novos filtros/símbolos SVG**, registrar em `foundations/svg-defs.js` (nunca colar `<svg><defs>` solto na página!).
5. **Criar a bancada em `design-lab/pages/0X-<nome>.html`** seguindo a ordem padrão de imports:
   ```html
   <link rel="stylesheet" href="../foundations/layers.css">
   <link rel="stylesheet" href="../foundations/tokens.css">
   <link rel="stylesheet" href="../foundations/reset.css">
   <link rel="stylesheet" href="../foundations/typography.css">
   <link rel="stylesheet" href="../foundations/baseline.css">
   <link rel="stylesheet" href="../components/notebook-sheet/notebook-sheet.css">
   <link rel="stylesheet" href="../components/paperclip/paperclip.css">
   <link rel="stylesheet" href="../components/bookmarks/bookmarks.css">
   <link rel="stylesheet" href="../components/<novo>/<novo>.css">
   <link rel="stylesheet" href="../lab/lab-shell.css">
   ```
   E logo após `<body>`: `<script src="../foundations/svg-defs.js"></script>`.
6. **Auditar desktop (`1280px`) + mobile (`390px`) + `Grade 2rem`**, empacotar com `python3 design-lab/lab/bundle.py`, atualizar `design-lab/index.html` e `README.md`, e fazer commit na branch `design-lab`.

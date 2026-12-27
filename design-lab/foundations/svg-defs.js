/* Fonte única da verdade para todos os filtros, gradientes e símbolos SVG do caderno.
 *
 * Elimina a duplicação de <svg><defs> entre páginas do Design Lab e funciona 100% offline
 * (inclusive via file:// e nos previews HTML standalone).
 *
 * Migração Astro: vira um único componente `<SvgDefs />` montado uma vez no `BaseLayout.astro`.
 */
(function (global) {
  'use strict';

  const SVG_DEFS_MARKUP = `
<svg id="notebook-svg-defs" width="0" height="0" style="position:absolute;overflow:hidden;pointer-events:none" aria-hidden="true">
  <defs>
    <!-- Absorção orgânica de tinta nanquim nas fibras (sRGB evita lavar a cor; só em h1/h2) -->
    <filter id="ink-bleed" color-interpolation-filters="sRGB" x="-4%" y="-10%" width="108%" height="120%">
      <feTurbulence type="fractalNoise" baseFrequency="0.62" numOctaves="2" seed="11" result="n"/>
      <feDisplacementMap in="SourceGraphic" in2="n" scale="0.72" xChannelSelector="R" yChannelSelector="G"/>
    </filter>

    <!-- Filtros de manchas de café, dobra e desgastes -->
    <filter id="coffee-stain" x="-15%" y="-15%" width="130%" height="130%">
      <feTurbulence type="fractalNoise" baseFrequency="0.065" numOctaves="4" seed="19" result="n"/>
      <feDisplacementMap in="SourceGraphic" in2="n" scale="5.5" xChannelSelector="R" yChannelSelector="G" result="d"/>
      <feGaussianBlur in="d" stdDeviation="0.9"/>
    </filter>
    <filter id="coffee-spill" x="-20%" y="-20%" width="140%" height="140%">
      <feTurbulence type="fractalNoise" baseFrequency="0.038" numOctaves="4" seed="27" result="n"/>
      <feDisplacementMap in="SourceGraphic" in2="n" scale="16" xChannelSelector="R" yChannelSelector="G" result="d"/>
      <feGaussianBlur in="d" stdDeviation="1.4"/>
    </filter>
    <filter id="crease-organic" x="-5%" y="-40%" width="110%" height="180%">
      <feTurbulence type="fractalNoise" baseFrequency="0.03 0.14" numOctaves="3" seed="8" result="n"/>
      <feDisplacementMap in="SourceGraphic" in2="n" scale="3.2" xChannelSelector="R" yChannelSelector="G" result="d"/>
      <feGaussianBlur in="d" stdDeviation="0.6"/>
    </filter>
    <filter id="scorch-halo" x="-35%" y="-15%" width="170%" height="130%">
      <feTurbulence type="fractalNoise" baseFrequency="0.028 0.018" numOctaves="4" seed="41" result="n"/>
      <feDisplacementMap in="SourceGraphic" in2="n" scale="16" xChannelSelector="R" yChannelSelector="G" result="d"/>
      <feGaussianBlur in="d" stdDeviation="8.5"/>
    </filter>
    <filter id="scorch-mid" x="-30%" y="-12%" width="160%" height="124%">
      <feTurbulence type="fractalNoise" baseFrequency="0.055 0.035" numOctaves="4" seed="31" result="n"/>
      <feDisplacementMap in="SourceGraphic" in2="n" scale="11" xChannelSelector="R" yChannelSelector="G" result="d"/>
      <feGaussianBlur in="d" stdDeviation="3.2"/>
    </filter>
    <filter id="scorch-edge" x="-25%" y="-10%" width="150%" height="120%">
      <feTurbulence type="fractalNoise" baseFrequency="0.11 0.06" numOctaves="3" seed="17" result="n"/>
      <feDisplacementMap in="SourceGraphic" in2="n" scale="5" xChannelSelector="R" yChannelSelector="G" result="d"/>
      <feGaussianBlur in="d" stdDeviation="1.1"/>
    </filter>
    <filter id="dogear-cast" x="-35%" y="-35%" width="170%" height="170%">
      <feGaussianBlur stdDeviation="2.6"/>
    </filter>

    <!-- Filtros físicos das Marcações Táteis (#01 Palimpsesto, #02 Rasura, #03 Errorex) -->
    <!-- #01A: Apagamento irregular de borracha (come pedaços das letras antigas + arrasto horizontal + vinco no papel) -->
    <filter id="palimpsest-erased-a" color-interpolation-filters="sRGB" x="-22%" y="-25%" width="144%" height="150%">
      <feTurbulence type="fractalNoise" baseFrequency="0.07 0.24" numOctaves="3" seed="17" result="rubN"/>
      <feColorMatrix in="rubN" type="matrix"
        values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 2.9 -1.25" result="rubMask"/>
      <feComposite in="SourceGraphic" in2="rubMask" operator="in" result="chipped"/>
      <feTurbulence type="fractalNoise" baseFrequency="0.72 0.55" numOctaves="2" seed="5" result="toothN"/>
      <feColorMatrix in="toothN" type="matrix"
        values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1.8 -0.35" result="toothMask"/>
      <feComposite in="chipped" in2="toothMask" operator="in" result="powdery"/>
      <!-- Arrasto horizontal de pó de grafite esfregado pela borracha -->
      <feGaussianBlur in="SourceGraphic" stdDeviation="2.8 0.35" result="smearRaw"/>
      <feComponentTransfer in="smearRaw" result="smear">
        <feFuncA type="linear" slope="0.28"/>
      </feComponentTransfer>
      <!-- Vinco sutil (deboss) deixado pela ponta do lápis antigo no papel -->
      <feOffset in="SourceGraphic" dx="0.65" dy="0.75" result="dentOff"/>
      <feColorMatrix in="dentOff" type="matrix"
        values="0 0 0 0 0.99  0 0 0 0 0.96  0 0 0 0 0.87  0 0 0 0.42 0" result="dentLight"/>
      <feMerge>
        <feMergeNode in="dentLight"/>
        <feMergeNode in="smear"/>
        <feMergeNode in="powdery"/>
      </feMerge>
    </filter>

    <!-- #01B: Segunda semente p/ camadas mais antigas (ainda mais comidas pela borracha) -->
    <filter id="palimpsest-erased-b" color-interpolation-filters="sRGB" x="-22%" y="-25%" width="144%" height="150%">
      <feTurbulence type="fractalNoise" baseFrequency="0.08 0.28" numOctaves="3" seed="43" result="rubN"/>
      <feColorMatrix in="rubN" type="matrix"
        values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 3.1 -1.42" result="rubMask"/>
      <feComposite in="SourceGraphic" in2="rubMask" operator="in" result="chipped"/>
      <feGaussianBlur in="SourceGraphic" stdDeviation="3.4 0.42" result="smearRaw"/>
      <feComponentTransfer in="smearRaw" result="smear">
        <feFuncA type="linear" slope="0.22"/>
      </feComponentTransfer>
      <feMerge>
        <feMergeNode in="smear"/>
        <feMergeNode in="chipped"/>
      </feMerge>
    </filter>

    <!-- #01C: Mancha orgânica seca de borracha (poeira horizontal de grafite com grão fibroso do papel) -->
    <filter id="palimpsest-rub" color-interpolation-filters="sRGB" x="-26%" y="-40%" width="152%" height="180%">
      <feTurbulence type="fractalNoise" baseFrequency="0.032 0.095" numOctaves="3" seed="29" result="warpN"/>
      <feDisplacementMap in="SourceGraphic" in2="warpN" scale="9" xChannelSelector="R" yChannelSelector="G" result="warped"/>
      <feGaussianBlur in="warped" stdDeviation="6.2 2.9" result="soft"/>
      <!-- Modula suavemente com micro-fibra seca de papel (evita aspecto "airbrush" de drop-shadow) -->
      <feTurbulence type="fractalNoise" baseFrequency="0.48 0.34" numOctaves="2" seed="7" result="grainN"/>
      <feColorMatrix in="grainN" type="matrix"
        values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.65 0.55" result="grainMask"/>
      <feComposite in="soft" in2="grainMask" operator="in"/>
    </filter>

    <!-- #02: Dente de papel em riscos de grafite (perfect-freehand) -->
    <filter id="graphite-strike" color-interpolation-filters="sRGB" x="-5%" y="-15%" width="110%" height="130%">
      <feTurbulence type="fractalNoise" baseFrequency="0.92 0.68" numOctaves="2" seed="13" result="g"/>
      <feColorMatrix in="g" type="matrix"
        values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1.45 -0.18" result="tooth"/>
      <feComposite in="SourceGraphic" in2="tooth" operator="in"/>
    </filter>

    <!-- #03: Textura acrílica fosca de corretivo líquido ("Errorex") seco rente ao papel -->
    <filter id="whiteout-paint" color-interpolation-filters="sRGB" x="-8%" y="-24%" width="116%" height="148%">
      <!-- 1. Borda orgânica de tinta líquida secando nas fibras do papel -->
      <feTurbulence type="fractalNoise" baseFrequency="0.055 0.16" numOctaves="3" seed="21" result="edgeN"/>
      <feDisplacementMap in="SourceGraphic" in2="edgeN" scale="2.2" xChannelSelector="R" yChannelSelector="G" result="rough"/>
      <!-- 2. Micro-textura fosca/giz interna (variação sutil de espessura da tinta acrílica) -->
      <feTurbulence type="fractalNoise" baseFrequency="0.24 0.72" numOctaves="3" seed="37" result="chalkN"/>
      <feColorMatrix in="chalkN" type="matrix"
        values="0 0 0 0 0.89  0 0 0 0 0.85  0 0 0 0 0.76  0 0 0 0.15 0" result="chalkTint"/>
      <feComposite in="chalkTint" in2="rough" operator="in" result="chalkClip"/>
      <!-- 3. Vinco microscópico de tinta seca encostada no papel (SEM drop-shadow flutuante de pílula!) -->
      <feOffset in="rough" dx="0.25" dy="0.55" result="rimOff"/>
      <feGaussianBlur in="rimOff" stdDeviation="0.32" result="rimBlur"/>
      <feColorMatrix in="rimBlur" type="matrix"
        values="0 0 0 0 0.44  0 0 0 0 0.34  0 0 0 0 0.18  0 0 0 0.24 0" result="rimShadow"/>
      <feMerge>
        <feMergeNode in="rimShadow"/>
        <feMergeNode in="rough"/>
        <feMergeNode in="chalkClip"/>
      </feMerge>
    </filter>

    <!-- Gradientes físicos compartilhados -->
    <linearGradient id="clip-metal" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#dfe4e8"/>
      <stop offset="35%" stop-color="#8b9298"/>
      <stop offset="68%" stop-color="#c8cfd4"/>
      <stop offset="100%" stop-color="#596066"/>
    </linearGradient>
    <linearGradient id="crease-fade" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#5a3c18" stop-opacity="0.34"/>
      <stop offset="22%" stop-color="#5a3c18" stop-opacity="0.16"/>
      <stop offset="50%" stop-color="#5a3c18" stop-opacity="0.22"/>
      <stop offset="78%" stop-color="#5a3c18" stop-opacity="0.14"/>
      <stop offset="100%" stop-color="#5a3c18" stop-opacity="0.32"/>
    </linearGradient>
    <linearGradient id="dogear-matte" x1="0.52" y1="0.52" x2="0.06" y2="0.06">
      <stop offset="0%" stop-color="#c8b082"/>
      <stop offset="22%" stop-color="#e7d6af"/>
      <stop offset="62%" stop-color="#efe2be"/>
      <stop offset="100%" stop-color="#d8c398"/>
    </linearGradient>

    <!-- Símbolo único de anel de copo (diâmetro padronizado por --mug-size: 184px) -->
    <symbol id="mug-ring" viewBox="0 0 200 200">
      <g filter="url(#coffee-stain)" fill="none">
        <circle cx="100" cy="100" r="76" stroke="#6e3f19" stroke-width="6.2" stroke-linecap="round" stroke-opacity="0.58" stroke-dasharray="165 24 120 14 85 28"/>
        <circle cx="102" cy="98" r="72" stroke="#8b5526" stroke-width="3" stroke-linecap="round" stroke-opacity="0.4" stroke-dasharray="95 30 140 20"/>
        <circle cx="100" cy="100" r="74" fill="#8b5526" fill-opacity="0.065"/>
        <circle cx="164" cy="158" r="4.6" fill="#6e3f19" fill-opacity="0.38"/>
        <circle cx="173" cy="148" r="2.2" fill="#6e3f19" fill-opacity="0.42"/>
      </g>
    </symbol>

    <!-- Queimado lateral sutil (rente à borda, sem quinas artificiais) -->
    <symbol id="side-scorch" viewBox="0 0 90 230">
      <ellipse cx="92" cy="115" rx="56" ry="96" fill="#a86220" fill-opacity="0.22" filter="url(#scorch-halo)"/>
      <path d="M96 34 C76 48 64 78 62 114 C60 148 72 180 96 198 Z" fill="#6f360c" fill-opacity="0.32" filter="url(#scorch-mid)"/>
      <path d="M96 58 C84 72 80 94 79 116 C78 138 83 160 96 174 Z" fill="#2c1305" fill-opacity="0.48" filter="url(#scorch-edge)"/>
    </symbol>

    <!-- Rasgados fibrosos sutis nas bordas -->
    <symbol id="edge-rip-slit" viewBox="0 0 36 18">
      <path d="M0 7.4 L10 9.6 L19 7.8 L29 10.2 L19 10.7 L10 11.8 L0 12.2 Z" fill="#2b1e10" fill-opacity="0.34"/>
      <path d="M0 7.3 L10 9.5 L19 7.7 L29 10.1" stroke="#faf2de" stroke-width="0.9" stroke-opacity="0.72" fill="none"/>
      <path d="M0 12.2 L10 11.8 L19 10.7 L29 10.2" stroke="#8a6c3e" stroke-width="0.75" stroke-opacity="0.58" fill="none"/>
    </symbol>
    <symbol id="edge-rip-short" viewBox="0 0 24 14">
      <path d="M0 5.2 L7 6.8 L16 6.2 L9 8.2 L0 9.1 Z" fill="#2b1e10" fill-opacity="0.32"/>
      <path d="M0 5.1 L7 6.7 L16 6.1" stroke="#faf2de" stroke-width="0.85" stroke-opacity="0.7" fill="none"/>
      <path d="M0 9.1 L9 8.2 L16 6.2" stroke="#8a6c3e" stroke-width="0.7" stroke-opacity="0.55" fill="none"/>
    </symbol>
    <symbol id="edge-rip-double" viewBox="0 0 28 26">
      <path d="M0 4.5 L9 6.2 L19 5.3 L10 7.4 L0 8.0 Z" fill="#2b1e10" fill-opacity="0.32"/>
      <path d="M0 4.4 L9 6.1 L19 5.2" stroke="#faf2de" stroke-width="0.8" stroke-opacity="0.68" fill="none"/>
      <path d="M0 16.4 L7 18.0 L13 17.4 L7 19.3 L0 19.9 Z" fill="#2b1e10" fill-opacity="0.28"/>
      <path d="M0 16.3 L7 17.9 L13 17.3" stroke="#faf2de" stroke-width="0.75" stroke-opacity="0.65" fill="none"/>
    </symbol>
    <symbol id="edge-rip-vert" viewBox="0 0 18 28">
      <path d="M7.5 0 L9.4 10 L7.9 18 L10.1 25 L10.7 18 L11.7 10 L12.1 0 Z" fill="#2b1e10" fill-opacity="0.33"/>
      <path d="M7.4 0 L9.3 10 L7.8 18 L10.0 25" stroke="#faf2de" stroke-width="0.85" stroke-opacity="0.72" fill="none"/>
      <path d="M12.1 0 L11.7 10 L10.7 18 L10.1 25" stroke="#8a6c3e" stroke-width="0.7" stroke-opacity="0.55" fill="none"/>
    </symbol>

    <!-- Foxing (manchas de envelhecimento do papel) -->
    <symbol id="foxing-cluster" viewBox="0 0 150 240">
      <g filter="url(#coffee-stain)" fill="#8c5b24">
        <circle cx="118" cy="34" r="3.4" fill-opacity="0.32"/>
        <circle cx="128" cy="48" r="1.8" fill-opacity="0.38"/>
        <circle cx="104" cy="64" r="5.2" fill-opacity="0.18"/>
        <circle cx="132" cy="96" r="2.6" fill-opacity="0.3"/>
        <circle cx="116" cy="128" r="7.5" fill-opacity="0.14"/>
        <circle cx="126" cy="144" r="2.1" fill-opacity="0.34"/>
        <circle cx="96" cy="172" r="4.0" fill-opacity="0.2"/>
        <circle cx="122" cy="198" r="2.8" fill-opacity="0.28"/>
        <circle cx="136" cy="212" r="1.6" fill-opacity="0.35"/>
      </g>
    </symbol>

    <!-- Par de grampos metálicos dos marca-páginas -->
    <symbol id="staple-pair" viewBox="0 0 14 36">
      <g>
        <rect x="2" y="4" width="10" height="3.4" rx="1.2" fill="#2e3338" transform="rotate(-10 7 5.7)"/>
        <rect x="2.4" y="4.4" width="9.2" height="2.3" rx="0.9" fill="url(#clip-metal)" transform="rotate(-10 7 5.7)"/>
        <rect x="2" y="26" width="10" height="3.4" rx="1.2" fill="#2e3338" transform="rotate(9 7 27.7)"/>
        <rect x="2.4" y="26.4" width="9.2" height="2.3" rx="0.9" fill="url(#clip-metal)" transform="rotate(9 7 27.7)"/>
      </g>
    </symbol>
  </defs>
</svg>`;

  function mountNotebookSvgDefs() {
    if (document.getElementById('notebook-svg-defs')) return;
    document.body.insertAdjacentHTML('afterbegin', SVG_DEFS_MARKUP);
  }

  if (document.body) {
    mountNotebookSvgDefs();
  } else {
    document.addEventListener('DOMContentLoaded', mountNotebookSvgDefs, { once: true });
  }

  global.mountNotebookSvgDefs = mountNotebookSvgDefs;
})(typeof window !== 'undefined' ? window : globalThis);

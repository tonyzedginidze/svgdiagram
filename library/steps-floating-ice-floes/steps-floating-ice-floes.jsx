import React from "react";
import {
  englishLabels,
  BADGE_SIZES, Badge, Surface, TYPE_SCALE, TextLines, accentShade, evenCeil, mixHex, readableInk, roundCoordinate, scopedId, seriesColors,
  styleGeometry, styleText, textOn, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// Each faceted 3D ice floe spans width px across its overhanging snow deck, rises from baseCliff px up by maxRise px
// across the sequence, and extends keelBase..keelBase+keelRise px below the waterline. The badge perches on the snowy
// top shelf with badgeSink px of overlap onto the deck plane so it looks grounded.
const FLOE = Object.freeze({
  width: 172,
  halfWidth: 86,
  baseCliff: 38,
  maxRise: 18,
  keelBase: 30,
  keelRise: 10,
  gap: 28,
  rippleReach: 14,
  badge: "lg",
  badgeSink: 6,
  numWidth: 42,
  keelShadowDrop: 7,
  textGap: 20,
});

// Caption columns below each floe share one width and baseline in the calm water band.
const TEXT = Object.freeze({
  maxWidth: 176,
  wordCap: 214,
  titleGap: 5,
});

// Calm arctic horizon wave and water-surface detail.
const WATER = Object.freeze({
  waveAmplitude: 2.5,
  wavePeriod: 68,
  waveSamplesPerPeriod: 8,
  refractionDrops: [10, 19],
});

const NOTE = Object.freeze({ text: "Floe heights are schematic", gap: 18 });

// Five distinct angular crystalline silhouettes (front rim F0..F4 left-to-right, back rim B0..B2 right-to-left, and an
// internal snow-ridge crest C) with matching waterline elevation offsets and keel depth factors. Facet 1 (F1 -> F2) is
// always at least 48px wide with a gentle slope so the two-digit step number sits upright with generous margin.
const FLOE_PROFILES = Object.freeze([
  {
    front: [[-86, -6], [-46, 10], [4, 3], [66, 9], [86, -7]],
    back: [[62, -26], [10, -34], [-54, -25]],
    crest: [-6, -13],
    waterY: [-9, 6, 0, 5, -10],
    keelFactor: [0.72, 1.0, 0.84, 0.94, 0.68],
  },
  {
    front: [[-86, -8], [-44, 9], [6, 4], [64, 10], [86, -5]],
    back: [[58, -28], [4, -35], [-56, -24]],
    crest: [-2, -14],
    waterY: [-10, 5, 1, 6, -8],
    keelFactor: [0.70, 0.96, 0.86, 1.0, 0.66],
  },
  {
    front: [[-86, -5], [-48, 11], [2, 3], [68, 8], [86, -8]],
    back: [[64, -25], [14, -33], [-50, -27]],
    crest: [-8, -12],
    waterY: [-8, 7, 0, 4, -10],
    keelFactor: [0.74, 1.0, 0.82, 0.92, 0.70],
  },
  {
    front: [[-86, -7], [-45, 10], [5, 4], [65, 9], [86, -6]],
    back: [[60, -27], [8, -34], [-52, -26]],
    crest: [-4, -13],
    waterY: [-9, 6, 1, 5, -9],
    keelFactor: [0.68, 0.98, 0.85, 0.96, 0.72],
  },
  {
    front: [[-86, -6], [-47, 10], [3, 3], [67, 10], [86, -7]],
    back: [[61, -26], [11, -35], [-55, -25]],
    crest: [-5, -13],
    waterY: [-9, 6, 0, 6, -9],
    keelFactor: [0.72, 1.0, 0.83, 0.95, 0.67],
  },
]);

const pointText = (point) => point.map(roundCoordinate).join(" ");
const pointsPath = (points, close = true) => `M${points.map(pointText).join("L")}${close ? "Z" : ""}`;

function quadCenter(a, b, c, d) {
  return [(a[0] + b[0] + c[0] + d[0]) / 4, (a[1] + b[1] + c[1] + d[1]) / 4];
}

function buildFloeGeometry(index, count, cx, badgeSize) {
  const profile = FLOE_PROFILES[index % FLOE_PROFILES.length];
  const stepRatio = count > 1 ? index / (count - 1) : 0;
  const cliffH = roundCoordinate(FLOE.baseCliff + FLOE.maxRise * stepRatio);
  const keelH = roundCoordinate(FLOE.keelBase + FLOE.keelRise * stepRatio);

  const shift = ([x, y]) => [roundCoordinate(cx + x), roundCoordinate(y)];
  const frontTop = profile.front.map(([x, dy]) => shift([x, -cliffH + dy]));
  const backTop = profile.back.map(([x, dy]) => shift([x, -cliffH + dy]));
  const crest = shift([profile.crest[0], -cliffH + profile.crest[1]]);

  const waterline = profile.front.map(([x], i) => {
    const taper = i === 0 || i === 4 ? 0.95 : 0.96;
    return shift([x * taper, profile.waterY[i]]);
  });

  const keelBottom = waterline.map(([wx, wy], i) => {
    const localX = wx - cx;
    const taper = i === 0 || i === 4 ? 0.87 : 0.90;
    return [roundCoordinate(cx + localX * taper), roundCoordinate(wy + keelH * profile.keelFactor[i])];
  });

  const snowFacets = [
    pointsPath([frontTop[0], frontTop[1], frontTop[2], crest, backTop[2]]),
    pointsPath([frontTop[2], frontTop[3], frontTop[4], backTop[0], crest]),
    pointsPath([backTop[2], crest, backTop[0], backTop[1]]),
  ];
  const topOutline = pointsPath([...frontTop, ...backTop]);

  const cliffFacets = [0, 1, 2, 3].map((i) => pointsPath([frontTop[i], frontTop[i + 1], waterline[i + 1], waterline[i]]));
  const cliffCreases = [1, 2, 3].map((i) => pointsPath([frontTop[i], waterline[i]], false));
  const corniceRim = pointsPath(frontTop, false);

  // Subtle crystalline specular wedge on the wide front-right cliff facet (facet 2) for faceted glacial craft.
  const f2 = frontTop[2], f3 = frontTop[3], w2 = waterline[2], w3 = waterline[3];
  const glintMidTop = [roundCoordinate(f2[0] + (f3[0] - f2[0]) * 0.56), roundCoordinate(f2[1] + (f3[1] - f2[1]) * 0.56)];
  const glintMidBot = [roundCoordinate(w2[0] + (w3[0] - w2[0]) * 0.24), roundCoordinate(w2[1] + (w3[1] - w2[1]) * 0.24)];
  const cliffGlint = pointsPath([f2, glintMidTop, glintMidBot, w2]);

  const keelFacets = [0, 1, 2, 3].map((i) => pointsPath([waterline[i], waterline[i + 1], keelBottom[i + 1], keelBottom[i]]));
  const keelOutline = pointsPath([...waterline, ...[...keelBottom].reverse()]);
  const keelShadow = pointsPath(
    [...waterline.map(([x, y]) => [x + 2, y + 5]), ...[...keelBottom].reverse().map(([x, y]) => [x + 3, y + FLOE.keelShadowDrop])],
  );
  const meniscus = pointsPath(waterline, false);

  const leftEdge = waterline[0], rightEdge = waterline[4], frontLow = waterline[1], frontRight = waterline[3];
  const ripples = [
    `M${roundCoordinate(leftEdge[0] - 12)} ${roundCoordinate(leftEdge[1] + 5)}Q${roundCoordinate(leftEdge[0] - 4)} ${roundCoordinate(leftEdge[1] + 10)} ${roundCoordinate(frontLow[0] - 8)} ${roundCoordinate(frontLow[1] + 6)}`,
    `M${roundCoordinate(rightEdge[0] + 12)} ${roundCoordinate(rightEdge[1] + 4)}Q${roundCoordinate(rightEdge[0] + 5)} ${roundCoordinate(rightEdge[1] + 9)} ${roundCoordinate(frontRight[0] + 8)} ${roundCoordinate(frontRight[1] + 6)}`,
    `M${roundCoordinate(frontLow[0] + 6)} ${roundCoordinate(frontLow[1] + 8)}Q${roundCoordinate(cx + 8)} ${roundCoordinate(frontLow[1] + 12)} ${roundCoordinate(frontRight[0] - 10)} ${roundCoordinate(frontRight[1] + 7)}`,
  ];

  const [numCx, numCy] = quadCenter(frontTop[1], frontTop[2], waterline[2], waterline[1]);
  const deckY = crest[1] + 2;
  const badgeX = roundCoordinate(cx - badgeSize / 2);
  const badgeY = roundCoordinate(deckY - badgeSize + FLOE.badgeSink);
  const badgeShadow = { cx: roundCoordinate(cx), cy: roundCoordinate(deckY + 2), rx: roundCoordinate(badgeSize * 0.42), ry: 4.5 };

  const minTopY = Math.min(badgeY, ...backTop.map(([, y]) => y));
  const maxKeelY = Math.max(...keelBottom.map(([, y]) => y)) + FLOE.keelShadowDrop;

  return {
    index,
    cx: roundCoordinate(cx),
    topOutline,
    snowFacets,
    cliffFacets,
    cliffCreases,
    corniceRim,
    cliffGlint,
    keelFacets,
    keelOutline,
    keelShadow,
    meniscus,
    ripples,
    numCenter: [roundCoordinate(numCx), roundCoordinate(numCy)],
    badge: { x: badgeX, y: badgeY },
    badgeShadow,
    minTopY,
    maxKeelY,
    waterRange: [roundCoordinate(leftEdge[0] - 10), roundCoordinate(rightEdge[0] + 10)],
  };
}

function buildIceShard(cx, y, flip) {
  const s = flip ? -1 : 1;
  const top = [[cx - 9 * s, y], [cx - 1 * s, y - 3], [cx + 9 * s, y + 1], [cx + 2 * s, y + 3]];
  const front = [top[0], top[3], top[2], [cx + 8 * s, y + 5], [cx + 1 * s, y + 6], [cx - 8 * s, y + 4]];
  const ripple = `M${roundCoordinate(cx - 13)} ${roundCoordinate(y + 7)}Q${roundCoordinate(cx)} ${roundCoordinate(y + 10)} ${roundCoordinate(cx + 13)} ${roundCoordinate(y + 6)}`;
  return { top: pointsPath(top), side: pointsPath(front), ripple };
}

export function layoutFloatingIceFloes({ steps }, measureText, options = {}, localize = englishLabels) {
  const { padding, spacing, textScale } = styleGeometry(options);
  const style = styleText(options);
  const count = steps.length;
  const badgeSize = BADGE_SIZES[FLOE.badge].badgeSize;
  const scaledWordCap = Math.round(TEXT.wordCap * Math.max(1, textScale));

  const blocks = steps.map((step) => {
    const title = wrapLines(step.title, { style: style.title, maxWidth: TEXT.maxWidth, wordCap: scaledWordCap, measureText });
    const description = wrapLines(step.description, { style: TYPE_SCALE.small, maxWidth: TEXT.maxWidth, wordCap: scaledWordCap, measureText });
    return { title, description, width: Math.ceil(Math.max(title.width, description.width)), height: title.height + TEXT.titleGap + description.height };
  });

  const numbers = steps.map((_, index) => wrapLines(String(index + 1).padStart(2, "0"), { style: TYPE_SCALE.title, maxWidth: FLOE.numWidth, measureText }));
  const colWidth = Math.max(FLOE.width, ...blocks.map((block) => block.width));
  const colGap = FLOE.gap + spacing * 8;
  const sidePad = Math.max(padding, Math.ceil(FLOE.halfWidth + FLOE.rippleReach - colWidth / 2) + 8);
  const width = evenCeil(sidePad * 2 + count * colWidth + (count - 1) * colGap);

  const floes = steps.map((step, index) => {
    const cx = sidePad + index * (colWidth + colGap) + colWidth / 2;
    const geom = buildFloeGeometry(index, count, cx, badgeSize);
    const number = numbers[index];
    return {
      ...geom,
      icon: step.icon,
      number,
      numX: geom.numCenter[0],
      numY: roundCoordinate(geom.numCenter[1] - number.height / 2),
      block: blocks[index],
    };
  });

  const minTopY = Math.min(...floes.map((floe) => floe.minTopY));
  const waterY = roundCoordinate(padding - minTopY);
  const maxKeelY = Math.max(...floes.map((floe) => floe.maxKeelY));
  const textTopY = roundCoordinate(waterY + maxKeelY + FLOE.textGap);
  const maxBlockHeight = Math.max(...blocks.map((block) => block.height));

  const note = wrapLines(localize(NOTE.text), { style: TYPE_SCALE.small, maxWidth: Math.min(340, width - padding * 2), measureText });
  const noteY = roundCoordinate(textTopY + maxBlockHeight + NOTE.gap);
  const height = evenCeil(noteY + note.height + padding);

  const waveSteps = Math.max(12, Math.ceil((width / WATER.wavePeriod) * WATER.waveSamplesPerPeriod));
  const horizonPoints = Array.from({ length: waveSteps + 1 }, (_, index) => {
    const x = (width * index) / waveSteps;
    const y = waterY - WATER.waveAmplitude * Math.sin((2 * Math.PI * x) / WATER.wavePeriod);
    return [x, y];
  });
  const waterHorizon = pointsPath(horizonPoints, false);
  const waterSurface = pointsPath([...horizonPoints, [width, height], [0, height]]);

  const shards = Array.from({ length: count - 1 }, (_, index) => {
    const midX = (floes[index].cx + floes[index + 1].cx) / 2;
    return buildIceShard(midX, waterY + (index % 2 === 0 ? 7 : 15), index % 2 === 1);
  });

  const waterGlints = Array.from({ length: count - 1 }, (_, index) => {
    const midX = (floes[index].cx + floes[index + 1].cx) / 2;
    const y = waterY + (index % 2 === 0 ? 32 : 24);
    return `M${roundCoordinate(midX - 11)} ${roundCoordinate(y)}q5.5 -2.5 11 0t11 0`;
  });

  return {
    width,
    height,
    waterY,
    textTopY,
    floes,
    shards,
    waterSurface,
    waterHorizon,
    waterGlints,
    note,
    noteY,
    count,
  };
}

function safeInk(preferred, toward, backgrounds, target = 4.5) {
  let ink = preferred;
  for (const bg of backgrounds) ink = readableInk(ink, toward, bg, target);
  return ink;
}

export function FloatingIceFloesBody({ layout, options = {} }) {
  const theme = useTheme();
  const { colors } = theme;
  const dark = theme.mode === "dark";
  const tones = seriesColors(layout.count, { palette: options.palette || colors.palette, theme });
  const iceHue = colors.accent;

  // Calm arctic water band: serene pale glacial sea in light mode, deep polar twilight sea in dark mode.
  const waterTop = dark ? mixHex(iceHue, colors.surface, 0.72) : mixHex(iceHue, colors.surface, 0.74);
  const waterBottom = dark ? mixHex(iceHue, colors.soft, 0.80) : mixHex(iceHue, colors.surface, 0.83);
  const waterHorizonStroke = dark ? mixHex(iceHue, colors.strong, 0.36) : mixHex(iceHue, colors.surface, 0.50);
  const waterRippleStroke = dark ? mixHex(iceHue, colors.strong, 0.44) : mixHex(colors.surface, iceHue, 0.16);
  const waterGlintStroke = dark ? mixHex(iceHue, colors.strong, 0.28) : mixHex(iceHue, colors.surface, 0.56);

  // Faceted snow top shelf: bright snow-white planes in light mode, crisp moonlit frost planes in dark mode.
  const snowLit = dark ? mixHex(colors.strong, iceHue, 0.18) : mixHex(colors.surface, iceHue, 0.02);
  const snowMid = dark ? mixHex(colors.strong, iceHue, 0.26) : mixHex(colors.surface, iceHue, 0.06);
  const snowCool = dark ? mixHex(colors.strong, iceHue, 0.34) : mixHex(colors.surface, iceHue, 0.11);
  const snowOutline = dark ? mixHex(iceHue, colors.strong, 0.55) : mixHex(iceHue, colors.surface, 0.58);
  const corniceHighlight = dark ? colors.strong : colors.surface;

  // Four above-water glacier cliff faces ordered from sunlit far-left to shaded far-right.
  const cliffFills = dark
    ? [
      { top: mixHex(iceHue, colors.strong, 0.44), bot: mixHex(iceHue, colors.strong, 0.30) },
      { top: mixHex(iceHue, colors.strong, 0.32), bot: mixHex(iceHue, colors.strong, 0.18) },
      { top: mixHex(iceHue, colors.surface, 0.28), bot: mixHex(iceHue, colors.surface, 0.42) },
      { top: mixHex(iceHue, colors.surface, 0.48), bot: mixHex(iceHue, colors.surface, 0.62) },
    ]
    : [
      { top: mixHex(iceHue, colors.surface, 0.84), bot: mixHex(iceHue, colors.surface, 0.72) },
      { top: mixHex(iceHue, colors.surface, 0.76), bot: mixHex(iceHue, colors.surface, 0.64) },
      { top: mixHex(iceHue, colors.surface, 0.66), bot: mixHex(iceHue, colors.surface, 0.52) },
      { top: mixHex(iceHue, colors.surface, 0.50), bot: mixHex(iceHue, colors.surface, 0.36) },
    ];

  // Four darker refracted submerged ice keel faces below the waterline.
  const keelFills = dark
    ? [
      mixHex(iceHue, colors.soft, 0.54),
      mixHex(iceHue, colors.soft, 0.42),
      mixHex(iceHue, colors.soft, 0.64),
      mixHex(iceHue, colors.soft, 0.74),
    ]
    : [
      mixHex(iceHue, colors.strong, 0.52),
      mixHex(iceHue, colors.strong, 0.30),
      mixHex(iceHue, colors.strong, 0.56),
      mixHex(iceHue, colors.strong, 0.66),
    ];

  const keelShadowFill = dark ? colors.soft : mixHex(iceHue, colors.strong, 0.64);
  const badgeShadowFill = dark ? mixHex(iceHue, colors.surface, 0.50) : mixHex(iceHue, colors.strong, 0.45);
  const creaseStroke = dark ? mixHex(iceHue, colors.strong, 0.50) : mixHex(iceHue, colors.surface, 0.45);

  const waterBgs = [waterTop, waterBottom];
  const descInk = safeInk(colors.body, colors.strong, waterBgs, 4.8);
  const noteInk = safeInk(colors.muted, colors.strong, waterBgs, 4.5);

  const waterGradId = scopedId("ice-water", [layout.width, layout.height, layout.waterY, waterTop, waterBottom]);
  const cliffGradIds = cliffFills.map((fill, idx) => scopedId("ice-cliff", [idx, fill.top, fill.bot]));

  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} radius={0} />
    <defs>
      {!dark && <linearGradient id={waterGradId} gradientUnits="userSpaceOnUse" x1="0" y1={layout.waterY} x2="0" y2={layout.height}>
        <stop offset="0" stopColor={waterTop} />
        <stop offset="1" stopColor={waterBottom} />
      </linearGradient>}
      {!dark && cliffFills.map((fill, idx) => (
        <linearGradient key={cliffGradIds[idx]} id={cliffGradIds[idx]} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={fill.top} />
          <stop offset="1" stopColor={fill.bot} />
        </linearGradient>
      ))}
      {layout.floes.map((floe) => (
        <clipPath key={floe.index} id={scopedId("ice-keel-clip", [floe.index, floe.cx, layout.waterY])}>
          <path d={floe.keelOutline} />
        </clipPath>
      ))}
    </defs>

    <path d={layout.waterSurface} fill={dark ? waterTop : `url(#${waterGradId})`} />
    <path d={layout.waterHorizon} fill="none" stroke={waterHorizonStroke} strokeWidth={1.5} strokeLinecap="round" />

    {layout.waterGlints.map((glint, index) => (
      <path key={index} d={glint} fill="none" stroke={waterGlintStroke} strokeWidth={1.25} strokeLinecap="round" />
    ))}

    {layout.shards.map((shard, index) => (
      <g key={index}>
        <path d={shard.ripple} fill="none" stroke={waterRippleStroke} strokeWidth={1} strokeOpacity={dark ? 0.35 : 0.7} strokeLinecap="round" />
        <path d={shard.side} fill={cliffFills[2].bot} />
        <path d={shard.top} fill={snowLit} stroke={snowOutline} strokeWidth={0.75} strokeLinejoin="round" />
      </g>
    ))}

    {layout.floes.map((floe) => {
      const tone = tones[floe.index];
      const keelClipId = scopedId("ice-keel-clip", [floe.index, floe.cx, layout.waterY]);
      const numToward = textOn(cliffFills[1].bot);
      const numInk = safeInk(accentShade(tone, theme), numToward, [cliffFills[1].top, cliffFills[1].bot], 5.0);
      const titleInk = safeInk(accentShade(tone, theme), colors.strong, waterBgs, 5.0);
      const descriptionY = roundCoordinate(layout.textTopY + floe.block.title.height + TEXT.titleGap);

      return <g key={floe.index}>
        <g transform={`translate(0 ${layout.waterY})`}>
          {!dark && <path d={floe.keelShadow} fill={keelShadowFill} fillOpacity={0.14} />}

          {floe.keelFacets.map((path, idx) => (
            <path key={idx} d={path} fill={keelFills[idx]} />
          ))}

          <g clipPath={`url(#${keelClipId})`}>
            {WATER.refractionDrops.map((drop) => (
              <line
                key={drop}
                x1={floe.waterRange[0]}
                y1={drop}
                x2={floe.waterRange[1]}
                y2={drop}
                stroke={waterTop}
                strokeOpacity={dark ? 0.35 : 0.42}
                strokeWidth={1.5}
              />
            ))}
          </g>

          {floe.ripples.map((arc, idx) => (
            <path key={idx} d={arc} fill="none" stroke={waterRippleStroke} strokeWidth={1.2} strokeOpacity={dark ? 0.45 : 0.85} strokeLinecap="round" />
          ))}

          {floe.cliffFacets.map((path, idx) => (
            <path key={idx} d={path} fill={dark ? cliffFills[idx].top : `url(#${cliffGradIds[idx]})`} />
          ))}

          {!dark && <path d={floe.cliffGlint} fill={colors.surface} fillOpacity={0.22} />}

          {floe.cliffCreases.map((crease, idx) => (
            <path key={idx} d={crease} fill="none" stroke={creaseStroke} strokeOpacity={0.45} strokeWidth={0.9} />
          ))}

          <path d={floe.meniscus} fill="none" stroke={waterRippleStroke} strokeWidth={1.6} strokeOpacity={dark ? 0.55 : 0.9} strokeLinecap="round" strokeLinejoin="round" />

          <path d={floe.snowFacets[0]} fill={snowLit} />
          <path d={floe.snowFacets[1]} fill={snowMid} />
          <path d={floe.snowFacets[2]} fill={snowCool} />
          <path d={floe.topOutline} fill="none" stroke={snowOutline} strokeWidth={0.9} strokeLinejoin="round" />
          <path d={floe.corniceRim} fill="none" stroke={corniceHighlight} strokeWidth={1.5} strokeOpacity={dark ? 0.65 : 0.92} strokeLinecap="round" strokeLinejoin="round" />

          <TextLines textLines={floe.number} x={floe.numX} y={floe.numY} anchor="middle" textColor={numInk} />

          {!dark && <ellipse {...floe.badgeShadow} fill={badgeShadowFill} fillOpacity={0.14} />}
          <Badge icon={floe.icon} size={FLOE.badge} x={floe.badge.x} y={floe.badge.y} radius="full" color={tone} />
        </g>

        <TextLines textLines={floe.block.title} x={floe.cx} y={layout.textTopY} anchor="middle" textColor={titleInk} />
        <TextLines textLines={floe.block.description} x={floe.cx} y={descriptionY} anchor="middle" textColor={descInk} />
      </g>;
    })}

    <TextLines textLines={layout.note} x={roundCoordinate(layout.width / 2)} y={layout.noteY} anchor="middle" textColor={noteInk} />
  </g>;
}

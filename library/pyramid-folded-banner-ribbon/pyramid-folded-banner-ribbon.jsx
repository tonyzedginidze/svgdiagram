import React from "react";
import {
  Pill, StyleShape, Surface, TYPE_SCALE, TextFitError, TextLines, evenCeil, itemColors, measureLines, measurePill, mixHex, rampColors, roundCoordinate,
  roundedPolygonPath, scopedId, styleGeometry, styleText, trapezoidPoints, useTheme, wordFitWidth, wrapLines,
} from "svgdiagram-ai/kit";

// One shared pyramid slope (half-width gained per unit of downward travel from the sharp apex at y = 0) governs the front
// trapezoid bands, the diagonal back-folds, the apex fold cap, the left heading staircase, and the right banner bevels.
const PYRAMID = Object.freeze({ slope: 0.48, apexHeight: 68, minBandHeight: 46, foldGap: 20, spacingGapStep: 4 });
// Front trapezoid bands keep crisp folded-paper corners, vertical text padding, and horizontal margin around the tier number.
const BAND = Object.freeze({ radius: 1.5, padY: 10, numberInset: 12 });
// Back-fold shading mixes the tier fill toward the theme's dark anchor: deeper where the ribbon tucks behind the front bands
// and slightly lifted across the exposed diagonal face; on Dark appearance the back-folds stay flat.
const FOLD = Object.freeze({ lightTop: 0.7, lightMid: 0.54, lightBottom: 0.68, apexTop: 0.52, apexBottom: 0.68, darkShade: 0.62 });
// Left-side tier headings right-align along the pyramid's left slope with gap clearance from each band's bottom-left corner.
const TITLE = Object.freeze({ width: 170, wordCap: 240, gap: 20 });
// Right-side angled banners sit gap past each band's right slope and run to one shared right edge; descriptions start inside
// each banner's bottom-left bevel so the text box stays strictly inside the angled polygon.
const BANNER = Object.freeze({ gap: 14, padX: 16, padY: 10, baseTextWidth: 230, maxTextWidth: 340, wordCap: 320, radius: 3 });
// The schematic note sits centered gap below the pyramid base.
const NOTE = Object.freeze({ text: "Schematic shape", gap: 18 });
// With one accent, the base band is mixed this far toward the card surface and the apex keeps the full accent.
const RAMP = Object.freeze({ faintest: 0.55 });

function buildBandBounds(count, apexHeight, tierHeight, foldGap) {
  return Array.from({ length: count }, (_, index) => {
    const rankFromTop = count - 1 - index;
    const top = roundCoordinate(apexHeight + rankFromTop * (tierHeight + foldGap));
    const bottom = roundCoordinate(top + tierHeight);
    return {
      index,
      top,
      bottom,
      midY: roundCoordinate((top + bottom) / 2),
      topHalfWidth: roundCoordinate(top * PYRAMID.slope),
      bottomHalfWidth: roundCoordinate(bottom * PYRAMID.slope),
    };
  });
}

export function layoutFoldedBannerPyramid({ levels }, measureText, options = {}, label) {
  const { padding, spacing, textScale } = styleGeometry(options);
  const style = styleText(options);
  const count = levels.length;
  const foldGap = PYRAMID.foldGap + spacing * PYRAMID.spacingGapStep;

  const titleWordCap = Math.round(TITLE.wordCap * Math.max(1, textScale));
  const bannerWordCap = Math.round(BANNER.wordCap * Math.max(1, textScale));

  const numbers = levels.map((_, index) => measureLines([String(index + 1).padStart(2, "0")], { style: style.title, measureText }));
  const titleBlocks = levels.map((level) => wrapLines(level.title, { maxWidth: TITLE.width, wordCap: titleWordCap, style: style.title, measureText }));

  const minNumberApex = Math.ceil((Math.max(...numbers.map((item) => item.width)) / 2 + BAND.numberInset) / PYRAMID.slope);
  const apexHeight = evenCeil(Math.max(PYRAMID.apexHeight, minNumberApex));

  const baseTextWidth = Math.max(
    BANNER.baseTextWidth,
    ...levels.map((level) => wordFitWidth(level.description, TYPE_SCALE.small, { maxWidth: BANNER.baseTextWidth, wordCap: bannerWordCap, measureText })),
  );

  // Pass 1: measure descriptions at the base banner's text width to find initial tier height and shared right edge.
  const initialDescriptions = levels.map((level) => wrapLines(level.description, {
    maxWidth: baseTextWidth, wordCap: bannerWordCap, style: TYPE_SCALE.small, measureText,
  }));
  const maxTitleHeight = Math.max(...titleBlocks.map((block) => block.height));
  const maxNumberHeight = Math.max(...numbers.map((block) => block.height));
  const pass1Height = evenCeil(Math.max(
    PYRAMID.minBandHeight,
    maxTitleHeight + BAND.padY * 2,
    maxNumberHeight + BAND.padY * 2,
    Math.max(...initialDescriptions.map((block) => block.height)) + BANNER.padY * 2,
  ));
  const pass1Bands = buildBandBounds(count, apexHeight, pass1Height, foldGap);
  const pass1RightEdge = roundCoordinate(pass1Bands[0].bottomHalfWidth + BANNER.gap + BANNER.padX * 2 + baseTextWidth);

  // Pass 2: upper banners are wider than the base banner, so re-wrap each tier's description to its own inner width.
  const descBlocks = levels.map((level, index) => {
    const innerWidth = pass1RightEdge - (pass1Bands[index].bottomHalfWidth + BANNER.gap + BANNER.padX * 2);
    const maxWidth = Math.max(baseTextWidth, Math.min(BANNER.maxTextWidth, Math.floor(innerWidth)));
    return wrapLines(level.description, { maxWidth, wordCap: bannerWordCap, style: TYPE_SCALE.small, measureText });
  });

  const tierHeight = evenCeil(Math.max(
    PYRAMID.minBandHeight,
    maxTitleHeight + BAND.padY * 2,
    maxNumberHeight + BAND.padY * 2,
    Math.max(...descBlocks.map((block) => block.height)) + BANNER.padY * 2,
  ));
  const bands = buildBandBounds(count, apexHeight, tierHeight, foldGap);
  const rightEdge = roundCoordinate(Math.max(
    bands[0].bottomHalfWidth + BANNER.gap + BANNER.padX * 2 + baseTextWidth,
    ...bands.map((band, index) => band.bottomHalfWidth + BANNER.gap + BANNER.padX * 2 + descBlocks[index].width),
  ));

  const tiers = bands.map((band, index) => {
    const number = numbers[index];
    const titleBlock = titleBlocks[index];
    const descBlock = descBlocks[index];
    if (number.width > band.topHalfWidth * 2 - BAND.numberInset * 2) {
      throw new TextFitError(`Tier ${index + 1}'s number does not fit its band width`);
    }
    const bannerTopLeftX = roundCoordinate(band.topHalfWidth + BANNER.gap);
    const bannerBottomLeftX = roundCoordinate(band.bottomHalfWidth + BANNER.gap);
    const descX = roundCoordinate(bannerBottomLeftX + BANNER.padX);
    if (descX + descBlock.width > rightEdge - BANNER.padX + 0.5 || descBlock.height + BANNER.padY * 2 > tierHeight + 0.5) {
      throw new TextFitError(`Level ${index + 1}'s description does not fit inside its angled banner`);
    }
    return {
      ...band,
      bandPoints: trapezoidPoints({ axis: 0, top: band.top, bottom: band.bottom, topHalfWidth: band.topHalfWidth, bottomHalfWidth: band.bottomHalfWidth }),
      number,
      numberY: roundCoordinate(band.midY - number.height / 2),
      titleBlock,
      titleX: roundCoordinate(-band.bottomHalfWidth - TITLE.gap),
      titleY: roundCoordinate(band.midY - titleBlock.height / 2),
      bannerPoints: [
        [bannerTopLeftX, band.top],
        [rightEdge, band.top],
        [rightEdge, band.bottom],
        [bannerBottomLeftX, band.bottom],
      ],
      descBlock,
      descX,
      descY: roundCoordinate(band.midY - descBlock.height / 2),
    };
  });

  // Back-fold diagonal strips link each lower band's top-left corner up-right to the next band's bottom-right corner.
  const backFolds = Array.from({ length: count - 1 }, (_, index) => {
    const lower = tiers[index];
    const upper = tiers[index + 1];
    return {
      index,
      points: [
        [roundCoordinate(-lower.topHalfWidth), lower.top],
        [0, upper.bottom],
        [roundCoordinate(upper.bottomHalfWidth), upper.bottom],
        [0, lower.top],
      ],
    };
  });

  // The apex fold continues the left slope from the top band's top-left corner to the sharp apex, turns down the right
  // slope halfway, and folds back parallel to the left slope to the center of the top band.
  const topTier = tiers[count - 1];
  const apexFold = {
    index: count - 1,
    points: [
      [roundCoordinate(-topTier.topHalfWidth), topTier.top],
      [0, 0],
      [roundCoordinate(topTier.topHalfWidth / 2), roundCoordinate(topTier.top / 2)],
      [0, topTier.top],
    ],
  };

  const note = measurePill(label(NOTE.text), { measureText });
  const noteY = roundCoordinate(tiers[0].bottom + NOTE.gap);
  const left = Math.max(
    tiers[0].bottomHalfWidth,
    note.width / 2,
    ...tiers.map((tier) => -tier.titleX + tier.titleBlock.width),
  );
  const right = Math.max(rightEdge, tiers[0].bottomHalfWidth, note.width / 2);
  const bottom = noteY + note.height;

  return {
    width: evenCeil(left + right + padding * 2),
    height: evenCeil(bottom + padding * 2),
    shiftX: roundCoordinate(padding + left),
    shiftY: roundCoordinate(padding),
    count,
    tiers,
    backFolds,
    apexFold,
    note,
    noteY,
  };
}

function FoldRibbon({ points, fill, apex, theme }) {
  const path = roundedPolygonPath(points, BAND.radius);
  if (theme.mode === "dark") {
    return <path d={path} fill={mixHex(fill, theme.colors.soft, FOLD.darkShade)} />;
  }
  const darkAnchor = theme.colors.strong;
  const stops = apex
    ? [[0, mixHex(fill, darkAnchor, FOLD.apexTop)], [1, mixHex(fill, darkAnchor, FOLD.apexBottom)]]
    : [
      [0, mixHex(fill, darkAnchor, FOLD.lightTop)],
      [0.5, mixHex(fill, darkAnchor, FOLD.lightMid)],
      [1, mixHex(fill, darkAnchor, FOLD.lightBottom)],
    ];
  const gradientId = scopedId("fold-shade", [apex ? "apex" : "band", fill, darkAnchor]);
  return <g>
    <defs>
      <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
        {stops.map(([offset, stopColor]) => <stop key={offset} offset={offset} stopColor={stopColor} />)}
      </linearGradient>
    </defs>
    <path d={path} fill={`url(#${gradientId})`} />
  </g>;
}

export function FoldedBannerPyramidBody({ layout, options }) {
  const theme = useTheme();
  const { colors } = theme;
  const accent = options.accent ?? colors.accent;
  const fills = options.colors === "palette"
    ? itemColors(layout.count, { colors: "palette", accent, palette: options.palette || colors.palette })
    : rampColors(accent, layout.count, { faintest: RAMP.faintest, theme });
  const geometry = styleGeometry(options);
  const bandTreatment = { ...geometry, options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const bannerTreatment = { ...geometry, options: { ...options, cardFill: "solid", borderWeight: "fine", shadow: "none" } };

  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} />
    <g transform={`translate(${layout.shiftX} ${layout.shiftY})`}>
      {layout.backFolds.map((fold) => (
        <FoldRibbon key={`fold-${fold.index}`} points={fold.points} fill={fills[fold.index]} apex={false} theme={theme} />
      ))}
      <FoldRibbon points={layout.apexFold.points} fill={fills[layout.apexFold.index]} apex theme={theme} />
      {layout.tiers.map((tier) => (
        <g key={`tier-${tier.index}`}>
          <StyleShape points={tier.bandPoints} color={fills[tier.index]} treatment={bandTreatment} radius={BAND.radius} light="upright">
            <TextLines textLines={tier.number} x={0} y={tier.numberY} anchor="middle" />
          </StyleShape>
          <StyleShape points={tier.bannerPoints} color={colors.surface} treatment={bannerTreatment} radius={BANNER.radius}>
            <TextLines textLines={tier.descBlock} x={tier.descX} y={tier.descY} />
          </StyleShape>
          <TextLines textLines={tier.titleBlock} x={tier.titleX} y={tier.titleY} anchor="end" color={colors.strong} />
        </g>
      ))}
      <Pill pill={layout.note} x={roundCoordinate(-layout.note.width / 2)} y={layout.noteY} color={colors.muted} variant="outline" />
    </g>
  </g>;
}

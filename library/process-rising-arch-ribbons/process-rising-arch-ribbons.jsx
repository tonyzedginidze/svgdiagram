import React from "react";
import {
  Icon, LINE_WIDTHS, TYPE_SCALE, TextLines, TitleBlock, evenCeil, itemColors, mixHex, rampColors,
  roundCoordinate, scopedId, styleGeometry, styleText, textOn, useTheme, wrapLines, wrapTitleBlock,
} from "svgdiagram-ai/kit";

// 3D ribbon arch proportions: constant horizontal strip width W, rise height H, diagonal step pitch.
const ARCH = Object.freeze({
  ribbonWidth: 74,
  height: 112,
  riseX: 68,
  dropX: 46,
  stepY: 54,
  iconSize: 28,
});
// Alternating below (odd steps) / above (even steps) caption columns.
const CAPTION = Object.freeze({
  maxWidth: 196,
  wordCap: 224,
  titleGap: 4,
  belowGap: 14,
  aboveGap: 16,
});

const pt = (x, y) => `${roundCoordinate(x)} ${roundCoordinate(y)}`;

function cubicAt(p0, c1, c2, p3, t) {
  const u = 1 - t;
  return [
    u * u * u * p0[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * p3[0],
    u * u * u * p0[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * p3[1],
  ];
}

// Builds the front rising ribbon face and the shaded back descending underside of one 3D arch anchored at (x0, yBase).
// Adjacent arches share the exact landing segment [x0 + riseX + dropX, yBase - stepY] so the ribbon is unbroken.
function archGeometry(x0, yBase) {
  const W = ARCH.ribbonWidth;
  const H = ARCH.height;
  const rx = ARCH.riseX;
  const dx = ARCH.dropX;
  const yCrown = yBase - H;
  const yDrop = yBase - ARCH.stepY;

  // Front rising curve (left edge) and its W-shifted twin (right edge).
  const fL0 = [x0, yBase];
  const fLC1 = [x0, yBase - H * 0.66];
  const fLC2 = [x0 + rx * 0.36, yCrown];
  const fL1 = [x0 + rx, yCrown];

  const fR0 = [x0 + W, yBase];
  const fRC1 = [x0 + W, yBase - H * 0.66];
  const fRC2 = [x0 + W + rx * 0.36, yCrown];
  const fR1 = [x0 + W + rx, yCrown];

  const frontPath = [
    `M${pt(...fL0)}`,
    `C${pt(...fLC1)} ${pt(...fLC2)} ${pt(...fL1)}`,
    `L${pt(...fR1)}`,
    `C${pt(...fRC2)} ${pt(...fRC1)} ${pt(...fR0)}`,
    `Z`,
  ].join("");

  // Back descending underside (right edge + W-shifted left edge) dropping smoothly from crown to yDrop.
  const dropH = yDrop - yCrown;
  const bL0 = [x0 + rx, yCrown];
  const bLC1 = [x0 + rx + dx * 0.56, yCrown];
  const bLC2 = [x0 + rx + dx, yCrown + dropH * 0.42];
  const bL1 = [x0 + rx + dx, yDrop];

  const bR0 = [x0 + W + rx, yCrown];
  const bRC1 = [x0 + W + rx + dx * 0.56, yCrown];
  const bRC2 = [x0 + W + rx + dx, yCrown + dropH * 0.42];
  const bR1 = [x0 + W + rx + dx, yDrop];

  const backPath = [
    `M${pt(...bL0)}`,
    `C${pt(...bLC1)} ${pt(...bLC2)} ${pt(...bL1)}`,
    `L${pt(...bR1)}`,
    `C${pt(...bRC2)} ${pt(...bRC1)} ${pt(...bR0)}`,
    `Z`,
  ].join("");

  // Crisp highlight along the upper turning crest edge.
  const crestPath = `M${pt(...fR1)}C${pt(...fRC2)} ${pt(...fRC1)} ${pt(...fR0)}`;

  // Center of icon on the rising front face (t = 0.44 along the curve, centered horizontally between L and R).
  const iconL = cubicAt(fL0, fLC1, fLC2, fL1, 0.44);
  const iconCenter = [roundCoordinate(iconL[0] + W * 0.5), roundCoordinate(iconL[1])];

  // Center of step number on the shaded descending underside (t = 0.58 along the descending curve).
  const numL = cubicAt(bL0, bLC1, bLC2, bL1, 0.58);
  const numCenter = [roundCoordinate(numL[0] + W * 0.5), roundCoordinate(numL[1])];

  return {
    x0,
    yBase,
    yCrown,
    yDrop,
    frontPath,
    backPath,
    crestPath,
    iconCenter,
    numCenter,
    rightEnd: bR1[0],
    crownLeft: fL1[0],
    crownRight: fR1[0],
    dropLeft: bL1[0],
    dropRight: bR1[0],
  };
}

export function layoutRisingArch(steps, measureText, options = {}) {
  const treatment = styleGeometry({
    cardFill: "solid",
    borderWeight: "none",
    shadow: "none",
    spacing: "balanced",
    typography: options.typography || "balanced",
  });
  const textStyle = styleText(options);
  const blockStyle = { title: textStyle.title, description: TYPE_SCALE.small, gap: CAPTION.titleGap };
  const numStyle = styleText({ typography: "poster" }).title;

  const measured = steps.map((step, index) => {
    const textBlock = wrapTitleBlock(
      { title: step.title, description: step.description },
      { maxWidth: CAPTION.maxWidth, wordCap: Math.ceil(CAPTION.wordCap * treatment.textScale), measureText, style: blockStyle },
    );
    const number = wrapLines(String(index + 1).padStart(2, "0"), { style: numStyle, maxWidth: 44, measureText });
    return { ...step, index, textBlock, number };
  });

  const count = measured.length;
  const stepX = ARCH.riseX + ARCH.dropX;
  const stepY = ARCH.stepY;

  // Compute top margin from the highest above-arch caption (largest odd index, i.e. steps 02, 04).
  const aboveItems = measured.filter((_, index) => index % 2 === 1);
  const topCrownY = aboveItems.length
    ? evenCeil(Math.max(...aboveItems.map((item) => {
      const stepsFromTop = count - 1 - item.index;
      return item.textBlock.height + CAPTION.aboveGap - stepsFromTop * stepY;
    }), 10))
    : 10;

  const yBaseTop = topCrownY + ARCH.height;
  const yBase0 = yBaseTop + (count - 1) * stepY;

  // Ensure the leftmost above-arch caption (step 02, index 1) clears x = 0 cleanly.
  const xStartBase = 10;
  const firstAbove = measured[1];
  const minX0 = firstAbove
    ? Math.max(xStartBase, Math.ceil(firstAbove.textBlock.width - (stepX + ARCH.riseX * 0.65) + 8))
    : xStartBase;
  const x0Start = evenCeil(minX0);

  const arches = measured.map((item, index) => {
    const x0 = x0Start + index * stepX;
    const yBase = yBase0 - index * stepY;
    const geom = archGeometry(x0, yBase);
    const isAbove = index % 2 === 1;

    // Below captions (01, 03, 05) left-align directly beneath their shaded underside foot.
    // Above captions (02, 04) right-align cleanly above-left of their arch crown in the open upper-left sky.
    const textX = isAbove
      ? roundCoordinate(geom.crownLeft + ARCH.ribbonWidth * 0.35)
      : roundCoordinate(geom.dropLeft);
    const textAnchor = isAbove ? "end" : "start";
    const textY = isAbove
      ? roundCoordinate(geom.yCrown - CAPTION.aboveGap - item.textBlock.height)
      : roundCoordinate(geom.yDrop + CAPTION.belowGap);

    return {
      ...item,
      geom,
      isAbove,
      textX,
      textY,
      textAnchor,
      iconX: roundCoordinate(geom.iconCenter[0] - ARCH.iconSize / 2),
      iconY: roundCoordinate(geom.iconCenter[1] - ARCH.iconSize / 2),
      numX: geom.numCenter[0],
      numY: roundCoordinate(geom.numCenter[1] - item.number.height / 2),
    };
  });

  const maxRight = Math.max(
    ...arches.map((a) => (a.isAbove ? Math.max(a.geom.rightEnd, a.textX) : Math.max(a.geom.rightEnd, a.textX + a.textBlock.width))),
  );
  const maxBottom = Math.max(
    yBase0 + 8,
    ...arches.filter((a) => !a.isAbove).map((a) => a.textY + a.textBlock.height + 8),
  );

  return {
    width: evenCeil(maxRight + 10),
    height: evenCeil(maxBottom),
    arches,
  };
}

export function RisingArchBody({ layout, options = {} }) {
  const theme = useTheme();
  const dark = theme.mode === "dark";
  const [light, shade] = dark
    ? [theme.colors.strong, theme.colors.surface]
    : [theme.colors.surface, theme.colors.strong];
  const baseAccent = options.accent ?? theme.colors.accent;
  const colors = options.colors === "palette"
    ? itemColors(layout.arches.length, { ...options, accent: baseAccent, palette: options.palette || theme.colors.palette })
    : rampColors(baseAccent, layout.arches.length, { faintest: 0.60, deepest: 0.04, theme });

  // Paint right-to-left (highest arch first, lowest arch last) so each lower arch's shaded descending foot sits
  // cleanly in front of the next arch's rising left foot.
  const ordered = [...layout.arches].reverse();

  return (
    <g>
      <defs>
        {layout.arches.map((arch, index) => {
          const color = colors[index];
          const frontId = scopedId("rising-arch-front", [index, color, light, shade]);
          const backId = scopedId("rising-arch-back", [index, color, shade]);
          return (
            <React.Fragment key={index}>
              <linearGradient id={frontId} x1="0" y1="1" x2="1" y2="0">
                <stop offset="0" stopColor={color} />
                <stop offset="0.72" stopColor={mixHex(color, light, dark ? 0.14 : 0.22)} />
                <stop offset="1" stopColor={mixHex(color, light, dark ? 0.08 : 0.14)} />
              </linearGradient>
              <linearGradient id={backId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor={mixHex(color, shade, dark ? 0.50 : 0.42)} />
                <stop offset="1" stopColor={mixHex(color, shade, dark ? 0.34 : 0.24)} />
              </linearGradient>
            </React.Fragment>
          );
        })}
      </defs>

      {ordered.map((arch) => {
        const color = colors[arch.index];
        const frontId = scopedId("rising-arch-front", [arch.index, color, light, shade]);
        const backId = scopedId("rising-arch-back", [arch.index, color, shade]);
        const backFillMid = mixHex(color, shade, dark ? 0.42 : 0.33);
        const frontInk = textOn(color);
        const backInk = textOn(backFillMid);
        const crestColor = mixHex(color, light, 0.42);
        return (
          <g key={arch.index}>
            {/* Shaded descending underside + bold step numeral */}
            <path d={arch.geom.backPath} fill={`url(#${backId})`} />
            <TextLines
              textLines={arch.number}
              x={arch.numX}
              y={arch.numY}
              anchor="middle"
              textColor={backInk}
            />
            {/* Bright rising front face + icon + crisp crest highlight */}
            <path d={arch.geom.frontPath} fill={`url(#${frontId})`} />
            <path
              d={arch.geom.crestPath}
              fill="none"
              stroke={crestColor}
              strokeWidth={LINE_WIDTHS.hairline}
              opacity={dark ? 0.25 : 0.48}
            />
            <Icon icon={arch.icon} x={arch.iconX} y={arch.iconY} size={ARCH.iconSize} color={frontInk} />

            {/* Alternating below / above caption */}
            <TitleBlock
              titleBlock={arch.textBlock}
              x={arch.textX}
              y={arch.textY}
              anchor={arch.textAnchor}
            />
          </g>
        );
      })}
    </g>
  );
}

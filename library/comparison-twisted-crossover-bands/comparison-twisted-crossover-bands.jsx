import React from "react";
import {
  StableIcon,
  LINE_WIDTHS,
  Pill,
  TYPE_SCALE,
  TextLines,
  evenCeil,
  measurePill,
  mixHex,
  roundCoordinate,
  scopedId,
  seriesColors,
  styleGeometry,
  styleText,
  textOn,
  useTheme,
  wrapLines,
} from "svgdiagram-ai/kit";

// Stacked band dimensions, central cubic-Bezier scissor twist geometry, and shoulder icon offsets.
const BAND = Object.freeze({
  minTextW: 190,
  maxTextW: 230,
  outerPadX: 20,
  iconSize: 26,
  iconGap: 18,
  shoulderPad: 22,
  padY: 13,
  titleGap: 3,
  minRowH: 76,
  twistSpan: 248,
  outerRadius: 12,
  headerGap: 14,
  padBottom: 8,
});

// Build a single left-side twisted ribbon path sweeping from the flat left edge into the central upper-right blade.
function buildLeftBandPath(index, count, layout) {
  const { shoulderL, topY, rowH, cy, cx, outerRadius } = layout;
  const yTop = roundCoordinate(topY + index * rowH);
  const yBot = roundCoordinate(topY + (index + 1) * rowH);
  const totalH = count * rowH;

  // All left bands converge through the central pinch and sweep upward-right into a sleek blade tip.
  const tipX = roundCoordinate(cx + 88);
  const tipY = roundCoordinate(cy - totalH * 0.28);

  // Stagger pinch inflection points gently so each band overlaps smoothly in 3D ribbon order.
  const frac = index / Math.max(1, count - 1);
  const topCtrl1X = roundCoordinate(shoulderL + 84 - frac * 18);
  const topCtrl2X = roundCoordinate(cx - 24 + frac * 12);
  const topCtrl2Y = roundCoordinate(cy + 14 - frac * 18);

  const botCtrl1X = roundCoordinate(cx - 10 + frac * 10);
  const botCtrl1Y = roundCoordinate(cy + 26 - frac * 14);
  const botCtrl2X = roundCoordinate(shoulderL + 94 - frac * 12);

  const rTop = index === 0 ? outerRadius : 0;
  const rBot = index === count - 1 ? outerRadius : 0;

  const segs = [];
  if (rTop > 0) {
    segs.push(`M0 ${roundCoordinate(yTop + rTop)}`);
    segs.push(`Q0 ${yTop} ${rTop} ${yTop}`);
  } else {
    segs.push(`M0 ${yTop}`);
  }
  segs.push(`L${shoulderL} ${yTop}`);
  segs.push(`C${topCtrl1X} ${yTop} ${topCtrl2X} ${topCtrl2Y} ${tipX} ${tipY}`);
  segs.push(`C${botCtrl1X} ${botCtrl1Y} ${botCtrl2X} ${yBot} ${shoulderL} ${yBot}`);
  if (rBot > 0) {
    segs.push(`L${rBot} ${yBot}`);
    segs.push(`Q0 ${yBot} 0 ${roundCoordinate(yBot - rBot)}`);
  } else {
    segs.push(`L0 ${yBot}`);
  }
  segs.push("Z");
  return segs.join(" ");
}

// Build a single right-side twisted ribbon path (exact 180-degree rotational mirror of the left stack).
function buildRightBandPath(index, count, layout) {
  const { width, shoulderR, topY, rowH, cy, cx, outerRadius } = layout;
  const yTop = roundCoordinate(topY + index * rowH);
  const yBot = roundCoordinate(topY + (index + 1) * rowH);
  const totalH = count * rowH;

  // Mirror of the left blade: converges through the central pinch and sweeps downward-left.
  const tipX = roundCoordinate(cx - 88);
  const tipY = roundCoordinate(cy + totalH * 0.28);

  const frac = (count - 1 - index) / Math.max(1, count - 1);
  const topCtrl1X = roundCoordinate(shoulderR - 94 + frac * 12);
  const topCtrl2X = roundCoordinate(cx + 10 - frac * 10);
  const topCtrl2Y = roundCoordinate(cy - 26 + frac * 14);

  const botCtrl1X = roundCoordinate(cx + 24 - frac * 12);
  const botCtrl1Y = roundCoordinate(cy - 14 + frac * 18);
  const botCtrl2X = roundCoordinate(shoulderR - 84 + frac * 18);

  const rTop = index === 0 ? outerRadius : 0;
  const rBot = index === count - 1 ? outerRadius : 0;

  const segs = [];
  if (rTop > 0) {
    segs.push(`M${width} ${roundCoordinate(yTop + rTop)}`);
    segs.push(`Q${width} ${yTop} ${roundCoordinate(width - rTop)} ${yTop}`);
  } else {
    segs.push(`M${width} ${yTop}`);
  }
  segs.push(`L${shoulderR} ${yTop}`);
  segs.push(`C${topCtrl1X} ${yTop} ${topCtrl2X} ${topCtrl2Y} ${tipX} ${tipY}`);
  segs.push(`C${botCtrl1X} ${botCtrl1Y} ${botCtrl2X} ${yBot} ${shoulderR} ${yBot}`);
  if (rBot > 0) {
    segs.push(`L${roundCoordinate(width - rBot)} ${yBot}`);
    segs.push(`Q${width} ${yBot} ${width} ${roundCoordinate(yBot - rBot)}`);
  } else {
    segs.push(`L${width} ${yBot}`);
  }
  segs.push("Z");
  return segs.join(" ");
}

export function layoutTwistedCrossoverBands(parameters, measureText, options = {}) {
  const { left, right } = parameters;
  const geom = styleGeometry(options);
  const typography = styleText(options);
  const count = left.entries.length;

  const titleStyle = { ...TYPE_SCALE.title, size: Math.min(14, typography.title.size), lineSpacing: Math.min(19, typography.title.lineSpacing) };
  const descStyle = TYPE_SCALE.small;

  // 1. Measure side header pills.
  const leftPill = measurePill(left.label, { size: "md", measureText });
  const rightPill = measurePill(right.label, { size: "md", measureText });
  const headerH = Math.max(leftPill.height, rightPill.height);

  // 2. Measure text widths across both sides for balanced mirrored wings.
  const allEntries = [...left.entries, ...right.entries];
  const naturalTextW = Math.max(
    BAND.minTextW,
    ...allEntries.map((entry) => {
      const titleW = measureText(entry.title, titleStyle);
      const descW = Math.min(measureText(entry.description, descStyle), BAND.maxTextW);
      return Math.ceil(Math.max(titleW, descW));
    }),
  );
  const textW = evenCeil(Math.min(BAND.maxTextW, naturalTextW));

  const measureSide = (entries) =>
    entries.map((entry, index) => {
      const titleBlock = wrapLines(entry.title, { style: titleStyle, maxWidth: textW, measureText });
      const descBlock = wrapLines(entry.description, { style: descStyle, maxWidth: textW, measureText });
      const contentH = titleBlock.height + BAND.titleGap + descBlock.height;
      const neededRowH = evenCeil(Math.max(BAND.minRowH, contentH + BAND.padY * 2));
      return { index, entry, titleBlock, descBlock, contentH, neededRowH };
    });

  const leftMeasured = measureSide(left.entries);
  const rightMeasured = measureSide(right.entries);

  const rowH = Math.max(...leftMeasured.map((m) => m.neededRowH), ...rightMeasured.map((m) => m.neededRowH));
  const topY = evenCeil(headerH + BAND.headerGap + geom.spacing * 2);
  const totalBandsH = count * rowH;
  const cy = roundCoordinate(topY + totalBandsH / 2);
  const height = evenCeil(topY + totalBandsH + BAND.padBottom);

  // 3. Horizontal layout: left flat wing | central twist span | right flat wing.
  const flatWingW = evenCeil(BAND.outerPadX + textW + BAND.iconGap + BAND.iconSize + BAND.shoulderPad);
  const shoulderL = flatWingW;
  const twistSpan = BAND.twistSpan + geom.spacing * 8;
  const shoulderR = evenCeil(shoulderL + twistSpan);
  const width = evenCeil(shoulderR + flatWingW);
  const cx = roundCoordinate((shoulderL + shoulderR) / 2);

  const shared = { width, shoulderL, shoulderR, topY, rowH, cy, cx, outerRadius: BAND.outerRadius };

  const leftBands = leftMeasured.map((m) => {
    const yMid = roundCoordinate(topY + (m.index + 0.5) * rowH);
    return {
      ...m,
      d: buildLeftBandPath(m.index, count, shared),
      textX: BAND.outerPadX,
      titleY: roundCoordinate(yMid - m.contentH / 2),
      descY: roundCoordinate(yMid - m.contentH / 2 + m.titleBlock.height + BAND.titleGap),
      iconX: roundCoordinate(shoulderL - BAND.shoulderPad - BAND.iconSize),
      iconY: roundCoordinate(yMid - BAND.iconSize / 2),
    };
  });

  const rightBands = rightMeasured.map((m) => {
    const yMid = roundCoordinate(topY + (m.index + 0.5) * rowH);
    const iconX = roundCoordinate(shoulderR + BAND.shoulderPad);
    return {
      ...m,
      d: buildRightBandPath(m.index, count, shared),
      iconX,
      iconY: roundCoordinate(yMid - BAND.iconSize / 2),
      textX: roundCoordinate(iconX + BAND.iconSize + BAND.iconGap),
      titleY: roundCoordinate(yMid - m.contentH / 2),
      descY: roundCoordinate(yMid - m.contentH / 2 + m.titleBlock.height + BAND.titleGap),
    };
  });

  return {
    width,
    height,
    cx,
    cy,
    topY,
    rowH,
    totalBandsH,
    shoulderL,
    shoulderR,
    leftPill,
    rightPill,
    leftBands,
    rightBands,
  };
}

function buildRampFills(baseColor, count, theme, topDark = true) {
  const { colors } = theme;
  const isDark = theme.mode === "dark";
  // Smooth 1-hue tonal ladder from deep to luminous (or luminous to deep).
  const stops = count === 3 ? [0, 0.5, 1] : [0, 0.34, 0.68, 1];
  return stops.map((s) => {
    const t = topDark ? s : 1 - s;
    if (t < 0.5) {
      const k = (0.5 - t) * 2; // 1 -> 0
      return mixHex(baseColor, colors.strong, k * (isDark ? 0.32 : 0.36));
    }
    const k = (t - 0.5) * 2; // 0 -> 1
    return mixHex(baseColor, isDark ? "#ffffff" : "#ffffff", k * (isDark ? 0.22 : 0.42));
  });
}

export function TwistedCrossoverBandsBody({ layout, options = {} }) {
  const theme = useTheme();
  const { colors } = theme;
  const isDark = theme.mode === "dark";

  // Pick two distinct contrasting hues from the theme palette (cool left, warm right by default).
  const paletteChoices = seriesColors(3, {
    palette: options.palette?.length ? options.palette : colors.palette,
    theme,
  });
  const leftBase = paletteChoices[0];
  const rightBase = paletteChoices[2] ?? paletteChoices[1];

  const count = layout.leftBands.length;
  const leftFills = buildRampFills(leftBase, count, theme, true);
  const rightFills = buildRampFills(rightBase, count, theme, false);

  const rightStackClipId = scopedId("twist-right-clip", [layout.width, layout.height]);
  const shadowClipId = scopedId("twist-center-box", [layout.cx, layout.cy]);

  return (
    <g className="comparison-twisted-crossover-bands">
      <defs>
        <clipPath id={rightStackClipId}>
          {layout.rightBands.map((band) => (
            <path key={`rclip-${band.index}`} d={band.d} />
          ))}
        </clipPath>
        <clipPath id={shadowClipId}>
          <rect
            x={roundCoordinate(layout.cx - 110)}
            y={layout.topY}
            width={220}
            height={layout.totalBandsH}
          />
        </clipPath>

        {layout.leftBands.map((band, i) => {
          const fill = leftFills[i];
          const gradId = scopedId("twist-lgrad", [i, fill, layout.shoulderL, isDark ? 1 : 0]);
          return (
            <linearGradient key={`lg-${i}`} id={gradId} x1={0} y1={0} x2={roundCoordinate(layout.cx + 88)} y2={0} gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor={fill} />
              <stop offset="72%" stopColor={fill} />
              <stop offset="100%" stopColor={mixHex(fill, colors.strong, 0.14)} />
            </linearGradient>
          );
        })}

        {layout.rightBands.map((band, i) => {
          const fill = rightFills[i];
          const gradId = scopedId("twist-rgrad", [i, fill, layout.shoulderR, isDark ? 1 : 0]);
          return (
            <linearGradient key={`rg-${i}`} id={gradId} x1={layout.width} y1={0} x2={roundCoordinate(layout.cx - 88)} y2={0} gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor={fill} />
              <stop offset="72%" stopColor={fill} />
              <stop offset="100%" stopColor={mixHex(fill, colors.strong, 0.14)} />
            </linearGradient>
          );
        })}
      </defs>

      {/* Layer 1: Side header pills */}
      <g className="twist-headers">
        <Pill x={0} y={0} pill={layout.leftPill} color={leftBase} variant="tint" />
        <Pill x={roundCoordinate(layout.width - layout.rightPill.width)} y={0} pill={layout.rightPill} color={rightBase} variant="tint" />
      </g>

      {/* Layer 2: Right stack (painted bottom-to-top so upper bright bands sweep cleanly over lower deep bands) */}
      <g className="twist-right-stack">
        {[...layout.rightBands].reverse().map((band) => {
          const fill = rightFills[band.index];
          const gradId = scopedId("twist-rgrad", [band.index, fill, layout.shoulderR, isDark ? 1 : 0]);
          const ink = textOn(fill);
          return (
            <g key={`right-${band.index}`}>
              <path d={band.d} fill={isDark ? fill : `url(#${gradId})`} />
              {!isDark && band.index > 0 ? (
                <path d={band.d} fill="none" stroke={mixHex(fill, "#ffffff", 0.35)} strokeWidth={LINE_WIDTHS.hairline} strokeOpacity={0.28} />
              ) : null}
              <StableIcon icon={band.entry.icon} x={band.iconX} y={band.iconY} size={BAND.iconSize} color={ink} />
              <TextLines textLines={band.titleBlock} x={band.textX} y={band.titleY} textColor={ink} />
              <TextLines textLines={band.descBlock} x={band.textX} y={band.descY} textColor={ink} opacity={0.86} />
            </g>
          );
        })}
      </g>

      {/* Layer 3: Clipped cast shadow of the left twisted ribbon passing OVER the right stack */}
      {!isDark ? (
        <g clipPath={`url(#${shadowClipId})`}>
          <g clipPath={`url(#${rightStackClipId})`}>
            {layout.leftBands.map((band) => (
              <React.Fragment key={`shad-${band.index}`}>
                <path d={band.d} fill={colors.strong} fillOpacity={0.08} transform="translate(8 6)" />
                <path d={band.d} fill={colors.strong} fillOpacity={0.14} transform="translate(3 3)" />
              </React.Fragment>
            ))}
          </g>
        </g>
      ) : null}

      {/* Layer 4: Left stack (painted top-to-bottom so lower luminous bands sweep cleanly over upper deep bands) */}
      <g className="twist-left-stack">
        {layout.leftBands.map((band) => {
          const fill = leftFills[band.index];
          const gradId = scopedId("twist-lgrad", [band.index, fill, layout.shoulderL, isDark ? 1 : 0]);
          const ink = textOn(fill);
          return (
            <g key={`left-${band.index}`}>
              <path d={band.d} fill={isDark ? fill : `url(#${gradId})`} />
              {!isDark && band.index > 0 ? (
                <path d={band.d} fill="none" stroke={mixHex(fill, "#ffffff", 0.35)} strokeWidth={LINE_WIDTHS.hairline} strokeOpacity={0.28} />
              ) : null}
              <TextLines textLines={band.titleBlock} x={band.textX} y={band.titleY} textColor={ink} />
              <TextLines textLines={band.descBlock} x={band.textX} y={band.descY} textColor={ink} opacity={0.86} />
              <StableIcon icon={band.entry.icon} x={band.iconX} y={band.iconY} size={BAND.iconSize} color={ink} />
            </g>
          );
        })}
      </g>
    </g>
  );
}

import React from "react";
import {
  Badge, TYPE_SCALE, TextLines, accentShade, badgeDimensions, contrastRatio, evenCeil,
  itemColors, measureLines, mixHex, roundCoordinate, scopedId, styleGeometry, styleText, textOn, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// Lattice bar geometry: capPad frames the circular icon badge concentrically inside each semicircular end-cap,
// minWidth keeps crossing squares comfortable for two-digit numerals, holeRatio opens the central window of the #,
// shadowReach is the width of the directional cast-shadow crease along each over-crossing edge, and fillMix softens
// each bar's palette hue toward the theme surface.
const BAR = Object.freeze({
  capPad: 10,
  minWidth: 58,
  holeRatio: 0.42,
  minHole: 26,
  shadowReach: 10,
  shadowOpacityLight: 0.16,
  shadowOpacityDark: 0.34,
  fillMix: 0.12,
});

// Flanking callout columns left and right of the woven lattice.
const CALLOUT = Object.freeze({
  maxWidth: 196,
  gap: 32,
  rowGap: 20,
  descriptionGap: 6,
});

// Outer body margin around the measured silhouette.
const BODY = Object.freeze({ margin: styleGeometry({ spacing: "compact" }).padding });

// Two-digit step numeral drawn at each bar's over-crossing square, using the kit's poster title scale.
const NUMERAL_STYLE = styleText({ typography: "poster" }).title;

// Paint order of the four base bars: 1 (right vertical), 2 (bottom horizontal), 3 (left vertical), 0 (top horizontal).
// This resolves three of the four weave crossings immediately; only crossing 1 (bar 1 over bar 0 at top-right) needs
// a single over-crossing bridge patch.
const BASE_PAINT_ORDER = Object.freeze([1, 2, 3, 0]);

// Pick an accent-tinted heading color that maintains at least 4.5:1 contrast against the theme surface.
function readableHeadingColor(accent, theme) {
  const shaded = accentShade(accent, theme);
  if (contrastRatio(shaded, theme.colors.surface) >= 4.5) return shaded;
  for (let mix = 0.2; mix <= 1; mix += 0.2) {
    const candidate = mixHex(shaded, theme.colors.strong, mix);
    if (contrastRatio(candidate, theme.colors.surface) >= 4.5) return candidate;
  }
  return theme.colors.strong;
}

export function layoutInterwovenLatticeBars({ pillars }, measureText, options = {}) {
  const resolvedOptions = { iconShape: "circle", iconSize: "lg", iconPaint: "tint", iconShell: true, typography: "balanced", ...options };
  const typography = styleText(resolvedOptions);
  const { badgeSize } = badgeDimensions(resolvedOptions.iconSize);

  const barWidth = evenCeil(Math.max(BAR.minWidth, badgeSize + 2 * BAR.capPad));
  const radius = barWidth / 2;
  const hole = evenCeil(Math.max(BAR.minHole, barWidth * BAR.holeRatio));
  const pitch = barWidth + hole;
  const halfPitch = pitch / 2;
  const protrude = barWidth;
  const barLength = 2 * (halfPitch + radius + protrude);
  const latticeSize = barLength;
  const capOffset = halfPitch + protrude;

  // Measure flanking callouts and crossing numerals.
  const calloutBlocks = pillars.map((pillar, index) => {
    const labelLines = wrapLines(pillar.label, {
      style: typography.title,
      maxWidth: CALLOUT.maxWidth,
      wordCap: Infinity,
      measureText,
    });
    const descriptionLines = pillar.description
      ? wrapLines(pillar.description, {
          style: TYPE_SCALE.small,
          maxWidth: CALLOUT.maxWidth,
          wordCap: Infinity,
          measureText,
        })
      : null;
    const width = Math.max(labelLines.width, descriptionLines ? descriptionLines.width : 0);
    const height = labelLines.height + (descriptionLines ? CALLOUT.descriptionGap + descriptionLines.height : 0);
    const numeral = String(index + 1).padStart(2, "0");
    const numeralLines = measureLines([numeral], { style: NUMERAL_STYLE, measureText });
    return { labelLines, descriptionLines, width, height, numeral, numeralLines };
  });

  // Left column holds pillars 0 (top-left) and 3 (bottom-left); right column holds 1 (top-right) and 2 (bottom-right).
  const leftColWidth = Math.max(calloutBlocks[0].width, calloutBlocks[3].width);
  const rightColWidth = Math.max(calloutBlocks[1].width, calloutBlocks[2].width);

  const rowOffset = Math.max(
    halfPitch,
    (calloutBlocks[0].height + calloutBlocks[3].height) / 4 + CALLOUT.rowGap / 2,
    (calloutBlocks[1].height + calloutBlocks[2].height) / 4 + CALLOUT.rowGap / 2,
  );

  // Preliminary vertical bounds around lattice center y = 0.
  const topReach = Math.max(
    latticeSize / 2,
    rowOffset + calloutBlocks[0].height / 2,
    rowOffset + calloutBlocks[1].height / 2,
  );
  const bottomReach = Math.max(
    latticeSize / 2,
    rowOffset + calloutBlocks[2].height / 2,
    rowOffset + calloutBlocks[3].height / 2,
  );

  const cx = roundCoordinate(BODY.margin + leftColWidth + CALLOUT.gap + latticeSize / 2);
  const cy = roundCoordinate(BODY.margin + topReach);

  // Four bars indexed clockwise from top-left:
  // 0: Top horizontal (icon left, over at top-left, under at top-right)
  // 1: Right vertical (icon top, over at top-right, under at bottom-right)
  // 2: Bottom horizontal (icon right, over at bottom-right, under at bottom-left)
  // 3: Left vertical (icon bottom, over at bottom-left, under at top-left)
  const barSpecs = [
    {
      orientation: "horizontal",
      x: cx - latticeSize / 2,
      y: cy - halfPitch - radius,
      w: barLength,
      h: barWidth,
      badgeCenter: [cx - capOffset, cy - halfPitch],
      overCenter: [cx - halfPitch, cy - halfPitch],
      calloutSide: "left",
      calloutRow: "top",
    },
    {
      orientation: "vertical",
      x: cx + halfPitch - radius,
      y: cy - latticeSize / 2,
      w: barWidth,
      h: barLength,
      badgeCenter: [cx + halfPitch, cy - capOffset],
      overCenter: [cx + halfPitch, cy - halfPitch],
      calloutSide: "right",
      calloutRow: "top",
    },
    {
      orientation: "horizontal",
      x: cx - latticeSize / 2,
      y: cy + halfPitch - radius,
      w: barLength,
      h: barWidth,
      badgeCenter: [cx + capOffset, cy + halfPitch],
      overCenter: [cx + halfPitch, cy + halfPitch],
      calloutSide: "right",
      calloutRow: "bottom",
    },
    {
      orientation: "vertical",
      x: cx - halfPitch - radius,
      y: cy - latticeSize / 2,
      w: barWidth,
      h: barLength,
      badgeCenter: [cx - halfPitch, cy + capOffset],
      overCenter: [cx - halfPitch, cy + halfPitch],
      calloutSide: "left",
      calloutRow: "bottom",
    },
  ];

  const bars = barSpecs.map((spec, index) => {
    const block = calloutBlocks[index];
    const [bx, by] = spec.badgeCenter;
    const [ox, oy] = spec.overCenter;
    const calloutCenterY = spec.calloutRow === "top" ? cy - rowOffset : cy + rowOffset;
    const calloutY = roundCoordinate(calloutCenterY - block.height / 2);
    const calloutX = spec.calloutSide === "left"
      ? roundCoordinate(BODY.margin + leftColWidth)
      : roundCoordinate(cx + latticeSize / 2 + CALLOUT.gap);
    const anchor = spec.calloutSide === "left" ? "end" : "start";

    // Two directional cast-shadow creases flanking the over-crossing square, falling strictly onto the under bar.
    const shadows = spec.orientation === "horizontal"
      ? [
          {
            direction: "up",
            x: roundCoordinate(ox - radius),
            y: roundCoordinate(oy - radius - BAR.shadowReach),
            w: barWidth,
            h: BAR.shadowReach,
          },
          {
            direction: "down",
            x: roundCoordinate(ox - radius),
            y: roundCoordinate(oy + radius),
            w: barWidth,
            h: BAR.shadowReach,
          },
        ]
      : [
          {
            direction: "left",
            x: roundCoordinate(ox - radius - BAR.shadowReach),
            y: roundCoordinate(oy - radius),
            w: BAR.shadowReach,
            h: barWidth,
          },
          {
            direction: "right",
            x: roundCoordinate(ox + radius),
            y: roundCoordinate(oy - radius),
            w: BAR.shadowReach,
            h: barWidth,
          },
        ];

    return {
      index,
      orientation: spec.orientation,
      rect: {
        x: roundCoordinate(spec.x),
        y: roundCoordinate(spec.y),
        w: barWidth === spec.w ? barWidth : barLength,
        h: barWidth === spec.h ? barWidth : barLength,
        rx: radius,
      },
      badge: {
        x: roundCoordinate(bx - badgeSize / 2),
        y: roundCoordinate(by - badgeSize / 2),
      },
      numeral: {
        lines: block.numeralLines,
        x: roundCoordinate(ox),
        y: roundCoordinate(oy - block.numeralLines.height / 2),
      },
      shadows,
      callout: {
        labelLines: block.labelLines,
        descriptionLines: block.descriptionLines,
        x: calloutX,
        y: calloutY,
        descriptionY: roundCoordinate(calloutY + block.labelLines.height + CALLOUT.descriptionGap),
        anchor,
      },
    };
  });

  // Over-crossing bridge patch for Bar 1 (right vertical) passing over Bar 0 (top horizontal) at Top-Right.
  const patchCenter = barSpecs[1].overCenter;
  const overBridge = {
    barIndex: 1,
    x: roundCoordinate(patchCenter[0] - radius),
    y: roundCoordinate(patchCenter[1] - radius - 1),
    w: barWidth,
    h: barWidth + 2,
  };

  const width = evenCeil(BODY.margin * 2 + leftColWidth + CALLOUT.gap + latticeSize + CALLOUT.gap + rightColWidth);
  const height = evenCeil(BODY.margin * 2 + topReach + bottomReach);

  return { bars, overBridge, width, height, options: resolvedOptions };
}

export function InterwovenLatticeBarsBody({ layout: l, icons }) {
  const theme = useTheme();
  const o = l.options;
  const treatment = styleGeometry(o);
  const colors = itemColors(l.bars.length, { colors: "palette", palette: o.palette || theme.colors.palette });
  const fills = colors.map((color) => mixHex(color, theme.colors.surface, BAR.fillMix));
  const headingColors = colors.map((color) => readableHeadingColor(color, theme));
  const shadowColor = theme.mode === "dark" ? theme.colors.canvas : theme.colors.strong;
  const shadowOpacity = theme.mode === "dark" ? BAR.shadowOpacityDark : BAR.shadowOpacityLight;

  const gradIds = {
    up: scopedId("lattice-shadow-up", [shadowColor, shadowOpacity]),
    down: scopedId("lattice-shadow-down", [shadowColor, shadowOpacity]),
    left: scopedId("lattice-shadow-left", [shadowColor, shadowOpacity]),
    right: scopedId("lattice-shadow-right", [shadowColor, shadowOpacity]),
  };

  return (
    <g>
      <defs>
        <linearGradient id={gradIds.up} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0%" stopColor={shadowColor} stopOpacity={shadowOpacity} />
          <stop offset="100%" stopColor={shadowColor} stopOpacity={0} />
        </linearGradient>
        <linearGradient id={gradIds.down} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={shadowColor} stopOpacity={shadowOpacity} />
          <stop offset="100%" stopColor={shadowColor} stopOpacity={0} />
        </linearGradient>
        <linearGradient id={gradIds.left} x1="1" y1="0" x2="0" y2="0">
          <stop offset="0%" stopColor={shadowColor} stopOpacity={shadowOpacity} />
          <stop offset="100%" stopColor={shadowColor} stopOpacity={0} />
        </linearGradient>
        <linearGradient id={gradIds.right} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor={shadowColor} stopOpacity={shadowOpacity} />
          <stop offset="100%" stopColor={shadowColor} stopOpacity={0} />
        </linearGradient>
      </defs>

      {BASE_PAINT_ORDER.map((barIndex) => {
        const { rect } = l.bars[barIndex];
        return <rect key={`bar-${barIndex}`} x={rect.x} y={rect.y} width={rect.w} height={rect.h} rx={rect.rx} ry={rect.rx} fill={fills[barIndex]} />;
      })}

      <rect
        x={l.overBridge.x}
        y={l.overBridge.y}
        width={l.overBridge.w}
        height={l.overBridge.h}
        fill={fills[l.overBridge.barIndex]}
      />

      {l.bars.map((bar) =>
        bar.shadows.map((shadow) => (
          <rect
            key={`shadow-${bar.index}-${shadow.direction}`}
            x={shadow.x}
            y={shadow.y}
            width={shadow.w}
            height={shadow.h}
            fill={`url(#${gradIds[shadow.direction]})`}
          />
        )),
      )}

      {l.bars.map((bar, index) => (
        <TextLines
          key={`num-${index}`}
          textLines={bar.numeral.lines}
          x={bar.numeral.x}
          y={bar.numeral.y}
          anchor="middle"
          textColor={textOn(fills[index])}
        />
      ))}

      {l.bars.map((bar, index) => (
        <Badge
          key={`badge-${index}`}
          icon={icons[index]}
          size={treatment.icon}
          radius={treatment.iconRadius}
          shape={treatment.iconShape}
          shell={treatment.shell}
          variant={o.iconPaint}
          color={colors[index]}
          x={bar.badge.x}
          y={bar.badge.y}
        />
      ))}

      {l.bars.map((bar, index) => (
        <g key={`callout-${index}`}>
          <TextLines
            textLines={bar.callout.labelLines}
            x={bar.callout.x}
            y={bar.callout.y}
            anchor={bar.callout.anchor}
            textColor={headingColors[index]}
          />
          {bar.callout.descriptionLines && (
            <TextLines
              textLines={bar.callout.descriptionLines}
              x={bar.callout.x}
              y={bar.callout.descriptionY}
              anchor={bar.callout.anchor}
              textColor={theme.colors.muted}
            />
          )}
        </g>
      ))}
    </g>
  );
}

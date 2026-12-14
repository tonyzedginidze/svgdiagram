import React from "react";
import {
  StableIcon, TYPE_SCALE, TitleBlock, accentShade, evenCeil, itemColors, mixHex, pointOnCircle,
  rampColors, roundCoordinate, scopedId, styleText, textOn, useTheme, wrapTitleBlock,
} from "svgdiagram-ai/kit";

// Bundled input stripe, concentric two-tone radial fan, and horizontal output track proportions.
const FAN = Object.freeze({
  minRowHeight: 58,
  rowPadY: 10,
  stripeHeight: 11,
  bundleLength: 104,
  foldOffsetFromCenter: 22,
  midRadiusRatio: 0.56,
  sinMax: 0.86,
  iconSize: 22,
  textGapFromArc: 22,
  textMaxWidth: 376,
  rightPad: 20,
  trackRadius: 10,
});

// Outer canvas margins.
const FRAME = Object.freeze({
  padX: 16,
  padY: 14,
});

const pt = ([x, y]) => `${roundCoordinate(x)} ${roundCoordinate(y)}`;

export function layoutDivergingFanBands(branches, measureText, options = {}) {
  const textStyle = styleText(options);
  const blockStyle = { title: textStyle.title, description: TYPE_SCALE.small, gap: 2 };
  const count = branches.length;

  // 1. Measure every branch's title + description block to size uniform output row heights.
  const measured = branches.map((branch, index) => {
    const code = String(index + 1).padStart(2, "0");
    const textBlock = wrapTitleBlock(
      { title: `${code}. ${branch.title}`, description: branch.description },
      { maxWidth: FAN.textMaxWidth, wordCap: FAN.textMaxWidth, measureText, style: blockStyle },
    );
    return { ...branch, index, code, textBlock };
  });

  const rowH = evenCeil(Math.max(
    FAN.minRowHeight,
    ...measured.map((m) => m.textBlock.height + FAN.rowPadY * 2),
  ));
  const totalH = count * rowH;
  const topY = FRAME.padY;
  const cy = roundCoordinate(topY + totalH / 2);

  // 2. Concentric fan radii derived from total row height so every row boundary meets the outer arc exactly.
  const outerR = roundCoordinate((totalH / 2) / FAN.sinMax);
  const midR = roundCoordinate(outerR * FAN.midRadiusRatio);
  const leftX = FRAME.padX;
  const foldX = evenCeil(leftX + FAN.bundleLength);
  const cx = roundCoordinate(foldX - FAN.foldOffsetFromCenter);
  const maxTextW = Math.max(...measured.map((m) => m.textBlock.width));
  const rightX = evenCeil(cx + outerR + FAN.textGapFromArc + maxTextW + FAN.rightPad);

  const bundleTopY = roundCoordinate(cy - (count * FAN.stripeHeight) / 2);

  // Helper: exact outer/mid arc points and compass angle (clockwise from 12 o'clock) for row boundary k.
  const boundary = (k) => {
    const y = topY + k * rowH;
    const dy = y - cy;
    const rad = Math.asin(Math.max(-1, Math.min(1, dy / outerR)));
    const angle = 90 + (rad * 180) / Math.PI;
    const outerPt = [roundCoordinate(cx + Math.sqrt(Math.max(0, outerR * outerR - dy * dy))), roundCoordinate(y)];
    const midPt = pointOnCircle({ cx, cy, radius: midR, angle });
    const yIn = roundCoordinate(bundleTopY + k * FAN.stripeHeight);
    return { y: roundCoordinate(y), angle, outerPt, midPt, yIn };
  };

  const bounds = Array.from({ length: count + 1 }, (_, k) => boundary(k));

  // 3. Build exact paths for each branch: input stripe + inner shaded flare + lit outer icon wedge + horizontal track.
  const tracks = measured.map((item, i) => {
    const b0 = bounds[i];
    const b1 = bounds[i + 1];

    // Continuous dark shaded input stripe + perspective flare to inner concentric arc.
    const flarePath = [
      `M${pt([leftX, b0.yIn])}`,
      `L${pt([foldX, b0.yIn])}`,
      `L${pt(b0.midPt)}`,
      `A${midR} ${midR} 0 0 1 ${pt(b1.midPt)}`,
      `L${pt([foldX, b1.yIn])}`,
      `L${pt([leftX, b1.yIn])}`,
      "Z",
    ].join("");

    // Bright lit outer fan wedge between midR and outerR.
    const wedgePath = [
      `M${pt(b0.midPt)}`,
      `L${pt(b0.outerPt)}`,
      `A${outerR} ${outerR} 0 0 1 ${pt(b1.outerPt)}`,
      `L${pt(b1.midPt)}`,
      `A${midR} ${midR} 0 0 0 ${pt(b0.midPt)}`,
      "Z",
    ].join("");

    // Crisp specular crease arc separating inner shaded flare from outer lit wedge.
    const midArcPath = `M${pt(b0.midPt)}A${midR} ${midR} 0 0 1 ${pt(b1.midPt)}`;

    // Horizontal output track starting seamlessly on the curved outer arc of wedge i and extending to rightX.
    const isTop = i === 0;
    const isBottom = i === count - 1;
    const r = FAN.trackRadius;
    const trackPath = [
      `M${pt(b0.outerPt)}`,
      isTop ? `L${pt([rightX - r, b0.y])}Q${pt([rightX, b0.y])} ${pt([rightX, b0.y + r])}` : `L${pt([rightX, b0.y])}`,
      isBottom ? `L${pt([rightX, b1.y - r])}Q${pt([rightX, b1.y])} ${pt([rightX - r, b1.y])}` : `L${pt([rightX, b1.y])}`,
      `L${pt(b1.outerPt)}`,
      `A${outerR} ${outerR} 0 0 0 ${pt(b0.outerPt)}`,
      "Z",
    ].join("");

    // Icon centered in the outer lit wedge.
    const midAngle = (b0.angle + b1.angle) / 2;
    const iconR = (midR + outerR) / 2;
    const [icx, icy] = pointOnCircle({ cx, cy, radius: iconR, angle: midAngle });

    // Text hugs the curved outer fan edge cleanly on every row.
    const rowMidY = (b0.y + b1.y) / 2;
    const arcRightAtRow = Math.max(
      b0.outerPt[0],
      b1.outerPt[0],
      cx + Math.sqrt(Math.max(0, outerR * outerR - (rowMidY - cy) * (rowMidY - cy))),
    );
    const textX = roundCoordinate(arcRightAtRow + FAN.textGapFromArc);
    const textY = roundCoordinate(b0.y + (rowH - item.textBlock.height) / 2);

    return {
      ...item,
      yTop: b0.y,
      yBot: b1.y,
      outerTopPt: b0.outerPt,
      outerBotPt: b1.outerPt,
      flarePath,
      wedgePath,
      midArcPath,
      trackPath,
      iconX: roundCoordinate(icx - FAN.iconSize / 2),
      iconY: roundCoordinate(icy - FAN.iconSize / 2),
      textX,
      textY,
    };
  });

  const width = evenCeil(rightX + FRAME.padX);
  const height = evenCeil(topY + totalH + FRAME.padY);

  return {
    width,
    height,
    leftX,
    foldX,
    rightX,
    cx,
    cy,
    outerR,
    midR,
    tracks,
  };
}

export function DivergingFanBandsBody({ layout, options = {} }) {
  const theme = useTheme();
  const dark = theme.mode === "dark";
  const [light, shade] = dark
    ? [theme.colors.strong, theme.colors.surface]
    : [theme.colors.surface, theme.colors.strong];
  const baseAccent = options.accent ?? theme.colors.accent;
  const colors = options.colors === "palette"
    ? itemColors(layout.tracks.length, { ...options, accent: baseAccent, palette: options.palette || theme.colors.palette })
    : rampColors(baseAccent, layout.tracks.length, { faintest: 0.54, deepest: 0.04, theme });

  return (
    <g>
      <defs>
        {layout.tracks.map((track, index) => {
          const color = colors[index];
          const flareGradId = scopedId("fan-flare", [index, color, shade]);
          const wedgeGradId = scopedId("fan-wedge", [index, color, light, shade]);
          return (
            <React.Fragment key={index}>
              <linearGradient id={flareGradId} x1="0" y1="0" x2="1" y2="0">
                <stop offset="0" stopColor={mixHex(color, shade, dark ? 0.36 : 0.34)} />
                <stop offset="1" stopColor={mixHex(color, shade, dark ? 0.24 : 0.22)} />
              </linearGradient>
              <linearGradient id={wedgeGradId} x1="0" y1="0" x2="1" y2="0">
                <stop offset="0" stopColor={mixHex(color, light, dark ? 0.14 : 0.2)} />
                <stop offset="0.55" stopColor={color} />
                <stop offset="1" stopColor={mixHex(color, shade, dark ? 0.1 : 0.08)} />
              </linearGradient>
            </React.Fragment>
          );
        })}
      </defs>

      {/* Output tracks painted first so the outer fan arc edge sits cleanly over the track joins */}
      {layout.tracks.map((track, index) => {
        const color = colors[index];
        const trackFill = index % 2 === 0 ? theme.colors.soft : theme.colors.surface;
        const titleColor = accentShade(color, theme);
        return (
          <g key={`track-${index}`}>
            <path
              d={track.trackPath}
              fill={trackFill}
              stroke={theme.colors.edge}
              strokeWidth={1}
            />
            <TitleBlock
              titleBlock={track.textBlock}
              x={track.textX}
              y={track.textY}
              textColor={titleColor}
              mutedColor={theme.colors.body}
            />
          </g>
        );
      })}

      {/* Bundled input stripes, shaded inner radial flares, and lit outer icon wedges */}
      {layout.tracks.map((track, index) => {
        const color = colors[index];
        const flareGradId = scopedId("fan-flare", [index, color, shade]);
        const wedgeGradId = scopedId("fan-wedge", [index, color, light, shade]);
        const creaseHighlight = mixHex(color, light, dark ? 0.28 : 0.5);
        const ink = textOn(color);
        return (
          <g key={`fan-${index}`}>
            <path d={track.flarePath} fill={`url(#${flareGradId})`} />
            <path d={track.wedgePath} fill={`url(#${wedgeGradId})`} />
            <path
              d={track.midArcPath}
              fill="none"
              stroke={creaseHighlight}
              strokeWidth={1.25}
              opacity={dark ? 0.35 : 0.6}
            />
            <StableIcon
              icon={track.icon}
              x={track.iconX}
              y={track.iconY}
              size={FAN.iconSize}
              color={ink}
            />
          </g>
        );
      })}
    </g>
  );
}

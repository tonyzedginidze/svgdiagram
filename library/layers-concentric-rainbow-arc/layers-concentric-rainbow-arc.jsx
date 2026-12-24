import React from "react";
import {
  englishLabels,
  Connector,
  LINE_WIDTHS,
  Marker,
  AmountLabel,
  Surface,
  TYPE_SCALE,
  TextFitError,
  TextLines,
  accentShade,
  amountFormatter,
  evenCeil,
  markerExtent,
  measureLines,
  measureAmountLabel,
  mixHex,
  roundCoordinate,
  scopedId,
  seriesColors,
  styleGeometry,
  styleText,
  sumAmounts,
  textOn,
  useTheme,
  wordFitWidth,
  wrapLines,
} from "svgdiagram-ai/kit";

// Concentric semicircular dome geometry and outer structural marker rail.
const ARC = Object.freeze({
  outerRadius: 196,
  minBandThickness: 32,
  minCoreRadius: 50,
  railGap: 26,
  baselineOverhang: 16,
  noteGap: 14,
  padX: 10,
  padY: 12,
});

// Surrounding Surface detail cards linked to the outer semicircular rail.
const CARD = Object.freeze({
  minWidth: 204,
  maxWidth: 236,
  padX: 13,
  padY: 10,
  pillGap: 8,
  titleGap: 5,
  radius: 10,
  stemLength: 26,
});

function semiRingPath(cx, baseY, rIn, rOut) {
  const rO = roundCoordinate(rOut);
  const xOutL = roundCoordinate(cx - rOut);
  const xOutR = roundCoordinate(cx + rOut);
  if (rIn <= 0) {
    return `M${xOutL} ${baseY} A${rO} ${rO} 0 0 1 ${xOutR} ${baseY} Z`;
  }
  const rI = roundCoordinate(rIn);
  const xInL = roundCoordinate(cx - rIn);
  const xInR = roundCoordinate(cx + rIn);
  return [
    `M${xOutL} ${baseY}`,
    `A${rO} ${rO} 0 0 1 ${xOutR} ${baseY}`,
    `L${xInR} ${baseY}`,
    `A${rI} ${rI} 0 0 0 ${xInL} ${baseY}Z`,
  ].join(" ");
}

function semiArcStrokePath(cx, baseY, r) {
  const rR = roundCoordinate(r);
  const xL = roundCoordinate(cx - r);
  const xR = roundCoordinate(cx + r);
  return `M${xL} ${baseY} A${rR} ${rR} 0 0 1 ${xR} ${baseY}`;
}

function railAnglesDeg(count) {
  if (count === 3) return [-150, -90, -30];
  if (count === 4) return [-154, -112, -68, -26];
  return [-158, -124, -90, -56, -22];
}

function formatValueText(value, unit, fmt, localize) {
  const num = fmt(value);
  if (!unit) return num;
  if (/^[$€£¥]/.test(unit)) return `${unit[0]}${num}${unit.slice(1)}`;
  if (unit === "%") return `${num}${localize.percent}`;
  return `${num} ${unit}`;
}

export function layoutConcentricRainbowArc(parameters, measureText, options = {}, localize = englishLabels) {
  const { layers, unit } = parameters;
  const geom = styleGeometry(options);
  const typography = styleText(options);
  const count = layers.length;
  const hasValues = layers[0].value !== undefined;

  const cardTitleStyle = { ...TYPE_SCALE.title, size: Math.min(13.5, typography.title.size), lineSpacing: Math.min(18, typography.title.lineSpacing) };
  const cardDescStyle = TYPE_SCALE.small;
  const bandLabelStyle = { ...TYPE_SCALE.bodyStrong, size: 13, lineSpacing: 17 };
  const markerR = markerExtent("md", "ring");

  // 1. Compute exact concentric radii (area-proportional when values are supplied, equal-width schematic otherwise).
  const bandLabels = layers.map(layer => measureLines([layer.label], { style: bandLabelStyle, measureText }));
  let rOuter = ARC.outerRadius;
  let radii;
  if (hasValues) {
    const total = sumAmounts(layers.map((l) => l.value));
    if (!Number.isFinite(total) || total <= 0) throw new TextFitError("Layer values must have a positive finite sum");
    const ratios = layers.map((_, index) => Math.sqrt(
      sumAmounts(layers.slice(0, index + 1).map(layer => layer.value)) / total,
    ));
    const requiredOuter = ratios.map((outer, index) => {
      const inner = index ? ratios[index - 1] : 0;
      const thickness = outer - inner;
      if (thickness <= 0) throw new TextFitError(`Layer "${layers[index].label}" has no distinguishable area at the common scale`);
      const mid = index ? (inner + outer) / 2 : outer * 0.44;
      const labelHalfWidth = (bandLabels[index].width + 18) / 2;
      const heightClearance = 8;
      const radiusTerm = outer ** 2 - mid ** 2;
      const labelRadius = (mid * heightClearance
        + Math.sqrt((outer * heightClearance) ** 2 + radiusTerm * labelHalfWidth ** 2)) / radiusTerm;
      return Math.max(labelRadius, (index ? ARC.minBandThickness : ARC.minCoreRadius) / thickness);
    });
    rOuter = evenCeil(Math.max(rOuter, ...requiredOuter));
    if (rOuter > ARC.outerRadius * 2) throw new TextFitError("Layer values require a larger arc than fits the layout; use a different diagram for that spread");
    radii = ratios.map(ratio => rOuter * ratio);
  } else {
    const coreR = Math.max(ARC.minCoreRadius + 10, rOuter / (count * 0.78 + 0.22));
    const step = (rOuter - coreR) / (count - 1);
    radii = layers.map((_, i) => (i === 0 ? coreR : coreR + i * step));
  }

  // 2. Measure band crown labels, optional value pills, and surrounding detail cards.
  const fmt = hasValues ? amountFormatter(layers.map((l) => l.value), undefined, localize.language) : null;
  const measured = layers.map((layer, index) => {
    const rIn = index === 0 ? 0 : radii[index - 1];
    const rOut = radii[index];
    const bandLabel = bandLabels[index];
    // Verify crown label fits inside the band's chord width at its vertical position.
    const labelMidR = index === 0 ? rOut * 0.44 : (rIn + rOut) / 2;
    const availW = 2 * Math.sqrt(Math.max(0, rOut * rOut - (labelMidR + 8) ** 2)) - 18;
    if (bandLabel.width > availW) {
      throw new TextFitError(`Layer label "${layer.label}" does not fit inside its semicircular band`);
    }

    const valuePill = hasValues ? measureAmountLabel(formatValueText(layer.value, unit, fmt, localize), measureText) : null;
    return { index, layer, rIn, rOut, labelMidR, bandLabel, valuePill };
  });

  const naturalCardW = Math.max(
    CARD.minWidth,
    ...measured.map((m) => {
      const pillW = m.valuePill ? m.valuePill.width + CARD.pillGap : 0;
      const titleW = measureText(m.layer.title, cardTitleStyle) + pillW;
      const descW = Math.min(measureText(m.layer.description, cardDescStyle), CARD.maxWidth - CARD.padX * 2);
      return Math.ceil(CARD.padX * 2 + Math.max(titleW, descW));
    }),
  );
  const requiredTextWidth = Math.max(...measured.map(({ layer, valuePill }) => Math.max(
    wordFitWidth(layer.title, cardTitleStyle, { maxWidth: 0, wordCap: Infinity, measureText })
      + (valuePill ? valuePill.width + CARD.pillGap : 0),
    wordFitWidth(layer.description, cardDescStyle, { maxWidth: 0, wordCap: Infinity, measureText }),
  )));
  const cardWidth = evenCeil(Math.max(Math.min(CARD.maxWidth, naturalCardW), requiredTextWidth + CARD.padX * 2));
  const descMaxW = cardWidth - CARD.padX * 2;

  const cards = measured.map((m) => {
    const pillW = m.valuePill ? m.valuePill.width + CARD.pillGap : 0;
    const titleBlock = wrapLines(m.layer.title, { style: cardTitleStyle, maxWidth: descMaxW - pillW, measureText });
    const descBlock = wrapLines(m.layer.description, { style: cardDescStyle, maxWidth: descMaxW, measureText });
    const headerH = Math.max(m.valuePill ? m.valuePill.height : 0, titleBlock.height);
    const cardHeight = evenCeil(CARD.padY * 2 + headerH + CARD.titleGap + descBlock.height);
    return { ...m, titleBlock, descBlock, headerH, cardHeight };
  });

  const uniformCardH = Math.max(...cards.map((c) => c.cardHeight));
  const railR = rOuter + ARC.railGap;
  const angles = railAnglesDeg(count);
  const hasCenterCard = angles.includes(-90);
  const besideCenter = hasCenterCard ? cardWidth / 2 + 14 : 14;

  // 3. Place cards cleanly around the outer semicircular rail with zero overlap, then derive tight canvas bounds.
  const stem = CARD.stemLength + geom.spacing * 4;
  const rawPlacements = cards.map((card, index) => {
    const deg = angles[index];
    const rad = (deg * Math.PI) / 180;
    const mx = roundCoordinate(railR * Math.cos(rad));
    const my = roundCoordinate(railR * Math.sin(rad));

    let cardX;
    let cardY;
    let routePoints;

    if (Math.abs(deg + 90) < 2) {
      // Top-center card sits directly above the 12 o'clock marker.
      cardX = roundCoordinate(-cardWidth / 2);
      cardY = roundCoordinate(my - markerR - stem - uniformCardH);
      routePoints = [
        [mx, roundCoordinate(my - markerR)],
        [mx, roundCoordinate(cardY + uniformCardH + 2)],
      ];
    } else if (deg < -130) {
      // Lower-left card sits cleanly left of the lower-left rail marker.
      cardX = roundCoordinate(mx - markerR - stem - cardWidth);
      cardY = roundCoordinate(my - uniformCardH / 2);
      routePoints = [
        [roundCoordinate(cardX + cardWidth + 2), my],
        [roundCoordinate(mx - markerR), my],
      ];
    } else if (deg > -50) {
      // Lower-right card sits cleanly right of the lower-right rail marker.
      cardX = roundCoordinate(mx + markerR + stem);
      cardY = roundCoordinate(my - uniformCardH / 2);
      routePoints = [
        [roundCoordinate(mx + markerR), my],
        [roundCoordinate(cardX - 2), my],
      ];
    } else if (deg < -90) {
      // Upper-left card sits above-left of its upper-left marker, clearing the top-right card.
      cardX = roundCoordinate(Math.min(-besideCenter - cardWidth, mx - cardWidth * 0.65));
      cardY = roundCoordinate(my - markerR - stem - uniformCardH);
      const cardBottomY = roundCoordinate(cardY + uniformCardH + 2);
      const targetX = roundCoordinate(Math.min(cardX + cardWidth - 18, Math.max(cardX + 18, mx)));
      routePoints = Math.abs(targetX - mx) <= 2
        ? [[mx, roundCoordinate(my - markerR)], [mx, cardBottomY]]
        : [[mx, roundCoordinate(my - markerR)], [mx, roundCoordinate(cardBottomY + 10)], [targetX, roundCoordinate(cardBottomY + 10)], [targetX, cardBottomY]];
    } else {
      // Upper-right card sits above-right of its upper-right marker, mirroring upper-left.
      cardX = roundCoordinate(Math.max(besideCenter, mx - cardWidth * 0.35));
      cardY = roundCoordinate(my - markerR - stem - uniformCardH);
      const cardBottomY = roundCoordinate(cardY + uniformCardH + 2);
      const targetX = roundCoordinate(Math.min(cardX + cardWidth - 18, Math.max(cardX + 18, mx)));
      routePoints = Math.abs(targetX - mx) <= 2
        ? [[mx, roundCoordinate(my - markerR)], [mx, cardBottomY]]
        : [[mx, roundCoordinate(my - markerR)], [mx, roundCoordinate(cardBottomY + 10)], [targetX, roundCoordinate(cardBottomY + 10)], [targetX, cardBottomY]];
    }

    return { ...card, deg, mx, my, cardX, cardY, cardHeight: uniformCardH, routePoints };
  });

  // Compute exact outer canvas bounds from all cards and the semicircular rail.
  let minX = -(railR + ARC.baselineOverhang);
  let maxX = railR + ARC.baselineOverhang;
  let minY = -railR;
  for (const p of rawPlacements) {
    if (p.cardX < minX) minX = p.cardX;
    if (p.cardX + cardWidth > maxX) maxX = p.cardX + cardWidth;
    if (p.cardY < minY) minY = p.cardY;
  }

  const cx = evenCeil(-minX + ARC.padX);
  const baseY = evenCeil(-minY + ARC.padY);
  const width = evenCeil(cx + maxX + ARC.padX);

  const noteText = hasValues ? localize("Band area proportional to value") : localize("Schematic areas");
  const noteBlock = measureLines([noteText], { style: TYPE_SCALE.small, measureText });
  const noteY = evenCeil(baseY + ARC.noteGap);
  const height = evenCeil(noteY + noteBlock.height + 4);

  // Translate all geometry by (cx, baseY).
  const rings = rawPlacements.map((p) => {
    const d = semiRingPath(cx, baseY, p.rIn, p.rOut);
    const labelY = roundCoordinate(baseY - p.labelMidR - p.bandLabel.height / 2);
    const markerX = roundCoordinate(cx + p.mx);
    const markerY = roundCoordinate(baseY + p.my);
    const cardX = roundCoordinate(cx + p.cardX);
    const cardY = roundCoordinate(baseY + p.cardY);
    const routePoints = p.routePoints.map(([x, y]) => [roundCoordinate(cx + x), roundCoordinate(baseY + y)]);
    return {
      ...p,
      d,
      labelY,
      markerX,
      markerY,
      cardX,
      cardY,
      routePoints,
    };
  });

  const railD = semiArcStrokePath(cx, baseY, railR);
  const baselineX1 = roundCoordinate(cx - railR - ARC.baselineOverhang);
  const baselineX2 = roundCoordinate(cx + railR + ARC.baselineOverhang);

  return {
    width,
    height,
    cx,
    baseY,
    rOuter,
    railR,
    railD,
    baselineX1,
    baselineX2,
    cardWidth,
    noteBlock,
    noteY,
    rings,
  };
}

export function ConcentricRainbowArcBody({ layout, options = {} }) {
  const theme = useTheme();
  const { colors } = theme;
  const isDark = theme.mode === "dark";

  const ringColors = seriesColors(layout.rings.length, {
    palette: options.palette?.length ? options.palette : colors.palette,
    theme,
  });

  const railColor = isDark ? colors.line : mixHex(colors.accent, colors.strong, 0.58);

  return (
    <g className="layers-concentric-rainbow-arc">
      <defs>
        {layout.rings.map((ring, index) => {
          const color = ringColors[index];
          const gradId = scopedId("rainbow-ring", [index, color, layout.baseY, roundCoordinate(ring.rOut), isDark ? 1 : 0]);
          const topLight = mixHex(color, "#ffffff", 0.14);
          const baseShade = mixHex(color, colors.strong, 0.1);
          return (
            <linearGradient
              key={ring.index}
              id={gradId}
              x1={layout.cx}
              y1={roundCoordinate(layout.baseY - ring.rOut)}
              x2={layout.cx}
              y2={layout.baseY}
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor={topLight} />
              <stop offset="65%" stopColor={color} />
              <stop offset="100%" stopColor={baseShade} />
            </linearGradient>
          );
        })}
      </defs>

      {/* Layer 1: Nested concentric semicircular dome bands (outermost to innermost for crisp micro-seams) */}
      <g className="concentric-dome-bands">
        {[...layout.rings].reverse().map((ring) => {
          const color = ringColors[ring.index];
          const gradId = scopedId("rainbow-ring", [ring.index, color, layout.baseY, roundCoordinate(ring.rOut), isDark ? 1 : 0]);
          const ink = textOn(color);
          return (
            <g key={`band-${ring.index}`} className="concentric-dome-band">
              <path
                d={ring.d}
                fill={isDark ? color : `url(#${gradId})`}
                stroke={colors.surface}
                strokeWidth={LINE_WIDTHS.light}
              />
              <TextLines
                textLines={ring.bandLabel}
                x={layout.cx}
                y={ring.labelY}
                anchor="middle"
                textColor={ink}
              />
            </g>
          );
        })}
      </g>

      {/* Layer 2: Outer concentric structural rail and shared horizontal baseline */}
      <g className="concentric-rail">
        <path
          d={layout.railD}
          fill="none"
          stroke={railColor}
          strokeWidth={2.8}
          strokeLinecap="round"
        />
        <Connector
          x1={layout.baselineX1}
          y1={layout.baseY}
          x2={layout.baselineX2}
          y2={layout.baseY}
          color={colors.edge}
          lineWidth={LINE_WIDTHS.regular}
        />
      </g>

      {/* Layer 3: Color-coded rail markers, dotted leaders, and surrounding Surface detail cards */}
      <g className="concentric-detail-cards">
        {layout.rings.map((ring, index) => {
          const color = ringColors[index];
          const titleInk = accentShade(color, theme);
          const textX = roundCoordinate(ring.cardX + CARD.padX);
          const headerTopY = roundCoordinate(ring.cardY + CARD.padY);
          const titleY = roundCoordinate(headerTopY + (ring.headerH - ring.titleBlock.height) / 2);
          const descY = roundCoordinate(headerTopY + ring.headerH + CARD.titleGap);

          return (
            <g key={`card-${ring.index}`} className="concentric-detail-card">
              <Connector
                points={ring.routePoints}
                route="orthogonal"
                color={mixHex(color, colors.line, 0.45)}
                lineWidth={LINE_WIDTHS.hairline}
                dash="dotted"
              />
              <Marker x={ring.markerX} y={ring.markerY} size="md" kind="solid" color={color} backdrop={colors.surface} />
              <Surface
                x={ring.cardX}
                y={ring.cardY}
                width={layout.cardWidth}
                height={ring.cardHeight}
                fill={colors.surface}
                border={colors.edge}
                borderWidth={LINE_WIDTHS.hairline}
                radius={CARD.radius}
                lift={false}
                finish="flat"
              />
              <TextLines textLines={ring.titleBlock} x={textX} y={titleY} textColor={titleInk} />
              {ring.valuePill ? (
                <AmountLabel
                  x={roundCoordinate(ring.cardX + layout.cardWidth - CARD.padX - ring.valuePill.width)}
                  y={roundCoordinate(headerTopY + (ring.headerH - ring.valuePill.height) / 2)}
                  label={ring.valuePill}
                  color={color}
                  variant="tint"
                />
              ) : null}
              <TextLines textLines={ring.descBlock} x={textX} y={descY} textColor={colors.body} />
            </g>
          );
        })}
      </g>

      {/* Scale key below the shared baseline */}
      <TextLines textLines={layout.noteBlock} x={layout.cx} y={layout.noteY} anchor="middle" textColor={colors.muted} />
    </g>
  );
}

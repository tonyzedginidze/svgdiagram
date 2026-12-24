import React from "react";
import {
  englishLabels,
  FONT_WEIGHTS,
  Pill,
  Surface,
  TYPE_SCALE,
  TextLines,
  accentShade,
  amountFormatter,
  anyBoxesOverlap,
  centeredBaseline,
  evenCeil,
  measureLines,
  measurePill,
  mixHex,
  pointOnCircle,
  radialBoxReach,
  rampColors,
  roundCoordinate,
  seriesColors,
  styleGeometry,
  styleText,
  useTheme,
  valuePosition,
  valueScale,
  wordFitWidth,
  wrapLines,
} from "svgdiagram-ai/kit";

// Concentric radii of the watch dial: hubRadius is the exact zero datum, scaleMaxRadius is the maximum value ring,
// innerDotRadius and outerDotRadius hold the 5-dot color-coded sector rings, and bezel/outerRing frame the watch case.
const DIAL = Object.freeze({
  hubRadius: 20,
  hubInnerRadius: 13,
  hubPinionRadius: 5.5,
  hubJewelRadius: 2.2,
  scaleMaxRadius: 124,
  innerDotRadius: 52,
  outerDotRadius: 141,
  minuteTrackInner: 150,
  minuteTrackOuter: 155,
  majorTickInner: 147,
  bezelRadius: 157,
  outerRingRadius: 164,
  minuteTicks: 60,
  sectorDots: 5,
  sectorDotMargin: 0.17,
  outerDotRadiusCenter: 4.1,
  outerDotRadiusSide: 3.1,
  innerDotRadiusCenter: 2.2,
  innerDotRadiusSide: 1.7,
});

// Tapered dauphine hand dimensions: baseHalfWidth tapers to a sharp point at the exact value radius; tiny positive
// values scale down smoothly so the hand never looks wider than its reach.
const HAND = Object.freeze({
  baseInset: 4,
  baseHalfWidth: 4.6,
  minPositiveHalfWidth: 1.4,
  facetShadeMix: 0.28,
  zeroNotchWidth: 3,
  zeroNotchDepth: 3.5,
});

// Rim value pills sit outside the dial bezel along each sector's center angle with a short radial tick linking them.
const RIM = Object.freeze({
  baseGap: 10,
  step: 4,
  maxAttempts: 24,
  pillClearance: 6,
  tickGap: 3,
});

// Scale tick labels sit along the hand-free 12 o'clock meridian inside quiet surface knockouts so rings never strike them.
const SCALE_LABEL = Object.freeze({
  style: TYPE_SCALE.small,
  padX: 5,
  padY: 1,
  minGap: 4,
  targetTicks: 6,
});

// Flanking callout columns hold each metric's color bar, bold label, right-aligned formatted value, and optional copy.
const CALLOUT = Object.freeze({
  minWidth: 208,
  maxWidth: 244,
  barWidth: 32,
  barHeight: 4,
  barGap: 7,
  headerGap: 10,
  descGap: 5,
  rowGap: 20,
  columnGap: 28,
});

function resolveScale(metrics, maximum) {
  const values = metrics.map((metric) => metric.value);
  const highest = Math.max(...values);
  if (maximum !== undefined) {
    const candidate = valueScale([0, maximum], { ticks: SCALE_LABEL.targetTicks });
    const interior = candidate.ticks.filter((tick) => tick > 0 && tick < maximum);
    return { scaleMax: maximum, ticks: [0, ...interior, maximum] };
  }
  if (highest === 0) {
    return { scaleMax: 1, ticks: [0, 0.5, 1] };
  }
  const scale = valueScale([0, highest], { ticks: SCALE_LABEL.targetTicks });
  return { scaleMax: scale.max, ticks: scale.ticks.filter((tick) => tick >= 0) };
}

function buildHandGeometry(cx, cy, angle, rTip) {
  const rad = ((angle - 90) * Math.PI) / 180;
  const ux = Math.cos(rad);
  const uy = Math.sin(rad);
  const px = -uy;
  const py = ux;
  const rZero = DIAL.hubRadius;
  const reach = rTip - rZero;
  if (reach <= 0) {
    const [x1, y1] = pointOnCircle({ cx, cy, radius: rZero - HAND.zeroNotchDepth, angle });
    const [x2, y2] = pointOnCircle({ cx, cy, radius: rZero, angle });
    return { zero: true, notch: { x1, y1, x2, y2 } };
  }
  const rBase = rZero - HAND.baseInset;
  const halfWidth = Math.min(HAND.baseHalfWidth, Math.max(HAND.minPositiveHalfWidth, reach * 0.42));
  const baseCenter = [roundCoordinate(cx + ux * rBase), roundCoordinate(cy + uy * rBase)];
  const shoulderLeft = [
    roundCoordinate(cx + ux * rZero - px * halfWidth),
    roundCoordinate(cy + uy * rZero - py * halfWidth),
  ];
  const shoulderRight = [
    roundCoordinate(cx + ux * rZero + px * halfWidth),
    roundCoordinate(cy + uy * rZero + py * halfWidth),
  ];
  const tip = [roundCoordinate(cx + ux * rTip), roundCoordinate(cy + uy * rTip)];
  const toPoints = (pts) => pts.map(([x, y]) => `${x},${y}`).join(" ");
  return {
    zero: false,
    leftFacet: toPoints([baseCenter, shoulderLeft, tip]),
    rightFacet: toPoints([baseCenter, tip, shoulderRight]),
    spine: { x1: baseCenter[0], y1: baseCenter[1], x2: tip[0], y2: tip[1] },
    tip,
  };
}

function filterVisibleTicks(ticks, scaleMax, labelHeight, format, measureText) {
  const span = DIAL.scaleMaxRadius - DIAL.hubRadius;
  const radiusOf = (tick) => roundCoordinate(DIAL.hubRadius + valuePosition(tick, 0, scaleMax) * span);
  const makeTick = (tick) => {
    const text = format(tick);
    const measured = measureLines([text], { style: SCALE_LABEL.style, measureText });
    const radius = radiusOf(tick);
    return {
      value: tick,
      radius,
      isMax: tick === scaleMax,
      text: measured,
      boxWidth: evenCeil(measured.width + SCALE_LABEL.padX * 2),
      boxHeight: evenCeil(labelHeight + SCALE_LABEL.padY * 2),
    };
  };
  const positiveTicks = ticks.filter((tick) => tick > 0);
  const maxTick = makeTick(positiveTicks.at(-1));
  const kept = [maxTick];
  const minClear = maxTick.boxHeight + SCALE_LABEL.minGap;
  for (let index = positiveTicks.length - 2; index >= 0; index--) {
    const candidate = makeTick(positiveTicks[index]);
    const clearsHub = candidate.radius - candidate.boxHeight / 2 >= DIAL.hubRadius + SCALE_LABEL.minGap;
    const clearsOuter = kept.every((other) => Math.abs(other.radius - candidate.radius) >= minClear);
    if (clearsHub && clearsOuter) kept.push(candidate);
  }
  return kept.sort((a, b) => a.radius - b.radius);
}

export function layoutRadialClock({ metrics, unit, maximum }, measureText, options = {}, localize = englishLabels) {
  const geometry = styleGeometry(options);
  const textStyle = styleText(options);
  const count = metrics.length;
  const sectorSpan = 360 / count;
  const { scaleMax, ticks } = resolveScale(metrics, maximum);
  const format = amountFormatter(
    [...metrics.map((metric) => metric.value), ...ticks],
    { suffix: unit || "" }, localize.language,
  );

  // Measure rim value pills and find a rim offset where all sector pills clear each other and the bezel.
  const rimPills = metrics.map((metric) => measurePill(format(metric.value), { size: "sm", dot: true, measureText }));
  const angles = metrics.map((_, index) => (index + 0.5) * sectorSpan);

  let rimGap = RIM.baseGap;
  let rimPositions = [];
  for (let attempt = 0; attempt <= RIM.maxAttempts; attempt++) {
    rimPositions = rimPills.map((pill, index) => {
      const angle = angles[index];
      const reach = radialBoxReach({ width: pill.width, height: pill.height, angle });
      const centerRadius = DIAL.outerRingRadius + rimGap + reach;
      const [px, py] = pointOnCircle({ cx: 0, cy: 0, radius: centerRadius, angle });
      const left = roundCoordinate(px - pill.width / 2);
      const top = roundCoordinate(py - pill.height / 2);
      return {
        pill,
        angle,
        centerRadius,
        left,
        top,
        right: roundCoordinate(left + pill.width),
        bottom: roundCoordinate(top + pill.height),
      };
    });
    if (!anyBoxesOverlap(rimPositions, RIM.pillClearance)) break;
    rimGap += RIM.step;
  }

  const dialLocalLeft = Math.min(-DIAL.outerRingRadius, ...rimPositions.map((pos) => pos.left));
  const dialLocalRight = Math.max(DIAL.outerRingRadius, ...rimPositions.map((pos) => pos.right));
  const dialLocalTop = Math.min(-DIAL.outerRingRadius, ...rimPositions.map((pos) => pos.top));
  const dialLocalBottom = Math.max(DIAL.outerRingRadius, ...rimPositions.map((pos) => pos.bottom));

  // Measure flanking callouts so both columns share one clean width sized to the content.
  const colMaxWidth = roundCoordinate(CALLOUT.maxWidth * geometry.textScale);
  const colMinWidth = roundCoordinate(CALLOUT.minWidth * geometry.textScale);
  const measuredCallouts = metrics.map((metric, index) => {
    const valueText = measureLines([format(metric.value)], { style: textStyle.title, measureText });
    const labelMaxWidth = Math.max(80, colMaxWidth - valueText.width - CALLOUT.headerGap);
    const labelText = wrapLines(metric.label, {
      style: textStyle.title,
      maxWidth: labelMaxWidth,
      wordCap: Infinity,
      measureText,
    });
    const headerNaturalWidth = labelText.width + CALLOUT.headerGap + valueText.width;
    return { index, metric, labelText, valueText, headerNaturalWidth };
  });
  const columnWidth = evenCeil(Math.max(colMinWidth, ...measuredCallouts.map(({ metric, headerNaturalWidth }) => (
    metric.description
      ? wordFitWidth(metric.description, textStyle.description, { maxWidth: headerNaturalWidth, wordCap: Infinity, measureText })
      : headerNaturalWidth
  ))));

  const calloutBlocks = measuredCallouts.map((item) => {
    const descriptionText = item.metric.description
      ? wrapLines(item.metric.description, {
          style: textStyle.description,
          maxWidth: columnWidth,
          wordCap: Infinity,
          measureText,
        })
      : null;
    const headerHeight = Math.max(item.labelText.height, item.valueText.height);
    const height = roundCoordinate(
      CALLOUT.barHeight +
        CALLOUT.barGap +
        headerHeight +
        (descriptionText ? CALLOUT.descGap + descriptionText.height : 0),
    );
    return { ...item, descriptionText, headerHeight, height };
  });

  // Partition into right side (0° < angle < 180°, top to bottom) and left side (180° <= angle < 360°, top to bottom).
  const rightSide = calloutBlocks
    .filter((block) => angles[block.index] < 180)
    .sort((a, b) => angles[a.index] - angles[b.index]);
  const leftSide = calloutBlocks
    .filter((block) => angles[block.index] >= 180)
    .sort((a, b) => angles[b.index] - angles[a.index]);

  const rowGap = roundCoordinate(CALLOUT.rowGap + geometry.spacing * 4);
  const columnGap = roundCoordinate(CALLOUT.columnGap + geometry.spacing * 8);
  const pad = geometry.padding;

  const stackHeight = (side) =>
    side.length ? side.reduce((sum, block) => sum + block.height, 0) + rowGap * (side.length - 1) : 0;
  const leftStackHeight = stackHeight(leftSide);
  const rightStackHeight = stackHeight(rightSide);
  const dialHeight = dialLocalBottom - dialLocalTop;
  const contentHeight = Math.max(dialHeight, leftStackHeight, rightStackHeight);

  const width = evenCeil(pad * 2 + columnWidth * 2 + columnGap * 2 + (dialLocalRight - dialLocalLeft));
  const height = evenCeil(pad * 2 + contentHeight);

  const leftColX = pad;
  const cx = roundCoordinate(leftColX + columnWidth + columnGap - dialLocalLeft);
  const rightColX = roundCoordinate(cx + dialLocalRight + columnGap);
  const cy = roundCoordinate(pad + (contentHeight - dialHeight) / 2 - dialLocalTop);

  const placeColumn = (side, x, totalHeight) => {
    let cursorY = roundCoordinate(pad + (contentHeight - totalHeight) / 2);
    return side.map((block) => {
      const y = cursorY;
      cursorY = roundCoordinate(cursorY + block.height + rowGap);
      return { ...block, x, y, width: columnWidth };
    });
  };

  const placedLeft = placeColumn(leftSide, leftColX, leftStackHeight);
  const placedRight = placeColumn(rightSide, rightColX, rightStackHeight);

  // Build concentric scale rings & 12 o'clock tick labels.
  const sampleLabelHeight = measureLines(["0"], { style: SCALE_LABEL.style, measureText }).height;
  const scaleRings = filterVisibleTicks(ticks, scaleMax, sampleLabelHeight, format, measureText).map((ring) => ({
    ...ring,
    labelX: roundCoordinate(cx - ring.boxWidth / 2),
    labelY: roundCoordinate(cy - ring.radius - ring.boxHeight / 2),
  }));

  // Build 60 horological minute track ticks around the bezel.
  const sectorBoundaryAngles = new Set(Array.from({ length: count }, (_, index) => roundCoordinate(index * sectorSpan)));
  const minuteTicks = Array.from({ length: DIAL.minuteTicks }, (_, index) => {
    const angle = (index * 360) / DIAL.minuteTicks;
    const isBoundary = [...sectorBoundaryAngles].some((boundary) => Math.abs(boundary - angle) < 0.6);
    const innerR = isBoundary ? DIAL.majorTickInner : DIAL.minuteTrackInner;
    const [x1, y1] = pointOnCircle({ cx, cy, radius: innerR, angle });
    const [x2, y2] = pointOnCircle({ cx, cy, radius: DIAL.minuteTrackOuter, angle });
    return { x1, y1, x2, y2, major: isBoundary };
  });

  // Build each metric's sector dots, guide hairline, tapered watch hand, and rim value pill.
  const radialSpan = DIAL.scaleMaxRadius - DIAL.hubRadius;
  const sectors = metrics.map((metric, index) => {
    const startAngle = index * sectorSpan;
    const angle = angles[index];
    const rTip = roundCoordinate(DIAL.hubRadius + valuePosition(metric.value, 0, scaleMax) * radialSpan);
    const hand = buildHandGeometry(cx, cy, angle, rTip);

    const dotSpan = sectorSpan * (1 - DIAL.sectorDotMargin * 2);
    const dotStart = startAngle + sectorSpan * DIAL.sectorDotMargin;
    const dotStep = dotSpan / (DIAL.sectorDots - 1);
    const centerDotIdx = Math.floor(DIAL.sectorDots / 2);

    const outerDots = Array.from({ length: DIAL.sectorDots }, (_, dotIdx) => {
      const dotAngle = dotStart + dotIdx * dotStep;
      const [x, y] = pointOnCircle({ cx, cy, radius: DIAL.outerDotRadius, angle: dotAngle });
      return { x, y, r: dotIdx === centerDotIdx ? DIAL.outerDotRadiusCenter : DIAL.outerDotRadiusSide };
    });

    const innerDots = Array.from({ length: DIAL.sectorDots }, (_, dotIdx) => {
      const dotAngle = dotStart + dotIdx * dotStep;
      const [x, y] = pointOnCircle({ cx, cy, radius: DIAL.innerDotRadius, angle: dotAngle });
      return { x, y, r: dotIdx === centerDotIdx ? DIAL.innerDotRadiusCenter : DIAL.innerDotRadiusSide };
    });

    const [guideX1, guideY1] = pointOnCircle({ cx, cy, radius: DIAL.hubRadius, angle });
    const [guideX2, guideY2] = pointOnCircle({ cx, cy, radius: DIAL.scaleMaxRadius, angle });

    const rim = rimPositions[index];
    const [tickX1, tickY1] = pointOnCircle({ cx, cy, radius: DIAL.outerRingRadius, angle });
    const [tickX2, tickY2] = pointOnCircle({ cx, cy, radius: DIAL.outerRingRadius + Math.max(4, rimGap - RIM.tickGap), angle });

    return {
      index,
      angle,
      rTip,
      hand,
      outerDots,
      innerDots,
      guide: { x1: guideX1, y1: guideY1, x2: guideX2, y2: guideY2 },
      rimTick: { x1: tickX1, y1: tickY1, x2: tickX2, y2: tickY2 },
      rimPill: {
        pill: rim.pill,
        x: roundCoordinate(cx + rim.left),
        y: roundCoordinate(cy + rim.top),
      },
    };
  });

  return {
    width,
    height,
    cx,
    cy,
    scaleRings,
    minuteTicks,
    sectors,
    callouts: [...placedLeft, ...placedRight],
  };
}

function CalloutBlock({ block, color }) {
  const theme = useTheme();
  const valueColor = accentShade(color, theme);
  const headerY = roundCoordinate(block.y + CALLOUT.barHeight + CALLOUT.barGap);
  const descY = roundCoordinate(headerY + block.headerHeight + CALLOUT.descGap);
  return (
    <g>
      <rect
        x={block.x}
        y={block.y}
        width={CALLOUT.barWidth}
        height={CALLOUT.barHeight}
        rx={CALLOUT.barHeight / 2}
        fill={color}
      />
      <TextLines
        textLines={block.labelText}
        x={block.x}
        y={headerY}
        anchor="start"
        textColor={theme.colors.strong}
      />
      <TextLines
        textLines={block.valueText}
        x={roundCoordinate(block.x + block.width)}
        y={headerY}
        anchor="end"
        textColor={valueColor}
      />
      {block.descriptionText ? (
        <TextLines
          textLines={block.descriptionText}
          x={block.x}
          y={descY}
          anchor="start"
          textColor={theme.colors.muted}
        />
      ) : null}
    </g>
  );
}

export function RadialClockBody({ layout, options = {} }) {
  const theme = useTheme();
  const accent = options.accent ?? theme.colors.accent;
  const count = layout.sectors.length;
  const colors =
    options.colors === "accent"
      ? rampColors(accent, count, { faintest: 0.56, deepest: 0, theme })
      : seriesColors(count, { palette: options.palette || theme.colors.palette, theme });
  const facetTarget = theme.mode === "dark" ? theme.colors.strong : theme.colors.surface;

  return (
    <g>
      <Surface x={0} y={0} width={layout.width} height={layout.height} fill={theme.colors.soft} border={false} finish="flat" />

      {/* Watch dial case and bezel */}
      <circle
        cx={layout.cx}
        cy={layout.cy}
        r={DIAL.outerRingRadius}
        fill={theme.colors.surface}
        stroke={theme.colors.line}
        strokeWidth={1.5}
      />
      <circle
        cx={layout.cx}
        cy={layout.cy}
        r={DIAL.bezelRadius}
        fill="none"
        stroke={theme.colors.edge}
        strokeWidth={1}
      />

      {/* 60-tick horological minute track */}
      <g>
        {layout.minuteTicks.map((tick, index) => (
          <line
            key={index}
            x1={tick.x1}
            y1={tick.y1}
            x2={tick.x2}
            y2={tick.y2}
            stroke={tick.major ? theme.colors.line : theme.colors.edge}
            strokeWidth={tick.major ? 1.5 : 1}
            strokeLinecap="round"
          />
        ))}
      </g>

      {/* Concentric quantitative scale rings */}
      <g>
        {layout.scaleRings.map((ring) => (
          <circle
            key={ring.value}
            cx={layout.cx}
            cy={layout.cy}
            r={ring.radius}
            fill="none"
            stroke={ring.isMax ? theme.colors.line : theme.colors.edge}
            strokeWidth={ring.isMax ? 1.25 : 1}
            strokeDasharray={ring.isMax ? undefined : "3 3"}
          />
        ))}
      </g>

      {/* Radial sector guide hairlines and color-coded inner & outer dot rings */}
      <g>
        {layout.sectors.map((sector) => {
          const color = colors[sector.index];
          return (
            <g key={sector.index}>
              <line
                x1={sector.guide.x1}
                y1={sector.guide.y1}
                x2={sector.guide.x2}
                y2={sector.guide.y2}
                stroke={theme.colors.edge}
                strokeWidth={0.75}
                strokeDasharray="2 3"
              />
              {sector.innerDots.map((dot, dotIdx) => (
                <circle key={`in-${dotIdx}`} cx={dot.x} cy={dot.y} r={dot.r} fill={color} />
              ))}
              {sector.outerDots.map((dot, dotIdx) => (
                <circle key={`out-${dotIdx}`} cx={dot.x} cy={dot.y} r={dot.r} fill={color} />
              ))}
            </g>
          );
        })}
      </g>

      {/* 12 o'clock meridian scale labels with surface knockouts */}
      <g>
        {layout.scaleRings.map((ring) => (
          <g key={`label-${ring.value}`}>
            <rect
              x={ring.labelX}
              y={ring.labelY}
              width={ring.boxWidth}
              height={ring.boxHeight}
              rx={4}
              fill={theme.colors.surface}
            />
            <text
              x={layout.cx}
              y={centeredBaseline(ring.labelY, { size: SCALE_LABEL.style.size, lineSpacing: ring.boxHeight })}
              textAnchor="middle"
              fontSize={SCALE_LABEL.style.size}
              fontWeight={FONT_WEIGHTS.regular}
              fill={theme.colors.muted}
            >
              {ring.text.lines[0]}
            </text>
          </g>
        ))}
      </g>

      {/* Tapered faceted horological clock hands */}
      <g>
        {layout.sectors.map((sector) => {
          const color = colors[sector.index];
          const litFacet = mixHex(color, facetTarget, HAND.facetShadeMix);
          if (sector.hand.zero) {
            return (
              <line
                key={`hand-${sector.index}`}
                x1={sector.hand.notch.x1}
                y1={sector.hand.notch.y1}
                x2={sector.hand.notch.x2}
                y2={sector.hand.notch.y2}
                stroke={color}
                strokeWidth={HAND.zeroNotchWidth}
                strokeLinecap="butt"
              />
            );
          }
          return (
            <g key={`hand-${sector.index}`}>
              <polygon points={sector.hand.leftFacet} fill={color} />
              <polygon points={sector.hand.rightFacet} fill={litFacet} />
            </g>
          );
        })}
      </g>

      {/* Central zero-datum bezel and pinion hub */}
      <g>
        <circle
          cx={layout.cx}
          cy={layout.cy}
          r={DIAL.hubRadius}
          fill={theme.colors.surface}
          stroke={theme.colors.line}
          strokeWidth={1.5}
        />
        <circle
          cx={layout.cx}
          cy={layout.cy}
          r={DIAL.hubInnerRadius}
          fill={theme.colors.soft}
          stroke={theme.colors.edge}
          strokeWidth={1}
        />
        <circle cx={layout.cx} cy={layout.cy} r={DIAL.hubPinionRadius} fill={theme.colors.strong} />
        <circle cx={layout.cx} cy={layout.cy} r={DIAL.hubJewelRadius} fill={theme.colors.surface} />
      </g>

      {/* Outer rim value pills and radial ticks */}
      <g>
        {layout.sectors.map((sector) => {
          const color = colors[sector.index];
          return (
            <g key={`rim-${sector.index}`}>
              <line
                x1={sector.rimTick.x1}
                y1={sector.rimTick.y1}
                x2={sector.rimTick.x2}
                y2={sector.rimTick.y2}
                stroke={color}
                strokeWidth={1.5}
                strokeLinecap="round"
              />
              <Pill pill={sector.rimPill.pill} x={sector.rimPill.x} y={sector.rimPill.y} color={color} />
            </g>
          );
        })}
      </g>

      {/* Flanking left and right callout blocks */}
      <g>
        {layout.callouts.map((block) => (
          <CalloutBlock key={block.index} block={block} color={colors[block.index]} />
        ))}
      </g>
    </g>
  );
}

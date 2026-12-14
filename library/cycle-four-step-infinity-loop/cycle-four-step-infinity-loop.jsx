import React from "react";
import {
  Badge,
  Icon,
  Surface,
  TextLines,
  TitleBlock,
  TYPE_SCALE,
  accentPaint,
  badgeDimensions,
  evenCeil,
  measureBadgeLabel,
  mixHex,
  offsetBand,
  rampColors,
  roundCoordinate,
  scopedId,
  seriesColors,
  styleGeometry,
  styleText,
  textOn,
  useTheme,
  wrapLines,
  wrapTitleBlock,
} from "svgdiagram-ai/kit";

// Parametric lemniscate geometry and ribbon dimensions for the four-step infinity loop.
const LOOP = Object.freeze({
  rx: 268,
  ry: 294,
  bandHalfWidth: 26,
  samples: 36,
  hubRadius: 36,
  hubHalo: 6,
  hubIconSize: 28,
  ribbonIconSize: 24,
  arrowHalfWidth: 6,
  arrowHeadLength: 9,
  topPad: 12,
  cardsGap: 28,
});

// Measured dimensions for the four aligned stage cards below the infinity loop.
const CARD = Object.freeze({
  padX: 16,
  padY: 14,
  gap: 14,
  headerGap: 10,
  titleGap: 10,
  textWidth: 168,
});

// Point on the Bernoulli lemniscate centered at (cx, cy).
function lemniscatePoint(cx, cy, t) {
  const s = Math.sin(t);
  const c = Math.cos(t);
  const denom = 1 + s * s;
  return [cx + (LOOP.rx * c) / denom, cy + (LOOP.ry * s * c) / denom];
}

// Samples a quadrant of the lemniscate in continuous figure-8 traversal order (t decreasing from tStart to tEnd).
function sampleQuadrant(cx, cy, tStart, tEnd, count) {
  return Array.from({ length: count + 1 }, (_, index) => {
    const t = tStart + ((tEnd - tStart) * index) / count;
    return lemniscatePoint(cx, cy, t);
  });
}

function polygonPath(points) {
  return (
    points
      .map(([x, y], index) => `${index === 0 ? "M" : "L"}${roundCoordinate(x)} ${roundCoordinate(y)}`)
      .join("") + "Z"
  );
}

function polylinePath(points) {
  return points
    .map(([x, y], index) => `${index === 0 ? "M" : "L"}${roundCoordinate(x)} ${roundCoordinate(y)}`)
    .join("");
}

// Builds a smooth centerline flow arrow (shaft + crisp V arrowhead) riding inside one quadrant ribbon.
function quadrantArrowGeometry(cx, cy, tFrom, tTo) {
  const shaftSamples = sampleQuadrant(cx, cy, tFrom, tTo, 14);
  const tip = shaftSamples[shaftSamples.length - 1];
  const prev = shaftSamples[shaftSamples.length - 2];
  const dx = tip[0] - prev[0];
  const dy = tip[1] - prev[1];
  const len = Math.hypot(dx, dy);
  const ux = dx / len;
  const uy = dy / len;
  const nx = -uy;
  const ny = ux;

  const base = [tip[0] - ux * LOOP.arrowHeadLength, tip[1] - uy * LOOP.arrowHeadLength];
  const wingA = [base[0] + nx * LOOP.arrowHalfWidth, base[1] + ny * LOOP.arrowHalfWidth];
  const wingB = [base[0] - nx * LOOP.arrowHalfWidth, base[1] - ny * LOOP.arrowHalfWidth];

  return {
    shaftPath: polylinePath(shaftSamples),
    headPath: `M${roundCoordinate(wingA[0])} ${roundCoordinate(wingA[1])}L${roundCoordinate(tip[0])} ${roundCoordinate(tip[1])}L${roundCoordinate(wingB[0])} ${roundCoordinate(wingB[1])}`,
  };
}

export function layout(parameters, measureText, options = {}) {
  const geometry = styleGeometry(options);
  const textStyle = styleText(options);
  const spacing = geometry.spacing ?? 1;
  const scale = Math.min(1.16, geometry.textScale);

  const shoulderBadgeSize = badgeDimensions("lg").badgeSize;
  const cardBadgeSize = badgeDimensions("sm").badgeSize;

  // True continuous figure-8 traversal:
  // 01: Top-Left (π -> π/2), 02: Bottom-Right (π/2 -> 0), 03: Top-Right (2π -> 3π/2), 04: Bottom-Left (3π/2 -> π).
  const quadrantSpecs = [
    { tStart: Math.PI, tEnd: Math.PI / 2, tShoulder: Math.PI * 0.89, tIcon: Math.PI * 0.74, tArrowStart: Math.PI * 0.67, tArrowEnd: Math.PI * 0.59 },
    { tStart: Math.PI / 2, tEnd: 0, tShoulder: Math.PI * 0.11, tIcon: Math.PI * 0.26, tArrowStart: Math.PI * 0.41, tArrowEnd: Math.PI * 0.33 },
    { tStart: Math.PI * 2, tEnd: Math.PI * 1.5, tShoulder: Math.PI * 1.89, tIcon: Math.PI * 1.74, tArrowStart: Math.PI * 1.67, tArrowEnd: Math.PI * 1.59 },
    { tStart: Math.PI * 1.5, tEnd: Math.PI, tShoulder: Math.PI * 1.11, tIcon: Math.PI * 1.26, tArrowStart: Math.PI * 1.41, tArrowEnd: Math.PI * 1.33 },
  ];

  const cardGap = CARD.gap + spacing * 2;
  const measuredStages = parameters.stages.map((stage, index) => {
    const code = String(index + 1).padStart(2, "0");
    const shoulderLabel = measureBadgeLabel(code, { size: "lg", measureText });
    const numberLines = wrapLines(code, {
      style: { ...TYPE_SCALE.title, size: Math.round(16 * scale), lineSpacing: Math.round(20 * scale) },
      maxWidth: 48,
      measureText,
    });
    const text = wrapTitleBlock(
      { title: stage.title, description: stage.description },
      {
        maxWidth: Math.round(CARD.textWidth * scale),
        wordCap: Infinity,
        measureText,
        style: {
          title: textStyle.title,
          description: TYPE_SCALE.small,
          gap: 4,
        },
      },
    );
    const headerHeight = Math.max(cardBadgeSize, numberLines.height);
    return {
      ...stage,
      code,
      spec: quadrantSpecs[index],
      shoulderLabel,
      numberLines,
      text,
      headerHeight,
      minCardWidth: evenCeil(Math.max(text.width, cardBadgeSize + CARD.headerGap + numberLines.width) + CARD.padX * 2),
      minCardHeight: evenCeil(CARD.padY * 2 + headerHeight + CARD.titleGap + text.height),
    };
  });

  const cardWidth = Math.max(...measuredStages.map((stage) => stage.minCardWidth));
  const cardHeight = Math.max(...measuredStages.map((stage) => stage.minCardHeight));
  const cardsRowWidth = cardWidth * 4 + cardGap * 3;

  const loopPeakY = LOOP.ry * (Math.SQRT2 / 4);
  const loopHalfWidth = LOOP.rx + LOOP.bandHalfWidth + shoulderBadgeSize * 0.25;
  const loopHalfHeight = loopPeakY + LOOP.bandHalfWidth + 4;

  const width = evenCeil(Math.max(cardsRowWidth, loopHalfWidth * 2) + 8);
  const cx = roundCoordinate(width / 2);
  const cy = roundCoordinate(LOOP.topPad + loopHalfHeight);

  const cardsTop = roundCoordinate(cy + loopHalfHeight + LOOP.cardsGap + spacing * 4);
  const cardsStartX = roundCoordinate((width - cardsRowWidth) / 2);
  const height = evenCeil(cardsTop + cardHeight + 4);

  const stages = measuredStages.map((stage, index) => {
    const { tStart, tEnd, tShoulder, tIcon, tArrowStart, tArrowEnd } = stage.spec;
    const centerline = sampleQuadrant(cx, cy, tStart, tEnd, LOOP.samples);
    const band = offsetBand(centerline, LOOP.bandHalfWidth);
    const ribbonPath = polygonPath(band.points);
    const highlightPath = polylinePath(
      offsetBand(centerline, LOOP.bandHalfWidth - 5).left.slice(2, -2),
    );

    const [sx, sy] = lemniscatePoint(cx, cy, tShoulder);
    const [ix, iy] = lemniscatePoint(cx, cy, tIcon);
    const arrow = quadrantArrowGeometry(cx, cy, tArrowStart, tArrowEnd);

    const cardX = roundCoordinate(cardsStartX + index * (cardWidth + cardGap));
    const cardY = cardsTop;

    return {
      ...stage,
      ribbonPath,
      highlightPath,
      gradientCoords: {
        x1: roundCoordinate(centerline[0][0]),
        y1: roundCoordinate(centerline[0][1]),
        x2: roundCoordinate(centerline[centerline.length - 1][0]),
        y2: roundCoordinate(centerline[centerline.length - 1][1]),
      },
      shoulderX: roundCoordinate(sx - shoulderBadgeSize / 2),
      shoulderY: roundCoordinate(sy - shoulderBadgeSize / 2),
      iconX: roundCoordinate(ix - LOOP.ribbonIconSize / 2),
      iconY: roundCoordinate(iy - LOOP.ribbonIconSize / 2),
      arrow,
      cardX,
      cardY,
      cardWidth,
      cardHeight,
    };
  });

  return {
    cx,
    cy,
    width,
    height,
    cardBadgeSize,
    stages,
  };
}

export function Body({ layout: measured, parameters, options = {} }) {
  const theme = useTheme();
  const accent = options.accent ?? theme.colors.accent;
  const usePalette = (options.colors ?? "palette") === "palette";
  const stageColors = usePalette
    ? seriesColors(4, { palette: options.palette || theme.colors.palette, theme })
    : rampColors(accent, 4, { faintest: 0.36, deepest: 0, theme });

  const hubFill =
    theme.mode === "dark"
      ? mixHex(theme.colors.surface, accent, 0.25)
      : mixHex(theme.colors.strong, accent, 0.22);
  const hubInk = textOn(hubFill);

  return (
    <g>
      <defs>
        {measured.stages.map((stage, index) => {
          const base = stageColors[index];
          const light = mixHex(base, theme.colors.surface, 0.12);
          const deep = mixHex(base, theme.colors.strong, 0.1);
          const gradId = scopedId("infinity-quad", [index, base, theme.mode]);
          return (
            <linearGradient
              key={gradId}
              id={gradId}
              gradientUnits="userSpaceOnUse"
              x1={stage.gradientCoords.x1}
              y1={stage.gradientCoords.y1}
              x2={stage.gradientCoords.x2}
              y2={stage.gradientCoords.y2}
            >
              <stop offset="0%" stopColor={light} />
              <stop offset="60%" stopColor={base} />
              <stop offset="100%" stopColor={deep} />
            </linearGradient>
          );
        })}
      </defs>

      <g className="diagram-infinity-ribbon">
        {measured.stages.map((stage, index) => {
          const base = stageColors[index];
          const ink = textOn(base);
          const gradId = scopedId("infinity-quad", [index, base, theme.mode]);
          const highlightStroke = mixHex(base, theme.colors.surface, 0.42);
          return (
            <g key={stage.code}>
              <path d={stage.ribbonPath} fill={`url(#${gradId})`} />
              <path
                d={stage.highlightPath}
                fill="none"
                stroke={highlightStroke}
                strokeWidth={1.25}
                strokeLinecap="round"
                strokeOpacity={0.55}
              />
              <Icon
                icon={stage.icon}
                x={stage.iconX}
                y={stage.iconY}
                size={LOOP.ribbonIconSize}
                color={ink}
              />
              <path
                d={stage.arrow.shaftPath}
                fill="none"
                stroke={ink}
                strokeWidth={2}
                strokeLinecap="round"
                strokeOpacity={0.9}
              />
              <path
                d={stage.arrow.headPath}
                fill="none"
                stroke={ink}
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeOpacity={0.9}
              />
            </g>
          );
        })}

        {measured.stages.map((stage, index) => (
          <Badge
            key={`num-${stage.code}`}
            label={stage.shoulderLabel}
            size="lg"
            radius="full"
            shell
            variant="tint"
            borderStyle="strong"
            color={stageColors[index]}
            x={stage.shoulderX}
            y={stage.shoulderY}
          />
        ))}
      </g>

      <g className="diagram-infinity-hub">
        <circle
          cx={measured.cx}
          cy={measured.cy}
          r={LOOP.hubRadius + LOOP.hubHalo}
          fill={theme.colors.surface}
        />
        <circle
          cx={measured.cx}
          cy={measured.cy}
          r={LOOP.hubRadius}
          fill={hubFill}
          stroke={theme.colors.edge}
          strokeWidth={1.5}
        />
        <Icon
          icon={parameters.hub.icon}
          x={roundCoordinate(measured.cx - LOOP.hubIconSize / 2)}
          y={roundCoordinate(measured.cy - LOOP.hubIconSize / 2)}
          size={LOOP.hubIconSize}
          color={hubInk}
        />
      </g>

      <g className="diagram-infinity-cards">
        {measured.stages.map((stage, index) => {
          const base = stageColors[index];
          const numColor = accentPaint(base, "tint", theme).text;
          const badgeX = roundCoordinate(stage.cardX + CARD.padX);
          const badgeY = roundCoordinate(stage.cardY + CARD.padY + (stage.headerHeight - measured.cardBadgeSize) / 2);
          const numX = roundCoordinate(badgeX + measured.cardBadgeSize + CARD.headerGap);
          const numY = roundCoordinate(stage.cardY + CARD.padY + (stage.headerHeight - stage.numberLines.height) / 2);
          const titleY = roundCoordinate(stage.cardY + CARD.padY + stage.headerHeight + CARD.titleGap);
          return (
            <g key={`card-${stage.code}`}>
              <Surface
                x={stage.cardX}
                y={stage.cardY}
                width={stage.cardWidth}
                height={stage.cardHeight}
                fill={theme.colors.surface}
                border={theme.colors.edge}
              />
              <Badge
                icon={stage.icon}
                size="sm"
                radius="full"
                shell={false}
                variant="solid"
                borderStyle="none"
                color={base}
                x={badgeX}
                y={badgeY}
              />
              <TextLines
                textLines={stage.numberLines}
                x={numX}
                y={numY}
                anchor="start"
                textColor={numColor}
              />
              <TitleBlock
                titleBlock={stage.text}
                x={badgeX}
                y={titleY}
                anchor="start"
              />
            </g>
          );
        })}
      </g>
    </g>
  );
}

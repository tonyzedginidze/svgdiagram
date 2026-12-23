import React from "react";
import {
  Badge,
  Connector,
  Icon,
  Marker,
  Surface,
  TextLines,
  TitleBlock,
  TYPE_SCALE,
  accentPaint,
  badgeDimensions,
  evenCeil,
  markerExtent,
  mixHex,
  pointOnCircle,
  rampColors,
  readableInk,
  roundCoordinate,
  seriesColors,
  styleGeometry,
  styleText,
  textOn,
  useTheme,
  wrapLines,
  wrapTitleBlock,
} from "svgdiagram-ai/kit";

// Geometric constants for the four-circle symmetric Venn rosette.
const VENN = Object.freeze({
  radius: 122,
  offset: 56,
  iconSize: 24,
  iconInset: 34,
  pairRadius: 82,
  leaderGutter: 34,
  noteGap: 16,
  topPad: 10,
});

// Measured dimensions for the four quadrant callout cards.
const CARD = Object.freeze({
  padX: 14,
  padY: 12,
  badgeGap: 10,
  rowGap: 28,
  textWidth: 192,
});

export function layout(parameters, measureText, options = {}, label) {
  const geometry = styleGeometry(options);
  const textStyle = styleText(options);
  const spacing = geometry.spacing ?? 1;
  const scale = Math.min(1.14, geometry.textScale);

  const cardBadgeSize = badgeDimensions("sm").badgeSize;
  const leaderGutter = VENN.leaderGutter + spacing * 4;
  const rowGap = CARD.rowGap + spacing * 4;

  // Set order: 0 = North (upper-right card), 1 = East (lower-right card), 2 = South (lower-left card), 3 = West (upper-left card).
  const setDirs = [
    { dx: 0, dy: -1, side: "right", slot: 0, anchorAngle: 42 },
    { dx: 1, dy: 0, side: "right", slot: 1, anchorAngle: 120 },
    { dx: 0, dy: 1, side: "left", slot: 1, anchorAngle: 222 },
    { dx: -1, dy: 0, side: "left", slot: 0, anchorAngle: 300 },
  ];

  const measuredSets = parameters.sets.map((set, index) => {
    const text = wrapTitleBlock(
      { title: set.name, description: set.description },
      {
        maxWidth: Math.round(CARD.textWidth * scale),
        wordCap: Infinity,
        measureText,
        style: {
          title: textStyle.title,
          description: TYPE_SCALE.small,
          gap: 3,
        },
      },
    );
    return {
      ...set,
      dir: setDirs[index],
      text,
      cardWidth: evenCeil(text.width + CARD.padX * 2 + cardBadgeSize + CARD.badgeGap),
      cardHeight: evenCeil(text.height + CARD.padY * 2),
    };
  });

  const cardWidth = Math.max(...measuredSets.map((s) => s.cardWidth));
  for (const s of measuredSets) s.cardWidth = cardWidth;

  const pairStyle = {
    ...TYPE_SCALE.smallStrong,
    size: Math.round(11 * Math.min(1.1, scale)),
    lineSpacing: Math.round(14 * Math.min(1.1, scale)),
  };
  const pairSpecs = [
    { key: "ab", text: parameters.ab, dx: 1, dy: -1 },
    { key: "bc", text: parameters.bc, dx: 1, dy: 1 },
    { key: "cd", text: parameters.cd, dx: -1, dy: 1 },
    { key: "ad", text: parameters.ad, dx: -1, dy: -1 },
  ].map((pair) => ({
    ...pair,
    lines: wrapLines(pair.text, {
      style: pairStyle,
      maxWidth: 62,
      wordCap: Infinity,
      measureText,
    }),
  }));

  const centerLines = wrapLines(parameters.center, {
    style: {
      ...TYPE_SCALE.bodyStrong,
      size: Math.round(14 * Math.min(1.12, scale)),
      lineSpacing: Math.round(18 * Math.min(1.12, scale)),
    },
    maxWidth: 96,
    wordCap: Infinity,
    measureText,
  });

  const note = wrapLines(label("Schematic areas"), {
    style: TYPE_SCALE.small,
    maxWidth: 200,
    measureText,
  });

  const centerReach = Math.hypot(centerLines.width / 2, centerLines.height / 2);
  const baseClearance = VENN.radius - VENN.offset;
  const centerScale = (centerReach + 8) / baseClearance;
  const pairScale = Math.max(...pairSpecs.map(({ lines }) =>
    (Math.hypot(lines.width / 2, lines.height / 2) + 8) / (VENN.radius - Math.hypot(VENN.pairRadius - VENN.offset, VENN.pairRadius))));
  const rosetteScale = Math.max(1, centerScale, pairScale);
  const radius = roundCoordinate(VENN.radius * rosetteScale);
  const offset = roundCoordinate(VENN.offset * rosetteScale);
  const pairRadius = roundCoordinate(VENN.pairRadius * rosetteScale);
  const rosetteExtent = radius + offset;
  const rightStackHeight = measuredSets[0].cardHeight + measuredSets[1].cardHeight + rowGap;
  const leftStackHeight = measuredSets[3].cardHeight + measuredSets[2].cardHeight + rowGap;
  const mainHeight = Math.max(rosetteExtent * 2 + VENN.topPad * 2, rightStackHeight + 24, leftStackHeight + 24);

  const cx = evenCeil(cardWidth + leaderGutter + rosetteExtent + 4);
  const cy = roundCoordinate(mainHeight / 2);
  const width = evenCeil(cx + rosetteExtent + leaderGutter + cardWidth + 4);
  const noteY = roundCoordinate(mainHeight + VENN.noteGap);
  const height = evenCeil(noteY + note.height + 6);

  const leftCardX = 4;
  const rightCardX = roundCoordinate(cx + rosetteExtent + leaderGutter);

  const rightTopY = roundCoordinate((mainHeight - rightStackHeight) / 2);
  const rightBotY = roundCoordinate(rightTopY + measuredSets[0].cardHeight + rowGap);
  const leftTopY = roundCoordinate((mainHeight - leftStackHeight) / 2);
  const leftBotY = roundCoordinate(leftTopY + measuredSets[3].cardHeight + rowGap);

  const sets = measuredSets.map((set) => {
    const circleCx = roundCoordinate(cx + set.dir.dx * offset);
    const circleCy = roundCoordinate(cy + set.dir.dy * offset);
    const iconCenter = [
      roundCoordinate(cx + set.dir.dx * (rosetteExtent - VENN.iconInset)),
      roundCoordinate(cy + set.dir.dy * (rosetteExtent - VENN.iconInset)),
    ];
    const [anchorX, anchorY] = pointOnCircle({
      cx: circleCx,
      cy: circleCy,
      radius,
      angle: set.dir.anchorAngle,
    });
    const isRight = set.dir.side === "right";
    const cardX = isRight ? rightCardX : leftCardX;
    const cardY = isRight
      ? set.dir.slot === 0
        ? rightTopY
        : rightBotY
      : set.dir.slot === 0
        ? leftTopY
        : leftBotY;
    const cardMidY = roundCoordinate(cardY + set.cardHeight / 2);
    const elbowX = roundCoordinate(cx + (isRight ? rosetteExtent + leaderGutter * 0.45 : -(rosetteExtent + leaderGutter * 0.45)));
    const cardEdgeX = roundCoordinate(isRight ? cardX - 6 : cardX + cardWidth + 6);

    return {
      ...set,
      circleCx,
      circleCy,
      iconX: roundCoordinate(iconCenter[0] - VENN.iconSize / 2),
      iconY: roundCoordinate(iconCenter[1] - VENN.iconSize / 2),
      anchorX,
      anchorY,
      elbowX,
      cardEdgeX,
      cardMidY,
      cardX,
      cardY,
      isRight,
    };
  });

  const pairs = pairSpecs.map((pair) => {
    const px = roundCoordinate(cx + pair.dx * pairRadius);
    const py = roundCoordinate(cy + pair.dy * pairRadius - pair.lines.height / 2);
    return { ...pair, x: px, y: py };
  });

  return {
    cx,
    cy,
    width,
    height,
    radius,
    cardBadgeSize,
    centerLines,
    note,
    noteY,
    sets,
    pairs,
  };
}

export function Body({ layout: measured, options = {} }) {
  const theme = useTheme();
  const accent = options.accent ?? theme.colors.accent;
  const usePalette = (options.colors ?? "palette") === "palette";
  const outlineColors = usePalette
    ? seriesColors(4, { palette: options.palette || theme.colors.palette, theme })
    : rampColors(accent, 4, { faintest: 0.36, deepest: 0, theme });

  // Single-accent translucent fills deepen smoothly at every overlap without muddying into gray/brown.
  const fillOpacity = theme.mode === "dark" ? 0.18 : 0.13;
  const pairFillApprox = mixHex(theme.colors.surface, accent, theme.mode === "dark" ? 0.32 : 0.24);
  const centerFillApprox = mixHex(theme.colors.surface, accent, theme.mode === "dark" ? 0.54 : 0.44);
  const pairTextColor = readableInk(theme.colors.strong, textOn(pairFillApprox), pairFillApprox);
  const centerTextColor = readableInk(theme.colors.strong, textOn(centerFillApprox), centerFillApprox);
  const solidClear = markerExtent("sm", "solid");

  return (
    <g>
      <g className="diagram-venn-rosette-fills">
        {measured.sets.map((set, index) => (
          <circle
            key={`fill-${index}`}
            cx={set.circleCx}
            cy={set.circleCy}
            r={measured.radius}
            fill={accent}
            fillOpacity={fillOpacity}
          />
        ))}
      </g>

      <g className="diagram-venn-rosette-outlines">
        {measured.sets.map((set, index) => (
          <g key={`ring-${index}`}>
            <circle
              cx={set.circleCx}
              cy={set.circleCy}
              r={measured.radius}
              fill="none"
              stroke={theme.colors.surface}
              strokeWidth={3.5}
              strokeOpacity={0.7}
            />
            <circle
              cx={set.circleCx}
              cy={set.circleCy}
              r={measured.radius}
              fill="none"
              stroke={outlineColors[index]}
              strokeWidth={2}
            />
            <Icon
              icon={set.icon}
              x={set.iconX}
              y={set.iconY}
              size={VENN.iconSize}
              color={accentPaint(outlineColors[index], "tint", theme).icon}
            />
          </g>
        ))}
      </g>

      <g className="diagram-venn-rosette-labels">
        {measured.pairs.map((pair) => (
          <TextLines
            key={pair.key}
            textLines={pair.lines}
            x={pair.x}
            y={pair.y}
            anchor="middle"
            textColor={pairTextColor}
          />
        ))}
        <TextLines
          textLines={measured.centerLines}
          x={measured.cx}
          y={roundCoordinate(measured.cy - measured.centerLines.height / 2)}
          anchor="middle"
          textColor={centerTextColor}
        />
      </g>

      <g className="diagram-venn-rosette-callouts">
        {measured.sets.map((set, index) => {
          const strokeColor = outlineColors[index];
          const startX = roundCoordinate(set.anchorX + (set.isRight ? solidClear : -solidClear));
          const badgeX = roundCoordinate(set.cardX + CARD.padX);
          const badgeY = roundCoordinate(set.cardY + CARD.padY);
          const textX = roundCoordinate(badgeX + measured.cardBadgeSize + CARD.badgeGap);
          const textY = roundCoordinate(set.cardY + CARD.padY);

          return (
            <g key={`card-${index}`}>
              <Connector
                x1={startX}
                y1={set.anchorY}
                x2={set.elbowX}
                y2={set.anchorY}
                color={theme.colors.line}
                lineWidth={1.5}
              />
              {set.anchorY !== set.cardMidY ? (
                <Connector
                  x1={set.elbowX}
                  y1={set.anchorY}
                  x2={set.elbowX}
                  y2={set.cardMidY}
                  color={theme.colors.line}
                  lineWidth={1.5}
                />
              ) : null}
              <Connector
                x1={set.elbowX}
                y1={set.cardMidY}
                x2={set.cardEdgeX}
                y2={set.cardMidY}
                color={theme.colors.line}
                lineWidth={1.5}
              />
              <Marker
                x={set.anchorX}
                y={set.anchorY}
                size="sm"
                kind="solid"
                color={strokeColor}
              />
              <Surface
                x={set.cardX}
                y={set.cardY}
                width={set.cardWidth}
                height={set.cardHeight}
                fill={theme.colors.surface}
                border={theme.colors.edge}
              />
              <Badge
                icon={set.icon}
                size="sm"
                radius="full"
                shell={false}
                variant="solid"
                borderStyle="none"
                color={strokeColor}
                x={badgeX}
                y={badgeY}
              />
              <TitleBlock
                titleBlock={set.text}
                x={textX}
                y={textY}
                anchor="start"
              />
            </g>
          );
        })}
      </g>

      <TextLines
        textLines={measured.note}
        x={measured.cx}
        y={measured.noteY}
        anchor="middle"
        textColor={theme.colors.muted}
      />
    </g>
  );
}

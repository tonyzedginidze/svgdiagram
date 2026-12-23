import React from "react";
import {
  Badge,
  Connector,
  Marker,
  Surface,
  TextLines,
  TitleBlock,
  TYPE_SCALE,
  badgeDimensions,
  evenCeil,
  markerExtent,
  measureBadgeLabel,
  mixHex,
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

// Geometric constants for the bottom-tangent stacked concentric circles.
const STACK = Object.freeze({
  coreRadius: 46,
  stepRadius: 25,
  topPad: 10,
  bottomPad: 22,
  noteGap: 14,
  leaderGutter: 44,
  laneStep: 10,
  markerInset: 10,
  shadowRxRatio: 0.56,
  shadowRy: 6,
});

// Measured dimensions for the bilateral callout cards.
const CARD = Object.freeze({
  padX: 14,
  padY: 12,
  badgeGap: 9,
  rowGap: 14,
  textWidth: 196,
});

export function layout(parameters, measureText, options = {}, label) {
  const geometry = styleGeometry(options);
  const textStyle = styleText(options);
  const spacing = geometry.spacing ?? 1;
  const scale = Math.min(1.14, geometry.textScale);

  const count = parameters.layers.length;
  const cardBadgeSize = badgeDimensions("xs").badgeSize;
  const rowGap = CARD.rowGap + spacing * 3;
  const leaderGutter = STACK.leaderGutter + spacing * 4;

  const measuredLayers = parameters.layers.map((layer, index) => {
    const code = String(index + 1).padStart(2, "0");
    const isCore = index === count - 1;
    const ringLabel = wrapLines(layer.title, {
      style: {
        ...TYPE_SCALE.smallStrong,
        size: Math.round(12 * Math.min(1.12, scale)),
        lineSpacing: Math.round(15 * Math.min(1.12, scale)),
      },
      maxWidth: isCore ? 72 : 126,
      wordCap: Infinity,
      measureText,
    });
    const cardBadge = measureBadgeLabel(code, { size: "xs", measureText });
    const cardText = wrapTitleBlock(
      { title: layer.title, description: layer.description },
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
      ...layer,
      code,
      isCore,
      ringLabel,
      cardBadge,
      cardText,
      cardWidth: evenCeil(cardText.width + CARD.padX * 2 + cardBadgeSize + CARD.badgeGap),
      cardHeight: evenCeil(cardText.height + CARD.padY * 2),
    };
  });

  // Ensure the core disc comfortably holds its label and each upper crescent band holds its ring title.
  const coreLabel = measuredLayers[count - 1].ringLabel;
  const coreRadius = evenCeil(
    Math.max(STACK.coreRadius, Math.hypot(coreLabel.width / 2, coreLabel.height / 2) + 14),
  );
  const maxBandLabelHeight = Math.max(...measuredLayers.slice(0, -1).map((l) => l.ringLabel.height));
  const stepRadius = evenCeil(Math.max(STACK.stepRadius, Math.ceil((maxBandLabelHeight + 14) / 2)));

  // Radii from outermost (index 0) to innermost (index count - 1).
  const radii = measuredLayers.map((_, index) => coreRadius + (count - 1 - index) * stepRadius);
  const outerRadius = radii[0];
  const circleDiameter = outerRadius * 2;

  const cardWidth = Math.max(...measuredLayers.map((l) => l.cardWidth));
  for (const l of measuredLayers) l.cardWidth = cardWidth;

  // Split outer half to the right column (top-to-bottom), inner half to the left column (top-to-bottom).
  const rightCount = Math.ceil(count / 2);
  const rightItems = measuredLayers.slice(0, rightCount);
  const leftItems = measuredLayers.slice(rightCount);

  const stackHeight = (items) =>
    items.reduce((sum, item) => sum + item.cardHeight, 0) + Math.max(0, items.length - 1) * rowGap;
  const rightStackHeight = stackHeight(rightItems);
  const leftStackHeight = stackHeight(leftItems);
  const mainHeight = Math.max(circleDiameter + STACK.topPad + STACK.bottomPad, rightStackHeight + 16, leftStackHeight + 16);

  const note = wrapLines(label("Schematic areas"), {
    style: TYPE_SCALE.small,
    maxWidth: 200,
    measureText,
  });

  const cx = evenCeil(cardWidth + leaderGutter + outerRadius + 4);
  const width = evenCeil(cx + outerRadius + leaderGutter + cardWidth + 4);
  const bottomY = roundCoordinate((mainHeight - circleDiameter) / 2 + circleDiameter);
  const noteY = roundCoordinate(Math.max(mainHeight, bottomY + STACK.shadowRy + 6) + STACK.noteGap);
  const height = evenCeil(noteY + note.height + 6);

  const leftCardX = 4;
  const rightCardX = roundCoordinate(cx + outerRadius + leaderGutter);

  // Place cards vertically centered in each column.
  const placeColumn = (items, colX, side) => {
    let cursorY = roundCoordinate((mainHeight - stackHeight(items)) / 2);
    return items.map((item) => {
      const cardY = roundCoordinate(cursorY);
      cursorY += item.cardHeight + rowGap;
      return { item, cardX: colX, cardY, side };
    });
  };

  const placedRight = placeColumn(rightItems, rightCardX, "right").map((entry, laneIndex, arr) => ({
    ...entry,
    // Right leaders drop downward: bottommost right item turns first (innermost) so no two tracks cross or share a run.
    laneRank: arr.length - 1 - laneIndex,
  }));
  const placedLeft = placeColumn(leftItems, leftCardX, "left").map((entry, laneIndex) => ({
    ...entry,
    // Left leaders rise upward: topmost left item turns first (innermost) so no two tracks cross or share a run.
    laneRank: laneIndex,
  }));
  const cardPlacementByCode = new Map([...placedRight, ...placedLeft].map((entry) => [entry.item.code, entry]));

  const layers = measuredLayers.map((layer, index) => {
    const r = radii[index];
    const cy = roundCoordinate(bottomY - r);
    const nextR = index < count - 1 ? radii[index + 1] : 0;
    const bandTop = bottomY - 2 * r;
    const bandBottom = index < count - 1 ? bottomY - 2 * nextR : bottomY;
    const labelCenterY = roundCoordinate((bandTop + bandBottom) / 2);
    const labelY = roundCoordinate(labelCenterY - layer.ringLabel.height / 2);

    const placement = cardPlacementByCode.get(layer.code);
    const isRight = placement.side === "right";
    const cardMidY = roundCoordinate(placement.cardY + layer.cardHeight / 2);

    // Anchor marker strictly inside ring i's own exposed crescent band, clear of the centered ring title.
    const anchorY = labelCenterY;
    const dyFromCenter = anchorY - cy;
    const chordHalfWidth = Math.sqrt(Math.max(0, r * r - dyFromCenter * dyFromCenter));
    const markerOffset = Math.max(layer.ringLabel.width / 2 + 16, chordHalfWidth - STACK.markerInset);
    const clampedOffset = Math.min(chordHalfWidth - 6, markerOffset);
    const anchorX = roundCoordinate(cx + (isRight ? clampedOffset : -clampedOffset));

    const laneOffset = 12 + placement.laneRank * STACK.laneStep;
    const elbowX = roundCoordinate(cx + (isRight ? outerRadius + laneOffset : -(outerRadius + laneOffset)));
    const cardEdgeX = roundCoordinate(isRight ? placement.cardX - 6 : placement.cardX + cardWidth + 6);

    return {
      ...layer,
      r,
      cy,
      labelY,
      side: placement.side,
      cardX: placement.cardX,
      cardY: placement.cardY,
      anchorX,
      anchorY,
      leaderPoints: [
        [anchorX, anchorY],
        [elbowX, anchorY],
        [elbowX, cardMidY],
        [cardEdgeX, cardMidY],
      ],
    };
  });

  return {
    cx,
    bottomY,
    outerRadius,
    width,
    height,
    cardBadgeSize,
    note,
    noteY,
    layers,
  };
}

export function Body({ layout: measured, options = {} }) {
  const theme = useTheme();
  const count = measured.layers.length;
  const accent = options.accent ?? theme.colors.accent;
  const usePalette = (options.colors ?? "palette") === "palette";
  const layerColors = usePalette
    ? seriesColors(count, { palette: options.palette || theme.colors.palette, theme })
    : rampColors(accent, count, { faintest: 0.46, deepest: 0, theme });

  const solidClear = markerExtent("sm", "solid");
  const shadowFill = theme.mode === "dark" ? theme.colors.surface : theme.colors.strong;

  return (
    <g>
      <defs>
        {measured.layers.map((layer, index) => {
          const base = layerColors[index];
          const topStop = mixHex(base, theme.colors.surface, 0.14);
          const bottomStop = mixHex(base, theme.colors.strong, 0.1);
          const gradId = scopedId("stacked-venn-ring", [index, base, theme.mode]);
          return (
            <linearGradient key={gradId} id={gradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={topStop} />
              <stop offset="65%" stopColor={base} />
              <stop offset="100%" stopColor={bottomStop} />
            </linearGradient>
          );
        })}
      </defs>

      {theme.mode !== "dark" ? (
        <ellipse
          cx={measured.cx}
          cy={roundCoordinate(measured.bottomY + 2)}
          rx={roundCoordinate(measured.outerRadius * STACK.shadowRxRatio)}
          ry={STACK.shadowRy}
          fill={shadowFill}
          fillOpacity={0.07}
        />
      ) : null}

      <g className="diagram-stacked-venn-rings">
        {measured.layers.map((layer, index) => {
          const base = layerColors[index];
          const ink = textOn(base);
          const gradId = scopedId("stacked-venn-ring", [index, base, theme.mode]);
          const rimStroke = mixHex(base, theme.colors.surface, 0.5);

          return (
            <g key={layer.code}>
              <circle
                cx={measured.cx}
                cy={layer.cy}
                r={layer.r}
                fill={`url(#${gradId})`}
                stroke={rimStroke}
                strokeWidth={1.5}
              />
              <TextLines
                textLines={layer.ringLabel}
                x={measured.cx}
                y={layer.labelY}
                anchor="middle"
                textColor={ink}
              />
            </g>
          );
        })}
      </g>

      <g className="diagram-stacked-venn-callouts">
        {measured.layers.map((layer, index) => {
          const base = layerColors[index];
          const isRight = layer.side === "right";
          const [[ax, ay], [ex, ey1], [ex2, ey2], [cxEdge, cyEdge]] = layer.leaderPoints;
          const startX = roundCoordinate(ax + (isRight ? solidClear : -solidClear));

          const badgeX = roundCoordinate(layer.cardX + CARD.padX);
          const badgeY = roundCoordinate(layer.cardY + CARD.padY + 1);
          const textX = roundCoordinate(badgeX + measured.cardBadgeSize + CARD.badgeGap);
          const textY = roundCoordinate(layer.cardY + CARD.padY);

          const segments =
            ey1 === ey2
              ? [{ x1: startX, y1: ay, x2: cxEdge, y2: cyEdge }]
              : [
                  { x1: startX, y1: ay, x2: ex, y2: ey1 },
                  { x1: ex, y1: ey1, x2: ex2, y2: ey2 },
                  { x1: ex2, y1: ey2, x2: cxEdge, y2: cyEdge },
                ];

          return (
            <g key={`card-${layer.code}`}>
              {segments.map((seg, segIndex) => (
                <Connector
                  key={segIndex}
                  x1={seg.x1}
                  y1={seg.y1}
                  x2={seg.x2}
                  y2={seg.y2}
                  color={theme.colors.line}
                  lineWidth={1.5}
                />
              ))}
              <Marker
                x={ax}
                y={ay}
                size="sm"
                kind="solid"
                color={base}
                backdrop={base}
              />
              <Surface
                x={layer.cardX}
                y={layer.cardY}
                width={layer.cardWidth}
                height={layer.cardHeight}
                fill={theme.colors.surface}
                border={theme.colors.edge}
              />
              <Badge
                label={layer.cardBadge}
                size="xs"
                radius="full"
                shell={false}
                variant="solid"
                borderStyle="none"
                color={base}
                x={badgeX}
                y={badgeY}
              />
              <TitleBlock
                titleBlock={layer.cardText}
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

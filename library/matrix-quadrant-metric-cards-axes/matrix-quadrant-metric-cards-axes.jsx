import React from "react";
import {
  Axis,
  Badge,
  FONT_WEIGHTS,
  LINE_WIDTHS,
  Surface,
  TYPE_SCALE,
  TextLines,
  accentShade,
  accentTint,
  badgeDimensions,
  centeredBaseline,
  evenCeil,
  measureMatrixAxis,
  mixHex,
  roundCoordinate,
  roundedRectPath,
  scopedId,
  seriesColors,
  styleGeometry,
  styleText,
  textOn,
  uppercaseText,
  useTheme,
  wrapEyebrow,
  wrapLines,
  spaceSeparatedWords,
} from "svgdiagram-ai/kit";

// Quadrant panel dimensions, left accent rail, header band, mini-locator, and metric strip geometry.
const QUAD = Object.freeze({
  minWidth: 380,
  railWidth: 7,
  padX: 16,
  headerPadY: 11,
  badgeSize: "md",
  numBoxSize: 22,
  numGap: 10,
  subtitleGap: 3,
  descTopGap: 12,
  descBottomGap: 14,
  metricGap: 8,
  metricPadX: 10,
  metricPadY: 8,
  metricTopBar: 3,
  metricLabelGap: 4,
  bottomPad: 14,
  radius: 10,
  gutter: 22,
  compassRadius: 11,
  locatorCell: 5,
  locatorGap: 2,
});

const GRID_SLOTS = Object.freeze([
  { position: "top-left", row: 0, col: 0, number: "01" },
  { position: "top-right", row: 0, col: 1, number: "02" },
  { position: "bottom-left", row: 1, col: 0, number: "03" },
  { position: "bottom-right", row: 1, col: 1, number: "04" },
]);

function coordinateSubtitle({ row, col, xAxis, yAxis, xReversed }) {
  const yEnd = row === 0 ? yAxis.high : yAxis.low;
  const xEnd = col === 0 ? (xReversed ? xAxis.high : xAxis.low) : (xReversed ? xAxis.low : xAxis.high);
  return `${yEnd} ${yAxis.label}  ·  ${xEnd} ${xAxis.label}`;
}

export function layoutQuadrantMetricMatrix(parameters, measureText, options = {}) {
  const { xAxis, yAxis, xReversed = false, attributes, quadrants } = parameters;
  const geom = styleGeometry(options);
  const typography = styleText(options);
  const titleStyle = { ...TYPE_SCALE.title, size: Math.min(16, typography.title.size + 1), lineSpacing: Math.min(21, typography.title.lineSpacing + 1) };
  const descStyle = TYPE_SCALE.body;
  const metricValueStyle = TYPE_SCALE.smallStrong;
  const badgeDims = badgeDimensions(QUAD.badgeSize);
  const gutter = QUAD.gutter + geom.spacing * 4;

  const byPosition = new Map(quadrants.map((q) => [q.position, q]));

  // 1. Determine uniform quadrant width from header lockups and 2–3 side-by-side metric cells.
  const minMetricCellW = Math.max(
    96,
    ...attributes.map((attr) => Math.ceil(measureText(uppercaseText(attr, measureText.language), TYPE_SCALE.eyebrow) + QUAD.metricPadX * 2)),
    ...quadrants.flatMap((q) => q.values.map((val) => {
      const longestWord = Math.max(...spaceSeparatedWords(val).map((w) => measureText(w, metricValueStyle)));
      return Math.ceil(longestWord + QUAD.metricPadX * 2);
    })),
  );
  const minPanelWFromMetrics = Math.ceil(
    QUAD.railWidth + QUAD.padX * 2 + attributes.length * minMetricCellW + (attributes.length - 1) * QUAD.metricGap,
  );
  const panelWidth = evenCeil(Math.max(QUAD.minWidth, minPanelWFromMetrics));
  const contentWidth = panelWidth - QUAD.railWidth - QUAD.padX * 2;
  const headerTextMaxW = contentWidth - QUAD.numBoxSize - QUAD.numGap - badgeDims.badgeSize - 12;
  const metricCellW = (contentWidth - (attributes.length - 1) * QUAD.metricGap) / attributes.length;

  // 2. Measure every quadrant's header, description, and metric cells.
  const measuredSlots = GRID_SLOTS.map((slot) => {
    const q = byPosition.get(slot.position);
    const titleBlock = wrapLines(q.title, { style: titleStyle, maxWidth: headerTextMaxW, measureText });
    const subtitleText = coordinateSubtitle({ row: slot.row, col: slot.col, xAxis, yAxis, xReversed });
    const subtitleBlock = wrapEyebrow(subtitleText, { maxWidth: headerTextMaxW, measureText });
    const headerH = evenCeil(Math.max(
      badgeDims.badgeSize + QUAD.headerPadY * 2,
      titleBlock.height + QUAD.subtitleGap + subtitleBlock.height + QUAD.headerPadY * 2,
    ));
    const descBlock = wrapLines(q.description, { style: descStyle, maxWidth: contentWidth, measureText });
    const metrics = attributes.map((attr, idx) => {
      const labelBlock = wrapEyebrow(attr, { maxWidth: metricCellW - QUAD.metricPadX * 2, measureText });
      const valueBlock = wrapLines(q.values[idx], { style: metricValueStyle, maxWidth: metricCellW - QUAD.metricPadX * 2, measureText });
      const cellH = evenCeil(QUAD.metricTopBar + QUAD.metricPadY * 2 + labelBlock.height + QUAD.metricLabelGap + valueBlock.height);
      return { attr, labelBlock, valueBlock, cellH };
    });
    const maxMetricH = Math.max(...metrics.map((m) => m.cellH));
    return {
      ...slot,
      quadrant: q,
      titleBlock,
      subtitleBlock,
      headerH,
      descBlock,
      metrics,
      maxMetricH,
    };
  });

  // Synchronize row heights and internal section offsets so left/right quadrants align perfectly.
  const headerHeight = Math.max(...measuredSlots.map((s) => s.headerH));
  const maxDescHeight = Math.max(...measuredSlots.map((s) => s.descBlock.height));
  const metricHeight = Math.max(...measuredSlots.map((s) => s.maxMetricH));
  const panelHeight = evenCeil(
    headerHeight + QUAD.descTopGap + maxDescHeight + QUAD.descBottomGap + metricHeight + QUAD.bottomPad,
  );

  // 3. Measure left Y-axis and bottom X-axis with shared matrix-axis helper.
  const rawGridW = panelWidth * 2 + gutter;
  const rawGridH = panelHeight * 2 + gutter;
  const displayXAxis = xReversed ? { label: xAxis.label, low: xAxis.high, high: xAxis.low } : xAxis;
  const measuredXAxis = measureMatrixAxis(displayXAxis, { minLength: rawGridW, measureText });
  const measuredYAxis = measureMatrixAxis(yAxis, { minLength: rawGridH, measureText });

  const gridWidth = measuredXAxis.length;
  const gridHeight = measuredYAxis.length;
  const finalPanelW = (gridWidth - gutter) / 2;
  const finalPanelH = (gridHeight - gutter) / 2;
  const finalContentW = finalPanelW - QUAD.railWidth - QUAD.padX * 2;
  const finalMetricCellW = (finalContentW - (attributes.length - 1) * QUAD.metricGap) / attributes.length;

  const gridLeft = evenCeil(measuredYAxis.reach + 4);
  const gridTop = 4;

  const placedSlots = measuredSlots.map((slot) => {
    const x = roundCoordinate(gridLeft + slot.col * (finalPanelW + gutter));
    const y = roundCoordinate(gridTop + slot.row * (finalPanelH + gutter));
    return {
      ...slot,
      x,
      y,
      width: finalPanelW,
      height: finalPanelH,
      contentX: roundCoordinate(x + QUAD.railWidth + QUAD.padX),
      contentWidth: finalContentW,
      metricCellW: finalMetricCellW,
    };
  });

  const width = evenCeil(gridLeft + gridWidth + 4);
  const height = evenCeil(gridTop + gridHeight + measuredXAxis.reach + 4);

  return {
    width,
    height,
    gridLeft,
    gridTop,
    gridWidth,
    gridHeight,
    gutter,
    headerHeight,
    descTopOffset: headerHeight + QUAD.descTopGap,
    metricTopOffset: headerHeight + QUAD.descTopGap + maxDescHeight + QUAD.descBottomGap,
    metricHeight,
    xReversed,
    measuredXAxis,
    measuredYAxis,
    slots: placedSlots,
  };
}

export function QuadrantMetricMatrixBody({ layout, options = {} }) {
  const theme = useTheme();
  const { colors } = theme;
  const isDark = theme.mode === "dark";
  const quadColors = seriesColors(4, {
    palette: options.palette?.length ? options.palette : colors.palette,
    theme,
  });
  const badgeDims = badgeDimensions(QUAD.badgeSize);
  const midX = roundCoordinate(layout.gridLeft + layout.gridWidth / 2);
  const midY = roundCoordinate(layout.gridTop + layout.gridHeight / 2);

  return (
    <g className="matrix-quadrant-metric-cards-axes">
      <defs>
        {layout.slots.map((slot, index) => {
          const clipId = scopedId("quad-clip", [index, slot.x, slot.y, slot.width, slot.height]);
          return (
            <clipPath key={slot.position} id={clipId}>
              <path d={roundedRectPath({ x: slot.x, y: slot.y, width: slot.width, height: slot.height, radius: QUAD.radius })} />
            </clipPath>
          );
        })}
      </defs>

      {/* Left Y-axis and Bottom X-axis (reversing head direction when xReversed is true) */}
      <Axis
        axis={layout.measuredYAxis}
        x={layout.gridLeft}
        y={roundCoordinate(layout.gridTop + layout.gridHeight)}
        side="left"
        head={true}
        startHead={false}
      />
      <Axis
        axis={layout.measuredXAxis}
        x={layout.gridLeft}
        y={roundCoordinate(layout.gridTop + layout.gridHeight)}
        side="bottom"
        head={!layout.xReversed}
        startHead={layout.xReversed}
      />

      {/* Central crosshair dividers and origin compass medallion */}
      <line
        x1={midX}
        y1={layout.gridTop}
        x2={midX}
        y2={roundCoordinate(layout.gridTop + layout.gridHeight)}
        stroke={colors.edge}
        strokeWidth={LINE_WIDTHS.hairline}
        strokeDasharray="4 4"
      />
      <line
        x1={layout.gridLeft}
        y1={midY}
        x2={roundCoordinate(layout.gridLeft + layout.gridWidth)}
        y2={midY}
        stroke={colors.edge}
        strokeWidth={LINE_WIDTHS.hairline}
        strokeDasharray="4 4"
      />
      <g className="matrix-origin-compass">
        <circle cx={midX} cy={midY} r={QUAD.compassRadius} fill={colors.surface} stroke={colors.edge} strokeWidth={LINE_WIDTHS.hairline} />
        <line x1={midX - 4} y1={midY} x2={midX + 4} y2={midY} stroke={colors.line} strokeWidth={LINE_WIDTHS.hairline} />
        <line x1={midX} y1={midY - 4} x2={midX} y2={midY + 4} stroke={colors.line} strokeWidth={LINE_WIDTHS.hairline} />
      </g>

      {/* Four sculpted quadrant panels */}
      {layout.slots.map((slot, index) => {
        const color = quadColors[index];
        const shade = accentShade(color, theme);
        const tint = accentTint(color, theme);
        const softTint = mixHex(color, colors.surface, isDark ? 0.86 : 0.91);
        const numInk = textOn(color);
        const clipId = scopedId("quad-clip", [index, slot.x, slot.y, slot.width, slot.height]);
        const headerBottom = roundCoordinate(slot.y + layout.headerHeight);
        const numBoxX = slot.contentX;
        const numBoxY = roundCoordinate(slot.y + QUAD.headerPadY + 2);
        const titleX = roundCoordinate(numBoxX + QUAD.numBoxSize + QUAD.numGap);
        const titleY = roundCoordinate(slot.y + QUAD.headerPadY);
        const subtitleY = roundCoordinate(titleY + slot.titleBlock.height + QUAD.subtitleGap);
        const badgeX = roundCoordinate(slot.x + slot.width - QUAD.padX - badgeDims.badgeSize);
        const badgeY = roundCoordinate(slot.y + (layout.headerHeight - badgeDims.badgeSize) / 2);

        // 2×2 mini-locator grid tucked neatly below the numbered box inside the header.
        const locSize = QUAD.locatorCell * 2 + QUAD.locatorGap;
        const locX = roundCoordinate(numBoxX + (QUAD.numBoxSize - locSize) / 2);
        const locY = roundCoordinate(numBoxY + QUAD.numBoxSize + 5);

        return (
          <g key={slot.position} className="matrix-quadrant-panel">
            <Surface
              x={slot.x}
              y={slot.y}
              width={slot.width}
              height={slot.height}
              fill={colors.surface}
              border={colors.edge}
              borderWidth={LINE_WIDTHS.hairline}
              radius={QUAD.radius}
              lift={false}
              finish="flat"
            />

            {/* Clipped header band and full-height left accent rail */}
            <g clipPath={`url(#${clipId})`}>
              <rect x={slot.x} y={slot.y} width={slot.width} height={layout.headerHeight} fill={softTint} />
              <line x1={slot.x} y1={headerBottom} x2={slot.x + slot.width} y2={headerBottom} stroke={mixHex(color, colors.edge, 0.65)} strokeWidth={LINE_WIDTHS.hairline} />
              <rect x={slot.x} y={slot.y} width={QUAD.railWidth} height={slot.height} fill={color} />
            </g>

            {/* Numbered badge + 2×2 position mini-locator */}
            <rect x={numBoxX} y={numBoxY} width={QUAD.numBoxSize} height={QUAD.numBoxSize} rx={5} fill={color} />
            <text
              x={roundCoordinate(numBoxX + QUAD.numBoxSize / 2)}
              y={centeredBaseline(numBoxY, { size: 11, lineSpacing: QUAD.numBoxSize })}
              textAnchor="middle"
              fontSize={11}
              fontWeight={FONT_WEIGHTS.bold}
              fill={numInk}
            >
              {slot.number}
            </text>
            {[0, 1].map((r) => [0, 1].map((c) => {
              const active = r === slot.row && c === slot.col;
              return (
                <rect
                  key={`${r}-${c}`}
                  x={locX + c * (QUAD.locatorCell + QUAD.locatorGap)}
                  y={locY + r * (QUAD.locatorCell + QUAD.locatorGap)}
                  width={QUAD.locatorCell}
                  height={QUAD.locatorCell}
                  rx={1}
                  fill={active ? color : colors.edge}
                />
              );
            }))}

            {/* Quadrant heading, derived coordinate eyebrow, and circular icon badge */}
            <TextLines textLines={slot.titleBlock} x={titleX} y={titleY} textColor={colors.strong} />
            <TextLines textLines={slot.subtitleBlock} x={titleX} y={subtitleY} textColor={shade} />
            <Badge
              icon={slot.quadrant.icon}
              x={badgeX}
              y={badgeY}
              size={QUAD.badgeSize}
              color={color}
              variant="tint"
              radius="full"
              shell={true}
              borderStyle="subtle"
            />

            {/* Quadrant description */}
            <TextLines textLines={slot.descBlock} x={slot.contentX} y={roundCoordinate(slot.y + layout.descTopOffset)} textColor={colors.body} />

            {/* 2–3 structured attribute metric cells */}
            {slot.metrics.map((metric, mIdx) => {
              const cellX = roundCoordinate(slot.contentX + mIdx * (slot.metricCellW + QUAD.metricGap));
              const cellY = roundCoordinate(slot.y + layout.metricTopOffset);
              const cellW = roundCoordinate(slot.metricCellW);
              const cellH = layout.metricHeight;
              const cellClipId = scopedId("quad-metric-clip", [index, mIdx, cellX, cellY, cellW, cellH]);
              const labelY = roundCoordinate(cellY + QUAD.metricTopBar + QUAD.metricPadY);
              const valueY = roundCoordinate(labelY + metric.labelBlock.height + QUAD.metricLabelGap);
              return (
                <g key={metric.attr}>
                  <defs>
                    <clipPath id={cellClipId}>
                      <rect x={cellX} y={cellY} width={cellW} height={cellH} rx={6} />
                    </clipPath>
                  </defs>
                  <rect
                    x={cellX}
                    y={cellY}
                    width={cellW}
                    height={cellH}
                    rx={6}
                    fill={tint}
                    stroke={mixHex(color, colors.edge, 0.55)}
                    strokeWidth={LINE_WIDTHS.hairline}
                  />
                  <g clipPath={`url(#${cellClipId})`}>
                    <rect x={cellX} y={cellY} width={cellW} height={QUAD.metricTopBar} fill={color} />
                  </g>
                  <TextLines textLines={metric.labelBlock} x={roundCoordinate(cellX + QUAD.metricPadX)} y={labelY} textColor={shade} />
                  <TextLines textLines={metric.valueBlock} x={roundCoordinate(cellX + QUAD.metricPadX)} y={valueY} textColor={colors.strong} />
                </g>
              );
            })}
          </g>
        );
      })}
    </g>
  );
}

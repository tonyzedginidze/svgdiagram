import React from "react";
import {
  Connector,
  LINE_WIDTHS,
  LegendItem,
  Pill,
  STATUS_TONES,
  Surface,
  TYPE_SCALE,
  TextLines,
  accentTint,
  centeredBaseline,
  measureLegendItem,
  measurePill,
  mixHex,
  roundCoordinate,
  scopedId,
  useTheme,
  wrapEyebrow,
  wordFitWidth, wrapLines,
} from "svgdiagram-ai/kit";

// Grid dimensions, axis rail sizing, signal-bar geometry, and cell padding.
const GRID = Object.freeze({
  size: 3,
  framePad: 20,
  frameRadius: 16,
  axisRailThickness: 32,
  colHeaderH: 48,
  rowHeaderW: 112,
  railGap: 10,
  cellGap: 10,
  cellRadius: 10,
  cellWidth: 196,
  cellPadX: 14,
  cellPadY: 14,
  cellPillGap: 8,
  signalBarW: 4,
  signalBarGap: 3,
  signalHeights: Object.freeze([6, 10, 14]),
  legendGapTop: 18,
  legendItemGap: 20,
  shadowDy: 2,
  shadowOpacity: 0.045,
});

const CELL_DESC_STYLE = TYPE_SCALE.small;
const AXIS_LEVEL_STYLE = TYPE_SCALE.smallStrong;

// Semantic severity color ramp for 2 to 4 ordered rating levels (lowest to highest).
function severityColors(count) {
  const positive = STATUS_TONES.positive;
  const warning = STATUS_TONES.warning;
  const high = mixHex(warning, STATUS_TONES.negative, 0.45);
  const critical = STATUS_TONES.negative;
  if (count === 2) return [positive, critical];
  if (count === 3) return [positive, warning, critical];
  return [positive, warning, high, critical];
}

// Small ascending 3-bar ordinal strength glyph (1, 2, or 3 bars lit).
function SignalMeter({ x, y, activeCount, activeColor, inactiveColor }) {
  const maxH = GRID.signalHeights[2];
  return (
    <g className="matrix-signal-meter">
      {GRID.signalHeights.map((h, index) => (
        <rect
          key={index}
          x={roundCoordinate(x + index * (GRID.signalBarW + GRID.signalBarGap))}
          y={roundCoordinate(y + maxH - h)}
          width={GRID.signalBarW}
          height={h}
          rx={1.5}
          fill={index < activeCount ? activeColor : inactiveColor}
        />
      ))}
    </g>
  );
}

export function layoutRiskRubric({ xAxis, yAxis, levelNames, cells }, measureText) {
  const signalTotalW = GRID.signalBarW * 3 + GRID.signalBarGap * 2;
  const signalMaxH = GRID.signalHeights[2];

  const xAxisTitle = wrapEyebrow(xAxis.label, { maxWidth: 260, measureText });
  const yAxisTitle = wrapEyebrow(yAxis.label, { maxWidth: 260, measureText });

  const rowHeaderW = Math.max(GRID.rowHeaderW, ...yAxis.levelNames.map((name) =>
    wordFitWidth(name, AXIS_LEVEL_STYLE, { maxWidth: 0, wordCap: Infinity, measureText }) + 12));
  // Measure bottom severity legend key.
  const legendItems = levelNames.map((name, index) => ({
    name,
    index,
    measured: measureLegendItem({ label: name }, { shape: "square", size: "sm", maxWidth: 140, measureText }),
  }));
  const legendTotalW = legendItems.reduce((sum, item) => sum + item.measured.width, 0)
    + Math.max(0, legendItems.length - 1) * GRID.legendItemGap;
  const legendHeight = Math.max(...legendItems.map((item) => item.measured.height));

  const minLegendCellW = Math.ceil((legendTotalW - (GRID.size - 1) * GRID.cellGap) / GRID.size);
  const cellWidth = Math.max(GRID.cellWidth, minLegendCellW, ...cells.map(({ description }) =>
    wordFitWidth(description, CELL_DESC_STYLE, { maxWidth: 0, wordCap: Infinity, measureText }) + GRID.cellPadX * 2));
  const colHeaders = xAxis.levelNames.map((name, index) => ({
    name,
    index,
    label: wrapLines(name, { style: AXIS_LEVEL_STYLE, maxWidth: cellWidth - 16, measureText }),
  }));
  const rowHeaders = yAxis.levelNames.map((name, index) => ({
    name,
    index,
    label: wrapLines(name, { style: AXIS_LEVEL_STYLE, maxWidth: rowHeaderW - 12, measureText }),
  }));

  const cellMap = new Map(cells.map((cell) => [JSON.stringify([cell.row, cell.column]), cell]));

  const measuredCells = [];
  for (let r = 0; r < GRID.size; r++) {
    for (let c = 0; c < GRID.size; c++) {
      const rowName = yAxis.levelNames[r];
      const colName = xAxis.levelNames[c];
      const cell = cellMap.get(JSON.stringify([rowName, colName]));
      const levelIndex = levelNames.indexOf(cell.level);
      const pill = measurePill(cell.level, { size: "sm", measureText });
      const description = wrapLines(cell.description, {
        style: CELL_DESC_STYLE,
        maxWidth: cellWidth - GRID.cellPadX * 2,
        wordCap: cellWidth - GRID.cellPadX * 2,
        measureText,
      });
      const contentH = pill.height + GRID.cellPillGap + description.height;
      measuredCells.push({ r, c, cell, levelIndex, pill, description, contentH });
    }
  }

  const cellHeight = Math.ceil(Math.max(92, ...measuredCells.map((item) => item.contentH + GRID.cellPadY * 2)));
  const gridWidth = GRID.size * cellWidth + (GRID.size - 1) * GRID.cellGap;
  const gridHeight = GRID.size * cellHeight + (GRID.size - 1) * GRID.cellGap;

  // Coordinates inside the unified soft frame.
  const leftRailX = GRID.framePad;
  const rowHeaderX = roundCoordinate(leftRailX + GRID.axisRailThickness + GRID.railGap);
  const gridX = roundCoordinate(rowHeaderX + rowHeaderW + GRID.railGap);

  const topRailY = GRID.framePad;
  const colHeaderY = roundCoordinate(topRailY + GRID.axisRailThickness + GRID.railGap);
  const gridY = roundCoordinate(colHeaderY + GRID.colHeaderH + GRID.railGap);

  const placedCells = measuredCells.map((item) => {
    const x = roundCoordinate(gridX + item.c * (cellWidth + GRID.cellGap));
    const y = roundCoordinate(gridY + item.r * (cellHeight + GRID.cellGap));
    const contentTop = roundCoordinate(y + (cellHeight - item.contentH) / 2);
    return {
      ...item,
      x,
      y,
      width: cellWidth,
      height: cellHeight,
      pillX: roundCoordinate(x + GRID.cellPadX),
      pillY: contentTop,
      descX: roundCoordinate(x + GRID.cellPadX),
      descY: roundCoordinate(contentTop + item.pill.height + GRID.cellPillGap),
    };
  });

  const placedCols = colHeaders.map((col, index) => {
    const cx = roundCoordinate(gridX + index * (cellWidth + GRID.cellGap) + cellWidth / 2);
    return {
      ...col,
      cx,
      meterX: roundCoordinate(cx - signalTotalW / 2),
      meterY: roundCoordinate(colHeaderY + 4),
      labelY: roundCoordinate(colHeaderY + 4 + signalMaxH + 6),
    };
  });

  const placedRows = rowHeaders.map((row, index) => {
    const cy = roundCoordinate(gridY + index * (cellHeight + GRID.cellGap) + cellHeight / 2);
    const totalH = signalMaxH + 5 + row.label.height;
    const topY = roundCoordinate(cy - totalH / 2);
    return {
      ...row,
      cy,
      meterX: roundCoordinate(rowHeaderX + rowHeaderW - signalTotalW - 6),
      meterY: topY,
      labelX: roundCoordinate(rowHeaderX + rowHeaderW - 6),
      labelY: roundCoordinate(topY + signalMaxH + 5),
    };
  });

  const legendY = roundCoordinate(gridY + gridHeight + GRID.legendGapTop);
  let lx = roundCoordinate(gridX + (gridWidth - legendTotalW) / 2);
  const placedLegend = legendItems.map((item) => {
    const x = lx;
    lx = roundCoordinate(lx + item.measured.width + GRID.legendItemGap);
    return { ...item, x, y: legendY };
  });

  const width = Math.ceil(gridX + gridWidth + GRID.framePad);
  const height = Math.ceil(legendY + legendHeight + GRID.framePad);

  return {
    width,
    height,
    leftRailX,
    topRailY,
    gridX,
    gridY,
    gridWidth,
    gridHeight,
    xAxisTitle,
    yAxisTitle,
    cols: placedCols,
    rows: placedRows,
    cells: placedCells,
    legend: placedLegend,
    levelCount: levelNames.length,
    compassBox: {
      x: leftRailX,
      y: topRailY,
      width: roundCoordinate(gridX - GRID.railGap - leftRailX),
      height: roundCoordinate(gridY - GRID.railGap - topRailY),
    },
  };
}

export function RiskRubricBody({ layout }) {
  const theme = useTheme();
  const colors = severityColors(layout.levelCount);
  const [lightRole] = theme.mode === "dark" ? [theme.colors.strong] : [theme.colors.surface];

  const topRailMidY = roundCoordinate(layout.topRailY + GRID.axisRailThickness / 2);
  const topRailMidX = roundCoordinate(layout.gridX + layout.gridWidth / 2);
  const xTitleHalf = layout.xAxisTitle.width / 2 + 12;

  const leftRailMidX = roundCoordinate(layout.leftRailX + GRID.axisRailThickness / 2);
  const leftRailMidY = roundCoordinate(layout.gridY + layout.gridHeight / 2);
  const yTitleHalf = layout.yAxisTitle.width / 2 + 12;

  const compassCx = roundCoordinate(layout.compassBox.x + layout.compassBox.width / 2);
  const compassCy = roundCoordinate(layout.compassBox.y + layout.compassBox.height / 2);

  return (
    <g className="matrix-risk-grid-signal-axes">
      <Surface
        x={0}
        y={0}
        width={layout.width}
        height={layout.height}
        radius={GRID.frameRadius}
        fill={theme.colors.soft}
        border={theme.colors.edge}
      />

      {/* Origin escalation compass tile */}
      <Surface
        x={layout.compassBox.x}
        y={layout.compassBox.y}
        width={layout.compassBox.width}
        height={layout.compassBox.height}
        radius={GRID.cellRadius}
        fill={theme.colors.surface}
        border={theme.colors.edge}
      />
      <Connector
        x1={roundCoordinate(compassCx - 14)}
        y1={roundCoordinate(compassCy - 14)}
        x2={roundCoordinate(compassCx + 14)}
        y2={roundCoordinate(compassCy + 14)}
        lineWidth={LINE_WIDTHS.light}
        color={theme.colors.muted}
        head={{ length: 7, halfWidth: 4 }}
      />

      {/* Top directional IMPACT axis rail */}
      <Surface
        x={layout.gridX}
        y={layout.topRailY}
        width={layout.gridWidth}
        height={GRID.axisRailThickness}
        radius={8}
        fill={theme.colors.surface}
        border={theme.colors.edge}
      />
      <Connector
        x1={roundCoordinate(layout.gridX + 14)}
        y1={topRailMidY}
        x2={roundCoordinate(topRailMidX - xTitleHalf)}
        y2={topRailMidY}
        lineWidth={LINE_WIDTHS.hairline}
      />
      <Connector
        x1={roundCoordinate(topRailMidX + xTitleHalf)}
        y1={topRailMidY}
        x2={roundCoordinate(layout.gridX + layout.gridWidth - 14)}
        y2={topRailMidY}
        lineWidth={LINE_WIDTHS.hairline}
        head={{ length: 6, halfWidth: 3.5 }}
      />
      <TextLines
        textLines={layout.xAxisTitle}
        x={topRailMidX}
        y={roundCoordinate(topRailMidY - layout.xAxisTitle.height / 2)}
        anchor="middle"
        textColor={theme.colors.strong}
      />

      {/* Left directional PROBABILITY axis rail */}
      <Surface
        x={layout.leftRailX}
        y={layout.gridY}
        width={GRID.axisRailThickness}
        height={layout.gridHeight}
        radius={8}
        fill={theme.colors.surface}
        border={theme.colors.edge}
      />
      <Connector
        x1={leftRailMidX}
        y1={roundCoordinate(layout.gridY + 14)}
        x2={leftRailMidX}
        y2={roundCoordinate(leftRailMidY - yTitleHalf)}
        lineWidth={LINE_WIDTHS.hairline}
      />
      <Connector
        x1={leftRailMidX}
        y1={roundCoordinate(leftRailMidY + yTitleHalf)}
        x2={leftRailMidX}
        y2={roundCoordinate(layout.gridY + layout.gridHeight - 14)}
        lineWidth={LINE_WIDTHS.hairline}
        head={{ length: 6, halfWidth: 3.5 }}
      />
      <g transform={`translate(${leftRailMidX} ${leftRailMidY}) rotate(-90)`}>
        <text
          x={0}
          y={centeredBaseline(-layout.yAxisTitle.height / 2, layout.yAxisTitle.style)}
          textAnchor="middle"
          fontSize={layout.yAxisTitle.style.size}
          fontWeight={layout.yAxisTitle.style.weight}
          letterSpacing={layout.yAxisTitle.style.letterSpacing}
          fill={theme.colors.strong}
        >
          {layout.yAxisTitle.lines[0]}
        </text>
      </g>

      {/* Column signal-bar meters and level headers */}
      {layout.cols.map((col) => (
        <g key={`col-${col.index}`} className="matrix-col-header">
          <SignalMeter
            x={col.meterX}
            y={col.meterY}
            activeCount={col.index + 1}
            activeColor={theme.colors.strong}
            inactiveColor={theme.colors.line}
          />
          <TextLines textLines={col.label} x={col.cx} y={col.labelY} anchor="middle" textColor={theme.colors.strong} />
        </g>
      ))}

      {/* Row signal-bar meters and level headers */}
      {layout.rows.map((row) => (
        <g key={`row-${row.index}`} className="matrix-row-header">
          <SignalMeter
            x={row.meterX}
            y={row.meterY}
            activeCount={row.index + 1}
            activeColor={theme.colors.strong}
            inactiveColor={theme.colors.line}
          />
          <TextLines textLines={row.label} x={row.labelX} y={row.labelY} anchor="end" textColor={theme.colors.strong} />
        </g>
      ))}

      {/* 3x3 graded rubric tiles */}
      {layout.cells.map((item) => {
        const toneColor = colors[item.levelIndex];
        const tileTop = mixHex(accentTint(toneColor, theme), theme.colors.surface, theme.mode === "dark" ? 0.35 : 0.12);
        const tileBottom = mixHex(accentTint(toneColor, theme), toneColor, theme.mode === "dark" ? 0.16 : 0.1);
        const tileBorder = mixHex(toneColor, theme.colors.edge, 0.52);
        const gradId = scopedId("risk-tile", [item.r, item.c, tileTop, tileBottom]);
        const clipId = scopedId("risk-clip", [item.x, item.y, item.width, item.height]);

        return (
          <g key={`cell-${item.r}-${item.c}`} className="matrix-risk-cell">
            <defs>
              <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={tileTop} />
                <stop offset="100%" stopColor={tileBottom} />
              </linearGradient>
              <clipPath id={clipId}>
                <rect x={item.x} y={item.y} width={item.width} height={item.height} rx={GRID.cellRadius} />
              </clipPath>
            </defs>

            {theme.mode !== "dark" ? (
              <rect
                x={item.x}
                y={roundCoordinate(item.y + GRID.shadowDy)}
                width={item.width}
                height={item.height}
                rx={GRID.cellRadius}
                fill={theme.colors.strong}
                fillOpacity={GRID.shadowOpacity}
              />
            ) : null}

            <g clipPath={`url(#${clipId})`}>
              <rect x={item.x} y={item.y} width={item.width} height={item.height} rx={GRID.cellRadius} fill={`url(#${gradId})`} />
              <line
                x1={item.x}
                y1={roundCoordinate(item.y + 1)}
                x2={roundCoordinate(item.x + item.width)}
                y2={roundCoordinate(item.y + 1)}
                stroke={lightRole}
                strokeOpacity={theme.mode === "dark" ? 0.12 : 0.7}
                strokeWidth={LINE_WIDTHS.hairline}
              />
            </g>
            <rect
              x={item.x}
              y={item.y}
              width={item.width}
              height={item.height}
              rx={GRID.cellRadius}
              fill="none"
              stroke={tileBorder}
              strokeWidth={LINE_WIDTHS.hairline}
            />

            <Pill pill={item.pill} x={item.pillX} y={item.pillY} color={toneColor} variant="solid" />
            <TextLines textLines={item.description} x={item.descX} y={item.descY} textColor={theme.colors.strong} />
          </g>
        );
      })}

      {/* Bottom severity legend */}
      {layout.legend.map((item) => (
        <LegendItem
          key={`legend-${item.index}`}
          legendItem={item.measured}
          x={item.x}
          y={item.y}
          color={colors[item.index]}
        />
      ))}
    </g>
  );
}

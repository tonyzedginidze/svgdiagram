import React from "react";
import {
  englishLabels,
  Badge,
  CONNECTOR_HEAD,
  Connector,
  Divider,
  FONT_WEIGHTS,
  KeyValue,
  LINE_WIDTHS,
  Marker,
  Pill,
  Surface,
  TYPE_SCALE,
  TextLines,
  accentShade,
  amountFormatter,
  badgeDimensions,
  centeredBaseline,
  evenCeil,
  markerExtent,
  KEY_VALUE,
  measureKeyValue,
  measureLines,
  measurePill,
  mixHex,
  monotoneTangents,
  roundCoordinate,
  roundedRectPath,
  scopedId,
  seriesColors,
  styleGeometry,
  styleText,
  textOn,
  useTheme,
  valueScale,
  wrapEyebrow,
  wrapLines,
} from "svgdiagram-ai/kit";

// Panel sizing, padding, header height, and notch geometry for aligned stage columns.
const PANEL = Object.freeze({
  minWidth: 192,
  padX: 16,
  headerHeight: 44,
  headerGap: 10,
  notchHalfWidth: 7,
  notchHeight: 7,
  descTopGap: 14,
  descToTableGap: 14,
  rowPadY: 7,
  tableToPlotGap: 24,
  badgeSize: "sm",
});

// Shared vertical curve plot area: height, padding inside the plot, stroke weight, and tick layout.
const PLOT = Object.freeze({
  height: 176,
  padTop: 28,
  padBottom: 14,
  strokeWidth: 3.5,
  ticks: 4,
  tickLength: 5,
  tickGap: 7,
  axisToPanelGap: 10,
  dropLineGap: 3,
  pillGap: 8,
  pillPadX: 8,
  pillClearance: 4,
  leftEdgeDamping: 0.45,
  rightEdgeDamping: 0.65,
});

// Bottom synchronized timeline rail, boundary ticks, period labels, and schematic note.
const TIMELINE = Object.freeze({
  gapFromPanels: 16,
  startDotRadius: 3.5,
  boundaryTickHalf: 4,
  labelGap: 10,
  axisLabelGap: 10,
  arrowOverhang: 10,
  noteGap: 10,
});

const SCHEMATIC_NOTE = "Equal stage widths; curve interpolated between stage values";

const ATTRIBUTE_STYLE = Object.freeze({
  label: TYPE_SCALE.small,
  value: TYPE_SCALE.smallStrong,
});

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

// Evaluates the cubic Hermite spline defined by xs, ys, and monotoneTangents at any x in [xs[0], xs.at(-1)].
function evalHermite(xs, ys, slopes, x) {
  const clamped = clamp(x, xs[0], xs.at(-1));
  let segment = xs.length - 2;
  for (let i = 0; i < xs.length - 1; i += 1) {
    if (clamped <= xs[i + 1]) {
      segment = i;
      break;
    }
  }
  const h = xs[segment + 1] - xs[segment];
  const t = h ? (clamped - xs[segment]) / h : 0;
  const t2 = t * t;
  const t3 = t2 * t;
  const h00 = 2 * t3 - 3 * t2 + 1;
  const h10 = t3 - 2 * t2 + t;
  const h01 = -2 * t3 + 3 * t2;
  const h11 = t3 - t2;
  return h00 * ys[segment] + h10 * h * slopes[segment] + h01 * ys[segment + 1] + h11 * h * slopes[segment + 1];
}

// Serializes the exact cubic Hermite spline as an SVG cubic Bezier path.
function hermiteCurvePath(xs, ys, slopes) {
  let d = `M${roundCoordinate(xs[0])} ${roundCoordinate(ys[0])}`;
  for (let i = 0; i < xs.length - 1; i += 1) {
    const h = xs[i + 1] - xs[i];
    const c1x = xs[i] + h / 3;
    const c1y = ys[i] + (slopes[i] * h) / 3;
    const c2x = xs[i + 1] - h / 3;
    const c2y = ys[i + 1] - (slopes[i + 1] * h) / 3;
    d += `C${roundCoordinate(c1x)} ${roundCoordinate(c1y)} ${roundCoordinate(c2x)} ${roundCoordinate(c2y)} ${roundCoordinate(xs[i + 1])} ${roundCoordinate(ys[i + 1])}`;
  }
  return d;
}

function headerBandPath({ x, y, width, height, radius, notchHalfWidth, notchHeight }) {
  const r = Math.min(radius, width / 2, height);
  const mid = x + width / 2;
  const left = roundCoordinate(x);
  const top = roundCoordinate(y);
  const right = roundCoordinate(x + width);
  const bottom = roundCoordinate(y + height);
  return `M${left} ${bottom}V${roundCoordinate(y + r)}A${r} ${r} 0 0 1 ${roundCoordinate(x + r)} ${top}`
    + `H${roundCoordinate(x + width - r)}A${r} ${r} 0 0 1 ${right} ${roundCoordinate(y + r)}V${bottom}`
    + `H${roundCoordinate(mid + notchHalfWidth)}L${roundCoordinate(mid)} ${roundCoordinate(y + height + notchHeight)}`
    + `L${roundCoordinate(mid - notchHalfWidth)} ${bottom}Z`;
}

// Checks whether a candidate value pill stays inside its panel and clears the curve stroke and marker disc.
function pillClearsCurve(rect, { panelLeft, panelRight, plotTop, baselineY, markerX, markerY, markerR, curveYAt }) {
  if (rect.x < panelLeft + PLOT.pillPadX || rect.x + rect.width > panelRight - PLOT.pillPadX) return false;
  if (rect.y < plotTop - 6 || rect.y + rect.height > baselineY - 4) return false;
  // Marker clearance
  const nearestX = clamp(markerX, rect.x, rect.x + rect.width);
  const nearestY = clamp(markerY, rect.y, rect.y + rect.height);
  if (Math.hypot(markerX - nearestX, markerY - nearestY) < markerR + 3) return false;
  // Curve stroke clearance across the pill's horizontal span
  const samples = 9;
  const margin = PLOT.strokeWidth / 2 + PLOT.pillClearance;
  for (let i = 0; i <= samples; i += 1) {
    const sx = rect.x - 2 + ((rect.width + 4) * i) / samples;
    const cy = curveYAt(sx);
    if (cy >= rect.y - margin && cy <= rect.y + rect.height + margin) return false;
  }
  return true;
}

function placeValuePill({ cx, cy, pill, markerR, panelLeft, panelRight, plotTop, baselineY, curveYAt }) {
  const { width, height } = pill;
  const gap = PLOT.pillGap;
  const candidates = [
    { x: cx + markerR + gap, y: cy - height / 2 },
    { x: cx - width / 2, y: cy - markerR - gap - height },
    { x: cx - markerR - gap - width, y: cy - height / 2 },
    { x: cx - width / 2, y: cy + markerR + gap },
    { x: cx + markerR + 6, y: cy - markerR - 4 - height },
    { x: cx - markerR - 6 - width, y: cy - markerR - 4 - height },
  ];
  const bounds = { panelLeft, panelRight, plotTop, baselineY, markerX: cx, markerY: cy, markerR, curveYAt };
  for (const candidate of candidates) {
    const rect = { x: roundCoordinate(candidate.x), y: roundCoordinate(candidate.y), width, height };
    if (pillClearsCurve(rect, bounds)) return rect;
  }
  // Fallback: centered above marker, clamped inside panel bounds.
  return {
    x: roundCoordinate(clamp(cx - width / 2, panelLeft + PLOT.pillPadX, panelRight - PLOT.pillPadX - width)),
    y: roundCoordinate(clamp(cy - markerR - gap - height, plotTop - 6, baselineY - height - 4)),
    width,
    height,
  };
}

export function layoutStageCurve(parameters, measureText, options = {}, localize = englishLabels) {
  const { attributes, stages, valueLabel, xAxis, prefix, suffix } = parameters;
  const geom = styleGeometry(options);
  const typography = styleText(options);
  const titleStyle = { ...TYPE_SCALE.title, size: Math.min(16, typography.title.size), lineSpacing: Math.min(21, typography.title.lineSpacing) };
  const panelGap = 8 + geom.spacing * 4;
  const badgeDims = badgeDimensions(PANEL.badgeSize);
  const markerR = markerExtent("md", "ring");

  // 1. Format curve values & compute shared vertical numeric scale anchored at zero when non-negative.
  const rawValues = stages.map((stage) => stage.value);
  const scaleDomain = rawValues.every((v) => v >= 0) ? [0, ...rawValues] : rawValues.every((v) => v <= 0) ? [...rawValues, 0] : rawValues;
  const scale = valueScale(scaleDomain, { ticks: PLOT.ticks });
  const formatAmount = amountFormatter([...rawValues, ...scale.ticks], { prefix, suffix }, localize.language);

  const tickBlocks = scale.ticks.map((tick) => ({
    value: tick,
    position: scale.position(tick),
    block: measureLines([formatAmount(tick)], { style: TYPE_SCALE.small, measureText }),
  }));
  const maxTickWidth = Math.max(...tickBlocks.map((tick) => tick.block.width));
  const valueLabelMaxWidth = Math.max(maxTickWidth + PLOT.tickGap + PLOT.tickLength, 64);
  const valueLabelBlock = wrapEyebrow(valueLabel, { maxWidth: valueLabelMaxWidth, wordCap: Infinity, measureText });
  const axisGutter = evenCeil(Math.max(maxTickWidth + PLOT.tickGap + PLOT.tickLength, valueLabelBlock.width) + PLOT.axisToPanelGap);

  // 2. Determine uniform panel width from headers, attribute rows, pills, and period labels.
  const minHeaderWidths = stages.map((stage) => {
    const titleWidth = measureText(stage.title, titleStyle);
    return Math.ceil(PANEL.padX * 2 + badgeDims.badgeSize + PANEL.headerGap + titleWidth);
  });
  const minAttributeWidths = stages.map((stage) => Math.max(...attributes.map((attr, idx) => {
    const labelW = Math.max(KEY_VALUE.minLabel, Math.ceil(measureText(attr, ATTRIBUTE_STYLE.label)));
    const valW = measureText(stage.values[idx], ATTRIBUTE_STYLE.value);
    return Math.ceil(PANEL.padX * 2 + labelW + KEY_VALUE.gap + Math.ceil(valW));
  })));
  const minPeriodWidths = stages.map((stage) => Math.ceil(measureText(stage.period, TYPE_SCALE.smallStrong) + 16));
  const naturalWidth = Math.max(PANEL.minWidth, ...minHeaderWidths, ...minAttributeWidths, ...minPeriodWidths);
  const panelWidth = evenCeil(naturalWidth);
  const innerWidth = panelWidth - PANEL.padX * 2;

  // 3. Measure header titles, descriptions, attribute rows, value pills, and period labels.
  const headerTitles = stages.map((stage) => wrapLines(stage.title, { style: titleStyle, maxWidth: innerWidth - badgeDims.badgeSize - PANEL.headerGap, measureText }));
  const headerHeight = evenCeil(Math.max(PANEL.headerHeight, ...headerTitles.map((block) => block.height + 16)));

  const descriptions = stages.map((stage) => wrapLines(stage.description, { style: TYPE_SCALE.small, maxWidth: innerWidth, measureText }));
  const maxDescHeight = Math.max(...descriptions.map((block) => block.height));

  const stageRows = stages.map((stage) => attributes.map((label, idx) =>
    measureKeyValue({ label, value: stage.values[idx] }, { width: innerWidth, measureText, style: ATTRIBUTE_STYLE }),
  ));
  const rowHeights = attributes.map((_, rowIdx) => Math.max(...stageRows.map((rows) => rows[rowIdx].height)));

  const valuePills = stages.map((stage) => measurePill(formatAmount(stage.value), { size: "sm", measureText }));
  const periodBlocks = stages.map((stage) => wrapLines(stage.period, { style: TYPE_SCALE.smallStrong, maxWidth: panelWidth - 8, measureText }));
  const maxPeriodHeight = Math.max(...periodBlocks.map((block) => block.height));
  const xAxisLabelBlock = measureLines([xAxis.label], { style: TYPE_SCALE.smallStrong, measureText });

  // 4. Vertical layout inside every aligned panel.
  const descTop = headerHeight + PANEL.notchHeight + PANEL.descTopGap;
  const tableTop = descTop + maxDescHeight + PANEL.descToTableGap;
  const rowOffsets = [];
  let rowCursor = tableTop;
  for (let r = 0; r < attributes.length; r += 1) {
    rowOffsets.push(rowCursor);
    rowCursor += rowHeights[r] + (r < attributes.length - 1 ? PANEL.rowPadY * 2 + LINE_WIDTHS.hairline : 0);
  }
  const tableBottom = rowCursor;
  const plotZoneTop = evenCeil(tableBottom + PANEL.tableToPlotGap);
  const plotDataTop = plotZoneTop + PLOT.padTop;
  const plotDataBottom = plotZoneTop + PLOT.height - PLOT.padBottom;
  const panelHeight = plotZoneTop + PLOT.height;

  // 5. Horizontal panel placement & continuous monotone cubic spline.
  const panelsLeft = axisGutter;
  const panels = stages.map((stage, index) => {
    const x = panelsLeft + index * (panelWidth + panelGap);
    return {
      index,
      x,
      y: 0,
      width: panelWidth,
      height: panelHeight,
      cx: x + panelWidth / 2,
      stage,
      headerTitle: headerTitles[index],
      description: descriptions[index],
      rows: stageRows[index],
      pill: valuePills[index],
      periodBlock: periodBlocks[index],
    };
  });

  const panelsRight = panels.at(-1).x + panelWidth;
  const valueToY = (value) => plotDataBottom - scale.position(value) * (plotDataBottom - plotDataTop);
  const zeroY = scale.min <= 0 && scale.max >= 0 ? valueToY(0) : plotDataBottom;
  const baselineY = panelHeight;

  const stageCentersX = panels.map((panel) => panel.cx);
  const stageYs = stages.map((stage) => valueToY(stage.value));
  const interiorSlopes = monotoneTangents(stageCentersX, stageYs);

  const xStart = panelsLeft;
  const xEnd = panelsRight;
  const yStart = clamp(stageYs[0] - interiorSlopes[0] * PLOT.leftEdgeDamping * (stageCentersX[0] - xStart), plotDataTop, plotDataBottom);
  const yEnd = clamp(stageYs.at(-1) + interiorSlopes.at(-1) * PLOT.rightEdgeDamping * (xEnd - stageCentersX.at(-1)), plotDataTop, plotDataBottom);

  const curveXs = [xStart, ...stageCentersX, xEnd];
  const curveYs = [yStart, ...stageYs, yEnd];
  const curveSlopes = monotoneTangents(curveXs, curveYs);
  const curveD = hermiteCurvePath(curveXs, curveYs, curveSlopes);
  const areaD = `${curveD}L${roundCoordinate(xEnd)} ${roundCoordinate(baselineY)}L${roundCoordinate(xStart)} ${roundCoordinate(baselineY)}Z`;
  const curveYAt = (x) => evalHermite(curveXs, curveYs, curveSlopes, x);

  const plottedPanels = panels.map((panel, index) => {
    const cy = roundCoordinate(stageYs[index]);
    const pillRect = placeValuePill({
      cx: panel.cx,
      cy,
      pill: panel.pill,
      markerR,
      panelLeft: panel.x,
      panelRight: panel.x + panel.width,
      plotTop: plotZoneTop,
      baselineY,
      curveYAt,
    });
    return { ...panel, cy, pillRect };
  });

  // 6. Ticks, timeline rail, and schematic note.
  const yTicks = tickBlocks.map((tick) => ({
    ...tick,
    y: roundCoordinate(valueToY(tick.value)),
  }));

  const timelineY = evenCeil(panelHeight + TIMELINE.gapFromPanels);
  const axisStartX = panelsLeft;
  const axisEndX = panelsRight + TIMELINE.arrowOverhang;
  const periodTop = timelineY + TIMELINE.labelGap;
  const noteBlock = measureLines([localize(SCHEMATIC_NOTE)], { style: TYPE_SCALE.small, measureText });
  const noteTop = evenCeil(periodTop + maxPeriodHeight + TIMELINE.noteGap);

  const width = evenCeil(Math.max(axisEndX + TIMELINE.axisLabelGap + xAxisLabelBlock.width, panelsLeft + noteBlock.width));
  const height = evenCeil(noteTop + noteBlock.height);

  return {
    width,
    height,
    panelGap,
    headerHeight,
    descTop,
    rowOffsets,
    rowHeights,
    plotZoneTop,
    plotDataTop,
    plotDataBottom,
    zeroY: roundCoordinate(zeroY),
    baselineY,
    markerR,
    panelsLeft,
    panelsRight,
    panels: plottedPanels,
    yTicks,
    valueLabelBlock,
    curveD,
    areaD,
    timelineY,
    axisStartX,
    axisEndX,
    periodTop,
    xAxisLabelBlock,
    noteBlock,
    noteTop,
  };
}

export function StageCurveBody({ layout, options = {} }) {
  const theme = useTheme();
  const { colors } = theme;
  const isDark = theme.mode === "dark";
  const stageColors = seriesColors(layout.panels.length, {
    palette: options.palette?.length ? options.palette : colors.palette,
    theme,
  });
  const radius = theme.radius;
  const areaTopOpacity = isDark ? 0.34 : 0.32;
  const areaBottomOpacity = isDark ? 0.08 : 0.12;
  const panelWashMix = isDark ? 0.88 : 0.93;
  const ruleMix = isDark ? 0.72 : 0.78;
  const topTick = layout.yTicks.at(-1);
  const valueLabelY = roundCoordinate(topTick.y - topTick.block.height / 2 - layout.valueLabelBlock.height - 10);
  const valueLabelX = roundCoordinate(layout.panelsLeft - PLOT.axisToPanelGap);

  return (
    <g className="stage-panels-continuous-curve">
      <defs>
        {layout.panels.map((panel, index) => {
          const color = stageColors[index];
          const clipId = scopedId("stage-panel-clip", [index, panel.x, panel.y, panel.width, panel.height, radius]);
          const gradId = scopedId("stage-area-grad", [index, color, layout.plotDataTop, layout.baselineY, isDark ? 1 : 0]);
          const innerRadius = Math.max(0, radius - 1);
          return (
            <React.Fragment key={panel.index}>
              <clipPath id={clipId}>
                <path d={roundedRectPath({ x: panel.x + 1, y: panel.y + 1, width: panel.width - 2, height: panel.height - 2, radius: innerRadius })} />
              </clipPath>
              <linearGradient id={gradId} x1="0" y1={layout.plotDataTop} x2="0" y2={layout.baselineY} gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor={color} stopOpacity={areaTopOpacity} />
                <stop offset="100%" stopColor={color} stopOpacity={areaBottomOpacity} />
              </linearGradient>
            </React.Fragment>
          );
        })}
      </defs>

      {/* Left Y-axis label and ticks */}
      <TextLines textLines={layout.valueLabelBlock} x={valueLabelX} y={valueLabelY} anchor="end" textColor={colors.muted} />
      {layout.yTicks.map((tick) => {
        const tickRight = layout.panelsLeft - PLOT.axisToPanelGap;
        const tickLeft = tickRight - PLOT.tickLength;
        const labelY = roundCoordinate(tick.y - tick.block.height / 2);
        return (
          <g key={tick.value} className="stage-curve-y-tick">
            <TextLines textLines={tick.block} x={tickLeft - PLOT.tickGap} y={labelY} anchor="end" textColor={colors.muted} />
            <line x1={tickLeft} y1={tick.y} x2={tickRight} y2={tick.y} stroke={colors.line} strokeWidth={LINE_WIDTHS.hairline} />
          </g>
        );
      })}

      {/* Stage panels, upper metric tables, and clipped continuous curve */}
      {layout.panels.map((panel, index) => {
        const color = stageColors[index];
        const panelFill = mixHex(color, colors.surface, panelWashMix);
        const panelBorder = mixHex(color, colors.edge, 0.55);
        const rowRuleColor = mixHex(color, colors.surface, ruleMix);
        const headerInk = textOn(color);
        const valueInk = accentShade(color, theme);
        const clipId = scopedId("stage-panel-clip", [index, panel.x, panel.y, panel.width, panel.height, radius]);
        const gradId = scopedId("stage-area-grad", [index, color, layout.plotDataTop, layout.baselineY, isDark ? 1 : 0]);
        const badgeDims = badgeDimensions(PANEL.badgeSize);
        const badgeX = roundCoordinate(panel.x + PANEL.padX);
        const badgeY = roundCoordinate(panel.y + (layout.headerHeight - badgeDims.badgeSize) / 2);
        const titleX = roundCoordinate(badgeX + badgeDims.badgeSize + PANEL.headerGap);
        const titleY = roundCoordinate(panel.y + (layout.headerHeight - panel.headerTitle.height) / 2);
        const dropStartY = roundCoordinate(panel.cy + layout.markerR + PLOT.dropLineGap);
        const hasDropLine = layout.baselineY - dropStartY >= 6;

        return (
          <g key={panel.index} className="stage-panel">
            <Surface
              x={panel.x}
              y={panel.y}
              width={panel.width}
              height={panel.height}
              fill={panelFill}
              border={panelBorder}
              borderWidth={LINE_WIDTHS.hairline}
              radius={radius}
              lift={false}
              finish="flat"
            />

            {/* Clipped gridlines, continuous area fill, and continuous curve stroke */}
            <g clipPath={`url(#${clipId})`}>
              {layout.yTicks.map((tick) => (
                <line
                  key={tick.value}
                  x1={panel.x}
                  y1={tick.y}
                  x2={panel.x + panel.width}
                  y2={tick.y}
                  stroke={colors.edge}
                  strokeWidth={LINE_WIDTHS.hairline}
                  strokeDasharray="2 3"
                  strokeOpacity={0.7}
                />
              ))}
              <path d={layout.areaD} fill={`url(#${gradId})`} />
              <path d={layout.curveD} fill="none" stroke={color} strokeWidth={PLOT.strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
            </g>

            {/* Solid notched header band */}
            <path
              d={headerBandPath({
                x: panel.x,
                y: panel.y,
                width: panel.width,
                height: layout.headerHeight,
                radius,
                notchHalfWidth: PANEL.notchHalfWidth,
                notchHeight: PANEL.notchHeight,
              })}
              fill={color}
            />
            <Badge
              icon={panel.stage.icon}
              x={badgeX}
              y={badgeY}
              size={PANEL.badgeSize}
              color={color}
              variant="tint"
              radius="full"
              shell={false}
              borderStyle="none"
            />
            <TextLines textLines={panel.headerTitle} x={titleX} y={titleY} textColor={headerInk} />

            {/* Stage description */}
            <TextLines textLines={panel.description} x={panel.x + PANEL.padX} y={layout.descTop} textColor={colors.body} />

            {/* Aligned attribute key-value rows */}
            {panel.rows.map((row, rowIndex) => (
              <g key={rowIndex}>
                <KeyValue keyValue={row} x={panel.x + PANEL.padX} y={layout.rowOffsets[rowIndex]} mutedColor={colors.muted} textColor={valueInk} />
                {rowIndex < panel.rows.length - 1 ? (
                  <Divider
                    x={panel.x + PANEL.padX}
                    y={roundCoordinate(layout.rowOffsets[rowIndex] + layout.rowHeights[rowIndex] + PANEL.rowPadY)}
                    length={panel.width - PANEL.padX * 2}
                    color={rowRuleColor}
                    lineWidth={LINE_WIDTHS.hairline}
                    dash="dotted"
                  />
                ) : null}
              </g>
            ))}

            {/* Vertical dashed drop line, curve marker, and value pill */}
            {hasDropLine ? (
              <Connector
                x1={roundCoordinate(panel.cx)}
                y1={dropStartY}
                x2={roundCoordinate(panel.cx)}
                y2={roundCoordinate(layout.baselineY - 1)}
                color={colors.surface}
                lineWidth={LINE_WIDTHS.regular}
                dash="dotted"
                cap="round"
                lineOpacity={0.95}
              />
            ) : null}
            <Marker x={roundCoordinate(panel.cx)} y={panel.cy} size="md" kind="ring" color={color} backdrop={panelFill} />
            <Pill pill={panel.pill} x={panel.pillRect.x} y={panel.pillRect.y} color={color} variant="solid" backdrop={panelFill} />
          </g>
        );
      })}

      {/* Synchronized bottom timeline rail */}
      <g className="stage-curve-timeline">
        <circle cx={roundCoordinate(layout.axisStartX + TIMELINE.startDotRadius)} cy={layout.timelineY} r={TIMELINE.startDotRadius} fill={colors.strong} />
        <Connector
          x1={roundCoordinate(layout.axisStartX + TIMELINE.startDotRadius * 2)}
          y1={layout.timelineY}
          x2={roundCoordinate(layout.axisEndX)}
          y2={layout.timelineY}
          color={colors.strong}
          lineWidth={LINE_WIDTHS.regular}
          head={{ length: CONNECTOR_HEAD.length, halfWidth: CONNECTOR_HEAD.halfWidth - 1 }}
          headStyle="filled"
        />
        {layout.panels.slice(0, -1).map((panel) => {
          const tickX = roundCoordinate(panel.x + panel.width + layout.panelGap / 2);
          return (
            <line
              key={panel.index}
              x1={tickX}
              y1={layout.timelineY - TIMELINE.boundaryTickHalf}
              x2={tickX}
              y2={layout.timelineY + TIMELINE.boundaryTickHalf}
              stroke={colors.line}
              strokeWidth={LINE_WIDTHS.hairline}
            />
          );
        })}
        {layout.panels.map((panel) => (
          <TextLines
            key={panel.index}
            textLines={panel.periodBlock}
            x={roundCoordinate(panel.cx)}
            y={layout.periodTop}
            anchor="middle"
            textColor={colors.muted}
          />
        ))}
        <text
          x={roundCoordinate(layout.axisEndX + TIMELINE.axisLabelGap)}
          y={centeredBaseline(layout.timelineY - layout.xAxisLabelBlock.height / 2, layout.xAxisLabelBlock.style)}
          fontSize={layout.xAxisLabelBlock.style.size}
          fontWeight={FONT_WEIGHTS.bold}
          fill={colors.strong}
        >
          {layout.xAxisLabelBlock.lines[0]}
        </text>
      </g>

      {/* Schematic spacing note */}
      <TextLines textLines={layout.noteBlock} x={layout.panelsLeft} y={layout.noteTop} textColor={colors.muted} />
    </g>
  );
}

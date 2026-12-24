import React from "react";
import {
  englishLabels,
  FONT_WEIGHTS,
  LINE_WIDTHS,
  Surface,
  TYPE_SCALE,
  TextLines,
  amountFormatter,
  centeredBaseline,
  evenCeil,
  mixHex,
  roundCoordinate,
  scopedId,
  seriesColors,
  styleGeometry,
  styleText,
  useTheme,
  valueScale,
  wordFitWidth,
  wrapEyebrow,
  wrapLines,
} from "svgdiagram-ai/kit";

// Concentric 180-degree hairpin conduit and horizontal bar track geometry.
const HAIRPIN = Object.freeze({
  barH: 18,
  ringGap: 11,
  innerR: 26,
  minPlotW: 256,
  axisGap: 18,
  valueGap: 10,
  bottomLabelGap: 12,
  padX: 16,
  padY: 16,
});

// Optional right-side breakdown panel geometry.
const PANEL = Object.freeze({
  gap: 28,
  padX: 18,
  padY: 16,
  baseWidth: 232,
  maxWidth: 264,
  swatchR: 4.5,
  swatchGap: 8,
  headerGap: 12,
  rowGap: 12,
  descGap: 3,
});

function formatValue(val, fmt, unit, localize) {
  const num = fmt(val);
  if (!unit) return num;
  return unit === "%" ? `${num}${localize.percent}` : `${num} ${unit}`;
}

function buildConduitPath(zeroX, cy, r, barH) {
  const halfH = barH / 2;
  const rOut = roundCoordinate(r + halfH);
  const rIn = roundCoordinate(r - halfH);
  const x = roundCoordinate(zeroX);
  const yTopOut = roundCoordinate(cy - rOut);
  const yTopIn = roundCoordinate(cy - rIn);
  const yBotOut = roundCoordinate(cy + rOut);
  const yBotIn = roundCoordinate(cy + rIn);
  const capR = roundCoordinate(halfH);

  return [
    `M ${x} ${yTopOut}`,
    `A ${rOut} ${rOut} 0 0 0 ${x} ${yBotOut}`,
    `A ${capR} ${capR} 0 0 0 ${x} ${yBotIn}`,
    `A ${rIn} ${rIn} 0 0 1 ${x} ${yTopIn}`,
    "Z",
  ].join(" ");
}

function buildConduitHighlightPath(zeroX, cy, r, barH) {
  const rHi = roundCoordinate(r + barH / 2 - 2.2);
  const x = roundCoordinate(zeroX);
  return `M ${x} ${roundCoordinate(cy - rHi)} A ${rHi} ${rHi} 0 0 0 ${x} ${roundCoordinate(cy + rHi)}`;
}

export function layoutHairpinArcBars(parameters, measureText, options = {}, localize = englishLabels) {
  const { bars, unit } = parameters;
  const count = bars.length;
  const hasDescriptions = bars[0].description !== undefined;
  const geom = styleGeometry(options);
  const typography = styleText(options);

  const labelStyle = {
    ...TYPE_SCALE.bodyStrong,
    size: 13,
    lineSpacing: 17,
  };
  const valueStyle = {
    ...TYPE_SCALE.bodyStrong,
    size: 13,
    lineSpacing: 17,
  };
  const tickStyle = TYPE_SCALE.small;
  const descStyle = TYPE_SCALE.small;

  // 1. Exact shared numeric scale anchored at 0.
  const values = bars.map((b) => b.value);
  const scale = valueScale([0, ...values], { ticks: 5 });
  const fmt = amountFormatter([...values, ...scale.ticks], undefined, localize.language);

  const tickItems = scale.ticks.map((tick) => {
    const text = formatValue(tick, fmt, unit, localize);
    const width = measureText(text, tickStyle);
    return { tick, text, width, frac: scale.position(tick) };
  });

  // Ensure plot width clears all tick labels without crowding.
  const minTickLen = scale.minimumLength(
    tickItems.map((t) => t.width),
    18,
  );
  const plotWidth = evenCeil(Math.max(HAIRPIN.minPlotW, minTickLen));

  // 2. Measure category labels and exact value labels.
  const measuredBars = bars.map((bar, index) => {
    // bars[0] is topmost/outermost (ringIdx = count - 1), bars[count - 1] is innermost (ringIdx = 0).
    const ringIdx = count - 1 - index;
    const valueText = formatValue(bar.value, fmt, unit, localize);
    const valueWidth = measureText(valueText, valueStyle);
    const labelWidth = measureText(bar.label, labelStyle);
    const frac = scale.position(bar.value);
    const barLength = bar.value === 0 ? 0 : roundCoordinate(frac * plotWidth);
    return { index, ringIdx, bar, valueText, valueWidth, labelWidth, frac, barLength };
  });

  const maxValW = Math.max(...measuredBars.map((b) => b.valueWidth));
  const maxBotLabelW = Math.max(...measuredBars.map((b) => b.labelWidth));
  const lastTickHalfW = tickItems[tickItems.length - 1].width / 2;

  // 3. Concentric hairpin geometry.
  const pitch = HAIRPIN.barH + HAIRPIN.ringGap;
  const outerRingR = HAIRPIN.innerR + (count - 1) * pitch;
  const outerEdgeR = outerRingR + HAIRPIN.barH / 2;

  const axisLabelH = tickStyle.lineSpacing;
  const zeroX = evenCeil(HAIRPIN.padX + outerEdgeR + 4);
  const topZoneTop = evenCeil(HAIRPIN.padY + axisLabelH + HAIRPIN.axisGap);
  const cy = roundCoordinate(topZoneTop + outerEdgeR);

  const chartRightEdge = evenCeil(
    Math.max(
      zeroX + plotWidth + Math.max(maxValW + HAIRPIN.valueGap, lastTickHalfW + 4),
      zeroX + HAIRPIN.barH / 2 + HAIRPIN.bottomLabelGap + maxBotLabelW + 8,
    ),
  );
  const chartBottom = evenCeil(cy + outerEdgeR + HAIRPIN.padY);

  // 4. Optional right-side breakdown panel.
  let panel = null;
  if (hasDescriptions) {
    let textW = PANEL.baseWidth;
    for (const item of measuredBars) {
      textW = Math.max(
        textW,
        wordFitWidth(item.bar.description, descStyle, { maxWidth: PANEL.baseWidth, wordCap: PANEL.maxWidth, measureText }),
      );
    }
    textW = evenCeil(Math.min(PANEL.maxWidth, textW));
    const eyebrow = wrapEyebrow(localize("BREAKDOWN"), { maxWidth: textW, measureText });

    const panelX = evenCeil(chartRightEdge + PANEL.gap + geom.spacing);
    const panelW = evenCeil(textW + PANEL.padX * 2);

    const rows = measuredBars.map((item) => {
      const descBlock = wrapLines(item.bar.description, { style: descStyle, maxWidth: textW, wordCap: textW, measureText });
      const rowH = evenCeil(labelStyle.lineSpacing + PANEL.descGap + descBlock.height);
      return { ...item, descBlock, rowH };
    });

    const contentH =
      eyebrow.height
      + PANEL.headerGap
      + rows.reduce((sum, r) => sum + r.rowH, 0)
      + (rows.length - 1) * PANEL.rowGap;
    const panelH = evenCeil(contentH + PANEL.padY * 2);
    const totalH = Math.max(chartBottom, panelH + HAIRPIN.padY * 2);
    const panelY = roundCoordinate((totalH - panelH) / 2);

    let curY = panelY + PANEL.padY + eyebrow.height + PANEL.headerGap;
    const placedRows = rows.map((r) => {
      const rowTop = roundCoordinate(curY);
      const descTop = roundCoordinate(rowTop + labelStyle.lineSpacing + PANEL.descGap);
      curY += r.rowH + PANEL.rowGap;
      return {
        ...r,
        rowTop,
        descTop,
        swatchX: roundCoordinate(panelX + PANEL.padX + PANEL.swatchR),
        swatchY: roundCoordinate(rowTop + labelStyle.lineSpacing / 2),
        labelX: roundCoordinate(panelX + PANEL.padX + PANEL.swatchR * 2 + PANEL.swatchGap),
        valueX: roundCoordinate(panelX + panelW - PANEL.padX),
        descX: roundCoordinate(panelX + PANEL.padX),
      };
    });

    panel = {
      x: panelX,
      y: panelY,
      width: panelW,
      height: panelH,
      eyebrow,
      eyebrowX: roundCoordinate(panelX + PANEL.padX),
      eyebrowY: roundCoordinate(panelY + PANEL.padY),
      rows: placedRows,
    };
  }

  const height = panel ? evenCeil(Math.max(chartBottom, panel.y + panel.height + HAIRPIN.padY)) : chartBottom;
  const width = panel ? evenCeil(panel.x + panel.width + HAIRPIN.padX) : evenCeil(chartRightEdge + HAIRPIN.padX);

  // 5. Finalize bar & conduit paths.
  const barItems = measuredBars.map((item) => {
    const r = HAIRPIN.innerR + item.ringIdx * pitch;
    const topCenterY = roundCoordinate(cy - r);
    const botCenterY = roundCoordinate(cy + r);
    const topBarY = roundCoordinate(topCenterY - HAIRPIN.barH / 2);
    const barEndX = roundCoordinate(zeroX + item.barLength);
    const conduitD = buildConduitPath(zeroX, cy, r, HAIRPIN.barH);
    const highlightD = buildConduitHighlightPath(zeroX, cy, r, HAIRPIN.barH);
    const botLabelX = roundCoordinate(zeroX + HAIRPIN.barH / 2 + HAIRPIN.bottomLabelGap);
    const botLabelY = centeredBaseline(botCenterY - labelStyle.lineSpacing / 2, labelStyle);
    const valLabelX = roundCoordinate(barEndX + HAIRPIN.valueGap);
    const valLabelY = centeredBaseline(topCenterY - valueStyle.lineSpacing / 2, valueStyle);

    return {
      ...item,
      r,
      topCenterY,
      botCenterY,
      topBarY,
      barEndX,
      conduitD,
      highlightD,
      botLabelX,
      botLabelY,
      valLabelX,
      valLabelY,
    };
  });

  const gridTopY = roundCoordinate(topZoneTop - 6);
  const gridBotY = roundCoordinate(cy - HAIRPIN.innerR + HAIRPIN.barH / 2 + 6);
  const ticks = tickItems.map((t) => ({
    ...t,
    x: roundCoordinate(zeroX + t.frac * plotWidth),
    labelY: centeredBaseline(HAIRPIN.padY, tickStyle),
  }));

  return {
    width,
    height,
    zeroX,
    cy,
    plotWidth,
    barH: HAIRPIN.barH,
    gridTopY,
    gridBotY,
    labelStyle,
    valueStyle,
    tickStyle,
    ticks,
    bars: barItems,
    panel,
  };
}

export function HairpinArcBarsBody({ layout, options = {} }) {
  const theme = useTheme();
  const { colors } = theme;
  const isDark = theme.mode === "dark";

  const barColors = seriesColors(layout.bars.length, {
    palette: options.palette?.length ? options.palette : colors.palette,
    theme,
  });

  return (
    <g className="chart-hairpin-arc-bars">
      <defs>
        {layout.bars.map((item, index) => {
          const color = barColors[index];
          const conduitSoft = mixHex(color, colors.surface, isDark ? 0.62 : 0.68);
          const conduitMid = mixHex(color, colors.surface, isDark ? 0.36 : 0.42);
          const barLit = mixHex(color, "#ffffff", isDark ? 0.08 : 0.12);
          const barDeep = mixHex(color, colors.strong, isDark ? 0.22 : 0.1);
          const conduitGradId = scopedId("hairpin-conduit", [index, color, layout.cy, isDark ? 1 : 0]);
          const barGradId = scopedId("hairpin-bar", [index, color, item.topBarY, isDark ? 1 : 0]);
          return (
            <React.Fragment key={`defs-${index}`}>
              <linearGradient
                id={conduitGradId}
                x1="0"
                y1={roundCoordinate(layout.cy + item.r)}
                x2="0"
                y2={roundCoordinate(layout.cy - item.r)}
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor={conduitSoft} />
                <stop offset="100%" stopColor={conduitMid} />
              </linearGradient>
              <linearGradient
                id={barGradId}
                x1="0"
                y1={item.topBarY}
                x2="0"
                y2={roundCoordinate(item.topBarY + layout.barH)}
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor={barLit} />
                <stop offset="52%" stopColor={color} />
                <stop offset="100%" stopColor={barDeep} />
              </linearGradient>
            </React.Fragment>
          );
        })}
      </defs>

      {/* Layer 1: Shared numeric scale gridlines and top axis tick labels */}
      <g className="hairpin-scale">
        {layout.ticks.map((t, idx) => (
          <g key={`tick-${idx}`}>
            <line
              x1={t.x}
              y1={layout.gridTopY}
              x2={t.x}
              y2={layout.gridBotY}
              stroke={idx === 0 ? colors.line : colors.edge}
              strokeWidth={idx === 0 ? LINE_WIDTHS.light : LINE_WIDTHS.hairline}
              strokeDasharray={idx === 0 ? undefined : "3 3"}
            />
            <text
              x={t.x}
              y={t.labelY}
              textAnchor="middle"
              fontSize={layout.tickStyle.size}
              fontWeight={idx === 0 ? FONT_WEIGHTS.bold : FONT_WEIGHTS.regular}
              fill={idx === 0 ? colors.strong : colors.muted}
            >
              {t.text}
            </text>
          </g>
        ))}
      </g>

      {/* Layer 2: Concentric 180-degree hairpin routing conduits (left of zero-baseline) */}
      <g className="hairpin-conduits">
        {layout.bars.map((item, index) => {
          const color = barColors[index];
          const conduitGradId = scopedId("hairpin-conduit", [index, color, layout.cy, isDark ? 1 : 0]);
          return (
            <g key={`conduit-${item.index}`}>
              <path d={item.conduitD} fill={`url(#${conduitGradId})`} />
              <path
                d={item.highlightD}
                fill="none"
                stroke="#ffffff"
                strokeOpacity={isDark ? 0.12 : 0.34}
                strokeWidth={1.2}
                strokeLinecap="round"
              />
              {/* Crisp bottom entry dot seated inside the rounded conduit mouth */}
              <circle
                cx={layout.zeroX}
                cy={item.botCenterY}
                r={3.5}
                fill={color}
              />
              {/* Aligned bottom category label */}
              <text
                x={item.botLabelX}
                y={item.botLabelY}
                textAnchor="start"
                fontSize={layout.labelStyle.size}
                fontWeight={layout.labelStyle.weight}
                fill={colors.strong}
              >
                {item.bar.label}
              </text>
            </g>
          );
        })}
      </g>

      {/* Layer 3: Exact-scale horizontal bars extending rightward from zeroX */}
      <g className="hairpin-bars">
        {layout.bars.map((item, index) => {
          const color = barColors[index];
          const barGradId = scopedId("hairpin-bar", [index, color, item.topBarY, isDark ? 1 : 0]);
          return (
            <g key={`bar-${item.index}`}>
              {item.barLength > 0 ? (
                <rect
                  x={layout.zeroX}
                  y={item.topBarY}
                  width={item.barLength}
                  height={layout.barH}
                  fill={`url(#${barGradId})`}
                />
              ) : (
                <line
                  x1={layout.zeroX}
                  y1={item.topBarY}
                  x2={layout.zeroX}
                  y2={roundCoordinate(item.topBarY + layout.barH)}
                  stroke={color}
                  strokeWidth={2.5}
                />
              )}
              <text
                x={item.valLabelX}
                y={item.valLabelY}
                textAnchor="start"
                fontSize={layout.valueStyle.size}
                fontWeight={FONT_WEIGHTS.bold}
                fill={colors.strong}
              >
                {item.valueText}
              </text>
            </g>
          );
        })}
      </g>

      {/* Layer 4: Optional right-side structured breakdown panel */}
      {layout.panel ? (
        <g className="hairpin-breakdown-panel">
          <Surface
            x={layout.panel.x}
            y={layout.panel.y}
            width={layout.panel.width}
            height={layout.panel.height}
            fill={colors.soft}
            border={colors.edge}
            radius={12}
          />
          <TextLines
            textLines={layout.panel.eyebrow}
            x={layout.panel.eyebrowX}
            y={layout.panel.eyebrowY}
            anchor="start"
            textColor={colors.muted}
          />
          {layout.panel.rows.map((row, index) => {
            const color = barColors[index];
            const headerY = centeredBaseline(row.rowTop, layout.labelStyle);
            return (
              <g key={`panel-row-${row.index}`}>
                <circle cx={row.swatchX} cy={row.swatchY} r={PANEL.swatchR} fill={color} />
                <text
                  x={row.labelX}
                  y={headerY}
                  textAnchor="start"
                  fontSize={layout.labelStyle.size}
                  fontWeight={FONT_WEIGHTS.bold}
                  fill={colors.strong}
                >
                  {row.bar.label}
                </text>
                <text
                  x={row.valueX}
                  y={headerY}
                  textAnchor="end"
                  fontSize={layout.valueStyle.size}
                  fontWeight={FONT_WEIGHTS.bold}
                  fill={isDark ? mixHex(color, "#ffffff", 0.25) : mixHex(color, colors.strong, 0.2)}
                >
                  {row.valueText}
                </text>
                <TextLines
                  textLines={row.descBlock}
                  x={row.descX}
                  y={row.descTop}
                  anchor="start"
                  textColor={colors.muted}
                />
              </g>
            );
          })}
        </g>
      ) : null}
    </g>
  );
}

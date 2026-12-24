import React from "react";
import {
  englishLabels,
  FONT_WEIGHTS,
  LINE_WIDTHS,
  Surface,
  TYPE_SCALE,
  TextLines,
  accentShade,
  amountFormatter,
  evenCeil,
  measureLines,
  mixHex,
  roundCoordinate,
  scopedId,
  seriesColors,
  styleGeometry,
  styleText,
  useTheme,
  wordFitWidth, wrapLines,
} from "svgdiagram-ai/kit";

// Cylindrical 3D battery cell geometry: outer shell, metallic end caps, terminal nub, and inner charge chamber.
const CELL = Object.freeze({
  radiusX: 46,
  radiusY: 11,
  innerRadiusX: 39,
  innerRadiusY: 9,
  chamberHeight: 156,
  capHeight: 14,
  nubRadiusX: 17,
  nubRadiusY: 5,
  nubHeight: 10,
  readoutGap: 14,
  shadowGap: 12,
  cardGap: 16,
  topPad: 6,
});

// Column spacing, calibrated left scale gutter, and bottom caption card geometry.
const LAYOUT = Object.freeze({
  minColWidth: 186,
  colGap: 20,
  tickLength: 6,
  tickGap: 7,
  axisToCellsGap: 14,
  cardPadX: 14,
  cardPadY: 12,
  cardTopBar: 3,
  cardTitleGap: 6,
  cardRadius: 10,
});

const SCALE_TICKS = Object.freeze([0, 25, 50, 75, 100]);

// Cylindrical body path between two horizontal ellipses at yTop and yBottom with radii (rx, ry).
function cylinderSidePath(cx, yTop, yBottom, rx, ry) {
  const xL = roundCoordinate(cx - rx);
  const xR = roundCoordinate(cx + rx);
  const yT = roundCoordinate(yTop);
  const yB = roundCoordinate(yBottom);
  return `M${xL} ${yT}V${yB}A${rx} ${ry} 0 0 0 ${xR} ${yB}V${yT}A${rx} ${ry} 0 0 1 ${xL} ${yT}Z`;
}

// Front half-ellipse arc for subtle rim highlights and glass graduations.
function frontArcPath(cx, y, rx, ry) {
  const xL = roundCoordinate(cx - rx);
  const xR = roundCoordinate(cx + rx);
  const yy = roundCoordinate(y);
  return `M${xL} ${yy}A${rx} ${ry} 0 0 0 ${xR} ${yy}`;
}

export function layoutCylindricalBattery(parameters, measureText, options = {}, localize = englishLabels) {
  const { bars } = parameters;
  const geom = styleGeometry(options);
  const typography = styleText(options);
  const readoutStyle = { size: 28, weight: FONT_WEIGHTS.bold, lineSpacing: 32 };
  const titleStyle = { ...TYPE_SCALE.title, size: Math.min(15, typography.title.size), lineSpacing: Math.min(20, typography.title.lineSpacing) };
  const descStyle = TYPE_SCALE.small;
  const colGap = LAYOUT.colGap + geom.spacing * 6;

  const formatPct = amountFormatter([...bars.map((b) => b.progressPercent), ...SCALE_TICKS], { suffix: "%" }, localize.language);

  // 1. Left percentage scale gutter (0%, 25%, 50%, 75%, 100%).
  const tickBlocks = SCALE_TICKS.map((pct) => ({
    pct,
    block: measureLines([formatPct(pct)], { style: TYPE_SCALE.small, measureText }),
  }));
  const maxTickW = Math.max(...tickBlocks.map((t) => t.block.width));
  const axisGutter = evenCeil(maxTickW + LAYOUT.tickGap + LAYOUT.tickLength + LAYOUT.axisToCellsGap);

  // 2. Column width sized for crisp caption cards and spacious battery separation.
  const baseColW = bars.length <= 3 ? 216 : bars.length === 4 ? 196 : 186;
  const baseTextWidth = Math.max(LAYOUT.minColWidth, baseColW) - LAYOUT.cardPadX * 2;
  const textWidths = bars.flatMap(({ label, description }) => [
    wordFitWidth(label, titleStyle, { maxWidth: baseTextWidth, wordCap: Infinity, measureText }),
    wordFitWidth(description, descStyle, { maxWidth: baseTextWidth, wordCap: Infinity, measureText }),
  ]);
  const colWidth = evenCeil(Math.max(...textWidths) + LAYOUT.cardPadX * 2);
  const cardTextW = colWidth - LAYOUT.cardPadX * 2;

  // 3. Vertical geometry of the battery stack (readout -> nub -> top cap -> exact 0..100% chamber -> bottom cap -> card).
  const readoutY = CELL.topPad;
  const nubTopY = evenCeil(readoutY + readoutStyle.lineSpacing + CELL.readoutGap);
  const topCapTopY = nubTopY + CELL.nubHeight;
  const chamberTopY = topCapTopY + CELL.capHeight;
  const chamberBottomY = chamberTopY + CELL.chamberHeight;
  const bottomCapBottomY = chamberBottomY + CELL.capHeight;
  const shadowY = roundCoordinate(bottomCapBottomY + CELL.radiusY + CELL.shadowGap);
  const cardTopY = evenCeil(shadowY + CELL.cardGap);

  const pctToY = (pct) => roundCoordinate(chamberBottomY - (pct / 100) * CELL.chamberHeight);

  const ticks = tickBlocks.map((t) => ({
    ...t,
    y: pctToY(t.pct),
  }));

  // 4. Measure every battery's readout, exact datum plane, and caption card.
  const items = bars.map((bar, index) => {
    const x = axisGutter + index * (colWidth + colGap);
    const cx = roundCoordinate(x + colWidth / 2);
    const readoutBlock = measureLines([formatPct(bar.progressPercent)], { style: readoutStyle, measureText });
    const titleBlock = wrapLines(bar.label, { style: titleStyle, maxWidth: cardTextW, measureText });
    const descBlock = wrapLines(bar.description, { style: descStyle, maxWidth: cardTextW, measureText });
    const cardHeight = evenCeil(LAYOUT.cardTopBar + LAYOUT.cardPadY * 2 + titleBlock.height + LAYOUT.cardTitleGap + descBlock.height);
    const fillTopY = pctToY(bar.progressPercent);
    return {
      index,
      x,
      cx,
      bar,
      readoutBlock,
      titleBlock,
      descBlock,
      cardHeight,
      fillTopY,
    };
  });

  const maxCardHeight = Math.max(...items.map((item) => item.cardHeight));
  const cellsRight = items.at(-1).x + colWidth;
  const width = evenCeil(cellsRight + 4);
  const height = evenCeil(cardTopY + maxCardHeight + 2);

  return {
    width,
    height,
    axisGutter,
    colWidth,
    readoutY,
    nubTopY,
    topCapTopY,
    chamberTopY,
    chamberBottomY,
    bottomCapBottomY,
    shadowY,
    cardTopY,
    maxCardHeight,
    cellsRight,
    ticks,
    items,
  };
}

export function CylindricalBatteryBody({ layout, options = {} }) {
  const theme = useTheme();
  const { colors } = theme;
  const isDark = theme.mode === "dark";
  const itemColors = seriesColors(layout.items.length, {
    palette: options.palette?.length ? options.palette : colors.palette,
    theme,
  });

  const metalDark = isDark ? "#334155" : "#1e293b";
  const metalMid = isDark ? "#64748b" : "#475569";
  const metalLight = isDark ? "#94a3b8" : "#cbd5e1";
  const glassTint = isDark ? "#1e293b" : "#e2e8f0";

  return (
    <g className="chart-cylindrical-battery-levels">
      <defs>
        {layout.items.map((item, index) => {
          const color = itemColors[index];
          const metalGradId = scopedId("batt-metal", [index, item.cx, isDark ? 1 : 0]);
          const nubGradId = scopedId("batt-nub", [index, item.cx, isDark ? 1 : 0]);
          const glassGradId = scopedId("batt-glass", [index, item.cx, isDark ? 1 : 0]);
          const fillGradId = scopedId("batt-fill", [index, color, item.cx, isDark ? 1 : 0]);
          const cardClipId = scopedId("batt-card-clip", [index, item.x, layout.cardTopY, layout.colWidth, layout.maxCardHeight]);
          return (
            <React.Fragment key={item.index}>
              <linearGradient id={metalGradId} x1={item.cx - CELL.radiusX} y1="0" x2={item.cx + CELL.radiusX} y2="0" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor={metalDark} />
                <stop offset="28%" stopColor={metalLight} />
                <stop offset="56%" stopColor={metalMid} />
                <stop offset="100%" stopColor={metalDark} />
              </linearGradient>
              <linearGradient id={nubGradId} x1={item.cx - CELL.nubRadiusX} y1="0" x2={item.cx + CELL.nubRadiusX} y2="0" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor={metalDark} />
                <stop offset="32%" stopColor={metalLight} />
                <stop offset="100%" stopColor={metalDark} />
              </linearGradient>
              <linearGradient id={glassGradId} x1={item.cx - CELL.radiusX} y1="0" x2={item.cx + CELL.radiusX} y2="0" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor={glassTint} stopOpacity={isDark ? 0.55 : 0.72} />
                <stop offset="24%" stopColor={colors.surface} stopOpacity={isDark ? 0.25 : 0.92} />
                <stop offset="68%" stopColor={glassTint} stopOpacity={isDark ? 0.32 : 0.42} />
                <stop offset="100%" stopColor={glassTint} stopOpacity={isDark ? 0.62 : 0.78} />
              </linearGradient>
              <linearGradient id={fillGradId} x1={item.cx - CELL.innerRadiusX} y1="0" x2={item.cx + CELL.innerRadiusX} y2="0" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor={mixHex(color, colors.strong, 0.14)} />
                <stop offset="28%" stopColor={mixHex(color, "#ffffff", 0.22)} />
                <stop offset="68%" stopColor={color} />
                <stop offset="100%" stopColor={mixHex(color, colors.strong, 0.24)} />
              </linearGradient>
              <clipPath id={cardClipId}>
                <rect x={item.x} y={layout.cardTopY} width={layout.colWidth} height={layout.maxCardHeight} rx={LAYOUT.cardRadius} />
              </clipPath>
            </React.Fragment>
          );
        })}
      </defs>

      {/* Shared left 0–100% scale ticks and faint horizontal reference lines */}
      {layout.ticks.map((tick) => {
        const tickRight = layout.axisGutter - LAYOUT.axisToCellsGap;
        const tickLeft = tickRight - LAYOUT.tickLength;
        const labelY = roundCoordinate(tick.y - tick.block.height / 2);
        return (
          <g key={tick.pct} className="battery-scale-tick">
            <TextLines textLines={tick.block} x={tickLeft - LAYOUT.tickGap} y={labelY} anchor="end" textColor={colors.muted} />
            <line x1={tickLeft} y1={tick.y} x2={tickRight} y2={tick.y} stroke={colors.line} strokeWidth={LINE_WIDTHS.hairline} />
            <line
              x1={layout.axisGutter}
              y1={tick.y}
              x2={layout.cellsRight}
              y2={tick.y}
              stroke={colors.edge}
              strokeWidth={LINE_WIDTHS.hairline}
              strokeDasharray={tick.pct === 0 || tick.pct === 100 ? undefined : "3 4"}
              strokeOpacity={tick.pct === 0 || tick.pct === 100 ? 0.75 : 0.55}
            />
          </g>
        );
      })}

      {/* Cylindrical 3D battery cells and bottom caption cards */}
      {layout.items.map((item, index) => {
        const color = itemColors[index];
        const shade = accentShade(color, theme);
        const meniscusTopFill = mixHex(color, "#ffffff", isDark ? 0.28 : 0.36);
        const meniscusRim = mixHex(color, "#ffffff", 0.55);
        const metalGradId = scopedId("batt-metal", [index, item.cx, isDark ? 1 : 0]);
        const nubGradId = scopedId("batt-nub", [index, item.cx, isDark ? 1 : 0]);
        const glassGradId = scopedId("batt-glass", [index, item.cx, isDark ? 1 : 0]);
        const fillGradId = scopedId("batt-fill", [index, color, item.cx, isDark ? 1 : 0]);
        const cardClipId = scopedId("batt-card-clip", [index, item.x, layout.cardTopY, layout.colWidth, layout.maxCardHeight]);
        const pct = item.bar.progressPercent;

        const titleY = roundCoordinate(layout.cardTopY + LAYOUT.cardTopBar + LAYOUT.cardPadY);
        const descY = roundCoordinate(titleY + item.titleBlock.height + LAYOUT.cardTitleGap);

        return (
          <g key={item.index} className="battery-cell-column">
            {/* Bold percentage readout centered above the terminal */}
            <TextLines textLines={item.readoutBlock} x={item.cx} y={layout.readoutY} anchor="middle" textColor={shade} />

            {/* Soft grounded contact shadow beneath the cell */}
            {!isDark ? (
              <ellipse cx={item.cx} cy={layout.shadowY} rx={CELL.radiusX + 4} ry={8} fill={colors.strong} fillOpacity={0.11} />
            ) : null}

            {/* 1. Metallic bottom base cap */}
            <path d={cylinderSidePath(item.cx, layout.chamberBottomY, layout.bottomCapBottomY, CELL.radiusX, CELL.radiusY)} fill={`url(#${metalGradId})`} />
            <ellipse cx={item.cx} cy={layout.chamberBottomY} rx={CELL.radiusX} ry={CELL.radiusY} fill={metalMid} />

            {/* 2. Translucent glass chamber back wall */}
            <path d={cylinderSidePath(item.cx, layout.chamberTopY, layout.chamberBottomY, CELL.radiusX, CELL.radiusY)} fill={`url(#${glassGradId})`} />

            {/* 3. Exact-scale cylindrical charge column (datum at meniscus ellipse center) */}
            {pct > 0 ? (
              <g className="battery-charge-core">
                <path
                  d={cylinderSidePath(item.cx, item.fillTopY, layout.chamberBottomY, CELL.innerRadiusX, CELL.innerRadiusY)}
                  fill={`url(#${fillGradId})`}
                />
                <ellipse
                  cx={item.cx}
                  cy={item.fillTopY}
                  rx={CELL.innerRadiusX}
                  ry={CELL.innerRadiusY}
                  fill={meniscusTopFill}
                  stroke={meniscusRim}
                  strokeWidth={LINE_WIDTHS.hairline}
                />
              </g>
            ) : (
              <ellipse
                cx={item.cx}
                cy={layout.chamberBottomY}
                rx={CELL.innerRadiusX}
                ry={CELL.innerRadiusY}
                fill="none"
                stroke={color}
                strokeWidth={LINE_WIDTHS.regular}
              />
            )}

            {/* 4. Glass specular highlight ribbon + etched 25/50/75% graduations + outer glass edge */}
            <rect
              x={roundCoordinate(item.cx - CELL.radiusX + 8)}
              y={layout.chamberTopY + 4}
              width={9}
              height={CELL.chamberHeight - 8}
              rx={4.5}
              fill="#ffffff"
              fillOpacity={isDark ? 0.1 : 0.34}
            />
            {[25, 50, 75].map((mark) => {
              const my = roundCoordinate(layout.chamberBottomY - (mark / 100) * CELL.chamberHeight);
              return (
                <path
                  key={mark}
                  d={frontArcPath(item.cx, my, CELL.radiusX - 1, CELL.radiusY - 1)}
                  fill="none"
                  stroke={colors.strong}
                  strokeWidth={LINE_WIDTHS.hairline}
                  strokeOpacity={0.14}
                  strokeDasharray="2 3"
                />
              );
            })}
            <path
              d={cylinderSidePath(item.cx, layout.chamberTopY, layout.chamberBottomY, CELL.radiusX, CELL.radiusY)}
              fill="none"
              stroke={colors.edge}
              strokeWidth={LINE_WIDTHS.hairline}
            />

            {/* 5. Metallic top collar cap + positive terminal nub */}
            <path d={cylinderSidePath(item.cx, layout.topCapTopY, layout.chamberTopY, CELL.radiusX, CELL.radiusY)} fill={`url(#${metalGradId})`} />
            <ellipse cx={item.cx} cy={layout.topCapTopY} rx={CELL.radiusX} ry={CELL.radiusY} fill={metalLight} stroke={metalMid} strokeWidth={LINE_WIDTHS.hairline} />
            <path d={cylinderSidePath(item.cx, layout.nubTopY, layout.topCapTopY, CELL.nubRadiusX, CELL.nubRadiusY)} fill={`url(#${nubGradId})`} />
            <ellipse cx={item.cx} cy={layout.nubTopY} rx={CELL.nubRadiusX} ry={CELL.nubRadiusY} fill={metalLight} stroke={metalMid} strokeWidth={LINE_WIDTHS.hairline} />

            {/* 6. Surface-backed caption card below the cell */}
            <Surface
              x={item.x}
              y={layout.cardTopY}
              width={layout.colWidth}
              height={layout.maxCardHeight}
              fill={colors.surface}
              border={colors.edge}
              borderWidth={LINE_WIDTHS.hairline}
              radius={LAYOUT.cardRadius}
              lift={false}
              finish="flat"
            />
            <g clipPath={`url(#${cardClipId})`}>
              <rect x={item.x} y={layout.cardTopY} width={layout.colWidth} height={LAYOUT.cardTopBar} fill={color} />
            </g>
            <TextLines textLines={item.titleBlock} x={item.cx} y={titleY} anchor="middle" textColor={colors.strong} />
            <TextLines textLines={item.descBlock} x={item.cx} y={descY} anchor="middle" textColor={colors.body} />
          </g>
        );
      })}
    </g>
  );
}

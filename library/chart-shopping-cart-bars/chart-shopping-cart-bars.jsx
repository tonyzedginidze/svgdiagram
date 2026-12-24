import React from "react";
import {
  englishLabels,
  BADGE_SIZES, Badge, Connector, Surface, TYPE_SCALE, TextLines, accentShade, amountFormatter, evenCeil, measureLines, mixHex,
  roundCoordinate, scopedId, seriesColors, styleGeometry, styleText, useTheme, valueScale, wrapLines,
} from "svgdiagram-ai/kit";

// Shared zero-based vertical elevation plot: bars rise from the basket interior deck (y = 0) up to scale.max at -height.
const PLOT = Object.freeze({
  height: 248,
  ticks: 5,
  tickLength: 6,
  tickLabelGap: 8,
  tickMinGap: 14,
  axisGap: 20,
  unitGap: 8,
  gridExtendRight: 16,
});

// Wire-frame shopping cart geometry in cart-local coordinates with x = 0 at bar center and y = 0 at the basket interior floor.
// Back basket wall sits (+backDx, +backDy) behind the bar so the bar visibly stands inside the welded steel wire basket.
const CART = Object.freeze({
  floorHalf: 44,
  rimY: -68,
  rimLeft: -54,
  rimRight: 60,
  backDx: 6,
  backDy: -5,
  neckX: -58,
  neckY: -88,
  handleX: -78,
  handleY: -88,
  gripStart: -82,
  gripWidth: 18,
  gripHeight: 8,
  chassisY: 16,
  chassisLeft: -48,
  chassisRight: 38,
  wheelY: 28,
  wheelRadius: 8.5,
  wheelRim: 4.5,
  wheelAxle: 2.2,
  rearWheelX: -30,
  frontWheelX: 28,
  groundY: 38,
  leftReach: 84,
  rightReach: 69,
  gap: 28,
  meshRows: 3,
  meshCols: 4,
  frameWidth: 3.4,
  wireWidth: 1.6,
  backWireWidth: 1.2,
});

// Quantitative bar and icon-badge placement: bars stay flat and square with exact height on the shared scale.
const BAR = Object.freeze({
  width: 68,
  leftLitWidth: 9,
  rightShadeWidth: 14,
  topHairline: 1.5,
  badgeSize: "md",
  badgePadTop: 14,
  badgeTopPreferred: 22,
  badgePadRim: 10,
  badgeLiftGap: 8,
  valueGap: 8,
});

// Aligned column captions beneath the shared floor line.
const LABEL = Object.freeze({
  topGap: 16,
  descriptionGap: 4,
  minWidth: 144,
  maxWidth: 168,
  wordCap: 330,
  gap: 20,
});

const PREFIX_UNITS = new Set(["$", "€", "£", "¥"]);

const lerp = (a, b, t) => a + (b - a) * t;
const pt = (x, y) => `${roundCoordinate(x)} ${roundCoordinate(y)}`;

function buildFormatters(values, tickValues, unit, localize) {
  if (!unit) {
    return {
      formatValue: amountFormatter(values, undefined, localize.language),
      formatTick: amountFormatter(tickValues, undefined, localize.language),
      axisUnit: null,
    };
  }
  if (PREFIX_UNITS.has(unit)) {
    return {
      formatValue: amountFormatter(values, { prefix: unit }, localize.language),
      formatTick: amountFormatter(tickValues, { prefix: unit }, localize.language),
      axisUnit: null,
    };
  }
  if (unit.length === 1) {
    return {
      formatValue: amountFormatter(values, { suffix: unit }, localize.language),
      formatTick: amountFormatter(tickValues, { suffix: unit }, localize.language),
      axisUnit: null,
    };
  }
  return {
    formatValue: amountFormatter(values, { suffix: unit }, localize.language),
    formatTick: amountFormatter(tickValues, undefined, localize.language),
    axisUnit: unit,
  };
}

// Builds reusable cart-local vector paths anchored at (0, 0) = basket interior floor center.
function buildCartGeometry() {
  const { floorHalf, rimY, rimLeft, rimRight, backDx, backDy, neckX, neckY, handleX, handleY, chassisY, chassisLeft, chassisRight } = CART;
  const rearWallX = (t) => lerp(rimLeft, -floorHalf, t);
  const frontWallX = (t) => lerp(rimRight, floorHalf, t);
  const wallY = (t) => lerp(rimY, 0, t);

  const frontRows = Array.from({ length: CART.meshRows }, (_, index) => {
    const t = (index + 1) / (CART.meshRows + 1);
    const y = wallY(t);
    return { x1: roundCoordinate(rearWallX(t)), y1: roundCoordinate(y), x2: roundCoordinate(frontWallX(t)), y2: roundCoordinate(y) };
  });

  const frontCols = Array.from({ length: CART.meshCols }, (_, index) => {
    const u = (index + 1) / (CART.meshCols + 1);
    return {
      x1: roundCoordinate(lerp(rimLeft, rimRight, u)),
      y1: roundCoordinate(rimY),
      x2: roundCoordinate(lerp(-floorHalf, floorHalf, u)),
      y2: 0,
    };
  });

  const backRows = frontRows.map((row) => ({
    x1: roundCoordinate(row.x1 + backDx),
    y1: roundCoordinate(row.y1 + backDy),
    x2: roundCoordinate(row.x2 + backDx),
    y2: roundCoordinate(row.y2 + backDy),
  }));

  const backCols = frontCols.map((col) => ({
    x1: roundCoordinate(col.x1 + backDx),
    y1: roundCoordinate(col.y1 + backDy),
    x2: roundCoordinate(col.x2 + backDx),
    y2: roundCoordinate(col.y2 + backDy),
  }));

  // Back wire frame: rear wall, top back rim, front back wall, back deck rail.
  const backFrame = `M${pt(-floorHalf + backDx, backDy)}L${pt(rimLeft + backDx, rimY + backDy)}L${pt(rimRight + backDx, rimY + backDy)}L${pt(floorHalf + backDx, backDy)}Z`;

  // Four short depth struts joining front basket corners to back basket corners.
  const depthStruts = [
    [rimLeft, rimY, rimLeft + backDx, rimY + backDy],
    [rimRight, rimY, rimRight + backDx, rimY + backDy],
    [-floorHalf, 0, -floorHalf + backDx, backDy],
    [floorHalf, 0, floorHalf + backDx, backDy],
  ].map(([x1, y1, x2, y2]) => ({ x1: roundCoordinate(x1), y1: roundCoordinate(y1), x2: roundCoordinate(x2), y2: roundCoordinate(y2) }));

  // Continuous main tubular S-frame: push handle -> rear spine -> basket floor -> curved front drop -> lower wheel rail.
  const mainFrame = [
    `M${pt(handleX, handleY)}`,
    `L${pt(neckX - 5, neckY)}`,
    `Q${pt(neckX, neckY)} ${pt(neckX + 1.5, neckY + 5)}`,
    `L${pt(-floorHalf - 1.2, -5)}`,
    `Q${pt(-floorHalf, 0)} ${pt(-floorHalf + 6, 0)}`,
    `L${pt(floorHalf - 6, 0)}`,
    `Q${pt(floorHalf + 1.5, 0)} ${pt(floorHalf - 1, 6)}`,
    `L${pt(chassisRight + 2, chassisY - 5)}`,
    `Q${pt(chassisRight, chassisY)} ${pt(chassisRight - 6, chassisY)}`,
    `L${pt(chassisLeft, chassisY)}`,
  ].join("");

  // Front basket top rim and slanted front wall joining into the floor rail.
  const frontBasket = [
    `M${pt(rimLeft, rimY)}`,
    `L${pt(rimRight - 6, rimY)}`,
    `Q${pt(rimRight + 1, rimY)} ${pt(rimRight - 1, rimY + 6)}`,
    `L${pt(floorHalf + 1, -5)}`,
    `Q${pt(floorHalf, 0)} ${pt(floorHalf - 6, 0)}`,
  ].join("");

  // Subtle rear support tie between the lower chassis end and the rear basket floor corner.
  const rearTie = `M${pt(chassisLeft + 2, chassisY)}L${pt(-floorHalf + 1, 0)}`;

  // Highlight path along the upper-lit tubular rails (handle neck, top rim, lower chassis).
  const frameSheen = `M${pt(rimLeft + 4, rimY - 0.8)}L${pt(rimRight - 6, rimY - 0.8)}M${pt(chassisLeft + 4, chassisY - 0.8)}L${pt(chassisRight - 6, chassisY - 0.8)}`;

  const meshPath = [
    ...frontRows.map((row) => `M${pt(row.x1, row.y1)}L${pt(row.x2, row.y2)}`),
    ...frontCols.map((col) => `M${pt(col.x1, col.y1)}L${pt(col.x2, col.y2)}`),
  ].join("");

  return {
    backFrame,
    backRows,
    backCols,
    depthStruts,
    frontRows,
    frontCols,
    meshPath,
    mainFrame,
    frontBasket,
    rearTie,
    frameSheen,
    wheels: [CART.rearWheelX, CART.frontWheelX],
  };
}

export function layoutShoppingCartBars({ bars, unit }, measureText, rawOptions = {}, localize = englishLabels) {
  const resolved = { spacing: "balanced", typography: "balanced", ...rawOptions };
  const { padding, spacing, textScale } = styleGeometry(resolved);
  const style = styleText(resolved);
  const badgeSize = BADGE_SIZES[BAR.badgeSize].badgeSize;

  const values = bars.map((bar) => bar.value);
  const maxVal = Math.max(...values);
  const scale = valueScale(maxVal > 0 ? [0, ...values] : [0, 1], { ticks: PLOT.ticks });
  const { formatValue, formatTick, axisUnit } = buildFormatters(values, scale.ticks, unit, localize);

  const tickTexts = scale.ticks.map((tick) => measureLines([formatTick(tick)], { style: TYPE_SCALE.small, measureText }));
  const unitText = axisUnit ? measureLines([axisUnit], { style: TYPE_SCALE.small, measureText }) : null;
  const minPlotHeight = scale.minimumLength(tickTexts.map((text) => text.height), PLOT.tickMinGap);
  const plotHeight = evenCeil(Math.max(PLOT.height, minPlotHeight));

  const scaledWordCap = Math.round(LABEL.wordCap * Math.max(1, textScale));
  const labelMaxWidth = Math.round(LABEL.maxWidth * Math.max(1, (textScale + 1) / 2));

  const barBlocks = bars.map((bar) => {
    const valueText = measureLines([formatValue(bar.value)], { style: style.title, measureText });
    const label = wrapLines(bar.label, { style: style.title, maxWidth: labelMaxWidth, wordCap: scaledWordCap, measureText });
    const description = bar.description
      ? wrapLines(bar.description, { style: TYPE_SCALE.small, maxWidth: labelMaxWidth, wordCap: scaledWordCap, measureText })
      : null;
    const textWidth = Math.ceil(Math.max(LABEL.minWidth, valueText.width, label.width, description ? description.width : 0));
    const captionHeight = label.height + (description ? LABEL.descriptionGap + description.height : 0);
    return { valueText, label, description, textWidth, captionHeight };
  });

  const maxTextWidth = Math.max(...barBlocks.map((block) => block.textWidth));
  const cartGap = CART.gap + spacing * 6;
  const textGap = LABEL.gap + spacing * 6;
  const pitch = evenCeil(Math.max(CART.leftReach + CART.rightReach + cartGap, maxTextWidth + textGap));

  const maxTickWidth = Math.ceil(Math.max(...tickTexts.map((text) => text.width), unitText ? unitText.width : 0));
  const axisX = roundCoordinate(padding + maxTickWidth + PLOT.tickLabelGap + PLOT.tickLength);
  const firstLeftHalf = Math.max(CART.leftReach, barBlocks[0].textWidth / 2);
  const firstCartX = roundCoordinate(axisX + PLOT.axisGap + firstLeftHalf);

  const backRimTop = CART.rimY + CART.backDy;
  const minInsideHeight = Math.abs(CART.rimY) + badgeSize + BAR.badgePadTop + BAR.badgePadRim;

  const columns = bars.map((bar, index) => {
    const centerX = roundCoordinate(firstCartX + index * pitch);
    const barHeight = roundCoordinate(scale.position(bar.value) * plotHeight);
    const barTopY = roundCoordinate(-barHeight);
    const block = barBlocks[index];

    const badgeInside = barHeight >= minInsideHeight;
    let badgeY;
    let valueY;
    if (badgeInside) {
      const preferred = barTopY + BAR.badgeTopPreferred;
      const centered = (barTopY + CART.rimY - badgeSize) / 2;
      const lowest = CART.rimY - BAR.badgePadRim - badgeSize;
      const highest = barTopY + BAR.badgePadTop;
      badgeY = roundCoordinate(Math.max(highest, Math.min(lowest, Math.min(preferred, centered))));
      valueY = roundCoordinate(barTopY - BAR.valueGap - block.valueText.height);
    } else {
      const clearTop = Math.min(barTopY, backRimTop);
      badgeY = roundCoordinate(clearTop - BAR.badgeLiftGap - badgeSize);
      valueY = roundCoordinate(badgeY - BAR.valueGap - block.valueText.height);
    }

    return {
      index,
      centerX,
      value: bar.value,
      icon: bar.icon,
      barX: roundCoordinate(centerX - BAR.width / 2),
      barTopY,
      barHeight,
      badgeInside,
      badgeX: roundCoordinate(centerX - badgeSize / 2),
      badgeY,
      valueY,
      labelY: roundCoordinate(CART.groundY + LABEL.topGap),
      descriptionY: block.description ? roundCoordinate(CART.groundY + LABEL.topGap + block.label.height + LABEL.descriptionGap) : null,
      block,
    };
  });

  const ticks = scale.ticks.map((value, index) => ({
    value,
    y: roundCoordinate(-scale.position(value) * plotHeight),
    text: tickTexts[index],
  }));

  const topTick = ticks.at(-1);
  const unitY = unitText ? roundCoordinate(topTick.y - topTick.text.height / 2 - PLOT.unitGap - unitText.height) : null;

  const minY = Math.min(
    -plotHeight - topTick.text.height / 2,
    unitY ?? Infinity,
    ...columns.map((column) => column.valueY),
    CART.handleY - CART.gripHeight / 2,
  );
  const maxCaptionHeight = Math.max(...barBlocks.map((block) => block.captionHeight));
  const maxY = CART.groundY + LABEL.topGap + maxCaptionHeight;

  const lastColumn = columns.at(-1);
  const gridRight = roundCoordinate(lastColumn.centerX + CART.rightReach + PLOT.gridExtendRight);
  const rightEdge = Math.max(gridRight, lastColumn.centerX + lastColumn.block.textWidth / 2);

  const baselineY = roundCoordinate(padding - minY);
  const width = evenCeil(rightEdge + padding);
  const height = evenCeil(baselineY + maxY + padding);

  return {
    width,
    height,
    axisX,
    baselineY,
    plotHeight,
    gridRight,
    ticks,
    unit: unitText ? { text: unitText, x: roundCoordinate(axisX - PLOT.tickLength - PLOT.tickLabelGap), y: unitY } : null,
    columns,
    cart: buildCartGeometry(),
  };
}

export function ShoppingCartBarsBody({ layout, options = {} }) {
  const theme = useTheme();
  const { colors } = theme;
  const dark = theme.mode === "dark";
  const ink = dark ? colors.surface : colors.strong;
  const light = dark ? colors.strong : colors.surface;
  const tones = seriesColors(layout.columns.length, { palette: options.palette || colors.palette, theme });

  const frameSteel = mixHex(colors.strong, colors.muted, dark ? 0.24 : 0.3);
  const wireSteel = mixHex(colors.strong, colors.muted, dark ? 0.36 : 0.46);
  const backSteel = mixHex(colors.line, colors.muted, dark ? 0.22 : 0.3);
  const wheelInner = mixHex(colors.surface, colors.edge, dark ? 0.2 : 0.35);
  const gridLine = mixHex(colors.edge, colors.line, dark ? 0.2 : 0.15);
  const floorLine = mixHex(colors.line, colors.edge, 0.35);

  const { cart, axisX, baselineY, plotHeight, gridRight } = layout;

  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} radius={0} />
    <g transform={`translate(0 ${baselineY})`}>
      {layout.ticks.map((tick, index) => (
        <g key={index}>
          <Connector
            x1={axisX}
            y1={tick.y}
            x2={gridRight}
            y2={tick.y}
            head={false}
            color={index === 0 ? colors.line : gridLine}
            lineWidth={index === 0 ? 1.2 : 1}
            dash={index === 0 ? undefined : "dashed"}
          />
          <Connector
            x1={axisX - PLOT.tickLength}
            y1={tick.y}
            x2={axisX}
            y2={tick.y}
            head={false}
            color={colors.line}
            lineWidth={1.2}
          />
          <TextLines
            textLines={tick.text}
            x={roundCoordinate(axisX - PLOT.tickLength - PLOT.tickLabelGap)}
            y={roundCoordinate(tick.y - tick.text.height / 2)}
            anchor="end"
            textColor={colors.muted}
          />
        </g>
      ))}
      <Connector x1={axisX} y1={-plotHeight} x2={axisX} y2={0} head={false} color={colors.line} lineWidth={1.2} />
      {layout.unit && (
        <TextLines textLines={layout.unit.text} x={layout.unit.x} y={layout.unit.y} anchor="end" textColor={colors.muted} />
      )}

      <Connector
        x1={roundCoordinate(layout.columns[0].centerX - CART.leftReach)}
        y1={CART.groundY}
        x2={gridRight}
        y2={CART.groundY}
        head={false}
        color={floorLine}
        lineWidth={1}
      />

      {layout.columns.map((column) => {
        const tone = tones[column.index];
        const barLit = mixHex(tone, light, dark ? 0.08 : 0.22);
        const barShade = mixHex(tone, ink, dark ? 0.18 : 0.15);
        const barTopRim = mixHex(tone, light, dark ? 0.22 : 0.42);
        const gripFill = mixHex(frameSteel, tone, dark ? 0.36 : 0.28);
        const barClipId = scopedId("cart-bar-clip", [column.barX, column.barTopY, BAR.width, column.barHeight]);

        return <g key={column.index}>
          <g transform={`translate(${column.centerX} 0)`}>
            {!dark && (
              <ellipse cx={-2} cy={CART.groundY + 0.5} rx={52} ry={3.2} fill={ink} fillOpacity={0.08} />
            )}
            <g fill="none" stroke={backSteel} strokeWidth={CART.backWireWidth} strokeOpacity={dark ? 0.45 : 0.55} strokeLinecap="round" strokeLinejoin="round">
              <path d={cart.backFrame} />
              {cart.backRows.map((row, at) => <line key={`br-${at}`} x1={row.x1} y1={row.y1} x2={row.x2} y2={row.y2} />)}
              {cart.backCols.map((col, at) => <line key={`bc-${at}`} x1={col.x1} y1={col.y1} x2={col.x2} y2={col.y2} />)}
              {cart.depthStruts.map((strut, at) => <line key={`ds-${at}`} x1={strut.x1} y1={strut.y1} x2={strut.x2} y2={strut.y2} />)}
            </g>
          </g>

          {column.barHeight > 0 && (
            <g>
              {!dark && (
                <defs>
                  <clipPath id={barClipId}>
                    <rect x={column.barX} y={column.barTopY} width={BAR.width} height={column.barHeight} />
                  </clipPath>
                </defs>
              )}
              <rect x={column.barX} y={column.barTopY} width={BAR.width} height={column.barHeight} fill={tone} />
              <rect x={column.barX} y={column.barTopY} width={BAR.leftLitWidth} height={column.barHeight} fill={barLit} />
              <rect x={roundCoordinate(column.barX + BAR.width - BAR.rightShadeWidth)} y={column.barTopY} width={BAR.rightShadeWidth} height={column.barHeight} fill={barShade} />
              {column.barHeight >= 3 && (
                <rect x={column.barX} y={column.barTopY} width={BAR.width} height={BAR.topHairline} fill={barTopRim} />
              )}
              {!dark && (
                <g clipPath={`url(#${barClipId})`}>
                  <g transform={`translate(${roundCoordinate(column.centerX + 1.2)} 2.2)`}>
                    <path d={cart.meshPath} fill="none" stroke={ink} strokeOpacity={0.14} strokeWidth={CART.wireWidth + 0.6} strokeLinecap="round" />
                    <path d={cart.frontBasket} fill="none" stroke={ink} strokeOpacity={0.16} strokeWidth={CART.frameWidth} strokeLinecap="round" strokeLinejoin="round" />
                  </g>
                </g>
              )}
            </g>
          )}

          <g transform={`translate(${column.centerX} 0)`}>
            {dark && (
              <path d={cart.meshPath} fill="none" stroke={colors.surface} strokeOpacity={0.65} strokeWidth={CART.wireWidth + 1.4} strokeLinecap="round" />
            )}
            <path d={cart.meshPath} fill="none" stroke={wireSteel} strokeWidth={CART.wireWidth} strokeLinecap="round" />

            {dark && (
              <g fill="none" stroke={colors.surface} strokeOpacity={0.65} strokeWidth={CART.frameWidth + 1.6} strokeLinecap="round" strokeLinejoin="round">
                <path d={cart.frontBasket} />
                <path d={cart.mainFrame} />
              </g>
            )}
            <g fill="none" stroke={frameSteel} strokeWidth={CART.frameWidth} strokeLinecap="round" strokeLinejoin="round">
              <path d={cart.rearTie} strokeWidth={2.4} />
              <path d={cart.frontBasket} />
              <path d={cart.mainFrame} />
            </g>
            {!dark && (
              <path d={cart.frameSheen} fill="none" stroke={light} strokeOpacity={0.48} strokeWidth={1.1} strokeLinecap="round" />
            )}

            <rect
              x={CART.gripStart}
              y={roundCoordinate(CART.handleY - CART.gripHeight / 2)}
              width={CART.gripWidth}
              height={CART.gripHeight}
              rx={CART.gripHeight / 2}
              fill={gripFill}
            />
            {!dark && (
              <line
                x1={CART.gripStart + 3}
                y1={roundCoordinate(CART.handleY - CART.gripHeight / 2 + 2)}
                x2={CART.gripStart + CART.gripWidth - 3}
                y2={roundCoordinate(CART.handleY - CART.gripHeight / 2 + 2)}
                stroke={light}
                strokeOpacity={0.35}
                strokeWidth={1}
                strokeLinecap="round"
              />
            )}

            {cart.wheels.map((wx, at) => (
              <g key={`wheel-${at}`}>
                {!dark && <ellipse cx={wx} cy={CART.groundY} rx={10} ry={2.2} fill={ink} fillOpacity={0.16} />}
                <line x1={wx + 2.5} y1={CART.chassisY} x2={wx} y2={CART.wheelY} stroke={frameSteel} strokeWidth={2.6} strokeLinecap="round" />
                <rect x={wx - 2} y={CART.chassisY - 1.5} width={9} height={3.5} rx={1.5} fill={frameSteel} />
                <circle cx={wx} cy={CART.wheelY} r={CART.wheelRadius} fill={wheelInner} stroke={frameSteel} strokeWidth={3.1} />
                <circle cx={wx} cy={CART.wheelY} r={CART.wheelRim} fill="none" stroke={wireSteel} strokeWidth={0.9} />
                <circle cx={wx} cy={CART.wheelY} r={CART.wheelAxle} fill={frameSteel} />
              </g>
            ))}
          </g>

          <Badge icon={column.icon} size={BAR.badgeSize} radius="full" x={column.badgeX} y={column.badgeY} color={tone} />
          <TextLines textLines={column.block.valueText} x={column.centerX} y={column.valueY} anchor="middle" textColor={accentShade(tone, theme)} />
          <TextLines textLines={column.block.label} x={column.centerX} y={column.labelY} anchor="middle" textColor={colors.strong} />
          {column.block.description && (
            <TextLines textLines={column.block.description} x={column.centerX} y={column.descriptionY} anchor="middle" textColor={colors.muted} />
          )}
        </g>;
      })}
    </g>
  </g>;
}

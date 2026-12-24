import React from "react";
import {
  englishLabels,
  FONT_WEIGHTS,
  LINE_WIDTHS,
  Pill,
  Surface,
  TYPE_SCALE,
  TextLines,
  accentShade,
  evenCeil,
  measureLines,
  measurePill,
  mixHex,
  roundCoordinate,
  seriesColors,
  styleGeometry,
  styleText,
  useTheme,
  wordFitWidth, wrapLines,
} from "svgdiagram-ai/kit";

// 10×10 waffle tile grid, recessed tray, card framing, and footer key geometry.
const GRID = Object.freeze({
  cols: 10,
  rows: 10,
  cellSize: 13,
  cellGap: 3,
  cellRadius: 2.5,
  trayPad: 11,
  trayRadius: 10,
  midlineTickLength: 5,
});

const CARD = Object.freeze({
  padX: 16,
  padTop: 16,
  padBottom: 16,
  headerToTrayGap: 12,
  trayToLabelGap: 14,
  labelToDescGap: 6,
  radius: 12,
  gap: 16,
  footerGap: 14,
  swatchSize: 10,
  swatchGap: 6,
  legendItemGap: 18,
});

const READING_NOTE = "100 cells per panel (1 cell = 1%); filled bottom-to-top, left-to-right";

export function layoutWaffleSmallMultiples(parameters, measureText, options = {}, localize = englishLabels) {
  const { metrics } = parameters;
  const geom = styleGeometry(options);
  const typography = styleText(options);
  const headlineStyle = { size: 28, weight: FONT_WEIGHTS.bold, lineSpacing: 32 };
  const labelStyle = { ...TYPE_SCALE.title, size: Math.min(15, typography.title.size), lineSpacing: Math.min(20, typography.title.lineSpacing) };
  const descStyle = TYPE_SCALE.small;
  const cardGap = CARD.gap + geom.spacing * 4;

  // 1. Exact 10×10 tile matrix and recessed tray dimensions.
  const matrixSize = GRID.cols * GRID.cellSize + (GRID.cols - 1) * GRID.cellGap;
  const traySize = matrixSize + GRID.trayPad * 2;
  const textWidths = metrics.flatMap(({ label, description }) => [
    wordFitWidth(label, labelStyle, { maxWidth: traySize, wordCap: Infinity, measureText }),
    wordFitWidth(description, descStyle, { maxWidth: traySize, wordCap: Infinity, measureText }),
  ]);
  const cardWidth = evenCeil(Math.max(...textWidths) + CARD.padX * 2);
  const textWidth = cardWidth - CARD.padX * 2;

  // 2. Measure every panel's headline percentage, out-of-100 pill, title, and description.
  const measuredPanels = metrics.map((metric, index) => {
    const x = index * (cardWidth + cardGap);
    const cx = roundCoordinate(x + cardWidth / 2);
    const headlineBlock = measureLines([localize.decimal(`${metric.count}%`)], { style: headlineStyle, measureText });
    const countPill = measurePill(`${metric.count} / 100`, { size: "sm", measureText });
    const labelBlock = wrapLines(metric.label, { style: labelStyle, maxWidth: textWidth, measureText });
    const descBlock = wrapLines(metric.description, { style: descStyle, maxWidth: textWidth, measureText });
    return {
      index,
      x,
      cx,
      metric,
      headlineBlock,
      countPill,
      labelBlock,
      descBlock,
    };
  });

  const maxLabelH = Math.max(...measuredPanels.map((p) => p.labelBlock.height));
  const maxDescH = Math.max(...measuredPanels.map((p) => p.descBlock.height));

  // 3. Synchronized vertical coordinates inside every panel.
  const headerTop = CARD.padTop;
  const headerH = Math.max(headlineStyle.lineSpacing, measuredPanels[0].countPill.height);
  const trayTop = evenCeil(headerTop + headerH + CARD.headerToTrayGap);
  const labelTop = evenCeil(trayTop + traySize + CARD.trayToLabelGap);
  const descTop = roundCoordinate(labelTop + maxLabelH + CARD.labelToDescGap);
  const cardHeight = evenCeil(descTop + maxDescH + CARD.padBottom);

  // 4. Footer legend & explicit reading-order note.
  const filledKeyBlock = measureLines([localize("Filled = share")], { style: TYPE_SCALE.small, measureText });
  const emptyKeyBlock = measureLines([localize("Unfilled = remainder")], { style: TYPE_SCALE.small, measureText });
  const noteBlock = measureLines([localize(READING_NOTE)], { style: TYPE_SCALE.small, measureText });
  const footerTop = evenCeil(cardHeight + CARD.footerGap);
  const footerRowH = Math.max(filledKeyBlock.height, emptyKeyBlock.height, noteBlock.height);

  const panelsWidth = metrics.length * cardWidth + (metrics.length - 1) * cardGap;
  const legendWidth = CARD.swatchSize + CARD.swatchGap + filledKeyBlock.width
    + CARD.legendItemGap
    + CARD.swatchSize + CARD.swatchGap + emptyKeyBlock.width
    + CARD.legendItemGap
    + noteBlock.width;

  const width = evenCeil(Math.max(panelsWidth, legendWidth));
  const height = evenCeil(footerTop + footerRowH);

  return {
    width,
    height,
    matrixSize,
    traySize,
    cardWidth,
    cardHeight,
    headerTop,
    headerH,
    trayTop,
    labelTop,
    descTop,
    footerTop,
    footerRowH,
    filledKeyBlock,
    emptyKeyBlock,
    noteBlock,
    panels: measuredPanels,
  };
}

export function WaffleSmallMultiplesBody({ layout, options = {} }) {
  const theme = useTheme();
  const { colors } = theme;
  const isDark = theme.mode === "dark";
  const panelColors = seriesColors(layout.panels.length, {
    palette: options.palette?.length ? options.palette : colors.palette,
    theme,
  });
  const emptyFill = isDark ? mixHex(colors.edge, colors.surface, 0.25) : mixHex(colors.edge, colors.surface, 0.35);
  const emptyStroke = isDark ? mixHex(colors.edge, colors.strong, 0.2) : colors.edge;
  const pitch = GRID.cellSize + GRID.cellGap;

  // Footer key horizontal cursor.
  const legendY = roundCoordinate(layout.footerTop + (layout.footerRowH - CARD.swatchSize) / 2);
  const filledTextX = CARD.swatchSize + CARD.swatchGap;
  const emptySwatchX = roundCoordinate(filledTextX + layout.filledKeyBlock.width + CARD.legendItemGap);
  const emptyTextX = roundCoordinate(emptySwatchX + CARD.swatchSize + CARD.swatchGap);
  const noteX = roundCoordinate(emptyTextX + layout.emptyKeyBlock.width + CARD.legendItemGap);

  return (
    <g className="chart-waffle-small-multiples-grid">
      {layout.panels.map((panel, index) => {
        const color = panelColors[index];
        const shade = accentShade(color, theme);
        const tileHighlight = mixHex(color, "#ffffff", isDark ? 0.24 : 0.36);
        const trayX = roundCoordinate(panel.x + CARD.padX);
        const matrixX = trayX + GRID.trayPad;
        const matrixY = layout.trayTop + GRID.trayPad;
        const midlineY = roundCoordinate(matrixY + 5 * pitch - GRID.cellGap / 2);
        const headlineY = roundCoordinate(layout.headerTop + (layout.headerH - panel.headlineBlock.height) / 2);
        const pillX = roundCoordinate(panel.x + layout.cardWidth - CARD.padX - panel.countPill.width);
        const pillY = roundCoordinate(layout.headerTop + (layout.headerH - panel.countPill.height) / 2);

        const cells = [];
        for (let i = 0; i < 100; i += 1) {
          const col = i % GRID.cols;
          const rowFromBottom = Math.floor(i / GRID.cols);
          const rowFromTop = GRID.rows - 1 - rowFromBottom;
          const cellX = matrixX + col * pitch;
          const cellY = matrixY + rowFromTop * pitch;
          const filled = i < panel.metric.count;
          cells.push({ i, cellX, cellY, filled });
        }

        return (
          <g key={panel.index} className="waffle-panel">
            <Surface
              x={panel.x}
              y={0}
              width={layout.cardWidth}
              height={layout.cardHeight}
              fill={colors.surface}
              border={colors.edge}
              borderWidth={LINE_WIDTHS.hairline}
              radius={CARD.radius}
              lift={false}
              finish="flat"
            />

            {/* Percentage headline + exact out-of-100 pill */}
            <TextLines textLines={panel.headlineBlock} x={trayX} y={headlineY} textColor={shade} />
            <Pill pill={panel.countPill} x={pillX} y={pillY} color={color} variant="tint" backdrop={colors.surface} />

            {/* Recessed 10×10 waffle tray */}
            <Surface
              x={trayX}
              y={layout.trayTop}
              width={layout.traySize}
              height={layout.traySize}
              fill={colors.soft}
              border={colors.edge}
              borderWidth={LINE_WIDTHS.hairline}
              radius={GRID.trayRadius}
              lift={false}
              finish="flat"
            />

            {/* Subtle 50% midline reference ticks on left and right tray rims */}
            <line
              x1={trayX + 2}
              y1={midlineY}
              x2={trayX + 2 + GRID.midlineTickLength}
              y2={midlineY}
              stroke={colors.line}
              strokeWidth={LINE_WIDTHS.hairline}
            />
            <line
              x1={trayX + layout.traySize - 2 - GRID.midlineTickLength}
              y1={midlineY}
              x2={trayX + layout.traySize - 2}
              y2={midlineY}
              stroke={colors.line}
              strokeWidth={LINE_WIDTHS.hairline}
            />

            {/* 100 individual beveled unit tiles (filled bottom-to-top, left-to-right) */}
            {cells.map((cell) => (
              cell.filled ? (
                <g key={cell.i}>
                  <rect
                    x={cell.cellX}
                    y={cell.cellY}
                    width={GRID.cellSize}
                    height={GRID.cellSize}
                    rx={GRID.cellRadius}
                    fill={color}
                  />
                  <line
                    x1={cell.cellX + 2}
                    y1={cell.cellY + 1}
                    x2={cell.cellX + GRID.cellSize - 2}
                    y2={cell.cellY + 1}
                    stroke={tileHighlight}
                    strokeWidth={1}
                    strokeLinecap="round"
                  />
                </g>
              ) : (
                <rect
                  key={cell.i}
                  x={cell.cellX}
                  y={cell.cellY}
                  width={GRID.cellSize}
                  height={GRID.cellSize}
                  rx={GRID.cellRadius}
                  fill={emptyFill}
                  stroke={emptyStroke}
                  strokeWidth={0.5}
                />
              )
            ))}

            {/* Aligned panel title and description */}
            <TextLines textLines={panel.labelBlock} x={panel.cx} y={layout.labelTop} anchor="middle" textColor={shade} />
            <TextLines textLines={panel.descBlock} x={panel.cx} y={layout.descTop} anchor="middle" textColor={colors.body} />
          </g>
        );
      })}

      {/* Unit key and explicit reading-order note */}
      <g className="waffle-footer-key">
        <rect x={0} y={legendY} width={CARD.swatchSize} height={CARD.swatchSize} rx={2} fill={panelColors[0]} />
        <TextLines textLines={layout.filledKeyBlock} x={filledTextX} y={layout.footerTop} textColor={colors.muted} />
        <rect x={emptySwatchX} y={legendY} width={CARD.swatchSize} height={CARD.swatchSize} rx={2} fill={emptyFill} stroke={emptyStroke} strokeWidth={0.5} />
        <TextLines textLines={layout.emptyKeyBlock} x={emptyTextX} y={layout.footerTop} textColor={colors.muted} />
        <TextLines textLines={layout.noteBlock} x={noteX} y={layout.footerTop} textColor={colors.muted} />
      </g>
    </g>
  );
}

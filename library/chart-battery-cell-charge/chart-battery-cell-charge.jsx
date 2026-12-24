import React from "react";
import {
  englishLabels,
  TITLE_BLOCK_STYLE, TYPE_SCALE, TextLines, TitleBlock, accentShade, amountFormatter, evenCeil, measureLines, mixHex, roundCoordinate, roundedRectPath, scopedId, seriesColors, styleGeometry, styleText, useTheme,
  wrapTitleBlock,
} from "svgdiagram-ai/kit";

// Ten cells of ten percent each, width by height, gap apart and gap in from the well's edge.
const CELL = Object.freeze({ count: 10, width: 26, height: 50, gap: 5, radius: 4, front: 1.5 });
// The casing: wall thickness around the well, corner radii, the bevel showing below it, the window's gloss share of the well.
const CASING = Object.freeze({ wall: 9, radius: 17, wellRadius: 9, bevel: 4, rim: 1.5, shade: 7, gloss: 0.46 });
// The terminal: a collar against the casing, then the cap, each a share of the casing's height.
const TERMINAL = Object.freeze({ collarWidth: 7, collarShare: 0.6, capWidth: 12, capShare: 0.42, capRadius: 5 });
// Gaps from the battery to its value and from the value to its text; row gap; text column bounds.
const TEXT = Object.freeze({ valueGap: 20, textGap: 22, rowGap: 22, width: 230, wordCap: 350, keyGap: 16, keyCell: 10 });
const KEY_TEXT = "One cell = 10%";

const WELL = Object.freeze({
  width: CELL.count * CELL.width + (CELL.count + 1) * CELL.gap,
  height: CELL.height + CELL.gap * 2,
});
const BODY = Object.freeze({ width: WELL.width + CASING.wall * 2, height: WELL.height + CASING.wall * 2 });
const BATTERY_WIDTH = BODY.width + TERMINAL.collarWidth + TERMINAL.capWidth;

// Full cells and the share of the next one that a percentage lights: 67 is six full cells and 0.7 of the seventh.
function cellCharges(value) {
  const tenths = value / (100 / CELL.count);
  const full = Math.floor(tenths);
  return Array.from({ length: CELL.count }, (_, index) => (index < full ? 1 : index === full ? tenths - full : 0));
}

export function layoutBatteryCells({ metrics }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const blockStyle = { ...TITLE_BLOCK_STYLE, title: style.title };
  const format = amountFormatter(metrics.map(({ value }) => value), { suffix: "%" }, localize.language);
  const values = metrics.map((metric) => measureLines([format(metric.value)], { style: TYPE_SCALE.display, measureText }));
  const blocks = metrics.map((metric) => wrapTitleBlock(metric, { maxWidth: TEXT.width, wordCap: TEXT.wordCap, measureText, style: blockStyle }));
  const valueX = padding + BATTERY_WIDTH + TEXT.valueGap;
  const textX = valueX + Math.max(...values.map((value) => value.width)) + TEXT.textGap;
  const textWidth = Math.max(...blocks.map((block) => block.width));
  const bodyHeight = BODY.height + CASING.bevel;
  let top = padding;
  const batteries = metrics.map((metric, index) => {
    const rowHeight = Math.max(bodyHeight, values[index].height, blocks[index].height);
    const bodyY = top + (rowHeight - bodyHeight) / 2, middle = bodyY + BODY.height / 2;
    const wellX = padding + CASING.wall, wellY = bodyY + CASING.wall;
    const cells = cellCharges(metric.value).map((charge, cell) => {
      const x = wellX + CELL.gap + cell * (CELL.width + CELL.gap), y = wellY + CELL.gap;
      return { charge, x, y, slot: roundedRectPath({ x, y, width: CELL.width, height: CELL.height, radius: CELL.radius }), litWidth: roundCoordinate(CELL.width * charge), front: roundCoordinate(x + CELL.width * charge) };
    });
    const collarHeight = BODY.height * TERMINAL.collarShare, capHeight = BODY.height * TERMINAL.capShare;
    const collarX = padding + BODY.width, capX = collarX + TERMINAL.collarWidth;
    const battery = {
      index, cells,
      body: roundedRectPath({ x: padding, y: bodyY, width: BODY.width, height: BODY.height, radius: CASING.radius }),
      bevel: roundedRectPath({ x: padding, y: bodyY + CASING.bevel, width: BODY.width, height: BODY.height, radius: CASING.radius }),
      rim: roundedRectPath({ x: padding + CASING.rim, y: bodyY + CASING.rim, width: BODY.width - CASING.rim * 2, height: BODY.height - CASING.rim * 2, radius: CASING.radius - CASING.rim }),
      well: roundedRectPath({ x: wellX, y: wellY, width: WELL.width, height: WELL.height, radius: CASING.wellRadius }),
      wellShade: { x: wellX, y: wellY, width: WELL.width, height: CASING.shade },
      gloss: roundedRectPath({ x: wellX + CASING.rim, y: wellY + CASING.rim, width: WELL.width - CASING.rim * 2, height: WELL.height * CASING.gloss, radius: [CASING.wellRadius - CASING.rim, CASING.wellRadius - CASING.rim, 0, 0] }),
      collar: roundedRectPath({ x: collarX - CASING.rim, y: middle - collarHeight / 2, width: TERMINAL.collarWidth + CASING.rim, height: collarHeight, radius: 0 }),
      cap: roundedRectPath({ x: capX, y: middle - capHeight / 2, width: TERMINAL.capWidth, height: capHeight, radius: [0, TERMINAL.capRadius, TERMINAL.capRadius, 0] }),
      value: values[index], valueY: roundCoordinate(middle - values[index].height / 2),
      block: blocks[index], blockY: roundCoordinate(middle - blocks[index].height / 2),
    };
    top += rowHeight + TEXT.rowGap;
    return battery;
  });
  const keyText = measureLines([localize(KEY_TEXT)], { style: TYPE_SCALE.small, measureText });
  const keyY = top - TEXT.rowGap + TEXT.keyGap;
  return {
    width: evenCeil(textX + textWidth + padding),
    height: evenCeil(keyY + keyText.height + padding),
    valueX, textX, batteries,
    key: { text: keyText, y: keyY, cell: roundedRectPath({ x: padding, y: keyY + (keyText.height - TEXT.keyCell * 1.6) / 2, width: TEXT.keyCell, height: TEXT.keyCell * 1.6, radius: 2 }), textX: padding + TEXT.keyCell + 8 },
  };
}

function VerticalGradient({ id, stops }) {
  return <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
    {stops.map(([offset, color, opacity = 1]) => <stop key={offset} offset={offset} stopColor={color} stopOpacity={opacity} />)}
  </linearGradient>;
}

export function BatteryCellsBody({ layout, options }) {
  const theme = useTheme();
  const { colors } = theme;
  const ink = theme.mode === "dark" ? colors.soft : colors.strong;
  const tones = seriesColors(layout.batteries.length, { palette: options.palette || colors.palette, theme });
  const casingStops = [[0, colors.surface], [0.55, colors.soft], [1, mixHex(colors.soft, colors.edge, 0.7)]];
  const rimStops = [[0, colors.surface, 0.95], [0.4, colors.surface, 0], [0.6, ink, 0], [1, ink, 0.12]];
  const metalStops = [[0, mixHex(colors.soft, colors.edge, 0.4)], [0.35, colors.surface], [1, mixHex(colors.edge, colors.muted, 0.55)]];
  const casing = scopedId("battery-casing", casingStops.flat()), rim = scopedId("battery-rim", rimStops.flat()), metal = scopedId("battery-metal", metalStops.flat());
  const glossStops = [[0, colors.surface, 0.34], [1, colors.surface, 0]];
  const shadeStops = [[0, ink, 0.45], [1, ink, 0]];
  const gloss = scopedId("battery-gloss", glossStops.flat()), shade = scopedId("battery-shade", shadeStops.flat());
  const edge = mixHex(colors.edge, colors.muted, 0.35);
  return <g>
    <defs>
      <VerticalGradient id={casing} stops={casingStops} />
      <VerticalGradient id={rim} stops={rimStops} />
      <VerticalGradient id={metal} stops={metalStops} />
      <VerticalGradient id={gloss} stops={glossStops} />
      <VerticalGradient id={shade} stops={shadeStops} />
    </defs>
    {layout.batteries.map((battery) => {
      const tone = tones[battery.index], well = mixHex(tone, ink, 0.8), slot = mixHex(tone, ink, 0.64);
      const cellStops = [[0, mixHex(tone, colors.surface, 0.32)], [0.5, tone], [1, mixHex(tone, ink, 0.16)]];
      const cell = scopedId("battery-cell", cellStops.flat()), wellClip = scopedId("battery-well", [battery.well]);
      return <g key={battery.index}>
        <defs>
          <VerticalGradient id={cell} stops={cellStops} />
          <clipPath id={wellClip}><path d={battery.well} /></clipPath>
        </defs>
        <path d={battery.collar} fill={`url(#${metal})`} stroke={edge} strokeWidth={1} />
        <path d={battery.cap} fill={`url(#${metal})`} stroke={edge} strokeWidth={1} />
        <path d={battery.bevel} fill={edge} />
        <path d={battery.body} fill={`url(#${casing})`} stroke={edge} strokeWidth={1} />
        <path d={battery.rim} fill="none" stroke={`url(#${rim})`} strokeWidth={CASING.rim} />
        <path d={battery.well} fill={well} />
        <rect {...battery.wellShade} fill={`url(#${shade})`} clipPath={`url(#${wellClip})`} />
        {battery.cells.map((part, index) => {
          const litClip = scopedId("battery-lit", [part.x, part.y, part.litWidth]);
          return <g key={index}>
            <path d={part.slot} fill={slot} />
            {part.charge === 1 && <path d={part.slot} fill={`url(#${cell})`} />}
            {part.charge > 0 && part.charge < 1 && <>
              <defs><clipPath id={litClip}><rect x={part.x} y={part.y} width={part.litWidth} height={CELL.height} /></clipPath></defs>
              <path d={part.slot} fill={`url(#${cell})`} clipPath={`url(#${litClip})`} />
              <line x1={part.front} y1={part.y + CELL.radius / 2} x2={part.front} y2={part.y + CELL.height - CELL.radius / 2} stroke={mixHex(tone, colors.surface, 0.6)} strokeWidth={CELL.front} strokeLinecap="round" />
            </>}
          </g>;
        })}
        <path d={battery.gloss} fill={`url(#${gloss})`} />
        <TextLines textLines={battery.value} x={layout.valueX} y={battery.valueY} textColor={accentShade(tone, theme)} />
        <TitleBlock titleBlock={battery.block} x={layout.textX} y={battery.blockY} />
      </g>;
    })}
    <path d={layout.key.cell} fill={colors.muted} />
    <TextLines textLines={layout.key.text} x={layout.key.textX} y={layout.key.y} textColor={colors.muted} />
  </g>;
}

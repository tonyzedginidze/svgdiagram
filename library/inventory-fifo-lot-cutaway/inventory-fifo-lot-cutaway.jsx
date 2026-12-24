import React from "react";
import {
  englishLabels,
  Connector, StyleSolid, TextLines, TitleBlock, TYPE_SCALE, amountFormatter, boxFaces, evenCeil,
  mixHex, prismFaceFills, readableInk, roundCoordinate, seriesColors, styleGeometry, styleText, useTheme, wrapLines, wrapTitleBlock,
} from "svgdiagram-ai/kit";

const STOCK = Object.freeze({ span: 432, depth: 32, slope: 0.47, tray: 6, block: 36, gutter: 16, swatchArea: 14, tableau: 28 });

export function layoutFifoCutaway({ unit, issuedCount, lots }, measureText, options, localize = englishLabels) {
  const total = lots.reduce((sum, { receiptQuantity }) => sum + receiptQuantity, 0);
  const number = amountFormatter([total], undefined, localize.language);
  const line = (text, style = TYPE_SCALE.small, maxWidth = 174) =>
    wrapLines(text, { measureText, style, maxWidth, wordCap: maxWidth + 33 });
  const summary = wrapTitleBlock({
    eyebrow: localize("Stock after issue"), title: number(total - issuedCount) + " " + unit,
    description: localize("{0} issued from the oldest receipts", [number(issuedCount)]),
  }, { measureText, style: styleText(options), maxWidth: 244, wordCap: 310 });
  const captions = [localize("Receipt lots"), localize("After FIFO issue"), localize("Issued portion")].map((value) => line(value, TYPE_SCALE.bodyStrong, 205));
  const tableHeaders = [localize("Lot"), localize("Received"), localize("Original"), localize("Left")].map((value) => line(value, TYPE_SCALE.smallStrong));
  const rows = [];
  let consumed = 0;
  for (const { label, date, receiptQuantity } of lots) {
    const begin = consumed;
    consumed += receiptQuantity;
    const used = Math.max(0, Math.min(receiptQuantity, issuedCount - begin));
    rows.push({
      name: line(label, TYPE_SCALE.smallStrong), date: line(date), quantity: line(number(receiptQuantity)), remaining: line(number(receiptQuantity - used), TYPE_SCALE.smallStrong),
      start: begin, end: consumed, used,
    });
  }
  const columns = tableHeaders.map((heading, i) => Math.max(heading.width, ...rows.map((row) => [row.name, row.date, row.quantity, row.remaining][i].width)));
  const columnX = columns.map((width, i) => columns.slice(0, i).reduce((sum, value) => sum + value + STOCK.gutter, 0)
    + (i ? STOCK.swatchArea : 0) + (i >= 2 ? width : 0));
  const origin = STOCK.depth + 12;
  const maxY = summary.height + 95;
  const nextY = maxY + 131;
  const position = (amount) => STOCK.span * amount / total;
  const scene = (baseY, after) => {
    const project = ([u, v, z]) => [roundCoordinate(origin + u - v), roundCoordinate(baseY + (v - STOCK.depth) * STOCK.slope - z)];
    const floor = boxFaces(project, [0, 0, -STOCK.tray], [STOCK.span, STOCK.depth, STOCK.tray]);
    const bins = rows.map(({ start, end, used }, index) => {
      const from = position(after ? start + used : start);
      const until = position(end);
      return until > from ? { index, faces: boxFaces(project, [from, 0, 0], [until - from, STOCK.depth, STOCK.block]) } : null;
    }).filter(Boolean);
    const withdrawn = after && issuedCount ? boxFaces(project, [0, 0, 0], [position(issuedCount), STOCK.depth, 0.3]) : null;
    return { floor, bins, withdrawn };
  };
  const tableX = origin + STOCK.span + STOCK.tableau;
  const rowPitch = Math.max(30, ...rows.map((row) => Math.max(row.name.height, row.date.height, row.quantity.height, row.remaining.height) + 11));
  const tableTop = maxY - 56;
  const footer = line(localize("Tray length shows quantity · lot colors match the ledger"), TYPE_SCALE.small, STOCK.span);
  return {
    width: evenCeil(tableX + columnX.at(-1) + 10),
    height: evenCeil(Math.max(tableTop + 23 + rowPitch * rows.length, nextY + footer.height + 39)),
    summary, captions, tableHeaders, columnX, rows, origin, maxY, nextY, tableX, tableTop, rowPitch, footer,
    scenes: [scene(maxY, false), scene(nextY, true)], cutX: roundCoordinate(origin - STOCK.depth + position(issuedCount)), hasIssue: issuedCount > 0,
  };
}

export function FifoCutawayBody({ layout }) {
  const theme = useTheme();
  const { colors } = theme;
  const {
    summary, captions, tableHeaders, columnX, rows, origin, maxY, nextY, tableX, tableTop,
    rowPitch, footer, scenes, cutX, hasIssue,
  } = layout;
  const background = theme.grounds[0].background;
  const lotFills = seriesColors(rows.length, { palette: colors.palette, theme }).map((color, index) =>
    readableInk(mixHex(color, colors.surface, 0.24), colors.contrast, background, index < colors.palette.length ? 5.5 : 4.4)
  );
  const cutInk = [background, prismFaceFills(colors.line, theme).top, prismFaceFills(colors.edge, theme).top].reduce(
    (ink, fill) => readableInk(ink, colors.contrast, fill, 3.3), colors.muted
  );
  const paint = styleGeometry({ ...theme.options, cardFill: "solid", borderWeight: "none", shadow: "none" });
  const x = origin - STOCK.depth;
  return <g>
    <TitleBlock titleBlock={summary} x={x} y={0} />
    {scenes.map(({ floor, bins, withdrawn }, i) => <g key={i}>
      <TextLines x={x} y={(i ? nextY : maxY) - 82} textLines={captions[i]} textColor={colors.strong} />
      <StyleSolid faces={floor} color={colors.line} treatment={paint} />
      {withdrawn && <StyleSolid faces={withdrawn} color={colors.edge} treatment={paint} />}
      {bins.map(({ index, faces }) => <StyleSolid key={index} faces={faces} color={lotFills[index]} treatment={paint} />)}
    </g>)}
    {hasIssue && <g>
      <Connector x1={cutX} x2={cutX} y1={maxY + 7} y2={nextY + 13} color={cutInk} lineWidth={1} dash="dotted" />
      <TextLines x={x} y={nextY + 17} textLines={captions[2]} textColor={colors.muted} />
    </g>}
    <TextLines x={x} y={nextY + 35} textLines={footer} textColor={colors.muted} />
    {tableHeaders.map((text, i) => <TextLines key={i} x={tableX + columnX[i] + (i === 0 ? STOCK.swatchArea : 0)} y={tableTop} textLines={text} anchor={i >= 2 ? "end" : "start"} textColor={colors.muted} />)}
    {rows.map(({ name, date, quantity, remaining }, index) => {
      const y = tableTop + 25 + index * rowPitch;
      return <g key={index}>
        <Connector x1={tableX} x2={tableX + columnX.at(-1)} y1={y - 4} y2={y - 4} lineWidth={1} />
        <rect x={tableX} y={y + 3} width={9} height={9} rx={2} fill={lotFills[index]} />
        {[name, date, quantity, remaining].map((text, i) =>
          <TextLines key={i} x={tableX + columnX[i] + (i === 0 ? STOCK.swatchArea : 0)} y={y} textLines={text} anchor={i >= 2 ? "end" : "start"} textColor={i === 1 ? colors.muted : colors.strong} />)}
      </g>;
    })}
  </g>;
}

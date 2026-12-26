import React from "react";
import {
  englishLabels,
  Connector, TextFitError, TextLines, TitleBlock, TYPE_SCALE, amountFormatter, contrastRatio, evenCeil, layoutVoronoiTreemap,
  mixHex, pointOnCircle, readableInk, roundCoordinate, roundedPolygonPath, seriesColors, shareTexts, styleText, sumAmounts,
  textOn, useTheme, wrapLines, wrapTitleBlock,
} from "svgdiagram-ai/kit";

const FIELD = Object.freeze({ radius: 188, maxRadius: 272, edge: 14, separation: 35, faces: 6, labelPadding: 3 });
const GRAPHIC_CONTRAST = 3;
const LEDGER = Object.freeze({ nameWidth: 172, amountWidth: 135, gutter: 18, groupGap: 12, rowGap: 4 });

export function layoutInvestmentPortfolio({ unit, groups, allocations }, measureText, options, localize = englishLabels) {
  const values = allocations.map(({ value }) => value);
  const total = sumAmounts(values);
  const format = amountFormatter([...values, total], undefined, localize.language);
  const shares = shareTexts(values, localize.language);
  const text = (value, style, maxWidth) => wrapLines(value, { measureText, style, maxWidth, wordCap: 450 });
  const rows = allocations.map(({ label, group, value }, i) => {
    const key = String.fromCharCode(65 + i);
    return {
      key, group, value,
      code: text(key, TYPE_SCALE.title, 65),
      share: text(shares[i], TYPE_SCALE.small, 75),
      caption: text(key + "  " + label, TYPE_SCALE.small, LEDGER.nameWidth),
      amount: text(format(value), TYPE_SCALE.smallStrong, LEDGER.amountWidth),
    };
  });
  const paletteGroups = groups.map(({ label }, index) => {
    const entries = rows.filter(({ group }) => group === label);
    return {
      id: "group-" + index,
      title: text(label, TYPE_SCALE.title, LEDGER.nameWidth),
      amount: text(format(sumAmounts(entries.map(({ value }) => value))), TYPE_SCALE.smallStrong, LEDGER.amountWidth),
      entries,
    };
  });
  const summary = wrapTitleBlock({
    eyebrow: localize("Portfolio total"), title: localize.withUnit(format(total), unit), description: localize("Cell area approximates share · percentages rounded"),
  }, { measureText, style: styleText(options), maxWidth: 300, wordCap: 590 });
  const chartTop = summary.height + 22;
  const centerX = FIELD.radius + FIELD.edge;
  const centerY = chartTop + FIELD.radius;
  const outline = Array.from({ length: FIELD.faces }, (_, index) => {
    const angle = 30 + index * 360 / FIELD.faces;
    return pointOnCircle({ cx: centerX, cy: centerY, radius: FIELD.radius, angle });
  });
  const cells = layoutVoronoiTreemap({
    outline,
    items: paletteGroups.map(({ id, entries }) => ({ id, children: entries.map(({ key, value }) => ({ id: key, value })) })),
  });
  const parentIndex = new Map(paletteGroups.map((group, i) => [group.id, i]));
  const indexed = new Map(rows.map((row) => [row.key, row]));
  const codeRadius = (child) => Math.hypot(child.code.width, child.code.height) / 2 + FIELD.labelPadding;
  const scale = Math.max(1, ...cells.filter(({ id }) => indexed.has(id)).map(({ id, clearance }) => codeRadius(indexed.get(id)) / clearance));
  const radius = evenCeil(FIELD.radius * scale);
  if (radius > FIELD.maxRadius) throw new TextFitError("An initiative cell is too narrow to show its key within the field");
  const project = ([x, y]) => [
    roundCoordinate(FIELD.edge + (x - FIELD.edge) * radius / FIELD.radius),
    roundCoordinate(chartTop + (y - chartTop) * radius / FIELD.radius),
  ];
  const shapes = cells.map((cell) => {
    const child = indexed.get(cell.id);
    const [x, y] = project(cell.labelPoint);
    const pairRadius = child && Math.hypot(Math.max(child.code.width, child.share.width), child.code.height + child.share.height) / 2 + FIELD.labelPadding;
    return {
      ...cell, x, y, child, withShare: child && pairRadius <= cell.clearance * radius / FIELD.radius,
      group: parentIndex.get(cell.parent ?? cell.id),
      path: roundedPolygonPath(cell.polygon.map(project), cell.depth === 1 ? 2 : 1),
    };
  });
  const ledgerX = FIELD.edge + radius * 2 + FIELD.separation;
  const amountX = ledgerX + LEDGER.gutter
    + Math.max(...paletteGroups.flatMap(({ title, entries }) => [title.width + 16, ...entries.map(({ caption }) => caption.width + 16)]))
    + Math.max(...paletteGroups.flatMap(({ amount, entries }) => [amount.width, ...entries.map((row) => row.amount.width)]));
  let ledgerY = chartTop + 20;
  const ledger = paletteGroups.map((group) => {
    const headerY = ledgerY;
    ledgerY += Math.max(group.title.height, group.amount.height) + 9;
    const entries = group.entries.map((entry) => {
      const y = ledgerY;
      ledgerY += Math.max(entry.caption.height, entry.amount.height) + LEDGER.rowGap;
      return { ...entry, y };
    });
    ledgerY += LEDGER.groupGap;
    return { ...group, headerY, entries };
  });
  return {
    width: evenCeil(Math.max(amountX + FIELD.edge, summary.width + FIELD.edge * 2)),
    height: evenCeil(Math.max(chartTop + radius * 2 + 8, ledgerY)),
    summary, ledger, ledgerX, amountX, shapes,
  };
}

export function InvestmentPortfolioBody({ layout }) {
  const theme = useTheme();
  const { colors } = theme;
  const { summary, ledger, ledgerX, amountX, shapes } = layout;
  const groupPaints = seriesColors(ledger.length, { palette: colors.palette, theme });
  const cells = shapes.filter(({ child }) => child).map((cell, i) => {
    const tint = mixHex(groupPaints[cell.group], colors.surface, 0.43 + i % 3 * 0.08);
    return { ...cell, fill: readableInk(tint, colors.surface, colors.contrast, GRAPHIC_CONTRAST) };
  });
  const background = theme.grounds[0].background;
  const edgeGround = cells.reduce((weakest, { fill }) =>
    contrastRatio(colors.contrast, fill) < contrastRatio(colors.contrast, weakest) ? fill : weakest, background);
  const edgeInk = (color) => readableInk(readableInk(color, colors.contrast, background, GRAPHIC_CONTRAST), colors.contrast, edgeGround, GRAPHIC_CONTRAST);
  const divider = edgeInk(colors.surface);
  const groupInks = groupPaints.map(edgeInk);
  const borders = shapes.filter(({ child }) => !child);
  return <g>
    <TitleBlock x={FIELD.edge} y={0} titleBlock={summary} />
    {cells.map(({ id, path, child, fill }) => <path key={id} d={path} fill={fill} stroke={divider} strokeWidth={1.2} data-initiative={child.key} />)}
    {borders.map(({ id, group, path }) => <path key={id} d={path} fill="none" stroke={groupInks[group]} strokeWidth={2.8} />)}
    {cells.map(({ id, child, withShare, x, y, fill }) => {
      const ink = textOn(fill);
      const top = y - (child.code.height + (withShare ? child.share.height : 0)) / 2;
      return <g key={id}>
        <TextLines x={x} y={top} textLines={child.code} anchor="middle" textColor={ink} />
        {withShare && <TextLines x={x} y={top + child.code.height} textLines={child.share} anchor="middle" textColor={ink} />}
      </g>;
    })}
    {ledger.map(({ id, title, amount, headerY, entries }, index) => <g key={id}>
      <rect x={ledgerX} y={headerY + 4} width={10} height={10} rx={2} fill={groupInks[index]} />
      <TextLines x={ledgerX + 17} y={headerY} textLines={title} textColor={colors.strong} />
      <TextLines x={amountX} y={headerY} textLines={amount} anchor="end" textColor={colors.strong} />
      <Connector x1={ledgerX} x2={amountX} y1={entries[0].y - 5} y2={entries[0].y - 5} lineWidth={1} />
      {entries.map(({ key, caption, amount: value, y }) => <g key={key}>
        <TextLines x={ledgerX + 17} y={y} textLines={caption} textColor={colors.body} />
        <TextLines x={amountX} y={y} textLines={value} anchor="end" textColor={colors.muted} />
      </g>)}
    </g>)}
  </g>;
}

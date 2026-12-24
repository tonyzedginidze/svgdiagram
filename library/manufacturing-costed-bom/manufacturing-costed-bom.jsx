import React from "react";
import {
  englishLabels,
  Badge, Connector, TextLines, TYPE_SCALE, amountFormatter, badgeDimensions, evenCeil, measureBadgeLabel, measureLines,
  mixHex, pointOnCircle, sectorPath, seriesColors, styleText, sumAmountProducts, sumAmounts, textOn, useTheme, valuePosition, wrapLines,
} from "svgdiagram-ai/kit";

const RINGS = { minHole: 46, groupWidth: 25, gap: 2, partWidth: 35 };
const PAD = 8;
const BADGE_SIZE = badgeDimensions("xs").badgeSize;
const ROW_HEIGHT = BADGE_SIZE + 4;
const COLUMN_GAP = 14;

export function layoutCostedBom({ unit, groups, components, allocations }, measureText, options, localize = englishLabels) {
  const line = (text, style = TYPE_SCALE.smallStrong) => measureLines([text], { measureText, style });
  const format = amountFormatter(components.map(({ price }) => price), undefined, localize.language);
  const indexed = new Map(components.map((part, i) => [part.label, { ...part, id: String.fromCharCode(65 + i), quantity: 0 }]));
  const assemblies = groups.map(({ label, quantity }) => {
    const parts = allocations.filter(({ from }) => from === label).map(({ to, quantity: perAssembly }) => {
      const part = indexed.get(to);
      const units = quantity * perAssembly;
      part.quantity += units;
      return { part, units, perAssembly, code: line(part.id) };
    });
    const total = sumAmountProducts(parts.map(({ part, units }) => [part.price, units]));
    return { name: line(label), count: line(`×${format(quantity)}`, TYPE_SCALE.small), parts, total };
  });
  const parts = [...indexed.values()].map(({ label, id, price, quantity }) => ({
    label, badge: measureBadgeLabel(id, { size: "xs", measureText }),
    name: line(label), quantity: line(format(quantity), TYPE_SCALE.small),
    amount: line(format(sumAmountProducts([[price, quantity]]))),
  }));
  const terms = assemblies.flatMap(({ parts }) => parts.map(({ part, units }) => [part.price, units]));
  const total = sumAmountProducts(terms);
  const totalText = line(format(total), styleText(options).title);
  const unitText = line(unit, TYPE_SCALE.small);
  const centerHeight = totalText.height + unitText.height;
  const hole = Math.max(RINGS.minHole, evenCeil(Math.hypot(Math.max(totalText.width, unitText.width) / 2, centerHeight / 2) + 5));
  const groupOuter = hole + RINGS.groupWidth;
  const partInner = groupOuter + RINGS.gap;
  const outer = partInner + RINGS.partWidth;
  const cx = outer + PAD;
  const cy = outer + PAD;
  const note = wrapLines(localize("Angles show cost shares · zero costs appear in the list"), { style: TYPE_SCALE.small, maxWidth: outer * 2, measureText });
  const base = { cx, cy };
  const position = (terms) => valuePosition(sumAmountProducts(terms), 0, total) * 360;
  let cursor = 0;
  const arcs = assemblies.map(({ parts }) => {
    const start = cursor ? position(terms.slice(0, cursor)) : 0;
    const sectors = parts.map(({ code, part }) => {
      const start = cursor ? position(terms.slice(0, cursor)) : 0;
      cursor++;
      const end = position(terms.slice(0, cursor));
      if (end <= start) return null;
      const radius = (partInner + outer) / 2;
      const reach = Math.hypot(code.width, code.height) / 2 + 2;
      const middle = (start + end) / 2;
      const labelSpace = (end - start) * Math.PI / 360;
      return {
        path: sectorPath({ ...base, inner: partInner, outer, start, end }), id: part.id,
        code: reach < RINGS.partWidth / 2 && labelSpace > Math.asin(reach / radius) ? code : null,
        point: pointOnCircle({ ...base, radius, angle: middle }),
      };
    });
    const end = position(terms.slice(0, cursor));
    return { path: end > start ? sectorPath({ ...base, inner: hole, outer: groupOuter, start, end }) : null, sectors };
  });
  const ledgerX = cx + outer + 31;
  const nameX = ledgerX + BADGE_SIZE + 6;
  const purchaseList = line(localize("Purchase list"));
  const quantityHeading = line(localize("Qty"), TYPE_SCALE.small);
  const groupHeading = line(localize("Assemblies · pieces per assembly"));
  const amounts = assemblies.map(({ total }) => line(format(total)));
  const quantityX = nameX + Math.max(purchaseList.width, ...parts.map(({ name }) => name.width)) + COLUMN_GAP;
  const amountX = quantityX + Math.max(quantityHeading.width, ...parts.map(({ quantity }) => quantity.width)) + COLUMN_GAP;
  const right = Math.max(
    amountX + Math.max(unitText.width, ...parts.map(({ amount }) => amount.width), ...amounts.map(({ width }) => width)),
    ledgerX + groupHeading.width,
    ledgerX + Math.max(...assemblies.map(({ name, count }, index) => name.width + count.width + amounts[index].width + 55)),
  );
  const groupY = 32 + parts.length * ROW_HEIGHT;
  let nextY = groupY + groupHeading.height + 7;
  const entries = assemblies.map(({ name, count, parts }, index) => {
    const quantityText = parts.map(({ part, perAssembly }) => `${part.id} ×${format(perAssembly)}`).join(" · ");
    const breakdown = wrapLines(quantityText, { style: TYPE_SCALE.small, maxWidth: right - ledgerX - 20, measureText });
    const y = nextY;
    nextY += name.height + breakdown.height + 9;
    return { name, count, breakdown, amount: amounts[index], y };
  });
  const noteY = cy + outer + 10;
  return {
    ...base, outer, partInner, groupOuter, hole, arcs, total, totalText, unitText, centerHeight, note, noteY,
    ledgerX, nameX, quantityX, amountX, right, purchaseList, quantityHeading, groupHeading, groupY, parts, entries,
    width: evenCeil(right + PAD),
    height: evenCeil(Math.max(nextY, noteY + note.height) + PAD),
  };
}

export function CostedBomBody({ layout }) {
  const theme = useTheme(), { colors } = theme;
  const {
    cx, cy, outer, partInner, groupOuter, hole, arcs, total, totalText, unitText, centerHeight, note, noteY,
    ledgerX, nameX, quantityX, right, purchaseList, quantityHeading, groupHeading, groupY, parts, entries, height,
  } = layout;
  const inks = seriesColors(arcs.length, { theme, palette: colors.palette });
  const circle = { cx, cy, start: 0, end: 360 };
  return <g>
    {!total && <>
      <path d={sectorPath({ ...circle, inner: hole, outer: groupOuter })} fill={colors.soft} />
      <path d={sectorPath({ ...circle, inner: partInner, outer })} fill={colors.soft} />
    </>}
    {arcs.map(({ path, sectors }, index) => <g key={index}>
      {path && <path d={path} fill={inks[index]} />}
      {sectors.map((sector, partIndex) => {
        if (!sector) return null;
        const { path, code, point, id } = sector;
        const fill = mixHex(inks[index], colors.surface, 0.34 + partIndex % 3 * 0.15);
        return <g key={id}>
          <path d={path} fill={fill} />
          {code && <TextLines x={point[0]} y={point[1] - code.height / 2} textLines={code} anchor="middle" textColor={textOn(fill)} />}
        </g>;
      })}
    </g>)}
    <TextLines x={cx} y={cy - centerHeight / 2} textLines={totalText} anchor="middle" />
    <TextLines x={cx} y={cy - centerHeight / 2 + totalText.height} textLines={unitText} anchor="middle" />
    <TextLines x={cx} y={noteY} textLines={note} anchor="middle" textColor={colors.muted} />
    <Connector x1={ledgerX - 14} x2={ledgerX - 14} y1={1} y2={height - 5} lineWidth={0.8} />
    <TextLines x={ledgerX} y={2} textLines={purchaseList} />
    <TextLines x={quantityX} y={2} textLines={quantityHeading} />
    <TextLines x={right} y={2} textLines={unitText} anchor="end" />
    {parts.map(({ label, badge, name, quantity, amount }, index) => {
      const y = 22 + index * ROW_HEIGHT;
      return <g key={label}>
        <Badge x={ledgerX} y={y} label={badge} size="xs" radius="full" color={colors.muted} />
        <TextLines x={nameX} y={y + 2} textLines={name} />
        <TextLines x={quantityX} y={y + 2} textLines={quantity} />
        <TextLines x={right} y={y + 2} textLines={amount} anchor="end" />
        <Connector x1={ledgerX} x2={right} y1={y + ROW_HEIGHT - 2} y2={y + ROW_HEIGHT - 2} lineWidth={0.7} />
      </g>;
    })}
    <TextLines x={ledgerX} y={groupY} textLines={groupHeading} />
    {entries.map(({ name, count, breakdown, amount, y }, index) => <g key={index}>
      <Connector x1={ledgerX + 2} x2={ledgerX + 13} y1={y + 8} y2={y + 8} lineWidth={4} color={inks[index]} />
      <TextLines x={ledgerX + 20} y={y} textLines={name} />
      <TextLines x={ledgerX + 27 + name.width} y={y} textLines={count} />
      <TextLines x={right} y={y} textLines={amount} anchor="end" />
      <TextLines x={ledgerX + 20} y={y + name.height} textLines={breakdown} textColor={colors.muted} />
    </g>)}
  </g>;
}

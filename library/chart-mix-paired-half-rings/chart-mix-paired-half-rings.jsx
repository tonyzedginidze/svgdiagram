import React from "react";
import {
  englishLabels,
  Connector, StyleSolid, TextLines, TYPE_SCALE, amountFormatter, decimalIntegerGrid, evenCeil, floorCirclePoint,
  isometricProjection, mixHex, prismFaceFills, ringSectorFaces, ringSectorPaintOrder,
  rationalNumber, readableInk, seriesColors, shareTexts, styleGeometry, styleText, sumAmounts, textOn, useTheme, visibleParts, wrapLines,
} from "svgdiagram-ai/kit";

const RING = Object.freeze({ outer: 137, inner: 83, height: 15, unitX: 0.9, unitY: 0.75, gap: 8, inset: 17 });
const KEY = Object.freeze({ leftGap: 28, pad: 18, lineGap: 6, minName: 98, quantityGap: 22 });

export function layoutPairedMixRings({ countLabel, valueLabel, unit, segments }, measureText, options, localize = englishLabels) {
  const count = segments.map((segment) => segment.count);
  const value = segments.map((segment) => segment.value);
  const counts = shareTexts(count, localize.language);
  const values = shareTexts(value, localize.language);
  const countTotal = sumAmounts(count);
  const valueTotal = sumAmounts(value);
  const number = amountFormatter([...count, ...value, countTotal, valueTotal], undefined, localize.language);
  const fit = (text, style = TYPE_SCALE.small, maxWidth = 155) => wrapLines(text, { style, measureText, maxWidth, wordCap: Math.max(maxWidth, 440) });
  const names = [fit(countLabel, TYPE_SCALE.bodyStrong, 146), fit(valueLabel, TYPE_SCALE.bodyStrong, 146)];
  const headingStyle = styleText(options).title;
  const amounts = [fit(number(countTotal), headingStyle, 146), fit(localize.withUnit(number(valueTotal), unit), headingStyle, 146)];
  const headingHeight = Math.max(...names.map((name, i) => name.height + amounts[i].height + 5));
  const radiusX = RING.outer * RING.unitX * Math.SQRT2;
  const radiusY = RING.outer * RING.unitY * Math.SQRT2;
  const centerX = evenCeil(Math.max(radiusX + RING.inset, ...[...names, ...amounts].map(({ width }) => width + 20)));
  const centerY = evenCeil(radiusY + headingHeight + 34 + RING.height);
  const sides = [count, value].map((basis, side) => {
    const project = isometricProjection({
      x: centerX + (side ? 1 : -1) * RING.gap / 2, y: centerY,
      unitX: RING.unitX, unitY: RING.unitY, unitZ: 1,
    });
    const parts = decimalIntegerGrid(basis).values;
    const total = parts.reduce((sum, part) => sum + part, 0n);
    let used = 0n;
    return ringSectorPaintOrder(parts.flatMap((part, i) => {
      if (!part) return [];
      const from = rationalNumber(used * 180n, total);
      used += part;
      const until = rationalNumber(used * 180n, total);
      if (until <= from) return [];
      const [startAngle, endAngle] = side ? [from, until] : [-until, -from];
      const faces = ringSectorFaces(project, [0, 0, 0], RING.inner, RING.outer, startAngle, endAngle, RING.height);
      if (!faces) return [];
      const label = fit((side ? values : counts)[i], TYPE_SCALE.smallStrong);
      const [x, y] = project([...floorCirclePoint([0, 0], (RING.outer + RING.inner) / 2, (startAngle + endAngle) / 2), RING.height]);
      const horizontal = label.width / 2 + 2;
      const vertical = label.height / 2 + 2;
      const caption = [[x - horizontal, y - vertical], [x + horizontal, y - vertical], [x + horizontal, y + vertical], [x - horizontal, y + vertical]];
      return [{ i, faces, startAngle, endAngle, label: visibleParts(caption, [faces.top]).length ? null : label, x, y }];
    }));
  });
  const ledgerX = centerX * 2 + KEY.leftGap;
  const headers = [localize("Segment"), localize("Count · share"), localize("Value · share")].map((text) => fit(text, TYPE_SCALE.smallStrong));
  const rows = segments.map(({ label }, i) => ({
    name: fit(label, TYPE_SCALE.bodyStrong),
    countShare: fit(number(count[i]) + " · " + counts[i]),
    valueShare: fit(number(value[i]) + " · " + values[i], TYPE_SCALE.bodyStrong),
  }));
  const nameColumn = Math.max(KEY.minName, headers[0].width, ...rows.map(({ name }) => name.width));
  const countColumn = Math.max(headers[1].width, ...rows.map(({ countShare }) => countShare.width));
  const valueColumn = Math.max(headers[2].width, ...rows.map(({ valueShare }) => valueShare.width));
  const countX = ledgerX + KEY.pad + nameColumn + KEY.quantityGap + countColumn;
  const valueX = countX + KEY.quantityGap + valueColumn;
  const rowPitch = Math.max(34, ...rows.flatMap(({ name, countShare, valueShare }) => [name.height + 10, countShare.height + 10, valueShare.height + 10]));
  const ledgerTop = centerY - 71;
  const footer = fit(localize("Each half totals 100% · shares are rounded"), TYPE_SCALE.small, 290);
  const bottom = centerY + radiusY + 12;
  return {
    width: evenCeil(Math.max(valueX, ledgerX + footer.width) + KEY.pad),
    height: evenCeil(Math.max(bottom + 18, ledgerTop + 31 + rows.length * rowPitch + footer.height + 20)),
    centerX, centerY, names, amounts, sides, ledgerTop, ledgerX, countX, valueX, headers, rows, rowPitch, footer, radiusY,
  };
}

export function PairedMixRingsBody({ layout }) {
  const theme = useTheme();
  const { colors } = theme;
  const { centerX, centerY, names, amounts, sides, ledgerTop, ledgerX, countX, valueX, headers, rows, rowPitch, footer, radiusY } = layout;
  const palette = seriesColors(rows.length, { palette: colors.palette, theme });
  const ringColors = palette.map((color) => mixHex(color, colors.surface, 0.28));
  const background = theme.grounds[0].background;
  const keyColors = palette.map((color) => readableInk(color, colors.contrast, background, 3));
  const paint = styleGeometry({ ...theme.options, cardFill: "solid", borderWeight: "none", shadow: "none" });
  return <g>
    {names.map((text, side) => {
      const x = centerX + (side ? 1 : -1) * centerX / 2;
      return <g key={side}>
        <TextLines x={x} y={0} anchor="middle" textLines={text} textColor={colors.muted} />
        <TextLines x={x} y={text.height + 4} anchor="middle" textLines={amounts[side]} textColor={colors.strong} />
      </g>;
    })}
    <Connector x1={centerX} x2={centerX} y1={centerY - radiusY - 24} y2={centerY + radiusY + 8} lineWidth={1} dash="dotted" />
    {sides.map((slices, side) => <g key={side}>
      {slices.map(({ i, faces }) => <StyleSolid key={i} faces={faces} color={ringColors[i]} treatment={paint} />)}
      {slices.map(({ i, label, x, y }) => label && <TextLines key={i} x={x} y={y - label.height / 2} anchor="middle" textLines={label} textColor={textOn(prismFaceFills(ringColors[i], theme).top)} />)}
    </g>)}
    {headers.map((text, i) => <TextLines key={i} x={[ledgerX + KEY.pad, countX, valueX][i]} y={ledgerTop} anchor={i ? "end" : "start"} textLines={text} textColor={colors.muted} />)}
    {rows.map(({ name, countShare, valueShare }, i) => {
      const y = ledgerTop + 28 + i * rowPitch;
      return <g key={i}>
        <Connector x1={ledgerX} x2={valueX} y1={y - KEY.lineGap} y2={y - KEY.lineGap} lineWidth={1} />
        <rect x={ledgerX} y={y + 4} width={10} height={10} rx={2} fill={keyColors[i]} />
        <TextLines x={ledgerX + KEY.pad} y={y} textLines={name} textColor={colors.strong} />
        <TextLines x={countX} y={y} anchor="end" textLines={countShare} textColor={colors.body} />
        <TextLines x={valueX} y={y} anchor="end" textLines={valueShare} textColor={colors.strong} />
      </g>;
    })}
    <TextLines x={ledgerX} y={ledgerTop + 31 + rows.length * rowPitch} textLines={footer} textColor={colors.muted} />
  </g>;
}

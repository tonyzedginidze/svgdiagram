import React from "react";
import {
  englishLabels,
  Connector, LegendItem, StyleSolid, TextLines, TitleBlock, TYPE_SCALE, amountFormatter, boxFaces, evenCeil,
  isometricPaintOrder, isometricProjection, measureLegendItem, mixHex, scopedId, styleGeometry,
  styleText, useTheme, wrapLines, wrapTitleBlock,
} from "svgdiagram-ai/kit";

const CASE = Object.freeze({ u: 22, v: 12, z: 24, pad: 0.19, height: 0.66, cut: 0.24, floor: 0.15, foot: 9, gap: 32 });
const SLOT = Object.freeze({ pitch: 0.87, side: 0.66, height: 0.76, seam: 0.09 });

function crate(project, columns, rows, needed) {
  const width = columns * SLOT.pitch + 2 * CASE.pad;
  const depth = rows * SLOT.pitch + 2 * CASE.pad;
  const face = (at, size) => boxFaces(project, at, size);
  const shell = [
    face([0, 0, -CASE.floor], [width, depth, CASE.floor]),
    face([0, 0, 0], [width, CASE.pad, CASE.height]),
    face([0, CASE.pad, 0], [CASE.pad, depth - CASE.pad, CASE.height]),
  ];
  const cut = [
    face([width - CASE.pad, CASE.pad, 0], [CASE.pad, depth - CASE.pad, CASE.cut]),
    face([CASE.pad, depth - CASE.pad, 0], [width - 2 * CASE.pad, CASE.pad, CASE.cut]),
  ];
  const positions = Array.from({ length: columns * rows }, (_, i) => ({
    at: [CASE.pad + (i % columns + 0.5) * SLOT.pitch - SLOT.side / 2, CASE.pad + (Math.floor(i / columns) + 0.5) * SLOT.pitch - SLOT.side / 2, 0],
    size: [SLOT.side, SLOT.side, SLOT.height],
    kind: i < needed ? "needed" : "surplus",
  }));
  return { shell, cut, units: isometricPaintOrder(positions).map(({ at, kind }) => ({ xy: project(at), kind })) };
}

export function layoutCasePackOverhang({ products }, measureText, options, localize = englishLabels) {
  const format = amountFormatter(products.map(({ quantity }) => quantity), undefined, localize.language);
  const text = (value, style = TYPE_SCALE.small, maxWidth = 176) => wrapLines(value, { measureText, style, maxWidth, wordCap: maxWidth + 40 });
  const lots = products.map(({ label, quantity, packRows, packColumns }) => {
    const size = packRows * packColumns;
    const ordered = Math.ceil(quantity / size) * size;
    const surplus = ordered - quantity;
    const paid = ordered / size;
    const title = text(label, TYPE_SCALE.title);
    return {
      packRows, packColumns, title, needed: size - surplus, surplus,
      order: text(localize("{0} needed · {1} ordered", [format(quantity), format(ordered)]), TYPE_SCALE.smallStrong),
      packed: text(localize("{0} × {1} units", [format(paid) + (paid === 1 ? localize(" case") : localize(" cases")), size])),
      last: text(localize("{0} surplus in final case", [format(surplus)]), TYPE_SCALE.smallStrong),
      planWidth: ((packRows + packColumns) * SLOT.pitch + 4 * CASE.pad) * CASE.u,
      planHeight: ((packRows + packColumns) * SLOT.pitch + 4 * CASE.pad) * CASE.v + CASE.floor * CASE.z,
    };
  });
  const total = lots.reduce((count, { surplus }) => count + surplus, 0);
  const summary = wrapTitleBlock({
    eyebrow: localize("Order overhang"), title: localize("{0} surplus units", [format(total)]),
    description: localize("Required quantities rounded up to whole cases"),
  }, { measureText, style: styleText(options), maxWidth: 214, wordCap: 275 });
  const key = [localize("Needed in final case"), localize("Surplus bought")].map((label) =>
    measureLegendItem({ label }, { measureText, size: "sm", maxWidth: 165 }));
  const keyWidth = key.reduce((sum, item) => sum + item.width, 0) + 23;
  const station = evenCeil(Math.max(...lots.flatMap((lot) => [lot.planWidth, lot.title.width, lot.order.width, lot.packed.width, lot.last.width])));
  const span = station * lots.length + CASE.gap * (lots.length - 1);
  const width = evenCeil(Math.max(span + 2 * CASE.foot, summary.width + keyWidth + 49));
  const titleY = summary.height + 22;
  const pictureY = titleY + Math.max(...lots.map(({ title }) => title.height)) + SLOT.height * CASE.z + 17;
  const bottom = pictureY + Math.max(...lots.map(({ planHeight }) => planHeight)) + 15;
  const pitch = Math.max(...lots.flatMap((lot) => [lot.order.height, lot.packed.height, lot.last.height])) + 3;
  const projection = { unitX: CASE.u, unitY: CASE.v, unitZ: CASE.z };
  const plans = lots.map((lot, i) => {
    const center = (width - span) / 2 + station / 2 + i * (station + CASE.gap);
    const origin = center + (lot.packRows - lot.packColumns) * SLOT.pitch * CASE.u / 2;
    const project = isometricProjection({ ...projection, x: origin, y: pictureY });
    return { ...lot, center, ...crate(project, lot.packColumns, lot.packRows, lot.needed) };
  });
  const local = isometricProjection({ ...projection, x: 0, y: 0 });
  const prototype = [
    boxFaces(local, [0, 0, 0], [SLOT.side, SLOT.side, SLOT.height * 0.78]),
    boxFaces(local, [SLOT.seam, SLOT.seam, SLOT.height * 0.78], [SLOT.side - 2 * SLOT.seam, SLOT.side - 2 * SLOT.seam, SLOT.height * 0.22]),
  ];
  return { width, height: evenCeil(bottom + pitch * 3 + 9), summary, key, keyWidth, plans, titleY, bottom, pitch, prototype };
}

export function CasePackOverhangBody({ layout }) {
  const theme = useTheme();
  const { colors } = theme;
  const { width, summary, key, keyWidth, plans, titleY, bottom, pitch, prototype } = layout;
  const paint = styleGeometry({ ...theme.options, cardFill: "solid", borderWeight: "none", shadow: "none" });
  const carton = mixHex(colors.muted, colors.surface, 0.71);
  const shades = { needed: mixHex(colors.accent, colors.surface, 0.17), surplus: mixHex(colors.accent, colors.surface, 0.77) };
  const ids = Object.fromEntries(Object.entries(shades).map(([key, color]) => [key, scopedId("case-pack-unit", [key, color, ...Object.values(prototype[0]).flat(2)])]));
  let start = width - CASE.foot - keyWidth;
  return <g>
    <defs>
      {Object.entries(shades).map(([kind, color]) => <g id={ids[kind]} key={kind}>
        {prototype.map((faces, i) => <StyleSolid key={i} faces={faces} color={color} treatment={paint} />)}
      </g>)}
    </defs>
    <TitleBlock titleBlock={summary} x={CASE.foot} y={0} />
    {key.map((legendItem, index) => {
      const x = start;
      start += legendItem.width + 23;
      return <LegendItem key={index} x={x} y={summary.height - legendItem.height} legendItem={legendItem}
        color={index ? shades.surplus : shades.needed} />;
    })}
    <Connector x1={CASE.foot} x2={width - CASE.foot} y1={summary.height + 11} y2={summary.height + 11} lineWidth={1} />
    {plans.map(({ title, center, shell, cut, units, order, packed, last }, i) => <g key={i}>
      <TextLines x={center} y={titleY} anchor="middle" textLines={title} textColor={colors.strong} />
      {shell.map((faces, index) => <StyleSolid key={index} faces={faces} color={carton} treatment={paint} />)}
      {units.map(({ xy: [x, y], kind }, index) => <use key={index} x={x} y={y} href={`#${ids[kind]}`} />)}
      {cut.map((faces, index) => <StyleSolid key={index} faces={faces} color={carton} treatment={paint} />)}
      <TextLines x={center} y={bottom} anchor="middle" textLines={order} textColor={colors.strong} />
      <TextLines x={center} y={bottom + pitch} anchor="middle" textLines={packed} textColor={colors.muted} />
      <TextLines x={center} y={bottom + pitch * 2} anchor="middle" textLines={last} textColor={colors.strong} />
    </g>)}
  </g>;
}

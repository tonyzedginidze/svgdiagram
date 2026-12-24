import React from "react";
import {
  englishLabels,
  Connector, StyleSolid, TextLines, TitleBlock, TYPE_SCALE, amountFormatter, boxFaces, evenCeil,
  mixHex, readableInk, roundCoordinate, seriesColors, styleGeometry, styleText, sumAmounts, useTheme, wrapLines, wrapTitleBlock,
} from "svgdiagram-ai/kit";

const SLOT = Object.freeze({ width: 416, depth: 28, slope: 0.48, lip: 5, piece: 23, wall: 8, row: 98, pad: 13, gap: 35 });

export function layoutAssemblyClearance({ unit, opening, parts }, measureText, options, localize = englishLabels) {
  const specs = [
    [localize("Tight limit"), opening.minimum, "maximum"], [localize("Nominal"), opening.nominal, "nominal"], [localize("Loose limit"), opening.maximum, "minimum"],
  ];
  const available = specs.map(([title, slot, basis]) => {
    const lengths = parts.map((part) => part[basis]);
    return { title, slot, lengths, total: sumAmounts(lengths), clearance: sumAmounts([slot, ...lengths.map((value) => -value)]) };
  });
  const fmt = amountFormatter(available.flatMap(({ slot, total, clearance }) => [slot, total, clearance]), undefined, localize.language);
  const fit = (value, style = TYPE_SCALE.small, maxWidth = 166) => wrapLines(value, { style, measureText, maxWidth, wordCap: maxWidth + 35 });
  const summary = wrapTitleBlock({
    eyebrow: localize("Minimum clearance"),
    title: (available[0].clearance < 0 ? localize("{0} {1} interference", [fmt(-available[0].clearance), unit]) : fmt(available[0].clearance) + " " + unit),
    description: localize("Smallest opening with the largest parts"),
  }, { measureText, style: styleText(options), maxWidth: 274, wordCap: 335 });
  const labels = available.map(({ title }) => fit(title, TYPE_SCALE.bodyStrong));
  const keys = parts.map(({ label }) => fit(label, TYPE_SCALE.smallStrong));
  const origin = evenCeil(Math.max(summary.width / 2, ...labels.map(({ width }) => width)) + SLOT.depth + SLOT.pad + 10);
  const sideX = origin + SLOT.width + SLOT.gap;
  const top = summary.height + 61;
  const physical = Math.max(...available.flatMap(({ slot, total }) => [slot, total]));
  const x = (value) => SLOT.width * value / physical;
  const boxes = available.map(({ slot, lengths, total, clearance }, i) => {
    const baseY = top + i * SLOT.row;
    const project = ([u, v, z]) => [roundCoordinate(origin + u - v), roundCoordinate(baseY + (v - SLOT.depth) * SLOT.slope - z)];
    const deck = boxFaces(project, [0, 0, -SLOT.lip], [x(slot), SLOT.depth, SLOT.lip]);
    const left = boxFaces(project, [-SLOT.wall, 0, -SLOT.lip], [SLOT.wall, SLOT.depth, SLOT.piece + SLOT.lip]);
    const right = clearance >= 0
      ? boxFaces(project, [x(slot), 0, -SLOT.lip], [SLOT.wall, SLOT.depth, SLOT.piece + SLOT.lip])
      : null;
    const pieces = lengths.map((length, point) => {
      const previous = sumAmounts([0, ...lengths.slice(0, point)]);
      const through = sumAmounts([previous, length]);
      return boxFaces(project, [x(previous), 0, 0], [x(through) - x(previous), SLOT.depth, SLOT.piece]);
    });
    const endFace = project([x(slot), SLOT.depth, 0]);
    const lastPart = project([x(total), SLOT.depth, 0]);
    const status = clearance === 0 ? localize("Flush fit") : localize(clearance > 0 ? "{0} {1} clearance" : "{0} {1} interference", [fmt(Math.abs(clearance)), unit]);
    return {
      pieces, deck, left, right, endFace, lastPart, paintGap: clearance,
      title: labels[i], pointsY: baseY + 10,
      status: fit(status, TYPE_SCALE.bodyStrong, 220),
      detail: fit(localize("Opening {0} · parts {1}", [fmt(slot), fmt(total)]), TYPE_SCALE.small, 218),
    };
  });
  const keyWidth = keys.reduce((sum, { width }) => sum + width + 27, 0);
  const footer = fit(localize("Same scale in all three views · stated limits combined"), TYPE_SCALE.small, 428);
  const width = evenCeil(Math.max(sideX + Math.max(...boxes.flatMap(({ status, detail }) => [status.width, detail.width])) + SLOT.pad, origin + keyWidth));
  const bottom = boxes.at(-1).pointsY + 41;
  return { summary, keys, boxes, origin, sideX, bottom, footer, width, height: evenCeil(bottom + footer.height + 5) };
}

export function AssemblyClearanceBody({ layout }) {
  const theme = useTheme();
  const { colors } = theme;
  const { summary, keys, boxes, origin, sideX, bottom, footer } = layout;
  const palette = seriesColors(keys.length, { palette: colors.palette, theme });
  const keyInk = (hue) => readableInk(hue, colors.contrast, theme.grounds[0].background, 3);
  const sleeve = mixHex(colors.muted, colors.surface, 0.74);
  const paint = styleGeometry({ ...theme.options, cardFill: "solid", borderWeight: "none", shadow: "none" });
  let keyX = origin - SLOT.depth;
  return <g>
    <TitleBlock x={SLOT.pad} y={0} titleBlock={summary} />
    {keys.map((text, i) => {
      const x = keyX;
      keyX += text.width + 27;
      return <g key={i}>
        <rect x={x} y={summary.height + 9} width={10} height={10} rx={2} fill={keyInk(palette[i])} />
        <TextLines x={x + 15} y={summary.height + 6} textLines={text} textColor={colors.muted} />
      </g>;
    })}
    {boxes.map(({ pieces, deck, left, right, endFace: [x1, y], lastPart: [x2], paintGap, title, pointsY, status, detail }, i) => <g key={i}>
      <StyleSolid faces={deck} color={sleeve} treatment={paint} />
      <StyleSolid faces={left} color={sleeve} treatment={paint} />
      {pieces.map((faces, index) => <StyleSolid key={index} faces={faces} color={mixHex(palette[index], colors.surface, 0.31)} treatment={paint} />)}
      {right && <StyleSolid faces={right} color={sleeve} treatment={paint} />}
      {!right && <Connector x1={x1} x2={x1} y1={y - SLOT.piece - 4} y2={y + 4} lineWidth={1.5} dash="dotted" color={colors.strong} />}
      {x1 !== x2 && <g>
        <Connector x1={x1} x2={x1} y1={y + 6} y2={pointsY + 6} lineWidth={1} />
        <Connector x1={x2} x2={x2} y1={y + 6} y2={pointsY + 6} lineWidth={1} />
        <Connector x1={x1} x2={x2} y1={pointsY + 6} y2={pointsY + 6} color={keyInk(paintGap < 0 ? colors.palette[2 % colors.palette.length] : colors.accent)} lineWidth={2} />
      </g>}
      <TextLines x={SLOT.pad} y={y - title.height - 4} textLines={title} textColor={colors.strong} />
      <TextLines x={sideX} y={y - status.height - 3} textLines={status} textColor={colors.strong} />
      <TextLines x={sideX} y={y} textLines={detail} textColor={colors.muted} />
    </g>)}
    <TextLines x={origin - SLOT.depth} y={bottom} textLines={footer} textColor={colors.muted} />
  </g>;
}

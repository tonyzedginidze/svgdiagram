import React from "react";
import {
  englishLabels,
  Connector, Marker, StyleSolid, TextFitError, TextLines, TitleBlock, TYPE_SCALE, amountFormatter, boxFaces, evenCeil, markerExtent, mixHex, placePointLabels,
  readableInk, roundCoordinate, seriesColors, styleGeometry, styleText, sumAmounts, useTheme, valueScale, wrapLines, wrapTitleBlock,
} from "svgdiagram-ai/kit";

const PLOT = Object.freeze({ curve: 358, maxCurve: 920, height: 179, gap: 39, pad: 15, depth: 18, plinth: 6, block: 42, minimumPitch: 59 });
const CHART_MARKER = "sm";
const MARK_CONTRAST = 3;
const split = (loss, retention, limit) => {
  const retained = Math.min(loss, retention);
  const above = Math.max(0, sumAmounts([loss, -retention, -limit]));
  const covered = above > 0 ? limit : sumAmounts([loss, -retained]);
  return [retained, covered, above];
};

export function layoutLossCoverage({ unit, retention, limit, claims }, measureText, options, localize = englishLabels) {
  const cutoff = sumAmounts([retention, limit]);
  const fmt = amountFormatter([retention, limit, cutoff, ...claims.map(({ lossAmount }) => lossAmount)], undefined, localize.language);
  const fit = (value, style = TYPE_SCALE.small, maxWidth = 166) => wrapLines(value, { style, measureText, maxWidth, wordCap: Math.max(maxWidth, 320) });
  const summary = wrapTitleBlock({
    eyebrow: localize("Per-event coverage"),
    title: localize("{0} {1} maximum", [fmt(limit), unit]),
    description: localize("After {0} {1} retained per event", [fmt(retention), unit]),
  }, { measureText, style: styleText(options), maxWidth: 240, wordCap: 500 });
  const statuses = [localize("Retained"), localize("Covered"), localize("Above limit")].map((label) => fit(label, TYPE_SCALE.smallStrong));
  const keys = [localize("Total event loss ({0})", [unit]), localize("Covered portion ({0})", [unit]), localize("Loss cases by portion")].map((label) => fit(label, TYPE_SCALE.smallStrong, 223));
  const lossScale = valueScale([0, cutoff, ...claims.map(({ lossAmount }) => lossAmount)], { ticks: 6 });
  const covScale = valueScale([0, limit], { ticks: 4 });
  const yTicks = covScale.ticks.map((value) => fit(fmt(value)));
  const xTicks = lossScale.ticks.map((value) => fit(fmt(value)));
  const left = evenCeil(Math.max(xTicks[0].width / 2 + PLOT.pad, ...yTicks.map(({ width }) => width + PLOT.pad + 8)));
  const levels = [...new Set(claims.map(({ lossAmount }) => lossAmount))].sort((a, b) => a - b);
  const markSeparation = 2 * markerExtent(CHART_MARKER) + 2;
  const widthForMarks = Math.max(0, ...levels.slice(1).map((loss, i) => markSeparation / (lossScale.position(loss) - lossScale.position(levels[i]))));
  const plotWidth = evenCeil(Math.max(PLOT.curve, Math.min(widthForMarks, PLOT.maxCurve), lossScale.minimumLength(xTicks.map(({ width }) => width), 13)));
  const right = left + plotWidth;
  const headY = summary.height + 29 + Math.max(...statuses.map(({ height }) => height)) + 9;
  const top = headY + Math.max(keys[1].height, keys[2].height) + 9;
  const bottom = top + PLOT.height;
  const x = (value) => roundCoordinate(left + plotWidth * lossScale.position(value));
  const y = (value) => roundCoordinate(bottom - PLOT.height * covScale.position(value));
  if (levels.slice(1).some((loss, i) => {
    const previous = levels[i];
    return Math.hypot(x(loss) - x(previous), y(split(loss, retention, limit)[1]) - y(split(previous, retention, limit)[1])) < markSeparation - 0.1;
  })) throw new TextFitError("Distinct losses are too close to separate on the coverage curve");
  const pier = [0, retention, cutoff, lossScale.max].filter((value, i, values) => !i || value > values[i - 1])
    .map((loss) => [x(loss), y(split(loss, retention, limit)[1])]);
  const names = claims.map(({ label, lossAmount: loss }, i) => {
    const code = String.fromCharCode(65 + i);
    return { code, loss, title: fit(code + "  " + label, TYPE_SCALE.smallStrong), amount: fit(fmt(loss), TYPE_SCALE.bodyStrong) };
  });
  const points = levels.map((loss) => {
    const keys = names.filter((claim) => claim.loss === loss).map(({ code }) => code);
    return { key: keys[0], x: x(loss), y: y(split(loss, retention, limit)[1]), text: fit(keys.join(" "), TYPE_SCALE.smallStrong) };
  });
  const labelGutter = Math.max(...points.map(({ text }) => text.width)) + markerExtent(CHART_MARKER) + 14;
  const pitch = evenCeil(Math.max(PLOT.minimumPitch, ...names.flatMap(({ title, amount }) => [title.width, amount.width]).map((width) => width + 14)));
  const railX = right + Math.max(PLOT.gap, xTicks.at(-1).width / 2 + PLOT.pad, labelGutter + 11) + PLOT.depth;
  const railW = pitch * claims.length;
  const maximum = Math.max(cutoff, ...claims.map(({ lossAmount }) => lossAmount));
  const z = (value) => PLOT.height * value / maximum;
  const project = ([u, v, height]) => [roundCoordinate(railX + u - v), roundCoordinate(bottom - (PLOT.depth - v) * 0.4 - height)];
  const plinth = boxFaces(project, [0, 0, -PLOT.plinth], [railW, PLOT.depth, PLOT.plinth]);
  const marks = claims.map(({ lossAmount: loss }, i) => {
    const amounts = split(loss, retention, limit);
    const center = pitch * (i + 0.5);
    const faces = amounts.map((amount, index) => {
      if (amount === 0) return null;
      if (z(amount) < 1) throw new TextFitError("A nonzero loss portion is too thin to distinguish at the common stack scale");
      return boxFaces(project, [center - PLOT.block / 2, 0, z(sumAmounts([0, ...amounts.slice(0, index)]))], [PLOT.block, PLOT.depth, z(amount)]);
    });
    return { ...names[i], point: project([center, PLOT.depth, 0]), faces };
  });
  const plotted = placePointLabels(points, {
    bounds: { x: left - 2, y: top - 4, width: plotWidth + labelGutter + 2, height: PLOT.height + 7 },
    reach: markerExtent(CHART_MARKER), gap: 4, leader: 12, round: true,
    obstacles: pier.slice(1).flatMap((last, i) => {
      const first = pier[i];
      return first.join(",") === last.join(",") ? [] : [{ first, last }];
    }),
  });
  const legendWidth = statuses.reduce((sum, { width }) => sum + width + 31, 0);
  const width = evenCeil(Math.max(railX + railW + PLOT.pad, railX + legendWidth));
  const xTitleY = bottom + 8 + Math.max(...xTicks.map(({ height }) => height)) + 8;
  const valueY = bottom + 9 + Math.max(...names.map(({ title }) => title.height)) + 4;
  const noteY = valueY + Math.max(...names.map(({ amount }) => amount.height)) + 10;
  const note = fit(localize("Stack height shows total loss on a common scale"), TYPE_SCALE.small, Math.min(296, railW - 18));
  return {
    summary, statuses, keys, left, right, top, headY, bottom, pier, plinth, marks, plotted, railX, railW, valueY, note, width, xTitleY, noteY,
    height: evenCeil(Math.max(noteY + note.height, xTitleY + keys[0].height) + PLOT.pad),
    cutoffX: x(cutoff), retentionX: x(retention), capY: y(limit),
    ys: covScale.ticks.map((value, i) => ({ y: y(value), text: yTicks[i] })),
    xs: lossScale.ticks.map((value, i) => ({ x: x(value), text: xTicks[i] })),
  };
}

export function LossCoverageBody({ layout }) {
  const theme = useTheme();
  const { colors } = theme;
  const { summary, statuses, keys, left, right, top, headY, bottom, pier, plinth, marks, plotted, railX, railW, valueY,
    note, cutoffX, retentionX, capY, xs, ys, xTitleY, noteY } = layout;
  const [covered, excess] = seriesColors(2, { palette: colors.palette, theme });
  const background = theme.grounds[0].background;
  const plotTint = mixHex(covered, colors.surface, 0.88);
  const coverageInk = readableInk(covered, colors.contrast, plotTint, MARK_CONTRAST);
  const fills = [mixHex(colors.muted, colors.surface, 0.57), mixHex(covered, colors.surface, 0.18), mixHex(excess, colors.surface, 0.35)]
    .map((color) => readableInk(color, colors.contrast, background, MARK_CONTRAST));
  const paint = styleGeometry({ ...theme.options, cardFill: "solid", borderWeight: "none", shadow: "none" });
  const curve = pier.map((point, i) => `${i ? "L" : "M"}${point.join(" ")}`).join("");
  let legendX = railX - PLOT.depth;
  return <g>
    <TitleBlock x={left} y={0} titleBlock={summary} />
    {statuses.map((text, i) => {
      const x = legendX;
      legendX += text.width + 31;
      return <g key={i}>
        <rect x={x} y={summary.height + 16} width={10} height={10} rx={2} fill={fills[i]} />
        <TextLines x={x + 15} y={summary.height + 13} textLines={text} textColor={colors.muted} />
      </g>;
    })}
    <TextLines x={left} y={headY} textLines={keys[1]} textColor={colors.strong} />
    <TextLines x={railX - PLOT.depth} y={headY} textLines={keys[2]} textColor={colors.strong} />
    {ys.map(({ y, text }) => <g key={y}>
      <Connector x1={left} x2={right} y1={y} y2={y} lineWidth={1} lineOpacity={0.64} />
      <TextLines x={left - 8} y={y - text.height / 2} anchor="end" textLines={text} textColor={colors.muted} />
    </g>)}
    {xs.map(({ x, text }) => <g key={x}>
      <Connector x1={x} x2={x} y1={top} y2={bottom} lineWidth={1} lineOpacity={0.61} />
      <TextLines x={x} y={bottom + 8} anchor="middle" textLines={text} textColor={colors.muted} />
    </g>)}
    <path d={curve + `V${bottom}H${left}Z`} fill={plotTint} />
    {[retentionX, cutoffX].map((x, i) => <Connector key={i} x1={x} x2={x} y1={top} y2={bottom} lineWidth={1} color={colors.muted} dash="dotted" />)}
    <Connector x1={left} x2={right} y1={capY} y2={capY} lineWidth={1} color={colors.muted} dash="dotted" />
    <path d={curve} fill="none" stroke={coverageInk} strokeWidth={2} />
    {plotted.map(({ key, x, y, label, text, leader }) => <g key={key}>
      {leader && <Connector x1={leader.first[0]} y1={leader.first[1]} x2={leader.last[0]} y2={leader.last[1]} lineWidth={1} />}
      <Marker x={x} y={y} size={CHART_MARKER} color={coverageInk} backdrop={plotTint} />
      <TextLines x={label.x} y={label.y} textLines={text} textColor={colors.strong} />
    </g>)}
    <TextLines x={(left + right) / 2} y={xTitleY} textLines={keys[0]} anchor="middle" textColor={colors.strong} />
    <StyleSolid faces={plinth} color={colors.line} treatment={paint} />
    {marks.map(({ title, amount, faces, point: [x] }, i) => <g key={i}>
      {faces.map((face, k) => face && <StyleSolid key={k} treatment={paint} faces={face} color={fills[k]} />)}
      <TextLines x={x} y={bottom + 9} textLines={title} anchor="middle" textColor={colors.muted} />
      <TextLines x={x} y={valueY} textLines={amount} anchor="middle" textColor={colors.strong} />
    </g>)}
    <TextLines x={railX + (railW - PLOT.depth) / 2} y={noteY} anchor="middle" textLines={note} textColor={colors.muted} />
  </g>;
}

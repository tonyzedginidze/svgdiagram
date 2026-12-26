import React from "react";
import {
  englishLabels,
  Connector, LegendItem, Pill, StyleSolid, TextLines, TitleBlock, TYPE_SCALE, amountFormatter, boxFaces,
  decimalIntegerGrid, evenCeil, isometricProjection, measureLegendItem, measurePill, mixHex, roundCoordinate,
  roundedPolygonPath, styleGeometry, styleText, sumAmountProducts, sumAmounts, useTheme, wrapLines, wrapTitleBlock,
} from "svgdiagram-ai/kit";

// The staircase: its width across in step runs, the smallest run pitch on the page, the gap a riser label keeps above
// the step in front, the height of the tallest point, and the footing under it.
const STAIR = Object.freeze({ width: 2.3, minPitch: 28, rowGap: 10, height: 230, footing: 8 });
// A riser label: its gap from the riser's left edge, the gap between gain and return, and its clearance above the step
// in front.
const LABEL = Object.freeze({ gap: 9, inner: 6, clear: 3, spacing: 4 });
// The spend axis on the floor beside the stair, in step runs out from its right edge: tick start and end, label start.
const AXIS = Object.freeze({ start: 0.08, end: 0.22, text: 0.3, captionGap: 2, tickInset: 8 });
// The stop post: its distance out from the stair's right edge, its reach above the tallest point, and the pill gap.
const POST = Object.freeze({ at: 0.15, rise: 26, gap: 3 });
// The summary column: its width, the gaps between its parts, and its clearance above the stair.
const SUMMARY = Object.freeze({ width: 220, gap: 14, keyGap: 6, clear: 18 });
// The hurdle rim and the shortfall ghost: line width and how strongly the ghost tints.
const HURDLE = Object.freeze({ lineWidth: 1.5, ghostMix: 0.9 });

function atLeast(amount, floor) {
  const { values: [a, b] } = decimalIntegerGrid([amount, floor]);
  return a >= b;
}

function returnRatio(gain, spend) {
  const { values: [g, s] } = decimalIntegerGrid([gain, spend]);
  const scaled = g * 100n, hundredths = (2n * scaled + s) / (2n * s);
  return { text: `${hundredths / 100n}.${String(hundredths % 100n).padStart(2, "0")}×`, exact: scaled % s === 0n };
}

const box = (points) => {
  const xs = points.map(([x]) => x), ys = points.map(([, y]) => y);
  return { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) };
};

export function layoutDiminishingStair({ unit, spend, valueLabel, minimumReturn, values }, measureText, options, localize = englishLabels) {
  const count = values.length;
  const previous = values.map((_, index) => (index ? values[index - 1] : 0));
  const gains = values.map((value, index) => sumAmounts([value, -previous[index]]));
  const hurdle = sumAmountProducts([[minimumReturn, spend]]);
  const needed = previous.map((amount) => sumAmounts([amount, hurdle]));
  const clears = gains.map((gain) => atLeast(gain, hurdle));
  const lastClear = clears.lastIndexOf(true);
  const stopIndex = lastClear === count - 1 ? null : lastClear + 1;
  const spends = Array.from({ length: count + 1 }, (_, step) => sumAmountProducts([[step, spend]]));
  const format = amountFormatter([...values, ...gains, ...spends], undefined, localize.language);
  const withUnit = amountFormatter([spend, ...spends], { suffix: unit }, localize.language);
  const threshold = `${amountFormatter([minimumReturn], undefined, localize.language)(minimumReturn)}×`;
  const ceiling = Math.max(values[count - 1], ...needed);
  const z = (amount) => amount / ceiling;

  const line = (text, style) => wrapLines(text, { measureText, style, maxWidth: SUMMARY.width, maxLines: 1 });
  const ratios = gains.map((gain) => returnRatio(gain, spend));
  const rows = gains.map((gain, index) => {
    const amount = line(`+${format(gain)}`, TYPE_SCALE.bodyStrong);
    const ratio = line(localize.decimal(ratios[index].text), TYPE_SCALE.small);
    return { amount, ratio, width: amount.width + LABEL.inner + ratio.width, height: Math.max(amount.height, ratio.height) };
  });
  const rowHeight = Math.max(...rows.map(({ height }) => height));
  const unitY = evenCeil(Math.max(STAIR.minPitch, rowHeight + STAIR.rowGap));
  const unitX = Math.round(unitY * Math.sqrt(3));
  const ticks = spends.map((amount) => line(format(amount), TYPE_SCALE.small));
  const axisCaption = line(localize("Added spend · {0}", [unit]), TYPE_SCALE.small);

  const clearCount = clears.filter(Boolean).length;
  const summary = wrapTitleBlock({
    eyebrow: localize("Stop point"),
    title: stopIndex === null ? localize("Not reached") : stopIndex === 0 ? localize("Before the first step") : localize("After {0}", [withUnit(spends[stopIndex])]),
    description: localize("{0} of {1} steps return at least {2}", [clearCount, count, threshold]),
  }, { measureText, style: styleText(options), maxWidth: SUMMARY.width });
  const legend = (label, shape) => measureLegendItem({ label }, {
    size: "sm", shape, maxWidth: SUMMARY.width - 30, measureText, style: { title: TYPE_SCALE.small },
  });
  const key = [
    { kind: "clear", item: legend(localize("Return at least {0}", [threshold]), "square") },
    { kind: "short", item: legend(localize("Return below {0}", [threshold]), "square") },
    { kind: "carried", item: legend(localize("Gained on earlier steps"), "square") },
    { kind: "hurdle", item: legend(localize("Rise needed for {0}", [threshold]), "line") },
  ];
  const note = wrapLines([
    localize("Riser labels: {0} gained per {1} step and its return", [valueLabel, withUnit(spend)]),
    ratios.every(({ exact }) => exact) ? null : localize("Returns rounded to 0.01×"),
  ].filter(Boolean).join(". "), { measureText, style: TYPE_SCALE.small, maxWidth: SUMMARY.width });
  const pill = stopIndex === null ? null : measurePill(localize("Stop here"), { size: "sm", measureText });

  function build(originX, originY) {
    const project = isometricProjection({ x: originX, y: originY, unitX, unitY, unitZ: STAIR.height });
    const width = STAIR.width;
    const footing = boxFaces(project, [0, 0, -STAIR.footing / STAIR.height], [width, count, STAIR.footing / STAIR.height]);
    let lastCenter = Infinity;
    const steps = values.map((value, index) => {
      const back = count - 1 - index, front = count - index;
      const base = z(previous[index]), top = z(value), need = z(needed[index]);
      const body = previous[index] > 0 ? boxFaces(project, [0, back, 0], [width, 1, base]) : null;
      const cap = gains[index] > 0 ? boxFaces(project, [0, back, base], [width, 1, top - base]) : null;
      const ghost = clears[index] ? null : boxFaces(project, [0, back, top], [width, 1, need - top]);
      const rim = [project([0, front, need]), project([width, front, need]), project([width, back, need])];
      const [edgeX, riserTop] = project([0, front, top]);
      const riserBottom = project([0, front, base])[1];
      let center = (riserTop + riserBottom) / 2;
      if (index) {
        const lower = count - index;
        const corner = project([0, lower, Math.max(z(values[index - 1]), z(needed[index - 1]))])[1];
        center = Math.min(center, corner - rowHeight / 2 - LABEL.clear, lastCenter - rowHeight - LABEL.spacing);
      }
      lastCenter = center;
      const row = rows[index];
      const label = { ...row, x: roundCoordinate(edgeX - LABEL.gap - row.width), y: roundCoordinate(center - row.height / 2) };
      return { body, cap, ghost, rim, clears: clears[index], label, top, need, back, front };
    });
    const axis = ticks.map((text, step) => {
      const v = count - step;
      const [x1, y1] = project([width + AXIS.start, v, 0]);
      const [x2, y2] = project([width + AXIS.end, v, 0]);
      const [x, y] = project([width + AXIS.text, v, 0]);
      return { text, x1, y1, x2, y2, x: x + 2, y: roundCoordinate(y - text.height / 2) };
    });
    const front = axis[0];
    const caption = { x: front.x, y: front.y + front.text.height + AXIS.captionGap };
    const solidTop = Math.min(...steps.flatMap(({ cap, body, ghost }) => [cap, body, ghost].filter(Boolean).flatMap((faces) => faces.top.map(([, y]) => y))));
    const post = stopIndex === null ? null : (() => {
      const [x, y] = project([width + POST.at, count - stopIndex, 0]);
      // An early stop can project through later riser labels. Leave the post open behind their text.
      const crossed = steps.map(({ label }) => label).filter(label => x >= label.x - LABEL.clear && x <= label.x + label.width + LABEL.clear).reverse();
      const top = Math.min(solidTop - POST.rise, ...crossed.map(label => label.y - POST.rise));
      const segments = [];
      let start = top;
      for (const label of crossed) {
        const end = Math.min(y, label.y - LABEL.clear);
        if (end > start) segments.push([start, end]);
        start = Math.max(start, label.y + label.height + LABEL.clear);
      }
      if (start < y) segments.push([start, y]);
      return { x, y, segments, pill: { x: roundCoordinate(x - pill.width / 2), y: roundCoordinate(top - POST.gap - pill.height) } };
    })();
    const boxes = [
      ...[footing.top, footing.left, footing.right].map(box),
      ...steps.flatMap(({ body, cap, ghost }) => [body, cap, ghost].filter(Boolean).flatMap((faces) => [faces.top, faces.left, faces.right].map(box))),
      ...steps.map(({ label }) => ({ left: label.x, right: label.x + label.width, top: label.y, bottom: label.y + label.height })),
      ...axis.map(({ text, x, y }) => ({ left: x, right: x + text.width + AXIS.tickInset, top: y, bottom: y + text.height })),
      { left: caption.x, right: caption.x + axisCaption.width, top: caption.y, bottom: caption.y + axisCaption.height },
      ...(post ? [{ left: post.pill.x, right: post.pill.x + pill.width, top: post.pill.y, bottom: post.y }] : []),
    ];
    return { footing, steps, axis, caption, post, boxes };
  }

  const keyHeight = key.reduce((sum, { item }) => sum + item.height + SUMMARY.keyGap, 0);
  const summaryHeight = summary.height + SUMMARY.gap + keyHeight + SUMMARY.gap - SUMMARY.keyGap + note.height;
  const summaryWidth = Math.max(summary.width, note.width, ...key.map(({ item }) => item.width));
  const draft = build(0, 0);
  const left = Math.min(...draft.boxes.map((b) => b.left));
  const below = draft.boxes.filter((b) => b.left < left + summaryWidth && b.right > left).map((b) => b.top);
  const summaryTop = Math.min(...below) - SUMMARY.clear - summaryHeight;
  const minX = left, minY = Math.min(summaryTop, ...draft.boxes.map((b) => b.top));
  const maxX = Math.max(left + summaryWidth, ...draft.boxes.map((b) => b.right));
  const maxY = Math.max(...draft.boxes.map((b) => b.bottom));
  const placed = build(-minX, -minY);
  let keyY = summaryTop - minY + summary.height + SUMMARY.gap;
  const keyRows = key.map(({ kind, item }) => {
    const row = { kind, item, x: 0, y: roundCoordinate(keyY) };
    keyY += item.height + SUMMARY.keyGap;
    return row;
  });
  return {
    ...placed, axisCaption, summary, summaryAt: { x: 0, y: roundCoordinate(summaryTop - minY) }, keyRows,
    note, noteAt: { x: 0, y: roundCoordinate(keyY - SUMMARY.keyGap + SUMMARY.gap) },
    pill, width: evenCeil(maxX - minX), height: evenCeil(maxY - minY),
  };
}

export function DiminishingStairBody({ layout }) {
  const theme = useTheme();
  const { colors, options } = theme;
  const paint = styleGeometry({ ...options, cardFill: "solid", borderWeight: "none", shadow: "none" });
  const { footing, steps, axis, caption, axisCaption, post, pill, summary, summaryAt, keyRows, note, noteAt } = layout;
  const carried = mixHex(colors.accent, colors.surface, 0.78);
  const short = mixHex(colors.muted, colors.surface, 0.42);
  const ghost = mixHex(colors.muted, colors.surface, HURDLE.ghostMix);
  const hurdleInk = colors.strong;
  const keyColor = { clear: colors.accent, short, carried, hurdle: hurdleInk };
  const edges = ({ top: [a, b, c, d], left, right }) => [[a, b], [b, c], [c, d], [d, a], [left[0], d], [left[1], c], [right[0], b]];
  return <g>
    <StyleSolid treatment={paint} faces={footing} color={colors.line} />
    {[...steps].reverse().map(({ body, cap, clears }, index) => <g key={index}>
      {body && <StyleSolid treatment={paint} faces={body} color={carried} />}
      {cap && <StyleSolid treatment={paint} faces={cap} color={clears ? colors.accent : short} />}
    </g>)}
    {steps.map(({ ghost: faces }, index) => faces && <g key={index}>
      {[faces.left, faces.right, faces.top].map((points, face) => (
        <path key={face} d={roundedPolygonPath(points, 0)} fill={ghost} fillOpacity={0.7} />
      ))}
      {edges(faces).map(([[x1, y1], [x2, y2]], edge) => (
        <Connector key={edge} x1={x1} y1={y1} x2={x2} y2={y2} color={hurdleInk} lineWidth={HURDLE.lineWidth} dash="dashed" />
      ))}
    </g>)}
    {steps.map(({ rim, clears }, index) => clears && <g key={index}>
      <Connector x1={rim[0][0]} y1={rim[0][1]} x2={rim[1][0]} y2={rim[1][1]} color={hurdleInk} lineWidth={HURDLE.lineWidth} dash="dashed" />
      <Connector x1={rim[1][0]} y1={rim[1][1]} x2={rim[2][0]} y2={rim[2][1]} color={hurdleInk} lineWidth={HURDLE.lineWidth} dash="dashed" />
    </g>)}
    {axis.map(({ text, x1, y1, x2, y2, x, y }, index) => <g key={index}>
      <Connector x1={x1} y1={y1} x2={x2} y2={y2} lineWidth={1} color={colors.muted} />
      <TextLines x={x} y={y} textLines={text} textColor={colors.muted} />
    </g>)}
    <TextLines x={caption.x} y={caption.y} textLines={axisCaption} textColor={colors.muted} />
    {post && <g>
      {post.segments.map(([from, to]) => <Connector key={from} x1={post.x} y1={from} x2={post.x} y2={to} color={colors.strong} lineWidth={1.5} />)}
      <circle cx={post.x} cy={post.y} r={3} fill={colors.strong} />
      <Pill pill={pill} x={post.pill.x} y={post.pill.y} />
    </g>}
    {steps.map(({ label }, index) => <g key={index}>
      <TextLines x={label.x} y={label.y} textLines={label.amount} textColor={colors.strong} />
      <TextLines x={label.x + label.amount.width + LABEL.inner} y={label.y + (label.amount.height - label.ratio.height) / 2} textLines={label.ratio} textColor={colors.muted} />
    </g>)}
    <TitleBlock x={summaryAt.x} y={summaryAt.y} titleBlock={summary} />
    {keyRows.map(({ kind, item, x, y }) => (
      <LegendItem key={kind} legendItem={item} x={x} y={y} color={keyColor[kind]} dash={kind === "hurdle" ? "dashed" : undefined} textColor={colors.body} />
    ))}
    <TextLines x={noteAt.x} y={noteAt.y} textLines={note} textColor={colors.muted} />
  </g>;
}

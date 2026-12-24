import React from "react";
import {
  englishLabels,
  Connector, LegendItem, PlotAnnotation, StyleSolid, Surface, TYPE_SCALE, TextLines, evenCeil, extrusionFaces, measureLegendItem, measureLines,
  mixHex, plotAnnotationCorners, prismFaceFills, roundCoordinate, shareTexts, spreadLabels, styleGeometry, styleText, sumAmounts, useTheme,
  wrapLines,
} from "svgdiagram-ai/kit";

// The square plot's least side; the columns' depth receding up and left, and how much of it the lens stands on at the back.
const PLOT = Object.freeze({ minimum: 300, depth: 24, lensDepth: 10, rise: 1 / Math.sqrt(3), tick: 5, tickGap: 6, margin: 14 });
// Percent ticks on both axes, at these cumulative shares.
const TICKS = Object.freeze([0, 0.25, 0.5, 0.75, 1]);
// The headline block in the empty triangle above the equality line: inset from the plot corner, clear of the lens by
// clearance, text at most width wide, parts gap apart.
const HEADLINE = Object.freeze({ inset: 12, clearance: 10, width: 200, gap: 8 });
// The group ruler under the x ticks: its stroke, the gap between neighbouring spans, the number row below it.
const RULER = Object.freeze({ gap: 10, width: 3, inner: 1, numberGap: 12, spread: 6 });
// The group key beside the plot: its gap from the plot, label and header widths, column and row gaps.
const KEY = Object.freeze({ gap: 34, label: 150, header: 96, column: 14, row: 7, rule: 6, note: 250 });
// How far the columns' tint mixes the accent toward the surface, so the lens in full accent leads.
const COLUMN_TINT = 0.55;

const boxCorners = ({ x, y, width, height }) => [[x, y], [x + width, y + height]];
const samePoint = (a, b) => a[0] === b[0] && a[1] === b[1];

// Groups in ascending order of their amount per member (ties keep the supplied order), with cumulative population and
// amount shares at each group's right edge.
function lorenzGroups(groups, localize) {
  const sorted = groups.map((group, index) => ({ ...group, index }))
    .sort((a, b) => a.value / a.count - b.value / b.count || a.index - b.index);
  const countTotal = sumAmounts(sorted.map((group) => group.count)), valueTotal = sumAmounts(sorted.map((group) => group.value));
  const countShares = shareTexts(sorted.map((group) => group.count), localize.language), valueShares = shareTexts(sorted.map((group) => group.value), localize.language);
  return sorted.map((group, order) => {
    const before = sorted.slice(0, order), through = sorted.slice(0, order + 1);
    return {
      ...group, order,
      from: order ? sumAmounts(before.map((item) => item.count)) / countTotal : 0,
      to: order === sorted.length - 1 ? 1 : sumAmounts(through.map((item) => item.count)) / countTotal,
      start: order ? sumAmounts(before.map((item) => item.value)) / valueTotal : 0,
      end: order === sorted.length - 1 ? 1 : sumAmounts(through.map((item) => item.value)) / valueTotal,
      countShare: countShares[order], valueShare: valueShares[order],
    };
  });
}

// Twice the area between the equality line and the Lorenz polyline: one minus the trapezoids under the polyline.
function giniCoefficient(steps) {
  const under = sumAmounts(steps.map((step) => (step.to - step.from) * (step.start + step.end)));
  return Math.max(0, 1 - under);
}

function giniText(gini) {
  if (gini === 0) return "0.00";
  return gini < 0.005 ? "<0.01" : gini.toFixed(2);
}

// The lens between the equality line and the polyline, split wherever the polyline touches the line, as [x, h] rings.
function lensRings(steps) {
  const points = [[0, 0], ...steps.map((step) => [step.to, step.end])];
  const rings = [];
  let ring = [points[0]];
  points.slice(1).forEach((point) => {
    ring.push(point);
    if (point[0] === point[1]) {
      const area = ring.reduce((sum, [x, h], index) => {
        const [nextX, nextH] = ring[(index + 1) % ring.length];
        return sum + x * nextH - nextX * h;
      }, 0);
      if (ring.length >= 3 && Math.abs(area) > 1e-9) rings.push(ring);
      ring = [point];
    }
  });
  return rings;
}

export function layoutLorenzSteps({ groups, countLabel, valueLabel }, measureText, options, localize = englishLabels) {
  const style = styleText(options);
  const steps = lorenzGroups(groups, localize);
  const gini = giniCoefficient(steps), top = steps.at(-1);

  const numbers = steps.map((step) => measureLines([String(step.order + 1)], { style: TYPE_SCALE.smallStrong, measureText }));
  const tickTexts = TICKS.map((tick) => measureLines([localize.decimal(`${Math.round(tick * 100)}%`)], { style: TYPE_SCALE.small, measureText }));
  const xTitle = wrapLines(localize("Cumulative % of {0}", [countLabel]), { style: TYPE_SCALE.smallStrong, maxWidth: 300, measureText });
  const yTitle = wrapLines(localize("Cumulative % of {0}", [valueLabel]), { style: TYPE_SCALE.smallStrong, maxWidth: 300, measureText });

  const headline = {
    eyebrow: measureLines([localize("GINI COEFFICIENT")], { style: TYPE_SCALE.eyebrow, measureText }),
    value: measureLines([localize.decimal(giniText(gini))], { style: TYPE_SCALE.display, measureText }),
    basis: wrapLines(localize("Twice the lens area, rounded"), { style: TYPE_SCALE.small, maxWidth: HEADLINE.width, wordCap: Infinity, measureText }),
    top: wrapLines(localize("Top {0} of {1} hold {2} of {3}", [top.countShare, countLabel, top.valueShare, valueLabel]), { style: TYPE_SCALE.bodyStrong, maxWidth: HEADLINE.width, wordCap: Infinity, measureText }),
    equality: measureLegendItem({ label: localize("Equal shares") }, { shape: "line", size: "sm", maxWidth: HEADLINE.width, wordCap: Infinity, measureText }),
    lens: measureLegendItem({ label: localize("Inequality lens") }, { shape: "square", size: "sm", maxWidth: HEADLINE.width, wordCap: Infinity, measureText }),
  };
  const headlineParts = [headline.eyebrow, headline.value, headline.basis, headline.top, headline.equality, headline.lens];
  const headlineHeight = headline.eyebrow.height + headline.value.height + headline.basis.height + HEADLINE.gap + headline.top.height + HEADLINE.gap
    + headline.equality.height + 4 + headline.lens.height;
  const headlineWidth = Math.ceil(Math.max(...headlineParts.map((part) => part.width)));
  // The block's lower right corner stays above the lens's back edge: the equality line moved back by the full depth.
  const lensReach = PLOT.depth * (1 + PLOT.rise);
  const size = evenCeil(Math.max(PLOT.minimum, 2 * HEADLINE.inset + headlineWidth + headlineHeight + lensReach + HEADLINE.clearance));

  const labels = steps.map((step) => wrapLines(step.label, { style: style.description, maxWidth: KEY.label, wordCap: Infinity, measureText }));
  const headers = [countLabel, valueLabel].map((label) => wrapLines(localize("% of {0}", [label]), { style: TYPE_SCALE.smallStrong, maxWidth: KEY.header, wordCap: Infinity, measureText }));
  const countTexts = steps.map((step) => measureLines([step.countShare], { style: TYPE_SCALE.body, measureText }));
  const valueTexts = steps.map((step) => measureLines([step.valueShare], { style: TYPE_SCALE.bodyStrong, measureText }));
  const numberWidth = Math.ceil(Math.max(...numbers.map((number) => number.width)));
  const labelWidth = Math.ceil(Math.max(...labels.map((label) => label.width)));
  const countWidth = Math.ceil(Math.max(headers[0].width, ...countTexts.map((text) => text.width)));
  const valueWidth = Math.ceil(Math.max(headers[1].width, ...valueTexts.map((text) => text.width)));
  const keyWidth = numberWidth + KEY.column + labelWidth + KEY.column + countWidth + KEY.column + valueWidth;
  const note = wrapLines(localize("Groups sorted from lowest to highest average {0}. Shares rounded to 0.1%.", [valueLabel]), {
    style: TYPE_SCALE.small, maxWidth: Math.max(keyWidth, KEY.note), measureText,
  });

  const place = (originX, originY) => {
    const project = ([x, h, e]) => [roundCoordinate(originX + x * size + e), roundCoordinate(originY - h * size + e * PLOT.rise)];
    const columns = steps.filter((step) => step.end > 0).map((step) => {
      const ring = step.start > 0
        ? [[step.from, 0], [step.to, 0], [step.to, step.end], [step.from, step.start]]
        : [[step.from, 0], [step.to, 0], [step.to, step.end]];
      const faces = extrusionFaces(project, [ring], -PLOT.depth, PLOT.depth);
      const roofCorner = project([step.to, step.end, 0]);
      const roof = faces.sides.find((side) => side.points.some((point) => samePoint(point, roofCorner)));
      return {
        order: step.order,
        faces: { top: roof.points, sides: [{ facing: "left", points: faces.top }, ...faces.sides.filter((side) => side !== roof).map((side) => ({ facing: "right", points: side.points }))] },
      };
    }).reverse();
    const seams = steps.slice(0, -1).filter((step) => step.end > 0).map((step) => ({
      front: [project([step.to, 0, 0]), project([step.to, step.end, 0])],
      roof: [project([step.to, step.end, 0]), project([step.to, step.end, -PLOT.depth])],
    }));
    const lenses = lensRings(steps).map((ring) => {
      const faces = extrusionFaces(project, [ring], -PLOT.depth, PLOT.lensDepth);
      return { faces: { top: faces.sides[0].points, sides: [{ facing: "left", points: faces.top }] } };
    });
    const grid = TICKS.slice(1).map((tick) => ({
      horizontal: [project([0, tick, 0]), project([1, tick, 0])],
      vertical: [project([tick, 0, 0]), project([tick, 1, 0])],
    }));
    const xTicks = TICKS.map((tick, index) => ({
      text: tickTexts[index], x: roundCoordinate(originX + tick * size), y: originY + PLOT.tick + PLOT.tickGap - 2,
    }));
    const yTicks = TICKS.map((tick, index) => ({
      text: tickTexts[index], x: roundCoordinate(originX - PLOT.tick - PLOT.tickGap - tickTexts[index].width),
      y: roundCoordinate(originY - tick * size - tickTexts[index].height / 2),
    }));
    const rulerY = originY + PLOT.tick + PLOT.tickGap + Math.max(...tickTexts.map((text) => text.height)) + RULER.gap;
    const spans = steps.map((step) => {
      const left = originX + step.from * size, right = originX + step.to * size;
      const inset = right - left > 4 * RULER.inner ? RULER.inner : 0;
      return { order: step.order, x1: roundCoordinate(left + inset), x2: roundCoordinate(right - inset), center: (left + right) / 2 };
    });
    const numberLefts = spreadLabels(spans.map((span, index) => ({ center: span.center, height: numbers[index].width })), {
      top: originX - PLOT.tick, gap: RULER.spread,
    });
    const numberY = rulerY + RULER.numberGap;
    const marks = spans.map((span, index) => ({
      ...span, text: numbers[index], x: numberLefts[index], y: numberY,
      displaced: Math.abs(numberLefts[index] + numbers[index].width / 2 - span.center) > 1,
    }));
    const numberBottom = numberY + Math.max(...numbers.map((number) => number.height));
    const xAxisTitle = { text: xTitle, x: roundCoordinate(originX + (size - xTitle.width) / 2), y: numberBottom + RULER.gap };
    const yAxisTitle = { text: yTitle, x: roundCoordinate(Math.min(...yTicks.map((tick) => tick.x))), y: roundCoordinate(originY - size - PLOT.depth * PLOT.rise - yTitle.height - RULER.gap) };

    const headlineX = originX + HEADLINE.inset, headlineY = originY - size + HEADLINE.inset;
    let cursor = headlineY;
    const stack = (height, gap = 0) => {
      const at = cursor;
      cursor += height + gap;
      return at;
    };
    const headlineBlock = {
      x: headlineX, y: headlineY, width: headlineWidth, height: headlineHeight,
      eyebrow: stack(headline.eyebrow.height), value: stack(headline.value.height), basis: stack(headline.basis.height, HEADLINE.gap),
      top: stack(headline.top.height, HEADLINE.gap), equality: stack(headline.equality.height, 4), lens: stack(headline.lens.height),
    };

    const keyX = originX + size + KEY.gap, keyTop = originY - size;
    const headerHeight = Math.max(...headers.map((header) => header.height));
    const columnsX = {
      number: keyX, label: keyX + numberWidth + KEY.column,
      count: keyX + numberWidth + KEY.column + labelWidth + KEY.column + countWidth,
      value: keyX + keyWidth,
    };
    let rowTop = keyTop + headerHeight + KEY.rule * 2;
    const rows = steps.map((step, index) => {
      const height = Math.max(labels[index].height, countTexts[index].height, valueTexts[index].height);
      const row = { order: step.order, y: rowTop, number: numbers[index], label: labels[index], count: countTexts[index], value: valueTexts[index] };
      rowTop += height + KEY.row;
      return row;
    });
    const key = {
      x: keyX, width: keyWidth, columns: columnsX,
      headers: headers.map((header, index) => ({ text: header, y: keyTop + headerHeight - header.height, x: index ? columnsX.value : columnsX.count })),
      rule: keyTop + headerHeight + KEY.rule, rows,
      note: { text: note, x: keyX, y: rowTop + KEY.rule },
    };

    const points = [
      ...columns.flatMap((column) => [column.faces.top, ...column.faces.sides.map((side) => side.points)].flat()),
      ...lenses.flatMap((lens) => [lens.faces.top, ...lens.faces.sides.map((side) => side.points)].flat()),
      ...yTicks.flatMap((tick) => boxCorners({ ...tick, ...tick.text })),
      ...xTicks.flatMap((tick) => [[tick.x - tick.text.width / 2, tick.y], [tick.x + tick.text.width / 2, tick.y + tick.text.height]]),
      ...marks.flatMap((mark) => boxCorners({ x: mark.x, y: mark.y, width: mark.text.width, height: mark.text.height })),
      ...[xAxisTitle, yAxisTitle].flatMap((title) => boxCorners({ x: title.x, y: title.y, ...title.text })),
      ...plotAnnotationCorners(headlineBlock),
      [keyX, keyTop], [keyX + Math.max(keyWidth, note.width), key.note.y + note.height],
      [originX + size, originY - size],
    ];
    return { project, size, originX, originY, columns, seams, lenses, grid, xTicks, yTicks, rulerY, marks, xAxisTitle, yAxisTitle, headline, headlineBlock, key, points };
  };

  const draft = place(0, 0);
  const minX = Math.min(...draft.points.map(([x]) => x)), minY = Math.min(...draft.points.map(([, y]) => y));
  const maxX = Math.max(...draft.points.map(([x]) => x)), maxY = Math.max(...draft.points.map(([, y]) => y));
  return {
    ...place(roundCoordinate(PLOT.margin - minX), roundCoordinate(PLOT.margin - minY)),
    width: evenCeil(maxX - minX + PLOT.margin * 2), height: evenCeil(maxY - minY + PLOT.margin * 2),
  };
}

export function LorenzStepsBody({ layout, options }) {
  const theme = useTheme();
  const accent = options.accent ?? theme.colors.accent;
  const columnColor = mixHex(accent, theme.colors.surface, COLUMN_TINT);
  const treatment = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const { project, size, originX, originY, headline, headlineBlock: block, key } = layout;
  const line = ([[x1, y1], [x2, y2]], props) => <Connector x1={x1} y1={y1} x2={x2} y2={y2} head={false} {...props} />;
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={theme.colors.soft} border={false} finish="flat" lift={false} />
    {layout.grid.map((entry, index) => <g key={index}>
      {line(entry.horizontal, { lineWidth: 1, lineOpacity: 0.3 })}
      {line(entry.vertical, { lineWidth: 1, lineOpacity: 0.3 })}
    </g>)}
    {line([project([0, 0, 0]), project([0, 1, 0])], { lineWidth: 1 })}
    {line([project([0, 0, 0]), project([1, 0, 0])], { lineWidth: 1 })}
    {layout.xTicks.map((tick, index) => <g key={index}>
      {line([[tick.x, originY], [tick.x, originY + PLOT.tick]], { lineWidth: 1 })}
      <TextLines textLines={tick.text} x={tick.x} y={tick.y} anchor="middle" textColor={theme.colors.muted} />
    </g>)}
    {layout.yTicks.map((tick, index) => <g key={index}>
      {line([[originX - PLOT.tick, roundCoordinate(originY - TICKS[index] * size)], [originX, roundCoordinate(originY - TICKS[index] * size)]], { lineWidth: 1 })}
      <TextLines textLines={tick.text} x={tick.x} y={tick.y} textColor={theme.colors.muted} />
    </g>)}
    {layout.columns.map((column) => <StyleSolid key={column.order} faces={column.faces} color={columnColor} treatment={treatment} />)}
    {layout.seams.flatMap((seam, index) => [seam.front, seam.roof].map((points, part) => <polyline key={`${index}-${part}`}
      points={points.map((point) => point.join(",")).join(" ")} fill="none" stroke={theme.colors.surface} strokeWidth={1} strokeOpacity={0.85} />))}
    {layout.lenses.map((lens, index) => <StyleSolid key={index} faces={lens.faces} color={accent} treatment={treatment} />)}
    {line([project([0, 0, 0]), project([1, 1, 0])], { lineWidth: 1.5, color: theme.colors.strong })}
    <PlotAnnotation x={block.x} y={block.y} width={block.width} height={block.height}>
      <TextLines textLines={headline.eyebrow} x={block.x} y={block.eyebrow} textColor={theme.colors.muted} />
      <TextLines textLines={headline.value} x={block.x} y={block.value} />
      <TextLines textLines={headline.basis} x={block.x} y={block.basis} textColor={theme.colors.muted} />
      <TextLines textLines={headline.top} x={block.x} y={block.top} />
      <LegendItem legendItem={headline.equality} x={block.x} y={block.equality} color={theme.colors.strong} />
      <LegendItem legendItem={headline.lens} x={block.x} y={block.lens} color={prismFaceFills(accent, theme).left} />
    </PlotAnnotation>
    {layout.marks.map((mark) => <g key={mark.order}>
      {line([[mark.x1, layout.rulerY], [mark.x2, layout.rulerY]], { lineWidth: RULER.width, color: columnColor })}
      {mark.displaced && line([[roundCoordinate(mark.center), layout.rulerY + RULER.width], [roundCoordinate(mark.x + mark.text.width / 2), mark.y - 1]], { lineWidth: 1, color: theme.colors.muted })}
      <TextLines textLines={mark.text} x={mark.x} y={mark.y} />
    </g>)}
    {[layout.xAxisTitle, layout.yAxisTitle].map((title, index) => <TextLines key={index} textLines={title.text} x={title.x} y={title.y} />)}
    {key.headers.map((header, index) => <TextLines key={index} textLines={header.text} x={header.x} y={header.y} anchor="end" textColor={theme.colors.muted} />)}
    {line([[key.x, key.rule], [key.x + key.width, key.rule]], { lineWidth: 1 })}
    {key.rows.map((row) => <g key={row.order}>
      <TextLines textLines={row.number} x={key.columns.number} y={row.y + (row.label.style.lineSpacing - row.number.style.lineSpacing) / 2} textColor={theme.colors.muted} />
      <TextLines textLines={row.label} x={key.columns.label} y={row.y} />
      <TextLines textLines={row.count} x={key.columns.count} y={row.y + (row.label.style.lineSpacing - row.count.style.lineSpacing) / 2} anchor="end" textColor={theme.colors.muted} />
      <TextLines textLines={row.value} x={key.columns.value} y={row.y + (row.label.style.lineSpacing - row.value.style.lineSpacing) / 2} anchor="end" />
    </g>)}
    <TextLines textLines={key.note.text} x={key.note.x} y={key.note.y} textColor={theme.colors.muted} />
  </g>;
}

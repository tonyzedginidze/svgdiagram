import React from "react";
import {
  englishLabels,
  StyleSolid, TYPE_SCALE, TextFitError, TextLines, TitleBlock, amountFormatter, boxFaces, evenCeil, extrusionFaces, intersectParts, isometricPaintOrder, measureLines, mixHex,
  prismFaceFills, readableInk, roundCoordinate, scopedId, styleGeometry, styleText, useTheme, visibleParts, wrapLines, wrapTitleBlock,
} from "svgdiagram-ai/kit";

// The terrain's oblique view: periods run straight across the page `period` px apart (widened to the widest period
// label plus labelPad), each cohort further back sits depthX px right and depthY px up, and 100% retained stands
// `full` px tall. Cohort terraces keep `gap` of a row clear between them, the plinth reaches `margin` of a cell past
// the outer columns, and it is `base` px thick.
const VIEW = Object.freeze({ period: 58, labelPad: 10, depthX: 18, depthY: 32, full: 132, gap: 0.26, margin: 0.14, base: 9 });
// Cohort labels stand `pad` px left of their terrace at the 100% level, the starting count `countGap` px after the name;
// a value label keeps `inset` px clear inside the top it sits on.
const LABEL = Object.freeze({ pad: 10, countGap: 12, inset: 2 });
// The period axis sits `gap` px under the plinth, the footnote `footGap` px under it, wrapped within `footWidth`; the
// focus summary keeps `clear` px from every solid, searched downward in `step` px.
const AXIS = Object.freeze({ gap: 8, footGap: 12, footWidth: 520, summaryWidth: 220, clear: 12, step: 4 });
// The plinth and unfocused columns move this far from their base color toward the card surface.
const FADE = Object.freeze({ plinth: 0.44, column: 0.62, unfocused: 0.28 });

// A rounded whole percentage as drawn: a positive share that rounds to 0 reads "<1%" and an incomplete one that rounds
// to 100 reads ">99%", so rounding never shows a loss or retention that did not happen.
function shareText(retained, count, localize) {
  const rounded = Number((200n * BigInt(retained) + BigInt(count)) / (2n * BigInt(count)));
  if (retained > 0 && rounded === 0) return localize.decimal("<1%");
  if (retained < count && rounded === 100) return localize.decimal(">99%");
  return localize.decimal(`${rounded}%`);
}

const rectangle = ({ left, top, right, bottom }) => [[left, top], [right, top], [right, bottom], [left, bottom]];
const facePolygons = (faces) => [faces.top, faces.left, faces.right];
const overlapsAny = (box, polygons) => polygons.some((polygon) => intersectParts(rectangle(box), polygon).length > 0);

// The plinth's [u, v] outline: each cohort's band of depth, as long as its own terrace, joined into one staircase from
// the back row to the front.
function plinthRing(lengths, gap, margin) {
  const rows = lengths.length;
  const edge = (row) => (row === 0 ? -margin : row - gap / 2);
  const right = lengths.flatMap((length, row) => [[length + margin, edge(row)], [length + margin, row === rows - 1 ? rows - gap + margin : row + 1 - gap / 2]]);
  const ring = [[-margin, -margin], ...right, [-margin, rows - gap + margin]];
  return ring.filter((point, index) => {
    const [previous, next] = [ring[(index + ring.length - 1) % ring.length], ring[(index + 1) % ring.length]];
    const same = point[0] === previous[0] && point[1] === previous[1];
    const collinear = (point[0] - previous[0]) * (next[1] - point[1]) === (point[1] - previous[1]) * (next[0] - point[0]);
    return !same && !collinear;
  });
}

export function layoutRetentionTerrain({ periods, countLabel, focus, cohorts }, measureText, options, localize = englishLabels) {
  const text = styleText(options);
  const measure = (label, style) => measureLines([label], { style, measureText });
  const focusColumn = focus === undefined ? -1 : periods.indexOf(focus);
  const axis = periods.map((period, column) => measure(period, column === focusColumn ? TYPE_SCALE.smallStrong : TYPE_SCALE.small));
  const pitch = Math.max(VIEW.period, ...axis.map(({ width }) => Math.ceil(width) + VIEW.labelPad));
  const rows = cohorts.length;
  const project = ([u, v, z]) => [roundCoordinate(u * pitch - v * VIEW.depthX), roundCoordinate(v * VIEW.depthY - z)];
  const depth = 1 - VIEW.gap;

  // The first cohort stands at the front (the deepest row index), each later one a row further back.
  const cells = cohorts.flatMap(({ name, count, values }, index) => values.map((retained, column) => ({
    cohort: name, period: periods[column], column, row: rows - 1 - index, focus: column === focusColumn,
    label: measure(shareText(retained, count, localize), TYPE_SCALE.smallStrong),
    at: [column, rows - 1 - index, 0], size: [1, depth, (VIEW.full * retained) / count],
  })));
  const ordered = isometricPaintOrder(cells).map((cell) => ({
    ...cell, faces: cell.size[2] > 0 ? boxFaces(project, cell.at, cell.size) : null,
  }));
  const placed = ordered.map((cell, index) => {
    const [u, v, z] = cell.at;
    const top = [[u, v, z + cell.size[2]], [u + 1, v, z + cell.size[2]], [u + 1, v + depth, z + cell.size[2]], [u, v + depth, z + cell.size[2]]].map(project);
    const [cx, cy] = project([u + 0.5, v + depth / 2, cell.size[2]]);
    const box = {
      left: cx - cell.label.width / 2 - LABEL.inset, right: cx + cell.label.width / 2 + LABEL.inset,
      top: cy - cell.label.height / 2 - LABEL.inset, bottom: cy + cell.label.height / 2 + LABEL.inset,
    };
    const nearer = ordered.slice(index + 1).filter(({ faces }) => faces).flatMap(({ faces }) => facePolygons(faces));
    if (visibleParts(rectangle(box), [top]).length || overlapsAny(box, nearer)) {
      throw new TextFitError(`${cell.cohort} at ${cell.period}: a taller column in front hides its value, so no cohort may retain far more than the cohort behind it in the same period`);
    }
    return { ...cell, labelAt: [cx, roundCoordinate(cy - cell.label.height / 2)] };
  });
  const solids = placed.flatMap(({ faces }) => (faces ? facePolygons(faces) : []));

  const plinth = extrusionFaces(project, [plinthRing([...cohorts].reverse().map(({ values }) => values.length), VIEW.gap, VIEW.margin)], -VIEW.base, VIEW.base);
  const plinthPolygons = [plinth.top, ...plinth.sides.map(({ points }) => points)];

  // Cohort labels: a staircase left of the terraces at the 100% level, the count heading one step behind the back row.
  const format = amountFormatter(cohorts.map(({ count }) => count), undefined, localize.language);
  const names = cohorts.map(({ name }) => measure(name, TYPE_SCALE.smallStrong));
  const counts = cohorts.map(({ count }) => measure(format(count), TYPE_SCALE.small));
  const heading = measure(countLabel, TYPE_SCALE.small);
  const countWidth = Math.max(heading.width, ...counts.map(({ width }) => width));
  const rowAnchor = (row) => {
    const [x] = project([0, row + 1, 0]);
    const [, y] = project([0, row + depth / 2, VIEW.full]);
    return [x - LABEL.pad, y];
  };
  const rowLabels = cohorts.map((_, index) => {
    const row = rows - 1 - index, [right, middle] = rowAnchor(row);
    const name = names[index], count = counts[index];
    const height = Math.max(name.height, count.height);
    const box = { left: right - countWidth - LABEL.countGap - name.width, right, top: middle - height / 2, bottom: middle + height / 2 };
    return { name, count, countX: right, nameX: right - countWidth - LABEL.countGap, y: roundCoordinate(box.top), box };
  });
  const [headingRight, headingMiddle] = rowAnchor(-1);
  const headingBox = { left: headingRight - heading.width, right: headingRight, top: headingMiddle - heading.height / 2, bottom: headingMiddle + heading.height / 2 };
  [...rowLabels.map(({ box }) => box), headingBox].forEach((box) => {
    if (overlapsAny(box, [...solids, ...plinthPolygons])) throw new Error("A cohort label overlaps the terrain");
  });

  // The period axis under the front of the plinth, each label centered under its column.
  const front = rows - VIEW.gap + VIEW.margin;
  const axisY = project([0, front, -VIEW.base])[1] + AXIS.gap;
  const ticks = axis.map((label, column) => ({ label, x: project([column + 0.5, front, -VIEW.base])[0], y: axisY, focus: column === focusColumn }));
  const axisHeight = Math.max(...axis.map(({ height }) => height));
  const footLeft = project([-VIEW.margin, front, -VIEW.base])[0];
  const foot = wrapLines(localize("Column height is the share of each cohort's starting members still retained, rounded · each terrace ends at its latest period"), {
    measureText, style: TYPE_SCALE.small, maxWidth: AXIS.footWidth,
  });
  const footY = axisY + axisHeight + AXIS.footGap;

  const allSolid = [...solids, ...plinthPolygons];
  const points = [...allSolid.flat(), ...[...rowLabels.map(({ box }) => box), headingBox].flatMap(rectangle),
    ...ticks.flatMap(({ label, x, y }) => rectangle({ left: x - label.width / 2, right: x + label.width / 2, top: y, bottom: y + label.height })),
    ...rectangle({ left: footLeft, right: footLeft + Math.ceil(foot.width * 1.06), top: footY, bottom: footY + foot.height })];
  const terrainTop = Math.min(...points.map(([, y]) => y));
  const terrainRight = Math.max(...allSolid.flat().map(([x]) => x));
  const terrainBottom = Math.max(...allSolid.flat().map(([, y]) => y));

  // The focus summary: the focus period's rounded share in the first and the last cohort that reached it, in the empty
  // back-right corner the younger cohorts leave, or above the terrain when that corner is too small.
  let summary = null;
  if (focusColumn >= 0) {
    const reached = cohorts.filter(({ values }) => values.length > focusColumn);
    const [first, last] = [reached[0], reached.at(-1)];
    const block = wrapTitleBlock({
      eyebrow: focus,
      title: localize("{0} to {1}", [shareText(first.values[focusColumn], first.count, localize), shareText(last.values[focusColumn], last.count, localize)]),
      description: localize("{0} to {1}", [first.name, last.name]),
    }, { measureText, style: text, maxWidth: AXIS.summaryWidth, wordCap: AXIS.summaryWidth });
    const left = terrainRight - block.width;
    const clearOf = (top) => !overlapsAny({ left: left - AXIS.clear, right: terrainRight + AXIS.clear, top: top - AXIS.clear, bottom: top + block.height + AXIS.clear }, allSolid);
    let top = terrainTop;
    while (top + block.height <= terrainBottom && !clearOf(top)) top += AXIS.step;
    if (top + block.height > terrainBottom) top = terrainTop - AXIS.clear - block.height;
    summary = { block, x: left, y: top };
    points.push(...rectangle({ left, right: left + block.width, top, bottom: top + block.height }));
  }

  const minX = Math.floor(Math.min(...points.map(([x]) => x))) - 1;
  const minY = Math.floor(Math.min(...points.map(([, y]) => y))) - 1;
  const maxX = Math.max(...points.map(([x]) => x)) + 1;
  const maxY = Math.max(...points.map(([, y]) => y)) + 1;
  return {
    shift: [-minX, -minY], column: boxFaces(project, [0, 0, -VIEW.full], [1, depth, VIEW.full]), plinth, cells: placed, rowLabels, countWidth, heading: { text: heading, x: headingRight, y: roundCoordinate(headingBox.top) },
    ticks, foot: { text: foot, x: footLeft, y: footY }, summary, focused: focusColumn >= 0,
    width: evenCeil(maxX - minX), height: evenCeil(maxY - minY),
  };
}

export function RetentionTerrainBody({ layout, options }) {
  const theme = useTheme();
  const { colors } = theme;
  const { shift, plinth, cells, rowLabels, heading, ticks, foot, summary, focused } = layout;
  const accent = options.accent ?? colors.accent;
  const plinthColor = mixHex(colors.line, colors.surface, FADE.plinth);
  const columnColor = mixHex(accent, colors.surface, focused ? FADE.column : FADE.unfocused);
  const paint = styleGeometry({ ...theme.options, cardFill: "solid", borderWeight: "none", shadow: "none" });
  const inkOn = (fill) => readableInk(colors.strong, colors.contrast, fill, 4.5);
  // Share two full-height columns across the terrain. Each use starts at its measured top and stops
  // at the projected baseline, so a dense grid stays within the export size limit.
  const columnId = (color) => scopedId("cohort-column", [color, theme.mode, layout.column.top]);
  return <g transform={`translate(${shift[0]} ${shift[1]})`}>
    <defs>
      {[...new Set([columnColor, ...(focused ? [accent] : [])])].map((color) => <g key={color} id={columnId(color)}>
        <StyleSolid faces={layout.column} color={color} treatment={paint} />
      </g>)}
    </defs>
    <StyleSolid faces={plinth} color={plinthColor} treatment={paint} />
    {cells.map(({ faces, focus, label, labelAt: [x, y] }, index) => {
      const color = focus ? accent : columnColor;
      const value = (fill) => <TextLines x={x} y={y} anchor="middle" textLines={label} textColor={inkOn(fill)} />;
      if (!faces) return <g key={index}>{value(prismFaceFills(plinthColor, theme).top)}</g>;
      const [left, top] = faces.top[0];
      const outline = [faces.top[0], faces.top[1], faces.right[0], faces.right[1], faces.left[0], faces.top[3]];
      const clip = scopedId("cohort-base", outline);
      return <g key={index}>
        <defs><clipPath id={clip}><polygon points={outline.map(point => point.join(",")).join(" ")} /></clipPath></defs>
        <g clipPath={`url(#${clip})`}><use href={`#${columnId(color)}`} x={left} y={top} /></g>
        {value(prismFaceFills(color, theme).top)}
      </g>;
    })}
    {rowLabels.map(({ name, count, nameX, countX, y }, index) => <g key={index}>
      <TextLines x={nameX} y={y} anchor="end" textLines={name} textColor={colors.strong} />
      <TextLines x={countX} y={y} anchor="end" textLines={count} textColor={colors.muted} />
    </g>)}
    <TextLines x={heading.x} y={heading.y} anchor="end" textLines={heading.text} textColor={colors.muted} />
    {ticks.map(({ label, x, y, focus }, index) => <TextLines key={index} x={x} y={y} anchor="middle" textLines={label} textColor={focus ? colors.strong : colors.muted} />)}
    <TextLines x={foot.x} y={foot.y} textLines={foot.text} textColor={colors.muted} />
    {summary && <TitleBlock titleBlock={summary.block} x={summary.x} y={summary.y} />}
  </g>;
}

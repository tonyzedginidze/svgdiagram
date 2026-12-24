import React from "react";
import {
  englishLabels,
  Connector, StyleSolid, TextLines, TitleBlock, TYPE_SCALE, amountFormatter, boxFaces, countShareText, evenCeil,
  isometricPaintOrder, isometricProjection, mixHex, readableInk, seriesColors, styleGeometry, styleText, useTheme, wrapLines, wrapTitleBlock,
} from "svgdiagram-ai/kit";

const GRID = Object.freeze({ ux: 58, uy: 39, uz: 41, base: 0.16, gap: 24, inset: 11, size: 0.46 });
const TABLE = Object.freeze({ margin: 18, gap: 15, row: 32 });

export function layoutTransitionRelief({ states, beforeLabel, afterLabel, transitions }, measureText, options, localize = englishLabels) {
  const transition = new Map(transitions.map(({ from, to, count }) => [from + ":" + to, count]));
  const aligned = states.map(({ id }) => states.map(({ id: to }) => transition.get(id + ":" + to)));
  const totals = transitions.reduce((sum, { count }) => sum + count, 0);
  const same = aligned.reduce((sum, row, i) => sum + row[i], 0);
  const max = Math.max(...transitions.map(({ count }) => count));
  const format = amountFormatter([totals, same, max], undefined, localize.language);
  const fit = (value, style = TYPE_SCALE.small, maxWidth = 138) =>
    wrapLines(value, { measureText, style, maxWidth, wordCap: maxWidth + 27 });
  const summary = wrapTitleBlock({
    eyebrow: localize("Stayed in the same state"), title: localize("{0} of {1}", [format(same), format(totals)]),
    description: localize("{0} of matched records", [countShareText(same, totals, localize.language)]),
  }, { measureText, style: styleText(options), maxWidth: 230, wordCap: 258 });
  const keys = [localize("Same state"), localize("Changed state")].map((label) => fit(label));
  const n = states.length;
  const extent = n * GRID.ux;
  const cellLabel = states.map(({ label }) => fit(label, TYPE_SCALE.smallStrong, 138));
  const index = states.map((_, i) => ({
    origin: fit(String(i + 1), TYPE_SCALE.smallStrong), destination: fit(String.fromCharCode(65 + i), TYPE_SCALE.smallStrong),
  }));
  const centerX = extent + GRID.inset + 13;
  const peakY = summary.height + 31;
  const originY = peakY + GRID.uz;
  const project = isometricProjection({ x: centerX, y: originY, unitX: GRID.ux, unitY: GRID.uy, unitZ: GRID.uz });
  const plinth = boxFaces(project, [0, 0, -GRID.base], [n, n, GRID.base]);
  const floor = aligned.flatMap((row, r) => row.map((value, c) => {
    const outline = [[c, r, 0], [c + 1, r, 0], [c + 1, r + 1, 0], [c, r + 1, 0]].map(project);
    return { outline, same: r === c, value };
  }));
  const at = (r, c) => [c + (1 - GRID.size) / 2, r + (1 - GRID.size) / 2, 0];
  const paletteBricks = aligned.flatMap((row, r) => row.flatMap((value, c) =>
    value ? [{ at: at(r, c), size: [GRID.size, GRID.size, value / max], same: r === c }] : []));
  const blocks = isometricPaintOrder(paletteBricks).map(({ at, size, same }) => ({ faces: boxFaces(project, at, size), same }));
  const axis = [
    ...index.map(({ origin }, i) => ({ text: origin, origin: true, point: project([n, i + 0.5, -GRID.base]) })),
    ...index.map(({ destination }, i) => ({ text: destination, origin: false, point: project([i + 0.5, n, -GRID.base]) })),
  ];
  const fieldBottom = originY + n * GRID.uy * 2 + GRID.base * GRID.uz + 25;
  const x0 = centerX + extent + GRID.gap;
  const headings = [
    fit(beforeLabel, TYPE_SCALE.smallStrong), ...states.map(({ label }, i) => fit(index[i].destination.lines[0] + "  " + label, TYPE_SCALE.smallStrong, 110)),
    fit(localize("Total"), TYPE_SCALE.smallStrong),
  ];
  const rows = aligned.map((row, r) => ({
    title: fit(index[r].origin.lines[0] + "  " + cellLabel[r].lines.join(" "), TYPE_SCALE.smallStrong),
    measure: [...row, row.reduce((sum, count) => sum + count, 0)].map((count) => fit(format(count), TYPE_SCALE.smallStrong)),
  }));
  const margin = {
    title: fit(localize("Total"), TYPE_SCALE.smallStrong),
    measure: [...aligned[0].map((_, c) => aligned.reduce((sum, row) => sum + row[c], 0)), totals].map((count) => fit(format(count), TYPE_SCALE.smallStrong)),
  };
  const widths = headings.map((text, i) => Math.max(text.width, ...[...rows, margin].map(({ title, measure }) => (i ? measure[i - 1] : title).width)));
  const columns = widths.map((width, i) => x0 + widths.slice(0, i).reduce((sum, size) => sum + size + TABLE.gap, 0) + (i ? width : 0));
  const rowPitch = Math.max(TABLE.row, ...rows.flatMap(({ title, measure }) => [title, ...measure].map(({ height }) => height + 12)));
  const tableTitle = fit(afterLabel, TYPE_SCALE.bodyStrong);
  const tableTop = peakY + 8;
  const headerY = tableTop + tableTitle.height + 15;
  const rowStart = headerY + Math.max(...headings.map(({ height }) => height)) + 17;
  const foot = fit(localize("Column height equals count · zero stays flat"), TYPE_SCALE.small, 282);
  return {
    summary, keys, centerX, plinth, floor, blocks, axis, fieldBottom,
    headings, rows: [...rows, margin], columns, rowPitch, tableTitle, tableTop, headerY, rowStart, foot,
    width: evenCeil(columns.at(-1) + TABLE.margin),
    height: evenCeil(Math.max(rowStart + rowPitch * (rows.length + 1), fieldBottom + foot.height + 10)),
  };
}

export function TransitionReliefBody({ layout }) {
  const theme = useTheme();
  const { colors } = theme;
  const { summary, keys, centerX, plinth, floor, blocks, axis, fieldBottom, headings, rows, columns, rowPitch, tableTitle, tableTop, headerY, rowStart, foot } = layout;
  const [same, moved] = seriesColors(2, { palette: colors.palette, theme });
  const pale = mixHex(moved, colors.surface, 0.66);
  const retainedTile = mixHex(same, colors.surface, 0.88);
  const movedTile = mixHex(moved, colors.surface, 0.97);
  const background = theme.grounds[0].background;
  const tileInk = [background, retainedTile, movedTile].reduce(
    (ink, fill) => readableInk(ink, colors.contrast, fill, 3.15), colors.line,
  );
  const paint = styleGeometry({ ...theme.options, cardFill: "solid", borderWeight: "none", shadow: "none" });
  return <g>
    <TitleBlock x={GRID.inset} y={0} titleBlock={summary} />
    {keys.map((text, i) => {
      const x = columns[0] + (i ? keys[0].width + 33 : 0);
      const y = summary.height - 16;
      const fill = i ? pale : same;
      return <g key={i}>
        <rect x={x} y={y + 3} width={10} height={10} rx={2} fill={fill}
          stroke={readableInk(fill, colors.contrast, background, 3.15)} strokeWidth={1} />
        <TextLines x={x + 16} y={y} textLines={text} textColor={colors.muted} />
      </g>;
    })}
    <StyleSolid faces={plinth} color={mixHex(colors.line, colors.surface, 0.44)} treatment={paint} />
    {floor.map(({ outline, same: retained }, i) => <polygon key={i}
      points={outline.map((point) => point.join(",")).join(" ")}
      fill={retained ? retainedTile : movedTile} stroke={tileInk} strokeWidth={1} />)}
    {blocks.map(({ faces, same: retained }, i) => <StyleSolid key={i} faces={faces} color={retained ? same : pale} treatment={paint} />)}
    {axis.map(({ text, origin, point: [x, y] }, i) => {
      const dx = origin ? 8 : -8;
      return <g key={i}>
        <Connector x1={x} x2={x + dx} y1={y} y2={y + 6} lineWidth={1} />
        <TextLines x={x + dx * 1.5} y={y + 4} anchor={origin ? "start" : "end"} textLines={text} textColor={colors.strong} />
      </g>;
    })}
    <TextLines x={centerX} y={fieldBottom} anchor="middle" textLines={foot} textColor={colors.muted} />
    <TextLines x={(columns[1] + columns.at(-2)) / 2} y={tableTop} anchor="middle" textLines={tableTitle} textColor={colors.strong} />
    {headings.map((text, i) => <TextLines key={i} x={columns[i]} y={headerY} anchor={i ? "end" : "start"} textLines={text} textColor={colors.muted} />)}
    {rows.map(({ title, measure }, r) => {
      const y = rowStart + r * rowPitch;
      return <g key={r}>
        <Connector x1={columns[0]} x2={columns.at(-1)} y1={y - 6} y2={y - 6} lineWidth={1} />
        <TextLines x={columns[0]} y={y} textLines={title} textColor={colors.strong} />
        {measure.map((text, c) => <g key={c}>
          {c === r && r < rows.length - 1 && <rect x={columns[c + 1] - text.width - 6} y={y - 1} width={text.width + 11} height={text.height + 2} rx={3} fill={mixHex(same, colors.surface, 0.82)} />}
          <TextLines x={columns[c + 1]} y={y} anchor="end" textLines={text} textColor={colors.body} />
        </g>)}
      </g>;
    })}
  </g>;
}

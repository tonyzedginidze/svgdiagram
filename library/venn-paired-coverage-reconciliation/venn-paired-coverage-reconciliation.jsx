import React from "react";
import {
  englishLabels,
  Connector, TextFitError, TextLines, TitleBlock, TYPE_SCALE, amountFormatter, countShareText, evenCeil,
  layoutVenn, mixHex, prismFaceFills, roundCoordinate, seriesColors, styleText, textOn, useTheme, wrapLines, wrapTitleBlock,
} from "svgdiagram-ai/kit";

const FRAME = Object.freeze({ measured: 258, width: 271, area: 33200, slope: 0.72, thickness: 13, pad: 12, gap: 32, inset: 10, row: 28 });
const MEMBERSHIPS = ["firstOnly", "both", "secondOnly", "neither"];

function corners({ x, y, width, height }) {
  return [[x - width / 2, y - height / 2], [x + width / 2, y - height / 2], [x - width / 2, y + height / 2], [x + width / 2, y + height / 2]];
}

function regionLabel(block, center, [first, second], owns) {
  if (!center) return false;
  const box = { x: center[0], y: center[1], width: block.width + 5, height: (block.height + 3) / FRAME.slope };
  return [first, second].every((circle, index) => {
    if (owns.includes(index)) return corners(box).every(([x, y]) => Math.hypot(x - circle.x, y - circle.y) < circle.r - 1);
    const x = Math.max(box.x - box.width / 2, Math.min(circle.x, box.x + box.width / 2));
    const y = Math.max(box.y - box.height / 2, Math.min(circle.y, box.y + box.height / 2));
    return Math.hypot(x - circle.x, y - circle.y) > circle.r + 1;
  });
}

function outerWalls(raw, x, y) {
  return raw.flatMap((circle, index) => {
    const other = raw[1 - index];
    const dx = other.x - circle.x;
    const dy = other.y - circle.y;
    const distance = Math.hypot(dx, dy);
    if (distance <= Math.abs(circle.r - other.r) || distance >= circle.r + other.r) {
      throw new TextFitError("A positive exclusive or shared region is too small to distinguish at this scale");
    }
    const direction = Math.atan2(dy, dx);
    const offset = Math.acos(Math.max(-1, Math.min(1, (circle.r ** 2 + distance ** 2 - other.r ** 2) / (2 * circle.r * distance))));
    const stops = [0, Math.PI];
    for (const crossing of [direction - offset, direction + offset]) {
      const angle = (crossing + Math.PI * 2) % (Math.PI * 2);
      if (angle > 0 && angle < Math.PI) stops.push(angle);
    }
    stops.sort((a, b) => a - b);
    const point = (angle, drop = 0) => [
      roundCoordinate(x + circle.x + circle.r * Math.cos(angle)),
      roundCoordinate(y + (circle.y + circle.r * Math.sin(angle)) * FRAME.slope + drop),
    ];
    const radii = [roundCoordinate(circle.r), roundCoordinate(circle.r * FRAME.slope)].join(" ");
    return stops.slice(1).flatMap((last, i) => {
      const first = stops[i];
      const angle = (first + last) / 2;
      const px = circle.x + circle.r * Math.cos(angle);
      const py = circle.y + circle.r * Math.sin(angle);
      if (Math.hypot(px - other.x, py - other.y) < other.r) return [];
      const path = `M${point(first).join(" ")}A${radii} 0 0 1 ${point(last).join(" ")}L${point(last, FRAME.thickness).join(" ")}A${radii} 0 0 0 ${point(first, FRAME.thickness).join(" ")}Z`;
      return [{ path, index }];
    });
  });
}

export function layoutCoverageReconciliation({ sets, periods }, measureText, options, localize = englishLabels) {
  const total = MEMBERSHIPS.reduce((sum, key) => sum + periods[0][key], 0);
  const format = amountFormatter([total], undefined, localize.language);
  const fit = (value, style = TYPE_SCALE.small, maxWidth = 162) => wrapLines(value, { style, measureText, maxWidth, wordCap: Math.max(maxWidth, 370) });
  const delta = periods[1].both - periods[0].both;
  const title = wrapTitleBlock({
    eyebrow: localize("Change in shared coverage"), title: localize("{0} records", [(delta > 0 ? "+" : "") + format(delta)]),
    description: localize("Covered by both sets · {0} total records", [format(total)]),
  }, { measureText, style: styleText(options), maxWidth: 249, wordCap: 319 });
  const category = [localize("{0} only", [sets[0].label]), localize("Both sets"), localize("{0} only", [sets[1].label]), localize("Neither set")].map((name) => fit(name, TYPE_SCALE.smallStrong));
  const plotTitles = periods.map(({ label }) => fit(label, TYPE_SCALE.title));
  const counts = periods.map((period) => MEMBERSHIPS.map((name) => fit(format(period[name]), TYPE_SCALE.bodyStrong)));
  const legends = sets.map(({ label }) => fit(label, TYPE_SCALE.smallStrong, 155));
  const panelTop = title.height + 40;
  const sameScale = Math.sqrt(FRAME.area / total);
  const panels = periods.map(({ label, firstOnly, both, secondOnly }, index) => {
    const setSizes = [firstOnly + both, secondOnly + both];
    const output = layoutVenn({
      sets: [{ id: "first", size: setSizes[0] }, { id: "second", size: setSizes[1] }],
      overlaps: [{ sets: ["first", "second"], size: both }],
      width: FRAME.measured, height: FRAME.measured, padding: 6,
    });
    const factor = sameScale * Math.sqrt(setSizes[0] / Math.PI) / output.circles[0].r;
    const raw = output.circles.map(({ x, y, r }) => ({ x: x * factor, y: y * factor, r: r * factor }));
    const left = Math.min(...raw.map(({ x, r }) => x - r));
    const right = Math.max(...raw.map(({ x, r }) => x + r));
    const bottom = Math.max(...raw.map(({ y, r }) => y + r));
    const top = Math.min(...raw.map(({ y, r }) => y - r));
    return { label, legend: plotTitles[index], index, factor, raw, regions: output.regions, left, right, bottom, top };
  });
  const widthPanel = evenCeil(Math.max(FRAME.width, ...panels.map(({ left, right, legend }) =>
    Math.max(right - left, legend.width) + FRAME.pad * 2)));
  const pictureHeight = evenCeil(Math.max(...panels.map(({ bottom, top }) => (bottom - top) * FRAME.slope + FRAME.thickness + 13)));
  const top = panelTop + Math.max(...plotTitles.map(({ height }) => height)) + 19;
  const columns = panels.map((panel, i) => {
    const center = FRAME.inset + widthPanel / 2 + i * (widthPanel + FRAME.gap);
    const originX = center - (panel.left + panel.right) / 2;
    const originY = top + (pictureHeight - FRAME.thickness) / 2 - (panel.top + panel.bottom) * FRAME.slope / 2;
    return {
      ...panel, center, ox: originX, oy: originY, walls: outerWalls(panel.raw, originX, originY),
      tallies: panel.regions.flatMap(({ sets, label }) => {
        if (!label) return [];
        const [x, y] = label.map((value) => value * panel.factor);
        const cell = sets.length === 2 ? 1 : sets[0] === "first" ? 0 : 2;
        const text = counts[i][cell];
        const show = regionLabel(text, [x, y], panel.raw, sets.length === 2 ? [0, 1] : [cell === 0 ? 0 : 1]);
        return show ? [{ x: x + originX, y: y * FRAME.slope + originY, text, cell }] : [];
      }),
    };
  });
  const ledger = category.map((text, i) => {
    const values = counts.map((items) => items[i]);
    const difference = periods[1][MEMBERSHIPS[i]] - periods[0][MEMBERSHIPS[i]];
    return { text, values, change: fit((difference > 0 ? "+" : "") + format(difference), TYPE_SCALE.smallStrong) };
  });
  const span = FRAME.inset * 2 + widthPanel * 2 + FRAME.gap;
  const rowLabel = [fit(localize("Coverage"), TYPE_SCALE.smallStrong), ...plotTitles, fit(localize("Change"), TYPE_SCALE.smallStrong)];
  const groupWidths = rowLabel.map(({ width }, i) => Math.max(width, ...ledger.map(({ text, values, change }) =>
    [text, ...values, change][i].width)));
  const colWidths = groupWidths.reduce((sum, width) => sum + width, 0);
  const keyWidth = legends.reduce((sum, label) => sum + label.width + 27, 0);
  const room = Math.max(span, colWidths + 70 + FRAME.inset * 2, title.width + keyWidth + 24);
  const gap = (room - FRAME.inset * 2 - colWidths) / 3;
  const tabX = groupWidths.map((_, i) => i ? FRAME.inset + groupWidths.slice(0, i + 1).reduce((sum, width) => sum + width, 0) + i * gap : FRAME.inset);
  const keyY = Math.max(0, title.height - Math.max(...legends.map(({ height }) => height)));
  const headerY = top + pictureHeight + 18;
  const firstRowY = headerY + Math.max(...rowLabel.map(({ height }) => height)) + 10;
  const rowPitch = Math.max(FRAME.row, ...ledger.flatMap(({ text, values, change }) => [text, ...values, change]).map(({ height }) => height + 10));
  const noteY = firstRowY + rowPitch * ledger.length + 4;
  const note = fit(localize("Circle areas use one approximate scale · coverage {0} to {1}", [countShareText(total - periods[0].neither, total, localize.language), countShareText(total - periods[1].neither, total, localize.language)]), TYPE_SCALE.small, 440);
  return {
    title, legends, columns, panelTop, ledger, rowLabel, tabX, headerY, firstRowY, rowPitch, keyY, noteY, note,
    width: evenCeil(room + FRAME.inset), height: evenCeil(noteY + note.height + 6),
  };
}

export function CoverageReconciliationBody({ layout }) {
  const theme = useTheme();
  const { colors } = theme;
  const { title, legends, columns, panelTop, ledger, rowLabel, tabX, headerY, firstRowY, rowPitch, keyY, noteY, note } = layout;
  const [first, second] = seriesColors(2, { palette: colors.palette, theme });
  const base = [first, second];
  const overlap = mixHex(first, second, 0.48);
  const fills = [mixHex(first, colors.surface, 0.71), mixHex(overlap, colors.surface, 0.31), mixHex(second, colors.surface, 0.71)];
  const keyWidth = legends.reduce((sum, text) => sum + text.width + 27, 0);
  let next = layout.width - keyWidth;
  return <g>
    <TitleBlock x={FRAME.inset} y={0} titleBlock={title} />
    {legends.map((text, i) => {
      const x = next;
      next += text.width + 27;
      return <g key={i}>
        <rect x={x} y={keyY + 3} width={9} height={9} rx={2} fill={base[i]} />
        <TextLines x={x + 14} y={keyY} textLines={text} textColor={colors.muted} />
      </g>;
    })}
    {columns.map(({ index, center, legend, ox, oy, factor, raw, regions, tallies, walls }) => <g key={index}>
      <TextLines x={center} y={panelTop} textLines={legend} anchor="middle" textColor={colors.strong} />
      {walls.map(({ path, index }, i) => <path key={i} d={path}
        fill={prismFaceFills(mixHex(base[index], colors.surface, 0.58), theme).right} stroke={mixHex(base[index], colors.surface, 0.62)} strokeWidth={0.6} />)}
      <g transform={`translate(${ox} ${oy}) scale(${factor} ${factor * FRAME.slope})`}>
        {regions.map(({ sets, exclusivePath }) => {
          const cell = sets.length === 2 ? 1 : sets[0] === "first" ? 0 : 2;
          return <path key={sets.join("|")} d={exclusivePath} fillRule="evenodd" fill={fills[cell]} />;
        })}
      </g>
      {raw.map(({ x, y, r }, i) => <ellipse key={i} cx={x + ox} cy={y * FRAME.slope + oy} rx={r} ry={r * FRAME.slope} fill="none" stroke={base[i]} strokeWidth={1.2} />)}
      {tallies.map(({ x, y, text, cell }, i) =>
        <TextLines key={i} x={x} y={y - text.height / 2} textLines={text} anchor="middle" textColor={textOn(fills[cell])} />)}
    </g>)}
    {rowLabel.map((text, i) => <TextLines key={i} x={tabX[i]} y={headerY} anchor={i ? "end" : "start"} textLines={text} textColor={colors.muted} />)}
    {ledger.map(({ text, values, change }, i) => {
      const y = firstRowY + i * rowPitch;
      return <g key={i}>
        <Connector x1={tabX[0]} x2={tabX[3]} y1={y - 6} y2={y - 6} lineWidth={1} />
        <TextLines x={tabX[0]} y={y} textLines={text} textColor={colors.strong} />
        {[...values, change].map((text, i) => <TextLines key={i} x={tabX[i + 1]} y={y} anchor="end" textLines={text} textColor={colors.strong} />)}
      </g>;
    })}
    <TextLines x={FRAME.inset} y={noteY} textLines={note} textColor={colors.muted} />
  </g>;
}

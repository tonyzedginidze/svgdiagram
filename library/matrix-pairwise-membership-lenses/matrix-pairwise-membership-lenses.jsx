import React from "react";
import {
  englishLabels,
  Connector, TextLines, TitleBlock, TYPE_SCALE, evenCeil, layoutVenn, mixHex, readableInk, roundedRectPath, seriesColors,
  styleText, useTheme, wrapLines, wrapTitleBlock,
} from "svgdiagram-ai/kit";

const MATRIX = Object.freeze({ cell: 122, row: 96, radius: 23, gap: 8, header: 42 });

function pairLenses(first, second, shared) {
  const sizes = [first.size, second.size];
  const r = sizes.map((size) => first.unit * Math.sqrt(size));
  if (shared === 0) {
    return {
      transform: "",
      circles: [{ x: -r[1] - MATRIX.gap / 2, y: 0, r: r[0] }, { x: r[0] + MATRIX.gap / 2, y: 0, r: r[1] }],
      lens: null,
    };
  }
  const ids = ["first", "second"];
  const { circles, regions } = layoutVenn({
    sets: ids.map((id, i) => ({ id, size: sizes[i] })),
    overlaps: [{ sets: ids, size: shared }],
    width: 400, height: 240, padding: 6, tolerance: 0.001,
  });
  const x = (Math.min(...circles.map((circle) => circle.x - circle.r)) + Math.max(...circles.map((circle) => circle.x + circle.r))) / 2;
  const y = (circles[0].y + circles[1].y) / 2;
  const scale = r[0] / circles[0].r;
  return {
    transform: `scale(${scale}) translate(${-x} ${-y})`,
    circles,
    lens: regions.find(({ sets }) => sets.length === 2).path,
  };
}

export function layoutMembershipLenses({ sets }, measureText, options, localize = englishLabels) {
  const fit = (value, style = TYPE_SCALE.small, maxWidth = 112) => wrapLines(value, { measureText, style, maxWidth, wordCap: maxWidth + 22 });
  const unit = MATRIX.radius / Math.sqrt(Math.max(...sets.map(({ members }) => members.length)));
  const groups = sets.map(({ name, members }, i) => ({
    i, name: fit(name, TYPE_SCALE.smallStrong), count: fit(localize(members.length === 1 ? "{0} member" : "{0} members", [String(members.length)])), size: members.length,
    ids: new Set(members), unit,
  }));
  const pairs = groups.flatMap((first, i) => groups.slice(i + 1).map((second) => {
    const shared = [...first.ids].filter((id) => second.ids.has(id)).length;
    return { i, j: second.i, shared, ...pairLenses(first, second, shared), text: fit(shared ? localize("{0} shared", [shared]) : localize("None shared"), TYPE_SCALE.smallStrong) };
  }));
  const most = Math.max(...pairs.map(({ shared }) => shared));
  const summary = wrapTitleBlock({
    eyebrow: localize("Largest pairwise overlap"), title: localize(most === 1 ? "{0} member" : "{0} members", [most]),
    description: localize("Circle area shows set size · the lens shows the shared members"),
  }, { measureText, style: styleText(options), maxWidth: 480, wordCap: 530 });
  const length = Math.max(MATRIX.cell, ...groups.map(({ name }) => name.width + 16));
  const gutter = Math.max(...groups.map(({ name }) => name.width)) + 34;
  const start = summary.height + 22;
  const x = (column) => gutter + (column + 0.5) * length;
  const y = (row) => start + MATRIX.header + (row + 0.5) * MATRIX.row;
  return {
    width: evenCeil(Math.max(gutter + groups.length * length + 8, summary.width)),
    height: evenCeil(start + MATRIX.header + groups.length * MATRIX.row + 4),
    summary, groups, pairs: pairs.map((pair) => ({ ...pair, x: x(pair.i), y: y(pair.j) })),
    diagonal: groups.map((group) => ({ ...group, x: x(group.i), y: y(group.i) })),
    start, gutter, length, most,
  };
}

export function MembershipLensesBody({ layout }) {
  const theme = useTheme();
  const { colors } = theme;
  const { summary, groups, pairs, diagonal, gutter, length, start, most } = layout;
  const palette = seriesColors(groups.length, { palette: colors.palette, theme });
  const background = theme.grounds[0].background;
  const diagonalOpacity = 0.18;
  const highlightOpacity = 0.055;
  const circleOpacity = 0.22;
  const lensOpacity = 0.77;
  const against = (ink, fills) => fills.reduce((value, fill) => readableInk(value, colors.contrast, fill, 3.15), ink);
  return <g>
    <TitleBlock titleBlock={summary} x={0} y={0} />
    {diagonal.map(({ i, x, y, size, unit, name, count }) => <g key={i}>
      <Connector x1={gutter - 16} x2={x + length / 2} y1={y + MATRIX.row / 2} y2={y + MATRIX.row / 2} lineWidth={1} lineOpacity={0.58} />
      <TextLines x={x} y={start + 6} textLines={name} anchor="middle" textColor={colors.strong} />
      <TextLines x={gutter - 17} y={y - name.height / 2} textLines={name} anchor="end" textColor={colors.strong} />
      <circle cx={x} cy={y - 10} r={unit * Math.sqrt(size)} fill={palette[i]} fillOpacity={diagonalOpacity}
        stroke={against(palette[i], [background, mixHex(palette[i], background, 1 - diagonalOpacity)])} strokeWidth={1.4} />
      <TextLines x={x} y={y + 21} textLines={count} anchor="middle" textColor={colors.muted} />
    </g>)}
    {pairs.map(({ i, j, x, y, shared, circles, lens, transform, text }) => {
      const highlight = shared === most && most > 0;
      const cell = highlight ? mixHex(colors.accent, background, 1 - highlightOpacity) : background;
      const pair = [palette[i], palette[j]];
      const tinted = pair.map((color) => mixHex(color, cell, 1 - circleOpacity));
      const surrounding = [cell, ...tinted];
      const outlines = pair.map((color) => against(color, surrounding));
      const sharedTint = mixHex(pair[1], tinted[0], 1 - circleOpacity);
      const lensBase = mixHex(pair[0], pair[1], 0.5);
      const lensInk = lens && against(mixHex(lensBase, sharedTint, 1 - lensOpacity), surrounding);
      return <g key={i + ":" + j}>
        {highlight && <path d={roundedRectPath({ x: x - length / 2 + 5, y: y - 43, width: length - 10, height: 83, radius: 8 })} fill={colors.accent} fillOpacity={highlightOpacity} />}
        <g transform={`translate(${x} ${y - 10})`}>
          <g transform={transform || undefined}>
            {circles.map(({ x: cx, y: cy, r }, k) => <circle key={k} cx={cx} cy={cy} r={r} fill={pair[k]} fillOpacity={circleOpacity} />)}
            {lens && <path d={lens} fill={lensInk} />}
            {circles.map(({ x: cx, y: cy, r }, k) => <circle key={k} cx={cx} cy={cy} r={r} fill="none" stroke={outlines[k]} strokeWidth={1.25} vectorEffect="non-scaling-stroke" />)}
          </g>
        </g>
        <TextLines x={x} y={y + 21} textLines={text} anchor="middle" textColor={shared > 0 ? colors.strong : colors.muted} />
      </g>;
    })}
  </g>;
}

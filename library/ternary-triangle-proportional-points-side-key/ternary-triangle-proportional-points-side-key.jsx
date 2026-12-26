import React from "react";
import {
  englishLabels,
  Surface,
  Connector,
  Marker,
  TextLines,
  measureLines,
  wrapLines,
  styleGeometry,
  styleText,
  evenCeil,
  placePointLabels,
  useTheme,
  itemColors,
  amountFormatter,
} from "svgdiagram-ai/kit";
const PLOT = Object.freeze({
  side: 380,
  labelWidth: 200,
  wordCap: 480,
  reach: 8,
});
export function layoutTernary({ poles, nodes }, measureText, options, localize = englishLabels) {
  const treatment = styleGeometry(options),
    style = styleText(options),
    { padding, gap, textScale } = treatment;
  const headings = poles.map((p) =>
    wrapLines(`${p} (${localize.percent(100)})`, {
      style: style.title,
      maxWidth: 200 * textScale,
      wordCap: PLOT.wordCap * textScale,
      measureText,
    }),
  );
  const margin = Math.max(32, ...headings.slice(1).map((t) => t.width / 2)),
    left = padding + margin,
    top = padding + headings[0].height + gap + 24;
  const side = PLOT.side,
    h = (side * Math.sqrt(3)) / 2,
    bottom = top + h;
  const vertices = [
    { x: left + side / 2, y: top },
    { x: left, y: bottom },
    { x: left + side, y: bottom },
  ];
  const of = ([a, b, c]) => ({
    x: left + side * (a / 200 + c / 100),
    y: top + h * (b / 100 + c / 100),
  });
  const format = amountFormatter(nodes.flatMap((n) => n.values), undefined, localize.language);
  const rows = nodes.map((n, i) => ({
    name: wrapLines(`${i + 1}. ${n.label}`, {
      style: style.title,
      maxWidth: PLOT.labelWidth * textScale,
      wordCap: PLOT.wordCap * textScale,
      measureText,
    }),
    value: measureLines(
      n.values.map((v, j) => `${poles[j]}: ${localize.percent(format(v))}`),
      { style: style.description, measureText },
    ),
  }));
  let ky = padding;
  for (const r of rows) {
    r.y = ky;
    ky += r.name.height + 6 + r.value.height + gap;
  }
  const groups = [];
  for (const [i, n] of nodes.entries()) {
    const key = JSON.stringify(n.values);
    let g = groups.find((g) => g.coordinate === key);
    if (g) g.keys.push(i + 1);
    else
      groups.push({
        ...of(n.values),
        coordinate: key,
        keys: [i + 1],
        index: i,
      });
  }
  const points = placePointLabels(
    groups.map((p) => ({
      ...p,
      key: p.keys.join(","),
      text: measureLines([p.keys.join(",")], {
        style: style.description,
        measureText,
      }),
    })),
    {
      bounds: { x: left - 24, y: top - 24, width: side + 48, height: h + 48 },
      reach: PLOT.reach,
      gap: 5,
    },
  );
  const grid = [];
  for (let v = 20; v < 100; v += 20) {
    grid.push(
      [of([v, 100 - v, 0]), of([v, 0, 100 - v])],
      [of([100 - v, v, 0]), of([0, v, 100 - v])],
      [of([100 - v, 0, v]), of([0, 100 - v, v])],
    );
  }
  const keyLeft = left + side + margin + gap;
  const note = wrapLines(
    localize("Percentages follow the corner order: top, left, right. Each composition totals 100%."),
    {
      style: style.description,
      maxWidth: side + margin * 2,
      wordCap: PLOT.wordCap * textScale,
      measureText,
    },
  );
  const noteTop =
    bottom + 24 + Math.max(...headings.slice(1).map((t) => t.height)) + gap;
  return {
    width: evenCeil(
      keyLeft +
        Math.max(...rows.map((r) => Math.max(r.name.width, r.value.width))) +
        padding,
    ),
    height: evenCeil(Math.max(noteTop + note.height, ky - gap) + padding),
    treatment,
    headings,
    vertices,
    rows,
    keyLeft,
    points,
    grid,
    note,
    noteTop,
    left,
    margin,
    bottom,
  };
}
export function TernaryBody({ layout: l, options }) {
  const theme = useTheme(),
    colors = itemColors(l.rows.length, {
      ...options,
      accent: options.accent ?? theme.colors.accent,
    });
  return (
    <g>
      <Surface
        x={0}
        y={0}
        width={l.width}
        height={l.height}
        fill={theme.colors.soft}
        border={false}
        finish="flat"
      />
      {l.grid.map(([a, b], i) => (
        <Connector
          key={i}
          x1={a.x}
          y1={a.y}
          x2={b.x}
          y2={b.y}
          head={false}
          color={theme.colors.edge}
          lineWidth={1}
        />
      ))}
      {l.vertices.map((v, i) => (
        <Connector
          key={i}
          x1={v.x}
          y1={v.y}
          x2={l.vertices[(i + 1) % 3].x}
          y2={l.vertices[(i + 1) % 3].y}
          head={false}
        />
      ))}
      <TextLines
        textLines={l.headings[0]}
        x={l.vertices[0].x}
        y={l.treatment.padding}
        anchor="middle"
      />
      {l.headings.slice(1).map((t, i) => (
        <TextLines
          key={i}
          textLines={t}
          x={l.vertices[i + 1].x}
          y={l.bottom + 24}
          anchor="middle"
        />
      ))}
      {l.points.map((p) => (
        <g key={p.key}>
          <Marker
            x={p.x}
            y={p.y}
            size="sm"
            color={colors[p.index]}
            backdrop={theme.colors.soft}
          />
          <TextLines textLines={p.text} x={p.label.x} y={p.label.y} />
        </g>
      ))}
      {l.rows.map((r, i) => (
        <g key={i}>
          <TextLines textLines={r.name} x={l.keyLeft} y={r.y} />
          <TextLines
            textLines={r.value}
            x={l.keyLeft}
            y={r.y + r.name.height + 6}
            textColor={theme.colors.muted}
          />
        </g>
      ))}
      <TextLines
        textLines={l.note}
        x={l.left - l.margin}
        y={l.noteTop}
        textColor={theme.colors.muted}
      />
    </g>
  );
}

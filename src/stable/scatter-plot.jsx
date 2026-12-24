import React from "react";
import { Surface } from "../primitives/surface.jsx";
import { Connector } from "../primitives/connector.jsx";
import { Marker } from "../primitives/marker.jsx";
import { TextLines } from "../primitives/text-lines.jsx";
import { amountFormatter } from "../text/amount-format.js";
import { evenCeil } from "../layout/coordinates.js";
import { measureLines, wrapLines } from "../text/text-blocks.js";
import { styleGeometry, styleText } from "./design-styles.js";
import { valueScale } from "../layout/value-scale.js";
import { useTheme } from "../themes/theme-context.js";
import { placePointLabels } from "../layout/point-labels.js";
import { itemColors } from "../color/palette.js";
const PLOT = Object.freeze({
  width: 360,
  height: 280,
  labelWidth: 200,
  wordCap: 420,
  reach: 8,
  keyGap: 8,
});
export function layoutScatter(
  { xAxis, yAxis, nodes },
  measureText,
  options,
  { language, xValues = [], yValues = [], details = [] } = {},
) {
  const treatment = styleGeometry(options),
    style = styleText(options),
    { padding, gap, textScale } = treatment;
  const xs = valueScale([...nodes.map((n) => n.x), ...xValues], { ticks: 5 }),
    ys = valueScale([...nodes.map((n) => n.y), ...yValues], { ticks: 5 });
  const xf = amountFormatter(xs.ticks, undefined, language),
    yf = amountFormatter(ys.ticks, undefined, language),
    px = amountFormatter(nodes.map((n) => n.x), undefined, language),
    py = amountFormatter(nodes.map((n) => n.y), undefined, language);
  const xt = xs.ticks.map((v) =>
      measureLines([xf(v)], { style: style.description, measureText }),
    ),
    yt = ys.ticks.map((v) =>
      measureLines([yf(v)], { style: style.description, measureText }),
    );
  const axisNames = [xAxis, yAxis].map((a) =>
    wrapLines(a.label + (a.unit ? ` (${a.unit})` : ""), {
      style: style.title,
      maxWidth: 320 * textScale,
      wordCap: 480 * textScale,
      measureText,
    }),
  );
  const plotWidth = Math.max(
      PLOT.width,
      xs.minimumLength(
        xt.map((t) => t.width),
        gap,
      ),
    ),
    plotHeight = Math.max(
      PLOT.height,
      ys.minimumLength(
        yt.map((t) => t.height),
        gap,
      ),
    );
  const left = padding + Math.max(...yt.map((t) => t.width)) + gap + 24,
    top = padding + axisNames[1].height + gap + 24;
  const right = left + plotWidth,
    bottom = top + plotHeight,
    keyLeft = right + gap + 32;
  const rows = nodes.map((n, i) => ({
    key: String(i + 1),
    name: wrapLines(`${i + 1}. ${n.label}`, {
      style: style.title,
      maxWidth: PLOT.labelWidth * textScale,
      wordCap: PLOT.wordCap * textScale,
      measureText,
    }),
    value: wrapLines(
      `${px(n.x)}, ${py(n.y)}${details[i] ? "; " + details[i] : ""}`,
      {
        style: style.description,
        maxWidth: PLOT.labelWidth * textScale,
        wordCap: PLOT.wordCap * textScale,
        measureText,
      },
    ),
  }));
  let keyY = padding;
  for (const row of rows) {
    row.y = keyY;
    keyY += row.name.height + PLOT.keyGap + row.value.height + gap;
  }
  const grouped = [];
  for (const [i, n] of nodes.entries()) {
    let g = grouped.find((p) => p.sourceX === n.x && p.sourceY === n.y);
    if (g) g.keys.push(i + 1);
    else
      grouped.push({
        sourceX: n.x,
        sourceY: n.y,
        x: left + xs.position(n.x) * plotWidth,
        y: bottom - ys.position(n.y) * plotHeight,
        keys: [i + 1],
        index: i,
      });
  }
  const points = placePointLabels(
    grouped.map((p) => ({
      ...p,
      key: p.keys.join(","),
      text: measureLines([p.keys.join(",")], {
        style: style.description,
        measureText,
      }),
    })),
    {
      bounds: {
        x: left - 24,
        y: top - 24,
        width: plotWidth + 48,
        height: plotHeight + 48,
      },
      reach: PLOT.reach,
      gap: 5,
    },
  );
  const width = evenCeil(
    keyLeft +
      Math.max(...rows.map((r) => Math.max(r.name.width, r.value.width))) +
      padding,
  );
  const tickTop = bottom + 24 + gap,
    axisTop = tickTop + Math.max(...xt.map((t) => t.height)) + gap;
  return {
    width,
    height: evenCeil(
      Math.max(keyY - gap, axisTop + axisNames[0].height) + padding,
    ),
    treatment,
    xScale: xs,
    yScale: ys,
    axisNames,
    rows,
    keyLeft,
    left,
    right,
    top,
    bottom,
    points,
    xt: xs.ticks.map((v, i) => ({
      x: left + xs.position(v) * plotWidth,
      text: xt[i],
    })),
    yt: ys.ticks.map((v, i) => ({
      y: bottom - ys.position(v) * plotHeight,
      text: yt[i],
    })),
    tickTop,
    axisTop,
  };
}
export function ScatterBody({ layout: l, options, children, labelBackdrop }) {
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
      <TextLines
        textLines={l.axisNames[1]}
        x={l.left}
        y={l.treatment.padding}
      />
      {l.xt.map((t, i) => (
        <g key={`x${i}`}>
          <Connector
            x1={t.x}
            y1={l.top}
            x2={t.x}
            y2={l.bottom}
            head={false}
            color={theme.colors.edge}
            lineWidth={1}
          />
          <TextLines
            textLines={t.text}
            x={t.x}
            y={l.tickTop}
            anchor="middle"
            textColor={theme.colors.muted}
          />
        </g>
      ))}
      {l.yt.map((t, i) => (
        <g key={`y${i}`}>
          <Connector
            x1={l.left}
            y1={t.y}
            x2={l.right}
            y2={t.y}
            head={false}
            color={theme.colors.edge}
            lineWidth={1}
          />
          <TextLines
            textLines={t.text}
            x={l.left - 24 - l.treatment.gap}
            y={t.y - t.text.height / 2}
            anchor="end"
            textColor={theme.colors.muted}
          />
        </g>
      ))}
      <Connector
        x1={l.left}
        y1={l.bottom}
        x2={l.right}
        y2={l.bottom}
        head={false}
      />
      <Connector
        x1={l.left}
        y1={l.top}
        x2={l.left}
        y2={l.bottom}
        head={false}
      />
      <TextLines
        textLines={l.axisNames[0]}
        x={(l.left + l.right) / 2}
        y={l.axisTop}
        anchor="middle"
      />
      {children}
      {l.points.map((p) => (
        <g key={p.key}>
          <Marker
            x={p.x}
            y={p.y}
            size="sm"
            color={colors[p.index]}
            backdrop={theme.colors.soft}
          />
          {labelBackdrop && (
            <Surface
              x={p.label.x - 2}
              y={p.label.y - 2}
              width={p.text.width + 4}
              height={p.text.height + 4}
              radius={2}
              fill={labelBackdrop}
              border={false}
              finish="flat"
            />
          )}
          <TextLines textLines={p.text} x={p.label.x} y={p.label.y} />
        </g>
      ))}
      {l.rows.map((r, i) => (
        <g key={i}>
          <TextLines textLines={r.name} x={l.keyLeft} y={r.y} />
          <TextLines
            textLines={r.value}
            x={l.keyLeft}
            y={r.y + r.name.height + PLOT.keyGap}
            textColor={theme.colors.muted}
          />
        </g>
      ))}
    </g>
  );
}

import React from "react";
import {
  englishLabels,
  Connector, Marker, TextLines, TYPE_SCALE, amountFormatter, evenCeil, layoutBeeswarm, markerExtent,
  mixHex, placePointLabels, readableInk, roundCoordinate, seriesColors, styleText, sumAmountProducts, sumAmounts, useTheme, valueScale, wrapLines,
} from "svgdiagram-ai/kit";

const SPACE = Object.freeze({ pad: 14, x: 51, span: 410, rise: 105, spread: 66, gutter: 38, keyRow: 25 });

const formatSigned = (format, value) => (value > 0 ? "+" : "") + format(value);

export function layoutPairedChange({ beforeLabel, afterLabel, unit, pairs }, measureText, options, localize = englishLabels) {
  const all = pairs.flatMap(({ before, after }) => [before, after]);
  const scale = valueScale(all, { ticks: 5 });
  const extent = sumAmounts([scale.max, -scale.min]);
  const deltas = pairs.map(({ before, after }) => sumAmounts([after, -before]));
  const display = amountFormatter([...all, ...deltas, ...scale.ticks], undefined, localize.language);
  const line = (text, style = TYPE_SCALE.small, maxWidth = 174) =>
    wrapLines(text, { measureText, style, maxWidth, wordCap: Math.max(maxWidth, 360) });
  const scaleLabels = [-1, -0.5, 0, 0.5, 1].map((factor) => {
    const value = sumAmountProducts([[extent, factor]]);
    return { value, text: line(formatSigned(display, value)) };
  });
  const labels = [line(localize("Change ({0})", [unit]), styleText(options).title), line(localize("Pair average ({0})", [unit]), TYPE_SCALE.smallStrong),
    line(localize("Change distribution"), styleText(options).title, 145), line(localize("0 = no change"), TYPE_SCALE.small)];
  const ticks = scale.ticks.map((value) => line(display(value)));
  const left = Math.max(SPACE.x, ticks[0].width / 2 + SPACE.pad, ...scaleLabels.map(({ text }) => text.width + 11));
  const plotSpan = evenCeil(Math.max(SPACE.span, scale.minimumLength(ticks.map(({ width }) => width), 13)));
  const top = Math.max(labels[0].height, labels[2].height) + 25;
  const axisY = top + SPACE.rise;
  const x = (value) => roundCoordinate(left + plotSpan * scale.position(value));
  const y = (delta) => roundCoordinate(axisY - delta / extent * SPACE.rise);
  const diamond = [
    [x(scale.min), axisY], [x((scale.min + scale.max) / 2), y(extent)],
    [x(scale.max), axisY], [x((scale.min + scale.max) / 2), y(-extent)],
  ];
  const points = pairs.map(({ before, after, label }, i) => ({
    key: String.fromCharCode(65 + i), label, before, after, delta: deltas[i],
    x: x(sumAmountProducts([[0.5, before], [0.5, after]])), y: y(deltas[i]),
  }));
  const right = left + plotSpan;
  const reach = markerExtent("sm");
  const unique = new Map();
  for (const point of points) {
    const identity = JSON.stringify([point.before, point.after]);
    if (!unique.has(identity)) unique.set(identity, { ...point, keys: [] });
    unique.get(identity).keys.push(point.key);
  }
  const dots = [...unique.values()].map((point) => ({ ...point, text: line(point.keys.join(" "), TYPE_SCALE.smallStrong, 91) }));
  const labelGutter = Math.max(...dots.map(({ text }) => text.width)) + reach + 12;
  const plotBounds = { x: left - 3, y: top - 6, width: plotSpan + labelGutter + 3, height: 2 * SPACE.rise + 12 };
  const withKeys = placePointLabels(dots,
    { bounds: plotBounds, reach, gap: 3, round: true, leader: 12, avoid: [{ first: diamond[0], last: diamond[2] }] });
  const swarms = layoutBeeswarm({ points: points.map((point) => ({ id: point.key, position: point.y, radius: reach })), gap: 2 });
  const spreadWidth = Math.max(SPACE.spread, 2 * Math.max(swarms.above, swarms.below) + 12, labels[2].width + 12, labels[3].width + 12);
  const swarmBoundary = right + Math.max(SPACE.gutter, labelGutter + 7, ticks.at(-1).width / 2 + 10);
  const swarmMiddle = swarmBoundary + spreadWidth / 2;
  const bands = scale.ticks.slice(1, -1).map((tick) => {
    const a = x((tick + scale.min) / 2), b = x((tick + scale.max) / 2);
    const low = y(sumAmounts([scale.min, -tick])), high = y(sumAmounts([scale.max, -tick]));
    return [[[a, low], [b, high]], [[a, axisY * 2 - low], [b, axisY * 2 - high]]];
  }).flat();
  const keyStart = swarmBoundary + spreadWidth + SPACE.gutter;
  const headers = [localize("Record"), beforeLabel, afterLabel, localize("Change")].map((text) => line(text, TYPE_SCALE.smallStrong, 105));
  const rows = points.map(({ key, label, before, after }, i) => [
    line(key + "  " + label, TYPE_SCALE.smallStrong, 126), line(display(before)), line(display(after)), line(formatSigned(display, deltas[i]), TYPE_SCALE.smallStrong),
  ]);
  const sizes = headers.map(({ width }, i) => Math.max(width, ...rows.map((row) => row[i].width)));
  const columnX = sizes.map((width, i) => keyStart + sizes.slice(0, i).reduce((total, size) => total + size + 16, 0) + (i ? width : 0));
  const rowPitch = Math.max(SPACE.keyRow, ...rows.flat().map(({ height }) => height + 6));
  const bottom = top + 2 * SPACE.rise;
  const headerY = top - 10;
  const rowY = headerY + Math.max(...headers.map(({ height }) => height)) + 11;
  const averageY = bottom + 16 + Math.max(...ticks.map(({ height }) => height)) + 7;
  return {
    left, right, top, bottom, axisY, diamond, withKeys, dots, swarmMiddle, swarmBoundary, spreadWidth,
    swarms: swarms.points.map(({ position, offset }, i) => ({ y: position, x: swarmMiddle + offset, delta: deltas[i] })),
    tickLabels: scaleLabels.map(({ value, text }) => ({ y: y(value), text })),
    domain: scale.ticks.map((value, i) => ({ x: x(value), text: ticks[i] })),
    bands, labels, headers, rows, columnX, headerY, rowY, rowPitch, averageY,
    width: evenCeil(columnX.at(-1) + SPACE.pad),
    height: evenCeil(Math.max(averageY + labels[1].height + SPACE.pad, rowY + rows.length * rowPitch + SPACE.pad)),
  };
}

export function PairedChangeBody({ layout }) {
  const theme = useTheme();
  const { colors } = theme;
  const { left, right, top, bottom, axisY, diamond, withKeys, dots, swarmMiddle, swarmBoundary, spreadWidth,
    swarms, tickLabels, domain, bands, labels, headers, rows, columnX, headerY, rowY, rowPitch, averageY } = layout;
  const [increase, decrease] = seriesColors(2, { palette: colors.palette, theme });
  const tints = [increase, decrease].map((color) => mixHex(color, colors.surface, 0.91));
  const backgrounds = [theme.grounds[0].background, colors.surface, ...tints];
  const [increaseInk, decreaseInk] = [increase, decrease].map((color) => (
    backgrounds.reduce((ink, fill) => readableInk(ink, colors.contrast, fill, 3), color)
  ));
  const colorAt = (delta) => delta > 0 ? increaseInk : delta < 0 ? decreaseInk : colors.strong;
  const triangle = (indices) => indices.map((i) => diamond[i].join(",")).join(" ");
  return <g>
    <TextLines x={left} y={7} textLines={labels[0]} textColor={colors.strong} />
    <TextLines x={swarmMiddle} y={7} anchor="middle" textLines={labels[2]} textColor={colors.strong} />
    <polygon points={triangle([0, 1, 2])} fill={tints[0]} />
    <polygon points={triangle([0, 3, 2])} fill={tints[1]} />
    <polygon points={triangle([0, 1, 2, 3])} fill="none" stroke={colors.line} />
    {bands.map(([[x1, y1], [x2, y2]], i) => <Connector key={i} x1={x1} y1={y1} x2={x2} y2={y2} lineWidth={1} lineOpacity={0.58} />)}
    {tickLabels.map(({ y, text }, i) => <g key={i}>
      <TextLines x={left - 8} y={y - text.height / 2} anchor="end" textLines={text} textColor={colors.muted} />
      {y !== axisY && <Connector x1={swarmBoundary} x2={swarmBoundary + spreadWidth} y1={y} y2={y} lineWidth={1} lineOpacity={0.57} />}
    </g>)}
    <Connector x1={left} x2={swarmBoundary + spreadWidth} y1={axisY} y2={axisY} color={colors.muted} lineWidth={1} dash="dashed" />
    <Connector x1={swarmMiddle} x2={swarmMiddle} y1={top} y2={bottom} lineWidth={1} lineOpacity={0.62} />
    {withKeys.map(({ key, text, label, leader }) => <g key={key}>
      {leader && <Connector x1={leader.first[0]} y1={leader.first[1]} x2={leader.last[0]} y2={leader.last[1]} lineWidth={1} />}
      <TextLines x={label.x} y={label.y} textLines={text} textColor={colors.strong} />
    </g>)}
    {dots.map(({ key, x, y, delta }) => <Marker key={key} x={x} y={y} size="sm" color={colorAt(delta)} />)}
    {swarms.map(({ x, y, delta }, i) => <Marker key={i} x={x} y={y} size="sm" color={colorAt(delta)} />)}
    {domain.map(({ x, text }, i) => <g key={i}>
      <Connector x1={x} x2={x} y1={bottom + 8} y2={bottom + 13} lineWidth={1} />
      <TextLines x={x} y={bottom + 16} anchor="middle" textLines={text} textColor={colors.muted} />
    </g>)}
    <TextLines x={(left + right) / 2} y={averageY} anchor="middle" textLines={labels[1]} textColor={colors.strong} />
    <TextLines x={swarmMiddle} y={bottom + 16} anchor="middle" textLines={labels[3]} textColor={colors.muted} />
    {headers.map((text, i) => <TextLines key={i} x={columnX[i]} y={headerY} anchor={i ? "end" : "start"} textLines={text} textColor={colors.muted} />)}
    {rows.map((row, i) => {
      const y = rowY + i * rowPitch;
      return <g key={i}>
        <Connector x1={columnX[0]} x2={columnX.at(-1)} y1={y - 5} y2={y - 5} lineWidth={1} />
        {row.map((text, j) => <TextLines key={j} x={columnX[j]} y={y} anchor={j ? "end" : "start"} textLines={text} textColor={j === 3 ? colors.strong : colors.body} />)}
      </g>;
    })}
  </g>;
}

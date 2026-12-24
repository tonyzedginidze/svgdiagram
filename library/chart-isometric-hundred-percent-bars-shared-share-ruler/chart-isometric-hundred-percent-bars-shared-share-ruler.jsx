import React from "react";
import {
  englishLabels,
  Connector,
  DESIGN_STYLE_OPTIONS,
  LegendItem,
  PlotAnnotation,
  SolidShadow,
  StyleSolid,
  Surface,
  TYPE_SCALE,
  TextFitError,
  TextLines,
  amountFormatter,
  boxFaces,
  castShadow,
  contactShadow,
  evenCeil,
  flowRows,
  isometricPaintOrder,
  isometricProjection,
  measureLegendItem,
  mixHex,
  plotAnnotationCorners,
  roundCoordinate,
  seriesColors,
  shadowFootprint,
  styleGeometry,
  sumAmounts,
  uprightFaceTransform,
  useTheme,
  valuePosition,
  wrapLines,
  styleText,
} from "svgdiagram-ai/kit";

// All bars share a length, depth and thickness. Only exact cumulative share boundaries move.
const BAR = Object.freeze({ length: 390, depth: 34, height: 24, lane: 110, inset: 6 });
// The floor contains the complete casts and exposes a readable share ruler on its front face.
const FLOOR = Object.freeze({ thickness: 30, margin: 12, front: 18 });
// Names sit before the zero end; compact fallback captions sit beyond the last bar's end.
const LABEL = Object.freeze({ width: 108, gap: 14, ledgerWidth: 228, legendGap: 22 });
const UNIT = Object.freeze({ unitX: 1, unitY: 1 / Math.sqrt(3), unitZ: 1 });
const TICKS = Object.freeze([0, 25, 50, 75, 100]);
const FIXED = Object.freeze(Object.fromEntries(
  Object.entries(DESIGN_STYLE_OPTIONS).map(([name, specification]) => [name, specification.default]),
));

function footprint({ at: [u, v], size: [du, dv] }) {
  return [[u, v], [u + du, v], [u + du, v + dv], [u, v + dv]];
}

function facePoints(faces) {
  return [faces.top, faces.left, faces.right].flat();
}

function annotation(text, x, y) {
  return { text, x, y, width: text.width, height: text.height };
}

export function layoutHundredPercentBars({ categories, series }, measureText, options, localize = englishLabels) {
  const textStyle = styleText(options);
  const format = amountFormatter(series.flatMap(entry => entry.values), { suffix: "%" }, localize.language);
  const wrap = (value, style, maxWidth) => wrapLines(value, { style, maxWidth, wordCap: Infinity, measureText });
  const names = categories.map(name => wrap(name, textStyle.title, LABEL.width));
  const values = categories.map((_, category) => series.map(entry => wrap(format(entry.values[category]), TYPE_SCALE.smallStrong, 180)));
  const keys = series.map((entry, index) => measureLegendItem(
    { label: `${String.fromCharCode(65 + index)} · ${entry.name}` },
    { size: "sm", shape: "bar", maxWidth: 170, wordCap: Infinity, measureText, style: { title: TYPE_SCALE.body, description: TYPE_SCALE.small, gap: 0 } },
  ));
  const ticks = TICKS.map(value => wrap(localize.decimal(`${value}%`), TYPE_SCALE.small, 80));
  const bars = categories.map((_, category) => {
    const amounts = series.map(entry => entry.values[category]);
    const segments = amounts.map((amount, index) => {
      const start = index === 0 ? 0 : sumAmounts(amounts.slice(0, index));
      const end = sumAmounts(amounts.slice(0, index + 1));
      const from = valuePosition(start, 0, 100) * BAR.length;
      const to = valuePosition(end, 0, 100) * BAR.length;
      return { index, category, amount, from, to, at: [from, 0, 0], size: [to - from, BAR.depth, BAR.height], value: values[category][index] };
    });
    const fallback = segments.some(segment => segment.amount === 0 || segment.size[0] < segment.value.width + BAR.inset * 2);
    const ledger = fallback
      ? wrap(amounts.map((amount, index) => `${String.fromCharCode(65 + index)} ${format(amount)}`).join(" · "), TYPE_SCALE.smallStrong, LABEL.ledgerWidth)
      : null;
    return { category, segments, fallback, ledger };
  });
  const lane = evenCeil(Math.max(
    BAR.lane,
    ...names.map(name => (name.height + LABEL.gap * 2) * Math.sqrt(3)),
    ...bars.filter(bar => bar.ledger).map(bar => (bar.ledger.height + LABEL.gap * 2) * Math.sqrt(3)),
  ));
  bars.forEach(bar => bar.segments.forEach(segment => { segment.at[1] = bar.category * lane; }));
  const solids = bars.flatMap(bar => bar.segments.filter(segment => segment.amount > 0));
  const draft = isometricProjection({ x: 0, y: 0, ...UNIT });
  solids.forEach(segment => {
    const faces = boxFaces(draft, segment.at, segment.size);
    if (faces.top[0][0] === faces.top[1][0]) {
      throw new TextFitError(`series[${segment.index}] contains a positive share whose projected length collapses; supplied value ${segment.amount}% is preserved`);
    }
  });
  const standing = solids.flatMap(footprint);
  const shadows = solids.flatMap(segment => shadowFootprint(draft, footprint(segment), BAR.height));
  const floorBack = Math.min(...standing.map(point => point[1]), ...shadows.map(point => point[1])) - FLOOR.margin;
  const floorFront = (bars.length - 1) * lane + BAR.depth + FLOOR.front;
  const rulerMargin = Math.max(FLOOR.margin, ...ticks.map(tick => tick.width / 2 + 4));
  const floorLeft = -rulerMargin;
  const floorRight = BAR.length + rulerMargin;
  const floorWidth = floorRight - floorLeft;
  const floorDepth = floorFront - floorBack;
  const ledgerX = BAR.length - floorBack + LABEL.gap;

  const place = (offset) => {
    const project = isometricProjection({ ...offset, ...UNIT });
    const placedBars = bars.map(bar => {
      const [startX, startY] = project([0, bar.category * lane + BAR.depth / 2, BAR.height / 2]);
      const [, endY] = project([BAR.length, bar.category * lane + BAR.depth / 2, BAR.height / 2]);
      const [endX] = project([BAR.length, bar.category * lane, 0]);
      return {
        ...bar,
        name: annotation(names[bar.category], startX - BAR.depth / 2 - LABEL.gap - names[bar.category].width, startY - names[bar.category].height / 2),
        ledger: bar.ledger && annotation(bar.ledger, ledgerX + offset.x, endY - bar.ledger.height / 2),
        end: [endX, endY],
      };
    });
    const placedSolids = isometricPaintOrder(solids).map(segment => ({
      ...segment,
      faces: boxFaces(project, segment.at, segment.size),
      front: uprightFaceTransform(project, [segment.at[0], segment.at[1] + BAR.depth, BAR.height], [1, 0]),
    }));
    const barFootprints = bars.map(bar => [[0, bar.category * lane], [BAR.length, bar.category * lane], [BAR.length, bar.category * lane + BAR.depth], [0, bar.category * lane + BAR.depth]]);
    return {
      bars: placedBars,
      solids: placedSolids,
      shadows: barFootprints.flatMap(points => [
        { kind: "cast", points: castShadow(project, points, 0, BAR.height) },
        { kind: "contact", points: contactShadow(project, points, 0, 1) },
      ]),
      floor: boxFaces(project, [floorLeft, floorBack, -FLOOR.thickness], [floorWidth, floorDepth, FLOOR.thickness]),
      ruler: {
        transform: uprightFaceTransform(project, [0, floorFront, 0], [1, 0]),
        ticks: TICKS.map((value, index) => ({ x: valuePosition(value, 0, 100) * BAR.length, text: ticks[index] })),
      },
      guides: TICKS.map(value => ({
        value,
        from: project([valuePosition(value, 0, 100) * BAR.length, floorBack, 0]),
        to: project([valuePosition(value, 0, 100) * BAR.length, floorFront, 0]),
      })),
    };
  };

  const initial = place({ x: 0, y: 0 });
  const points = [
    ...facePoints(initial.floor),
    ...initial.solids.flatMap(segment => facePoints(segment.faces)),
    ...initial.shadows.flatMap(shadow => shadow.points),
    ...initial.bars.flatMap(bar => [bar.name, bar.ledger].filter(Boolean).flatMap(plotAnnotationCorners)),
  ];
  const minX = Math.min(...points.map(point => point[0]));
  const maxX = Math.max(...points.map(point => point[0]));
  const minY = Math.min(...points.map(point => point[1]));
  const maxY = Math.max(...points.map(point => point[1]));
  const legend = flowRows(keys, { maxWidth: maxX - minX, gap: LABEL.legendGap, rowHeight: Math.max(...keys.map(key => key.height)) });
  const width = evenCeil(Math.max(maxX - minX, legend.width) + 24);
  const legendY = evenCeil(maxY - minY + 12 + LABEL.gap);
  return {
    ...place({ x: roundCoordinate(12 - minX), y: roundCoordinate(12 - minY) }),
    width,
    height: evenCeil(legendY + legend.height + 12),
    legend,
    legendY,
    componentCount: series.length,
  };
}

function SegmentValue({ segment }) {
  return <g transform={segment.front}>
    <TextLines textLines={segment.value} x={segment.size[0] / 2} y={(BAR.height - segment.value.height) / 2} anchor="middle" />
  </g>;
}

function Ruler({ ruler }) {
  return <g transform={ruler.transform}>
    <Connector x1={0} y1={0} x2={BAR.length} y2={0} />
    {ruler.ticks.map((tick, index) => <g key={index}>
      <Connector x1={tick.x} y1={0} x2={tick.x} y2={4} />
      <TextLines textLines={tick.text} x={tick.x} y={8} anchor="middle" />
    </g>)}
  </g>;
}

function AnnotatedText({ entry }) {
  return <PlotAnnotation x={entry.x} y={entry.y} width={entry.width} height={entry.height}>
    <TextLines textLines={entry.text} x={entry.x} y={entry.y} />
  </PlotAnnotation>;
}

export function HundredPercentBarsBody({ layout, options }) {
  const theme = useTheme();
  const colors = seriesColors(layout.componentCount, { palette: options.palette || theme.colors.palette, theme })
    .map(color => mixHex(color, theme.colors.surface, 0.4));
  const treatment = styleGeometry({ ...FIXED, cardFill: "solid", borderWeight: "none", shadow: "none" });
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={theme.colors.soft} border={false} finish="flat" lift={false} />
    <StyleSolid faces={layout.floor} color={theme.colors.edge} treatment={treatment} labels={{ left: <Ruler ruler={layout.ruler} /> }} />
    {layout.guides.map(guide => <Connector
      key={guide.value}
      x1={guide.from[0]}
      y1={guide.from[1]}
      x2={guide.to[0]}
      y2={guide.to[1]}
      lineOpacity={guide.value === 0 || guide.value === 100 ? 1 : 0.5}
    />)}
    {layout.shadows.map((shadow, index) => <SolidShadow key={index} kind={shadow.kind} points={shadow.points} />)}
    {layout.solids.map((segment, index) => <StyleSolid
      key={index}
      faces={segment.faces}
      color={colors[segment.index]}
      treatment={treatment}
      labels={layout.bars[segment.category].fallback ? {} : { left: <SegmentValue segment={segment} /> }}
    />)}
    {layout.bars.map(bar => <g key={bar.category}>
      <AnnotatedText entry={bar.name} />
      {bar.ledger && <g>
        <Connector x1={bar.end[0] + 6} y1={bar.end[1]} x2={bar.ledger.x - 6} y2={bar.end[1]} />
        <AnnotatedText entry={bar.ledger} />
      </g>}
    </g>)}
    {layout.legend.lines.flatMap((line, row) => line.items.map(({ item, x }, index) => <LegendItem
      key={`${row}-${index}`}
      legendItem={item}
      x={(layout.width - layout.legend.width) / 2 + x}
      y={layout.legendY + line.y}
      color={colors[layout.legend.lines.slice(0, row).reduce((count, previous) => count + previous.items.length, 0) + index]}
    />))}
  </g>;
}

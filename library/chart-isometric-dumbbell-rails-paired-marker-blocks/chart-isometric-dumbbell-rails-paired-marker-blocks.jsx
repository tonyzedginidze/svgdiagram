import React from "react";
import {
  englishLabels,
  Connector,
  LegendItem,
  StyleSolid,
  TYPE_SCALE,
  TextFitError,
  TextLines,
  amountFormatter,
  evenCeil,
  frontFacingFootprint,
  intersectParts,
  isometricProjection,
  measureLegendItem,
  mixHex,
  prismFaces,
  roundCoordinate,
  styleGeometry,
  useTheme,
  valueScale,
  visibleParts,
  wrapLines,
  styleText,
  PlotAnnotation,
} from "svgdiagram-ai/kit";

const MARK = Object.freeze({ minimumWidth: 40, depth: 12, height: 44, gap: 8, inset: 8 });
const RAIL = Object.freeze({ length: 420, maximumLength: 700, depth: 8, height: 14, pitch: 76 });
const SPACE = Object.freeze({ margin: 20, nameWidth: 132, nameGap: 28, keyGap: 18, axisGap: 24, tickGap: 8 });
const TREATMENT = Object.freeze({ cardFill: "solid", borderWeight: "none", shadow: "none", spacing: "compact", cardShape: "square" });
const rectangle = (x, y, width, height) => [[x, y], [x + width, y], [x + width, y + height], [x, y + height]];
const facesPoints = ({ top, sides }) => [top, ...sides.map(({ points }) => points)].flat();

// The front edge is horizontal; the nonquantitative depth recedes behind it along the same isometric floor axis.
const floorPoint = (along, depth) => [along / 2, -along / 2 + depth];

export function layoutDumbbellRails(parameters, measureText, options, localize = englishLabels) {
  const textStyle = styleText(options);
  const values = parameters.changes.flatMap(({ before, after }) => [before, after]);
  const scale = valueScale(values.every((value) => value === 0) ? [0, 1] : [0, ...values], { ticks: 6 });
  const format = amountFormatter([...values, ...scale.ticks], undefined, localize.language);
  const wrap = (text, style, maxWidth) => wrapLines(text, { style, maxWidth, wordCap: Infinity, measureText });
  const names = parameters.changes.map(({ aspect }) => wrap(aspect, textStyle.title, SPACE.nameWidth));
  const amounts = parameters.changes.map(({ before, after }) => [before, after].map((value) => wrap(format(value), textStyle.title, 160)));
  const ticks = scale.ticks.map((value) => wrap(format(value), TYPE_SCALE.small, 160));
  const markerHeight = evenCeil(Math.max(MARK.height, ...amounts.flat().map(({ height }) => (height + 4) * 2)));
  const markerWidth = evenCeil(Math.max(MARK.minimumWidth, ...amounts.flat().map(({ width }) => width + 2 * MARK.inset)));
  const distinctLengths = parameters.changes.filter(({ before, after }) => before !== after).map(({ before, after }) => {
    const distance = Math.abs(scale.position(before) - scale.position(after));
    return (markerWidth + MARK.depth + MARK.gap) / distance;
  });
  const length = evenCeil(Math.max(RAIL.length, scale.minimumLength(ticks.map(({ width }) => width), 16), ...distinctLengths));
  if (!Number.isFinite(length) || length > RAIL.maximumLength) throw new TextFitError("Distinct endpoint blocks and complete values cannot fit compactly on one truthful common scale");
  const position = (value) => roundCoordinate(scale.position(value) * length);
  if (parameters.changes.some(({ before, after }) => before !== after && Math.abs(position(before) - position(after)) < markerWidth + MARK.depth + MARK.gap - 0.01)) {
    throw new TextFitError("Distinct supplied values collapse below the actual endpoint and depth envelopes");
  }
  if (amounts.flat().some(({ height }) => height + 4 > markerHeight / 2)) throw new TextFitError("Complete endpoint amounts must fit an equality marker's two owned halves");
  const key = [parameters.beforeLabel, parameters.afterLabel].map((label) => measureLegendItem({ label }, {
    size: "sm", shape: "bar", maxWidth: 150, wordCap: Infinity, measureText,
    style: { title: TYPE_SCALE.body, description: TYPE_SCALE.small, gap: 0 },
  }));
  const keyWidth = key.reduce((sum, item) => sum + item.width, 0) + 24;
  const keyHeight = Math.max(...key.map(({ height }) => height));
  const nameWidth = Math.max(...names.map(({ width }) => width));
  const plotX = evenCeil(SPACE.margin + nameWidth + SPACE.nameGap + markerWidth / 2);
  const pitch = evenCeil(Math.max(RAIL.pitch, markerHeight + 24, ...names.map(({ height }) => height + 24)));
  const firstY = evenCeil(SPACE.margin + keyHeight + SPACE.keyGap + markerHeight / 2 + MARK.depth / Math.sqrt(3));
  const rows = parameters.changes.map((change, index) => {
    const y = firstY + index * pitch;
    const project = isometricProjection({ x: plotX, y: y + markerHeight / 2, unitX: 1, unitZ: 1 });
    const before = position(change.before);
    const after = position(change.after);
    const equal = change.before === change.after;
    const posts = equal
      ? [0, 1].map((state) => ({ state, center: before, z: state * markerHeight / 2, height: markerHeight / 2 }))
      : [before, after].map((center, state) => ({ state, center, z: 0, height: markerHeight }));
    const blocks = posts.toSorted((a, b) => a.center - b.center || a.z - b.z).map((post) => {
      const faces = prismFaces(project, frontFacingFootprint(post.center - markerWidth / 2, post.center + markerWidth / 2, MARK.depth), post.z, post.height);
      const label = amounts[index][post.state];
      const center = project([...floorPoint(post.center, 0), post.z + post.height / 2]);
      const rectanglePoints = rectangle(center[0] - label.width / 2, center[1] - label.height / 2, label.width, label.height);
      const front = faces.sides.find(({ facing }) => facing === "left").points;
      if (visibleParts(rectanglePoints, [front]).length) throw new TextFitError("The complete direct amount must fit its exposed endpoint front face");
      return { ...post, faces, front, label: { text: label, x: center[0], y: center[1] - label.height / 2, rectangle: rectanglePoints } };
    });
    for (const [blockIndex, block] of blocks.entries()) {
      for (const other of blocks.slice(blockIndex + 1)) {
        if ([other.faces.top, ...other.faces.sides.map(({ points }) => points)].some((face) => intersectParts(block.label.rectangle, face).length)) {
          throw new TextFitError("An endpoint roof or side hides another complete direct value");
        }
      }
    }
    const low = Math.min(before, after) + markerWidth / 2;
    const high = Math.max(before, after) - markerWidth / 2;
    return {
      aspect: change.aspect,
      before,
      after,
      equal,
      y,
      datums: [[plotX + before, y], [plotX + after, y]],
      blocks,
      beam: equal ? null : prismFaces(project, frontFacingFootprint(low, high, RAIL.depth), (markerHeight - RAIL.height) / 2, RAIL.height),
      name: { text: names[index], x: SPACE.margin, y: y - names[index].height / 2 },
    };
  });
  const axisY = rows.at(-1).y + markerHeight / 2 + SPACE.axisGap;
  const axisLabel = wrap([parameters.axis.label, parameters.axis.unit].filter(Boolean).join(" · "), TYPE_SCALE.smallStrong, 300);
  const tickY = axisY + SPACE.tickGap;
  const axisLabelY = tickY + Math.max(...ticks.map(({ height }) => height)) + 10;
  const endpoints = rows.flatMap(({ blocks, beam }) => [...blocks.flatMap(({ faces }) => facesPoints(faces)), ...(beam ? facesPoints(beam) : [])]);
  const farthestX = Math.max(plotX + length + ticks.at(-1).width / 2, ...endpoints.map(([x]) => x));
  const width = evenCeil(Math.max(farthestX + SPACE.margin, plotX + keyWidth + SPACE.margin));
  const height = evenCeil(axisLabelY + axisLabel.height + SPACE.margin);
  if (width > 1000 || height > 500) throw new TextFitError("Complete endpoint values and category names exceed a compact shared-scale assembly");
  return {
    rows, scale, length, markerWidth, markerDepth: MARK.depth, markerHeight: markerHeight, plotX, firstY, axisY,
    ticks: scale.ticks.map((value, index) => ({ value, x: plotX + position(value), text: ticks[index] })),
    tickY, axisLabel, axisLabelY, key, keyY: SPACE.margin,
    width, height,
  };
}

export function DumbbellRailsBody({ layout, options }) {
  const theme = useTheme();
  const colors = (options.accents ?? theme.colors.palette.slice(0, 2)).map((color) => mixHex(color, theme.colors.surface, 0.3));
  const treatment = styleGeometry(TREATMENT);
  let keyX = layout.plotX;
  return <g>
    {layout.ticks.map((tick) => (
      <Connector key={tick.value} x1={tick.x} y1={layout.firstY - layout.markerHeight / 2 - 4} x2={tick.x} y2={layout.axisY} lineOpacity={0.45} lineWidth={1} />
    ))}
    {layout.rows.map((row) => <g key={row.aspect}>
      {row.beam && <StyleSolid faces={row.beam} color={mixHex(theme.colors.muted, theme.colors.surface, 0.5)} treatment={treatment} />}
      {row.blocks.map((block) => (
        <StyleSolid
          key={block.state}
          faces={block.faces}
          color={colors[block.state]}
          treatment={treatment}
          labels={{ left: <TextLines textLines={block.label.text} x={block.label.x} y={block.label.y} anchor="middle" /> }}
        />
      ))}
      <PlotAnnotation x={row.name.x} y={row.name.y} width={row.name.text.width} height={row.name.text.height}><TextLines textLines={row.name.text} x={row.name.x} y={row.name.y} /></PlotAnnotation>
    </g>)}
    <Connector x1={layout.plotX} y1={layout.axisY} x2={layout.plotX + layout.length} y2={layout.axisY} lineWidth={1} />
    {layout.ticks.map((tick) => <g key={tick.value}>
      <Connector x1={tick.x} y1={layout.axisY} x2={tick.x} y2={layout.axisY + 4} lineWidth={1} />
      <PlotAnnotation x={(tick.x) - tick.text.width / 2} y={layout.tickY} width={tick.text.width} height={tick.text.height}><TextLines textLines={tick.text} x={tick.x} y={layout.tickY} anchor="middle" /></PlotAnnotation>
    </g>)}
    {layout.key.map((item, index) => {
      const x = keyX;
      keyX += item.width + 24;
      return <PlotAnnotation key={index} x={x} y={layout.keyY} width={item.width} height={item.height}>
        <LegendItem legendItem={item} x={x} y={layout.keyY} color={colors[index]} />
      </PlotAnnotation>;
    })}
    <PlotAnnotation x={(layout.plotX + layout.length / 2) - layout.axisLabel.width / 2} y={layout.axisLabelY} width={layout.axisLabel.width} height={layout.axisLabel.height}><TextLines textLines={layout.axisLabel} x={layout.plotX + layout.length / 2} y={layout.axisLabelY} anchor="middle" /></PlotAnnotation>
  </g>;
}

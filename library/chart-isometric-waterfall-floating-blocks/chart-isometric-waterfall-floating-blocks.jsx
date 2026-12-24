import React from "react";
import {
  englishLabels,
  amountFormatter,
  boxFaces,
  contactShadow,
  diagonalFloor,
  diagonalFloorPoint,
  evenCeil,
  isometricProjection,
  mixHex,
  prismFaces,
  roundCoordinate,
  seriesColors,
  shadowFootprint,
  SolidShadow,
  styleGeometry,
  StyleSolid,
  styleText,
  sumAmounts,
  TextLines,
  useTheme,
  valuePosition,
  wrapLines,
} from "svgdiagram-ai/kit";

// Blocks stand corner-on in one row across the page on the floor's diagonal, so every floor point sits at one page
// height and a block's page height reads as its amount. Footprints are unit squares; only height encodes amounts.
const BLOCK = Object.freeze({ minHalfWidth: 26, plotHeight: 190, valueGap: 6, labelInset: 10, pastel: 0.42, contactSpread: 0.06 });
// The diagonal step between neighboring blocks, in half-widths: the ledge that carries a running level spans it.
const GAP = 0.7;
// A ledge is a thin plate along the row whose top is exactly a running level, its half-width across the row.
const LEDGE = Object.freeze({ thickness: 4, halfWidth: 0.22 });
// The floor's room behind the cast shadows, in front of and beside the blocks and names (in half-widths), and the
// padding of the step names on its front face.
const FLOOR = Object.freeze({ margin: { back: 0.3, front: 0.7, side: 0.3 }, labelPadding: 8 });
// How long a label may run before wrapping and how far one long word may widen it.
const LABEL = Object.freeze({ maxWidth: 92, wordCap: 150 });
const MARGIN = 2;


// Each running total from the opening value and all original changes up to it, never from a rounded earlier total.
export function runningLevels({ value, changes }) {
  return changes.map((_, index) => sumAmounts([value, ...changes.slice(0, index + 1).map((change) => change.value)]));
}

function waterfallBars(chart) {
  const levels = runningLevels(chart), closing = levels.at(-1);
  return [
    { label: chart.beforeLabel, value: chart.value, start: 0, end: chart.value, kind: "total" },
    ...chart.changes.map((change, index) => ({
      label: change.label,
      value: change.value,
      start: index ? levels[index - 1] : chart.value,
      end: levels[index],
      kind: change.value < 0 ? "decrease" : "increase",
    })),
    { label: chart.afterLabel, value: closing, start: 0, end: closing, kind: "total" },
  ];
}

export function layoutFloatingWaterfall(chart, measureText, options, localize = englishLabels) {
  const text = styleText(options), geometry = styleGeometry(options);
  const bars = waterfallBars(chart);
  const format = amountFormatter(bars.map((bar) => bar.value), chart, localize.language);
  const wrap = (content, style) => wrapLines(content, { style, maxWidth: LABEL.maxWidth * geometry.textScale, wordCap: LABEL.wordCap * geometry.textScale, measureText });
  const values = bars.map((bar) => wrap(`${bar.kind === "increase" && bar.value > 0 ? "+" : ""}${format(bar.value)}`, text.title));
  const names = bars.map((bar) => wrap(bar.label, text.description));
  // A value above a block and a name below it each have one block pitch.
  const widest = Math.max(...[...values, ...names].map((lines) => lines.width + BLOCK.labelInset));
  const halfWidth = evenCeil(Math.max(BLOCK.minHalfWidth, widest / (2 + GAP)));
  const highest = Math.max(...bars.map((bar) => bar.end));
  const level = (amount) => roundCoordinate(valuePosition(amount, 0, highest) * BLOCK.plotHeight);
  const nameHeight = Math.max(...names.map((name) => name.height));
  const floorHeight = evenCeil(nameHeight + FLOOR.labelPadding * 2);
  const centers = bars.map((_, index) => index * (2 + GAP));
  const unit = { unitX: halfWidth, unitY: halfWidth / Math.sqrt(3), unitZ: 1 };
  const floorProjection = isometricProjection({ x: 0, y: 0, ...unit });
  const blocks = bars.map((bar, index) => {
    const low = level(Math.min(bar.start, bar.end)), high = level(Math.max(bar.start, bar.end));
    const [u, v] = diagonalFloorPoint([centers[index], 0]);
    const footprint = [[u, v], [u + 1, v], [u + 1, v + 1], [u, v + 1]];
    const reach = names[index].width / 2 / halfWidth;
    return {
      ...bar,
      at: [u, v, low],
      size: [1, 1, high - low],
      center: centers[index],
      footprint,
      // A block standing on the floor casts its shadow away from the light; a floating one marks the floor under it.
      shadow: low === 0 ? shadowFootprint(floorProjection, footprint, high) : footprint,
      nameEnds: [diagonalFloorPoint([centers[index] - reach, 2]), diagonalFloorPoint([centers[index] + reach, 2])],
    };
  });
  const floorOutline = diagonalFloor(blocks.flatMap((block) => [...block.footprint, ...block.nameEnds]), blocks.flatMap((block) => block.shadow), FLOOR.margin);
  // Each ledge runs from one block's right faces to the next block's left faces, tucked into both corners.
  const ledges = blocks.slice(0, -1).flatMap((block, index) => {
    const top = level(block.end), bottom = Math.max(0, top - LEDGE.thickness), w = LEDGE.halfWidth;
    if (top === bottom) return [];
    const from = block.center + 1, to = blocks[index + 1].center - 1;
    const outline = [[from, 1], [from - w, 1 - w], [to + w, 1 - w], [to, 1], [to + w, 1 + w], [from - w, 1 + w]].map(diagonalFloorPoint);
    return [{ outline, bottom, thickness: top - bottom }];
  });

  const place = (project) => {
    const floor = prismFaces(project, floorOutline, -floorHeight, floorHeight);
    const frontY = Math.max(...floor.top.map(([, y]) => y));
    return {
      floor,
      blocks: blocks.map((block) => ({ kind: block.kind, faces: boxFaces(project, block.at, block.size), flat: block.size[2] === 0 })),
      shadows: blocks.filter((block) => block.size[2] > 0).map((block) => ({
        cast: block.shadow.map(([u, v]) => project([u, v, 0])),
        contact: block.at[2] === 0 && contactShadow(project, block.footprint, 0, BLOCK.contactSpread),
      })),
      ledges: ledges.map((ledge) => prismFaces(project, ledge.outline, ledge.bottom, ledge.thickness)),
      labels: blocks.map((block, index) => {
        const top = block.at[2] + block.size[2];
        const [x, apex] = project([block.at[0], block.at[1], top]);
        return {
          x,
          value: values[index],
          valueY: roundCoordinate(apex - BLOCK.valueGap - values[index].height),
          name: names[index],
          nameY: roundCoordinate(frontY + (floorHeight - names[index].height) / 2),
        };
      }),
    };
  };

  const draft = place(isometricProjection({ x: 0, y: 0, ...unit }));
  const points = [
    ...draft.floor.top,
    ...draft.floor.sides.flatMap((side) => side.points),
    ...draft.blocks.flatMap((block) => Object.values(block.faces).flat()),
    ...draft.labels.flatMap((label) => [[label.x - label.value.width / 2, label.valueY], [label.x + label.value.width / 2, label.valueY]]),
  ];
  const minX = Math.min(...points.map(([x]) => x)), minY = Math.min(...points.map(([, y]) => y));
  const maxX = Math.max(...points.map(([x]) => x)), maxY = Math.max(...points.map(([, y]) => y));
  return {
    width: evenCeil(maxX - minX + MARGIN * 2),
    height: evenCeil(maxY - minY + MARGIN * 2),
    ...place(isometricProjection({ x: MARGIN - minX, y: MARGIN - minY, ...unit })),
  };
}

export function FloatingWaterfallBody({ layout, options }) {
  const theme = useTheme();
  const [total, increase, decrease] = seriesColors(3, { palette: options.palette || theme.colors.palette, theme })
    .map((color) => mixHex(color, theme.colors.surface, BLOCK.pastel));
  const colors = { total, increase, decrease };
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const names = <g>{layout.labels.map((label, index) => <TextLines key={index} textLines={label.name} x={label.x} y={label.nameY} anchor="middle" />)}</g>;
  return <g>
    <StyleSolid faces={layout.floor} color={theme.colors.edge} treatment={paint} labels={{ left: names }} />
    {layout.shadows.map((shadow, index) => <SolidShadow key={index} kind="cast" points={shadow.cast} />)}
    {layout.shadows.map((shadow, index) => shadow.contact && <SolidShadow key={index} kind="contact" points={shadow.contact} />)}
    {layout.blocks.map((block, index) => block.flat
      ? <polygon key={index} points={block.faces.top.join(" ")} fill="none" stroke={theme.colors.line} strokeWidth={1} strokeDasharray="3 3" />
      : <StyleSolid key={index} faces={block.faces} color={colors[block.kind]} treatment={paint} />)}
    {layout.ledges.map((faces, index) => <StyleSolid key={index} faces={faces} color={theme.colors.rule} treatment={paint} />)}
    {layout.labels.map((label, index) => <TextLines key={index} textLines={label.value} x={label.x} y={label.valueY} anchor="middle" />)}
  </g>;
}

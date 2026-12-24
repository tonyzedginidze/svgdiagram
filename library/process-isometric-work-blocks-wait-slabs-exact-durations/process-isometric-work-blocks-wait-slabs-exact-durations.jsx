import React from "react";
import {
  englishLabels,
  PlotAnnotation,
  plotAnnotationCorners,
  amountFormatter,
  boxFaces,
  contactShadow,
  diagonalFloor,
  diagonalFloorPoint,
  evenCeil,
  flowRows,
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
  Surface,
  TextLines,
  useTheme,
  valuePosition,
  wrapLines,
} from "svgdiagram-ai/kit";

// Stage blocks stand corner-on in one row across the page on the floor's diagonal, so every floor point of the row sits
// at one page height and a block's page height reads as its work time. Footprints are unit squares; only height
// encodes work, and the tallest block is plotHeight pixels.
const BLOCK = Object.freeze({ minHalfWidth: 30, plotHeight: 150, valueGap: 6, nameGap: 2, labelInset: 10, pastel: 0.42, contactSpread: 0.06 });
// The floor gap between two blocks, corner to corner along the row, is exactly the wait before the later stage: all
// waits together span perWait block half-widths for each wait, shared in proportion to their durations.
const GAP = Object.freeze({ perWait: 1.1 });
// A wait slab lies on the floor from one block's corner to the next one's, so its page length is exactly its gap:
// thickness pixels high, reaching halfWidth grid units to either side of the row, its ends straight across the page.
const SLAB = Object.freeze({ thickness: 5, halfWidth: 0.3 });
// A wait's value stands in the notch in front of its slab, its top depth grid units in front of the row and clearance
// pixels from the blocks on either side.
const WAIT = Object.freeze({ depth: 0.65, clearance: 4 });
// The floor's room behind the cast shadows and around the row and wait values (in grid units), and the padding of the
// lead time on its front face.
const FLOOR = Object.freeze({ margin: { back: 0.3, front: 0.3, side: 0.3 }, labelPadding: 8 });
// How long a stage name may run before wrapping and how far one long word may widen it.
const LABEL = Object.freeze({ maxWidth: 88 });
// The key under the plinth: one small solid per mark, its projected half-width, the spacing, and how wide an entry may
// run before wrapping when the plinth is narrower.
const KEY = Object.freeze({ unitX: 7, gap: 12, glyphGap: 6, entryGap: 18, rowGap: 6, slabHeight: 3, textWidth: 300 });

const trueCubeHeight = (unitX) => (2 * unitX) / Math.sqrt(3);

// Work, waiting and lead time, each summed from the original supplied durations, never from a rounded subtotal.
export function processTotals(stages) {
  const work = stages.map((stage) => stage.duration), waits = stages.slice(1).map((stage) => stage.wait);
  return { work: sumAmounts(work), waiting: sumAmounts(waits), lead: sumAmounts([...work, ...waits]) };
}

export function layoutWorkWaitBlocks({ stages, suffix }, measureText, options, localize = englishLabels) {
  const text = styleText(options), geometry = styleGeometry(options);
  const totals = processTotals(stages);
  const format = amountFormatter([...stages.flatMap((stage) => [stage.duration, stage.wait ?? 0]), ...Object.values(totals)], { suffix }, localize.language);
  const wrap = (content, style, maxWidth = LABEL.maxWidth * geometry.textScale) => wrapLines(content, { style, maxWidth, wordCap: Infinity, measureText });
  const names = stages.map((stage) => wrap(stage.label, text.description));
  const values = stages.map((stage) => wrap(format(stage.duration), text.title));
  const waits = stages.map((stage) => stage.wait === undefined ? null : wrap(format(stage.wait), text.title));
  const gaps = stages.map((stage) => stage.wait === undefined ? 0 : valuePosition(stage.wait, 0, totals.waiting) * GAP.perWait * (stages.length - 1));
  // A stage's name and work time stand over its block, so they fit its width. A wait's value stands in the notch in
  // front of its gap, which at the value's top edge is the gap plus twice that edge's depth wide, in half-widths.
  const labelHalf = Math.max(...stages.map((_, index) => (Math.max(names[index].width, values[index].width) + BLOCK.labelInset) / 2));
  const waitHalf = Math.max(0, ...waits.map((wait, index) => wait ? (wait.width + 2 * WAIT.clearance) / (2 * WAIT.depth + gaps[index]) : 0));
  const halfWidth = evenCeil(Math.max(BLOCK.minHalfWidth, labelHalf, waitHalf));
  const unitY = halfWidth / Math.sqrt(3);
  const highest = Math.max(...stages.map((stage) => stage.duration));
  const level = (amount) => roundCoordinate(valuePosition(amount, 0, highest) * BLOCK.plotHeight);
  const centers = stages.reduce((list, _, index) => [...list, index ? list[index - 1] + 2 + gaps[index] : 0], []);
  const unit = { unitX: halfWidth, unitY, unitZ: 1 };
  const floorProjection = isometricProjection({ x: 0, y: 0, ...unit });
  const blocks = stages.map((stage, index) => {
    const [u, v] = diagonalFloorPoint([centers[index], 0]);
    const footprint = [[u, v], [u + 1, v], [u + 1, v + 1], [u, v + 1]];
    const height = level(stage.duration);
    return { at: [u, v, 0], size: [1, 1, height], footprint, shadow: shadowFootprint(floorProjection, footprint, height) };
  });
  const w = SLAB.halfWidth;
  const slabs = stages.flatMap((stage, index) => {
    if (!index || !gaps[index]) return [];
    const from = centers[index - 1] + 1, to = centers[index] - 1;
    return [[[from, 1 - w], [to, 1 - w], [to, 1 + w], [from, 1 + w]].map(diagonalFloorPoint)];
  });
  // The wait values' floor reach, so the plinth holds them.
  const waitTop = (1 + WAIT.depth) * unitY;
  const waitPlaces = waits.flatMap((wait, index) => wait ? [{ wait, along: centers[index] - 1 - gaps[index] / 2 }] : []);
  const waitReach = waitPlaces.flatMap(({ wait, along }) => {
    const depth = (waitTop + wait.height) / unitY, reach = wait.width / 2 / halfWidth;
    return [diagonalFloorPoint([along - reach, depth]), diagonalFloorPoint([along + reach, depth])];
  });
  const floorOutline = diagonalFloor([...blocks.flatMap((block) => block.footprint), ...waitReach], blocks.flatMap((block) => block.shadow), FLOOR.margin);
  // The plinth's front edge runs straight across the page; the lead time on its face and the key under it wrap to it.
  const frontEdge = floorOutline.map(([u, v]) => floorProjection([u, v, 0]));
  const frontY = Math.max(...frontEdge.map(([, y]) => y));
  const frontXs = frontEdge.filter(([, y]) => y === frontY).map(([x]) => x);
  const frontWidth = Math.max(...frontXs) - Math.min(...frontXs);
  const lead = wrap(localize("Lead time {0} = work {1} + waiting {2}", [format(totals.lead), format(totals.work), format(totals.waiting)]), text.description, frontWidth - FLOOR.labelPadding * 2);
  const band = evenCeil(lead.height + FLOOR.labelPadding * 2);
  const keyTexts = [localize("Block height: work time"), localize("Gap length: waiting time, separate scale")].map((entry) => wrap(entry, text.description, Math.max(KEY.textWidth * geometry.textScale, frontWidth - 2 * KEY.unitX - KEY.glyphGap)));

  const place = (project) => {
    const floor = prismFaces(project, floorOutline, -band, band);
    const frontY = Math.max(...floor.top.map(([, y]) => y));
    const frontXs = floor.top.filter(([, y]) => y === frontY).map(([x]) => x);
    const left = Math.min(...frontXs), right = Math.max(...frontXs);
    const keyY = roundCoordinate(frontY + band + KEY.gap);
    const keyHeight = Math.max(...keyTexts.map((entry) => entry.height), 2 * trueCubeHeight(KEY.unitX));
    const keyRows = flowRows(keyTexts.map((textLines, kind) => ({ kind, textLines, width: 2 * KEY.unitX + KEY.glyphGap + textLines.width })), { maxWidth: right - left, gap: KEY.entryGap, rowGap: KEY.rowGap, rowHeight: keyHeight });
    const layout = {
      floor,
      lead: { textLines: lead, x: roundCoordinate((left + right) / 2), y: roundCoordinate(frontY + (band - lead.height) / 2) },
      slabs: slabs.map((slab) => prismFaces(project, slab, 0, SLAB.thickness)),
      shadows: blocks.filter((block) => block.size[2] > 0).map((block) => ({
        cast: block.shadow.map(([u, v]) => project([u, v, 0])),
        contact: contactShadow(project, block.footprint, 0, BLOCK.contactSpread),
      })),
      blocks: blocks.map((block, index) => {
        const [x, apex] = project([block.at[0], block.at[1], block.size[2]]);
        const valueY = roundCoordinate(apex - BLOCK.valueGap - values[index].height);
        return {
          faces: boxFaces(project, block.at, block.size),
          flat: block.size[2] === 0,
          x,
          value: { textLines: values[index], y: valueY },
          name: { textLines: names[index], y: roundCoordinate(valueY - BLOCK.nameGap - names[index].height) },
        };
      }),
      waits: waitPlaces.map(({ wait, along }) => {
        const [x, y] = project([...diagonalFloorPoint([along, 0]), 0]);
        return { textLines: wait, x, y: roundCoordinate(y + waitTop) };
      }),
      key: keyRows.lines.flatMap((line) => line.items.map(({ item, x }) => {
        const start = left + x, center = keyY + line.y + keyHeight / 2;
        const height = item.kind ? KEY.slabHeight : trueCubeHeight(KEY.unitX);
        const glyphProject = isometricProjection({ x: roundCoordinate(start + KEY.unitX), y: roundCoordinate(center - KEY.unitX / Math.sqrt(3) + height / 2), unitX: KEY.unitX, unitZ: 1 });
        return {
          kind: item.kind,
          glyph: boxFaces(glyphProject, [0, 0, 0], [1, 1, height]),
          textLines: item.textLines,
          x: roundCoordinate(start + 2 * KEY.unitX + KEY.glyphGap),
          y: roundCoordinate(center - item.textLines.height / 2),
        };
      })),
    };
    for (const block of layout.blocks) block.annotation = { x: block.x - Math.max(block.name.textLines.width, block.value.textLines.width) / 2, y: block.name.y, width: Math.max(block.name.textLines.width, block.value.textLines.width), height: block.value.y + block.value.textLines.height - block.name.y };
    layout.annotations = layout.blocks.map((block) => block.annotation);
    return layout;
  };

  const draft = place(isometricProjection({ x: 0, y: 0, ...unit }));
  const points = [
    ...draft.annotations.flatMap(plotAnnotationCorners),
    ...draft.floor.top,
    ...draft.floor.sides.flatMap((side) => side.points),
    ...draft.blocks.flatMap((block) => Object.values(block.faces).flat()),
    ...draft.key.flatMap((entry) => [...Object.values(entry.glyph).flat(), [entry.x + entry.textLines.width, entry.y + entry.textLines.height]]),
  ];
  const minX = Math.min(...points.map(([x]) => x)), minY = Math.min(...points.map(([, y]) => y));
  const maxX = Math.max(...points.map(([x]) => x)), maxY = Math.max(...points.map(([, y]) => y));
  const pad = geometry.padding;
  return {
    width: evenCeil(maxX - minX + pad * 2),
    height: evenCeil(maxY - minY + pad * 2),
    ...place(isometricProjection({ x: roundCoordinate(pad - minX), y: roundCoordinate(pad - minY), ...unit })),
  };
}

export function WorkWaitBlocksBody({ layout, options }) {
  const theme = useTheme();
  const [work, , wait] = seriesColors(3, { palette: options.palette || theme.colors.palette, theme }).map((color) => mixHex(color, theme.colors.surface, BLOCK.pastel));
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const lead = <TextLines textLines={layout.lead.textLines} x={layout.lead.x} y={layout.lead.y} anchor="middle" />;
  const waits = <g>{layout.waits.map((label, index) => <TextLines key={index} textLines={label.textLines} x={label.x} y={label.y} anchor="middle" />)}</g>;
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={theme.colors.soft} border={false} finish="flat" />
    <StyleSolid faces={layout.floor} color={theme.colors.edge} treatment={paint} labels={{ left: lead, top: waits }} />
    {layout.slabs.map((faces, index) => <StyleSolid key={index} faces={faces} color={wait} treatment={paint} />)}
    {layout.shadows.map((shadow, index) => <SolidShadow key={index} kind="cast" points={shadow.cast} />)}
    {layout.shadows.map((shadow, index) => <SolidShadow key={index} kind="contact" points={shadow.contact} />)}
    {layout.blocks.map((block, index) => block.flat
      ? <polygon key={index} points={block.faces.top.join(" ")} fill="none" stroke={theme.colors.line} strokeWidth={1} strokeDasharray="3 3" />
      : <StyleSolid key={index} faces={block.faces} color={work} treatment={paint} />)}
    {layout.blocks.map((block, index) => <g key={index}>
      <PlotAnnotation {...block.annotation}>
        <TextLines textLines={block.name.textLines} x={block.x} y={block.name.y} anchor="middle" />
        <TextLines textLines={block.value.textLines} x={block.x} y={block.value.y} anchor="middle" />
      </PlotAnnotation>
    </g>)}
    {layout.key.map((entry, index) => <g key={index}>
      <StyleSolid faces={entry.glyph} color={entry.kind ? wait : work} treatment={paint} />
      <TextLines textLines={entry.textLines} x={entry.x} y={entry.y} textColor={theme.colors.muted} />
    </g>)}
  </g>;
}

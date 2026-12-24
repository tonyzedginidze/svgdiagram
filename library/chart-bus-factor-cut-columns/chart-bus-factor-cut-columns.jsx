import React from "react";
import {
  englishLabels,
  Connector,
  contactShadow,
  countShareText,
  evenCeil,
  flowRows,
  isometricProjection,
  LegendItem,
  LINE_WIDTHS,
  measureLegendItem,
  measureLines,
  measurePill,
  mixHex,
  Pill,
  PlotAnnotation,
  plotAnnotationCorners,
  prismFaces,
  roundCoordinate,
  seriesColors,
  shadowFootprint,
  SolidShadow,
  STATUS_TONES,
  styleGeometry,
  StyleSolid,
  styleText,
  Surface,
  TextLines,
  TYPE_SCALE,
  uprightFaceTransform,
  useTheme,
  valuePosition,
  wrapEyebrow,
  wrapLines,
} from "svgdiagram-ai/kit";

// Every prism is one whole, plotHeight tall, its front face turned to the viewer and depthRatio of its width deep;
// holders stack largest first and those above the majority cut lift cutGap away from those below it. A prism is at
// least minWidth wide; its count pill sits pillGap above its top.
const PRISM = Object.freeze({ minWidth: 60, depthRatio: 0.42, plotHeight: 300, cutGap: 22, pillGap: 8, pastel: 0.4, contactSpread: 2 });
// A segment's key and share sit on its front face when their one line fits inside it with this padding.
const FACE = Object.freeze({ padX: 8, padY: 3 });
// A segment too short for its line sits beside the prism's side face, a leader away, keyed by its holder's swatch;
// side labels that would collide stack upward gap apart. The run between prisms keeps clearance past the widest one,
// or minGap when every label sits on its face.
const SIDE = Object.freeze({ leader: 12, leaderGap: 3, gap: 3, clearance: 12, minGap: 24 });
const VALUE_STYLE = TYPE_SCALE.smallStrong;
// The half level: a wire at exactly 50% through every prism's middle, reaching past the row, its label a gap before it.
const HALF = Object.freeze({ reach: 18, labelGap: 6, text: "50%" });
// The plinth's room around the prisms and their shadows, in page pixels, and the padding of the names on its front.
const FLOOR = Object.freeze({ margin: { back: 10, front: 26, side: 16 }, labelPadding: 7 });
// How far apart category names and pills stay, and the widest side label.
const LABEL = Object.freeze({ gap: 12, sideWidth: 150 });
// The holder key under the plinth, its lines rowGap apart, and the caption under the key.
const KEY = Object.freeze({ gap: 10, itemGap: 20, rowGap: 6, maxWidth: 200, captionGap: 10, captionWidth: 520 });
// A single majority holder is flagged with this icon in its prism's pill.
const FLAG_ICON = "tabler:alert-triangle";

// Each category's holders, largest first (supplied order between equal counts), and the fewest of them whose combined
// count is more than half the whole: exact integer comparisons on the supplied counts.
function columnStacks(categories, series) {
  return categories.map((_, column) => {
    const holders = series.map((entry, holder) => ({ holder, count: entry.values[column] }))
      .filter((entry) => entry.count > 0)
      .sort((a, b) => b.count - a.count || a.holder - b.holder);
    const total = holders.reduce((sum, entry) => sum + entry.count, 0);
    let running = 0;
    const stacked = holders.map((entry) => {
      const bottom = running;
      running += entry.count;
      return { ...entry, bottom, top: running };
    });
    const majority = stacked.findIndex((entry) => entry.top * 2 > total) + 1;
    return { total, stacked, majority };
  });
}

// Floor points by page offset across (along) and toward the viewer (depth, 0 at the prisms' front faces): a front-facing
// solid recedes along -v, so its back edge sits depth to the right of its front edge.
const floorPoint = (along, depth) => [(along + depth) / 2, (depth - along) / 2];
const alongOf = ([u, v]) => u - v;
const depthOf = ([u, v]) => u + v;

export function layoutBusFactorCutColumns({ majorityLabel, categories, series }, measureText, options, localize = englishLabels) {
  const geometry = styleGeometry(options), style = styleText(options);
  const level = (count, total) => roundCoordinate(valuePosition(count, 0, total) * PRISM.plotHeight);
  const columns = columnStacks(categories, series).map(({ total, stacked, majority }) => {
    const lift = majority < stacked.length ? PRISM.cutGap : 0;
    const segments = stacked.map((entry, rank) => {
      const shift = rank < majority ? 0 : lift;
      const bottom = level(entry.bottom, total) + shift, top = level(entry.top, total) + shift;
      const text = `${series[entry.holder].id} ${countShareText(entry.count, total, localize.language)}`;
      const value = measureLines([text], { style: VALUE_STYLE, measureText });
      return { holder: entry.holder, bottom, top, text, value, onFace: top - bottom >= value.height + FACE.padY * 2, rounded: (entry.count * 1000) % total !== 0 };
    });
    const pill = measurePill(`${majorityLabel} ${majority}`, { size: "md", icon: majority === 1 ? FLAG_ICON : undefined, measureText });
    return { majority, segments, height: PRISM.plotHeight + lift, pill };
  }).map((column) => ({
    ...column,
    sides: column.segments.filter((segment) => !segment.onFace).map((segment) => ({
      ...segment,
      legendItem: measureLegendItem({ label: segment.text }, { size: "sm", maxWidth: LABEL.sideWidth, wordCap: Infinity, measureText, style: { title: VALUE_STYLE } }),
    })),
  }));

  const faceWidths = columns.flatMap((column) => column.segments.filter((segment) => segment.onFace).map((segment) => segment.value.width + FACE.padX * 2));
  const sideWidths = columns.map((column) => Math.max(0, ...column.sides.map((side) => side.legendItem.width)));
  const width = evenCeil(Math.max(PRISM.minWidth, ...faceWidths));
  const depth = evenCeil(width * PRISM.depthRatio);
  const gap = Math.max(...sideWidths) > 0 ? evenCeil(SIDE.leader + Math.max(...sideWidths) + SIDE.clearance) : SIDE.minGap;
  const solidPitch = Math.max(width + depth + gap, ...columns.map((column) => column.pill.width + LABEL.gap));
  const labels = categories.map((category) => wrapLines(category, { style: style.description, maxWidth: solidPitch - LABEL.gap, wordCap: Infinity, measureText }));
  const pitch = evenCeil(Math.max(solidPitch, ...labels.map((label) => label.width + LABEL.gap)));
  const unit = { unitX: 1, unitY: 1 / Math.sqrt(3), unitZ: 1 };
  const floorProjection = isometricProjection({ x: 0, y: 0, ...unit });
  const stands = columns.map((column, index) => {
    const left = index * pitch;
    const footprint = [floorPoint(left, 0), floorPoint(left + width, 0), floorPoint(left + width + depth, -depth), floorPoint(left + depth, -depth)];
    return { left, footprint, shadow: shadowFootprint(floorProjection, footprint, column.height) };
  });
  const floorPoints = stands.flatMap((stand) => [...stand.footprint, ...stand.shadow]);
  const skew = (point) => alongOf(point) + depthOf(point);
  const plinth = {
    left: Math.min(...floorPoints.map(skew)) - FLOOR.margin.side,
    right: Math.max(...floorPoints.map(skew), ...stands.map((stand, index) => stand.left + width / 2 + labels[index].width / 2 + FLOOR.margin.front)) + FLOOR.margin.side,
    back: Math.min(...floorPoints.map(depthOf)) - FLOOR.margin.back,
  };
  const front = FLOOR.margin.front;
  const plinthOutline = [
    floorPoint(plinth.left - front, front), floorPoint(plinth.right - front, front),
    floorPoint(plinth.right - plinth.back, plinth.back), floorPoint(plinth.left - plinth.back, plinth.back),
  ];
  const labelHeight = Math.max(...labels.map((label) => label.height));
  const band = evenCeil(labelHeight + FLOOR.labelPadding * 2);
  const keyItems = series.map((entry) => measureLegendItem({ label: `${entry.name} (${entry.id})` }, { size: "sm", maxWidth: KEY.maxWidth, measureText, style: { title: style.description } }));
  const keyRowHeight = Math.max(...keyItems.map((item) => item.height));
  const rounded = columns.some((column) => column.segments.some((segment) => segment.rounded));
  const caption = wrapEyebrow(localize("Heights to scale · the gap marks the cut and carries no data{0}", [rounded ? localize(" · shares rounded") : ""]), { maxWidth: KEY.captionWidth, measureText });
  const halfText = measureLines([localize.decimal(HALF.text)], { style: VALUE_STYLE, measureText });
  const lastLeft = stands.at(-1).left;

  const place = (project) => {
    const floor = prismFaces(project, plinthOutline, -band, band);
    const frontY = Math.max(...floor.top.map(([, y]) => y));
    const frontXs = floor.top.filter(([, y]) => y === frontY).map(([x]) => x);
    const keyRows = flowRows(keyItems, { maxWidth: Math.max(...frontXs) - Math.min(...frontXs), gap: KEY.itemGap, rowGap: KEY.rowGap, rowHeight: keyRowHeight });
    const keyY = roundCoordinate(frontY + band + KEY.gap);
    const middle = -depth / 2;
    const [wireStartX, wireY] = project([...floorPoint(-HALF.reach - depth / 2, middle), PRISM.plotHeight / 2]);
    const [wireEndX] = project([...floorPoint(lastLeft + width + depth / 2 + HALF.reach, middle), PRISM.plotHeight / 2]);
    const halfLabel = {
      textLines: halfText,
      x: roundCoordinate(wireStartX - HALF.labelGap - halfText.width),
      y: roundCoordinate(wireY - halfText.height / 2),
    };
    halfLabel.annotation = { x: halfLabel.x, y: halfLabel.y, width: halfText.width, height: halfText.height };
    const layout = {
      floor,
      labelY: roundCoordinate(frontY + (band - labelHeight) / 2),
      wire: [roundCoordinate(wireStartX), roundCoordinate(wireY), roundCoordinate(wireEndX), roundCoordinate(wireY)],
      halfLabel,
      prisms: columns.map((column, index) => {
        const { left, footprint } = stands[index];
        const [frontLeftX] = project([...floorPoint(left, 0), 0]);
        const [sideX] = project([...floorPoint(left + width + depth, -depth), 0]);
        const [, topY] = project([...floorPoint(left + depth, -depth), column.height]);
        let ceiling = Infinity;
        const sides = [...column.sides].reverse().map((side) => {
          const [, anchorY] = project([...floorPoint(left + width + depth, -depth), (side.bottom + side.top) / 2]);
          const middleY = Math.min(anchorY, ceiling - side.legendItem.height / 2);
          ceiling = middleY - side.legendItem.height / 2 - SIDE.gap;
          return {
            holder: side.holder,
            legendItem: side.legendItem,
            leader: [sideX, anchorY, roundCoordinate(sideX + SIDE.leader - SIDE.leaderGap), roundCoordinate(middleY)],
            x: roundCoordinate(sideX + SIDE.leader),
            y: roundCoordinate(middleY - side.legendItem.height / 2),
          };
        });
        const pillCenter = frontLeftX + (width + depth) / 2;
        return {
          segments: column.segments.map((segment) => ({
            holder: segment.holder,
            faces: prismFaces(project, footprint, segment.bottom, segment.top - segment.bottom),
            value: segment.onFace && {
              transform: uprightFaceTransform(project, [...floorPoint(left, 0), segment.top], [0.5, -0.5]),
              textLines: segment.value,
              x: width / 2,
              y: roundCoordinate((segment.top - segment.bottom - segment.value.height) / 2),
            },
          })),
          sides,
          shadows: {
            cast: stands[index].shadow.map((point) => project([...point, 0])),
            contact: contactShadow(project, footprint, 0, PRISM.contactSpread),
          },
          center: roundCoordinate(frontLeftX + width / 2),
          flagged: column.majority === 1,
          pill: { pill: column.pill, x: roundCoordinate(pillCenter - column.pill.width / 2), y: roundCoordinate(topY - PRISM.pillGap - column.pill.height) },
          label: labels[index],
        };
      }),
      key: keyRows.lines.flatMap((line) => line.items.map(({ item, x }) => ({
        holder: keyItems.indexOf(item),
        legendItem: item,
        x: roundCoordinate(Math.min(...frontXs) + x),
        y: roundCoordinate(keyY + line.y),
      }))),
      caption: { textLines: caption, x: roundCoordinate(Math.min(...frontXs)), y: roundCoordinate(keyY + keyRows.height + KEY.captionGap) },
    };
    for (const prism of layout.prisms) for (const side of prism.sides) side.annotation = { x: side.x, y: side.y, width: side.legendItem.width, height: side.legendItem.height };
    layout.annotations = [halfLabel.annotation, ...layout.prisms.flatMap((prism) => prism.sides.map((side) => side.annotation))];
    return layout;
  };

  const draft = place(isometricProjection({ x: 0, y: 0, ...unit }));
  const points = [
    ...draft.annotations.flatMap(plotAnnotationCorners),
    ...draft.floor.top,
    ...draft.floor.sides.flatMap((side) => side.points),
    ...draft.prisms.flatMap((prism) => [
      ...prism.segments.flatMap((segment) => [...segment.faces.top, ...segment.faces.sides.flatMap((side) => side.points)]),
      [prism.pill.x, prism.pill.y],
      [prism.pill.x + prism.pill.pill.width, prism.pill.y + prism.pill.pill.height],
    ]),
    ...draft.key.flatMap((entry) => [[entry.x, entry.y], [entry.x + entry.legendItem.width, entry.y + entry.legendItem.height]]),
    [draft.caption.x, draft.caption.y],
    [draft.caption.x + caption.width, draft.caption.y + caption.height],
  ];
  const minX = Math.min(...points.map(([x]) => x)), minY = Math.min(...points.map(([, y]) => y));
  const maxX = Math.max(...points.map(([x]) => x)), maxY = Math.max(...points.map(([, y]) => y));
  const pad = geometry.padding;
  return {
    width: evenCeil(maxX - minX + pad * 2),
    height: evenCeil(maxY - minY + pad * 2),
    holderCount: series.length,
    ...place(isometricProjection({ x: roundCoordinate(pad - minX), y: roundCoordinate(pad - minY), ...unit })),
  };
}

function FaceValue({ value }) {
  return <g transform={value.transform}><TextLines textLines={value.textLines} x={value.x} y={value.y} anchor="middle" /></g>;
}

export function BusFactorCutColumnsBody({ layout, options }) {
  const theme = useTheme();
  const colors = seriesColors(layout.holderCount, { palette: options.palette || theme.colors.palette, theme }).map((color) => mixHex(color, theme.colors.surface, PRISM.pastel));
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const names = <g>{layout.prisms.map((prism, index) => <TextLines key={index} textLines={prism.label} x={prism.center} y={layout.labelY} anchor="middle" />)}</g>;
  const [x1, y1, x2, y2] = layout.wire;
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={theme.colors.soft} border={false} finish="flat" />
    <StyleSolid faces={layout.floor} color={theme.colors.edge} treatment={paint} labels={{ left: names }} />
    {layout.prisms.map((prism, index) => <SolidShadow key={index} kind="cast" points={prism.shadows.cast} />)}
    {layout.prisms.map((prism, index) => <SolidShadow key={index} kind="contact" points={prism.shadows.contact} />)}
    <Connector x1={x1} y1={y1} x2={x2} y2={y2} lineWidth={LINE_WIDTHS.light} dash="dashed" />
    <PlotAnnotation {...layout.halfLabel.annotation}>
      <TextLines textLines={layout.halfLabel.textLines} x={layout.halfLabel.x} y={layout.halfLabel.y} />
    </PlotAnnotation>
    {layout.prisms.map((prism, index) => <g key={index}>
      {prism.segments.map((segment, rank) => (
        <StyleSolid key={rank} faces={segment.faces} color={colors[segment.holder]} treatment={paint} labels={segment.value ? { left: <FaceValue value={segment.value} /> } : {}} />
      ))}
      {prism.sides.map((side, rank) => <g key={rank}>
        <Connector x1={side.leader[0]} y1={side.leader[1]} x2={side.leader[2]} y2={side.leader[3]} lineWidth={LINE_WIDTHS.light} />
        <PlotAnnotation {...side.annotation}>
          <LegendItem legendItem={side.legendItem} x={side.x} y={side.y} color={colors[side.holder]} swatchBorder />
        </PlotAnnotation>
      </g>)}
      <Pill pill={prism.pill.pill} x={prism.pill.x} y={prism.pill.y} color={prism.flagged ? STATUS_TONES.negative : STATUS_TONES.neutral} variant="tint" />
    </g>)}
    {layout.key.map((entry, index) => <LegendItem key={index} legendItem={entry.legendItem} x={entry.x} y={entry.y} color={colors[entry.holder]} swatchBorder />)}
    <TextLines textLines={layout.caption.textLines} x={layout.caption.x} y={layout.caption.y} textColor={theme.colors.muted} />
  </g>;
}

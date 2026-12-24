import React from "react";
import {
  englishLabels,
  PlotAnnotation,
  plotAnnotationCorners,
  amountFormatter,
  boxFaces,
  Connector,
  contactShadow,
  diagonalFloor,
  diagonalFloorPoint,
  evenCeil,
  flowRows,
  isometricProjection,
  LegendItem,
  LINE_WIDTHS,
  measureLegendItem,
  measureLines,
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
  TYPE_SCALE,
  uprightFaceTransform,
  useTheme,
  valuePosition,
  wrapLines,
} from "svgdiagram-ai/kit";

// Prisms stand corner-on along the floor's diagonal with one footprint each, so no column covers another and only the
// segment heights encode values: the tallest total rises plotHeight, every segment on that one scale. The total sits
// totalGap above the top, never narrower than its prism less totalInset.
const PRISM = Object.freeze({ minHalfWidth: 26, plotHeight: 220, totalGap: 6, totalInset: 8, pastel: 0.4, contactSpread: 0.06 });
// A segment's exact value sits on its lit (+v) face when its one line fits inside the face with this padding.
const FACE = Object.freeze({ padX: 7, padY: 3 });
// A value its segment is too short to hold sits beside the column's right edge, a leader away, keyed by a series swatch;
// values that would collide stack upward gap apart. The run between columns keeps clearance past the widest such
// value, or minGap when every value sits on its face.
const SIDE = Object.freeze({ leader: 12, leaderGap: 3, gap: 3, clearance: 12, minGap: 18 });
// Segment values, on faces and beside columns, share one compact bold style and leave the common prefix and suffix to
// the totals, so a face only needs room for the number.
const VALUE_STYLE = TYPE_SCALE.smallStrong;
// The floor's room behind the cast shadows, in front of and beside the prisms and names (in footprint units), and the
// padding of the category names on its front face.
const FLOOR = Object.freeze({ margin: { back: 0.3, front: 0.7, side: 0.35 }, labelPadding: 7 });
// How long a category name may run before wrapping, how far one long word may widen it, and the least gap between names.
const LABEL = Object.freeze({ valueWidth: 150, gap: 10 });
// The series key under the floor: its gap below the plinth, between entries, and the widest entry name.
const KEY = Object.freeze({ gap: 10, itemGap: 20, maxWidth: 200 });

function columnSegments(categories, series, totals, format, measureText) {
  const highest = Math.max(...totals);
  const level = (amount) => (highest === 0 ? 0 : roundCoordinate(valuePosition(amount, 0, highest) * PRISM.plotHeight));
  return categories.map((_, index) => {
    const ends = series.map((_, rank) => level(sumAmounts(series.slice(0, rank + 1).map((entry) => entry.values[index]))));
    return {
      total: totals[index],
      height: ends.at(-1),
      segments: series.map((entry, rank) => {
        const bottom = rank ? ends[rank - 1] : 0, top = ends[rank];
        const value = measureLines([format(entry.values[index])], { style: VALUE_STYLE, measureText });
        return { series: rank, bottom, top, value, onFace: top - bottom >= value.height + FACE.padY * 2 };
      }),
    };
  });
}

export function layoutStackedPrismColumns({ categories, series, prefix, suffix }, measureText, options, localize = englishLabels) {
  const geometry = styleGeometry(options), style = styleText(options);
  const sums = categories.map((_, index) => sumAmounts(series.map((entry) => entry.values[index])));
  const amounts = [...series.flatMap((entry) => entry.values), ...sums];
  const formatTotal = amountFormatter(amounts, { prefix, suffix }, localize.language);
  const columns = columnSegments(categories, series, sums, amountFormatter(amounts, undefined, localize.language), measureText).map((column) => ({
    ...column,
    sides: column.segments.filter((segment) => !segment.onFace).map((segment) => ({
      ...segment,
      legendItem: measureLegendItem({ label: segment.value.lines[0] }, { size: "sm", maxWidth: LABEL.valueWidth, wordCap: Infinity, measureText, style: { title: VALUE_STYLE } }),
    })),
  }));
  const faceValues = columns.flatMap((column) => column.segments.filter((segment) => segment.onFace).map((segment) => segment.value.width + FACE.padX * 2));
  const sideWidths = columns.map((column) => Math.max(0, ...column.sides.map((side) => side.legendItem.width)));
  const gap = Math.max(...sideWidths) > 0 ? evenCeil(SIDE.leader + Math.max(...sideWidths) + SIDE.clearance) : SIDE.minGap;
  const faceHalfWidth = Math.max(PRISM.minHalfWidth, ...faceValues);
  const totals = columns.map((column) => wrapLines(formatTotal(column.total), { style: style.title, maxWidth: 2 * faceHalfWidth - PRISM.totalInset, wordCap: Infinity, measureText }));
  const narrowest = evenCeil(Math.max(faceHalfWidth, ...totals.map((total) => (total.width + PRISM.totalInset) / 2)));
  const labelRoom = 2 * narrowest + gap - LABEL.gap;
  const labels = categories.map((category) => wrapLines(category, { style: style.description, maxWidth: labelRoom, wordCap: Infinity, measureText }));
  const halfWidth = evenCeil(Math.max(narrowest, (Math.max(...labels.map((label) => label.width)) + LABEL.gap - gap) / 2));
  const pitch = 2 + gap / halfWidth;
  const unit = { unitX: halfWidth, unitY: halfWidth / Math.sqrt(3), unitZ: 1 };
  const floorProjection = isometricProjection({ x: 0, y: 0, ...unit });
  const stands = columns.map((column, index) => {
    const center = index * pitch, [u, v] = diagonalFloorPoint([center, 0]);
    const footprint = [[u, v], [u + 1, v], [u + 1, v + 1], [u, v + 1]];
    const reach = labels[index].width / 2 / halfWidth;
    const sideEnd = center + 1 + (SIDE.leader + sideWidths[index]) / halfWidth;
    return {
      u,
      v,
      footprint,
      standing: [...footprint, diagonalFloorPoint([center - reach, 2]), diagonalFloorPoint([center + reach, 2]), ...(column.sides.length ? [diagonalFloorPoint([sideEnd, 1])] : [])],
      shadow: shadowFootprint(floorProjection, footprint, column.height),
    };
  });
  const floorOutline = diagonalFloor(stands.flatMap((stand) => stand.standing), stands.flatMap((stand) => stand.shadow), FLOOR.margin);
  const labelHeight = Math.max(...labels.map((label) => label.height));
  const band = evenCeil(labelHeight + FLOOR.labelPadding * 2);
  const keyItems = series.map((entry) => measureLegendItem({ label: entry.name }, { size: "sm", maxWidth: KEY.maxWidth, measureText, style: { title: style.description } }));
  const keyRowHeight = Math.max(...keyItems.map((item) => item.height));

  const place = (project) => {
    const floor = prismFaces(project, floorOutline, -band, band);
    const frontY = Math.max(...floor.top.map(([, y]) => y));
    const frontXs = floor.top.filter(([, y]) => y === frontY).map(([x]) => x);
    const keyRows = flowRows(keyItems, { maxWidth: Math.max(...frontXs) - Math.min(...frontXs), gap: KEY.itemGap, rowHeight: keyRowHeight });
    const keyY = roundCoordinate(frontY + band + KEY.gap);
    const layout = {
      floor,
      labelY: roundCoordinate(frontY + (band - labelHeight) / 2),
      prisms: columns.map((column, index) => {
        const { u, v, footprint } = stands[index];
        const [center, apex] = project([u, v, column.height]);
        const [edgeX] = project([u + 1, v, 0]);
        let ceiling = Infinity;
        return {
          segments: column.segments.filter((segment) => segment.top > segment.bottom).map((segment) => ({
            series: segment.series,
            faces: boxFaces(project, [u, v, segment.bottom], [1, 1, segment.top - segment.bottom]),
            value: segment.onFace && {
              transform: uprightFaceTransform(project, [u, v + 1, segment.top], [1, 0]),
              textLines: segment.value,
              x: halfWidth / 2,
              y: roundCoordinate((segment.top - segment.bottom - segment.value.height) / 2),
            },
          })),
          sides: column.sides.map((side) => {
            const [, anchorY] = project([u + 1, v, (side.bottom + side.top) / 2]);
            const middle = Math.min(anchorY, ceiling - side.legendItem.height / 2);
            ceiling = middle - side.legendItem.height / 2 - SIDE.gap;
            return {
              series: side.series,
              legendItem: side.legendItem,
              leader: [edgeX, anchorY, roundCoordinate(edgeX + SIDE.leader - SIDE.leaderGap), roundCoordinate(middle)],
              x: roundCoordinate(edgeX + SIDE.leader),
              y: roundCoordinate(middle - side.legendItem.height / 2),
            };
          }),
          footprint: column.height === 0 && boxFaces(project, [u, v, 0], [1, 1, 0]).top,
          shadows: column.height > 0 && {
            cast: stands[index].shadow.map(([su, sv]) => project([su, sv, 0])),
            contact: contactShadow(project, footprint, 0, PRISM.contactSpread),
          },
          center,
          total: { textLines: totals[index], y: roundCoordinate(apex - PRISM.totalGap - totals[index].height) },
          label: labels[index],
        };
      }),
      key: keyRows.lines.flatMap((line) => line.items.map(({ item, x }) => ({
        series: keyItems.indexOf(item),
        legendItem: item,
        x: roundCoordinate(Math.min(...frontXs) + x),
        y: roundCoordinate(keyY + line.y),
      }))),
    };
    for (const prism of layout.prisms) {
      prism.total.annotation = { x: prism.center - prism.total.textLines.width / 2, y: prism.total.y, width: prism.total.textLines.width, height: prism.total.textLines.height };
      for (const side of prism.sides) side.annotation = { x: side.x, y: side.y, width: side.legendItem.width, height: side.legendItem.height };
    }
    layout.annotations = layout.prisms.flatMap((prism) => [prism.total.annotation, ...prism.sides.map((side) => side.annotation)]);
    return layout;
  };

  const draft = place(isometricProjection({ x: 0, y: 0, ...unit }));
  const points = [
    ...draft.annotations.flatMap(plotAnnotationCorners),
    ...draft.floor.top,
    ...draft.floor.sides.flatMap((side) => side.points),
    ...draft.prisms.flatMap((prism) => prism.segments.flatMap((segment) => Object.values(segment.faces).flat())),
    ...draft.key.flatMap((entry) => [[entry.x, entry.y], [entry.x + entry.legendItem.width, entry.y + entry.legendItem.height]]),
  ];
  const minX = Math.min(...points.map(([x]) => x)), minY = Math.min(...points.map(([, y]) => y));
  const maxX = Math.max(...points.map(([x]) => x)), maxY = Math.max(...points.map(([, y]) => y));
  const pad = geometry.padding;
  return {
    width: evenCeil(maxX - minX + pad * 2),
    height: evenCeil(maxY - minY + pad * 2),
    seriesCount: series.length,
    ...place(isometricProjection({ x: roundCoordinate(pad - minX), y: roundCoordinate(pad - minY), ...unit })),
  };
}

function FaceValue({ value }) {
  return <g transform={value.transform}><TextLines textLines={value.textLines} x={value.x} y={value.y} anchor="middle" /></g>;
}

export function StackedPrismColumnsBody({ layout, options }) {
  const theme = useTheme();
  const colors = seriesColors(layout.seriesCount, { palette: options.palette || theme.colors.palette, theme }).map((color) => mixHex(color, theme.colors.surface, PRISM.pastel));
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const names = <g>{layout.prisms.map((prism, index) => <TextLines key={index} textLines={prism.label} x={prism.center} y={layout.labelY} anchor="middle" />)}</g>;
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={theme.colors.soft} border={false} finish="flat" />
    <StyleSolid faces={layout.floor} color={theme.colors.edge} treatment={paint} labels={{ left: names }} />
    {layout.prisms.map((prism, index) => prism.shadows && <SolidShadow key={index} kind="cast" points={prism.shadows.cast} />)}
    {layout.prisms.map((prism, index) => prism.shadows && <SolidShadow key={index} kind="contact" points={prism.shadows.contact} />)}
    {layout.prisms.map((prism, index) => <g key={index}>
      {prism.footprint && <polygon points={prism.footprint.join(" ")} fill="none" stroke={theme.colors.line} strokeWidth={1} strokeDasharray="3 3" />}
      {prism.segments.map((segment, rank) => (
        <StyleSolid key={rank} faces={segment.faces} color={colors[segment.series]} treatment={paint} labels={segment.value ? { left: <FaceValue value={segment.value} /> } : {}} />
      ))}
      {prism.sides.map((side, rank) => <g key={rank}>
        <Connector x1={side.leader[0]} y1={side.leader[1]} x2={side.leader[2]} y2={side.leader[3]} lineWidth={LINE_WIDTHS.light} />
        <PlotAnnotation {...side.annotation}>
          <LegendItem legendItem={side.legendItem} x={side.x} y={side.y} color={colors[side.series]} swatchBorder />
        </PlotAnnotation>
      </g>)}
      <PlotAnnotation {...prism.total.annotation}>
        <TextLines textLines={prism.total.textLines} x={prism.center} y={prism.total.y} anchor="middle" />
      </PlotAnnotation>
    </g>)}
    {layout.key.map((entry, index) => <LegendItem key={index} legendItem={entry.legendItem} x={entry.x} y={entry.y} color={colors[entry.series]} swatchBorder />)}
  </g>;
}

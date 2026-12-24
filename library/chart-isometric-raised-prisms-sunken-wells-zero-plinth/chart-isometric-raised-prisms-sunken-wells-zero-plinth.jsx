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
  isometricProjection,
  mixHex,
  prismFaceFills,
  prismFaces,
  roundCoordinate,
  shadowFootprint,
  SOLID_FACE_RADIUS,
  SolidShadow,
  STATUS_TONES,
  styleGeometry,
  StyleShape,
  StyleSolid,
  styleText,
  Surface,
  TextLines,
  useTheme,
  valuePosition,
  wrapLines,
} from "svgdiagram-ai/kit";

export const BETTER_DIRECTIONS = Object.freeze(["higher", "lower"]);

// Cells stand corner-on along the plinth's diagonal, so neighbours touch at one vertical edge and never cover each
// other: every prism top, well and value stays visible. One footprint for every cell; only height or depth encodes it.
const PRISM = Object.freeze({ minHalfWidth: 24, plotHeight: 200, valueGap: 6, labelInset: 8, pastel: 0.4, contactSpread: 0.06 });
// The zero course: its top is exactly zero and its front is the cells' own faces, so a well cut into it stays open at
// the front and shows its exact depth. It runs below the deepest well by `floor` px, and is never thinner than `min`.
const COURSE = Object.freeze({ floor: 10, min: 16, margin: { back: 0.3, side: 0.2 } });
// The base slab under the course: its straight front face carries the category names, a small ledge in front of the
// cells and beside them (in footprint units).
const BASE = Object.freeze({ margin: { back: 0, front: 0.35, side: 0.25 }, labelPadding: 7 });
// How long a label may run before wrapping and how far one long word may widen it.
const LABEL = Object.freeze({ maxWidth: 76 });

// Whether a supplied change is favorable, unfavorable or unclassified: direction alone never decides it.
export function changeTone(value, better) {
  if (!better || value === 0) return "neutral";
  return (value > 0) === (better === "higher") ? "positive" : "negative";
}

const signedText = (format) => (value) => `${value > 0 ? "+" : ""}${format(value)}`;

// The zero course outline in [u, v]: a sawtooth front along the cells' front faces, notched back to each well's back
// corner, a right end that holds the cast shadows, and a straight back edge behind them.
function courseOutline(cells, shadows) {
  const count = cells.length;
  const shadowPoints = shadows.flat();
  const reachBack = Math.min(0, ...shadowPoints.map(([u, v]) => u + v));
  const back = reachBack - (shadowPoints.length ? COURSE.margin.back : 0);
  const shadowV = Math.min(1 - count, ...shadowPoints.map(([, v]) => v));
  const vMin = shadowV < 1 - count ? shadowV - COURSE.margin.side : 1 - count;
  const front = cells.flatMap((cell, step) => (cell.depth > 0
    ? [[step, -step], [step + 1, -step]]
    : [[step + 1, 1 - step], [step + 1, -step]]));
  return [
    [0, 1],
    ...front,
    ...(vMin < 1 - count ? [[count, vMin]] : []),
    [back - vMin, vMin],
    [0, back],
  ];
}

export function layoutSignedPrisms({ bars, prefix, suffix }, measureText, options, localize = englishLabels) {
  const geometry = styleGeometry(options), style = styleText(options);
  const format = signedText(amountFormatter(bars.map((bar) => bar.value), { prefix, suffix }, localize.language));
  const wrap = (text, textStyle) => wrapLines(text, { style: textStyle, maxWidth: LABEL.maxWidth * geometry.textScale, wordCap: Infinity, measureText });
  const values = bars.map((bar) => wrap(format(bar.value), style.title));
  const names = bars.map((bar) => wrap(bar.label, style.description));
  const halfWidth = evenCeil(Math.max(PRISM.minHalfWidth, ...[...values, ...names].map((text) => (text.width + PRISM.labelInset) / 2)));
  const unit = { unitX: halfWidth, unitY: halfWidth / Math.sqrt(3), unitZ: 1 };
  const floorProjection = isometricProjection({ x: 0, y: 0, ...unit });

  const low = Math.min(0, ...bars.map((bar) => bar.value)), high = Math.max(0, ...bars.map((bar) => bar.value));
  const zeroLevel = valuePosition(0, low, high) * PRISM.plotHeight;
  const level = (amount) => roundCoordinate(valuePosition(amount, low, high) * PRISM.plotHeight - zeroLevel);
  const cells = bars.map((bar, step) => {
    const footprint = [[step, -step], [step + 1, -step], [step + 1, 1 - step], [step, 1 - step]];
    const height = Math.max(0, level(bar.value)), depth = Math.max(0, -level(bar.value));
    return { value: bar.value, height, depth, footprint, shadow: height > 0 && shadowFootprint(floorProjection, footprint, height) };
  });
  const courseHeight = evenCeil(Math.max(COURSE.min, Math.max(...cells.map((cell) => cell.depth)) + COURSE.floor));
  const course = courseOutline(cells, cells.filter((cell) => cell.shadow).map((cell) => cell.shadow));
  const nameHeight = Math.max(...names.map((name) => name.height));
  const baseHeight = evenCeil(nameHeight + BASE.labelPadding * 2);
  const nameEnds = names.flatMap((name, step) => {
    const reach = name.width / 2 / halfWidth;
    return [diagonalFloorPoint([2 * step - reach, 2]), diagonalFloorPoint([2 * step + reach, 2])];
  });
  const base = diagonalFloor([...cells.flatMap((cell) => cell.footprint), ...nameEnds], course, BASE.margin);

  const place = (project) => {
    const baseFaces = prismFaces(project, base, -courseHeight - baseHeight, baseHeight);
    const frontY = Math.max(...baseFaces.top.map(([, y]) => y));
    const layout = {
      base: baseFaces,
      course: prismFaces(project, course, -courseHeight, courseHeight),
      nameY: roundCoordinate(frontY + (baseHeight - nameHeight) / 2),
      cells: cells.map((cell, step) => {
        const [center, top] = project([step, -step, cell.height]);
        const well = cell.depth > 0 && {
          pillar: boxFaces(project, [step, -step, -courseHeight], [1, 1, courseHeight - cell.depth]),
          backLeft: [[step, -step, -cell.depth], [step, 1 - step, -cell.depth], [step, 1 - step, 0], [step, -step, 0]].map(project),
          backRight: [[step, -step, -cell.depth], [step + 1, -step, -cell.depth], [step + 1, -step, 0], [step, -step, 0]].map(project),
          floor: cell.footprint.map(([u, v]) => project([u, v, -cell.depth])),
        };
        return {
          value: cell.value,
          prism: cell.height > 0 && boxFaces(project, [step, -step, 0], [1, 1, cell.height]),
          well,
          mouth: cell.footprint.map(([u, v]) => project([u, v, 0])),
          shadows: cell.shadow && {
            cast: cell.shadow.map(([u, v]) => project([u, v, 0])),
            contact: contactShadow(project, cell.footprint, 0, PRISM.contactSpread),
          },
          center,
          valueText: values[step],
          valueY: roundCoordinate(top - PRISM.valueGap - values[step].height),
          name: names[step],
        };
      }),
    };
    for (const cell of layout.cells) cell.annotation = { x: cell.center - cell.valueText.width / 2, y: cell.valueY, width: cell.valueText.width, height: cell.valueText.height };
    layout.annotations = layout.cells.map((cell) => cell.annotation);
    return layout;
  };

  const draft = place(floorProjection);
  const points = [
    ...draft.annotations.flatMap(plotAnnotationCorners),
    ...draft.base.top, ...draft.base.sides.flatMap((side) => side.points),
    ...draft.course.top, ...draft.course.sides.flatMap((side) => side.points),
    ...draft.cells.flatMap((cell) => cell.prism ? Object.values(cell.prism).flat() : []),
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

// The inside of a well under the shared light: its back walls as the upright faces they are (the +v wall in the base
// color, the +u wall shaded) and its floor as a top, all lined in the cell's color.
function WellLining({ well, color, treatment }) {
  const fills = prismFaceFills(color, useTheme());
  return <g>
    <StyleShape points={well.backLeft} color={fills.right} treatment={treatment} radius={SOLID_FACE_RADIUS} light="upright" />
    <StyleShape points={well.backRight} color={fills.left} treatment={treatment} radius={SOLID_FACE_RADIUS} light="upright" />
    <StyleShape points={well.floor} color={fills.top} treatment={treatment} radius={SOLID_FACE_RADIUS} />
  </g>;
}

export function SignedPrismsBody({ layout, better, options }) {
  const theme = useTheme();
  const accent = options.accent ?? theme.colors.accent;
  const cellColor = (value) => {
    const tone = changeTone(value, better);
    return mixHex(tone === "neutral" ? accent : STATUS_TONES[tone], theme.colors.surface, PRISM.pastel);
  };
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const names = <g>{layout.cells.map((cell, index) => <TextLines key={index} textLines={cell.name} x={cell.center} y={layout.nameY} anchor="middle" />)}</g>;
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={theme.colors.soft} border={false} finish="flat" />
    <StyleSolid faces={layout.base} color={theme.colors.rule} treatment={paint} labels={{ left: names }} />
    <StyleSolid faces={layout.course} color={theme.colors.edge} treatment={paint} />
    {layout.cells.map((cell, index) => cell.shadows && <SolidShadow key={index} kind="cast" points={cell.shadows.cast} />)}
    {layout.cells.map((cell, index) => cell.shadows && <SolidShadow key={index} kind="contact" points={cell.shadows.contact} />)}
    {layout.cells.map((cell, index) => <g key={index}>
      {cell.well && <StyleSolid faces={cell.well.pillar} color={theme.colors.edge} treatment={paint} />}
      {cell.well && <WellLining well={cell.well} color={cellColor(cell.value)} treatment={paint} />}
      {cell.prism && <StyleSolid faces={cell.prism} color={cellColor(cell.value)} treatment={paint} />}
      {!cell.prism && !cell.well && (cell.value === 0
        ? <polygon points={cell.mouth.join(" ")} fill="none" stroke={theme.colors.line} strokeWidth={1} strokeDasharray="3 3" />
        : <StyleShape points={cell.mouth} color={prismFaceFills(cellColor(cell.value), theme).top} treatment={paint} radius={SOLID_FACE_RADIUS} />)}
      <PlotAnnotation {...cell.annotation}>
        <TextLines textLines={cell.valueText} x={cell.center} y={cell.valueY} anchor="middle" />
      </PlotAnnotation>
    </g>)}
  </g>;
}

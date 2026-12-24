import React from "react";
import {
  englishLabels,
  amountFormatter,
  boxFaces,
  contactShadow,
  diagonalFloor,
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
  Surface,
  TextLines,
  useTheme,
  valuePosition,
  wrapEyebrow,
  wrapLines,
} from "svgdiagram-ai/kit";

// Prisms stand corner-on along the floor's diagonal, so neighbours touch at one vertical edge and never cover each
// other: every top face and value stays visible. One footprint for every prism; only height encodes the value.
const PRISM = Object.freeze({ minHalfWidth: 24, plotHeight: 180, valueGap: 6, labelInset: 8, pastel: 0.4, contactSpread: 0.06 });
// The floor's room behind the cast shadows, in front of and beside the prisms (in footprint units), and the padding
// of the category labels on its front face.
const FLOOR = Object.freeze({ margin: { back: 0.3, front: 0.9, side: 0.4 }, labelPadding: 7 });
// The diagonal step left empty between two groups' prisms, in footprint units.
const GROUP_GAP = 0.5;
// How long a label may run before wrapping, how far one long word may widen it, and the gap above group names.
const LABEL = Object.freeze({ maxWidth: 76, wordCap: 140, groupGap: 8 });



// Consecutive bars sharing a group, in supplied order; ungrouped bars form one run.
export function groupRuns(bars) {
  return bars.reduce((runs, bar, index) => {
    const last = runs.at(-1);
    if (last && last.name === bar.group) last.indices.push(index);
    else runs.push({ name: bar.group, indices: [index] });
    return runs;
  }, []);
}

export function layoutPrismColumns({ bars, prefix, suffix }, measureText, options, localize = englishLabels) {
  const geometry = styleGeometry(options), style = styleText(options);
  const format = amountFormatter(bars.map((bar) => bar.value), { prefix, suffix }, localize.language);
  const wrap = (text, textStyle) => wrapLines(text, { style: textStyle, maxWidth: LABEL.maxWidth * geometry.textScale, wordCap: LABEL.wordCap * geometry.textScale, measureText });
  const values = bars.map((bar) => wrap(format(bar.value), style.title));
  const labels = bars.map((bar) => wrap(bar.label, style.description));
  const halfWidth = evenCeil(Math.max(PRISM.minHalfWidth, ...[...values, ...labels].map((text) => (text.width + PRISM.labelInset) / 2)));
  const unit = { unitX: halfWidth, unitY: halfWidth / Math.sqrt(3), unitZ: 1 };
  const floorProjection = isometricProjection({ x: 0, y: 0, ...unit });
  const highest = Math.max(...bars.map((bar) => bar.value));
  const runs = groupRuns(bars);
  const steps = runs.flatMap((run, group) => run.indices.map((index) => index + group * GROUP_GAP));
  const labelHeight = Math.max(...labels.map((label) => label.height));
  const bandHeight = evenCeil(labelHeight + FLOOR.labelPadding * 2);
  const plotHeight = highest === 0 ? 0 : PRISM.plotHeight;
  const columns = bars.map((bar, index) => {
    const step = steps[index], height = roundCoordinate(valuePosition(bar.value, 0, highest) * plotHeight);
    const footprint = [[step, -step], [step + 1, -step], [step + 1, 1 - step], [step, 1 - step]];
    return { step, height, footprint, shadow: shadowFootprint(floorProjection, footprint, height) };
  });
  const floorOutline = diagonalFloor(columns.flatMap((column) => column.footprint), columns.flatMap((column) => column.shadow), FLOOR.margin);

  const place = (project) => {
    const floor = prismFaces(project, floorOutline, -bandHeight, bandHeight);
    const frontY = Math.max(...floor.top.map(([, y]) => y));
    const namesY = roundCoordinate(frontY + bandHeight + LABEL.groupGap);
    const centerX = (step) => project([step, -step, 0])[0];
    return {
      floor,
      labelY: roundCoordinate(frontY + (bandHeight - labelHeight) / 2),
      groups: runs.map((run) => {
        const from = steps[run.indices[0]], to = steps[run.indices.at(-1)];
        const span = 2 * (to - from + 1) * halfWidth;
        const name = run.name === undefined ? undefined : wrapEyebrow(run.name, { maxWidth: span, wordCap: span, measureText });
        return { center: roundCoordinate((centerX(from) + centerX(to)) / 2), name, nameY: namesY };
      }),
      prisms: columns.map((column, index) => {
        const [center, top] = project([column.step, -column.step, column.height]);
        return {
          group: runs.findIndex((run) => run.indices.includes(index)),
          faces: boxFaces(project, [column.step, -column.step, 0], [1, 1, column.height]),
          height: column.height,
          shadows: column.height > 0 && {
            cast: column.shadow.map(([u, v]) => project([u, v, 0])),
            contact: contactShadow(project, column.footprint, 0, PRISM.contactSpread),
          },
          center,
          value: values[index],
          valueY: roundCoordinate(top - PRISM.valueGap - values[index].height),
          label: labels[index],
        };
      }),
    };
  };

  const draft = place(isometricProjection({ x: 0, y: 0, ...unit }));
  const points = [
    ...draft.floor.sides.flatMap((side) => side.points),
    ...draft.floor.top,
    ...draft.prisms.flatMap((prism) => [[prism.center - prism.value.width / 2, prism.valueY], [prism.center + prism.value.width / 2, prism.valueY]]),
    ...draft.groups.filter((group) => group.name).flatMap((group) => [[group.center - group.name.width / 2, group.nameY], [group.center + group.name.width / 2, group.nameY + group.name.height]]),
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

export function PrismColumnsBody({ layout, options }) {
  const theme = useTheme();
  const groupColors = layout.groups.length > 1
    ? seriesColors(layout.groups.length, { palette: options.palette || theme.colors.palette, theme })
    : [options.accent ?? theme.colors.accent];
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const categoryLabels = <g>{layout.prisms.map((prism, index) => <TextLines key={index} textLines={prism.label} x={prism.center} y={layout.labelY} anchor="middle" />)}</g>;
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={theme.colors.soft} border={false} finish="flat" />
    <StyleSolid faces={layout.floor} color={theme.colors.edge} treatment={paint} labels={{ left: categoryLabels }} />
    {layout.groups.map((group, index) => group.name && <TextLines key={index} textLines={group.name} x={group.center} y={group.nameY} anchor="middle" textColor={theme.colors.muted} />)}
    {layout.prisms.map((prism, index) => prism.shadows && <SolidShadow key={index} kind="cast" points={prism.shadows.cast} />)}
    {layout.prisms.map((prism, index) => prism.shadows && <SolidShadow key={index} kind="contact" points={prism.shadows.contact} />)}
    {layout.prisms.map((prism, index) => <g key={index}>
      {prism.height > 0
        ? <StyleSolid faces={prism.faces} color={mixHex(groupColors[prism.group], theme.colors.surface, PRISM.pastel)} treatment={paint} />
        : <polygon points={prism.faces.top.join(" ")} fill="none" stroke={theme.colors.line} strokeWidth={1} strokeDasharray="3 3" />}
      <TextLines textLines={prism.value} x={prism.center} y={prism.valueY} anchor="middle" />
    </g>)}
  </g>;
}

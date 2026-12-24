import React from "react";
import {
  englishLabels,
  CALLOUT,
  Callout,
  Connector,
  DESIGN_STYLE_OPTIONS,
  PlotAnnotation,
  SOLID_FACE_RADIUS,
  StyleShape,
  StyleSolid,
  Surface,
  TYPE_SCALE,
  TextFitError,
  TextLines,
  amountFormatter,
  evenCeil,
  intersectParts,
  isometricProjection,
  measureCallout,
  measureLines,
  measureNumericAxis,
  plotAnnotationCorners,
  prismFaceFills,
  rampColors,
  roundCoordinate,
  styleGeometry,
  sumAmounts,
  useTheme,
  wrapLines,
  styleText,
} from "svgdiagram-ai/kit";

const PLOT = Object.freeze({ height: 220, minimumPitch: 120, depth: 24, slopeShare: 0.8 });
const LABEL = Object.freeze({ gap: 10, clearance: 6, endGap: 24, maximumWidth: 280 });
const UNIT = Object.freeze({ unitX: 1, unitY: 1 / Math.sqrt(3), unitZ: 1 });
const FIXED = Object.freeze(Object.fromEntries(Object.entries(DESIGN_STYLE_OPTIONS)
  .map(([name, specification]) => [name, specification.default])));
const frontPoint = (station, height, back = 0) => [station / 2, -station / 2 - back, height];
const rectangle = ({ x, y, width, height }, clearance = 0) => [
  [x - clearance, y - clearance], [x + width + clearance, y - clearance],
  [x + width + clearance, y + height + clearance], [x - clearance, y + height + clearance],
];
const distinctPoints = points => points.filter((point, index) => {
  const previous = points[(index + points.length - 1) % points.length];
  return point[0] !== previous[0] || point[1] !== previous[1];
});

function positiveRuns(values) {
  const runs = [];
  values.slice(1).forEach((value, index) => {
    if (values[index] === 0 && value === 0) return;
    const previous = runs.at(-1);
    if (previous?.at(-1) === index && values[index] > 0) previous.push(index + 1);
    else runs.push([index, index + 1]);
  });
  return runs;
}

export function layoutStackedArea({ categories, series, prefix, suffix }, measureText, options, localize = englishLabels) {
  const textStyle = styleText(options);
  const boundaries = [categories.map(() => 0), ...series.map((_, component) =>
    categories.map((__, period) => sumAmounts(series.slice(0, component + 1).map(entry => entry.values[period]))))];
  const totals = boundaries.at(-1);
  const format = amountFormatter([...series.flatMap(entry => entry.values), ...totals], { prefix, suffix }, localize.language);
  const numeric = measureNumericAxis(totals.every(total => total === 0) ? [0, 1] : [0, ...totals], { language: localize.language,
    measureText, options: FIXED, length: PLOT.height,
  });
  const plotHeight = evenCeil(Math.max(PLOT.height,
    numeric.scale.minimumLength(numeric.ticks.map(tick => tick.text.height), 14)));
  const level = amount => numeric.scale.position(amount) * plotHeight;
  const periods = categories.map(category => wrapLines(category, {
    style: TYPE_SCALE.smallStrong, maxWidth: 110, wordCap: 280, measureText,
  }));
  const totalTexts = totals.map(total => measureLines([localize("Total {0}", [format(total)])], {
    style: TYPE_SCALE.smallStrong, measureText,
  }));
  const endTexts = series.map(entry => {
    const title = `${entry.name}  ${format(entry.values.at(-1))}`;
    const width = measureLines([title], { style: textStyle.title, measureText }).width;
    return measureCallout({ title }, { maxWidth: Math.max(LABEL.maximumWidth, width),
      measureText, style: { title: textStyle.title, description: TYPE_SCALE.small } });
  });
  const greatestRise = Math.max(0, ...totals.slice(1).map((total, index) => level(total) - level(totals[index])));
  const pitch = evenCeil(Math.max(PLOT.minimumPitch,
    greatestRise * Math.sqrt(3) / PLOT.slopeShare,
    ...periods.map(period => period.width + LABEL.gap),
    ...totalTexts.map(text => text.width + LABEL.gap * 2)));
  const plotWidth = pitch * (categories.length - 1);
  const heights = boundaries.map(boundary => boundary.map(level));
  const represented = new Map();
  boundaries.flat().forEach(amount => {
    const height = roundCoordinate(level(amount));
    if (represented.has(height) && represented.get(height) !== amount) {
      throw new TextFitError(`Distinct cumulative amounts ${represented.get(height)} and ${amount} collapse onto one height`);
    }
    represented.set(height, amount);
  });
  series.forEach((entry, component) => entry.values.forEach((amount, period) => {
    if (amount > 0 && roundCoordinate(heights[component + 1][period]) === roundCoordinate(heights[component][period])) {
      throw new TextFitError(`Positive ${entry.name} amount at ${categories[period]} collapses onto its lower cumulative boundary`);
    }
  }));
  const roofRuns = [];
  totals.slice(1).forEach((total, period) => {
    if (totals[period] === 0 && total === 0) return;
    const component = series.findLastIndex(entry => entry.values[period] > 0 || entry.values[period + 1] > 0);
    const previous = roofRuns.at(-1);
    if (previous?.component === component && previous.indices.at(-1) === period && totals[period] > 0) {
      previous.indices.push(period + 1);
    } else roofRuns.push({ component, indices: [period, period + 1] });
  });

  const place = (offsetX, offsetY) => {
    const project = isometricProjection({ x: offsetX, y: offsetY, ...UNIT });
    const at = (period, height, back = 0) => project(frontPoint(period * pitch, height, back));
    const bands = series.map((entry, component) => {
      const lower = heights[component], upper = heights[component + 1];
      const fronts = positiveRuns(entry.values).map(indices => ({ indices,
        points: distinctPoints([...indices.map(period => at(period, upper[period])),
          ...[...indices].reverse().map(period => at(period, lower[period]))]),
      }));
      const last = categories.length - 1;
      const end = entry.values[last] === 0 ? null : [at(last, lower[last]), at(last, lower[last], PLOT.depth),
        at(last, upper[last], PLOT.depth), at(last, upper[last])];
      const anchor = entry.values[last] === 0
        ? at(last, lower[last])
        : at(last, (lower[last] + upper[last]) / 2, PLOT.depth);
      return { component, values: entry.values, lower, upper, fronts, end, anchor };
    });
    const roofs = roofRuns.map(run => ({ ...run,
      points: [...run.indices.map(period => at(period, heights.at(-1)[period])),
        ...[...run.indices].reverse().map(period => at(period, heights.at(-1)[period], PLOT.depth))],
    }));
    const silhouettes = [...bands.flatMap(band => [...band.fronts.map(front => front.points), ...(band.end ? [band.end] : [])]),
      ...roofs.map(roof => roof.points)];
    const totalLabels = totalTexts.map((text, period) => {
      const anchor = at(period, heights.at(-1)[period]);
      const label = { text, x: roundCoordinate(offsetX + Math.max(0, Math.min(plotWidth - text.width,
        period * pitch - text.width / 2))),
        y: roundCoordinate(anchor[1] - PLOT.depth / Math.sqrt(3) - text.height - LABEL.gap) };
      for (let step = 0; step < 400; step++) {
        const box = rectangle({ ...label, width: text.width, height: text.height }, LABEL.clearance);
        if (!silhouettes.some(face => intersectParts(box, face).length)) return { ...label, anchor };
        label.y = roundCoordinate(label.y - 2);
      }
      throw new TextFitError(`Total label at ${categories[period]} cannot clear the actual area silhouette`);
    });
    const labelX = Math.max(offsetX + plotWidth + PLOT.depth + LABEL.endGap,
      ...totalLabels.map(label => label.x + label.text.width + LABEL.gap));
    const ordered = bands.map(band => ({ ...band, callout: endTexts[band.component] }))
      .sort((a, b) => a.anchor[1] - b.anchor[1] || b.component - a.component);
    let bottom = -Infinity;
    const fitted = ordered.map(band => {
      const desired = band.anchor[1] - band.callout.lineY;
      const y = Math.max(desired, bottom + LABEL.gap);
      bottom = y + band.callout.height;
      return { ...band, desired, y };
    });
    const shift = (fitted.at(-1).y - fitted.at(-1).desired) / 2;
    const endLabels = fitted.map(band => ({ component: band.component, anchor: band.anchor,
      callout: band.callout, x: roundCoordinate(labelX), y: roundCoordinate(band.y - shift) }));
    return {
      offsetX, offsetY, plotWidth, plotHeight, pitch, heights, boundaries, totals, bands, roofs, silhouettes,
      totalLabels, endLabels,
      periods: periods.map((text, period) => ({ text, x: offsetX + period * pitch,
        y: offsetY + LABEL.gap + 5 })),
      yTicks: numeric.ticks.map(tick => ({ ...tick,
        x: offsetX - tick.text.width - LABEL.gap,
        y: offsetY - tick.position * plotHeight - tick.text.height / 2 })),
    };
  };
  const initial = place(0, 0);
  const points = [
    ...initial.silhouettes.flat(),
    ...initial.totalLabels.flatMap(label => plotAnnotationCorners({ ...label, width: label.text.width, height: label.text.height })),
    ...initial.endLabels.flatMap(label => rectangle({ x: label.x + CALLOUT.gap, y: label.y,
      width: label.callout.text.width, height: label.callout.height })),
    ...initial.periods.flatMap(period => rectangle({ x: period.x - period.text.width / 2, y: period.y,
      width: period.text.width, height: period.text.height })),
    ...initial.yTicks.flatMap(tick => rectangle({ ...tick, width: tick.text.width, height: tick.text.height })),
  ];
  const minX = Math.min(...points.map(point => point[0])), maxX = Math.max(...points.map(point => point[0]));
  const minY = Math.min(...points.map(point => point[1])), maxY = Math.max(...points.map(point => point[1]));
  return {
    ...place(roundCoordinate(14 - minX), roundCoordinate(14 - minY)),
    width: evenCeil(maxX - minX + 28), height: evenCeil(maxY - minY + 28),
  };
}

export function StackedAreaBody({ layout, options }) {
  const theme = useTheme();
  const colors = rampColors(options.accent ?? theme.colors.accent, layout.bands.length, {
    faintest: 0.55, deepest: 0, theme,
  }).reverse();
  const treatment = styleGeometry({ ...FIXED, cardFill: "solid", borderWeight: "none", shadow: "none" });
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height}
      fill={theme.colors.soft} border={false} finish="flat" lift={false} />
    {layout.yTicks.map(tick => <g key={tick.value}>
      <Connector x1={layout.offsetX} y1={layout.offsetY - tick.position * layout.plotHeight}
        x2={layout.offsetX + layout.plotWidth} y2={layout.offsetY - tick.position * layout.plotHeight}
        lineWidth={1} lineOpacity={0.25} head={false} />
      <TextLines textLines={tick.text} x={tick.x} y={tick.y} textColor={theme.colors.muted} />
    </g>)}
    {layout.roofs.map((roof, index) => <StyleSolid key={index} faces={{ top: roof.points, sides: [] }}
      color={colors[roof.component]} treatment={treatment} />)}
    {layout.bands.map(band => <g key={band.component}>
      {band.end && <StyleShape points={band.end} color={prismFaceFills(colors[band.component], theme).right}
        treatment={treatment} radius={SOLID_FACE_RADIUS} light="upright" />}
      {band.fronts.map((front, index) => <StyleShape key={index} points={front.points}
        color={prismFaceFills(colors[band.component], theme).left}
        treatment={treatment} radius={SOLID_FACE_RADIUS} light="upright" />)}
    </g>)}
    <Connector x1={layout.offsetX} y1={layout.offsetY} x2={layout.offsetX + layout.plotWidth}
      y2={layout.offsetY} lineWidth={1} head={false} />
    {layout.periods.map((period, index) => <g key={index}>
      <Connector x1={period.x} y1={layout.offsetY} x2={period.x} y2={layout.offsetY + 5} lineWidth={1} head={false} />
      <TextLines textLines={period.text} x={period.x} y={period.y} anchor="middle" textColor={theme.colors.muted} />
    </g>)}
    {layout.totalLabels.map((label, index) => <PlotAnnotation key={index} x={label.x} y={label.y}
      width={label.text.width} height={label.text.height}>
      <TextLines textLines={label.text} x={label.x} y={label.y} />
    </PlotAnnotation>)}
    {layout.endLabels.map(label => <Callout key={label.component} callout={label.callout}
      x={label.x} y={label.y} side="right" anchorX={label.anchor[0]} anchorY={label.anchor[1]}
      lineWidth={1.5} lineColor={colors[label.component]} />)}
  </g>;
}

import React from "react";
import {
  englishLabels,
  CALLOUT,
  Callout,
  Connector,
  LegendItem,
  Marker,
  PlotAnnotation,
  SOLID_FACE_RADIUS,
  StyleShape,
  StyleSolid,
  Surface,
  TYPE_SCALE,
  TextFitError,
  TextLines,
  TitleBlock,
  amountFormatter,
  evenCeil,
  intersectParts,
  isometricProjection,
  markerExtent,
  measureCallout,
  measureLegendItem,
  measureLines,
  mixHex,
  plotAnnotationCorners,
  prismFaceFills,
  rampColors,
  roundCoordinate,
  styleGeometry,
  sumAmounts,
  useTheme,
  wrapLines,
  wrapTitleBlock,
} from "svgdiagram-ai/kit";

// The landform: the tallest total's height, the narrowest terrace, and how far the extrusion runs back.
const PLOT = Object.freeze({ height: 230, minimumPitch: 74, depth: 42 });
// Labels: gaps to the landform, clearance from faces, the stratum callout and flag text widths, the flag's lowest rise.
const LABEL = Object.freeze({ gap: 10, clearance: 6, calloutWidth: 150, wordCap: 260, flagWidth: 196, flagRise: 22, flagInset: 7, step: 2 });
// Rows under the landform: period labels, the totals row, and the key.
const ROWS = Object.freeze({ tick: 5, gap: 8, keyGap: 14 });
// How far a stream's color moves toward the theme's edge role once its event has passed.
const AFTER_FADE = 0.82;
const MARKER_SIZE = "sm";
const UNIT = Object.freeze({ unitX: 1, unitY: 1 / Math.sqrt(3), unitZ: 1 });
const SOLID_TREATMENT = Object.freeze({ cardFill: "solid", borderWeight: "none", shadow: "none" });

const rectangle = ({ x, y, width, height }, clearance = 0) => [
  [x - clearance, y - clearance], [x + width + clearance, y - clearance],
  [x + width + clearance, y + height + clearance], [x - clearance, y + height + clearance],
];
// Drops repeated and collinear corners, so a stepped outline rounds only at its real turns.
function cleanOutline(points) {
  const distinct = points.filter((point, index) => {
    const previous = points[(index + points.length - 1) % points.length];
    return point[0] !== previous[0] || point[1] !== previous[1];
  });
  return distinct.filter((point, index) => {
    const previous = distinct[(index + distinct.length - 1) % distinct.length];
    const next = distinct[(index + 1) % distinct.length];
    return (point[0] - previous[0]) * (next[1] - point[1]) !== (point[1] - previous[1]) * (next[0] - point[0]);
  });
}

// Runs of consecutive periods where a stratum is positive, keeps one phase (before or after its event), and overlaps its
// neighbor vertically, so each run is one joined stepped band.
function bandRuns(lower, upper, phases) {
  const runs = [];
  lower.forEach((_, period) => {
    if (upper[period] <= lower[period]) return;
    const run = runs.at(-1), last = run?.at(-1);
    const joined = last === period - 1 && phases[last] === phases[period]
      && Math.min(upper[last], upper[period]) > Math.max(lower[last], lower[period]);
    if (joined) run.push(period);
    else runs.push([period]);
  });
  return runs;
}

export function layoutCliffStrata(parameters, measureText, localize = englishLabels) {
  const { categories, series, prefix, suffix, eventLabel, changeLabel, afterLabel, totalLabel } = parameters;
  const last = categories.length - 1;
  const boundaries = [categories.map(() => 0), ...series.map((_, stratum) =>
    categories.map((__, period) => sumAmounts(series.slice(0, stratum + 1).map(entry => entry.values[period]))))];
  const totals = boundaries.at(-1);
  const eventAt = series.map(entry => entry.period === undefined ? null : categories.indexOf(entry.period));
  const changes = series.map((entry, stratum) => eventAt[stratum] === null ? null
    : sumAmounts([entry.values[eventAt[stratum]], -entry.values[eventAt[stratum] - 1]]));
  const format = amountFormatter([...series.flatMap(entry => entry.values), ...totals,
    ...changes.filter(change => change !== null)], { prefix, suffix }, localize.language);
  const signed = amount => amount > 0 ? `+${format(amount)}` : format(amount);
  const peak = Math.max(...totals);
  const level = amount => amount / peak * PLOT.height;
  const heights = boundaries.map(boundary => boundary.map(level));
  series.forEach((entry, stratum) => entry.values.forEach((amount, period) => {
    if (amount > 0 && roundCoordinate(heights[stratum + 1][period]) === roundCoordinate(heights[stratum][period])) {
      throw new TextFitError(`${entry.name} at ${categories[period]} is too small to draw as a stratum at the shared scale`);
    }
  }));
  const phases = series.map((_, stratum) => categories.map((__, period) =>
    eventAt[stratum] !== null && period >= eventAt[stratum] ? "after" : "before"));

  const periodTexts = categories.map(category => wrapLines(category, {
    style: TYPE_SCALE.smallStrong, maxWidth: 96, wordCap: LABEL.wordCap, measureText,
  }));
  const totalTexts = totals.map(total => measureLines([format(total)], { style: TYPE_SCALE.small, measureText }));
  const totalHeading = wrapLines(totalLabel, { style: TYPE_SCALE.smallStrong, maxWidth: 120, wordCap: LABEL.wordCap, measureText });
  const pitch = evenCeil(Math.max(PLOT.minimumPitch,
    ...periodTexts.map(text => text.width + LABEL.gap),
    ...totalTexts.map(text => text.width + LABEL.gap)));
  const plotWidth = pitch * categories.length;
  const firstPositive = series.map(entry => entry.values.findIndex(amount => amount > 0));
  const callouts = series.map((entry, stratum) => firstPositive[stratum] < 0 ? null : measureCallout(
    { title: entry.name, description: format(entry.values[firstPositive[stratum]]) },
    { maxWidth: LABEL.calloutWidth, wordCap: LABEL.wordCap, measureText,
      style: { title: TYPE_SCALE.smallStrong, description: TYPE_SCALE.small, gap: 0 } }));
  const groups = [...new Set(eventAt.filter(at => at !== null))].sort((a, b) => b - a).map(at => {
    const members = series.flatMap((entry, stratum) => eventAt[stratum] === at ? [stratum] : []);
    const description = `${members.map(stratum => `${series[stratum].name} ${signed(changes[stratum])}`).join(", ")} ${changeLabel}`;
    const text = wrapTitleBlock({ title: `${eventLabel} ${categories[at]}`, description }, {
      maxWidth: LABEL.flagWidth, wordCap: LABEL.wordCap, measureText,
      style: { title: TYPE_SCALE.smallStrong, description: TYPE_SCALE.small, gap: 0 },
    });
    return { at, members, text };
  });
  const key = measureLegendItem({ label: afterLabel }, {
    size: "sm", maxWidth: 220, wordCap: LABEL.wordCap, measureText, style: { title: TYPE_SCALE.small },
  });

  const place = (offsetX, offsetY) => {
    const project = isometricProjection({ x: offsetX, y: offsetY, ...UNIT });
    const at = (station, height, back = 0) => project([station / 2, -station / 2 - back, height]);
    const fronts = series.map((_, stratum) => {
      const lower = heights[stratum], upper = heights[stratum + 1];
      return bandRuns(lower, upper, phases[stratum]).map(run => ({
        stratum, phase: phases[stratum][run[0]],
        points: cleanOutline([
          ...run.flatMap(period => [at(period * pitch, upper[period]), at((period + 1) * pitch, upper[period])]),
          ...[...run].reverse().flatMap(period => [at((period + 1) * pitch, lower[period]), at(period * pitch, lower[period])]),
        ]),
      }));
    }).flat();
    const columns = categories.map((_, period) => {
      const total = heights.at(-1)[period];
      if (total === 0) return null;
      const exposed = period === last ? 0 : heights.at(-1)[period + 1];
      const edge = (period + 1) * pitch;
      const cliffs = series.flatMap((__, stratum) => {
        const bottom = Math.max(heights[stratum][period], exposed), top = heights[stratum + 1][period];
        if (top <= bottom) return [];
        return [{ stratum, phase: phases[stratum][period],
          points: [at(edge, bottom), at(edge, bottom, PLOT.depth), at(edge, top, PLOT.depth), at(edge, top)] }];
      });
      const crest = series.findLastIndex(entry => entry.values[period] > 0);
      return {
        period, crest, phase: phases[crest][period], cliffs,
        top: [at(period * pitch, total), at(edge, total), at(edge, total, PLOT.depth), at(period * pitch, total, PLOT.depth)],
      };
    }).filter(Boolean);
    const silhouettes = [...fronts.map(front => front.points),
      ...columns.flatMap(column => [column.top, ...column.cliffs.map(cliff => cliff.points)])];

    const placedFlags = [];
    const flags = groups.map(group => {
      const brink = Math.max(heights.at(-1)[group.at - 1], heights.at(-1)[group.at]);
      const anchor = at(group.at * pitch, brink, PLOT.depth / 2);
      const stemTop = at(group.at * pitch, brink, PLOT.depth)[1] - markerExtent(MARKER_SIZE) - 2;
      const box = { x: anchor[0] + LABEL.flagInset, width: group.text.width, height: group.text.height,
        y: roundCoordinate(Math.min(anchor[1] - LABEL.flagRise, stemTop) - group.text.height) };
      for (let attempt = 0; attempt < 600; attempt++) {
        const label = rectangle(box, LABEL.clearance);
        const stem = rectangle({ x: anchor[0] - 1, y: box.y, width: 2, height: Math.max(0, stemTop - box.y) });
        const blocked = silhouettes.some(face => intersectParts(label, face).length || intersectParts(stem, face).length)
          || placedFlags.some(other => intersectParts(label, other.label).length || intersectParts(label, other.stem).length
            || intersectParts(stem, other.label).length);
        if (!blocked) {
          const flag = { ...group, anchor, box: { ...box }, label, stem };
          placedFlags.push(flag);
          return flag;
        }
        box.y = roundCoordinate(box.y - LABEL.step);
      }
      throw new TextFitError(`The ${eventLabel} ${categories[group.at]} flag cannot clear the landform and the other flags`);
    });

    const labelRight = offsetX - LABEL.gap * 2;
    const ordered = series.map((_, stratum) => stratum).filter(stratum => callouts[stratum]).map(stratum => {
      const period = firstPositive[stratum];
      const anchor = at(period * pitch + LABEL.gap, (heights[stratum][period] + heights[stratum + 1][period]) / 2);
      return { stratum, anchor, callout: callouts[stratum] };
    }).sort((a, b) => a.anchor[1] - b.anchor[1] || b.stratum - a.stratum);
    let bottom = -Infinity;
    const stacked = ordered.map(entry => {
      const desired = entry.anchor[1] - entry.callout.lineY;
      const y = Math.max(desired, bottom + ROWS.gap);
      bottom = y + entry.callout.height;
      return { ...entry, desired, y };
    });
    const shift = Math.max(0, (stacked.at(-1).y - stacked.at(-1).desired) / 2);
    const names = stacked.map(entry => ({ ...entry, x: labelRight, y: roundCoordinate(entry.y - shift) }));

    const periodY = offsetY + ROWS.tick + ROWS.gap / 2;
    const periodRowHeight = Math.max(...periodTexts.map(text => text.height));
    const totalY = periodY + periodRowHeight + ROWS.gap;
    const totalRowHeight = Math.max(totalHeading.height, ...totalTexts.map(text => text.height));
    return {
      offsetX, offsetY, pitch, plotWidth, fronts, columns, flags, names, silhouettes,
      periods: periodTexts.map((text, period) => ({ text, x: offsetX + (period + 0.5) * pitch, y: periodY })),
      totals: totalTexts.map((text, period) => ({ text, x: offsetX + (period + 0.5) * pitch, y: totalY })),
      totalHeading: { text: totalHeading, x: labelRight - CALLOUT.gap, y: totalY },
      key: { item: key, x: offsetX, y: totalY + totalRowHeight + ROWS.keyGap },
      ticks: categories.map((_, period) => offsetX + period * pitch).concat(offsetX + plotWidth),
    };
  };

  const initial = place(0, 0);
  const points = [
    ...initial.silhouettes.flat(),
    ...initial.ticks.map(x => [x, initial.offsetY + ROWS.tick]),
    ...initial.flags.flatMap(flag => plotAnnotationCorners(flag.box)),
    ...initial.names.flatMap(entry => rectangle({ x: entry.x - entry.callout.width, y: entry.y,
      width: entry.callout.width, height: entry.callout.height })),
    ...initial.periods.flatMap(period => rectangle({ x: period.x - period.text.width / 2, y: period.y,
      width: period.text.width, height: period.text.height })),
    ...initial.totals.flatMap(total => rectangle({ x: total.x - total.text.width / 2, y: total.y,
      width: total.text.width, height: total.text.height })),
    ...rectangle({ x: initial.totalHeading.x - initial.totalHeading.text.width, y: initial.totalHeading.y,
      width: initial.totalHeading.text.width, height: initial.totalHeading.text.height }),
    ...rectangle({ x: initial.key.x, y: initial.key.y, width: key.width, height: key.height }),
  ];
  const minX = Math.min(...points.map(point => point[0])), maxX = Math.max(...points.map(point => point[0]));
  const minY = Math.min(...points.map(point => point[1])), maxY = Math.max(...points.map(point => point[1]));
  const margin = 16;
  return {
    ...place(roundCoordinate(margin - minX), roundCoordinate(margin - minY)),
    strata: series.length,
    width: evenCeil(maxX - minX + margin * 2), height: evenCeil(maxY - minY + margin * 2),
  };
}

export function CliffStrataBody({ layout, options }) {
  const theme = useTheme();
  const base = rampColors(options.accent ?? theme.colors.accent, layout.strata, { faintest: 0.62, deepest: 0, theme });
  const paint = (stratum, phase) => phase === "after" ? mixHex(base[stratum], theme.colors.edge, AFTER_FADE) : base[stratum];
  const treatment = styleGeometry({ ...theme.options, ...SOLID_TREATMENT });
  const keyColor = paint(layout.strata - 1, "after");
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height}
      fill={theme.colors.soft} border={false} finish="flat" lift={false} />
    {layout.columns.map(column => <g key={column.period}>
      {column.cliffs.filter(cliff => cliff.stratum !== column.crest).map(cliff => <StyleShape key={cliff.stratum}
        points={cliff.points} color={prismFaceFills(paint(cliff.stratum, cliff.phase), theme).right}
        treatment={treatment} radius={SOLID_FACE_RADIUS} light="upright" />)}
      <StyleSolid color={paint(column.crest, column.phase)} treatment={treatment} faces={{
        top: column.top,
        sides: column.cliffs.filter(cliff => cliff.stratum === column.crest)
          .map(cliff => ({ facing: "right", points: cliff.points })),
      }} />
    </g>)}
    {layout.fronts.map((front, index) => <StyleShape key={index} points={front.points}
      color={paint(front.stratum, front.phase)} treatment={treatment} radius={SOLID_FACE_RADIUS} light="upright" />)}
    {layout.ticks.map(x => <Connector key={x} x1={x} y1={layout.offsetY} x2={x} y2={layout.offsetY + ROWS.tick}
      lineWidth={1} head={false} />)}
    {layout.periods.map((period, index) => <TextLines key={index} textLines={period.text}
      x={period.x} y={period.y} anchor="middle" textColor={theme.colors.muted} />)}
    <TextLines textLines={layout.totalHeading.text} x={layout.totalHeading.x} y={layout.totalHeading.y}
      anchor="end" textColor={theme.colors.strong} />
    {layout.totals.map((total, index) => <TextLines key={index} textLines={total.text}
      x={total.x} y={total.y} anchor="middle" textColor={theme.colors.strong} />)}
    <LegendItem legendItem={layout.key.item} x={layout.key.x} y={layout.key.y} color={keyColor} />
    {layout.names.map(entry => <Callout key={entry.stratum} callout={entry.callout} x={entry.x} y={entry.y}
      side="left" anchorX={entry.anchor[0]} anchorY={entry.anchor[1]} lineWidth={1.5} />)}
    {layout.flags.map(flag => <g key={flag.at}>
      <Connector x1={flag.anchor[0]} y1={flag.anchor[1]} x2={flag.anchor[0]} y2={flag.box.y}
        lineWidth={1.5} head={false} />
      <Marker x={flag.anchor[0]} y={flag.anchor[1]} size={MARKER_SIZE} color={base[flag.members.at(-1)]} />
      <PlotAnnotation x={flag.box.x} y={flag.box.y} width={flag.box.width} height={flag.box.height}>
        <TitleBlock titleBlock={flag.text} x={flag.box.x} y={flag.box.y} />
      </PlotAnnotation>
    </g>)}
  </g>;
}

import React from "react";
import {
  englishLabels,
  monotoneTangents,
  Connector,
  Surface,
  TextLines,
  TitleBlock,
  TextFitError,
  TYPE_SCALE,
  measureLines,
  wrapLines,
  wrapTitleBlock,
  amountFormatter,
  sumAmounts,
  spreadLabels,
  styleGeometry,
  styleText,
  seriesColors,
  rampColors,
  textOn,
  roundCoordinate,
  useTheme,
} from "svgdiagram-ai/kit";

// The plot field's base size before the typography scale; periods divide its width evenly from edge to edge, and the
// largest period total fills its height.
const PLOT = Object.freeze({ width: 640, height: 300 });
// Widest wrap for a period label and the total under it, before the typography scale.
const PERIOD = Object.freeze({ maxWidth: 80 });
// Surface-colored line drawn on each boundary between neighbouring bands.
const SEAM = Object.freeze({ width: 1.5 });
// Surface-colored hairline across the stream at each period, where every thickness is exact.
const SECTION = Object.freeze({ width: 1, opacity: 0.4 });
// A name inside its band: the clear space kept around it, and the spacing of the samples that search the band for room.
const NAME = Object.freeze({ padX: 10, padY: 3, step: 2 });
// The amounts at both ends: the run of a leader from the plot edge, the gap it keeps from the plot and its label, the
// gap between stacked labels, and the gap between an amount and a name that joins it.
const END_LABEL = Object.freeze({ leader: 18, clearance: 3, gap: 4, nameGap: 6 });
// With one accent, the top band is mixed this far toward the card surface and the bottom band is the accent itself.
const RAMP = Object.freeze({ faintest: 0.78 });

// Every boundary from the top: levels[k][i] is the y where band k starts in period i, slopes[k][i] its tangent there.
// A boundary is the sum of the bands above it around the centered midline, so each band between two boundaries is
// exactly its own monotone curve.
function streamBoundaries({ series, totals, pitch, center, unitHeight }) {
  const tangents = series.map((entry) => monotoneTangents(entry.values.map((_, i) => i * pitch), entry.values.map((amount) => amount * unitHeight)));
  const levels = [totals.map((total) => center - (total * unitHeight) / 2)];
  const slopes = [totals.map((_, i) => -tangents.reduce((sum, row) => sum + row[i], 0) / 2)];
  series.forEach((_, k) => {
    levels.push(totals.map((_, i) => levels[0][i] + sumAmounts(series.slice(0, k + 1).map((entry) => entry.values[i])) * unitHeight));
    slopes.push(slopes[k].map((slope, i) => slope + tangents[k][i]));
  });
  return { levels, slopes };
}

// The cubic segments of one boundary, one per pair of neighbouring periods.
function boundarySegments(xs, level, slope, pitch) {
  return xs.slice(1).map((x, i) => ({
    from: [xs[i], level[i]],
    leave: [xs[i] + pitch / 3, level[i] + (slope[i] * pitch) / 3],
    arrive: [x - pitch / 3, level[i + 1] - (slope[i + 1] * pitch) / 3],
    to: [x, level[i + 1]],
  }));
}

// The y of one boundary at any x inside the plot.
function boundaryAt(xs, level, slope, pitch) {
  return (x) => {
    const i = Math.min(xs.length - 2, Math.max(0, Math.floor((x - xs[0]) / pitch)));
    const s = (x - xs[i]) / pitch;
    const s2 = s * s;
    const s3 = s2 * s;
    return (2 * s3 - 3 * s2 + 1) * level[i] + (s3 - 2 * s2 + s) * pitch * slope[i] + (3 * s2 - 2 * s3) * level[i + 1] + (s3 - s2) * pitch * slope[i + 1];
  };
}

// Where a box of boxWidth has the most height inside a band: the clear height it finds, and the box's center.
function widestRoom(upperAt, lowerAt, left, right, boxWidth) {
  const span = Math.ceil(boxWidth / NAME.step);
  const count = Math.floor((right - left) / NAME.step) + 1;
  if (span >= count) return null;
  const samples = Array.from({ length: count }, (_, j) => {
    const x = left + j * NAME.step;
    return { x, upper: upperAt(x), lower: lowerAt(x) };
  });
  let best = null;
  for (let start = 0; start + span < count; start += 1) {
    let upper = -Infinity;
    let lower = Infinity;
    for (let j = start; j <= start + span; j += 1) {
      upper = Math.max(upper, samples[j].upper);
      lower = Math.min(lower, samples[j].lower);
    }
    if (!best || lower - upper > best.room) {
      best = { room: lower - upper, x: (samples[start].x + samples[start + span].x) / 2, y: (upper + lower) / 2 };
    }
  }
  return best;
}

// One column of end labels beside the plot, each as near its band's end as the stack allows.
function stackEndLabels(labels, top, bottom) {
  const tops = spreadLabels(labels.map((label) => ({ center: label.anchor, height: label.height })), { top, bottom, gap: END_LABEL.gap });
  return labels.map((label, i) => ({ ...label, top: tops[i], anchor: roundCoordinate(label.anchor), line: roundCoordinate(tops[i] + label.height / 2) }));
}

const stackHeight = (labels) => labels.reduce((sum, label) => sum + label.height + END_LABEL.gap, -END_LABEL.gap);
const widestLabel = (labels) => Math.max(0, ...labels.map((label) => label.width));

export function layoutStreamGraph({ categories, series, prefix, suffix }, measureText, options, localize = englishLabels) {
  const { padding, gap, textScale } = styleGeometry(options);
  const style = styleText(options);
  const totals = categories.map((_, i) => sumAmounts(series.map((entry) => entry.values[i])));
  const format = amountFormatter([...series.flatMap((entry) => entry.values), ...totals], { prefix, suffix }, localize.language);

  const periods = categories.map((category, i) => wrapTitleBlock(
    { title: category, description: format(totals[i]) },
    { maxWidth: PERIOD.maxWidth * textScale, wordCap: 480, measureText, style },
  ));
  const periodWidth = Math.max(...periods.map((block) => block.width));
  const periodHeight = Math.max(...periods.map((block) => block.height));
  const names = series.map((entry) => measureLines([entry.name], { style: style.title, measureText }));
  // Each band's highest amount and the first period that reaches it.
  const peaks = series.map((entry) => {
    const highest = Math.max(...entry.values);
    return measureLines([`${format(highest)} · ${categories[entry.values.indexOf(highest)]}`], { style: TYPE_SCALE.small, measureText });
  });
  const amount = (value) => measureLines([format(value)], { style: style.description, measureText });

  const plotWidth = Math.max(PLOT.width * textScale, (periodWidth + gap) * (categories.length - 1));
  const pitch = plotWidth / (categories.length - 1);
  const largestTotal = Math.max(...totals);
  const top = padding;

  // The bands and their labels for one plot height. A name sits inside its band where the band has room, with the
  // band's highest amount under it when that fits too; a band too thin for its name is named beside its last amount,
  // or beside its first when it has ended.
  const place = (plotHeight) => {
    const { levels, slopes } = streamBoundaries({ series, totals, pitch, center: top + plotHeight / 2, unitHeight: plotHeight / largestTotal });
    const offsets = categories.map((_, i) => i * pitch);
    const at = levels.map((level, k) => boundaryAt(offsets, level, slopes[k], pitch));
    const inside = series.map((_, k) => {
      const fit = (blocks) => {
        const height = blocks.reduce((sum, block) => sum + block.height, 0);
        const room = widestRoom(at[k], at[k + 1], 0, plotWidth, Math.max(...blocks.map((block) => block.width)) + NAME.padX * 2);
        return room && room.room >= height + NAME.padY * 2 ? { blocks, offset: room.x, top: room.y - height / 2 } : null;
      };
      return fit([names[k], peaks[k]]) || fit([names[k]]);
    });
    const hosts = series.map((entry, k) => {
      if (inside[k]) return null;
      if (entry.values.at(-1) > 0) return -1;
      if (entry.values[0] > 0) return 0;
      throw new TextFitError(`${JSON.stringify(entry.name)} is too thin to hold its name and is absent in the first and last period; shorten the name`);
    });
    const endLabels = (i) => series.flatMap((entry, k) => {
      if (!(entry.values.at(i) > 0)) return [];
      const value = amount(entry.values.at(i));
      const name = hosts[k] === i ? names[k] : null;
      return [{
        value,
        name,
        anchor: (levels[k].at(i) + levels[k + 1].at(i)) / 2,
        width: value.width + (name ? END_LABEL.nameGap + name.width : 0),
        height: Math.max(value.height, name ? name.height : 0),
      }];
    });
    const starts = endLabels(0);
    const ends = endLabels(-1);
    return { levels, slopes, inside, starts, ends, needed: Math.max(stackHeight(starts), stackHeight(ends)) };
  };
  const base = PLOT.height * textScale;
  const fitted = place(base);
  // The plot grows to hold every end label beside it; thicker bands only gain room, so no name leaves its band.
  const plotHeight = Math.max(base, fitted.needed);
  const { levels, slopes, inside, starts, ends } = plotHeight > base ? place(plotHeight) : fitted;
  const bottom = top + plotHeight;

  const startReach = starts.length ? widestLabel(starts) + END_LABEL.leader : 0;
  const x = padding + Math.max(startReach, periods[0].width / 2);
  const xs = categories.map((_, i) => x + i * pitch);
  const endLabelX = x + plotWidth + END_LABEL.leader;
  const periodTop = bottom + gap;
  const note = wrapLines(
    localize("Thickness is the amount, exact at each period · In a band: its highest amount · Under a period: the total"),
    { style: style.description, maxWidth: plotWidth, measureText },
  );
  const noteTop = periodTop + periodHeight + gap;
  const right = Math.max(ends.length ? endLabelX + widestLabel(ends) : 0, x + plotWidth + periods.at(-1).width / 2);

  return {
    x,
    top,
    bottom,
    plotWidth,
    xs: xs.map(roundCoordinate),
    segments: levels.map((level, k) => boundarySegments(xs, level, slopes[k], pitch)),
    sections: xs.map((_, i) => ({ top: roundCoordinate(levels[0][i]), bottom: roundCoordinate(levels.at(-1)[i]) })),
    names: inside.map((placed) => placed && { blocks: placed.blocks, x: roundCoordinate(x + placed.offset), top: roundCoordinate(placed.top) }),
    startLabels: stackEndLabels(starts, top, bottom),
    endLabels: stackEndLabels(ends, top, bottom),
    endLabelX,
    periods,
    periodTop,
    note,
    noteTop,
    width: roundCoordinate(right + padding),
    height: roundCoordinate(noteTop + note.height + padding),
  };
}

const point = ([x, y]) => `${roundCoordinate(x)} ${roundCoordinate(y)}`;
const forward = (segments) => segments.map((segment) => `C${point(segment.leave)} ${point(segment.arrive)} ${point(segment.to)}`).join(" ");
const backward = (segments) => [...segments].reverse().map((segment) => `C${point(segment.arrive)} ${point(segment.leave)} ${point(segment.from)}`).join(" ");
const boundaryPath = (segments) => `M${point(segments[0].from)} ${forward(segments)}`;
const bandPath = (upper, lower) => `${boundaryPath(upper)} L${point(lower.at(-1).to)} ${backward(lower)} Z`;

function streamPaints(count, options, theme) {
  if (options.colors === "palette") return seriesColors(count, { palette: options.palette || theme.colors.palette, theme });
  return rampColors(options.accent ?? theme.colors.accent, count, { faintest: RAMP.faintest, theme });
}

// An amount beside its band's end, reading away from the plot: the amount first, then the name of a band too thin to
// hold it.
function EndLabel({ label: { value, name, top, anchor, line, height }, edge, labelX, side, theme }) {
  const direction = side === "end" ? -1 : 1;
  const rowTop = (block) => roundCoordinate(top + (height - block.height) / 2);
  return (
    <g>
      <Connector x1={edge + direction * END_LABEL.clearance} y1={anchor} x2={labelX - direction * END_LABEL.clearance} y2={line} lineWidth={1} />
      <TextLines textLines={value} x={labelX} y={rowTop(value)} anchor={side} textColor={theme.colors.body} />
      {name && (
        <TextLines textLines={name} x={roundCoordinate(labelX + direction * (value.width + END_LABEL.nameGap))} y={rowTop(name)} anchor={side} textColor={theme.colors.strong} />
      )}
    </g>
  );
}

function BandName({ name: { blocks, x, top }, ink }) {
  let y = top;
  return (
    <g>
      {blocks.map((block, i) => {
        const blockTop = y;
        y += block.height;
        return <TextLines key={i} textLines={block} x={x} y={roundCoordinate(blockTop)} anchor="middle" textColor={ink} />;
      })}
    </g>
  );
}

export function StreamGraphBody({ layout: l, options }) {
  const theme = useTheme();
  const paints = streamPaints(l.names.length, options, theme);
  return (
    <g>
      <Surface x={0} y={0} width={l.width} height={l.height} fill={theme.colors.soft} border={false} finish="flat" lift={false} />
      {l.xs.map((x, i) => <Connector key={i} x1={x} y1={l.top} x2={x} y2={l.bottom} lineWidth={1} />)}
      {paints.map((paint, k) => <path key={k} d={bandPath(l.segments[k], l.segments[k + 1])} fill={paint} />)}
      {l.segments.slice(1, -1).map((segments, k) => (
        <path key={k} d={boundaryPath(segments)} fill="none" stroke={theme.colors.surface} strokeWidth={SEAM.width} strokeLinejoin="round" />
      ))}
      {l.sections.map((section, i) => (section.bottom > section.top ? (
        <path key={i} d={`M${l.xs[i]} ${section.top} L${l.xs[i]} ${section.bottom}`} fill="none" stroke={theme.colors.surface} strokeWidth={SECTION.width} strokeOpacity={SECTION.opacity} />
      ) : null))}
      {l.names.map((name, k) => (name ? <BandName key={k} name={name} ink={textOn(paints[k])} /> : null))}
      {l.startLabels.map((label, i) => <EndLabel key={i} label={label} edge={l.x} labelX={l.x - END_LABEL.leader} side="end" theme={theme} />)}
      {l.endLabels.map((label, i) => <EndLabel key={i} label={label} edge={l.x + l.plotWidth} labelX={l.endLabelX} side="start" theme={theme} />)}
      {l.periods.map((block, i) => <TitleBlock key={i} titleBlock={block} x={l.xs[i]} y={l.periodTop} anchor="middle" />)}
      <TextLines textLines={l.note} x={l.x} y={l.noteTop} textColor={theme.colors.muted} />
    </g>
  );
}

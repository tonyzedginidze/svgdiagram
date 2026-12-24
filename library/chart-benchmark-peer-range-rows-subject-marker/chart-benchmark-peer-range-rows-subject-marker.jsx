import React from "react";
import {
  englishLabels,
  Connector, Marker, PILL, Pill, Surface, TYPE_SCALE, TextFitError, TextLines, amountFormatter, evenCeil, flowRows, markerExtent,
  measureLines, measurePill, roundCoordinate, spreadLabels, styleGeometry, styleText, useTheme, valuePosition, wrapLines,
} from "svgdiagram-ai/kit";

// The metric name column at balanced typography, scaled with it: wrapped up to width, widened by wordCap for one long word.
const LABEL = Object.freeze({ width: 200, wordCap: 320 });
// One row's own scale: the shortest track, the share of the span left clear at each end so the bars' ends stay visible,
// the thickness of the peer range bar and the 25th–75th percentile band, and the median tick's length and weight.
const TRACK = Object.freeze({ length: 440, inset: 0.04, range: 8, quartiles: 16, tick: 26, tickWidth: 2 });
// The subject's marker and the value pill above it, with the gap between them.
const SUBJECT = Object.freeze({ marker: "md", pill: "sm", gap: 4 });
// Values under the track: their gap below the tick, the least space between neighbours, and the offset beyond which a
// value that had to move draws a leader back to its point.
const VALUES = Object.freeze({ gap: 6, spacing: 10, leaderAfter: 2 });
// The better-direction hint under a metric's name: its gap below the name, then an arrow of this length after the
// caption.
const HINT = Object.freeze({ top: 2, arrow: 16, gap: 6 });
// The legend: each swatch this wide and the gap before its text, the gap between entries, and the widest an entry wraps
// to (widened by wordCap for one long word).
const SWATCH = Object.freeze({ width: 22, gap: 8, itemGap: 22, rowGap: 6, maxWidth: 260, wordCap: 320 });

const BETTER_TEXT = Object.freeze({ higher: "Higher is better", lower: "Lower is better" });
const SCALE_NOTE = "Each row has its own scale, spanning its peer range and subject value";

function rowAmounts(metric) {
  return [metric.start, metric.lowerQuartile, metric.median, metric.upperQuartile, metric.end].filter((amount) => amount !== undefined);
}

// The row's own scale runs from the lowest to the highest of its peer range and subject value.
function rowProjection(metric, trackLeft, trackLength) {
  const low = Math.min(metric.start, metric.value),
    high = Math.max(metric.end, metric.value);
  return (amount) => roundCoordinate(trackLeft + trackLength * (low === high ? 0.5 : TRACK.inset + valuePosition(amount, low, high) * (1 - 2 * TRACK.inset)));
}

function requireDistinctPositions(metric, index, at) {
  const fields = ["start", "lowerQuartile", "median", "upperQuartile", "end", "value"].filter((field) => metric[field] !== undefined);
  fields.forEach((first, i) => fields.slice(i + 1).forEach((second) => {
    if (metric[first] !== metric[second] && at(metric[first]) === at(metric[second])) {
      throw new TextFitError(`metrics[${index}].${first} (${metric[first]}) and ${second} (${metric[second]}) collapse at x=${at(metric[first])} on the row's scale`);
    }
  }));
}

// One value caption per distinct peer amount, so coinciding amounts (a median equal to the maximum) share one caption;
// the median's caption is bold.
function peerCaptions(metric, format, at, measureText) {
  const amounts = [...new Set(rowAmounts(metric))];
  return amounts.map((amount) => {
    const median = amount === metric.median;
    const text = measureLines([format(amount)], { style: median ? TYPE_SCALE.smallStrong : TYPE_SCALE.small, measureText });
    const x = at(amount);
    const align = amount === metric.start && !median ? "start" : amount === metric.end && !median ? "end" : "middle";
    const preferred = align === "start" ? x : align === "end" ? x - text.width : x - text.width / 2;
    const reach = median ? TRACK.tick : amount === metric.lowerQuartile || amount === metric.upperQuartile ? TRACK.quartiles : TRACK.range;
    return { amount, median, text, x, preferred, reach };
  });
}

function trackLengthFor(metrics, formats, measureText) {
  const needed = metrics.map((metric, i) => {
    const captions = [...new Set(rowAmounts(metric))].map((amount) => measureLines([formats[i](amount)], { style: TYPE_SCALE.smallStrong, measureText }).width);
    return captions.reduce((sum, width) => sum + width, 0) + VALUES.spacing * (captions.length - 1);
  });
  return evenCeil(Math.max(TRACK.length, ...needed));
}

export function layoutBenchmark({ subjectLabel, peerLabel, metrics }, measureText, options, localize = englishLabels) {
  const treatment = styleGeometry(options),
    style = styleText(options),
    { padding, gap, textScale } = treatment,
    markerReach = markerExtent(SUBJECT.marker),
    quartiles = metrics[0].lowerQuartile !== undefined;
  const formats = metrics.map((m) => amountFormatter([...rowAmounts(m), m.value], { prefix: m.prefix, suffix: m.suffix }, localize.language));
  const names = metrics.map((m) => wrapLines(m.label, { style: style.title, maxWidth: LABEL.width * textScale, wordCap: LABEL.wordCap * textScale, measureText }));
  const hints = metrics.map((m) => m.better && measureLines([localize(BETTER_TEXT[m.better])], { style: TYPE_SCALE.small, measureText }));
  const labelWidth = Math.ceil(Math.max(...names.map((n) => n.width), ...hints.map((h) => (h ? h.width + HINT.gap + HINT.arrow : 0))));
  const trackLeft = padding + labelWidth + gap * 2,
    trackLength = trackLengthFor(metrics, formats, measureText);
  let y = padding,
    right = trackLeft + trackLength;
  const rows = metrics.map((metric, index) => {
    const at = rowProjection(metric, trackLeft, trackLength);
    requireDistinctPositions(metric, index, at);
    const valueText = formats[index](metric.value);
    if (valueText.length > PILL.maxLength) throw new TextFitError(`metrics[${index}].value reads ${valueText}, longer than ${PILL.maxLength} characters; use a shorter unit or magnitude`);
    const pill = measurePill(valueText, { size: SUBJECT.pill, measureText });
    const captions = peerCaptions(metric, formats[index], at, measureText);
    const lefts = spreadLabels(captions.map((c) => ({ center: c.preferred + c.text.width / 2, height: c.text.width })), { top: trackLeft - gap, gap: VALUES.spacing });
    captions.forEach((c, i) => {
      c.left = lefts[i];
      c.moved = Math.abs(lefts[i] - c.preferred) > VALUES.leaderAfter;
    });
    const name = names[index],
      hint = hints[index],
      labelBlock = name.height + (hint ? HINT.top + hint.height : 0),
      above = pill.height + SUBJECT.gap + markerReach,
      below = TRACK.tick / 2 + VALUES.gap + TYPE_SCALE.small.lineSpacing;
    const trackY = roundCoordinate(y + Math.max(above, labelBlock / 2));
    const value = at(metric.value);
    const row = {
      metric, name, hint, pill, captions, trackY, value,
      top: y,
      start: at(metric.start),
      end: at(metric.end),
      median: at(metric.median),
      quartiles: quartiles && { lower: at(metric.lowerQuartile), upper: at(metric.upperQuartile) },
      pillX: roundCoordinate(Math.max(trackLeft - gap, value - pill.width / 2)),
      pillY: roundCoordinate(trackY - markerReach - SUBJECT.gap - pill.height),
      labelY: roundCoordinate(trackY - labelBlock / 2),
      valuesY: roundCoordinate(trackY + TRACK.tick / 2 + VALUES.gap),
    };
    right = Math.max(right, row.pillX + row.pill.width, value + markerReach, ...captions.map((c) => c.left + c.text.width));
    y = Math.max(trackY + below, row.labelY + labelBlock) + gap;
    return row;
  });
  const legendEntries = [
    { kind: "range", label: localize("{0}, min–max", [peerLabel]) },
    ...(quartiles ? [{ kind: "quartiles", label: localize("25th–75th percentile") }] : []),
    { kind: "median", label: localize("Median") },
    { kind: "subject", label: subjectLabel },
  ].map((entry) => {
    const text = wrapLines(entry.label, { style: TYPE_SCALE.small, maxWidth: SWATCH.maxWidth, wordCap: SWATCH.wordCap, measureText });
    return { ...entry, text, width: SWATCH.width + SWATCH.gap + Math.ceil(text.width), height: Math.max(markerReach * 2, text.height) };
  });
  const legendRowHeight = Math.max(...legendEntries.map((entry) => entry.height));
  const legend = flowRows(legendEntries, { maxWidth: right - padding, gap: SWATCH.itemGap, rowGap: SWATCH.rowGap, rowHeight: legendRowHeight });
  const legendY = y,
    note = measureLines([localize(SCALE_NOTE)], { style: TYPE_SCALE.small, measureText }),
    noteY = legendY + legend.height + gap / 2;
  right = Math.max(right, padding + legend.width, padding + note.width);
  return {
    width: evenCeil(right + padding),
    height: evenCeil(noteY + note.height + padding),
    padding,
    gap,
    trackLeft,
    trackLength,
    rows,
    legend,
    legendY,
    legendRowHeight,
    note,
    noteY,
  };
}

function PeerRange({ x1, x2, y }) {
  const theme = useTheme();
  return <rect x={x1} y={y - TRACK.range / 2} width={Math.max(0, x2 - x1)} height={TRACK.range} fill={theme.colors.rule} />;
}

function QuartileBand({ x1, x2, y }) {
  const theme = useTheme();
  return <rect x={x1} y={y - TRACK.quartiles / 2} width={Math.max(0, x2 - x1)} height={TRACK.quartiles} fill={theme.colors.faint} />;
}

function MedianTick({ x, y }) {
  const theme = useTheme();
  return <Connector x1={x} y1={y - TRACK.tick / 2} x2={x} y2={y + TRACK.tick / 2} lineWidth={TRACK.tickWidth} color={theme.colors.strong} />;
}

function Hint({ row, x }) {
  const theme = useTheme(),
    top = row.labelY + row.name.height + HINT.top,
    arrowY = roundCoordinate(top + row.hint.height / 2),
    arrowLeft = x + Math.ceil(row.hint.width) + HINT.gap,
    higher = row.metric.better === "higher";
  return (
    <g>
      <TextLines textLines={row.hint} x={x} y={top} textColor={theme.colors.muted} />
      <Connector x1={higher ? arrowLeft : arrowLeft + HINT.arrow} y1={arrowY} x2={higher ? arrowLeft + HINT.arrow : arrowLeft} y2={arrowY} head lineWidth={1} color={theme.colors.muted} />
    </g>
  );
}

function LegendSwatch({ kind, x, y, accent }) {
  const center = roundCoordinate(x + SWATCH.width / 2);
  if (kind === "range") return <PeerRange x1={x} x2={x + SWATCH.width} y={y} />;
  if (kind === "quartiles") return <QuartileBand x1={x} x2={x + SWATCH.width} y={y} />;
  if (kind === "median") return <MedianTick x={center} y={y} />;
  return <Marker x={center} y={y} size={SUBJECT.marker} color={accent} />;
}

export function BenchmarkBody({ layout: l, options }) {
  const theme = useTheme(),
    accent = options.accent ?? theme.colors.accent;
  return (
    <g>
      <Surface x={0} y={0} width={l.width} height={l.height} fill={theme.colors.soft} border={false} finish="flat" />
      {l.rows.map((r, i) => (
        <g key={i} data-metric-index={i}>
          {i > 0 && <Connector x1={l.padding} y1={roundCoordinate(r.top - l.gap / 2)} x2={l.width - l.padding} y2={roundCoordinate(r.top - l.gap / 2)} lineWidth={1} color={theme.colors.edge} />}
          <TextLines textLines={r.name} x={l.padding} y={r.labelY} />
          {r.hint && <Hint row={r} x={l.padding} />}
          <Connector x1={l.trackLeft} y1={r.trackY} x2={l.trackLeft + l.trackLength} y2={r.trackY} lineWidth={1} color={theme.colors.edge} />
          <PeerRange x1={r.start} x2={r.end} y={r.trackY} />
          {r.quartiles && <QuartileBand x1={r.quartiles.lower} x2={r.quartiles.upper} y={r.trackY} />}
          <MedianTick x={r.median} y={r.trackY} />
          {r.captions.map((c, j) => (
            <g key={j}>
              {c.moved && <Connector x1={c.x} y1={r.trackY + c.reach / 2} x2={roundCoordinate(c.left + c.text.width / 2)} y2={r.valuesY} lineWidth={1} color={theme.colors.rule} />}
              <TextLines textLines={c.text} x={roundCoordinate(c.left)} y={r.valuesY} textColor={c.median ? theme.colors.strong : theme.colors.muted} />
            </g>
          ))}
          <Marker x={r.value} y={r.trackY} size={SUBJECT.marker} color={accent} />
          <Pill pill={r.pill} x={r.pillX} y={r.pillY} color={accent} variant="solid" />
        </g>
      ))}
      {l.legend.lines.map((line, i) => line.items.map(({ item, x }) => {
        const left = l.padding + x,
          cy = roundCoordinate(l.legendY + line.y + l.legendRowHeight / 2);
        return (
          <g key={`${i}-${item.kind}`}>
            <LegendSwatch kind={item.kind} x={left} y={cy} accent={accent} />
            <TextLines textLines={item.text} x={left + SWATCH.width + SWATCH.gap} y={roundCoordinate(cy - item.text.height / 2)} />
          </g>
        );
      }))}
      <TextLines textLines={l.note} x={l.padding} y={l.noteY} textColor={theme.colors.muted} />
    </g>
  );
}

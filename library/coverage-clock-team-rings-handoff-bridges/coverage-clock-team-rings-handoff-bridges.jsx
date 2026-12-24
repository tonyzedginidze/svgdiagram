import React from "react";
import {
  englishLabels,
  Connector,
  DASHES,
  Icon,
  LINE_WIDTHS,
  STATUS_TONES,
  TYPE_SCALE,
  TextFitError,
  TextLines,
  accentTint,
  anyBoxesOverlap,
  itemColors,
  measureLines,
  mixHex,
  placeRadialLabel,
  pointOnCircle,
  radialBounds,
  roundCoordinate,
  sectorPath,
  useTheme,
  wrapLines,
} from "svgdiagram-ai/kit";

export const DAY_MINUTES = 1440;
const MINUTES_PER_DEGREE = DAY_MINUTES / 360;

// The hour face inside the innermost ring: numeral radius and the tick band, longer every third hour.
const FACE = Object.freeze({ numerals: 58, tickOuter: 82, tickInner: 76, majorInner: 71, numeralEvery: 3 });
// A team's ring: where the innermost starts, each ring's width, the clear band between rings, and an arc's end rounding.
const RING = Object.freeze({ inner: 92, width: 24, gap: 16, corner: 7 });
// The bridge joining two rings over a shared window: how far it flares along a ring that continues past the window,
// and how far it tucks under each ring so no seam shows.
const BRIDGE = Object.freeze({ flare: 6, tuck: 0.5 });
// Local night on every track, in that team's own clock, and the moon that marks it.
const NIGHT = Object.freeze({ start: 22 * 60, length: 8 * 60, icon: "tabler:moon", iconSize: 14, clearance: 90 });
// A label's leader: its gap from the mark, how far it runs past the dial, and the label's gap from its end.
const LEADER = Object.freeze({ clear: 3, reach: 16, offset: 6 });
const LABEL = Object.freeze({ gap: 6, rowGap: 0 });
const MARGIN = 8;
const FOOTNOTE_GAP = 14;

const wrapDay = (minute) => ((minute % DAY_MINUTES) + DAY_MINUTES) % DAY_MINUTES;
const minutesOf = (time) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
const angleOf = (minute) => minute / MINUTES_PER_DEGREE;

// Every stretch of the day, to the minute, where test holds, each as { start, length } and allowed to run past midnight.
function dayRuns(test) {
  const held = Array.from({ length: DAY_MINUTES }, (_, minute) => test(minute));
  if (held.every(Boolean)) return [{ start: 0, length: DAY_MINUTES }];
  const runs = [];
  for (let minute = 0; minute < DAY_MINUTES; minute++) {
    if (!held[minute] || held[wrapDay(minute - 1)]) continue;
    let length = 1;
    while (held[wrapDay(minute + length)]) length++;
    runs.push({ start: minute, length });
  }
  return runs;
}

// What the supplied rings cover: each ring's span, the windows two rings share, the stretches nobody covers, the
// stretches each ring covers alone, and the most rings on at one moment.
export function coverageOf(rings) {
  const spans = rings.map((ring) => ({ start: minutesOf(ring.start), length: wrapDay(minutesOf(ring.end) - minutesOf(ring.start)) }));
  const active = (index, minute) => wrapDay(minute - spans[index].start) < spans[index].length;
  const count = (minute) => spans.filter((_, index) => active(index, minute)).length;
  const overlaps = spans.flatMap((_, first) =>
    spans.flatMap((__, second) => (second > first ? dayRuns((minute) => active(first, minute) && active(second, minute)).map((run) => ({ ...run, first, second })) : [])),
  );
  let most = 0;
  for (let minute = 0; minute < DAY_MINUTES; minute++) most = Math.max(most, count(minute));
  return {
    spans,
    active,
    overlaps,
    gaps: dayRuns((minute) => count(minute) === 0),
    solos: spans.map((_, index) => dayRuns((minute) => active(index, minute) && count(minute) === 1)),
    most,
  };
}

const clockText = (minute) => {
  const time = wrapDay(minute);
  return `${String(Math.floor(time / 60)).padStart(2, "0")}:${String(time % 60).padStart(2, "0")}`;
};
const rangeText = ({ start, length }, shift = 0) => `${clockText(start + shift)}–${clockText(start + length + shift)}`;
const durationText = (length, localize) => [Math.floor(length / 60) && localize("{0} h", [Math.floor(length / 60)]), length % 60 && localize("{0} min", [length % 60])].filter(Boolean).join(" ");
function offsetText(timeReference, offset) {
  const [hours, minutes] = [Math.floor(Math.abs(offset) / 60), Math.abs(offset) % 60];
  return `${timeReference}${offset < 0 ? "-" : "+"}${hours}${minutes ? `:${String(minutes).padStart(2, "0")}` : ""}`;
}

const polar = (radius, angle) => pointOnCircle({ cx: 0, cy: 0, radius, angle }).join(" ");
const arcDegrees = (length, radius) => (length / radius) * (180 / Math.PI);
const largeArc = (sweep) => (sweep > 180 ? 1 : 0);

// A ring segment with exact start and end angles whose four corners round inward by their own radius, so an end that
// a bridge meets stays square on that side.
function ringSegmentPath({ inner, outer, start, end, corners }) {
  const { outerStart, outerEnd, innerEnd, innerStart } = corners;
  const outerFrom = start + arcDegrees(outerStart, outer);
  const outerTo = end - arcDegrees(outerEnd, outer);
  const innerFrom = start + arcDegrees(innerStart, inner);
  const innerTo = end - arcDegrees(innerEnd, inner);
  return [
    `M${polar(outer, outerFrom)}A${outer} ${outer} 0 ${largeArc(outerTo - outerFrom)} 1 ${polar(outer, outerTo)}`,
    outerEnd ? `Q${polar(outer, end)} ${polar(outer - outerEnd, end)}` : "",
    `L${polar(inner + innerEnd, end)}`,
    innerEnd ? `Q${polar(inner, end)} ${polar(inner, innerTo)}` : "",
    `A${inner} ${inner} 0 ${largeArc(innerTo - innerFrom)} 0 ${polar(inner, innerFrom)}`,
    innerStart ? `Q${polar(inner, start)} ${polar(inner + innerStart, start)}` : "",
    `L${polar(outer - outerStart, start)}`,
    outerStart ? `Q${polar(outer, start)} ${polar(outer, outerFrom)}` : "",
    "Z",
  ].join("");
}

// The bridge between an inner ring's outer edge and an outer ring's inner edge over an exact window, flaring into a
// ring wherever that ring's arc continues past the window.
function bridgePath({ inner, outer, start, end, flares }) {
  const { innerStart, innerEnd, outerStart, outerEnd } = flares;
  const innerFrom = start - arcDegrees(innerStart, inner);
  const innerTo = end + arcDegrees(innerEnd, inner);
  const outerFrom = start - arcDegrees(outerStart, outer);
  const outerTo = end + arcDegrees(outerEnd, outer);
  return [
    `M${polar(inner, innerFrom)}`,
    innerStart ? `Q${polar(inner, start)} ${polar(inner + innerStart, start)}` : "",
    `L${polar(outer - outerStart, start)}`,
    outerStart ? `Q${polar(outer, start)} ${polar(outer, outerFrom)}` : "",
    `A${outer} ${outer} 0 ${largeArc(outerTo - outerFrom)} 1 ${polar(outer, outerTo)}`,
    outerEnd ? `Q${polar(outer, end)} ${polar(outer - outerEnd, end)}` : "",
    `L${polar(inner + innerEnd, end)}`,
    innerEnd ? `Q${polar(inner, end)} ${polar(inner, innerTo)}` : "",
    `A${inner} ${inner} 0 ${largeArc(innerTo - innerFrom)} 0 ${polar(inner, innerFrom)}`,
    "Z",
  ].join("");
}

function labelBlock(title, rows, measureText) {
  const heading = measureLines([title], { style: TYPE_SCALE.title, measureText });
  const details = rows.map((row) => measureLines([row], { style: TYPE_SCALE.small, measureText }));
  return {
    heading,
    details,
    width: Math.max(heading.width, ...details.map((detail) => detail.width)),
    height: heading.height + details.reduce((sum, detail) => sum + LABEL.rowGap + detail.height, 0),
  };
}

const runMiddle = ({ start, length }) => start + length / 2;
const longestRun = (runs) => runs.reduce((longest, run) => (run.length > longest.length ? run : longest));

export function layoutCoverageClock({ rings, timeReference, overlapLabel, gapLabel, footnote }, measureText, localize = englishLabels) {
  const coverage = coverageOf(rings);
  const { spans, active, overlaps, gaps, solos } = coverage;
  const tracks = rings.map((ring, index) => {
    const inner = RING.inner + index * (RING.width + RING.gap);
    const span = spans[index];
    const corners = { outerStart: RING.corner, outerEnd: RING.corner, innerEnd: RING.corner, innerStart: RING.corner };
    for (const overlap of overlaps) {
      if (overlap.first !== index && overlap.second !== index) continue;
      const edge = (overlap.first === index ? overlap.second : overlap.first) > index ? "outer" : "inner";
      if (overlap.start === span.start) corners[`${edge}Start`] = 0;
      if (wrapDay(overlap.start + overlap.length) === wrapDay(span.start + span.length)) corners[`${edge}End`] = 0;
    }
    const nightStart = wrapDay(NIGHT.start - ring.offset);
    const nightMiddle = nightStart + NIGHT.length / 2;
    return {
      inner,
      outer: inner + RING.width,
      start: angleOf(span.start),
      end: angleOf(span.start + span.length),
      corners,
      night: { start: angleOf(nightStart), end: angleOf(nightStart + NIGHT.length) },
      moon: [-NIGHT.clearance, 0, NIGHT.clearance].some((shift) => active(index, nightMiddle + shift)) ? null : angleOf(nightMiddle),
    };
  });
  const dialOuter = tracks.at(-1).outer;
  const bridges = overlaps.map((overlap) => {
    const [low, high] = [Math.min(overlap.first, overlap.second), Math.max(overlap.first, overlap.second)];
    const flare = (index, minute) => (active(index, minute) ? BRIDGE.flare : 0);
    return {
      first: overlap.first,
      second: overlap.second,
      inner: tracks[low].outer - BRIDGE.tuck,
      outer: tracks[high].inner + BRIDGE.tuck,
      start: angleOf(overlap.start),
      end: angleOf(overlap.start + overlap.length),
      flares: {
        innerStart: flare(low, overlap.start - 1),
        innerEnd: flare(low, overlap.start + overlap.length),
        outerStart: flare(high, overlap.start - 1),
        outerEnd: flare(high, overlap.start + overlap.length),
      },
    };
  });
  const wedges = gaps.map((gap) => ({ start: angleOf(gap.start), end: angleOf(gap.start + gap.length) }));

  const referenceRange = (run) => `${rangeText(run)} ${timeReference}`;
  const callouts = [
    ...rings.map((ring, index) => ({
      angle: angleOf(runMiddle(longestRun(solos[index]))),
      markOuter: tracks[index].outer,
      block: labelBlock(ring.name, [referenceRange(spans[index]), ...(ring.offset ? [`${rangeText(spans[index], ring.offset)} ${offsetText(timeReference, ring.offset)}`] : [])], measureText),
    })),
    ...overlaps.map((overlap) => ({
      angle: angleOf(runMiddle(overlap)),
      markOuter: tracks[Math.max(overlap.first, overlap.second)].outer,
      block: labelBlock(overlapLabel, [durationText(overlap.length, localize), referenceRange(overlap)], measureText),
    })),
    ...gaps.map((gap) => ({ angle: angleOf(runMiddle(gap)), markOuter: dialOuter, block: labelBlock(gapLabel, [durationText(gap.length, localize), referenceRange(gap)], measureText) })),
  ].map((callout) => {
    const [x, y] = pointOnCircle({ cx: 0, cy: 0, radius: dialOuter + LEADER.reach, angle: callout.angle });
    const [fromX, fromY] = pointOnCircle({ cx: 0, cy: 0, radius: callout.markOuter + LEADER.clear, angle: callout.angle });
    const box = placeRadialLabel({ x, y, angle: callout.angle, offset: LEADER.offset, width: callout.block.width, height: callout.block.height, discs: [{ x: 0, y: 0, radius: dialOuter + LEADER.clear }] });
    return { ...callout, x, y, fromX, fromY, box };
  });
  if (anyBoxesOverlap(callouts.map((callout) => callout.box), LABEL.gap)) throw new TextFitError("The labels around the dial collide; shorten the names or space the windows further apart");

  const numerals = Array.from({ length: 24 / FACE.numeralEvery }, (_, index) => {
    const hour = index * FACE.numeralEvery;
    return { angle: angleOf(hour * 60), text: measureLines([String(hour).padStart(2, "0")], { style: TYPE_SCALE.small, measureText }) };
  });
  const center = measureLines([timeReference], { style: TYPE_SCALE.bodyStrong, measureText });
  if (center.width > 2 * (FACE.numerals - 16)) throw new TextFitError("timeReference is too wide for the middle of the dial");

  const bounds = radialBounds(callouts.map((callout) => callout.box), [{ x: 0, y: 0, radius: dialOuter }]);
  const width = roundCoordinate(bounds.right - bounds.left + 2 * MARGIN);
  const dialHeight = roundCoordinate(bounds.bottom - bounds.top + 2 * MARGIN);
  const note = wrapLines(footnote, { maxWidth: width - 2 * MARGIN, wordCap: width - 2 * MARGIN, style: TYPE_SCALE.small, measureText });
  return {
    tracks,
    bridges,
    wedges,
    callouts,
    numerals,
    center,
    note,
    dialOuter,
    originX: roundCoordinate(MARGIN - bounds.left),
    originY: roundCoordinate(MARGIN - bounds.top),
    noteY: dialHeight + FOOTNOTE_GAP - MARGIN,
    width,
    height: dialHeight + FOOTNOTE_GAP + note.height,
  };
}

function Track({ track, color }) {
  const { colors } = useTheme();
  const middle = (track.inner + track.outer) / 2;
  const [moonX, moonY] = track.moon === null ? [] : pointOnCircle({ cx: 0, cy: 0, radius: middle, angle: track.moon });
  return (
    <g>
      <circle r={middle} fill="none" stroke={mixHex(colors.edge, colors.surface, 0.6)} strokeWidth={RING.width} />
      <path d={sectorPath({ cx: 0, cy: 0, inner: track.inner, outer: track.outer, start: track.night.start, end: track.night.end })} fill={colors.edge} />
      <path d={ringSegmentPath(track)} fill={color} />
      {Array.from({ length: 24 }, (_, hour) => {
        const [x1, y1] = pointOnCircle({ cx: 0, cy: 0, radius: track.inner, angle: hour * 15 });
        const [x2, y2] = pointOnCircle({ cx: 0, cy: 0, radius: track.outer, angle: hour * 15 });
        return <Connector key={hour} x1={x1} y1={y1} x2={x2} y2={y2} color={colors.surface} lineWidth={LINE_WIDTHS.hairline} lineOpacity={0.7} />;
      })}
      {track.moon === null ? null : <Icon icon={NIGHT.icon} x={moonX - NIGHT.iconSize / 2} y={moonY - NIGHT.iconSize / 2} size={NIGHT.iconSize} color={colors.muted} />}
    </g>
  );
}

function HourFace({ layout }) {
  const { colors } = useTheme();
  return (
    <g>
      {Array.from({ length: 24 }, (_, hour) => {
        const [x1, y1] = pointOnCircle({ cx: 0, cy: 0, radius: hour % FACE.numeralEvery ? FACE.tickInner : FACE.majorInner, angle: hour * 15 });
        const [x2, y2] = pointOnCircle({ cx: 0, cy: 0, radius: FACE.tickOuter, angle: hour * 15 });
        return <Connector key={hour} x1={x1} y1={y1} x2={x2} y2={y2} lineWidth={hour % FACE.numeralEvery ? LINE_WIDTHS.hairline : LINE_WIDTHS.regular} cap="round" />;
      })}
      {layout.numerals.map((numeral) => {
        const [x, y] = pointOnCircle({ cx: 0, cy: 0, radius: FACE.numerals, angle: numeral.angle });
        return <TextLines key={numeral.angle} textLines={numeral.text} x={x} y={y - numeral.text.height / 2} anchor="middle" textColor={colors.muted} />;
      })}
      <TextLines textLines={layout.center} x={0} y={-layout.center.height / 2} anchor="middle" textColor={colors.strong} />
    </g>
  );
}

function CalloutLabel({ callout }) {
  const { colors } = useTheme();
  const { box, block } = callout;
  let y = box.top + block.heading.height;
  return (
    <g>
      <Connector x1={callout.fromX} y1={callout.fromY} x2={callout.x} y2={callout.y} lineWidth={LINE_WIDTHS.hairline} color={colors.faint} />
      <TextLines textLines={block.heading} x={box.textX} y={box.top} anchor={box.anchor} textColor={colors.strong} />
      {block.details.map((detail, index) => {
        const top = y + LABEL.rowGap;
        y = top + detail.height;
        return <TextLines key={index} textLines={detail} x={box.textX} y={top} anchor={box.anchor} textColor={index ? colors.muted : colors.body} />;
      })}
    </g>
  );
}

export function CoverageClockBody({ layout }) {
  const theme = useTheme();
  const { colors } = theme;
  const accents = itemColors(layout.tracks.length, { colors: "palette", palette: colors.palette });
  return (
    <g>
      <g transform={`translate(${layout.originX} ${layout.originY})`}>
        {layout.tracks.map((track, index) => (
          <Track key={index} track={track} color={accents[index]} />
        ))}
        {layout.wedges.map((wedge, index) => (
          <path
            key={index}
            d={sectorPath({ cx: 0, cy: 0, inner: RING.inner, outer: layout.dialOuter, start: wedge.start, end: wedge.end })}
            fill={accentTint(STATUS_TONES.negative, theme)}
            stroke={STATUS_TONES.negative}
            strokeWidth={LINE_WIDTHS.hairline}
            strokeDasharray={DASHES.dotted}
            strokeLinejoin="round"
          />
        ))}
        {layout.bridges.map((bridge, index) => (
          <path key={index} d={bridgePath(bridge)} fill={colors.body} />
        ))}
        <HourFace layout={layout} />
        {layout.callouts.map((callout, index) => (
          <CalloutLabel key={index} callout={callout} />
        ))}
      </g>
      <TextLines textLines={layout.note} x={MARGIN} y={layout.noteY} textColor={colors.muted} />
    </g>
  );
}

import React from "react";
import {
  englishLabels,
  monotoneTangents,
  Connector,
  Marker,
  TextLines,
  TextFitError,
  wrapLines,
  spaceSeparatedWords,
  measureLines,
  styleGeometry,
  styleText,
  valueScale,
  amountFormatter,
  placePointLabels,
  markerExtent,
  rampColors,
  mixHex,
  accentShade,
  scopedId,
  useTheme,
  evenCeil,
  roundCoordinate,
  TYPE_SCALE,
} from "svgdiagram-ai/kit";

// The terrain plot: the height of its value scale and its narrowest overall width.
const PLOT = Object.freeze({ height: 220, minWidth: 660 });
// Elevation bands step from the deepest mix at the floor to the faintest at the top tick.
const BANDS = Object.freeze({ faintest: 0.62, deepest: 0.24 });
// The trail inside the terrain: its distance under the ridge, its width, and the spacing of its samples.
const TRAIL = Object.freeze({ inset: 7, lineWidth: 2, sample: 5, dash: "1 6" });
// A camp flag: its pole above the ridge and its pennant; the summit flies a taller swallowtail.
const FLAG = Object.freeze({ camp: { pole: 26, width: 13, height: 10 }, summit: { pole: 36, width: 19, height: 13 } });
// The current-position pin standing on the ridge: its head radius and the height of the head's center.
const PIN = Object.freeze({ radius: 7, rise: 16 });
const CAMP_MARK = "sm";
const CAMP_LABEL = Object.freeze({ maxWidth: 124 });
const CURRENT_LABEL = "You are here";
// Scenery behind the terrain, as fractions of the plot's width and height; it carries no data.
const SCENERY = Object.freeze([
  { mix: 0.9, ridge: [[0, 0.26], [0.1, 0.4], [0.2, 0.3], [0.33, 0.56], [0.46, 0.38], [0.6, 0.62], [0.74, 0.44], [0.88, 0.58], [1, 0.4]] },
  { mix: 0.8, ridge: [[0, 0.12], [0.14, 0.26], [0.27, 0.16], [0.42, 0.4], [0.55, 0.26], [0.7, 0.46], [0.84, 0.3], [0.94, 0.38], [1, 0.24]] },
]);

const point = (x, y) => `${roundCoordinate(x)} ${roundCoordinate(y)}`;

function profileCurve(xs, ys) {
  const slopes = monotoneTangents(xs, ys);
  const edge = `M${point(xs[0], ys[0])} ${xs
    .slice(1)
    .map((x, i) => {
      const third = (x - xs[i]) / 3;
      return `C${point(xs[i] + third, ys[i] + slopes[i] * third)} ${point(x - third, ys[i + 1] - slopes[i + 1] * third)} ${point(x, ys[i + 1])}`;
    })
    .join(" ")}`;
  const at = (x) => {
    const next = xs.findIndex((knot) => knot > x);
    const i = next < 0 ? xs.length - 2 : Math.max(0, next - 1);
    const span = xs[i + 1] - xs[i],
      t = (x - xs[i]) / span;
    const y = (2 * t ** 3 - 3 * t ** 2 + 1) * ys[i] + (t ** 3 - 2 * t ** 2 + t) * span * slopes[i] + (-2 * t ** 3 + 3 * t ** 2) * ys[i + 1] + (t ** 3 - t ** 2) * span * slopes[i + 1];
    const slope = ((6 * t ** 2 - 6 * t) * ys[i]) / span + (3 * t ** 2 - 4 * t + 1) * slopes[i] + ((-6 * t ** 2 + 6 * t) * ys[i + 1]) / span + (3 * t ** 2 - 2 * t) * slopes[i + 1];
    return { y, slope };
  };
  return { edge, at };
}

const samplesBetween = (from, to, step) => {
  const count = Math.max(1, Math.ceil((to - from) / step));
  return Array.from({ length: count + 1 }, (_, index) => from + ((to - from) * index) / count);
};

const polyline = (points) => `M${points.map(([x, y]) => point(x, y)).join(" L")}`;

function layoutProfile({ valueLabel, start, unit, stages, position, prefix, suffix }, measureText, options, spaceForLabels, localize) {
  const { padding, gap, textScale } = styleGeometry(options),
    style = styleText(options);
  const line = (text, textStyle) => measureLines([text], { style: textStyle, measureText });
  const values = [start, ...stages.map((stage) => stage.value)];
  const format = amountFormatter(values, { prefix, suffix }, localize.language);
  const scale = valueScale([0, ...values], { ticks: 5 });
  const formatTick = amountFormatter(scale.ticks, { prefix, suffix }, localize.language);
  const tickLabels = scale.ticks.map((value) => line(formatTick(value), TYPE_SCALE.small));
  const formatDuration = amountFormatter(stages.map((stage) => stage.duration), { suffix: unit }, localize.language);

  const axisName = wrapLines(valueLabel, { style: style.title, maxWidth: 360 * textScale, wordCap: Infinity, measureText });
  const durations = stages.map((stage) => line(formatDuration(stage.duration), TYPE_SCALE.small));
  const totalDuration = stages.reduce((sum, stage) => sum + stage.duration, 0);

  const summitValue = Math.max(...values);
  const campLabels = stages.map((stage) => {
    const name = wrapLines(stage.label, { style: style.title, maxWidth: CAMP_LABEL.maxWidth * textScale, wordCap: Infinity, measureText });
    const value = line(format(stage.value), style.description);
    return { name, value, width: Math.max(name.width, value.width), height: name.height + value.height };
  });
  const startLabel = { value: line(format(start), style.description) };
  Object.assign(startLabel, { width: startLabel.value.width, height: startLabel.value.height });
  const currentLabel = position === undefined ? undefined : { name: line(localize(CURRENT_LABEL), TYPE_SCALE.smallStrong) };
  if (currentLabel) Object.assign(currentLabel, { width: currentLabel.name.width, height: currentLabel.name.height });

  const pitch = Math.max(
    (PLOT.minWidth * textScale) / totalDuration,
    ...stages.map((stage, index) => {
      const widestWord = Math.max(...spaceSeparatedWords(stage.name).map((word) => line(word, TYPE_SCALE.smallStrong).width));
      const previousLabel = campLabels[index - 1] ?? startLabel;
      const markerRoom = (previousLabel.width + campLabels[index].width) / 2;
      const currentRoom = stage.name === position ? currentLabel.width : 0;
      const labelRoom = spaceForLabels ? Math.max(markerRoom, currentRoom) : 0;
      return (Math.max(widestWord, durations[index].width, labelRoom) + gap) / stage.duration;
    }),
  );

  const left = roundCoordinate(padding + Math.max(...tickLabels.map((label) => label.width)) + gap);
  const boundaries = stages.reduce((xs, stage) => [...xs, xs.at(-1) + stage.duration * pitch], [left]).map(roundCoordinate);
  const right = boundaries.at(-1);
  const plotHeight = Math.max(PLOT.height * textScale, scale.minimumLength(tickLabels.map((label) => label.height), gap / 2));
  const tallestLabel = Math.max(...campLabels.map((label) => label.height));
  const summitDrop = (1 - scale.position(summitValue)) * plotHeight;
  const headroom = Math.max(gap, FLAG.summit.pole + gap + tallestLabel - summitDrop);
  const skyTop = roundCoordinate(padding + axisName.height + gap / 2);
  const top = roundCoordinate(skyTop + headroom);
  const floor = roundCoordinate(top + plotHeight);
  const valueY = (value) => roundCoordinate(floor - scale.position(value) * plotHeight);
  const heights = values.map(valueY);
  const curve = profileCurve(boundaries, heights);

  const surface = samplesBetween(left, right, TRAIL.sample).map((x) => ({ x, ...curve.at(x) }));
  const trail = surface.map(({ x, y, slope }) => {
    const length = Math.hypot(1, slope);
    return [x - (slope / length) * TRAIL.inset, y + TRAIL.inset / length];
  });
  const currentIndex = position === undefined ? -1 : stages.findIndex((stage) => stage.name === position);
  const currentX = currentIndex < 0 ? left : (boundaries[currentIndex] + boundaries[currentIndex + 1]) / 2;
  const current = currentIndex < 0 ? undefined : { x: roundCoordinate(currentX), y: roundCoordinate(curve.at(currentX).y) };
  const walked = trail.filter((_, index) => surface[index].x <= currentX),
    ahead = trail.filter((_, index) => surface[index].x >= currentX - TRAIL.sample);

  const camps = stages.map((stage, index) => {
    const summit = stage.value === summitValue,
      flag = summit ? FLAG.summit : FLAG.camp;
    const x = boundaries[index + 1],
      y = heights[index + 1];
    return { key: `camp ${stage.name}`, index, summit, flag, x, y, poleTop: y - flag.pole, text: campLabels[index] };
  });
  const flagPoints = camps.map((camp) => ({ ...camp, campX: camp.x, campY: camp.y, y: camp.poleTop + camp.flag.height / 2, reach: camp.flag.width + 2 }));
  const labelRoom = campLabels.at(-1).width + FLAG.summit.width + gap * 2;
  const labelBottom = floor + Math.max(0, heights[0] + markerExtent(CAMP_MARK) + gap + startLabel.height - floor);
  const bounds = { x: left, y: skyTop, width: right + labelRoom - left, height: labelBottom - skyTop };
  const ridgeSegments = surface.slice(1).map((sample, index) => ({ first: [surface[index].x, surface[index].y], last: [sample.x, sample.y] }));
  const poles = camps.map((camp) => ({ first: [camp.x, camp.poleTop], last: [camp.x, camp.y] }));
  const placed = placePointLabels(
    [
      ...flagPoints.filter((camp) => camp.summit),
      ...flagPoints.filter((camp) => !camp.summit),
      { key: "start", trailhead: true, x: left, y: heights[0], reach: markerExtent(CAMP_MARK), text: startLabel },
      ...(current ? [{ key: "current", current: true, x: current.x, y: current.y - PIN.rise, reach: PIN.radius + 1, text: currentLabel }] : []),
    ],
    { bounds, gap: gap / 2, obstacles: [...ridgeSegments, ...poles], round: true, leader: gap * 2 },
  );
  const labels = placed.map(({ x, text, label, leader, summit, current: isCurrent }) => {
    const anchor = label.x >= x ? "start" : label.x + label.width <= x ? "end" : "middle";
    const anchorX = anchor === "start" ? label.x : anchor === "end" ? label.x + label.width : label.x + label.width / 2;
    return { text, x: roundCoordinate(anchorX), y: roundCoordinate(label.y), anchor, leader, summit, current: isCurrent };
  });

  const stageNames = stages.map((stage, index) =>
    wrapLines(stage.name, { style: TYPE_SCALE.smallStrong, maxWidth: boundaries[index + 1] - boundaries[index] - gap, wordCap: Infinity, measureText }),
  );
  const stageY = Math.max(floor, ...placed.map(({ label }) => label.y + label.height)) + gap;
  const tallestName = Math.max(...stageNames.map((block) => block.height));
  return {
    width: evenCeil(Math.max(right + Math.max(padding, labelRoom), padding * 2 + axisName.width)),
    height: evenCeil(stageY + tallestName + durations[0].height + padding),
    left,
    right,
    top,
    floor,
    axisName: { block: axisName, x: padding, y: padding },
    ticks: scale.ticks.map((value, index) => ({ value, y: valueY(value), text: tickLabels[index] })),
    tickX: left - gap,
    terrain: `${curve.edge} L${point(right, floor)} L${point(left, floor)} Z`,
    edge: curve.edge,
    scenery: SCENERY.map(({ mix, ridge }) => {
      const xs = ridge.map(([across]) => left + across * (right - left)),
        ys = ridge.map(([, up]) => floor - up * plotHeight);
      return { mix, path: `${profileCurve(xs, ys).edge} L${point(right, floor)} L${point(left, floor)} Z` };
    }),
    walked: walked.length > 1 ? polyline(walked) : undefined,
    ahead: ahead.length > 1 ? polyline(ahead) : undefined,
    camps,
    trailhead: { x: left, y: heights[0] },
    current,
    labels,
    stages: stages.map((_, index) => ({
      x: roundCoordinate((boundaries[index] + boundaries[index + 1]) / 2),
      y: stageY,
      name: stageNames[index],
      duration: durations[index],
    })),
    boundaries,
    tickLength: gap / 2,
  };
}

function Flag({ camp, color, pole }) {
  const { x, poleTop: top, flag, summit } = camp;
  const pennant = summit
    ? `M${point(x, top)} L${point(x + flag.width, top)} L${point(x + flag.width - 5, top + flag.height / 2)} L${point(x + flag.width, top + flag.height)} L${point(x, top + flag.height)} Z`
    : `M${point(x, top)} L${point(x + flag.width, top + flag.height / 2)} L${point(x, top + flag.height)} Z`;
  return (
    <g>
      <line x1={x} y1={top - 2} x2={x} y2={camp.y} stroke={pole} strokeWidth={1.5} strokeLinecap="round" />
      <path d={pennant} fill={color} stroke={color} strokeWidth={1.5} strokeLinejoin="round" />
    </g>
  );
}

function Pin({ x, y, color, core }) {
  const r = PIN.radius;
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d={`M0 0 C-2.5 -4.5 ${-r} ${-PIN.rise + 6} ${-r} ${-PIN.rise} A${r} ${r} 0 1 1 ${r} ${-PIN.rise} C${r} ${-PIN.rise + 6} 2.5 -4.5 0 0 Z`} fill={color} stroke={core} strokeWidth={1.5} strokeLinejoin="round" />
      <circle cx={0} cy={-PIN.rise} r={2.5} fill={core} />
    </g>
  );
}

export function layoutTrailProfile(parameters, measureText, options, localize = englishLabels) {
  try {
    return layoutProfile(parameters, measureText, options, false, localize);
  } catch (error) {
    if (!(error instanceof TextFitError)) throw error;
    return layoutProfile(parameters, measureText, options, true, localize);
  }
}

export function TrailProfileBody({ layout: l, options }) {
  const theme = useTheme(),
    accent = options.accent ?? theme.colors.accent,
    shade = accentShade(accent, theme);
  const bandFills = rampColors(accent, Math.max(2, l.ticks.length - 1), { ...BANDS, theme }).reverse();
  const clipId = scopedId("trail-terrain", [l.left, l.top, l.right, l.floor, ...l.camps.map((camp) => camp.y)]);
  return (
    <g>
      <defs>
        <clipPath id={clipId}>
          <path d={l.terrain} />
        </clipPath>
      </defs>
      <TextLines textLines={l.axisName.block} x={l.axisName.x} y={l.axisName.y} textColor={theme.colors.strong} />
      {l.scenery.map(({ mix, path }) => (
        <path key={mix} d={path} fill={mixHex(accent, theme.colors.surface, mix)} />
      ))}
      {l.ticks.map((tick, index) => (
        <g key={index}>
          {index > 0 && <Connector x1={l.left} y1={tick.y} x2={l.right} y2={tick.y} color={theme.colors.edge} lineWidth={1} />}
          <TextLines textLines={tick.text} x={l.tickX} y={tick.y - tick.text.height / 2} anchor="end" textColor={theme.colors.muted} />
        </g>
      ))}
      <g clipPath={`url(#${clipId})`}>
        {l.ticks.slice(1).map((tick, index) => (
          <rect key={index} x={l.left} y={tick.y} width={l.right - l.left} height={l.ticks[index].y - tick.y} fill={bandFills[index]} />
        ))}
        {l.ticks.slice(1, -1).map((tick, index) => (
          <line key={index} x1={l.left} y1={tick.y} x2={l.right} y2={tick.y} stroke={theme.colors.surface} strokeWidth={1} strokeOpacity={0.6} />
        ))}
        {l.camps.slice(0, -1).map((camp) => (
          <line key={camp.key} x1={camp.x} y1={camp.y} x2={camp.x} y2={l.floor} stroke={theme.colors.surface} strokeWidth={1} strokeOpacity={0.45} />
        ))}
        {l.walked && <path d={l.walked} fill="none" stroke={theme.colors.surface} strokeWidth={TRAIL.lineWidth} strokeLinecap="round" strokeLinejoin="round" />}
        {l.ahead && <path d={l.ahead} fill="none" stroke={theme.colors.surface} strokeWidth={TRAIL.lineWidth} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={TRAIL.dash} />}
      </g>
      <path d={l.edge} fill="none" stroke={shade} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />
      <Connector x1={l.left} y1={l.floor} x2={l.right} y2={l.floor} color={theme.colors.line} lineWidth={1} />
      {l.boundaries.map((x) => (
        <Connector key={x} x1={x} y1={l.floor} x2={x} y2={l.floor + l.tickLength} color={theme.colors.line} lineWidth={1} />
      ))}
      {l.stages.map((stage, index) => (
        <g key={index}>
          <TextLines textLines={stage.name} x={stage.x} y={stage.y} anchor="middle" textColor={theme.colors.strong} />
          <TextLines textLines={stage.duration} x={stage.x} y={stage.y + stage.name.height} anchor="middle" textColor={theme.colors.muted} />
        </g>
      ))}
      <Marker x={l.trailhead.x} y={l.trailhead.y} size={CAMP_MARK} kind="ring" color={accent} />
      {l.camps.map((camp) => (
        <g key={camp.key}>
          <Flag camp={camp} color={accent} pole={theme.colors.strong} />
          <Marker x={camp.x} y={camp.y} size={CAMP_MARK} kind={camp.summit ? "solid" : "ring"} color={accent} />
        </g>
      ))}
      {l.current && <Pin x={l.current.x} y={l.current.y} color={theme.colors.strong} core={theme.colors.surface} />}
      {l.labels.map(({ text, x, y, anchor, leader, current }, index) => (
        <g key={index}>
          {leader && <Connector x1={leader.first[0]} y1={leader.first[1]} x2={leader.last[0]} y2={leader.last[1]} lineWidth={1} />}
          {text.name && <TextLines textLines={text.name} x={x} y={y} anchor={anchor} textColor={theme.colors.strong} />}
          {text.value && <TextLines textLines={text.value} x={x} y={y + (text.name ? text.name.height : 0)} anchor={anchor} textColor={current ? theme.colors.body : shade} />}
        </g>
      ))}
    </g>
  );
}

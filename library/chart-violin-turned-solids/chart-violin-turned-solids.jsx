import React from "react";
import {
  englishLabels,
  Connector,
  Surface,
  TextLines,
  TitleBlock,
  TYPE_SCALE,
  accentShade,
  amountFormatter,
  measureLines,
  mixHex,
  roundCoordinate,
  sampleQuantile,
  scopedId,
  styleGeometry,
  styleText,
  useTheme,
  valueScale,
  wrapLines,
  wrapTitleBlock,
} from "svgdiagram-ai/kit";

// The value axis length before the typography scale.
const PLOT = Object.freeze({ height: 300 });
// The widest solid's radius before the typography scale, the density samples taken along each solid's height, and the
// cross-section ellipse's depth as a share of its radius (the slight view from above that makes a ring of a section).
const SOLID = Object.freeze({ radius: 46, samples: 96, tilt: 0.12 });
// Lit and shaded bands on the light appearance, each a span of the solid's turned surface from -1 (left silhouette)
// to 1 (right silhouette) with its paint opacity; stacked spans fade toward their edges instead of ending hard.
const LIGHT = Object.freeze([[-0.72, -0.04, 0.14], [-0.6, -0.16, 0.16], [-0.5, -0.28, 0.2]]);
const SHADE = Object.freeze([[0.34, 1, 0.05], [0.6, 1, 0.06], [0.82, 1, 0.08]]);
// Points each band edge is drawn through along a solid's height.
const BAND_STEP = 2;
// Sample dots: radius, the clear gap kept between two dots in one lane and between lanes, and the gap from the solid.
const DOT = Object.freeze({ radius: 2.6, clearance: 0.8, gap: 8 });
// The tick beside each axis value and the gap between it and its label.
const TICK = Object.freeze({ length: 5, labelGap: 6 });
// Widest wrap for a group's name and caption, before the typography scale.
const CAPTION = Object.freeze({ maxWidth: 150 });
// The body and sleeve fills: how far the accent is mixed toward the surface.
const FILL = Object.freeze({ body: 0.62, sleeve: 0.3, cap: 0.5 });
// The median ring's under and over strokes, and the quartile rings' stroke.
const RING = Object.freeze({ under: 4.5, over: 2.2, quartile: 1.2, outline: 1 });

const point = (x, y) => `${roundCoordinate(x)} ${roundCoordinate(y)}`;
const gaussian = (u) => Math.exp(-0.5 * u * u) / Math.sqrt(2 * Math.PI);

// One group's kernel density model: Gaussian kernel with Silverman's rule-of-thumb bandwidth, using the standard
// deviation when the interquartile range is zero.
function densityModel(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const n = sorted.length;
  const mean = sorted.reduce((sum, value) => sum + value, 0) / n;
  const deviation = Math.sqrt(sorted.reduce((sum, value) => sum + (value - mean) ** 2, 0) / (n - 1));
  const q1 = sampleQuantile(sorted, 0.25), median = sampleQuantile(sorted, 0.5), q3 = sampleQuantile(sorted, 0.75);
  const spread = q3 > q1 ? Math.min(deviation, (q3 - q1) / 1.34) : deviation;
  const bandwidth = 0.9 * spread * n ** -0.2;
  if (!(bandwidth > 0) || !Number.isFinite(bandwidth)) throw new Error("A violin needs a positive finite bandwidth");
  const density = (value) => sorted.reduce((sum, sample) => sum + gaussian((value - sample) / bandwidth), 0) / (n * bandwidth);
  return { sorted, n, q1, median, q3, min: sorted[0], max: sorted.at(-1), density };
}

// Dots at their exact values in sideways lanes: each dot takes the first lane clear of every dot already there.
function dotLanes(ys, radius) {
  const pitch = 2 * radius + DOT.clearance;
  const lanes = [];
  return {
    dots: ys.map((y) => {
      let lane = lanes.findIndex((placed) => placed.every((other) => Math.abs(other - y) >= pitch));
      if (lane < 0) lane = lanes.push([]) - 1;
      lanes[lane].push(y);
      return { y, lane };
    }),
    count: lanes.length,
    pitch,
  };
}

// A point on the turned surface: across from -1 (left silhouette) to 1 (right), at the section of value y and radius r,
// lowered by the section's front depth.
const surfacePoint = (cx, y, r, across) => [cx + across * r, y + SOLID.tilt * r * Math.sqrt(Math.max(0, 1 - across * across))];

// A band of the turned surface between two across positions, from the top section to the bottom one.
function surfaceBand(cx, sections, from, to) {
  const down = sections.map(({ y, r }) => surfacePoint(cx, y, r, from));
  const up = sections.map(({ y, r }) => surfacePoint(cx, y, r, to)).reverse();
  return `M${[...down, ...up].map(([x, y]) => point(x, y)).join(" L")} Z`;
}

// The front half of a section's ring, left to right through its lowest point.
const frontArc = (cx, y, r) => `M${point(cx - r, y)} A${roundCoordinate(r)} ${roundCoordinate(SOLID.tilt * r)} 0 0 0 ${point(cx + r, y)}`;

export function layoutViolinTurnedSolids({ valueLabel, unit, groups }, measureText, options, localize = englishLabels) {
  const { padding, gap, textScale } = styleGeometry(options);
  const style = styleText(options);
  const radius = SOLID.radius * textScale;
  const models = groups.map((group) => densityModel(group.values));
  const all = groups.flatMap((group) => group.values);
  const scale = valueScale(all, { ticks: 5 });
  const formatTick = amountFormatter(scale.ticks, undefined, localize.language);
  const formatValue = amountFormatter([...all, ...models.map((model) => model.median)], { suffix: unit }, localize.language);

  const tickLabels = scale.ticks.map((value) => measureLines([formatTick(value)], { style: TYPE_SCALE.small, measureText }));
  const tickWidth = Math.max(...tickLabels.map((block) => block.width));
  const tickHeight = Math.max(...tickLabels.map((block) => block.height));
  const plotHeight = Math.max(PLOT.height * textScale, scale.minimumLength(tickLabels.map((block) => block.height), 4));

  // Each group's densest section takes the full radius, so every shape reads at the same width; widths compare
  // concentration within a group, never across groups.
  const profiles = models.map((model) => Array.from({ length: SOLID.samples }, (_, i) => {
    const value = model.min + ((model.max - model.min) * i) / (SOLID.samples - 1);
    return { value, density: model.density(value) };
  }));
  const peaks = profiles.map((profile) => Math.max(...profile.map((sample) => sample.density)));

  const captions = groups.map((group, k) => wrapTitleBlock(
    { title: group.name, description: localize("Median {0} · {1} observations", [formatValue(models[k].median), models[k].n]) },
    { maxWidth: CAPTION.maxWidth * textScale, wordCap: 360, measureText, style },
  ));

  const axisHeading = wrapLines(`${valueLabel} · ${unit}`, { style: TYPE_SCALE.smallStrong, maxWidth: 360, wordCap: 480, measureText });
  const capReach = SOLID.tilt * radius;
  const top = padding + axisHeading.height + gap / 2 + Math.max(tickHeight / 2, capReach);
  const bottom = top + plotHeight;
  const yOf = (value) => bottom - scale.position(value) * plotHeight;

  const dotStrips = models.map((model) => dotLanes(model.sorted.map(yOf), DOT.radius));
  const stripWidth = Math.max(...dotStrips.map((strip) => strip.count * strip.pitch));
  const leftReach = Math.max(radius, ...captions.map((block) => block.width / 2));
  const rightReach = Math.max(radius + DOT.gap + stripWidth, ...captions.map((block) => block.width / 2));
  const pitch = leftReach + rightReach + gap * 1.5;

  const axisX = padding + tickWidth + TICK.labelGap + TICK.length;
  const firstCenter = axisX + gap + leftReach;
  const plotRight = firstCenter + (groups.length - 1) * pitch + rightReach + gap / 2;
  const captionTop = bottom + capReach + gap;

  const violins = models.map((model, k) => {
    const cx = firstCenter + k * pitch;
    const widthOf = (density) => (density / peaks[k]) * radius;
    const sections = profiles[k].map(({ value, density }) => ({ y: yOf(value), r: widthOf(density) }));
    const step = Math.max(1, Math.round(SOLID.samples / ((bottom - top) / BAND_STEP)));
    const bandSections = sections.filter((_, i) => i % step === 0 || i === sections.length - 1).reverse();
    const ring = (value) => ({ y: yOf(value), r: widthOf(model.density(value)) });
    const high = sections.at(-1), low = sections[0];
    const left = [...sections].reverse().map(({ y, r }) => point(cx - r, y));
    const right = sections.map(({ y, r }) => point(cx + r, y));
    const outline = `M${left.join(" L")} A${roundCoordinate(low.r)} ${roundCoordinate(SOLID.tilt * low.r)} 0 0 0 ${right.join(" L")} A${roundCoordinate(high.r)} ${roundCoordinate(SOLID.tilt * high.r)} 0 0 0 ${point(cx - high.r, high.y)} Z`;
    const q1 = ring(model.q1), q3 = ring(model.q3), median = ring(model.median);
    const reach = radius + 2;
    const sleeve = `M${point(cx - reach, q3.y)} L${point(cx - q3.r, q3.y)} A${roundCoordinate(q3.r)} ${roundCoordinate(SOLID.tilt * q3.r)} 0 0 0 ${point(cx + q3.r, q3.y)} L${point(cx + reach, q3.y)} L${point(cx + reach, q1.y)} L${point(cx + q1.r, q1.y)} A${roundCoordinate(q1.r)} ${roundCoordinate(SOLID.tilt * q1.r)} 0 0 1 ${point(cx - q1.r, q1.y)} L${point(cx - reach, q1.y)} Z`;
    const dotX = cx + radius + DOT.gap + DOT.radius;
    return {
      cx: roundCoordinate(cx),
      clipId: scopedId("violin-solid", [roundCoordinate(cx), roundCoordinate(high.y), roundCoordinate(low.y), model.n]),
      outline,
      sleeve,
      lights: LIGHT.map(([from, to, opacity]) => ({ d: surfaceBand(cx, bandSections, from, to), opacity })),
      shades: SHADE.map(([from, to, opacity]) => ({ d: surfaceBand(cx, bandSections, from, to), opacity })),
      cap: { cx: roundCoordinate(cx), cy: roundCoordinate(high.y), rx: roundCoordinate(high.r), ry: roundCoordinate(SOLID.tilt * high.r) },
      quartiles: [frontArc(cx, q1.y, q1.r), frontArc(cx, q3.y, q3.r)],
      median: frontArc(cx, median.y, median.r),
      dots: dotStrips[k].dots.map(({ y, lane }) => ({ x: roundCoordinate(dotX + lane * dotStrips[k].pitch), y: roundCoordinate(y) })),
      caption: captions[k],
      captionTop: roundCoordinate(captionTop),
    };
  });

  const ticks = scale.ticks.map((value, i) => {
    const y = roundCoordinate(yOf(value));
    return { y, label: tickLabels[i], labelTop: roundCoordinate(y - tickLabels[i].height / 2) };
  });

  const captionHeight = Math.max(...captions.map((block) => block.height));
  const width = plotRight + padding;
  const note = wrapLines(
    localize("Width is the Gaussian kernel density of each group's observations (Silverman bandwidth), scaled to its own densest value, and each solid ends at its lowest and highest observation · Darker sleeve: middle half, first to third quartile · White ring: median · Dots: every observation, equal values side by side"),
    { style: TYPE_SCALE.small, maxWidth: (width - 2 * padding) * 0.9, measureText },
  );
  const noteTop = captionTop + captionHeight + gap;

  return {
    axisX: roundCoordinate(axisX),
    plotRight: roundCoordinate(plotRight),
    top: roundCoordinate(top - Math.max(tickHeight / 2, capReach)),
    bottom: roundCoordinate(bottom),
    heading: axisHeading,
    headingTop: padding,
    headingX: padding,
    ticks,
    tickLabelX: roundCoordinate(axisX - TICK.length - TICK.labelGap),
    violins,
    note,
    noteTop: roundCoordinate(noteTop),
    noteX: padding,
    width: roundCoordinate(width),
    height: roundCoordinate(noteTop + note.height + padding),
  };
}

export function ViolinTurnedSolidsBody({ layout: l, options }) {
  const theme = useTheme();
  const { colors } = theme;
  const dark = theme.mode === "dark";
  const accent = options.accent ?? colors.accent;
  const body = mixHex(accent, colors.surface, FILL.body);
  const sleeve = mixHex(accent, colors.surface, FILL.sleeve);
  const cap = dark ? mixHex(accent, colors.surface, FILL.sleeve) : mixHex(body, colors.surface, FILL.cap);
  const edge = accentShade(accent, theme);
  const medianInk = dark ? colors.strong : colors.surface;
  return (
    <g>
      <Surface x={0} y={0} width={l.width} height={l.height} fill={colors.soft} border={false} finish="flat" lift={false} />
      <defs>
        {l.violins.map((violin) => (
          <clipPath key={violin.clipId} id={violin.clipId}><path d={violin.outline} /></clipPath>
        ))}
      </defs>
      <TextLines textLines={l.heading} x={l.headingX} y={l.headingTop} textColor={colors.strong} />
      {l.ticks.map((tick, i) => (
        <g key={i}>
          <Connector x1={l.axisX} y1={tick.y} x2={l.plotRight} y2={tick.y} lineWidth={1} color={colors.edge} />
          <Connector x1={l.axisX - TICK.length} y1={tick.y} x2={l.axisX} y2={tick.y} lineWidth={1} />
          <TextLines textLines={tick.label} x={l.tickLabelX} y={tick.labelTop} anchor="end" textColor={colors.muted} />
        </g>
      ))}
      <Connector x1={l.axisX} y1={l.top} x2={l.axisX} y2={l.bottom} lineWidth={1} />
      {l.violins.map((violin) => (
        <g key={violin.clipId}>
          <path d={violin.outline} fill={body} />
          <g clipPath={`url(#${violin.clipId})`}>
            <path d={violin.sleeve} fill={sleeve} />
            {!dark && violin.shades.map((band, i) => <path key={`s${i}`} d={band.d} fill={colors.contrast} fillOpacity={band.opacity} />)}
            {!dark && violin.lights.map((band, i) => <path key={`l${i}`} d={band.d} fill={colors.surface} fillOpacity={band.opacity} />)}
            {violin.quartiles.map((d, i) => <path key={`q${i}`} d={d} fill="none" stroke={edge} strokeWidth={RING.quartile} />)}
            <path d={violin.median} fill="none" stroke={edge} strokeWidth={RING.under} strokeLinecap="round" />
            <path d={violin.median} fill="none" stroke={medianInk} strokeWidth={RING.over} strokeLinecap="round" />
          </g>
          <path d={violin.outline} fill="none" stroke={edge} strokeWidth={RING.outline} strokeLinejoin="round" />
          <ellipse cx={violin.cap.cx} cy={violin.cap.cy} rx={violin.cap.rx} ry={violin.cap.ry} fill={cap} stroke={edge} strokeWidth={RING.outline} />
          {violin.dots.map((dot, i) => (
            <circle key={i} cx={dot.x} cy={dot.y} r={DOT.radius} fill={accent} stroke={colors.surface} strokeWidth={0.8} />
          ))}
          <TitleBlock titleBlock={violin.caption} x={violin.cx} y={violin.captionTop} anchor="middle" />
        </g>
      ))}
      <TextLines textLines={l.note} x={l.noteX} y={l.noteTop} textColor={colors.muted} />
    </g>
  );
}

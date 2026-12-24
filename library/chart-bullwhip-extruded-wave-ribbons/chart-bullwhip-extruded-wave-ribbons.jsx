import React from "react";
import {
  englishLabels,
  Bracket,
  Connector,
  LINE_WIDTHS,
  Marker,
  Surface,
  TextLines,
  TitleBlock,
  accentShade,
  amountFormatter,
  extrudedWalls,
  markerExtent,
  measureBracket,
  measureLines,
  monotoneTangents,
  prismFaceFills,
  rampColors,
  roundCoordinate,
  styleGeometry,
  styleText,
  sumAmounts,
  useTheme,
  wrapLines,
  wrapTitleBlock,
} from "svgdiagram-ai/kit";

// The widest range may be at most this many times the narrowest, so the narrowest still spans a readable bracket.
export const RANGE_SPREAD = 10;

// The plot's base width before the typography scale; periods divide it evenly from edge to edge.
const PLOT = Object.freeze({ width: 560 });
// The height the widest range spans on the shared value scale, the ribbon's front-face thickness, the page offset of its
// extrusion back into depth (up and right, toward the shared light), and the samples drawn between neighbouring periods.
const RIBBON = Object.freeze({ swing: 150, thickness: 8, depth: [16, -10], samples: 8 });
// The seam stroke that closes antialiasing gaps between a ribbon's faces.
const SEAM = 0.6;
// Widest wrap for a series name and for the ratio caption beside each bracket, before the typography scale.
const NAME = Object.freeze({ maxWidth: 140 });
const CAPTION = Object.freeze({ maxWidth: 170 });
// The square bracket's shape, and the marker on each series' highest and lowest periods.
const BRACKET_SHAPE = "square";
const EXTREME_MARKER = "sm";
// The first series is mixed this far toward the card surface and the last series this far.
const RAMP = Object.freeze({ faintest: 0.62, deepest: 0 });
// The tick under each period on the axis.
const AXIS = Object.freeze({ tick: 4 });

const ratioText = (range, base, localize) => localize.decimal(`${(range / base).toFixed(1)}×`);

// The front top edge of a ribbon through its exact points: a monotone cubic sampled between neighbouring periods, so the
// curve never overshoots and its highest and lowest points are the supplied extremes.
function sampledEdge(xs, ys) {
  const slopes = monotoneTangents(xs, ys);
  const points = [[xs[0], ys[0]]];
  for (let i = 0; i < xs.length - 1; i++) {
    const h = xs[i + 1] - xs[i];
    for (let step = 1; step <= RIBBON.samples; step++) {
      const t = step / RIBBON.samples, t2 = t * t, t3 = t2 * t;
      const y = (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h * slopes[i] + (-2 * t3 + 3 * t2) * ys[i + 1] + (t3 - t2) * h * slopes[i + 1];
      points.push([roundCoordinate(xs[i] + t * h), roundCoordinate(y)]);
    }
  }
  return points;
}

export function layoutWaveRibbons({ categories, series, unit }, measureText, options, localize = englishLabels) {
  const { padding, gap, textScale } = styleGeometry(options);
  const style = styleText(options);
  const amounts = series.flatMap((entry) => entry.values);
  const format = amountFormatter(amounts, undefined, localize.language);
  const stats = series.map((entry) => {
    const max = Math.max(...entry.values), min = Math.min(...entry.values);
    return { max, min, range: sumAmounts([max, -min]) };
  });
  const formatRange = amountFormatter(stats.map((stat) => stat.range), { suffix: unit }, localize.language);
  const unitScale = RIBBON.swing / Math.max(...stats.map((stat) => stat.range));
  const [depthX, depthY] = RIBBON.depth;

  const names = series.map((entry) => wrapTitleBlock({ title: entry.name }, { maxWidth: NAME.maxWidth * textScale, wordCap: 480, measureText, style }));
  const captions = stats.map((stat) => wrapTitleBlock(
    { title: ratioText(stat.range, stats[0].range, localize), description: localize("Range {0} · {1}–{2}", [formatRange(stat.range), format(stat.min), format(stat.max)]) },
    { maxWidth: CAPTION.maxWidth * textScale, wordCap: 480, measureText, style },
  ));
  const periods = categories.map((category) => measureLines([category], { style: style.description, measureText }));
  const nameWidth = Math.max(...names.map((block) => block.width));
  const captionWidth = Math.max(...captions.map((block) => block.width));
  const periodWidth = Math.max(...periods.map((block) => block.width));

  const plotWidth = Math.max(PLOT.width * textScale, (periodWidth + gap / 2) * (categories.length - 1));
  const pitch = plotWidth / (categories.length - 1);
  const x = padding + Math.max(nameWidth + gap, periods[0].width / 2);
  const xs = categories.map((_, i) => roundCoordinate(x + i * pitch));
  const plotRight = xs.at(-1);
  const bracketX = roundCoordinate(plotRight + depthX + gap);
  const markerReach = markerExtent(EXTREME_MARKER);

  let top = padding + markerReach;
  const rows = series.map((entry, k) => {
    const { max, min, range } = stats[k];
    const swing = range * unitScale;
    const ribbonHeight = -depthY + swing + RIBBON.thickness;
    const height = Math.max(ribbonHeight, names[k].height, captions[k].height);
    const edgeTop = roundCoordinate(top + (height - ribbonHeight) / 2 - depthY);
    const yOf = (value) => roundCoordinate(edgeTop + (max - value) * unitScale);
    const edge = sampledEdge(xs, entry.values.map(yOf));
    const face = [...edge, ...[...edge].reverse().map(([px, py]) => [px, roundCoordinate(py + RIBBON.thickness)])];
    const walls = extrudedWalls(face, RIBBON.depth);
    const extremes = (value) => entry.values.flatMap((amount, i) => amount === value ? [{ x: xs[i], y: yOf(value) }] : []);
    const peaks = extremes(max), troughs = extremes(min);
    const highY = yOf(max), lowY = yOf(min);
    const bracket = measureBracket({}, { length: lowY - highY, shape: BRACKET_SHAPE, side: "right" });
    const middle = (highY + lowY + RIBBON.thickness) / 2;
    const row = {
      face, walls, peaks, troughs, highY, lowY, bracket,
      guides: [{ from: peaks.at(-1).x, y: highY }, { from: troughs.at(-1).x, y: lowY }],
      name: names[k], nameTop: roundCoordinate(middle - names[k].height / 2),
      caption: captions[k], captionTop: roundCoordinate((highY + lowY) / 2 - captions[k].height / 2),
      top, bottom: top + height,
    };
    top += height + gap;
    return row;
  });

  const plotTop = padding;
  const plotBottom = roundCoordinate(rows.at(-1).bottom + gap / 2);
  const periodTop = roundCoordinate(plotBottom + AXIS.tick + gap / 4);
  const periodHeight = Math.max(...periods.map((block) => block.height));
  const captionX = roundCoordinate(bracketX + rows[0].bracket.reach + gap / 2);
  const right = Math.max(captionX + captionWidth, plotRight + periods.at(-1).width / 2);
  const note = wrapLines(
    localize("Each ribbon's front edge is its value in each period on one shared scale, so taller rows swing more · Brackets span the lowest to the highest period · Ratios compare each range with {0}, rounded to 0.1", [series[0].name]),
    { style: style.description, maxWidth: right - padding, measureText },
  );
  const noteTop = roundCoordinate(periodTop + periodHeight + gap);

  return {
    xs,
    rows,
    plotTop,
    plotBottom,
    periods,
    periodTop,
    nameX: roundCoordinate(x - gap),
    bracketX,
    captionX,
    note,
    noteTop,
    noteX: padding,
    width: roundCoordinate(right + padding),
    height: roundCoordinate(noteTop + note.height + padding),
  };
}

const polygonPath = (points) => `M${points.map((point) => point.join(" ")).join("L")}Z`;

const SeamedPath = ({ points, paint }) => <path d={polygonPath(points)} fill={paint} stroke={paint} strokeWidth={SEAM} strokeLinejoin="round" />;

export function WaveRibbonsBody({ layout: l, options }) {
  const theme = useTheme();
  const accent = options.accent ?? theme.colors.accent;
  const bases = rampColors(accent, l.rows.length, { faintest: RAMP.faintest, deepest: RAMP.deepest, theme });
  const ink = accentShade(accent, theme);
  return (
    <g>
      <Surface x={0} y={0} width={l.width} height={l.height} fill={theme.colors.soft} border={false} finish="flat" lift={false} />
      {l.xs.map((x, i) => (
        <g key={i}>
          <Connector x1={x} y1={l.plotTop} x2={x} y2={l.plotBottom + AXIS.tick} lineWidth={LINE_WIDTHS.hairline} />
          <TextLines textLines={l.periods[i]} x={x} y={l.periodTop} anchor="middle" textColor={theme.colors.body} />
        </g>
      ))}
      {l.rows.map((row, k) => {
        const fills = prismFaceFills(bases[k], theme);
        return (
          <g key={k}>
            {row.guides.map((guide, i) => (
              <Connector key={i} x1={guide.from} y1={guide.y} x2={l.bracketX} y2={guide.y} lineWidth={LINE_WIDTHS.hairline} dash="dashed" />
            ))}
            {row.walls.map((wall, i) => <SeamedPath key={i} points={wall.points} paint={wall.facing === "top" ? fills.top : fills.right} />)}
            <SeamedPath points={row.face} paint={fills.left} />
            {[...row.peaks, ...row.troughs].map((point, i) => <Marker key={i} x={point.x} y={point.y} size={EXTREME_MARKER} color={accent} />)}
            <Bracket bracket={row.bracket} x={l.bracketX} y={row.highY} />
            <TitleBlock titleBlock={row.name} x={l.nameX} y={row.nameTop} anchor="end" />
            <TitleBlock titleBlock={row.caption} x={l.captionX} y={row.captionTop} textColor={ink} />
          </g>
        );
      })}
      <TextLines textLines={l.note} x={l.noteX} y={l.noteTop} textColor={theme.colors.muted} />
    </g>
  );
}

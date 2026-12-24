import React from "react";
import {
  englishLabels,
  Connector, Marker, Pill, SOLID_FACE_RADIUS, StyleShape, Surface, TYPE_SCALE, TextLines, amountFormatter, countShareText, evenCeil, intersectParts,
  isometricProjection, itemColors, markerExtent, measurePill, mixHex, prismFaceFills, rampColors, roundCoordinate, scopedId, styleGeometry, styleText,
  useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// The floor seen slightly from above: one floor unit is one page pixel across, and a circle's page height is TILT times
// its width, so every rim of the cone is an ellipse at the same shallow tilt.
const TILT = 0.26;
const UNIT = Object.freeze({ unitX: Math.SQRT1_2, unitY: TILT * Math.SQRT1_2, unitZ: 1 });
// The cone, point down: its radius per unit of height (one taper for every slice), the gap cut between slices, the
// least slice pitch, and the radial thickness of the cut lip each slice shows at its top.
const CONE = Object.freeze({ ratio: 0.42, gap: 14, minPitch: 66, lip: 6 });
// Rims are sampled every 5°: smooth at slide size and within the markup budget for six sliced, lipped rims.
const ARC_STEP = Math.PI / 36;
// One light from above and the +v side (the page's front left), as every projected solid in the library is lit.
const LIGHT = Object.freeze([0, Math.SQRT1_2, Math.SQRT1_2]);
// How far a wall turned fully toward the light moves toward the theme's light role and one turned away toward its shade
// role; how much darker the inside of a slice is than its outside, the opening through to the slice below, and the
// shade gathered at the bottom of the inner wall.
const SHADE = Object.freeze({ lit: 0.3, shaded: 0.34, reach: 0.6, inner: 0.3, hole: 0.55, depth: 0.16 });
// Where on a slice's front face its leader starts: the rim angle, measured from the page's right through the front.
const MARK = Object.freeze({ angle: (50 * Math.PI) / 180, size: "sm" });
// The side column: its distance from the cone's widest rim, the gap before each leader's end, the gap between a count
// and its conversion chip, the gap between rows of one label, and the wrap widths of titles and notes.
const LABEL = Object.freeze({ clearance: 30, leaderGap: 8, valueGap: 8, rowGap: 3, titleWidth: 220, noteWidth: 250 });
// The schematic note under the cone's point.
const NOTE = Object.freeze({ gap: 14, width: 200 });

const toPoints = (points) => points.map((point) => point.join(",")).join(" ");

function angles(from, to) {
  const count = Math.max(1, Math.ceil(Math.abs(to - from) / ARC_STEP));
  return Array.from({ length: count + 1 }, (_, index) => from + ((to - from) * index) / count);
}

function distinctPoints(points) {
  return points.filter((point, index) => {
    const previous = points[(index + points.length - 1) % points.length];
    return point[0] !== previous[0] || point[1] !== previous[1];
  });
}

// How squarely the cone's wall at a page rim angle faces the light: its outward normal leans down by the taper, and the
// inner wall's normal is the reverse.
function facingLight(theta, inward) {
  const phi = theta - Math.PI / 4, norm = Math.hypot(1, CONE.ratio), sign = inward ? -1 : 1;
  const normal = [sign * Math.cos(phi), sign * Math.sin(phi), -sign * CONE.ratio];
  return normal.reduce((sum, value, index) => sum + value * LIGHT[index], 0) / norm;
}

function measureLabel(stage, previous, format, text, measureText, localize) {
  const wrap = (value, style, maxWidth) => wrapLines(value, { style, maxWidth, wordCap: Infinity, measureText });
  const value = wrap(format(stage.count), text.title, LABEL.titleWidth);
  const conversion = previous && measurePill(localize("{0} of previous", [countShareText(stage.count, previous.count, localize.language)]), { size: "sm", measureText });
  const title = wrap(stage.title, TYPE_SCALE.bodyStrong, LABEL.titleWidth);
  const note = wrap(stage.description, TYPE_SCALE.small, LABEL.noteWidth);
  const row = Math.max(value.height, conversion ? conversion.height : 0);
  return {
    value, conversion, title, note, row,
    width: Math.ceil(Math.max(value.width + (conversion ? LABEL.valueGap + conversion.width : 0), title.width, note.width)),
    height: row + LABEL.rowGap + title.height + LABEL.rowGap + note.height,
  };
}

export function layoutSlicedCone({ stages }, measureText, options, localize = englishLabels) {
  const geometry = styleGeometry(options);
  const format = amountFormatter(stages.map((stage) => stage.count), undefined, localize.language);
  const labels = stages.map((stage, index) => measureLabel(stage, stages[index - 1], format, styleText(options), measureText, localize));
  const count = stages.length;

  // Each label's count row centers on its leader; consecutive leaders sit one pitch apart less the rise the cone's
  // tilted rims add, so the pitch is solved from the tallest neighbouring pair.
  const stack = Math.max(...labels.slice(1).map((label, index) => labels[index].height - labels[index].row / 2 + label.row / 2)) + geometry.gap;
  const pitch = evenCeil(Math.max(CONE.minPitch, stack / (1 - TILT * CONE.ratio * Math.sin(MARK.angle))));
  const slice = pitch - CONE.gap;
  const height = (count - 1) * pitch + slice;
  const radius = CONE.ratio * height;
  // Where the cone's straight silhouette meets every rim: the tangent from the projected point to each ellipse.
  const silhouette = Math.asin(TILT * CONE.ratio);
  const front = angles(silhouette, Math.PI - silhouette);
  const back = angles(Math.PI, 2 * Math.PI);
  const note = wrapLines(localize("Schematic shape"), { style: TYPE_SCALE.small, maxWidth: NOTE.width, measureText });

  const place = (x, y) => {
    const project = isometricProjection({ x, y, ...UNIT });
    const at = (rho, theta, z) => project([rho * Math.cos(theta - Math.PI / 4), rho * Math.sin(theta - Math.PI / 4), z]);
    const ellipse = (rho, z) => angles(0, 2 * Math.PI).slice(0, -1).map((theta) => at(rho, theta, z));
    const apex = project([0, 0, 0]);
    const slices = labels.map((label, index) => {
      const zTop = height - index * pitch, zBottom = index === count - 1 ? 0 : zTop - slice;
      const rTop = CONE.ratio * zTop, rBottom = CONE.ratio * zBottom, zMark = (zTop + zBottom) / 2;
      const rim = front.map((theta) => at(rTop, theta, zTop));
      const inner = ellipse(rTop - CONE.lip, zTop);
      const opening = rBottom > CONE.lip ? intersectParts(inner, ellipse(rBottom - CONE.lip, zBottom)) : [];
      return {
        index,
        wall: distinctPoints([...rim, ...(rBottom > 0 ? [...front].reverse().map((theta) => at(rBottom, theta, zBottom)) : [apex])]),
        wallLight: front.map((theta, step) => ({ x: rim[step][0], facing: facingLight(theta, false) })),
        lip: ellipse(rTop, zTop),
        rim,
        inner,
        innerLight: back.map((theta) => ({ x: at(rTop - CONE.lip, theta, zTop)[0], facing: facingLight(theta, true) })),
        hole: opening.length ? opening[0][0] : null,
        marker: at(CONE.ratio * zMark, MARK.angle, zMark),
      };
    });
    const labelX = roundCoordinate(x + radius + LABEL.clearance);
    const placed = labels.map((label, index) => ({ ...label, index, x: labelX, y: roundCoordinate(slices[index].marker[1] - label.row / 2) }));
    placed.slice(1).forEach((label, index) => {
      if (label.y < placed[index].y + placed[index].height) throw new Error("Sliced cone labels overlap: the pitch must clear each label");
    });
    const ghostRim = front.map((theta) => at(radius, theta, height));
    return {
      slices,
      labels: placed,
      ghost: distinctPoints([...angles(Math.PI - silhouette, 2 * Math.PI + silhouette).map((theta) => at(radius, theta, height)), apex]),
      ghostLight: front.map((theta, step) => ({ x: ghostRim[step][0], facing: facingLight(theta, false) })),
      note: { lines: note, x: apex[0], y: roundCoordinate(apex[1] + NOTE.gap) },
    };
  };

  const ink = (layout) => [
    ...layout.ghost,
    ...layout.slices.flatMap((part) => [...part.wall, ...part.lip]),
    ...layout.labels.flatMap((label) => [[label.x, label.y], [label.x + label.width, label.y + label.height]]),
    [layout.note.x - layout.note.lines.width / 2, layout.note.y], [layout.note.x + layout.note.lines.width / 2, layout.note.y + layout.note.lines.height],
  ];
  const points = ink(place(0, 0));
  const [minX, minY] = [0, 1].map((axis) => Math.min(...points.map((point) => point[axis])));
  const [maxX, maxY] = [0, 1].map((axis) => Math.max(...points.map((point) => point[axis])));
  const pad = geometry.padding;
  return {
    geometry,
    width: evenCeil(maxX - minX + pad * 2),
    height: evenCeil(maxY - minY + pad * 2),
    ...place(roundCoordinate(pad - minX), roundCoordinate(pad - minY)),
  };
}

// The base color where a wall faces the light: toward the theme's light role on the lit flank, its shade role away.
function litColor(base, facing, theme) {
  const [light, shade] = theme.mode === "dark" ? [theme.colors.strong, theme.colors.surface] : [theme.colors.surface, theme.colors.strong];
  const amount = Math.min(1, Math.abs(facing) / SHADE.reach);
  return facing >= 0 ? mixHex(base, light, SHADE.lit * amount) : mixHex(base, shade, SHADE.shaded * amount);
}

// A curved wall shaded continuously across the page: one gradient with a stop at every sampled rim angle.
function WallLight({ light, base, points }) {
  const theme = useTheme();
  const xs = light.map((sample) => sample.x), left = Math.min(...xs), right = Math.max(...xs);
  if (right - left < 1) return null;
  const stops = light.map((sample) => ({ offset: roundCoordinate((sample.x - left) / (right - left)), color: litColor(base, sample.facing, theme) }))
    .sort((a, b) => a.offset - b.offset);
  const ys = points.map(([, y]) => y), top = Math.min(...ys), bottom = Math.max(...ys);
  const id = scopedId("sliced-cone-wall", [base, left, right, ...stops.map((stop) => `${stop.offset}${stop.color}`)]);
  return <g>
    <defs>
      <linearGradient id={id} gradientUnits="userSpaceOnUse" x1={left} y1={0} x2={right} y2={0}>
        {stops.map((stop, index) => <stop key={index} offset={stop.offset} stopColor={stop.color} />)}
      </linearGradient>
    </defs>
    <rect x={left} y={top} width={right - left} height={bottom - top} fill={`url(#${id})`} />
  </g>;
}

// The shade gathering down the inner wall, deepest just behind the front rim.
function InnerDepth({ points }) {
  const { colors } = useTheme();
  const [left, top] = [0, 1].map((axis) => Math.min(...points.map((point) => point[axis])));
  const [right, bottom] = [0, 1].map((axis) => Math.max(...points.map((point) => point[axis])));
  const id = scopedId("sliced-cone-depth", [colors.strong]);
  return <g>
    <defs>
      <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={colors.strong} stopOpacity={0} />
        <stop offset="1" stopColor={colors.strong} stopOpacity={SHADE.depth} />
      </linearGradient>
    </defs>
    <rect x={left} y={top} width={right - left} height={bottom - top} fill={`url(#${id})`} />
  </g>;
}

function StageLabel({ label, chip }) {
  const { colors } = useTheme();
  const titleY = label.y + label.row + LABEL.rowGap;
  return <g>
    <TextLines textLines={label.value} x={label.x} y={roundCoordinate(label.y + (label.row - label.value.height) / 2)} textColor={colors.strong} />
    {label.conversion && <Pill pill={label.conversion} x={label.x + Math.ceil(label.value.width) + LABEL.valueGap} y={roundCoordinate(label.y + (label.row - label.conversion.height) / 2)} color={chip} />}
    <TextLines textLines={label.title} x={label.x} y={titleY} textColor={colors.strong} />
    <TextLines textLines={label.note} x={label.x} y={titleY + label.title.height + LABEL.rowGap} textColor={colors.muted} />
  </g>;
}

export function SlicedConeBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const lit = theme.mode !== "dark";
  const shade = lit ? colors.strong : colors.surface;
  const accent = options.accent ?? colors.accent;
  const count = layout.slices.length;
  const byItem = options.colors === "palette";
  const bases = byItem
    ? itemColors(count, { colors: "palette", palette: options.palette || colors.palette, accent })
    : rampColors(accent, count, { faintest: 0.5, deepest: 0, theme });
  const chips = byItem ? bases : bases.map(() => accent);
  const paint = { ...layout.geometry, options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const extent = markerExtent(MARK.size);
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" />
    <StyleShape points={layout.ghost} color={colors.edge} treatment={paint} radius={SOLID_FACE_RADIUS}>
      {lit && <WallLight light={layout.ghostLight} base={colors.edge} points={layout.ghost} />}
    </StyleShape>
    {[...layout.slices].reverse().map((part) => {
      const base = bases[part.index], innerBase = mixHex(base, shade, SHADE.inner);
      return <g key={part.index}>
        <StyleShape points={part.wall} color={base} treatment={paint} radius={SOLID_FACE_RADIUS}>
          {lit && <WallLight light={part.wallLight} base={base} points={part.wall} />}
        </StyleShape>
        <StyleShape points={part.lip} color={prismFaceFills(base, theme).top} treatment={paint} radius={SOLID_FACE_RADIUS} />
        <StyleShape points={part.inner} color={innerBase} treatment={paint} radius={SOLID_FACE_RADIUS}>
          {lit && <WallLight light={part.innerLight} base={innerBase} points={part.inner} />}
          {lit && <InnerDepth points={part.inner} />}
        </StyleShape>
        {part.hole && <StyleShape points={part.hole} color={mixHex(base, shade, SHADE.hole)} treatment={paint} radius={SOLID_FACE_RADIUS} />}
        {lit && <polyline points={toPoints(part.rim)} fill="none" stroke={colors.surface} strokeOpacity={0.75} strokeWidth={1} strokeLinecap="round" strokeLinejoin="round" />}
      </g>;
    })}
    {layout.labels.map((label) => {
      const [x, y] = layout.slices[label.index].marker;
      return <g key={label.index}>
        <Connector x1={x + extent} y1={y} x2={label.x - LABEL.leaderGap} y2={y} color={colors.muted} lineWidth={1} />
        <Marker x={x} y={y} size={MARK.size} color={chips[label.index]} backdrop={bases[label.index]} />
        <StageLabel label={label} chip={chips[label.index]} />
      </g>;
    })}
    <TextLines textLines={layout.note.lines} x={layout.note.x} y={layout.note.y} anchor="middle" textColor={colors.muted} />
  </g>;
}

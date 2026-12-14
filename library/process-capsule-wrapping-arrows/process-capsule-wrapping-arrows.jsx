import React from "react";
import {
  Badge, SOLID_FACE_RADIUS, StyleShape, TYPE_SCALE, TextFitError, TextLines, badgeDimensions, evenCeil, extrudedWalls, insidePolygon, itemColors, measureLines,
  prismFaceFills, rampColors, roundCoordinate, scopedId, styleGeometry, styleText, unionParts, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// Each step is an upright capsule width px wide, rounded fully at both ends; neighboring capsules stand gap px apart and
// every second one hangs lower by drop of the capsule's height, so the bands weave between them.
const CAPSULE = Object.freeze({ width: 154, gap: 30, drop: 0.4 });
// Each step's band is width px across: a constant-width semicircle about the point midway between the capsule it leaves
// and the next, its two straight legs on the two capsules' axes. It turns rise px beyond the end of its own capsule.
const BAND = Object.freeze({ width: 60, rise: 12 });
// The arrowhead: width px across its base, length px from base to tip, the tip inset px inside the next capsule's end.
const HEAD = Object.freeze({ width: 92, length: 34, inset: 22 });
// Capsules and bands are plates with thickness receding along offset (up and right, under the shared light).
const WALL = Object.freeze({ offset: [5, -10] });
// Where a band tucks behind its own capsule's rim, a fold width px wide in the band's shaded face shows it turning over,
// edged by a crease line of crease px at creaseOpacity. Where the band lies on the next capsule it casts a shadow offset
// by shadow px, away from the light, at shadowOpacity.
const FOLD = Object.freeze({ width: 6, crease: 1, creaseOpacity: 0.22, shadow: [-4, 6], shadowOpacity: 0.12 });
// The lit rim where a plate's front meets its top wall.
const RIM = Object.freeze({ width: 1, opacity: 0.75 });
// Arcs are sampled at most step radians apart.
const ARC = Object.freeze({ step: Math.PI / 24 });
// Inside a capsule: the icon badge concentric with the dome at the end the step's band leaves from, the title badgeGap
// px beyond it and the note titleGap px under the title, centered pad px in from the capsule's sides, with the text's
// corners edge px inside the outline and clearance px clear of the incoming arrowhead's tip.
const CONTENT = Object.freeze({ badge: "lg", pad: 14, badgeGap: 10, titleGap: 4, edge: 6, clearance: 12 });
// Each band carries its step number upright at its apex, pad px clear of the band's edges.
const NUMBER = Object.freeze({ style: TYPE_SCALE.display, pad: 4 });
// Ink clearance kept around the body's painted edges.
const EDGE = 2;

const roundPoint = (point) => point.map(roundCoordinate);
const toPoints = (points) => points.map((point) => point.join(",")).join(" ");
const shifted = (points, [dx, dy]) => points.map(([x, y]) => [roundCoordinate(x + dx), roundCoordinate(y + dy)]);

function withoutRepeats(points) {
  return points.filter((point, index) => {
    const next = points[(index + 1) % points.length];
    return point[0] !== next[0] || point[1] !== next[1];
  });
}

function arc(center, radius, from, to) {
  const count = Math.max(2, Math.ceil(Math.abs(to - from) / ARC.step) + 1);
  return Array.from({ length: count }, (_, index) => {
    const angle = from + (to - from) * index / (count - 1);
    return [center[0] + radius * Math.cos(angle), center[1] + radius * Math.sin(angle)];
  });
}

function capsuleOutline(center, top, height) {
  const radius = CAPSULE.width / 2;
  return withoutRepeats([
    ...arc([center, top + radius], radius, Math.PI, Math.PI * 2),
    ...arc([center, top + height - radius], radius, 0, Math.PI),
  ].map(roundPoint));
}

// A band leaving a high capsule over its top for the next, lower one, with the high capsule's top at 0: its outer edge
// from behind the source dome up and over to the head's base, the arrowhead, and its inner edge back. The source leg runs
// down to the dome's center so the capsule hides its end.
function overBand(source, drop) {
  const pitch = CAPSULE.width + CAPSULE.gap, radius = CAPSULE.width / 2, half = BAND.width / 2;
  const target = source + pitch, middle = source + pitch / 2, turn = -BAND.rise;
  const tip = drop + HEAD.inset, base = tip - HEAD.length;
  return {
    outline: [
      [source - half, radius],
      ...arc([middle, turn], pitch / 2 + half, Math.PI, Math.PI * 2),
      [target + half, base],
      [target + HEAD.width / 2, base], [target, tip], [target - HEAD.width / 2, base],
      [target - half, base],
      ...arc([middle, turn], pitch / 2 - half, Math.PI * 2, Math.PI),
      [source + half, radius],
    ],
    apex: [middle, turn - pitch / 2],
  };
}

const boxCorners = (box) => [[box.left, box.top], [box.right, box.top], [box.right, box.bottom], [box.left, box.bottom]];
const boxInside = (box, outline) => boxCorners(box).every((corner) => insidePolygon(corner, [outline]));

// How deep into a dome of radius a block of halfWidth must sit to clear its rounded end.
const domeDepth = (radius, halfWidth) => radius - Math.sqrt(radius * radius - halfWidth * halfWidth);

export function layoutCapsuleWrappingArrows({ steps }, measureText, options) {
  const titleStyle = styleText(options).title;
  const radius = CAPSULE.width / 2, pitch = CAPSULE.width + CAPSULE.gap, textWidth = CAPSULE.width - CONTENT.pad * 2;
  const badgeSize = badgeDimensions(CONTENT.badge).badgeSize;

  const texts = steps.map((step) => {
    const title = wrapLines(step.label, { style: titleStyle, maxWidth: textWidth, measureText });
    const note = wrapLines(step.description, { style: TYPE_SCALE.small, maxWidth: textWidth, measureText });
    return { title, note, width: Math.max(title.width, note.width), height: title.height + CONTENT.titleGap + note.height };
  });
  const lead = radius + badgeSize / 2 + CONTENT.badgeGap;
  const height = evenCeil(Math.max(radius * 2, ...texts.map((text) => (
    lead + text.height + Math.max(HEAD.inset + CONTENT.clearance, domeDepth(radius, text.width / 2 + CONTENT.edge) + CONTENT.clearance)
  ))));
  const drop = evenCeil(height * CAPSULE.drop);
  const mirror = (points) => points.map(([x, y]) => [x, roundCoordinate(drop + height - y)]);

  const capsules = steps.map((_, index) => {
    const center = index * pitch, top = index % 2 ? drop : 0, departsTop = index % 2 === 0;
    const outline = capsuleOutline(center, top, height);
    const badgeCenter = departsTop ? top + radius : top + height - radius;
    const text = texts[index];
    const textTop = departsTop ? badgeCenter + badgeSize / 2 + CONTENT.badgeGap : badgeCenter - badgeSize / 2 - CONTENT.badgeGap - text.height;
    const textBox = { left: center - text.width / 2 - CONTENT.edge, right: center + text.width / 2 + CONTENT.edge, top: textTop, bottom: textTop + text.height };
    if (!boxInside(textBox, outline)) throw new Error(`Step ${index + 1}'s text does not sit inside its capsule`);
    const walls = extrudedWalls(outline, WALL.offset);
    return {
      center, outline, walls, silhouette: unionParts([outline, ...walls.map((wall) => wall.points)])[0][0].map(roundPoint), text,
      badge: [roundCoordinate(center - badgeSize / 2), roundCoordinate(badgeCenter - badgeSize / 2)],
      titleTop: roundCoordinate(textTop), noteTop: roundCoordinate(textTop + text.title.height + CONTENT.titleGap),
    };
  });

  const bands = steps.map((_, index) => {
    const over = overBand(index * pitch, drop);
    const outline = withoutRepeats((index % 2 ? mirror(over.outline) : over.outline).map(roundPoint));
    const apex = index % 2 ? mirror([over.apex])[0] : over.apex;
    const number = measureLines([String(index + 1).padStart(2, "0")], { style: NUMBER.style, measureText });
    const numberBox = {
      left: apex[0] - number.width / 2 - NUMBER.pad, right: apex[0] + number.width / 2 + NUMBER.pad,
      top: apex[1] - number.height / 2 - NUMBER.pad, bottom: apex[1] + number.height / 2 + NUMBER.pad,
    };
    if (!boxInside(numberBox, outline)) throw new TextFitError(`Step ${index + 1}'s number does not fit on its band`);
    return { outline, walls: extrudedWalls(outline, WALL.offset), number, numberAt: [roundCoordinate(apex[0]), roundCoordinate(apex[1] - number.height / 2)] };
  });

  const ink = [...capsules, ...bands].flatMap((part) => [...part.outline, ...part.walls.flatMap((wall) => wall.points)]);
  const [left, top] = [0, 1].map((axis) => Math.min(...ink.map((point) => point[axis])));
  const [right, bottom] = [0, 1].map((axis) => Math.max(...ink.map((point) => point[axis])));
  return {
    width: evenCeil(right - left + EDGE * 2),
    height: evenCeil(bottom - top + EDGE * 2),
    origin: [roundCoordinate(EDGE - left), roundCoordinate(EDGE - top)],
    capsules, bands,
  };
}

function Plate({ outline, walls, color, paint, lit, children }) {
  const theme = useTheme(), fills = prismFaceFills(color, theme);
  return <g>
    {walls.map((wall, index) => (
      <StyleShape key={index} points={wall.points} color={wall.facing === "top" ? fills.top : fills.right} treatment={paint} radius={SOLID_FACE_RADIUS} />
    ))}
    <StyleShape points={outline} color={color} treatment={paint} radius={SOLID_FACE_RADIUS} light="upright">{children}</StyleShape>
    {lit && walls.filter((wall) => wall.facing === "top").map((wall, index) => (
      <polyline key={index} points={toPoints(wall.points.slice(0, wall.points.length / 2))} fill="none" stroke={theme.colors.surface} strokeOpacity={RIM.opacity} strokeWidth={RIM.width} strokeLinecap="round" strokeLinejoin="round" />
    ))}
  </g>;
}

// Text inside a capsule or on a band reads its ink in that face's own contrast context.
function FaceText({ textLines, x, y, role }) {
  const { colors } = useTheme();
  return <TextLines textLines={textLines} x={x} y={y} anchor="middle" textColor={colors[role]} />;
}

// The band tucking behind its own capsule: the capsule's silhouette widened into a fold of the band's shaded face, edged
// by a crease, painted on the band only.
function Fold({ band, capsule, shade, lit }) {
  const { colors } = useTheme();
  const clipId = scopedId("capsule-fold", [toPoints(band.outline)]);
  return <g>
    <defs><clipPath id={clipId}><polygon points={toPoints(band.outline)} /></clipPath></defs>
    <g clipPath={`url(#${clipId})`} fill="none" strokeLinejoin="round">
      {lit && <polygon points={toPoints(capsule.silhouette)} stroke={colors.strong} strokeOpacity={FOLD.creaseOpacity} strokeWidth={(FOLD.width + FOLD.crease) * 2} />}
      <polygon points={toPoints(capsule.silhouette)} stroke={shade} strokeWidth={FOLD.width * 2} />
    </g>
  </g>;
}

// The band's shadow where it lies across the next capsule, painted on that capsule's front only.
function CastOnCapsule({ band, capsule }) {
  const { colors } = useTheme();
  const clipId = scopedId("capsule-cast", [toPoints(capsule.outline)]);
  return <g>
    <defs><clipPath id={clipId}><polygon points={toPoints(capsule.outline)} /></clipPath></defs>
    <polygon points={toPoints(shifted(band.outline, FOLD.shadow))} clipPath={`url(#${clipId})`} fill={colors.strong} fillOpacity={FOLD.shadowOpacity} />
  </g>;
}

export function CapsuleWrappingArrowsBody({ layout, options, steps }) {
  const theme = useTheme(), { colors } = theme;
  const accent = options.accent ?? colors.accent;
  const count = layout.capsules.length, palette = options.colors === "palette";
  const bases = palette
    ? itemColors(count, { ...options, accent, palette: options.palette || colors.palette })
    : rampColors(accent, count, { faintest: 0.5, theme });
  const paint = styleGeometry({ ...theme.options, cardFill: "solid", borderWeight: "none", shadow: "none" });
  const lit = theme.mode !== "dark";
  const order = layout.capsules.map((_, index) => count - 1 - index);
  return <g transform={`translate(${layout.origin[0]} ${layout.origin[1]})`}>
    {order.map((index) => {
      const band = layout.bands[index], capsule = layout.capsules[index], next = layout.capsules[index + 1];
      return <g key={index}>
        {lit && next && <CastOnCapsule band={band} capsule={next} />}
        <Plate outline={band.outline} walls={band.walls} color={bases[index]} paint={paint} lit={lit}>
          <FaceText textLines={band.number} x={band.numberAt[0]} y={band.numberAt[1]} role="strong" />
        </Plate>
        <Fold band={band} capsule={capsule} shade={prismFaceFills(bases[index], theme).right} lit={lit} />
        <Plate outline={capsule.outline} walls={capsule.walls} color={colors.edge} paint={paint} lit={lit}>
          <Badge icon={steps[index].icon} size={CONTENT.badge} radius="full" x={capsule.badge[0]} y={capsule.badge[1]} color={palette ? bases[index] : accent} />
          <FaceText textLines={capsule.text.title} x={capsule.center} y={capsule.titleTop} role="strong" />
          <FaceText textLines={capsule.text.note} x={capsule.center} y={capsule.noteTop} role="body" />
        </Plate>
      </g>;
    })}
  </g>;
}

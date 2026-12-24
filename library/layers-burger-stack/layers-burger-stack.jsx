import React from "react";
import {
  englishLabels,
  BADGE_SIZES, Badge, Connector, SOLID_FACE_RADIUS, SolidShadow, StyleShape, StyleSolid, Surface, TYPE_SCALE, TextLines, contactShadow, cylinderFaces, evenAngles, evenCeil, floorCirclePoint, isometricProjection, mixHex,
  prismFaceFills, roundCoordinate, scopedId, seriesColors, spreadLabels, styleGeometry, styleText, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// The view: a floor circle of radius r spans r px on each side of its center and depth r px deep, so round layers read
// as flat ellipses seen from a little above.
const VIEW = Object.freeze({ depth: 0.2 });
// Every layer's palette color is mixed pastel toward the surface.
const PASTEL = 0.08;
// Fillings between the buns for each count of middle items, top down; fewer items drop the thinner fillings first.
const FILLINGS = Object.freeze({ 1: ["patty"], 2: ["lettuce", "patty"], 3: ["lettuce", "cheese", "patty"], 4: ["lettuce", "tomato", "cheese", "patty"] });
// The top bun is a dome of radius and height whose profile is a superellipse of exponent curve, sampled at levels and
// across its width; the bottom bun is a frustum widening from baseRadius to topRadius over height.
const TOP_BUN = Object.freeze({ radius: 152, height: 74, curve: 2.4, levels: 160, columns: 80 });
const BOTTOM_BUN = Object.freeze({ radius: 138, topRadius: 152, height: 34 });
// Sesame seeds sit on the dome from low to high fractions of its height, count of them spread on a golden spiral, each
// length by width px, kept where the dome faces the viewer at least facing; cream mixes them from the surface.
const SEEDS = Object.freeze({ count: 46, low: 0.16, high: 0.95, length: 4.6, width: 2, facing: 0.3, cream: 0.16, tilt: 70 });
// A ruffled lettuce leaf: radius rippling by wave over waves lobes, thickness thick, and a frill hanging frill px below
// its rim plus up to ruffle more over ruffles folds, flaring out by flare; sampled at segments around.
const LETTUCE = Object.freeze({ radius: 162, wave: 5, waves: 11, thickness: 7, frill: 4, ruffle: 10, ruffles: 8, flare: 4, segments: 96 });
// Tomato slices of radius and thickness stand reach from the center at floor angles (90 right, 180 front, 270 left),
// their cut tops showing pale flesh, a core and locules around it.
const TOMATO = Object.freeze({ radius: 54, thickness: 16, reach: 136, angles: [68, 128, 236, 292], flesh: 0.82, core: 0.2, locules: 5, loculeRing: 0.52, locule: 0.17, pale: 0.32, gel: 0.12 });
// A square cheese slice with corners reach from the center, thickness thick; its front corner folds over the patty rim
// and drapes up to drape px down its side, sampled at arc points.
const CHEESE = Object.freeze({ reach: 182, thickness: 6, drape: 28, arc: 16, rimGap: 1 });
// The patty: a cylinder of radius and height, its side textured with specks (dark and light), each up to speck px long.
const PATTY = Object.freeze({ radius: 156, height: 46, specks: 54, speck: 3.2, char: 0.34, crumb: 0.28 });
// The dome's highlight: the surface color at opacity fading out across a radial gradient centered up and left.
const HIGHLIGHT = Object.freeze({ opacity: 0.5, cx: 0.34, cy: 0.22, r: 0.75 });
// Labels sit in a column gap px outside the widest layer on each side, an icon badge first; a leader runs from
// anchorGap px beside the layer, bending elbow px before the badge when labels on one side need spreading by rowGap.
const LABEL = Object.freeze({ gap: 40, elbow: 18, badge: "sm", textGap: 10, text: 230, wordCap: 300, titleGap: 2, rowGap: 14, anchorGap: 8, domeLevel: 0.42 });
// The floor shadow under the bottom bun, and the note naming the layers schematic gap px under it.
const FLOOR = Object.freeze({ spread: 6 });
const NOTE = Object.freeze({ gap: 16, text: "Layer thickness and ingredient shapes are schematic" });

const circle = ([u, v], radius, count = 24) => evenAngles(count).map((angle) => floorCirclePoint([u, v], radius, angle));
const jitter = (index, salt) => {
  const value = Math.sin(index * 12.9898 + salt * 78.233) * 43758.5453;
  return value - Math.floor(value);
};
const rounded = (points) => points.map(([x, y]) => [roundCoordinate(x), roundCoordinate(y)]);
// The front half of a ring sampled at segments, from the left silhouette (135° in [u, v]) round the front to the right.
const frontIndices = (segments) => Array.from({ length: segments / 2 + 1 }, (_, step) => (((3 * segments) / 8 - step) % segments + segments) % segments);

const domeRadius = (level) => TOP_BUN.radius * Math.max(0, 1 - (level / TOP_BUN.height) ** TOP_BUN.curve) ** (1 / TOP_BUN.curve);
const domeSlope = (level) => {
  const f = Math.min(level / TOP_BUN.height, 0.999), p = TOP_BUN.curve;
  return (-TOP_BUN.radius / TOP_BUN.height) * f ** (p - 1) * (1 - f ** p) ** (1 / p - 1);
};

// The dome's page outline: the upper envelope of its level ellipses across its width, closed by the base's front rim.
function domeOutline(base) {
  const { radius, height, levels, columns } = TOP_BUN;
  const xs = Array.from({ length: columns + 1 }, (_, index) => -radius + (2 * radius * index) / columns);
  const upper = xs.map((x) => {
    const lowest = Array.from({ length: levels + 1 }, (_, index) => (height * index) / levels).reduce((best, level) => {
      const r = domeRadius(level);
      return r < Math.abs(x) ? best : Math.min(best, -(base + level) - VIEW.depth * Math.sqrt(r * r - x * x));
    }, -base);
    return [x, lowest];
  });
  const rim = [...xs].reverse().slice(1, -1).map((x) => [x, -base + VIEW.depth * Math.sqrt(radius * radius - x * x)]);
  return rounded([...upper, ...rim]);
}

// Seeds on the dome where it faces the viewer: the view direction in [u, v, z] is (1, 1, 2 depth / sqrt 2).
function domeSeeds(project, base) {
  const view = [1, 1, 2 * VIEW.depth * Math.SQRT1_2], viewLength = Math.hypot(...view);
  return Array.from({ length: SEEDS.count }, (_, index) => {
    const fraction = (index + 0.5) / SEEDS.count;
    const level = TOP_BUN.height * (SEEDS.high - (SEEDS.high - SEEDS.low) * Math.sqrt(fraction));
    const angle = index * 2.399963, r = domeRadius(level);
    const normal = [Math.cos(angle), Math.sin(angle), -domeSlope(level)];
    const facing = normal.reduce((sum, value, axis) => sum + value * view[axis], 0) / (Math.hypot(...normal) * viewLength);
    if (facing < SEEDS.facing) return null;
    const [x, y] = project([r * Math.cos(angle), r * Math.sin(angle), base + level]);
    return { x, y, rotate: roundCoordinate((jitter(index, 1) - 0.5) * SEEDS.tilt * 2) };
  }).filter(Boolean);
}

function lettuceFaces(project, z) {
  const { radius, wave, waves, thickness, frill, ruffle, ruffles, flare, segments } = LETTUCE, top = z + thickness;
  const angle = (index) => (index * 2 * Math.PI) / segments;
  const rim = (index) => radius + wave * Math.sin(waves * angle(index));
  const ring = Array.from({ length: segments }, (_, index) => project([rim(index) * Math.cos(angle(index)), rim(index) * Math.sin(angle(index)), top]));
  const front = frontIndices(segments), span = segments / 2;
  const hem = front.map((index, step) => {
    const t = step / span, drop = thickness + frill + ruffle * (0.5 - 0.5 * Math.cos(2 * Math.PI * ruffles * t)) * Math.sqrt(Math.sin(Math.PI * t));
    const r = rim(index) + flare * Math.sqrt(Math.sin(Math.PI * t));
    return project([r * Math.cos(angle(index)), r * Math.sin(angle(index)), top - drop]);
  });
  return { top: ring, sides: [{ facing: "round", points: [...front.map((index) => ring[index]), ...hem.reverse()] }] };
}

function tomatoSlices(project, z) {
  const { radius, thickness } = TOMATO, top = z + thickness;
  const ellipse = (center, r) => circle(center, r).map(([u, v]) => project([u, v, top]));
  return TOMATO.angles.map((angle) => floorCirclePoint([0, 0], TOMATO.reach, angle))
    .sort(([au, av], [bu, bv]) => au + av - (bu + bv))
    .map((center) => ({
      faces: cylinderFaces(project, [center[0], center[1], z], radius, thickness),
      flesh: ellipse(center, radius * TOMATO.flesh),
      core: ellipse(center, radius * TOMATO.core),
      locules: evenAngles(TOMATO.locules).map((angle) => ellipse(floorCirclePoint(center, radius * TOMATO.loculeRing, angle), radius * TOMATO.locule)),
      span: [project([center[0], center[1], z])[0] - radius, project([center[0], center[1], z])[0] + radius],
    }));
}

// Where the segment from a to b, inside to outside, crosses the circle of radius around the center.
function circleCrossing([au, av], [bu, bv], radius) {
  const du = bu - au, dv = bv - av, a = du * du + dv * dv, b = 2 * (au * du + av * dv), c = au * au + av * av - radius * radius;
  const t = (-b + Math.sqrt(b * b - 4 * a * c)) / (2 * a);
  return [au + t * du, av + t * dv];
}

function cheeseFaces(project, z) {
  const { reach, thickness, drape, arc, rimGap } = CHEESE, top = z + thickness, rim = PATTY.radius + rimGap;
  const [back, right, front, left] = [0, 90, 180, 270].map((angle) => floorCirclePoint([0, 0], reach, angle));
  const fold = [circleCrossing(right, front, rim), circleCrossing(left, front, rim)];
  const [startAngle, endAngle] = fold.map(([u, v]) => Math.atan2(v, u));
  const arcAngles = Array.from({ length: arc + 1 }, (_, step) => startAngle + ((endAngle - startAngle) * step) / arc);
  const arcPoints = arcAngles.map((angle) => [rim * Math.cos(angle), rim * Math.sin(angle)]);
  const quad = (a, b) => [[...a, z], [...b, z], [...b, top], [...a, top]].map(project);
  const hem = arcPoints.map(([u, v], step) => project([u, v, top - thickness - drape * Math.sin((Math.PI * step) / arc) ** 1.3]));
  const arcTop = arcPoints.map(([u, v]) => project([u, v, top]));
  return {
    top: [back, right].map(([u, v]) => project([u, v, top])).concat(arcTop, [project([...left, top])]),
    sides: [
      { facing: "right", points: quad(right, fold[0]) },
      { facing: "left", points: quad(fold[1], left) },
      { facing: "round", points: [...arcTop, ...[...hem].reverse()] },
    ],
  };
}

function pattySpecks(project, z) {
  const { radius, height, specks } = PATTY;
  return Array.from({ length: specks }, (_, index) => {
    const t = 0.06 + 0.88 * jitter(index, 2), angle = Math.PI * (0.75 - t);
    const [x, y] = project([radius * Math.cos(angle), radius * Math.sin(angle), z + height * (0.14 + 0.72 * jitter(index, 3))]);
    return { x, y, squash: roundCoordinate(0.35 + 0.65 * Math.sqrt(Math.sin(Math.PI * t))), dark: jitter(index, 4) < 0.62, size: roundCoordinate(0.55 + 0.45 * jitter(index, 5)) };
  });
}

const THICKNESS = Object.freeze({ bottomBun: BOTTOM_BUN.height, patty: PATTY.height, cheese: CHEESE.thickness, tomato: TOMATO.thickness, lettuce: LETTUCE.thickness, topBun: TOP_BUN.height });

function layerGeometry(kind, project, z) {
  const symmetric = (reach, level) => ({ reach: { "-1": reach, 1: reach }, anchorZ: level });
  if (kind === "bottomBun") return { faces: cylinderFaces(project, [0, 0, z], BOTTOM_BUN.radius, BOTTOM_BUN.height, BOTTOM_BUN.topRadius), ...symmetric((BOTTOM_BUN.radius + BOTTOM_BUN.topRadius) / 2, z + BOTTOM_BUN.height / 2) };
  if (kind === "patty") {
    return {
      faces: cylinderFaces(project, [0, 0, z], PATTY.radius, PATTY.height), specks: pattySpecks(project, z), ...symmetric(PATTY.radius, z + PATTY.height / 2),
    };
  }
  if (kind === "cheese") return { faces: cheeseFaces(project, z), ...symmetric(CHEESE.reach, z + CHEESE.thickness / 2) };
  if (kind === "lettuce") return { faces: lettuceFaces(project, z), ...symmetric(LETTUCE.radius + LETTUCE.wave + LETTUCE.flare, z + LETTUCE.thickness / 2) };
  if (kind === "tomato") {
    const slices = tomatoSlices(project, z);
    return { slices, reach: { "-1": -Math.min(...slices.map((slice) => slice.span[0])), 1: Math.max(...slices.map((slice) => slice.span[1])) }, anchorZ: z + TOMATO.thickness / 2 };
  }
  const level = TOP_BUN.height * LABEL.domeLevel;
  return { outline: domeOutline(z), seeds: domeSeeds(project, z), summit: -(z + TOP_BUN.height), ...symmetric(domeRadius(level), z + level) };
}

export function layoutBurgerStack({ layers }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const badgeSize = BADGE_SIZES[LABEL.badge].badgeSize;
  const project = isometricProjection({ x: 0, y: 0, unitX: Math.SQRT1_2, unitY: Math.SQRT1_2 * VIEW.depth, unitZ: 1 });

  const kinds = ["topBun", ...FILLINGS[layers.length - 2], "bottomBun"];
  let level = 0;
  const stack = kinds.map((kind, index) => ({ kind, index })).reverse().map((layer) => {
    const placed = { ...layer, ...layerGeometry(layer.kind, project, level) };
    level += THICKNESS[layer.kind];
    return placed;
  });
  const floorShadow = contactShadow(project, circle([0, 0], BOTTOM_BUN.radius), 0, FLOOR.spread);

  const anchors = [...stack].reverse().map((layer, index) => {
    const side = index % 2 ? -1 : 1;
    return { side, x: side * (layer.reach[side] + LABEL.anchorGap), y: project([0, 0, layer.anchorZ])[1] };
  });
  const entries = layers.map((layer) => {
    const title = wrapLines(layer.title, { style: style.title, maxWidth: LABEL.text, wordCap: LABEL.wordCap, measureText });
    const description = wrapLines(layer.description, { style: TYPE_SCALE.small, maxWidth: LABEL.text, wordCap: LABEL.wordCap, measureText });
    const textHeight = title.height + LABEL.titleGap + description.height;
    return { title, description, textHeight, width: Math.max(title.width, description.width), height: Math.max(badgeSize, textHeight) };
  });
  const tops = new Array(layers.length);
  [-1, 1].forEach((side) => {
    const members = anchors.map((anchor, index) => index).filter((index) => anchors[index].side === side);
    const placed = spreadLabels(members.map((index) => ({ center: anchors[index].y, height: entries[index].height })), { top: -Infinity, gap: LABEL.rowGap });
    members.forEach((index, at) => { tops[index] = placed[at]; });
  });
  const column = Math.max(...stack.flatMap((layer) => [layer.reach[-1], layer.reach[1]])) + LABEL.gap;
  const labels = layers.map((layer, index) => {
    const anchor = anchors[index], entry = entries[index], center = tops[index] + entry.height / 2;
    const badgeEdge = anchor.side * column, badgeX = anchor.side > 0 ? badgeEdge : badgeEdge - badgeSize;
    const textX = anchor.side > 0 ? badgeX + badgeSize + LABEL.textGap : badgeX - LABEL.textGap;
    const bend = Math.abs(center - anchor.y) >= 1, elbowX = badgeEdge - anchor.side * LABEL.elbow;
    return {
      layer, side: anchor.side, entry, badgeX: roundCoordinate(badgeX), badgeY: roundCoordinate(center - badgeSize / 2),
      textX: roundCoordinate(textX), textY: roundCoordinate(center - entry.textHeight / 2),
      leader: bend
        ? { points: rounded([[anchor.x, anchor.y], [elbowX, anchor.y], [elbowX, center], [badgeEdge, center]]) }
        : { x1: roundCoordinate(anchor.x), y1: roundCoordinate(anchor.y), x2: roundCoordinate(badgeEdge), y2: roundCoordinate(anchor.y) },
    };
  });

  const note = wrapLines(localize(NOTE.text), { style: TYPE_SCALE.small, maxWidth: column * 2, measureText });
  const noteY = Math.max(...floorShadow.map(([, y]) => y)) + NOTE.gap;
  const sideWidth = (side) => Math.max(0, ...labels.filter((label) => label.side === side).map((label) => label.entry.width));
  const left = -column - badgeSize - LABEL.textGap - sideWidth(-1), right = column + badgeSize + LABEL.textGap + sideWidth(1);
  const summit = stack.at(-1).summit;
  const top = Math.min(summit, ...labels.map((label) => Math.min(label.badgeY, label.textY)));
  const bottom = Math.max(noteY + note.height, ...labels.map((label) => Math.max(label.badgeY + badgeSize, label.textY + label.entry.textHeight)));
  return {
    width: evenCeil(right - left + padding * 2), height: evenCeil(bottom - top + padding * 2),
    shiftX: roundCoordinate(padding - left), shiftY: roundCoordinate(padding - top),
    floorShadow, stack, labels, note, noteY: roundCoordinate(noteY),
  };
}

const pointList = (points) => points.map((point) => point.join(",")).join(" ");

function TopBun({ layer, color, paint }) {
  const theme = useTheme(), { colors } = theme;
  const gradientId = scopedId("burger-dome-light", [layer.outline[0], layer.summit, colors.surface]);
  const seedId = scopedId("burger-seed", [color, colors.surface]);
  return <g>
    <StyleShape points={layer.outline} color={color} treatment={paint} radius={SOLID_FACE_RADIUS} light="round" />
    {theme.mode !== "dark" && <g>
      <defs>
        <radialGradient id={gradientId} cx={HIGHLIGHT.cx} cy={HIGHLIGHT.cy} r={HIGHLIGHT.r}>
          <stop offset="0" stopColor={colors.surface} stopOpacity={HIGHLIGHT.opacity} />
          <stop offset="1" stopColor={colors.surface} stopOpacity="0" />
        </radialGradient>
      </defs>
      <polygon points={pointList(layer.outline)} fill={`url(#${gradientId})`} />
    </g>}
    <defs>
      <g id={seedId}>
        <ellipse cx="0" cy="0.8" rx={SEEDS.length} ry={SEEDS.width} fill={mixHex(color, colors.strong, 0.22)} />
        <ellipse cx="0" cy="0" rx={SEEDS.length} ry={SEEDS.width} fill={mixHex(colors.surface, color, SEEDS.cream)} />
      </g>
    </defs>
    {layer.seeds.map((seed, index) => <use key={index} href={`#${seedId}`} transform={`translate(${seed.x} ${seed.y}) rotate(${seed.rotate})`} />)}
  </g>;
}

function Patty({ layer, color, paint }) {
  const { colors } = useTheme();
  const darkId = scopedId("burger-speck-dark", [color, colors.strong]), lightId = scopedId("burger-speck-light", [color, colors.surface]);
  return <g>
    <StyleSolid faces={layer.faces} color={color} treatment={paint} />
    <defs>
      <ellipse id={darkId} cx="0" cy="0" rx={PATTY.speck} ry={PATTY.speck * 0.5} fill={mixHex(color, colors.strong, PATTY.char)} />
      <ellipse id={lightId} cx="0" cy="0" rx={PATTY.speck * 0.7} ry={PATTY.speck * 0.4} fill={mixHex(color, colors.surface, PATTY.crumb)} />
    </defs>
    {layer.specks.map((speck, index) => <use key={index} href={`#${speck.dark ? darkId : lightId}`} transform={`translate(${speck.x} ${speck.y}) scale(${roundCoordinate(speck.squash * speck.size)} ${speck.size})`} />)}
  </g>;
}

function Tomato({ layer, color, paint }) {
  const theme = useTheme(), { colors } = theme, top = prismFaceFills(color, theme).top;
  return <g>
    {layer.slices.map((slice, index) => <g key={index}>
      <StyleSolid faces={slice.faces} color={color} treatment={paint} />
      <polygon points={pointList(slice.flesh)} fill={mixHex(top, colors.surface, TOMATO.pale)} />
      {slice.locules.map((locule, at) => <polygon key={at} points={pointList(locule)} fill={mixHex(color, colors.strong, TOMATO.gel)} />)}
      <polygon points={pointList(slice.core)} fill={mixHex(top, colors.surface, TOMATO.pale)} />
    </g>)}
  </g>;
}

function Layer({ layer, color, paint }) {
  if (layer.kind === "topBun") return <TopBun layer={layer} color={color} paint={paint} />;
  if (layer.kind === "patty") return <Patty layer={layer} color={color} paint={paint} />;
  if (layer.kind === "tomato") return <Tomato layer={layer} color={color} paint={paint} />;
  return <StyleSolid faces={layer.faces} color={color} treatment={paint} />;
}

export function BurgerStackBody({ layout, options }) {
  const theme = useTheme();
  const { colors } = theme;
  const fills = seriesColors(layout.labels.length, { palette: options.palette || colors.palette, theme });
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const layerColor = (index) => mixHex(fills[index], colors.surface, PASTEL);
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} />
    <g transform={`translate(${layout.shiftX} ${layout.shiftY})`}>
      <SolidShadow kind="contact" points={layout.floorShadow} />
      {layout.stack.map((layer) => <Layer key={layer.index} layer={layer} color={layerColor(layer.index)} paint={paint} />)}
      {layout.labels.map((label, index) => <g key={index}>
        {label.leader.points ? <Connector route="orthogonal" points={label.leader.points} cap="round" /> : <Connector {...label.leader} cap="round" />}
        <Badge icon={label.layer.icon} size={LABEL.badge} x={label.badgeX} y={label.badgeY} radius="full" color={fills[index]} variant="solid" />
        <TextLines textLines={label.entry.title} x={label.textX} y={label.textY} anchor={label.side > 0 ? "start" : "end"} textColor={colors.strong} />
        <TextLines textLines={label.entry.description} x={label.textX} y={label.textY + label.entry.title.height + LABEL.titleGap} anchor={label.side > 0 ? "start" : "end"} textColor={colors.muted} />
      </g>)}
      <TextLines textLines={layout.note} x={0} y={layout.noteY} anchor="middle" textColor={colors.muted} />
    </g>
  </g>;
}

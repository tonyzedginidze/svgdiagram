import React from "react";
import {
  englishLabels,
  Badge, Connector, badgeDimensions, SolidShadow, StyleSolid, Surface, TYPE_SCALE, TextLines, accentShade, contactShadow, cylinderFaces, evenCeil, extrusionFaces, measureBadgeLabel, mixHex,
  roundCoordinate, scopedId, styleGeometry, styleText, useTheme, wrapEyebrow, wrapLines,
} from "svgdiagram-ai/kit";

// Page px per world px along the racetracks' long axis s (right, gently down), toward the viewer t (down and left) and
// straight up z.
const VIEW = Object.freeze({ s: [1, 0.16], t: [-0.3, 0.42], z: 1 });
// Each racetrack runs straights halfLength either side of its center, turns on a centerline radius, and is a band px
// wide and thickness px thick; each turn is sampled in samples steps.
const RING = Object.freeze({ halfLength: 62, radius: 46, band: 14, thickness: 6, samples: 12 });
// The lowest ring stands base px above the ground; levels stand at least minGap apart, more when their labels need it,
// leaving rowGap between label rows.
const LEVEL = Object.freeze({ base: 48, minGap: 54, rowGap: 12 });
// Each trail tile is tile px long along the centerline, gap px from the next, half px either side of it and height px
// tall; the first starts lead px behind the plane's center. Curves are sampled every step px.
const TRAIL = Object.freeze({ tile: 12, gap: 4, half: 4.5, height: 2, lead: 28, step: 6 });
// A plane's outline on its port side, nose along +a and wing along +b, mirrored for starboard; it flies lift px above
// its ring (or the runway) and is thickness px thick, its shadow offset shadow px back on the runway.
const PLANE = Object.freeze({
  lift: 3, thickness: 3, shadow: 4,
  half: [[20, 0], [19, 1.4], [16, 3], [10, 3.6], [4, 3.6], [-5, 18], [-10, 18.5], [-7, 3.6], [-14, 3], [-19, 9], [-22, 9], [-20.5, 2.2], [-22, 0]],
});
// The mast is radius px thick and rises cap px over the top ring; the beacon at its foot is a frustum radius px wide at
// the ground, top px at its top, height px tall, with a contact shadow spread px.
const MAST = Object.freeze({ radius: 2.5, cap: 10 });
const BEACON = Object.freeze({ radius: 12, top: 5, height: 14, shadow: 3 });
// The runway slab starts at start px along s, runs length px, spans t from near px to near + width and is thickness px
// thick; the next plane touches down touchdown px in, the landing plane stands at the landing fraction of its length.
// Threshold stripes are stripeLength px long, stripeWidth wide, count across with margin at the edges, inset px from its
// end; centerline dashes are dash px long, dashGap apart, dashHalf px half wide, from dashStart to dashEnd px from the ends.
const RUNWAY = Object.freeze({
  start: 40, length: 330, near: 78, width: 50, thickness: 8, touchdown: 34, landing: 0.58, shadow: 3,
  stripeLength: 20, stripeWidth: 4, stripes: 6, margin: 6, inset: 6, dash: 14, dashGap: 10, dashHalf: 1.2, dashStart: 40, dashEnd: 12,
});
// Level labels stand gap px right of the stack, a badge then the text badgeGap px after it, wrapping at width px with
// lineGap between title and wait.
const LABEL = Object.freeze({ gap: 16, badge: "xs", badgeGap: 8, width: 190, lineGap: 2 });
// Runway captions wrap at width px, drop px below the runway's front edge, and keep gap px apart.
const CAPTION = Object.freeze({ width: 200, drop: 14, gap: 28, lineGap: 2 });
// The key stands gap px over the top label row, its swatch swatchGap px from its text and the value valueGap from the
// heading.
const KEY = Object.freeze({ gap: 18, swatchGap: 8, valueGap: 6 });

const pointList = (points) => points.map((point) => point.join(",")).join(" ");

function viewProjection(x, y) {
  return ([s, t, z]) => [roundCoordinate(x + s * VIEW.s[0] + t * VIEW.t[0]), roundCoordinate(y + s * VIEW.s[1] + t * VIEW.t[1] - z * VIEW.z)];
}

// The racetrack outline at radius from its centerline's centers, both turns sampled.
function racetrack(radius) {
  const steps = Array.from({ length: RING.samples + 1 }, (_, index) => (index * Math.PI) / RING.samples);
  return [
    ...steps.map((angle) => [RING.halfLength + radius * Math.sin(angle), -radius * Math.cos(angle)]),
    ...steps.map((angle) => [-RING.halfLength - radius * Math.sin(angle), radius * Math.cos(angle)]),
  ];
}

const QUARTER = (Math.PI * RING.radius) / 2;
const STRAIGHT = 2 * RING.halfLength;
const PERIMETER = 4 * QUARTER + 2 * STRAIGHT;

// The centerline point distance px behind the plane, which holds at the right apex heading back (-t): around the front
// right turn, along the front straight, around the left turn, back along the far straight and the rear right turn.
function centerlinePoint(distance) {
  const { halfLength: h, radius: r } = RING;
  const pieces = [
    [QUARTER, (d) => [h + r * Math.cos(d / r), r * Math.sin(d / r)]],
    [STRAIGHT, (d) => [h - d, r]],
    [2 * QUARTER, (d) => [-h + r * Math.cos(Math.PI / 2 + d / r), r * Math.sin(Math.PI / 2 + d / r)]],
    [STRAIGHT, (d) => [-h + d, -r]],
    [QUARTER, (d) => [h + r * Math.cos(1.5 * Math.PI + d / r), r * Math.sin(1.5 * Math.PI + d / r)]],
  ];
  let rest = ((distance % PERIMETER) + PERIMETER) % PERIMETER;
  for (const [length, at] of pieces) {
    if (rest <= length) return at(rest);
    rest -= length;
  }
  return pieces.at(-1)[1](QUARTER);
}

// One trail tile from distance from to to behind the plane, as a floor polygon following the curve.
function tileOutline(from, to) {
  const count = Math.max(1, Math.ceil((to - from) / TRAIL.step));
  const centers = Array.from({ length: count + 1 }, (_, index) => {
    const d = from + ((to - from) * index) / count, [s, t] = centerlinePoint(d);
    const [s0, t0] = centerlinePoint(d - 0.5), [s1, t1] = centerlinePoint(d + 0.5), length = Math.hypot(s1 - s0, t1 - t0);
    return { s, t, ns: -(t1 - t0) / length, nt: (s1 - s0) / length };
  });
  return [
    ...centers.map(({ s, t, ns, nt }) => [s + ns * TRAIL.half, t + nt * TRAIL.half]),
    ...[...centers].reverse().map(({ s, t, ns, nt }) => [s - ns * TRAIL.half, t - nt * TRAIL.half]),
  ];
}

// A plane's floor outline centered at [s, t], heading along the unit [hs, ht].
function planeOutline([s, t], [hs, ht]) {
  const outline = [...PLANE.half, ...PLANE.half.slice(1, -1).reverse().map(([a, b]) => [a, -b])];
  return outline.map(([a, b]) => [s + a * hs - b * ht, t + a * ht + b * hs]);
}

const facePoints = (faces) => [faces.top, ...(faces.holes ?? []), ...faces.sides.map((side) => side.points)];
const box = (x, y, width, height) => ({ left: x, top: y, right: x + width, bottom: y + height });

function measureRow(entry, index, durationLabel, style, measureText) {
  const badge = measureBadgeLabel(String(index + 1), { size: LABEL.badge, measureText });
  const title = wrapLines(entry.label, { style: style.title, maxWidth: LABEL.width, wordCap: Infinity, measureText });
  const heading = wrapLines(`${durationLabel}:`, { style: TYPE_SCALE.small, maxWidth: LABEL.width, wordCap: Infinity, measureText });
  const value = wrapLines(String(entry.value), { style: TYPE_SCALE.smallStrong, maxWidth: LABEL.width, wordCap: Infinity, measureText });
  const { badgeSize } = badgeDimensions(LABEL.badge);
  const textWidth = Math.max(title.width, heading.width + KEY.valueGap + value.width);
  return {
    badge, badgeSize, title, heading, value,
    width: Math.ceil(badgeSize + LABEL.badgeGap + textWidth), height: Math.max(badgeSize, title.height + LABEL.lineGap + Math.max(heading.height, value.height)),
  };
}

function buildScene(plan, project) {
  const { entries, rows, gap, key, captions, inService } = plan;
  // Every level is the lowest one lifted by its altitude, so the ring, plane, trail tiles and mast between levels are
  // drawn once and placed per level.
  const base = LEVEL.base, top = base + RING.thickness, apex = centerlinePoint(0), longest = Math.max(...entries.map((entry) => entry.value));
  const prototype = {
    ring: extrusionFaces(project, [racetrack(RING.radius + RING.band / 2), racetrack(RING.radius - RING.band / 2)], base, RING.thickness),
    plane: extrusionFaces(project, [planeOutline(apex, [0, -1])], top + PLANE.lift, PLANE.thickness),
    tiles: Array.from({ length: longest }, (_, tile) => {
      const from = TRAIL.lead + tile * (TRAIL.tile + TRAIL.gap);
      return extrusionFaces(project, [tileOutline(from, from + TRAIL.tile)], top, TRAIL.height);
    }),
    mast: cylinderFaces(project, [0, 0, base + RING.thickness / 2], MAST.radius, gap),
  };
  const center = project([apex[0], apex[1], top + PLANE.lift]);
  const levels = entries.map((entry, index) => ({ lift: index * gap, tiles: entry.value, center: [center[0], roundCoordinate(center[1] - index * gap)] }));
  const firstMast = cylinderFaces(project, [0, 0, BEACON.height], MAST.radius, base + RING.thickness / 2 - BEACON.height);
  const capFoot = base + (entries.length - 1) * gap + RING.thickness / 2;
  const mastCap = cylinderFaces(project, [0, 0, capFoot], MAST.radius, RING.thickness / 2 + MAST.cap);
  const beacon = cylinderFaces(project, [0, 0, 0], BEACON.radius, BEACON.height, BEACON.top);
  const circle = Array.from({ length: 16 }, (_, index) => [BEACON.radius * Math.cos((index * Math.PI) / 8), BEACON.radius * Math.sin((index * Math.PI) / 8)]);
  const beaconShadow = contactShadow(project, circle, 0, BEACON.shadow);

  const { start, length, near, width, thickness } = RUNWAY, end = start + length, far = near + width, middle = near + width / 2;
  const runwayFloor = [[start, near], [end, near], [end, far], [start, far]];
  const runway = extrusionFaces(project, [runwayFloor], 0, thickness);
  const runwayShadow = contactShadow(project, runwayFloor, 0, RUNWAY.shadow);
  const flat = (points) => points.map(([s, t]) => project([s, t, thickness]));
  const span = width - 2 * RUNWAY.margin - RUNWAY.stripeWidth;
  const stripes = Array.from({ length: RUNWAY.stripes }, (_, index) => {
    const t0 = near + RUNWAY.margin + (span * index) / (RUNWAY.stripes - 1), s0 = start + RUNWAY.inset;
    return flat([[s0, t0], [s0 + RUNWAY.stripeLength, t0], [s0 + RUNWAY.stripeLength, t0 + RUNWAY.stripeWidth], [s0, t0 + RUNWAY.stripeWidth]]);
  });
  const dashes = [];
  for (let s0 = start + RUNWAY.dashStart; s0 + RUNWAY.dash <= end - RUNWAY.dashEnd; s0 += RUNWAY.dash + RUNWAY.dashGap) {
    dashes.push(flat([[s0, middle - RUNWAY.dashHalf], [s0 + RUNWAY.dash, middle - RUNWAY.dashHalf], [s0 + RUNWAY.dash, middle + RUNWAY.dashHalf], [s0, middle + RUNWAY.dashHalf]]));
  }
  const landingAt = [start + RUNWAY.landing * length, middle];
  const landing = inService === undefined ? null : {
    plane: extrusionFaces(project, [planeOutline(landingAt, [1, 0])], thickness + PLANE.lift, PLANE.thickness),
    shadow: planeOutline([landingAt[0], landingAt[1] - PLANE.shadow], [1, 0]).map(([s, t]) => project([s, t, thickness])),
  };
  const touchdown = project([start + RUNWAY.touchdown, middle, thickness]);
  const descent = { from: levels[0].center, to: touchdown };

  // Front-bottom edge of the runway, for captions hung under it.
  const edgeY = (x) => {
    const s = (x - project([0, far, 0])[0]) / VIEW.s[0];
    return project([Math.min(end, Math.max(start, s)), far, 0])[1];
  };
  const frontLeft = project([start, far, 0]);
  const nameBox = { x: frontLeft[0], width: captions.name.width };
  nameBox.top = roundCoordinate(edgeY(nameBox.x + nameBox.width) + CAPTION.drop);
  let landingBox = null;
  if (landing) {
    const under = project([landingAt[0], far, 0])[0];
    const x = Math.max(under - captions.landing.width / 2, nameBox.x + nameBox.width + CAPTION.gap);
    landingBox = { x: roundCoordinate(x), width: captions.landing.width, top: roundCoordinate(edgeY(x + captions.landing.width) + CAPTION.drop) };
  }

  const right = Math.max(...[...facePoints(prototype.ring), ...facePoints(prototype.plane)].flat().map(([x]) => x));
  const labelX = Math.ceil(right + LABEL.gap);
  const labels = levels.map((level, index) => ({ ...rows[index], x: labelX, top: roundCoordinate(level.center[1] - rows[index].height / 2), centerY: level.center[1] }));
  const keyTop = roundCoordinate(labels.at(-1).top - KEY.gap - key.height);
  const keyBox = { x: labelX, top: keyTop };

  const polygons = [
    ...levels.flatMap((level) => [...facePoints(prototype.ring), ...prototype.tiles.slice(0, level.tiles).flatMap(facePoints), ...facePoints(prototype.plane)]
      .map((points) => points.map(([x, y]) => [x, y - level.lift]))),
    ...facePoints(firstMast), ...facePoints(mastCap), ...facePoints(beacon), beaconShadow, ...facePoints(runway), runwayShadow,
    ...(landing ? [...facePoints(landing.plane), landing.shadow] : []),
  ];
  const boxes = [
    ...labels.map((label) => box(label.x, label.top, label.width, label.height)),
    box(keyBox.x, keyBox.top, key.width, key.height),
    box(nameBox.x, nameBox.top, captions.name.width, captions.name.height),
    ...(landingBox ? [box(landingBox.x, landingBox.top, captions.landing.width, captions.landing.height)] : []),
  ];
  const xs = [...polygons.flat().map(([x]) => x), ...boxes.flatMap((item) => [item.left, item.right])];
  const ys = [...polygons.flat().map(([, y]) => y), ...boxes.flatMap((item) => [item.top, item.bottom])];
  return {
    origin: project([0, 0, 0]), prototype, levels, firstMast, mastCap, beacon, beaconShadow, runway, runwayShadow, stripes, dashes, landing, descent, labels, keyBox, nameBox, landingBox,
    extent: { minX: Math.min(...xs), maxX: Math.max(...xs), minY: Math.min(...ys), maxY: Math.max(...ys) },
  };
}

export function layoutHoldingStack({ name, description, inService, durationLabel, entries }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const rows = entries.map((entry, index) => measureRow(entry, index, durationLabel, style, measureText));
  const gap = Math.max(LEVEL.minGap, Math.max(...rows.map((row) => row.height)) + LEVEL.rowGap);

  const swatchFaces = (project) => extrusionFaces(project, [[[0, -TRAIL.half], [TRAIL.tile, -TRAIL.half], [TRAIL.tile, TRAIL.half], [0, TRAIL.half]]], 0, TRAIL.height);
  const swatchPoints = facePoints(swatchFaces(viewProjection(0, 0))).flat();
  const swatch = { minX: Math.min(...swatchPoints.map(([x]) => x)), minY: Math.min(...swatchPoints.map(([, y]) => y)) };
  swatch.width = Math.max(...swatchPoints.map(([x]) => x)) - swatch.minX;
  swatch.height = Math.max(...swatchPoints.map(([, y]) => y)) - swatch.minY;
  const keyValue = wrapLines("= 1", { style: TYPE_SCALE.smallStrong, maxWidth: 400, wordCap: Infinity, measureText });
  const keyHeading = wrapLines(durationLabel, { style: TYPE_SCALE.small, maxWidth: 400, wordCap: Infinity, measureText });
  const key = {
    swatch, value: keyValue, heading: keyHeading,
    width: Math.ceil(swatch.width + KEY.swatchGap + keyValue.width + KEY.valueGap + keyHeading.width), height: Math.max(swatch.height, keyValue.height, keyHeading.height),
  };

  const nameLines = wrapLines(name, { style: style.title, maxWidth: CAPTION.width, wordCap: Infinity, measureText });
  const descriptionLines = wrapLines(description, { style: TYPE_SCALE.small, maxWidth: CAPTION.width, wordCap: Infinity, measureText });
  const captions = {
    name: { title: nameLines, description: descriptionLines, width: Math.ceil(Math.max(nameLines.width, descriptionLines.width)), height: nameLines.height + CAPTION.lineGap + descriptionLines.height },
  };
  if (inService !== undefined) {
    const eyebrow = wrapEyebrow(localize("Landing now"), { maxWidth: CAPTION.width, wordCap: Infinity, measureText });
    const title = wrapLines(inService, { style: style.title, maxWidth: CAPTION.width, wordCap: Infinity, measureText });
    captions.landing = { eyebrow, title, width: Math.ceil(Math.max(eyebrow.width, title.width)), height: eyebrow.height + CAPTION.lineGap + title.height };
  }

  const plan = { entries, rows, gap, key, captions, inService };
  const draft = buildScene(plan, viewProjection(0, 0));
  const scene = buildScene(plan, viewProjection(padding - draft.extent.minX, padding - draft.extent.minY));
  const keyY = scene.keyBox.top + (key.height - swatch.height) / 2 - swatch.minY;
  return {
    width: evenCeil(scene.extent.maxX + padding), height: evenCeil(scene.extent.maxY + padding),
    scene, key, captions, gap,
    swatch: swatchFaces(viewProjection(scene.keyBox.x - swatch.minX, keyY)),
  };
}

export function HoldingStackBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const accent = options.accent ?? colors.accent;
  const trail = mixHex(accent, colors.surface, 0.4);
  const runwayColor = mixHex(colors.muted, colors.surface, 0.3);
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const { scene, key, captions } = layout;
  const ink = accentShade(accent, theme);
  const scope = [...scene.origin, layout.gap, accent, colors.line, colors.muted];
  const ids = {
    ring: scopedId("holding-stack-ring", scope), plane: scopedId("holding-stack-plane", scope), mast: scopedId("holding-stack-mast", scope),
    tile: (tile) => scopedId("holding-stack-tile", [tile, ...scope]),
  };
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} />
    <SolidShadow points={scene.runwayShadow} kind="contact" />
    <StyleSolid faces={scene.runway} color={runwayColor} treatment={paint} />
    {[...scene.stripes, ...scene.dashes].map((points, index) => <polygon key={index} points={pointList(points)} fill={colors.surface} />)}
    {scene.landing && <g>
      <SolidShadow points={scene.landing.shadow} kind="contact" />
      <StyleSolid faces={scene.landing.plane} color={accent} treatment={paint} />
    </g>}
    <Connector x1={scene.descent.from[0]} y1={scene.descent.from[1]} x2={scene.descent.to[0]} y2={scene.descent.to[1]} dash="dashed" lineWidth={1.5} head color={colors.muted} />
    <SolidShadow points={scene.beaconShadow} kind="contact" />
    <StyleSolid faces={scene.beacon} color={colors.muted} treatment={paint} />
    <defs>
      <g id={ids.ring}><StyleSolid faces={scene.prototype.ring} color={colors.line} treatment={paint} /></g>
      <g id={ids.plane}><StyleSolid faces={scene.prototype.plane} color={accent} treatment={paint} /></g>
      <g id={ids.mast}><StyleSolid faces={scene.prototype.mast} color={colors.muted} treatment={paint} /></g>
      {scene.prototype.tiles.map((faces, tile) => <g key={tile} id={ids.tile(tile)}><StyleSolid faces={faces} color={trail} treatment={paint} /></g>)}
    </defs>
    <StyleSolid faces={scene.firstMast} color={colors.muted} treatment={paint} />
    {scene.levels.map((level, index) => <g key={index}>
      {index > 0 && <use href={`#${ids.mast}`} x={0} y={-(level.lift - layout.gap)} />}
      <use href={`#${ids.ring}`} x={0} y={-level.lift} />
      {Array.from({ length: level.tiles }, (_, tile) => <use key={tile} href={`#${ids.tile(tile)}`} x={0} y={-level.lift} />)}
      <use href={`#${ids.plane}`} x={0} y={-level.lift} />
    </g>)}
    <StyleSolid faces={scene.mastCap} color={colors.muted} treatment={paint} />
    {scene.labels.map((label, index) => {
      const textX = label.x + label.badgeSize + LABEL.badgeGap, valueY = label.top + label.title.height + LABEL.lineGap;
      return <g key={index}>
        <Badge label={label.badge} size={LABEL.badge} shape="square" radius="full" x={label.x} y={roundCoordinate(label.centerY - label.badgeSize / 2)} color={accent} />
        <TextLines textLines={label.title} x={textX} y={label.top} textColor={colors.strong} />
        <TextLines textLines={label.heading} x={textX} y={valueY} textColor={colors.muted} />
        <TextLines textLines={label.value} x={roundCoordinate(textX + label.heading.width + KEY.valueGap)} y={valueY} textColor={ink} />
      </g>;
    })}
    <StyleSolid faces={layout.swatch} color={trail} treatment={paint} />
    <TextLines textLines={key.value} x={roundCoordinate(scene.keyBox.x + key.swatch.width + KEY.swatchGap)} y={roundCoordinate(scene.keyBox.top + (key.height - key.value.height) / 2)} textColor={ink} />
    <TextLines textLines={key.heading} x={roundCoordinate(scene.keyBox.x + key.swatch.width + KEY.swatchGap + key.value.width + KEY.valueGap)} y={roundCoordinate(scene.keyBox.top + (key.height - key.heading.height) / 2)} textColor={colors.muted} />
    <TextLines textLines={captions.name.title} x={scene.nameBox.x} y={scene.nameBox.top} textColor={colors.strong} />
    <TextLines textLines={captions.name.description} x={scene.nameBox.x} y={scene.nameBox.top + captions.name.title.height + CAPTION.lineGap} textColor={colors.muted} />
    {scene.landingBox && <g>
      <TextLines textLines={captions.landing.eyebrow} x={scene.landingBox.x} y={scene.landingBox.top} textColor={ink} />
      <TextLines textLines={captions.landing.title} x={scene.landingBox.x} y={scene.landingBox.top + captions.landing.eyebrow.height + CAPTION.lineGap} textColor={colors.strong} />
    </g>}
  </g>;
}

import React from "react";
import {
  englishLabels,
  Connector, SolidShadow, StyleShape, StyleSolid, Surface, TYPE_SCALE, TextLines, amountFormatter, boxFaces, castShadow, contactShadow, countShareText, evenCeil,
  extrusionFaces, isometricProjection, mixHex, paletteColor, prismFaceFills, roundCoordinate, seededRandom, styleGeometry, styleText, unionParts, useTheme, wrapEyebrow,
  wrapLines,
} from "svgdiagram-ai/kit";

// Page px per grid unit across the floor; a unit of height spans as many page px as a floor edge.
const GRID = Object.freeze({ unitX: 13 });
const UNIT_Z = (GRID.unitX * 2) / Math.sqrt(3);
// The haystack: a half-ellipsoid of radius and height in grid units, sampled every 360 / segments degrees around and in
// profile steps from foot to crown; caps are the shading bands it is painted in, foot first.
const STACK = Object.freeze({ radius: 6.5, height: 8.5, segments: 48, profile: 16, caps: 6 });
// The cutaway removes the front wedge between these floor angles (degrees in the u-v plane; 45 faces the viewer).
const CUT = Object.freeze({ from: 7, to: 83 });
// Straw: dashed meridians every 360 / meridians degrees up to crownAngle, section rows rowPitch units apart, drawn in the
// hay mixed shade of the way toward the theme's ink.
const STRAW = Object.freeze({ meridians: 44, crownAngle: 80, rowPitch: 0.42, width: 1, opacity: 0.6, shade: 0.34, dashes: ["7 3", "4 4", "9 3", "5 3"] });
// Needles in grid units: length in the stack and in the tray, width, the share of the length the point tapers over, and
// the eye slot as shares of the length and of the width.
const NEEDLE = Object.freeze({ stackLength: 2.6, trayLength: 4, width: 0.32, taper: 0.38, eyeFrom: 0.05, eyeTo: 0.15, eyeWidth: 0.36, arcSteps: 6, highlight: 0.55, dash: "3 2" });
// Needles in the cutaway stay margin units inside the section, at least spacing apart, tilted at most tilt degrees.
const SECTION = Object.freeze({ margin: 0.45, spacing: 1.15, tilt: 55, tries: 400, seed: 7 });
// The tray: needles pitch units apart, at most perRow a row, rowGap between rows, margin inside the rim; wall, base and
// rim sizes in units; gap px clear of the stack's shadow.
const TRAY = Object.freeze({ pitch: 0.9, perRow: 12, rowGap: 0.6, margin: 0.9, wall: 0.4, base: 0.4, rim: 0.3, gap: 28 });
const SHADOW = Object.freeze({ contact: 0.15 });
// Hay is amber mixed pale of the way toward the surface; the cut section darkens section toward the ink.
const HAY = Object.freeze({ pale: 0.3, section: 0.1 });
// Text: wrap widths, the stack tag's leader, gaps between blocks, the legend swatch and the key.
const LABEL = Object.freeze({ width: 220, wordCap: 300, leader: 34, leaderGap: 6, gap: 16, swatch: 30, swatchGap: 10, countGap: 6, rowGap: 6, columnGap: 32, keyGap: 22, lineGap: 2 });

const radians = (degrees) => (degrees * Math.PI) / 180;
const projectionAt = (x, y) => isometricProjection({ x, y, unitX: GRID.unitX, unitZ: UNIT_Z });
const profileAngle = (step) => (step * Math.PI) / (2 * STACK.profile);
const radiusAt = (angle) => STACK.radius * Math.cos(angle);
const heightAt = (angle) => STACK.height * Math.sin(angle);
const floorPoint = (radius, degrees, z) => [radius * Math.cos(radians(degrees)), radius * Math.sin(radians(degrees)), z];
const around = (from, to, steps) => Array.from({ length: steps + 1 }, (_, index) => from + ((to - from) * index) / steps);
const pathOf = (rings) => rings.map((ring) => `M${ring.map((point) => point.join(",")).join("L")}Z`).join("");
const extentOf = (points) => ({
  minX: Math.min(...points.map(([x]) => x)), maxX: Math.max(...points.map(([x]) => x)), minY: Math.min(...points.map(([, y]) => y)), maxY: Math.max(...points.map(([, y]) => y)),
});

// A needle in its own plane, eye at x = 0 and point at x = length: its outline and the slot of its eye.
function needleShape(length) {
  const half = NEEDLE.width / 2, taper = length * (1 - NEEDLE.taper), eye = half * NEEDLE.eyeWidth;
  const arc = around(90, 270, NEEDLE.arcSteps).map((degrees) => [half + half * Math.cos(radians(degrees)), half * Math.sin(radians(degrees))]);
  return {
    outline: [[taper, -half], [length, 0], [taper, half], ...arc],
    eye: [[length * NEEDLE.eyeFrom, -eye], [length * NEEDLE.eyeTo, -eye], [length * NEEDLE.eyeTo, eye], [length * NEEDLE.eyeFrom, eye]],
    highlight: [[half * 2, -half * 0.35], [taper, -half * 0.35]],
  };
}

// A needle laid on a plane through origin along the [u, v, z] directions along and across it, projected to the page.
function placedNeedle(project, length, origin, along, across) {
  const shape = needleShape(length);
  const place = ([x, y]) => project(origin.map((value, axis) => value + x * along[axis] + y * across[axis]));
  return { outline: shape.outline.map(place), eye: shape.eye.map(place), highlight: shape.highlight.map(place) };
}

// The page outline of the solid of revolution above profile step `from`: the union of its horizontal disks.
function capOutline(project, from) {
  const disks = around(from, STACK.profile - 1, STACK.profile - 1 - from).map((step) => {
    const angle = profileAngle(step);
    return around(0, 360, STACK.segments).slice(0, -1).map((degrees) => project(floorPoint(radiusAt(angle), degrees, heightAt(angle))));
  });
  return unionParts(disks)[0][0];
}

// Whether the haystack's surface at a [u, v, z] point faces the viewer, who looks down the (-1, -1, -1) direction.
const facesViewer = ([u, v, z]) => u / STACK.radius ** 2 + v / STACK.radius ** 2 + z / STACK.height ** 2 > 0;
const inCut = (degrees) => degrees >= CUT.from && degrees <= CUT.to;

// Dashed meridians where the remaining surface faces the viewer.
function meridians(project) {
  const steps = STACK.profile * 2, crown = radians(STRAW.crownAngle);
  return around(0, 360, STRAW.meridians).slice(0, -1).map((degrees) => degrees + 180 / STRAW.meridians).filter((degrees) => !inCut(degrees)).flatMap((degrees, index) => {
    const runs = [[]];
    around(0, crown, steps).forEach((angle) => {
      const point = floorPoint(radiusAt(angle), degrees, heightAt(angle));
      if (facesViewer(point)) runs.at(-1).push(project(point));
      else if (runs.at(-1).length) runs.push([]);
    });
    return runs.filter((run) => run.length >= 2).map((points) => ({ points, dash: STRAW.dashes[index % STRAW.dashes.length] }));
  });
}

// One cut face of the wedge: the half-profile standing on the floor ray at `degrees`, with its straw rows.
function sectionFace(project, degrees) {
  const profile = around(0, STACK.profile, STACK.profile).map((step) => floorPoint(radiusAt(profileAngle(step)), degrees, heightAt(profileAngle(step))));
  const rows = [];
  for (let z = STRAW.rowPitch / 2; z < STACK.height - STRAW.rowPitch; z += STRAW.rowPitch) {
    const reach = STACK.radius * Math.sqrt(1 - (z / STACK.height) ** 2) - STRAW.rowPitch / 2;
    if (reach > STRAW.rowPitch) rows.push([project(floorPoint(STRAW.rowPitch / 2, degrees, z)), project(floorPoint(reach, degrees, z))]);
  }
  return { degrees, points: [project([0, 0, 0]), ...profile.map(project)], rows };
}

// Where each hidden needle sits in the section: alternating faces, at seeded positions inside the profile and apart
// from the needles already placed. Positions carry no data.
function sectionNeedles(count) {
  const random = seededRandom(SECTION.seed), placed = [[], []];
  const inside = ([s, z]) => s >= SECTION.margin && z >= SECTION.margin
    && (s / (STACK.radius - SECTION.margin)) ** 2 + (z / (STACK.height - SECTION.margin)) ** 2 <= 1;
  return Array.from({ length: count }, (_, index) => {
    const face = index % 2, half = NEEDLE.stackLength / 2;
    let best = null;
    for (let attempt = 0; attempt < SECTION.tries; attempt++) {
      const center = [random() * STACK.radius, random() * STACK.height], tilt = radians((random() * 2 - 1) * SECTION.tilt), turn = random() < 0.5 ? 1 : -1;
      const direction = [Math.cos(tilt) * turn, Math.sin(tilt)];
      const eye = [center[0] - direction[0] * half, center[1] - direction[1] * half], point = [center[0] + direction[0] * half, center[1] + direction[1] * half];
      if (![eye, center, point].every(inside)) continue;
      const clearance = Math.min(Infinity, ...placed[face].map((other) => Math.hypot(other.center[0] - center[0], other.center[1] - center[1])));
      if (!best || clearance > best.clearance) best = { center, eye, direction, clearance };
      if (clearance >= SECTION.spacing) break;
    }
    if (!best) throw new Error("No position inside the haystack section holds a needle");
    placed[face].push(best);
    return { face, eye: best.eye, direction: best.direction };
  });
}

function projectStack(project, hidden) {
  const caps = Array.from({ length: STACK.caps }, (_, index) => {
    const step = Math.round(STACK.profile * (Math.asin(index / STACK.caps) / (Math.PI / 2)));
    return capOutline(project, step);
  });
  const base = around(0, 360, STACK.segments).slice(0, -1).map((degrees) => floorPoint(STACK.radius, degrees, 0).slice(0, 2));
  const faces = [sectionFace(project, CUT.from), sectionFace(project, CUT.to)];
  const needles = hidden.map(({ face, eye, direction }) => {
    const degrees = faces[face].degrees, ray = [Math.cos(radians(degrees)), Math.sin(radians(degrees))];
    const inPlane = ([s, z]) => [s * ray[0], s * ray[1], z];
    return placedNeedle(project, NEEDLE.stackLength, inPlane(eye), inPlane(direction), inPlane([-direction[1], direction[0]]));
  });
  const shadows = { cast: castShadow(project, base, 0, STACK.height), contact: contactShadow(project, base, 0, SHADOW.contact) };
  return {
    caps, faces, needles, shadows, meridians: meridians(project), apex: project([0, 0, STACK.height]),
    floor: [project([0, 0, 0]), ...around(CUT.from, CUT.to, STACK.segments / 4).map((degrees) => project(floorPoint(STACK.radius, degrees, 0)))],
    extent: extentOf([...caps[0], ...shadows.cast, ...shadows.contact]),
  };
}

// The tray: a slab with a raised rim, holding one needle per slot, found needles first.
function trayPlan(needleCount) {
  const columns = Math.min(needleCount, TRAY.perRow), rows = Math.ceil(needleCount / columns);
  const inner = [columns * TRAY.pitch + TRAY.margin * 2, rows * NEEDLE.trayLength + (rows - 1) * TRAY.rowGap + TRAY.margin * 2];
  return { columns, rows, inner };
}

function projectTray(project, plan, found) {
  const [innerU, innerV] = plan.inner, wall = TRAY.wall;
  const outer = [[-wall, -wall], [innerU + wall, -wall], [innerU + wall, innerV + wall], [-wall, innerV + wall]];
  const hole = [[0, 0], [innerU, 0], [innerU, innerV], [0, innerV]];
  const slab = boxFaces(project, [-wall, -wall, 0], [innerU + wall * 2, innerV + wall * 2, TRAY.base]);
  const rim = extrusionFaces(project, [outer, hole], TRAY.base, TRAY.rim);
  const slots = Array.from({ length: plan.columns * plan.rows }, (_, index) => index).slice(0, plan.count).map((index) => {
    const column = index % plan.columns, row = Math.floor(index / plan.columns);
    const origin = [TRAY.margin + column * TRAY.pitch + TRAY.pitch / 2, innerV - TRAY.margin - row * (NEEDLE.trayLength + TRAY.rowGap), TRAY.base];
    return { found: index < found, needle: placedNeedle(project, NEEDLE.trayLength, origin, [0, -1, 0], [1, 0, 0]) };
  });
  const shadows = { cast: castShadow(project, outer, 0, TRAY.base + TRAY.rim), contact: contactShadow(project, outer, 0, SHADOW.contact) };
  return {
    slab, rim, slots, shadows, floorCenter: project([innerU / 2, innerV / 2, 0]),
    extent: extentOf([...slab.top, ...slab.left, ...slab.right, ...rim.top, ...shadows.cast, ...shadows.contact]),
  };
}

// A whole count's share of another, marked "~" when the tenth of a percent it shows is rounded.
function rateText(part, whole, localize) {
  const text = countShareText(part, whole, localize.language), exact = (BigInt(part) * 1000n) % BigInt(whole) === 0n;
  return { text: exact || /^[<>]/.test(text) ? text : `~${text}`, rounded: !exact && !/^[<>]/.test(text) };
}

const swatchNeedle = (x, y, length) => {
  const scale = length / NEEDLE.trayLength;
  return placedNeedle(([u, v]) => [roundCoordinate(x + u * scale), roundCoordinate(y + v * scale)], NEEDLE.trayLength, [0, 0, 0], [1, 0, 0], [0, 1, 0]);
};

export function layoutHaystackNeedles(parameters, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const { totalCount, relevantCount, foundCount, markValue, unit, stackLabel, foundLabel, hiddenLabel } = parameters;
  const hiddenCount = relevantCount - foundCount;
  const format = amountFormatter([totalCount, relevantCount, foundCount, hiddenCount, markValue], undefined, localize.language);
  const wrap = (text, textStyle, maxWidth = LABEL.width) => wrapLines(text, { style: textStyle, maxWidth, wordCap: LABEL.wordCap, measureText });

  const stack = projectStack(projectionAt(0, 0), sectionNeedles(hiddenCount / markValue));
  const tag = { count: wrap(format(totalCount), style.title), label: wrap(stackLabel, TYPE_SCALE.small) };
  tag.width = Math.ceil(Math.max(tag.count.width, tag.label.width));
  tag.height = tag.count.height + LABEL.lineGap + tag.label.height;
  tag.x = stack.apex[0];
  tag.y = roundCoordinate(stack.apex[1] - LABEL.leader - tag.height);

  const plan = { ...trayPlan(relevantCount / markValue), count: relevantCount / markValue };
  const draftTray = projectTray(projectionAt(0, 0), plan, foundCount / markValue);
  const trayLeft = Math.ceil(stack.extent.maxX + TRAY.gap);
  const tray = projectTray(projectionAt(roundCoordinate(trayLeft - draftTray.extent.minX), roundCoordinate(-draftTray.floorCenter[1])), plan, foundCount / markValue);

  const legendRows = [[format(foundCount), foundLabel, true], [format(hiddenCount), hiddenLabel, false]].map(([count, label, found]) => {
    const countLines = wrap(count, style.title), labelLines = wrap(label, TYPE_SCALE.body);
    return { found, countLines, labelLines, height: Math.max(countLines.height, labelLines.height), countWidth: Math.ceil(countLines.width), labelWidth: Math.ceil(labelLines.width) };
  });
  const countWidth = Math.max(...legendRows.map((row) => row.countWidth));
  const legendHeight = legendRows.reduce((sum, row) => sum + row.height, 0) + LABEL.rowGap * (legendRows.length - 1);
  let rowTop = Math.floor(tray.extent.minY - LABEL.gap - legendHeight);
  const legend = legendRows.map((row) => {
    const placed = { ...row, top: rowTop, labelTop: roundCoordinate(rowTop + (style.title.lineSpacing - TYPE_SCALE.body.lineSpacing) / 2), swatchY: roundCoordinate(rowTop + style.title.lineSpacing / 2) };
    rowTop += row.height + LABEL.rowGap;
    return placed;
  });
  const legendCountRight = tray.extent.minX + LABEL.swatch + LABEL.swatchGap + countWidth, legendLabelLeft = legendCountRight + LABEL.countGap;

  const rates = [[localize("Hit rate"), relevantCount, totalCount], [localize("Find rate"), foundCount, relevantCount]].map(([heading, part, whole]) => {
    const rate = rateText(part, whole, localize);
    const lines = { heading: wrapEyebrow(heading, { maxWidth: LABEL.width, wordCap: LABEL.wordCap, measureText }), value: wrap(rate.text, style.title), detail: wrap(localize("{0} of {1}", [format(part), format(whole)]), TYPE_SCALE.small) };
    return { ...lines, rounded: rate.rounded, width: Math.ceil(Math.max(lines.heading.width, lines.value.width, lines.detail.width)), height: lines.heading.height + lines.value.height + lines.detail.height };
  });
  const ratesTop = Math.ceil(tray.extent.maxY + LABEL.gap);
  let rateLeft = tray.extent.minX;
  const placedRates = rates.map((rate) => {
    const placed = { ...rate, x: rateLeft, y: ratesTop };
    rateLeft += rate.width + LABEL.columnGap;
    return placed;
  });

  const keyTexts = [localize("1 needle = {0} of the {1}", [format(markValue), unit]), localize("Stack size and needle positions are schematic"), ...(rates.some((rate) => rate.rounded) ? [localize("~ rounded to one decimal")] : [])];
  const keyTop = Math.ceil(Math.max(stack.extent.maxY, ratesTop + Math.max(...rates.map((rate) => rate.height))) + LABEL.keyGap);
  let keyY = keyTop;
  const key = keyTexts.map((text, index) => {
    const lines = wrap(text, TYPE_SCALE.small, LABEL.wordCap * 2), x = stack.extent.minX + (index === 0 ? LABEL.swatch + LABEL.swatchGap : 0);
    const entry = { lines, x, y: keyY, swatchY: roundCoordinate(keyY + TYPE_SCALE.small.lineSpacing / 2) };
    keyY += lines.height + LABEL.lineGap;
    return entry;
  });

  const minX = Math.min(stack.extent.minX, tag.x - tag.width / 2), minY = Math.min(tag.y, legend[0].top);
  const maxX = Math.max(tray.extent.maxX, tag.x + tag.width / 2, legendLabelLeft + Math.max(...legendRows.map((row) => row.labelWidth)), rateLeft - LABEL.columnGap,
    ...key.map((entry) => entry.x + entry.lines.width));
  const shift = [Math.ceil(padding - minX), Math.ceil(padding - minY)];
  return {
    width: evenCeil(maxX + shift[0] + padding), height: evenCeil(keyY - LABEL.lineGap + shift[1] + padding), shift,
    stack, tag, tray, legend, legendCountRight, legendLabelLeft, legendSwatchX: tray.extent.minX, rates: placedRates, key, keySwatchX: stack.extent.minX,
  };
}

function Needle({ needle, color }) {
  const { colors } = useTheme();
  return <g>
    <path d={pathOf([needle.outline, needle.eye])} fill={color} fillRule="evenodd" />
    <polyline points={needle.highlight.map((point) => point.join(",")).join(" ")} fill="none" stroke={colors.surface} strokeOpacity={NEEDLE.highlight} strokeWidth={1} strokeLinecap="round" />
  </g>;
}

function NeedleSlot({ needle }) {
  const { colors } = useTheme();
  return <path d={pathOf([needle.outline])} fill="none" stroke={colors.muted} strokeWidth={1} strokeDasharray={NEEDLE.dash} strokeLinejoin="round" />;
}

export function HaystackNeedlesBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const accent = options.accent ?? colors.accent;
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const hay = mixHex(paletteColor("amber"), colors.surface, HAY.pale), hayFaces = prismFaceFills(hay, theme);
  const sectionFaces = prismFaceFills(mixHex(hay, colors.strong, HAY.section), theme), straw = mixHex(hay, colors.strong, STRAW.shade);
  const { stack, tray, tag } = layout;
  const strawLine = (points, dash, key) => <polyline key={key} points={points.map((point) => point.join(",")).join(" ")} fill="none" stroke={straw} strokeOpacity={STRAW.opacity} strokeWidth={STRAW.width} strokeDasharray={dash} strokeLinecap="round" />;
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} />
    <g transform={`translate(${layout.shift[0]} ${layout.shift[1]})`}>
      <SolidShadow points={stack.shadows.cast} kind="cast" />
      <SolidShadow points={stack.shadows.contact} kind="contact" />
      {stack.caps.map((points, index) => (
        <StyleShape key={index} points={points} color={mixHex(hayFaces.left, hayFaces.top, index / (stack.caps.length - 1))} treatment={paint} radius={0} light="round" />
      ))}
      {stack.meridians.map((run, index) => strawLine(run.points, run.dash, index))}
      <path d={pathOf([stack.floor])} fill={colors.soft} />
      <SolidShadow points={stack.floor} kind="contact" />
      {stack.faces.map((face, index) => <g key={index}>
        <StyleShape points={face.points} color={index === 0 ? sectionFaces.left : sectionFaces.right} treatment={paint} radius={0} light="upright" />
        {face.rows.map((row, rowIndex) => strawLine(row, STRAW.dashes[rowIndex % STRAW.dashes.length], rowIndex))}
      </g>)}
      {stack.needles.map((needle, index) => <Needle key={index} needle={needle} color={colors.muted} />)}

      <Connector x1={tag.x} y1={tag.y + tag.height + LABEL.leaderGap} x2={stack.apex[0]} y2={stack.apex[1] - LABEL.leaderGap} color={colors.muted} lineWidth={1} />
      <TextLines textLines={tag.count} x={tag.x} y={tag.y} anchor="middle" textColor={colors.strong} />
      <TextLines textLines={tag.label} x={tag.x} y={tag.y + tag.count.height + LABEL.lineGap} anchor="middle" textColor={colors.muted} />

      <SolidShadow points={tray.shadows.cast} kind="cast" />
      <SolidShadow points={tray.shadows.contact} kind="contact" />
      <StyleSolid faces={tray.slab} color={colors.edge} treatment={paint} />
      <StyleSolid faces={tray.rim} color={colors.edge} treatment={paint} />
      {tray.slots.map((slot, index) => (slot.found ? <Needle key={index} needle={slot.needle} color={accent} /> : <NeedleSlot key={index} needle={slot.needle} />))}

      {layout.legend.map((row, index) => {
        const swatch = swatchNeedle(layout.legendSwatchX, row.swatchY, LABEL.swatch);
        return <g key={index}>
          {row.found ? <Needle needle={swatch} color={accent} /> : <NeedleSlot needle={swatch} />}
          <TextLines textLines={row.countLines} x={layout.legendCountRight} y={row.top} anchor="end" textColor={colors.strong} />
          <TextLines textLines={row.labelLines} x={layout.legendLabelLeft} y={row.labelTop} textColor={colors.body} />
        </g>;
      })}

      {layout.rates.map((rate, index) => <g key={index}>
        <TextLines textLines={rate.heading} x={rate.x} y={rate.y} textColor={colors.muted} />
        <TextLines textLines={rate.value} x={rate.x} y={rate.y + rate.heading.height} textColor={colors.strong} />
        <TextLines textLines={rate.detail} x={rate.x} y={rate.y + rate.heading.height + rate.value.height} textColor={colors.muted} />
      </g>)}

      <Needle needle={swatchNeedle(layout.keySwatchX, layout.key[0].swatchY, LABEL.swatch)} color={accent} />
      {layout.key.map((entry, index) => <TextLines key={index} textLines={entry.lines} x={entry.x} y={entry.y} textColor={colors.muted} />)}
    </g>
  </g>;
}

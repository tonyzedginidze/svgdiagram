import React from "react";
import {
  englishLabels,
  Connector, STATUS_TONES, SolidShadow, StyleSolid, TYPE_SCALE, TextLines, amountFormatter, boxFaces, castShadow, contactShadow, evenCeil, measureLines, mixHex,
  prismFaceFills, roundCoordinate, roundedPolygonPath, scopedId, shadowFootprint, shareTexts, styleGeometry, styleText, sumAmounts, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// The table is seen from its front, above: depth (v, toward the viewer) squashes by squash and each unit of depth
// toward the back moves shear px right, so the front edge runs straight across the page and the right end shows.
const VIEW = Object.freeze({ squash: 0.5, shear: 0.3 });
// A chip: its radius and thickness in floor units, sampled at segments points round; spots edge spots spotHalf degrees
// either side of their centre, reaching from rimInner of the radius to the edge on top, an inlay disc inlay of the
// radius, and variants turns of the spot pattern so a stack does not line up like a column.
const CHIP = Object.freeze({ radius: 22, height: 5, segments: 48, spots: 6, spotHalf: 9, rimInner: 0.76, inlay: 0.54, variants: 3, spotSamples: 4 });
// How far chip colours move toward the surface, and how pale the edge spots and the inlay are on their face.
const PAINT = Object.freeze({ pastel: 0.06, spot: 0.82, inlay: 0.32, inlayRing: 0.18, felt: 0.45 });
// Each chip sits a fraction of a floor unit off the one below, cycling through these [u, v] shifts, so the stack reads
// as hand-placed; shifts never change a chip's height.
const SHIFTS = Object.freeze([[0, 0], [0.9, -0.4], [-0.7, 0.6], [0.4, 0.9], [-0.9, -0.3], [0.6, 0.3], [-0.3, -0.8]]);
const SHIFT_REACH = 1;
// Stacks and their labels pack gap floor units apart; a stack's contact shadow spreads contact units past its base.
const STACK = Object.freeze({ gap: 16, contact: 2 });
// A stack's name wraps at width px; its leader runs leader floor units in front of the stack and the name starts
// textGap px below its end, the amount amountGap below the name.
const LABEL = Object.freeze({ width: 96, wordCap: 160, leader: 16, textGap: 3, amountGap: 1, dot: 2.5 });
// A zone is at least min floor units wide with pad units from its edge to the nearest stack or label; its printed
// outline sits inset units inside the edge, rounded by radius px; back units stay clear behind the longest shadow and
// front units in front of the deepest label.
const ZONE = Object.freeze({ min: 150, pad: 24, inset: 9, radius: 10, back: 14, front: 18, line: 1.5 });
// The table's front edge holds each zone's name and total, padX px from the zone's sides and padY px from top and
// bottom; the table's own contact shadow spreads contact units.
const APRON = Object.freeze({ padX: 14, padY: 9, gap: 2, header: 200, contact: 3 });
// The key row stands rowGap px above the tallest stack: its heading, then each level's chip chipGap px before its name,
// itemGap px between entries.
const KEY = Object.freeze({ rowGap: 20, chipGap: 7, itemGap: 20, name: 120 });

const viewAt = (x, y) => ([u, v, z]) => [roundCoordinate(x + u - v * VIEW.shear), roundCoordinate(y + v * VIEW.squash - z)];
// The floor angle whose outward normal points at the viewer (the view's floor direction is [shear, 1]).
const FRONT = Math.atan2(1, VIEW.shear);
const STEP = (2 * Math.PI) / CHIP.segments;
const QUARTER = CHIP.segments / 4;
const angleAt = (index) => FRONT + index * STEP;
const circle = ([u, v], radius) => Array.from({ length: CHIP.segments }, (_, index) => [u + radius * Math.cos(angleAt(index)), v + radius * Math.sin(angleAt(index))]);

// A spot's angular span on the visible half of the wall, relative to FRONT, or null when it faces away.
function visibleSpan(centre) {
  const offset = Math.atan2(Math.sin(centre - FRONT), Math.cos(centre - FRONT)), half = (CHIP.spotHalf * Math.PI) / 180;
  const from = Math.max(offset - half, -Math.PI / 2), to = Math.min(offset + half, Math.PI / 2);
  return to > from ? [FRONT + from, FRONT + to] : null;
}
const sampled = ([from, to]) => Array.from({ length: CHIP.spotSamples }, (_, index) => from + ((to - from) * index) / (CHIP.spotSamples - 1));

// One chip at the floor origin: its top and the round wall spanning the silhouette (sampled on the top's own angles so
// the two share their front rim), the edge spots on the wall and on the top's rim, and the inlay disc on top.
function chipShape(project, variant) {
  const R = CHIP.radius, T = CHIP.height;
  const at = (angle, radius, z) => project([radius * Math.cos(angle), radius * Math.sin(angle), z]);
  const front = Array.from({ length: 2 * QUARTER + 1 }, (_, index) => angleAt(index - QUARTER));
  const centres = Array.from({ length: CHIP.spots }, (_, index) => ((index + variant / CHIP.variants) * 2 * Math.PI) / CHIP.spots);
  const half = (CHIP.spotHalf * Math.PI) / 180;
  return {
    faces: {
      top: Array.from({ length: CHIP.segments }, (_, index) => at(angleAt(index - 2 * QUARTER), R, T)),
      sides: [{ facing: "round", points: [...front.map((angle) => at(angle, R, 0)), ...[...front].reverse().map((angle) => at(angle, R, T))] }],
    },
    wallSpots: centres.map(visibleSpan).filter(Boolean).map((span) => {
      const angles = sampled(span);
      return [...angles.map((angle) => at(angle, R, 0)), ...[...angles].reverse().map((angle) => at(angle, R, T))];
    }),
    topSpots: centres.map((centre) => {
      const angles = sampled([centre - half, centre + half]);
      return [...angles.map((angle) => at(angle, R, T)), ...[...angles].reverse().map((angle) => at(angle, R * CHIP.rimInner, T))];
    }),
    inlay: Array.from({ length: CHIP.segments }, (_, index) => at(angleAt(index), R * CHIP.inlay, T)),
  };
}

const PROTOTYPE_VIEW = viewAt(0, 0);
const PROTOTYPES = Object.freeze(Array.from({ length: CHIP.variants }, (_, variant) => chipShape(PROTOTYPE_VIEW, variant)));
const shapePoints = (shape) => [shape.faces.top, ...shape.faces.sides.map((side) => side.points)].flat();
const PROTOTYPE_EXTENT = (() => {
  const points = PROTOTYPES.flatMap(shapePoints);
  return { minX: Math.min(...points.map(([x]) => x)), maxX: Math.max(...points.map(([x]) => x)), minY: Math.min(...points.map(([, y]) => y)), maxY: Math.max(...points.map(([, y]) => y)) };
})();

export function layoutChipStackZones({ prefix, suffix, unitValue, levelLabel, levelNames, groups, allocations }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const R = CHIP.radius, slantPerPx = VIEW.shear / VIEW.squash;
  const totals = groups.map((group) => {
    const values = allocations.filter((allocation) => allocation.group === group.name).map((allocation) => allocation.value);
    return values.length ? sumAmounts(values) : 0;
  });
  const shares = shareTexts(totals, localize.language);
  const format = amountFormatter([unitValue, ...allocations.map((allocation) => allocation.value), ...totals], { prefix, suffix }, localize.language);

  const items = allocations.map((allocation, index) => {
    const name = wrapLines(allocation.label, { style: TYPE_SCALE.smallStrong, maxWidth: LABEL.width, wordCap: Infinity, measureText });
    const amount = measureLines([format(allocation.value)], { style: TYPE_SCALE.small, measureText });
    const width = Math.max(name.width, amount.width), height = LABEL.textGap + name.height + LABEL.amountGap + amount.height;
    // A label hangs from its top centre; lower lines lie on deeper floor, so its floor footprint leans right with depth.
    const left = Math.max(R + SHIFT_REACH, width / 2), right = Math.max(R + SHIFT_REACH, width / 2 + height * slantPerPx);
    return { index, allocation, name, amount, height, left, right, level: levelNames.indexOf(allocation.level) };
  });
  const headers = groups.map((group, index) => ({
    name: wrapLines(group.name, { style: style.title, maxWidth: APRON.header, wordCap: Infinity, measureText }),
    detail: measureLines([`${format(totals[index])} · ${shares[index]}`], { style: TYPE_SCALE.small, measureText }),
  }));
  const apronHeight = evenCeil(Math.max(...headers.map((header) => header.name.height + APRON.gap + header.detail.height)) + 2 * APRON.padY);
  const labelHeight = Math.max(...items.map((item) => item.height));

  const tallest = Math.max(...allocations.map((allocation) => allocation.chips)) * CHIP.height;
  const shadowBack = -Math.min(...shadowFootprint(PROTOTYPE_VIEW, circle([0, 0], R), tallest).map(([, v]) => v));
  const stackV = ZONE.back + shadowBack;
  const labelV = stackV + R + LABEL.leader;
  const depth = evenCeil(labelV + labelHeight / VIEW.squash + ZONE.front);

  let zoneStart = 0;
  const zones = groups.map((group, index) => {
    const members = items.filter((item) => item.allocation.group === group.name);
    const inner = members.reduce((sum, item) => sum + item.left + item.right, 0) + STACK.gap * Math.max(0, members.length - 1);
    const headerWidth = Math.max(headers[index].name.width, headers[index].detail.width);
    const width = evenCeil(Math.max(ZONE.min, inner + 2 * ZONE.pad, headerWidth + 2 * APRON.padX));
    let cursor = zoneStart + (width - inner) / 2;
    const stacks = members.map((item) => {
      const u = cursor + item.left;
      cursor = u + item.right + STACK.gap;
      return { ...item, u };
    });
    const zone = { index, start: zoneStart, width, stacks, header: headers[index] };
    zoneStart += width;
    return zone;
  });
  const tableWidth = zoneStart;

  const build = (project) => {
    const table = boxFaces(project, [0, 0, -apronHeight], [tableWidth, depth, apronHeight]);
    const tableShadow = contactShadow(project, [[0, 0], [tableWidth, 0], [tableWidth, depth], [0, depth]], -apronHeight, APRON.contact);
    const stacks = zones.flatMap((zone) => zone.stacks).sort((a, b) => a.u - b.u).map((stack) => {
      const base = circle([stack.u, stackV], R);
      const chips = Array.from({ length: stack.allocation.chips }, (_, level) => {
        const [du, dv] = SHIFTS[(level + stack.index * 3) % SHIFTS.length];
        return { at: project([stack.u + du, stackV + dv, level * CHIP.height]), variant: (level + stack.index) % CHIP.variants };
      });
      const leaderFrom = project([stack.u, stackV + R + SHIFT_REACH + STACK.contact, 0]), labelTop = project([stack.u, labelV, 0]);
      return {
        ...stack, chips, leaderFrom, labelTop,
        cast: castShadow(project, base, 0, stack.allocation.chips * CHIP.height),
        contact: contactShadow(project, base, 0, STACK.contact),
      };
    });
    const outlines = zones.map((zone) => [[zone.start + ZONE.inset, ZONE.inset], [zone.start + zone.width - ZONE.inset, ZONE.inset], [zone.start + zone.width - ZONE.inset, depth - ZONE.inset], [zone.start + ZONE.inset, depth - ZONE.inset]].map(([u, v]) => project([u, v, 0])));
    const apron = zones.map((zone) => {
      const [left, top] = project([zone.start, depth, 0]), [right] = project([zone.start + zone.width, depth, 0]);
      const textHeight = zone.header.name.height + APRON.gap + zone.header.detail.height;
      return { index: zone.index, x: roundCoordinate((left + right) / 2), y: roundCoordinate(top + (apronHeight - textHeight) / 2), header: zone.header, divider: zone.index ? { x: left, top, bottom: top + apronHeight } : null };
    });
    return { table, tableShadow, stacks, outlines, apron };
  };

  const draft = build(PROTOTYPE_VIEW);
  const tablePoints = [draft.table.top, draft.table.left, draft.table.right, draft.tableShadow].flat();
  const chipTops = draft.stacks.flatMap((stack) => stack.chips.map(({ at: [x, y] }) => [x, y]));
  const minX = Math.min(...tablePoints.map(([x]) => x), ...chipTops.map(([x]) => x + PROTOTYPE_EXTENT.minX));
  const maxX = Math.max(...tablePoints.map(([x]) => x), ...chipTops.map(([x]) => x + PROTOTYPE_EXTENT.maxX));
  const minY = Math.min(...tablePoints.map(([, y]) => y), ...chipTops.map(([, y]) => y + PROTOTYPE_EXTENT.minY));
  const maxY = Math.max(...tablePoints.map(([, y]) => y));

  const chipWidth = PROTOTYPE_EXTENT.maxX - PROTOTYPE_EXTENT.minX, chipHeight = PROTOTYPE_EXTENT.maxY - PROTOTYPE_EXTENT.minY;
  const heading = measureLines([levelLabel], { style: TYPE_SCALE.smallStrong, measureText });
  const levels = levelNames.map((name) => wrapLines(name, { style: TYPE_SCALE.small, maxWidth: KEY.name, wordCap: Infinity, measureText }));
  const unit = measureLines([localize("1 chip = {0}", [format(unitValue)])], { style: TYPE_SCALE.smallStrong, measureText });
  const keyHeight = Math.max(chipHeight, heading.height, unit.height, ...levels.map((level) => level.height));
  const keyMiddle = padding + keyHeight / 2;
  let keyX = padding;
  const keyHeading = { text: heading, x: keyX, y: roundCoordinate(keyMiddle - heading.height / 2) };
  keyX += heading.width + KEY.itemGap;
  const keyLevels = levels.map((text, level) => {
    const chip = [roundCoordinate(keyX - PROTOTYPE_EXTENT.minX), roundCoordinate(keyMiddle - (PROTOTYPE_EXTENT.minY + PROTOTYPE_EXTENT.maxY) / 2)];
    const entry = { level, chip, text, x: keyX + chipWidth + KEY.chipGap, y: roundCoordinate(keyMiddle - text.height / 2) };
    keyX = entry.x + text.width + KEY.itemGap;
    return entry;
  });
  const keyUnit = { text: unit, x: keyX, y: roundCoordinate(keyMiddle - unit.height / 2) };
  const keyRight = keyX + unit.width;

  const originX = padding - minX, originY = padding + keyHeight + KEY.rowGap - minY;
  const placed = build(viewAt(originX, originY));
  return {
    width: evenCeil(Math.max(originX + maxX, keyRight) + padding), height: evenCeil(originY + maxY + padding),
    ...placed, key: { heading: keyHeading, levels: keyLevels, unit: keyUnit },
  };
}

const pointList = (points) => points.map((point) => point.join(",")).join(" ");

function ChipShape({ shape, color, treatment }) {
  const theme = useTheme(), fills = prismFaceFills(color, theme);
  return <g>
    <StyleSolid faces={shape.faces} color={color} treatment={treatment} />
    {shape.wallSpots.map((points, index) => <polygon key={`w${index}`} points={pointList(points)} fill={mixHex(fills.left, theme.colors.surface, PAINT.spot)} />)}
    {shape.topSpots.map((points, index) => <polygon key={`t${index}`} points={pointList(points)} fill={mixHex(fills.top, theme.colors.surface, PAINT.spot)} />)}
    <polygon points={pointList(shape.inlay)} fill={mixHex(fills.top, theme.colors.surface, PAINT.inlay)} stroke={mixHex(fills.top, theme.colors.strong, PAINT.inlayRing)} strokeWidth={1} />
  </g>;
}

// The printed zone outlines and every stack's leader and label, drawn inside the felt top so text takes its contrast.
function FeltMarks({ outlines, stacks }) {
  const { colors } = useTheme();
  return <g>
    {outlines.map((points, index) => <path key={index} d={roundedPolygonPath(points, ZONE.radius)} fill="none" stroke={colors.line} strokeWidth={ZONE.line} />)}
    {stacks.map((stack) => <g key={stack.index}>
      <Connector x1={stack.leaderFrom[0]} y1={stack.leaderFrom[1]} x2={stack.labelTop[0]} y2={stack.labelTop[1]} lineWidth={1} />
      <circle cx={stack.leaderFrom[0]} cy={stack.leaderFrom[1]} r={LABEL.dot} fill={colors.muted} />
      <TextLines textLines={stack.name} x={stack.labelTop[0]} y={stack.labelTop[1] + LABEL.textGap} anchor="middle" textColor={colors.strong} />
      <TextLines textLines={stack.amount} x={stack.labelTop[0]} y={stack.labelTop[1] + LABEL.textGap + stack.name.height + LABEL.amountGap} anchor="middle" textColor={colors.body} />
    </g>)}
  </g>;
}

// Each zone's name, total and share on the table's front edge, with a quiet divider between zones.
function ApronHeaders({ apron }) {
  const { colors } = useTheme();
  return <g>
    {apron.filter((zone) => zone.divider).map((zone) => <Connector key={zone.index} x1={zone.divider.x} y1={zone.divider.top} x2={zone.divider.x} y2={zone.divider.bottom} lineWidth={1} />)}
    {apron.map((zone) => <g key={zone.index}>
      <TextLines textLines={zone.header.name} x={zone.x} y={zone.y} anchor="middle" textColor={colors.strong} />
      <TextLines textLines={zone.header.detail} x={zone.x} y={zone.y + zone.header.name.height + APRON.gap} anchor="middle" textColor={colors.body} />
    </g>)}
  </g>;
}

export function ChipStackZonesBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const felt = mixHex(options.accent ?? colors.accent, colors.surface, PAINT.felt);
  const tones = [STATUS_TONES.positive, STATUS_TONES.warning, STATUS_TONES.negative].map((tone) => mixHex(tone, colors.surface, PAINT.pastel));
  const treatment = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const chipId = (level, variant) => scopedId("bet-chip", [tones[level], variant, CHIP.radius, CHIP.height]);
  return <g>
    <defs>
      {tones.flatMap((tone, level) => PROTOTYPES.map((shape, variant) => <g key={`${level}-${variant}`} id={chipId(level, variant)}><ChipShape shape={shape} color={tone} treatment={treatment} /></g>))}
    </defs>
    <SolidShadow kind="contact" points={layout.tableShadow} />
    <StyleSolid faces={layout.table} color={felt} treatment={treatment} labels={{ top: <FeltMarks outlines={layout.outlines} stacks={layout.stacks} />, left: <ApronHeaders apron={layout.apron} /> }} />
    {layout.stacks.map((stack) => <SolidShadow key={`c${stack.index}`} kind="cast" points={stack.cast} />)}
    {layout.stacks.map((stack) => <SolidShadow key={`k${stack.index}`} kind="contact" points={stack.contact} />)}
    {layout.stacks.map((stack) => <g key={stack.index}>
      {stack.chips.map((chip, level) => <use key={level} href={`#${chipId(stack.level, chip.variant)}`} x={chip.at[0]} y={chip.at[1]} />)}
    </g>)}
    <TextLines textLines={layout.key.heading.text} x={layout.key.heading.x} y={layout.key.heading.y} textColor={colors.strong} />
    {layout.key.levels.map((entry) => <g key={entry.level}>
      <use href={`#${chipId(entry.level, 0)}`} x={entry.chip[0]} y={entry.chip[1]} />
      <TextLines textLines={entry.text} x={entry.x} y={entry.y} textColor={colors.body} />
    </g>)}
    <TextLines textLines={layout.key.unit.text} x={layout.key.unit.x} y={layout.key.unit.y} textColor={colors.strong} />
  </g>;
}

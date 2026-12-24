import React from "react";
import {
  englishLabels,
  Avatar, BADGE_SIZES, Surface, TextLines, TitleBlock, TYPE_SCALE,
  accentShade, anyBoxesOverlap, evenCeil, itemColors, measureAvatar, personAvatar, personText, placeRadialLabel, pointOnCircle,
  radialBounds, rampColors, roundCoordinate, sectorPath, styleGeometry, styleText, useTheme, wrapEyebrow, wrapLines, wrapTitleBlock,
} from "svgdiagram-ai/kit";

// Member and leader text widths, widened up to wordCap for one long word.
const LABEL = Object.freeze({ maxWidth: 112, wordCap: 300 });
const LEADER = Object.freeze({ maxWidth: 156, wordCap: 320 });
// A department's name and headcount sit straight across its band, at most this wide before wrapping.
const DEPARTMENT = Object.freeze({ maxWidth: 148, wordCap: 300, lineGap: 2 });
// gap separates the leader disc, the department band and the member band; seam is the pixel gap between neighboring
// departments in both bands; bandPad and memberPad keep text and avatars off their band's edges; labelGap keeps member
// labels off the ring and off each other, and labelSpacing more apart side by side, so neighbors never read as one line;
// field pads the neutral panel the body sits on; step and attempts bound the search for the smallest ring that fits.
const RING = Object.freeze({ gap: 6, seam: 6, bandPad: 9, memberPad: 6, labelGap: 10, labelSpacing: 18, stackGap: 6, field: 18, step: 2, attempts: 800 });
// How far each department's bands are mixed from its color toward the card surface, below the theme's tint. Neighboring
// departments alternate depth, with a third depth closing an odd ring, so adjacent teams always differ in one accent
// without implying an order.
const DEPTHS = Object.freeze([
  Object.freeze({ department: 0.12, member: 0.02 }),
  Object.freeze({ department: 0.24, member: 0.08 }),
  Object.freeze({ department: 0.18, member: 0.05 }),
]);
const DEGREES = 180 / Math.PI;
const LEADER_SIZES = Object.freeze({ md: "lg", lg: "xl", xl: "xl" });

function departmentSpans(departments, members) {
  const step = 360 / members.length;
  const firstCount = members.filter(member => member.department === departments[0].name).length;
  let first = 0;
  return departments.map(department => {
    const count = members.filter(member => member.department === department.name).length;
    const start = -firstCount * step / 2 + first * step;
    const span = { start, end: start + count * step, first, count };
    first += count;
    return span;
  });
}

const headcount = (count, localize) => localize(count === 1 ? "{0} person" : "{0} people", [count]);

function departmentDepths(count) {
  return Array.from({ length: count }, (_, index) => DEPTHS[count % 2 && index === count - 1 ? 2 : index % 2]);
}

// The center radius of a department's straight label pushed out until its far corners touch the band's outer padding,
// and whether it then clears the band's inner padding and its arc's seams; a straight label bulges past a curved band at
// its ends, so the band is as thick as the widest label's bulge needs.
function placeDepartment(label, span, inner, outer) {
  const halfWidth = label.width / 2;
  const reach = outer - RING.bandPad;
  const center = Math.sqrt(reach ** 2 - halfWidth ** 2) - label.height / 2;
  const near = center - label.height / 2;
  const halfAngle = Math.atan(halfWidth / near) * DEGREES + ((RING.bandPad + RING.seam / 2) / near) * DEGREES;
  return near >= inner + RING.bandPad && halfAngle <= (span.end - span.start) / 2 ? center : null;
}

function bandFor(labels, outer) {
  const reach = outer - RING.bandPad;
  return evenCeil(Math.max(...labels.map(label => label.height + reach - Math.sqrt(Math.max(0, reach ** 2 - (label.width / 2) ** 2)))) + RING.bandPad * 2);
}

// Labels side by side keep labelSpacing apart; above and below each other labelGap is enough.
function labelsCollide(boxes) {
  const widen = (RING.labelSpacing - RING.labelGap) / 2;
  return anyBoxesOverlap(boxes.map(box => ({ ...box, left: box.left - widen, right: box.right + widen })), RING.labelGap);
}

function placeRings({ memberRadius, avatarSize, minDisc, spans, members, blocks, departmentLabels, step }) {
  const avatarRadius = avatarSize / 2;
  const memberInner = memberRadius - avatarRadius - RING.memberPad;
  const outer = memberInner - RING.gap;
  const inner = outer - bandFor(departmentLabels, outer);
  const discRadius = inner - RING.gap;
  const ringOuter = memberRadius + avatarRadius + RING.memberPad;
  if (discRadius < minDisc || (memberRadius * step) / DEGREES < avatarSize + RING.gap) return null;
  const centers = departmentLabels.map((label, index) => placeDepartment(label, spans[index], inner, outer));
  if (centers.includes(null)) return null;
  const people = members.map((member, index) => {
    const angle = spans[0].start + (index + 0.5) * step;
    const [x, y] = pointOnCircle({ cx: 0, cy: 0, radius: memberRadius, angle });
    const [edgeX, edgeY] = pointOnCircle({ cx: 0, cy: 0, radius: ringOuter, angle });
    const label = placeRadialLabel({ x: edgeX, y: edgeY, angle, offset: RING.labelGap, width: blocks[index].width, height: blocks[index].height, discs: [{ x: 0, y: 0, radius: ringOuter + RING.labelGap }] });
    return { angle, x, y, label };
  });
  if (labelsCollide(people.map(person => person.label))) return null;
  return { discRadius, inner, outer, memberInner, memberRadius, ringOuter, people, centers };
}

export function layoutRadialOrg({ leader, departments, members }, measureText, options, localize = englishLabels) {
  members = departments.flatMap(department => members.filter(member => member.department === department.name));
  const treatment = styleGeometry(options), style = styleText(options);
  const memberSize = treatment.icon, leaderSize = LEADER_SIZES[treatment.icon];
  const avatarSize = BADGE_SIZES[memberSize].badgeSize, leaderAvatarSize = BADGE_SIZES[leaderSize].badgeSize;
  const wordScale = treatment.textScale;
  const leaderBlock = wrapTitleBlock(personText(leader), { maxWidth: LEADER.maxWidth, wordCap: LEADER.wordCap * wordScale, measureText, style });
  const leaderHeight = leaderAvatarSize + RING.stackGap + leaderBlock.height;
  const leaderTop = -leaderHeight / 2;
  const leaderCorners = [[leaderAvatarSize / 2, leaderTop], [leaderBlock.width / 2, leaderTop + leaderAvatarSize + RING.stackGap], [leaderBlock.width / 2, -leaderTop]];
  const minDisc = evenCeil(Math.max(...leaderCorners.map(([x, y]) => Math.hypot(x, y))) + treatment.padding);
  const blocks = members.map(member => wrapTitleBlock(personText(member), { maxWidth: LABEL.maxWidth, wordCap: LABEL.wordCap * wordScale, measureText, style }));
  const spans = departmentSpans(departments, members);
  const departmentLabels = departments.map((department, index) => {
    const name = wrapEyebrow(department.name, { maxWidth: DEPARTMENT.maxWidth, wordCap: DEPARTMENT.wordCap * wordScale, measureText });
    const count = wrapLines(headcount(spans[index].count, localize), { maxWidth: DEPARTMENT.maxWidth, measureText, style: TYPE_SCALE.small });
    return { name, count, width: Math.max(name.width, count.width), height: name.height + DEPARTMENT.lineGap + count.height };
  });
  const band = evenCeil(Math.max(...departmentLabels.map(label => label.height)) + RING.bandPad * 2);
  const step = 360 / members.length;
  let memberRadius = minDisc + RING.gap * 2 + band + RING.memberPad + avatarSize / 2, rings = null;
  for (let attempt = 0; attempt < RING.attempts && !rings; attempt++, memberRadius += RING.step) {
    rings = placeRings({ memberRadius, avatarSize, minDisc, spans, members, blocks, departmentLabels, step });
  }
  if (!rings) throw new RangeError("Radial org chart could not fit its measured department names and member labels");
  const bounds = radialBounds(rings.people.map(person => person.label), [{ x: 0, y: 0, radius: rings.ringOuter }]);
  const cx = Math.ceil(RING.field - bounds.left), cy = Math.ceil(RING.field - bounds.top);
  return {
    width: Math.ceil(bounds.right + cx + RING.field), height: Math.ceil(bounds.bottom + cy + RING.field), cx, cy, treatment,
    ...rings, spans, departmentLabels, blocks, avatarSize, leaderAvatarSize, leaderTop: roundCoordinate(cy + leaderTop), leaderBlock,
    avatars: members.map(member => measureAvatar(personAvatar(member), { size: memberSize, measureText })),
    leaderAvatar: measureAvatar(personAvatar(leader), { size: leaderSize, measureText }),
    departmentIndex: members.map(member => departments.findIndex(department => department.name === member.department)),
  };
}

// Neighboring departments part by a constant pixel seam, so the gap reads the same on every ring.
function seamed(span, radius) {
  const half = (RING.seam / 2 / radius) * DEGREES;
  return { start: span.start + half, end: span.end - half };
}

function Department({ span, label, center, color, depth, layout }) {
  const theme = useTheme();
  const { cx, cy, inner, outer, memberInner, ringOuter } = layout;
  const [memberFill, departmentFill] = rampColors(color, 2, { faintest: theme.mix.tint - depth.member, deepest: theme.mix.tint - depth.department, theme });
  const middle = (span.start + span.end) / 2;
  const [x, y] = pointOnCircle({ cx, cy, radius: center, angle: middle });
  const turn = ((middle % 360) + 360) % 360;
  const rotation = roundCoordinate(turn > 90 && turn < 270 ? turn - 180 : turn);
  const ink = accentShade(color, theme);
  const top = roundCoordinate(-label.height / 2);
  return <g>
    <path d={sectorPath({ cx, cy, inner: memberInner, outer: ringOuter, ...seamed(span, (memberInner + ringOuter) / 2) })} fill={memberFill} />
    <path d={sectorPath({ cx, cy, inner, outer, ...seamed(span, (inner + outer) / 2) })} fill={departmentFill} />
    <g transform={`translate(${x} ${y}) rotate(${rotation})`}>
      <TextLines textLines={label.name} x={0} y={top} anchor="middle" textColor={ink} />
      <TextLines textLines={label.count} x={0} y={roundCoordinate(top + label.name.height + DEPARTMENT.lineGap)} anchor="middle" textColor={ink} />
    </g>
  </g>;
}

export function RadialOrgBody({ layout, options }) {
  const theme = useTheme();
  const accent = options.accent || theme.colors.accent;
  const colors = itemColors(layout.spans.length, { ...options, accent, palette: options.palette || theme.colors.palette });
  const depths = departmentDepths(layout.spans.length);
  const { cx, cy, treatment, avatarSize, leaderAvatarSize } = layout;
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={theme.colors.soft} border={false} finish="flat" lift={false} />
    <circle cx={cx} cy={cy} r={layout.discRadius} fill={theme.colors.surface} />
    {layout.spans.map((span, index) => <Department key={index} span={span} label={layout.departmentLabels[index]} center={layout.centers[index]} color={colors[index]} depth={depths[index]} layout={layout} />)}
    {layout.people.map((person, index) => {
      const label = person.label;
      return <g key={index}>
        <Avatar avatar={layout.avatars[index]} x={roundCoordinate(cx + person.x - avatarSize / 2)} y={roundCoordinate(cy + person.y - avatarSize / 2)} color={colors[layout.departmentIndex[index]]} shape={options.avatarShape} shell={treatment.shell} />
        <TitleBlock titleBlock={layout.blocks[index]} x={roundCoordinate(cx + label.textX)} y={roundCoordinate(cy + label.top)} anchor={label.anchor} />
      </g>;
    })}
    <Avatar avatar={layout.leaderAvatar} x={roundCoordinate(cx - leaderAvatarSize / 2)} y={layout.leaderTop} color={accent} shape={options.avatarShape} shell={treatment.shell} />
    <TitleBlock titleBlock={layout.leaderBlock} x={cx} y={roundCoordinate(layout.leaderTop + leaderAvatarSize + RING.stackGap)} anchor="middle" />
  </g>;
}

import React from "react";
import {
  englishLabels,
  Avatar, BADGE_SIZES, Connector, Marker, Surface, TitleBlock, accentTint, ancestorTree, descendantTree, evenCeil, flattenTree, lifespanText, markerDimensions,
  measureAvatar, spreadTree, stackOffsets, styleGeometry, styleText, useTheme, wrapTitleBlock,
} from "svgdiagram-ai/kit";

// Avatars shrink with distance from the focus couple: the couple, their parents and children, then the generation
// beyond.
const AVATAR_BY_DISTANCE = Object.freeze(["xl", "lg", "md"]);
// A person's caption under their avatar.
const CAPTION = Object.freeze({ maxWidth: 112, wordCap: 360 });
// The space between partners' caption columns, and the household capsule's padding around the two avatars.
const COUPLE = Object.freeze({ gap: 32, lineInset: 6, capsulePad: 5 });
// The knot on a capsule where the line to the couple's child leaves.
const KNOT = Object.freeze({ size: "sm" });
// The vertical space between generations, where the lines converge on or fan out from the focus couple.
const LEVEL = Object.freeze({ gap: 64 });
// The focus couple's band: its padding around their row.
const FOCUS = Object.freeze({ padY: 14 });
// How far a line stops short of the avatar it reaches.
const LINK = Object.freeze({ clearance: 6 });

// A couple of ancestors, the parents of person, with the couples above them: a unit per union, upward.
function ancestorUnits(entry, generation) {
  const parents = entry.parents.filter(Boolean);
  if (!parents.length) return null;
  return {
    people: parents.map((parent) => parent.person), generation, target: entry.person.id,
    children: parents.map((parent) => ancestorUnits(parent, generation - 1)).filter(Boolean),
  };
}

// The focus couple's descendants as household units, downward.
function descendantUnits(household, generation) {
  return { people: household.people, generation, target: household.people[0].id, children: household.children.map((child) => descendantUnits(child, generation + 1)) };
}

export function layoutHourglass(family, measureText, options, localize = englishLabels) {
  const treatment = styleGeometry(options), textStyle = styleText(options);
  const focusUnion = family.unions[0];
  const above = focusUnion.parents.map((id) => ancestorUnits(ancestorTree(family, id), -1));
  const below = descendantUnits(descendantTree(family, focusUnion), 0);
  const units = [...above.filter(Boolean).flatMap(flattenTree), ...flattenTree(below)];
  const captionGap = treatment.gap / 2;
  for (const unit of units) {
    const size = AVATAR_BY_DISTANCE[Math.abs(unit.generation)];
    unit.size = BADGE_SIZES[size].badgeSize;
    unit.columns = unit.people.map((person) => {
      const lifespan = lifespanText(person, undefined, localize);
      const block = wrapTitleBlock({ title: person.name, ...(lifespan && { description: lifespan }) }, { maxWidth: CAPTION.maxWidth * treatment.textScale, wordCap: CAPTION.wordCap, measureText, style: textStyle });
      return { person, block, avatar: measureAvatar({ name: person.name }, { size, measureText }), width: evenCeil(Math.max(unit.size, block.width)) };
    });
    unit.width = unit.columns.reduce((sum, column) => sum + column.width, 0) + COUPLE.gap * (unit.columns.length - 1) + (unit.columns.length > 1 ? 2 * COUPLE.capsulePad : 0);
    unit.height = unit.size + captionGap + Math.max(...unit.columns.map((column) => column.block.height));
  }
  const spread = (root) => (root ? evenCeil(spreadTree(root, { breadthOf: (unit) => unit.width, gap: treatment.gap * 2, groupGap: treatment.gap * 2 })) : 0);
  const [leftSpan, rightSpan] = above.map(spread);
  const lowerSpan = spread(below);
  const half = Math.max(below.center, lowerSpan - below.center, leftSpan + treatment.gap / 2, rightSpan + treatment.gap / 2);
  const width = half * 2;
  const shift = (root, offset) => root && flattenTree(root).forEach((unit) => { unit.x = unit.center + offset; });
  shift(above[0], half - treatment.gap / 2 - leftSpan);
  shift(above[1], half + treatment.gap / 2);
  shift(below, half - below.center);
  const generations = [...new Set(units.map((unit) => unit.generation))].sort((a, b) => a - b);
  const rowHeights = generations.map((generation) => evenCeil(Math.max(...units.filter((unit) => unit.generation === generation).map((unit) => unit.height))));
  const focusRow = generations.indexOf(0);
  const tops = stackOffsets(rowHeights, LEVEL.gap).map((top) => top + (focusRow === 0 ? FOCUS.padY : COUPLE.capsulePad));
  const peopleAt = new Map();
  for (const unit of units) {
    unit.top = tops[generations.indexOf(unit.generation)];
    let left = unit.x - unit.width / 2 + (unit.columns.length > 1 ? COUPLE.capsulePad : 0);
    for (const column of unit.columns) {
      column.left = left;
      column.cx = left + column.width / 2;
      left += column.width + COUPLE.gap;
      peopleAt.set(column.person.id, { x: column.cx, top: unit.top });
    }
    const [first, second] = unit.columns;
    unit.knot = second
      ? { x: first.left + first.width + COUPLE.gap / 2, y: unit.top + unit.size + COUPLE.capsulePad, drawn: true }
      : { x: first.cx, y: unit.top + unit.height + LINK.clearance, drawn: false };
    unit.partnership = second && {
      x1: first.cx + unit.size / 2 + COUPLE.lineInset, x2: second.cx - unit.size / 2 - COUPLE.lineInset, y: unit.top + unit.size / 2,
      capsule: { x: first.cx - unit.size / 2 - COUPLE.capsulePad, y: unit.top - COUPLE.capsulePad, width: second.cx - first.cx + unit.size + COUPLE.capsulePad * 2, height: unit.size + COUPLE.capsulePad * 2 },
    };
  }
  const knotRadius = markerDimensions(KNOT.size).discRadius;
  const connections = [
    ...units.filter((unit) => unit.generation < 0).map((unit) => ({ unit, to: peopleAt.get(unit.target) })),
    ...units.filter((unit) => unit.generation > 0).map((unit) => ({ unit: units.find((parent) => parent.children.includes(unit)), to: peopleAt.get(unit.target) })),
  ];
  const links = connections.map(({ unit, to }) => ({ key: `${unit.people[0].id}-${to.x}`, x1: unit.knot.x, y1: unit.top + unit.height + LINK.clearance, x2: to.x, y2: to.top - LINK.clearance }));
  const spines = [...new Set(connections.map(({ unit }) => unit))].filter((unit) => unit.knot.drawn).map((unit) => ({ x: unit.knot.x, y1: unit.knot.y + knotRadius, y2: unit.top + unit.height + LINK.clearance }));
  const band = { y: tops[focusRow] - FOCUS.padY, height: rowHeights[focusRow] + FOCUS.padY * 2 };
  const last = tops.length - 1;
  return { width, height: Math.max(tops[last] + rowHeights[last], band.y + band.height), units, links, spines, band, captionGap, treatment };
}

export function HourglassBody({ layout, options }) {
  const theme = useTheme();
  const { treatment } = layout;
  const accent = options.accent ?? theme.colors.accent;
  const partnerOf = (unit, at) => unit.generation > 0 && at > 0;
  return <g>
    <Surface x={0} y={layout.band.y} width={layout.width} height={layout.band.height} fill={theme.colors.soft} border={false} lift={false} finish="flat" />
    {layout.spines.map((spine) => <Connector key={`${spine.x}-${spine.y1}`} x1={spine.x} y1={spine.y1} x2={spine.x} y2={spine.y2} lineWidth={treatment.lineWidth} dash={treatment.dash} />)}
    {layout.links.map((link) => <Connector key={link.key} x1={link.x1} y1={link.y1} x2={link.x2} y2={link.y2} route={link.x1 === link.x2 ? "straight" : "curve"} {...(link.x1 !== link.x2 && { orientation: "vertical" })} lineWidth={treatment.lineWidth} dash={treatment.dash} />)}
    {layout.units.map((unit) => <g key={unit.people[0].id}>
      {unit.partnership && <Surface {...unit.partnership.capsule} radius={unit.partnership.capsule.height / 2} fill={accentTint(accent, theme)} border={false} lift={false} finish="flat" />}
      {unit.partnership && <Connector x1={unit.partnership.x1} y1={unit.partnership.y} x2={unit.partnership.x2} y2={unit.partnership.y} lineWidth={treatment.lineWidth} color={accent} />}
      {unit.knot.drawn && (unit.generation < 0 || unit.children.length > 0) && <Marker x={unit.knot.x} y={unit.knot.y} size={KNOT.size} color={accent} />}
      {unit.columns.map((column, at) => <g key={column.person.id}>
        <Avatar avatar={column.avatar} x={column.cx - unit.size / 2} y={unit.top} color={partnerOf(unit, at) ? theme.colors.muted : accent} variant={unit.generation === 0 ? "solid" : undefined} shape="circle" shell={treatment.shell} />
        <TitleBlock titleBlock={column.block} x={column.cx} y={unit.top + unit.size + layout.captionGap} anchor="middle" />
      </g>)}
    </g>)}
  </g>;
}

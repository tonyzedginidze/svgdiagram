import React from "react";
import {
  englishLabels,
  Avatar, BADGE_SIZES, accentTint, Badge, Connector, Marker, Surface, TitleBlock, descendantTree, evenCeil, flattenTree, foundingUnion, itemColors, lifespanText,
  markerDimensions, measureAvatar, measureBadgeLabel, spreadTree, stackOffsets, styleGeometry, styleText, useTheme, wrapTitleBlock,
} from "svgdiagram-ai/kit";

// A person's caption under their avatar: the name over the lifespan, widening for one long word.
const CAPTION = Object.freeze({ maxWidth: 112, wordCap: 360 });
// The space between partners' caption columns, which the partnership line crosses and the children's stem leaves from,
// and the household capsule's padding around the two avatars.
const COUPLE = Object.freeze({ gap: 36, lineInset: 6, capsulePad: 5 });
// The knot on the partnership line where the children's line starts.
const KNOT = Object.freeze({ size: "sm" });
// The space between one generation's captions and the next generation's avatars, with the sibling rail at its middle.
const LEVEL = Object.freeze({ gap: 72 });
// A generation's band: padding around its row and the numeral badge in its left gutter.
const BAND = Object.freeze({ padX: 14, padY: 14, numeral: "sm" });
// How far descent lines stop short of an avatar, and how round their turns are.
const LINK = Object.freeze({ clearance: 6, radius: 10 });
const NUMERALS = Object.freeze(["I", "II", "III", "IV"]);

export function layoutCoupleTree(family, measureText, options, localize = englishLabels) {
  const treatment = styleGeometry(options), textStyle = styleText(options);
  const root = descendantTree(family, foundingUnion(family));
  const entries = flattenTree(root);
  const avatarSize = options.iconSize, size = BADGE_SIZES[avatarSize].badgeSize;
  const captionGap = treatment.gap / 2;
  for (const entry of entries) {
    entry.columns = entry.people.map((person) => {
      const lifespan = lifespanText(person, undefined, localize);
      const block = wrapTitleBlock({ title: person.name, ...(lifespan && { description: lifespan }) }, { maxWidth: CAPTION.maxWidth * treatment.textScale, wordCap: CAPTION.wordCap, measureText, style: textStyle });
      return { person, block, avatar: measureAvatar({ name: person.name }, { size: avatarSize, measureText }), width: evenCeil(Math.max(size, block.width)) };
    });
    entry.width = entry.columns.reduce((sum, column) => sum + column.width, 0) + COUPLE.gap * (entry.columns.length - 1);
    entry.height = size + captionGap + Math.max(...entry.columns.map((column) => column.block.height));
  }
  const span = evenCeil(spreadTree(root, { breadthOf: (entry) => entry.width, gap: treatment.gap * 1.5, groupGap: treatment.gap * 3 }));
  const levels = Math.max(...entries.map((entry) => entry.depth)) + 1;
  const rowHeights = Array.from({ length: levels }, (_, depth) => evenCeil(Math.max(...entries.filter((entry) => entry.depth === depth).map((entry) => entry.height))));
  const bandHeights = rowHeights.map((height) => height + BAND.padY * 2);
  const bandTops = stackOffsets(bandHeights, LEVEL.gap - BAND.padY * 2);
  const numeral = BADGE_SIZES[BAND.numeral].badgeSize;
  const contentLeft = BAND.padX * 2 + numeral;
  const width = contentLeft + span + BAND.padX;
  const knotRadius = markerDimensions(KNOT.size).discRadius;
  for (const entry of entries) {
    entry.top = bandTops[entry.depth] + BAND.padY;
    let left = contentLeft + entry.center - entry.width / 2;
    for (const column of entry.columns) {
      column.left = left;
      column.cx = left + column.width / 2;
      left += column.width + COUPLE.gap;
    }
    const [first, second] = entry.columns;
    entry.anchor = second
      ? { x: first.left + first.width + COUPLE.gap / 2, y: entry.top + size + COUPLE.capsulePad, knot: true }
      : { x: first.cx, y: entry.top + size + captionGap + first.block.height + LINK.clearance, knot: false };
    entry.partnership = second && {
      x1: first.cx + size / 2 + COUPLE.lineInset, x2: second.cx - size / 2 - COUPLE.lineInset, y: entry.top + size / 2,
      capsule: { x: first.cx - size / 2 - COUPLE.capsulePad, y: entry.top - COUPLE.capsulePad, width: second.cx - first.cx + size + COUPLE.capsulePad * 2, height: size + COUPLE.capsulePad * 2 },
    };
  }
  const links = entries.flatMap((entry) => entry.children.map((child) => {
    const start = [entry.anchor.x, entry.anchor.y + (entry.anchor.knot ? knotRadius : 0)];
    const end = [child.columns[0].cx, child.top - LINK.clearance];
    const railY = child.top - LEVEL.gap / 2;
    return { key: `${entry.people[0].id}-${child.people[0].id}`, points: start[0] === end[0] ? [start, end] : [start, [start[0], railY], [end[0], railY], end] };
  }));
  const bands = bandHeights.map((height, depth) => ({
    top: bandTops[depth],
    height,
    numeral: measureBadgeLabel(NUMERALS[depth], { size: BAND.numeral, measureText }),
    numeralY: bandTops[depth] + BAND.padY + (size - numeral) / 2,
  }));
  return { width, height: bandTops.at(-1) + bandHeights.at(-1), size, captionGap, entries, links, bands, treatment, avatarSize };
}

export function CoupleTreeBody({ layout, options }) {
  const theme = useTheme();
  const { treatment } = layout, root = layout.entries[0];
  const branchColors = itemColors(root.children.length, { ...options, accent: options.accent ?? theme.colors.accent, palette: options.palette || theme.colors.palette });
  const colorOf = (entry) => (entry.depth === 0 ? theme.colors.accent : branchColors[branchOf(root, entry)]);
  return <g>
    {layout.bands.map((band, depth) => <g key={depth}>
      <Surface x={0} y={band.top} width={layout.width} height={band.height} fill={theme.colors.soft} border={false} lift={false} finish="flat" />
      <Badge label={band.numeral} size={BAND.numeral} x={BAND.padX} y={band.numeralY} color={theme.colors.muted} shell={false} />
    </g>)}
    {layout.links.map((link) => <Connector key={link.key} route="orthogonal" points={link.points} radius={LINK.radius} lineWidth={treatment.lineWidth} dash={treatment.dash} />)}
    {layout.entries.map((entry) => <g key={entry.people[0].id}>
      {entry.partnership && <Surface {...entry.partnership.capsule} radius={entry.partnership.capsule.height / 2} fill={accentTint(colorOf(entry), theme)} border={false} lift={false} finish="flat" />}
      {entry.partnership && <Connector x1={entry.partnership.x1} y1={entry.partnership.y} x2={entry.partnership.x2} y2={entry.partnership.y} lineWidth={treatment.lineWidth} color={colorOf(entry)} />}
      {entry.anchor.knot && entry.children.length > 0 && <Marker x={entry.anchor.x} y={entry.anchor.y} size={KNOT.size} color={colorOf(entry)} />}
      {entry.columns.map((column, at) => {
        const married = entry.depth > 0 && at > 0;
        return <g key={column.person.id}>
          <Avatar avatar={column.avatar} x={column.cx - layout.size / 2} y={entry.top} color={married ? theme.colors.muted : colorOf(entry)} shape="circle" shell={treatment.shell} />
          <TitleBlock titleBlock={column.block} x={column.cx} y={entry.top + layout.size + layout.captionGap} anchor="middle" />
        </g>;
      })}
    </g>)}
  </g>;
}

// Which of the founding couple's children an entry descends from.
function branchOf(root, entry) {
  return root.children.findIndex((child) => flattenTree(child).includes(entry));
}

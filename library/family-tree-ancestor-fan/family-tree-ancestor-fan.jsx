import React from "react";
import {
  englishLabels,
  Avatar, BADGE_SIZES, DASHES, TitleBlock, accentTint, ancestorTree, contrastRatio, evenCeil, itemColors, lifespanText, measureAvatar, roundCoordinate,
  sectorPath, styleGeometry, styleShapeFills, styleText, textOn, useTheme, wrapTitleBlock,
} from "svgdiagram-ai/kit";

// The fan opens from the left of the base line, over the top, to the right: angles clockwise from 12 o'clock.
const FAN = Object.freeze({ start: 270, sweep: 180 });
// Wrap widths of an ancestor's name and lifespan: across a wide inner wedge, and along the radius of the outermost
// narrow ring, where the text turns to read outward.
const CAPTION = Object.freeze({ across: [0, 150, 108], along: 124, wordCap: 300 });
// Rings with this many wedges or more set their text along the radius.
const RADIAL_FROM = 8;
// Padding between a wedge's edges and its text, the white seam between wedges, and the growth step when text does not
// fit its wedge.
const WEDGE = Object.freeze({ pad: 10, seam: 3, grow: 6 });
// The person at the hinge of the fan, in the half disc at the base.
const SUBJECT = Object.freeze({ avatar: "lg", gap: 8, pad: 14 });

const flatSlots = (tree, generations) => Array.from({ length: generations + 1 }, (_, depth) => {
  let row = [tree];
  for (let level = 0; level < depth; level++) row = row.flatMap((entry) => (entry ? entry.parents : [null, null]));
  return row;
});

export function layoutAncestorFan(family, measureText, options, localize = englishLabels) {
  const treatment = styleGeometry(options), textStyle = styleText(options);
  const subject = family.people[0];
  const tree = ancestorTree(family, subject.id);
  const generations = depthOf(tree);
  const rings = flatSlots(tree, generations).slice(1).map((slots, index) => {
    const depth = index + 1, radial = slots.length >= RADIAL_FROM;
    const maxWidth = (radial ? CAPTION.along : CAPTION.across[depth]) * treatment.textScale;
    const cells = slots.map((entry) => entry && wrapTitleBlock(personText(entry.person, localize), { maxWidth, wordCap: CAPTION.wordCap, measureText, style: textStyle }));
    const drawn = cells.filter(Boolean);
    const across = Math.max(...drawn.map((block) => (radial ? block.width : block.height)));
    return { depth, radial, slots, cells, thickness: evenCeil(across + WEDGE.pad * 4), half: FAN.sweep / slots.length / 2 };
  });
  const avatar = measureAvatar({ name: subject.name }, { size: SUBJECT.avatar, measureText });
  const avatarSize = BADGE_SIZES[SUBJECT.avatar].badgeSize;
  const caption = wrapTitleBlock(personText(subject, localize), { maxWidth: CAPTION.across[1] * treatment.textScale, wordCap: CAPTION.wordCap, measureText, style: textStyle });
  const subjectHeight = avatarSize + SUBJECT.gap + caption.height;
  const hinge = evenCeil(Math.hypot(Math.max(avatarSize, caption.width) / 2, subjectHeight) + SUBJECT.pad);
  let radius = hinge;
  for (const ring of rings) {
    while (!fits(ring, radius)) ring.thickness += WEDGE.grow;
    ring.inner = radius;
    radius += ring.thickness;
    ring.outer = radius;
  }
  const cx = radius, cy = radius;
  for (const ring of rings) {
    ring.wedges = ring.slots.map((entry, slot) => {
      const start = FAN.start + slot * ring.half * 2, middle = start + ring.half;
      const tilt = middle - 360;
      const rotation = ring.radial ? (tilt >= 0 ? tilt - 90 : tilt + 90) : tilt;
      const at = (ring.inner + ring.outer) / 2;
      const radians = ((middle - 90) * Math.PI) / 180;
      return {
        entry, block: ring.cells[slot],
        path: sectorPath({ cx, cy, inner: ring.inner, outer: ring.outer, start, end: start + ring.half * 2 }),
        x: roundCoordinate(cx + at * Math.cos(radians)), y: roundCoordinate(cy + at * Math.sin(radians)), rotation: roundCoordinate(rotation),
      };
    });
  }
  const subjectTop = cy - SUBJECT.pad - subjectHeight;
  return {
    width: radius * 2, height: radius, cx, cy, hinge, rings, treatment,
    subject: { avatar, avatarSize, caption, avatarY: subjectTop, captionY: subjectTop + avatarSize + SUBJECT.gap, path: sectorPath({ cx, cy, inner: 0, outer: hinge, start: FAN.start, end: FAN.start + FAN.sweep }) },
  };
}

// Check the angular sides and outer arc at every caption corner as the ring grows around the measured hinge.
function fits(ring, inner) {
  const tan = Math.tan((ring.half * Math.PI) / 180);
  const middle = inner + ring.thickness / 2;
  for (const block of ring.cells.filter(Boolean)) {
    const [along, across] = ring.radial ? [block.width, block.height] : [block.height, block.width];
    if (across / 2 + WEDGE.pad > (middle - along / 2) * tan) return false;
    if (Math.hypot(middle + along / 2 + WEDGE.pad, across / 2 + WEDGE.pad) > inner + ring.thickness) return false;
  }
  return true;
}

function depthOf(entry) {
  return entry ? Math.max(entry.depth, ...entry.parents.map(depthOf)) : 0;
}

function personText(person, localize) {
  const lifespan = lifespanText(person, undefined, localize);
  return { title: person.name, ...(lifespan && { description: lifespan }) };
}

// The strongest of the theme's text roles that keeps 4.5:1 on fill, else the fill's own contrasting ink.
function inkOn(fill, role, theme) {
  return contrastRatio(theme.colors[role], fill) >= 4.5 ? theme.colors[role] : textOn(fill);
}

export function AncestorFanBody({ layout, options }) {
  const theme = useTheme();
  const { treatment, rings, subject } = layout;
  const accent = options.accent ?? theme.colors.accent;
  const fills = styleShapeFills(itemColors(rings.length, { ...options, accent, palette: options.palette || theme.colors.palette }), theme, treatment.options);
  const subjectFill = accentTint(accent, theme);
  return <g>
    {rings.map((ring, index) => ring.wedges.map((wedge, slot) => wedge.entry
      ? <g key={`${ring.depth}-${slot}`}>
        <path d={wedge.path} fill={fills[index]} stroke={theme.colors.surface} strokeWidth={WEDGE.seam} strokeLinejoin="round" />
        <g transform={`translate(${wedge.x} ${wedge.y}) rotate(${wedge.rotation})`}>
          <TitleBlock titleBlock={wedge.block} x={0} y={roundCoordinate(-wedge.block.height / 2)} anchor="middle" textColor={inkOn(fills[index], "strong", theme)} mutedColor={inkOn(fills[index], "muted", theme)} />
        </g>
      </g>
      : <path key={`${ring.depth}-${slot}`} d={wedge.path} fill={theme.colors.surface} stroke={theme.colors.rule} strokeWidth={treatment.lineWidth} strokeDasharray={DASHES.dashed} strokeLinejoin="round" />))}
    <path d={subject.path} fill={subjectFill} stroke={theme.colors.surface} strokeWidth={WEDGE.seam} />
    <Avatar avatar={subject.avatar} x={layout.cx - subject.avatarSize / 2} y={subject.avatarY} color={accent} shape="circle" shell={treatment.shell} />
    <TitleBlock titleBlock={subject.caption} x={layout.cx} y={subject.captionY} anchor="middle" textColor={inkOn(subjectFill, "strong", theme)} mutedColor={inkOn(subjectFill, "muted", theme)} />
  </g>;
}

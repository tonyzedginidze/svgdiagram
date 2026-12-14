import React from "react";
import {
  Badge, TYPE_SCALE, TitleBlock, badgeDimensions, evenCeil, itemColors, mixHex, roundCoordinate, scopedId, styleGeometry, styleText, useTheme,
  wrapTitleBlock,
} from "svgdiagram-ai/kit";

// The four hairpin loops, described for the top loop and turned a quarter clockwise for each next one. width is every
// band's width; frame the offset of each loop's long leg from the center, so the four long legs frame the central
// window; hook the offset, on the other side, of its short leg, which hooks under the neighbouring frame side; reach the
// distance from the center to the middle of each hairpin's turn; gap the ground-colored clearance where a leg ends under
// the band that passes over it.
const BAND = Object.freeze({ width: 56, frame: 68, hook: 24, reach: 150, gap: 3 });
// Quiet material on each band: fillMix moves the palette color toward the card surface; rim is the shaded strip along
// the inner edge of each hairpin; tuck the contact shade where a leg dives under another band, fading over its length.
const MATERIAL = Object.freeze({ fillMix: 0.06, rim: 4, rimOpacity: 0.16, tuck: 16, tuckOpacity: 0.3, darkTuckOpacity: 0.5 });
// Each loop's icon badge, centered on the straight run of its long leg outside the frame.
const BADGE = Object.freeze({ size: "md" });
// The note beside each loop: wrap width (widened for one long word), distance from the loop, and the gap between title
// and description.
const NOTE = Object.freeze({ maxWidth: 196, wordCap: Infinity, gap: 22, descriptionGap: 6 });
const BODY = Object.freeze({ margin: 2 });

// A quarter turn clockwise on the page (y down), applied turns times.
const turn = ([x, y], turns) => {
  let point = [x, y];
  for (let step = 0; step < turns; step++) point = [-point[1], point[0]];
  return point;
};

// The top loop's geometry around the center: the short leg on the left at -hook, the long leg on the right at +frame,
// the semicircular turn between them centered on (shift, -reach). The short leg ends just above the top frame side it
// tucks under, the long leg just above the bottom frame side, each short of that band by the gap.
function loopGeometry(reach) {
  const { width, frame, hook, gap } = BAND;
  const half = width / 2;
  const radius = (frame + hook) / 2;
  return {
    half, frame, hook, reach,
    shift: (frame - hook) / 2,
    outer: radius + half,
    inner: radius - half,
    shortEnd: -frame - half - gap,
    longEnd: frame - half - gap,
  };
}

// Path commands in the top loop's frame, turned and placed: M and L take a point, A a radius, sweep and point.
function pathData(commands, turns, origin) {
  const place = (point) => turn(point, turns).map((value, axis) => roundCoordinate(value + origin[axis])).join(" ");
  return commands.map(([kind, ...rest]) => {
    if (kind === "A") {
      const [radius, sweep, point] = rest;
      return `A${radius} ${radius} 0 0 ${sweep} ${place(point)}`;
    }
    return kind === "Z" ? "Z" : `${kind}${place(rest[0])}`;
  }).join("");
}

function outlineCommands(loop) {
  const { half, frame, hook, reach, shift, outer, inner, shortEnd, longEnd } = loop;
  return [
    ["M", [-hook - half, shortEnd]], ["L", [-hook - half, -reach]],
    ["A", outer, 1, [shift, -reach - outer]], ["A", outer, 1, [frame + half, -reach]],
    ["L", [frame + half, longEnd]], ["L", [frame - half, longEnd]], ["L", [frame - half, -reach]],
    ["A", inner, 0, [shift, -reach - inner]], ["A", inner, 0, [-hook + half, -reach]],
    ["L", [-hook + half, shortEnd]], ["Z"],
  ];
}

function rimCommands(loop) {
  const { half, frame, hook, reach, shift, inner, shortEnd, longEnd } = loop;
  return [
    ["M", [-hook + half, shortEnd]], ["L", [-hook + half, -reach]],
    ["A", inner, 1, [shift, -reach - inner]], ["A", inner, 1, [frame - half, -reach]], ["L", [frame - half, longEnd]],
  ];
}

// Both leg ends of the top loop: the end line's center and the point the contact shade fades to, up the leg.
function tuckEnds(loop) {
  const { half, frame, hook, shortEnd, longEnd } = loop;
  return [
    { center: -hook, end: shortEnd },
    { center: frame, end: longEnd },
  ].map(({ center, end }) => ({
    corners: [[center - half, end], [center + half, end], [center + half, end - MATERIAL.tuck], [center - half, end - MATERIAL.tuck]],
    from: [center, end],
    to: [center, end - MATERIAL.tuck],
  }));
}

// The four notes sit beside the loops they belong to: the top loop's right of its long leg level with its turn, the right
// loop's beyond its turn level with the loop, and the bottom and left loops' the same, turned half a circle.
function notePlacement(index, note, loop) {
  const { half, frame, reach, shift, outer } = loop;
  const tip = reach + outer;
  switch (index) {
    case 0: return { left: frame + half + NOTE.gap, top: -tip, anchor: "start" };
    case 1: return { left: tip + NOTE.gap, top: shift - note.height / 2, anchor: "start" };
    case 2: return { left: -frame - half - NOTE.gap - note.width, top: tip - note.height, anchor: "end" };
    default: return { left: -tip - NOTE.gap - note.width, top: -shift - note.height / 2, anchor: "end" };
  }
}

// The shortest reach at which each note clears the neighbouring loop's arm and the neighbouring note: the top note must
// end above the right loop's arm and its note, and the bottom note start below the left loop's arm and its note.
// The note beside a loop's side, centered on the loop, must also stay within the arms' height.
function reachFor(notes, { shift, outer }) {
  const clearOf = (corner, side) => Math.max(
    corner.height + NOTE.gap - shift,
    corner.height + NOTE.gap + side.height / 2 - shift - outer,
    side.height / 2 - shift - outer,
  );
  return Math.ceil(Math.max(BAND.reach, clearOf(notes[0], notes[1]), clearOf(notes[2], notes[3])));
}

export function layoutWovenLoopCross({ pillars }, measureText, options = {}) {
  const style = { title: styleText(options).title, description: TYPE_SCALE.body, gap: NOTE.descriptionGap };
  const notes = pillars.map((pillar) => wrapTitleBlock(pillar, { maxWidth: NOTE.maxWidth, wordCap: NOTE.wordCap, measureText, style }));
  const loop = loopGeometry(reachFor(notes, loopGeometry(BAND.reach)));
  const tip = loop.reach + loop.outer;
  const boxes = notes.map((note, index) => ({ ...notePlacement(index, note, loop), width: note.width, height: note.height }));

  const left = Math.min(-tip, ...boxes.map((box) => box.left)) - BODY.margin;
  const top = Math.min(-tip, ...boxes.map((box) => box.top)) - BODY.margin;
  const right = Math.max(tip, ...boxes.map((box) => box.left + box.width)) + BODY.margin;
  const bottom = Math.max(tip, ...boxes.map((box) => box.top + box.height)) + BODY.margin;
  const origin = [-left, -top];
  const place = (point, turns) => turn(point, turns).map((value, axis) => roundCoordinate(value + origin[axis]));
  const badgeHalf = badgeDimensions(BADGE.size).badgeSize / 2;
  const badgeLocal = [loop.frame, -(loop.reach + loop.frame + loop.half) / 2];

  return {
    width: evenCeil(right - left),
    height: evenCeil(bottom - top),
    key: [loop.reach, origin[0], origin[1]],
    loops: pillars.map((pillar, index) => ({
      outline: pathData(outlineCommands(loop), index, origin),
      rim: pathData(rimCommands(loop), index, origin),
      tucks: tuckEnds(loop).map((end) => ({
        path: `M${end.corners.map((corner) => place(corner, index).join(" ")).join("L")}Z`,
        from: place(end.from, index),
        to: place(end.to, index),
      })),
      badge: place(badgeLocal, index).map((value) => roundCoordinate(value - badgeHalf)),
      icon: pillar.icon,
      note: notes[index],
      noteAnchor: boxes[index].anchor,
      noteX: roundCoordinate(boxes[index].anchor === "end" ? boxes[index].left + boxes[index].width + origin[0] : boxes[index].left + origin[0]),
      noteY: roundCoordinate(boxes[index].top + origin[1]),
    })),
  };
}

// Each loop's short leg tucks under the frame side before it and its long leg passes over two leg ends, then tucks under
// the frame side after it, so every loop lies over and under both neighbours and none can be lifted out. The bands never
// overlap: a leg that passes under ends a ground-colored gap short of the band above it, with a contact shade at its end.
export function WovenLoopCrossBody({ layout, options = {} }) {
  const theme = useTheme();
  const geometry = styleGeometry(options);
  const dark = theme.mode === "dark";
  const shade = dark ? theme.colors.soft : theme.colors.strong;
  const colors = itemColors(layout.loops.length, { colors: "palette", palette: options.palette || theme.colors.palette });
  const clipId = (index) => scopedId("woven-cross-band", [...layout.key, index]);
  const tuckId = (index, end) => scopedId("woven-cross-tuck", [...layout.key, index, end, shade]);
  return <g>
    <defs>
      {layout.loops.map((loop, index) => <React.Fragment key={index}>
        <clipPath id={clipId(index)}><path d={loop.outline} /></clipPath>
        {loop.tucks.map((tuck, end) => <linearGradient key={end} id={tuckId(index, end)} gradientUnits="userSpaceOnUse" x1={tuck.from[0]} y1={tuck.from[1]} x2={tuck.to[0]} y2={tuck.to[1]}>
          <stop offset="0" stopColor={shade} stopOpacity={dark ? MATERIAL.darkTuckOpacity : MATERIAL.tuckOpacity} />
          <stop offset="1" stopColor={shade} stopOpacity={0} />
        </linearGradient>)}
      </React.Fragment>)}
    </defs>
    {layout.loops.map((loop, index) => <g key={index}>
      <path d={loop.outline} fill={mixHex(colors[index], theme.colors.surface, MATERIAL.fillMix)} />
      <g clipPath={`url(#${clipId(index)})`}>
        <path d={loop.rim} fill="none" stroke={shade} strokeOpacity={MATERIAL.rimOpacity} strokeWidth={MATERIAL.rim * 2} strokeLinejoin="round" />
      </g>
      {loop.tucks.map((tuck, end) => <path key={end} d={tuck.path} fill={`url(#${tuckId(index, end)})`} />)}
    </g>)}
    {layout.loops.map((loop, index) => <Badge key={index} icon={loop.icon} size={BADGE.size} x={loop.badge[0]} y={loop.badge[1]} color={colors[index]} shape={geometry.iconShape} radius={geometry.iconRadius} shell={geometry.shell} />)}
    {layout.loops.map((loop, index) => <TitleBlock key={index} titleBlock={loop.note} x={loop.noteX} y={loop.noteY} anchor={loop.noteAnchor} />)}
  </g>;
}

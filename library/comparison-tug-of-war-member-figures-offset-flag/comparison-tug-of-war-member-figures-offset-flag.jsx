import React from "react";
import {
  englishLabels,
  Connector, DASHES, Pill, Surface, TYPE_SCALE, TextLines, TitleBlock, evenCeil, measureLines, measurePill, mixHex, roundCoordinate, seriesColors, styleGeometry,
  useTheme, wrapLines, wrapTitleBlock,
} from "svgdiagram-ai/kit";

// A pulling figure, drawn for the left side (leaning back to the left, both hands on the rope toward the centre) from
// the ground point between its feet; the right side mirrors it. The front leg is braced straight ahead and the back leg
// bent under the body; the far arm and far leg are drawn first in a paler shade, so each figure has depth.
const FIGURE = Object.freeze({
  limb: 7.5, torso: 12, head: Object.freeze({ x: -27, y: -79, radius: 9.5 }),
  shoulder: Object.freeze([-20, -61]), hip: Object.freeze([-7, -33]),
  frontLeg: Object.freeze([[-7, -33], [7, -19], [19, -1]]), backLeg: Object.freeze([[-7, -33], [-19, -18], [-9, -1]]),
  nearArm: Object.freeze([[-20, -61], [-6, -47], [10, -50]]), farArm: Object.freeze([[-20, -61], [-2, -57], [17, -50]]),
  feet: Object.freeze([[19, -1, 27, -2], [-9, -1, -1, -1]]),
  shadow: Object.freeze({ x: 3, radiusX: 26, radiusY: 4 }), far: 0.42, hands: Object.freeze([12, -50]),
  lean: 38, height: 92,
});
// The rope: its width, the tail it trails behind the last figure and how far the tail droops, and its twist marks.
const ROPE = Object.freeze({ width: 4.5, tail: 30, droop: 16, twist: "5 5" });
// The field: from the centre line to the nearest figure's feet, the least pitch between two figures of a side, the
// ground marks' pitch and length, and how far a name may run under its figure.
const FIELD = Object.freeze({ gap: 84, pitch: 64, mark: 13, markLength: 9, nameWidth: 70, nameCap: 100, nameGap: 9 });
// The flag tied to the rope: its drop and half width.
const FLAG = Object.freeze({ drop: 30, halfWidth: 12, knot: 6.5 });
// A side's heading over its team: its widest text, the room above the figures' heads, and between heading and count.
const HEADING = Object.freeze({ maxWidth: 210, gap: 18, countGap: 8 });

export function layoutTugOfWar({ sides, members }, measureText, options, localize = englishLabels) {
  const geometry = styleGeometry(options), pad = geometry.padding;
  const teams = sides.map((side) => members.filter((member) => member.group === side.name));
  const names = teams.map((team) => team.map((member) => wrapLines(member.label, { style: TYPE_SCALE.small, maxWidth: FIELD.nameWidth, wordCap: FIELD.nameCap, measureText })));
  const pitch = Math.max(FIELD.pitch, Math.ceil(Math.max(...names.flat().map((name) => name.width))) + 10);
  // Each figure stands at the ground point between its feet; the first of a side is nearest the centre line.
  const stand = (side, index) => (side ? 1 : -1) * (FIELD.gap + index * pitch);
  const difference = teams[0].length - teams[1].length, flagX = -difference * FIELD.mark;
  const headings = sides.map((side, index) => {
    const block = wrapTitleBlock({ title: side.name, description: side.description }, { maxWidth: HEADING.maxWidth, measureText });
    const count = measurePill(String(teams[index].length), { measureText });
    return { block, count };
  });

  const nameBottom = FIELD.nameGap + Math.max(...names.flat().map((name) => name.height));
  const note = measureLines([localize("The flag stands one mark from the centre line for every member a side has more")], { style: TYPE_SCALE.small, measureText });
  const headingHeight = Math.max(...headings.map(({ block, count }) => Math.max(block.height, count.height)));
  const top = -FIGURE.height - HEADING.gap - headingHeight;
  const reach = (side) => FIELD.gap + (teams[side].length - 1) * pitch + FIGURE.lean + ROPE.tail;
  const span = (side) => {
    const near = stand(side, 0), far = stand(side, teams[side].length - 1), middle = (near + far) / 2 - (side ? -1 : 1) * 6;
    const { block, count } = headings[side], width = block.width + HEADING.countGap + count.width;
    return { middle, left: middle - width / 2, right: middle + width / 2 };
  };
  const left = Math.min(-reach(0), span(0).left, -note.width / 2) - 4, right = Math.max(reach(1), span(1).right, note.width / 2) + 4;
  const dx = roundCoordinate(pad - left), dy = roundCoordinate(pad - top);
  const noteY = dy + nameBottom + 14;
  return {
    width: evenCeil(right - left + pad * 2),
    height: evenCeil(noteY + note.height + pad),
    origin: [dx, dy],
    teams: teams.map((team, side) => ({
      figures: team.map((member, index) => ({ key: member.label, x: stand(side, index), mirrored: side === 1, name: { textLines: names[side][index], x: roundCoordinate(stand(side, index) + (side ? 1 : -1) * 4), y: FIELD.nameGap } })),
      rope: { end: (side ? 1 : -1) * (FIELD.gap + (team.length - 1) * pitch - FIGURE.hands[0] + 12) },
      heading: (() => {
        const { block, count } = headings[side], { left: start } = span(side);
        return {
          titleBlock: block, x: roundCoordinate(start + dx), y: roundCoordinate(top + dy + (headingHeight - block.height) / 2),
          count, countX: roundCoordinate(start + block.width + HEADING.countGap + dx), countY: roundCoordinate(top + dy + (headingHeight - count.height) / 2),
        };
      })(),
    })),
    flagX, marks: Math.max(Math.abs(difference), 1),
    note: { textLines: note, x: roundCoordinate(dx), y: noteY },
    ground: { x1: roundCoordinate(left + dx + 4), x2: roundCoordinate(right + dx - 4), y: dy },
  };
}

function Figure({ figure, color }) {
  const theme = useTheme(), pale = mixHex(color, theme.colors.surface, FIGURE.far);
  const limb = (points) => points.map((point) => point.join(",")).join(" ");
  return <g className="tug-figure" transform={`translate(${figure.x} 0)${figure.mirrored ? " scale(-1 1)" : ""}`}>
    <ellipse cx={FIGURE.shadow.x} cy={0} rx={FIGURE.shadow.radiusX} ry={FIGURE.shadow.radiusY} fill={theme.colors.strong} fillOpacity={0.08} />
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <g stroke={pale} strokeWidth={FIGURE.limb}>
        <polyline points={limb(FIGURE.backLeg)} />
        <polyline points={limb(FIGURE.farArm)} />
        <line x1={FIGURE.feet[1][0]} y1={FIGURE.feet[1][1]} x2={FIGURE.feet[1][2]} y2={FIGURE.feet[1][3]} />
      </g>
      <line x1={FIGURE.shoulder[0]} y1={FIGURE.shoulder[1]} x2={FIGURE.hip[0]} y2={FIGURE.hip[1]} stroke={color} strokeWidth={FIGURE.torso} />
      <g stroke={color} strokeWidth={FIGURE.limb}>
        <polyline points={limb(FIGURE.frontLeg)} />
        <line x1={FIGURE.feet[0][0]} y1={FIGURE.feet[0][1]} x2={FIGURE.feet[0][2]} y2={FIGURE.feet[0][3]} />
        <polyline points={limb(FIGURE.nearArm)} />
      </g>
    </g>
    <circle cx={FIGURE.head.x} cy={FIGURE.head.y} r={FIGURE.head.radius} fill={color} />
  </g>;
}

export function TugOfWarBody({ layout, options }) {
  const theme = useTheme();
  const colors = seriesColors(2, { palette: options.palette || theme.colors.palette, theme });
  const rope = mixHex(theme.colors.strong, theme.colors.surface, 0.3), ropeY = FIGURE.hands[1];
  const [leftEnd, rightEnd] = layout.teams.map((team) => team.rope.end);
  const tail = (end, sign) => `M${end} ${ropeY}Q${end + sign * ROPE.tail * 0.6} ${ropeY} ${end + sign * ROPE.tail} ${ropeY + ROPE.droop}`;
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={theme.colors.soft} border={false} lift={false} finish="flat" />
    <Connector x1={layout.ground.x1} y1={layout.ground.y} x2={layout.ground.x2} y2={layout.ground.y} lineWidth={2} color={theme.colors.line} cap="round" />
    <g transform={`translate(${layout.origin[0]} ${layout.origin[1]})`}>
      <g className="tug-marks" stroke={theme.colors.muted} strokeWidth={1.5} strokeLinecap="round">
        {Array.from({ length: layout.marks * 2 + 1 }, (_, index) => (index - layout.marks) * FIELD.mark).filter((x) => x).map((x) => <line key={x} x1={x} y1={-FIELD.markLength} x2={x} y2={0} />)}
      </g>
      <line className="tug-centre" x1={0} y1={ropeY - 26} x2={0} y2={0} stroke={theme.colors.strong} strokeWidth={1.5} strokeDasharray={DASHES.dashed} />
      <g className="tug-rope" fill="none" strokeLinecap="round">
        <path d={`${tail(leftEnd, -1)}M${leftEnd} ${ropeY}H${rightEnd}${tail(rightEnd, 1)}`} stroke={rope} strokeWidth={ROPE.width} />
        <path d={`M${leftEnd} ${ropeY}H${rightEnd}`} stroke={theme.colors.surface} strokeOpacity={0.45} strokeWidth={ROPE.width - 2.5} strokeDasharray={ROPE.twist} strokeLinecap="butt" />
      </g>
      <g className="tug-flag">
        <polygon points={`${layout.flagX - FLAG.halfWidth},${ropeY} ${layout.flagX + FLAG.halfWidth},${ropeY} ${layout.flagX},${ropeY + FLAG.drop}`} fill={theme.colors.strong} />
        <circle cx={layout.flagX} cy={ropeY} r={FLAG.knot} fill={theme.colors.strong} stroke={theme.colors.soft} strokeWidth={1.5} />
      </g>
      {layout.teams.map((team, side) => team.figures.map((figure) => <g key={figure.key}>
        <Figure figure={figure} color={colors[side]} />
        <TextLines textLines={figure.name.textLines} x={figure.name.x} y={figure.name.y} anchor="middle" textColor={theme.colors.body} />
      </g>))}
    </g>
    {layout.teams.map((team, side) => <g key={side} className="tug-heading">
      <TitleBlock titleBlock={team.heading.titleBlock} x={team.heading.x} y={team.heading.y} />
      <Pill pill={team.heading.count} x={team.heading.countX} y={team.heading.countY} color={colors[side]} variant="solid" backdrop={theme.colors.soft} />
    </g>)}
    <TextLines textLines={layout.note.textLines} x={layout.note.x} y={layout.note.y} anchor="middle" textColor={theme.colors.muted} />
  </g>;
}

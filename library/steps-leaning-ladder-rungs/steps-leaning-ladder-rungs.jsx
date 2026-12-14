import React from "react";
import {
  Badge, Connector, LINE_WIDTHS, Pill, SOLID_FACE_RADIUS, SolidShadow, StyleShape, TYPE_SCALE, TextLines, accentTint, badgeDimensions, contactShadow,
  evenCeil, intersectParts, itemColors, measureBadgeLabel, measurePill, mixHex, roundCoordinate, scopedId, styleGeometry, styleText, unionParts, useTheme,
  visibleParts, wrapLines,
} from "svgdiagram-ai/kit";

// An oblique view from the front, a little left and above: u runs straight right and z straight up, so rungs stay level
// and the wall stays square, while each unit toward the viewer (+v, away from the wall) moves a point depthX right and
// depthY down the page. The viewer therefore sees tops, fronts and the -u ends of every solid.
const VIEW = Object.freeze({ depthX: 0.46, depthY: 0.32 });
// The ladder: rails railWidth across and railDepth thick, round rungs of rungRadius, leaning out one unit at the foot for
// every lean units of height (the 4:1 rule), the rails running top past the top rung. Rungs are sampled at segments points.
const LADDER = Object.freeze({ railWidth: 16, railDepth: 24, rungRadius: 7, lean: 4, top: 34, segments: 32 });
// Each level's plate hangs hang below its rung on two straps strap wide, inset strapInset from the plate's ends: padX and
// padY inside, a number badge, badgeGap, then the title wrapped to titleWidth. Plates are thickness deep and keep side
// clear of each rail.
const PLATE = Object.freeze({ padX: 10, padY: 9, badge: "sm", badgeGap: 9, titleWidth: 150, titleCap: 210, thickness: 8, side: 16, hang: 10, strap: 6, strapInset: 20 });
// A plate's foot keeps clearance above the rung below it and floor above the floor; spacing widens both.
const PITCH = Object.freeze({ clearance: 14, floor: 18, spacingStep: 4 });
// Light travels toward -u, -v and -z: per unit toward the wall a ray moves u sideways and z downward, so the ladder
// casts its shadow behind it and to the left, across the floor and up the wall, and its -u ends sit in shade.
const LIGHT = Object.freeze({ u: -0.3, z: -0.62 });
// The room: the wall rises above past the rails' tops, the floor runs front past the feet, both are slab thick, the scene
// keeps side clear left of the shadow and right of the notes, and every note sits at least edge inside the wall.
const ROOM = Object.freeze({ above: 30, front: 36, slab: 8, side: 22, right: 22, edge: 12 });
// Each level's note sits on the wall, leader past the rail at least, wrapped to width, gap off the leader's ends, a current
// level's pill pillGap above its note; clearance separates neighbouring notes.
const NOTE = Object.freeze({ leader: 34, width: 250, gap: 8, pillGap: 6, clearance: 12 });
// Face shading under the light: tops mix toward the light, -u ends toward the shade.
const SHADE = Object.freeze({ top: 0.42, side: 0.3, cap: 0.44, capRim: 0.12, rungLit: 0.38, rungDeep: 0.3, plateTop: 0.55, plateSide: 0.16, solidSide: 0.28, strap: 0.32 });
const FAR = 1e5;
const WALL_SIDE = [[-FAR, -FAR], [FAR, -FAR], [FAR, 0], [-FAR, 0]];
const FLOOR_SIDE = [[-FAR, 0], [FAR, 0], [FAR, FAR], [-FAR, FAR]];

const project = ([u, v, z]) => [roundCoordinate(u + v * VIEW.depthX), roundCoordinate(v * VIEW.depthY - z)];
const onWall = ([u, v, z]) => [u + LIGHT.u * v, 0, z + LIGHT.z * v];
const onFloor = ([u, v, z]) => {
  const reach = z / -LIGHT.z;
  return [u + LIGHT.u * reach, v - reach, 0];
};
const rounded = (ring) => ring.map((point) => point.map(roundCoordinate));

// The closed faces of a solid made by sweeping a [v, z] section from u0 to u1: both ends and every long side.
function sweptFaces(section, u0, u1) {
  const end = (u) => section.map(([v, z]) => [u, v, z]);
  const sides = section.map(([v, z], index) => {
    const [nextV, nextZ] = section[(index + 1) % section.length];
    return [[u0, v, z], [u1, v, z], [u1, nextV, nextZ], [u0, nextV, nextZ]];
  });
  return [end(u0), end(u1), ...sides];
}

// The shadow a solid's faces cast on the wall (above the floor line) and the floor (in front of the wall), as page rings.
function castRings(faces) {
  const pieces = faces.flatMap((face) => [
    ...intersectParts(face.map((point) => project(onWall(point))), WALL_SIDE),
    ...intersectParts(face.map((point) => project(onFloor(point))), FLOOR_SIDE),
  ]).map((rings) => rings[0]);
  return unionParts(pieces).map((rings) => rounded(rings[0]));
}

// The leaning rail's [v, z] section: its back edge runs from the foot on the floor to the top resting on the wall, its
// front edge railDepth in front, the foot cut level on the floor and the top cut square.
function railSection(railTop) {
  const run = railTop / LADDER.lean, length = Math.hypot(run, railTop);
  const along = [-run / length, railTop / length], normal = [railTop / length, run / length];
  const depth = LADDER.railDepth;
  const frontFoot = [run + normal[0] * depth - along[0] * (normal[1] * depth / along[1]), 0];
  const backTop = [0, railTop];
  return {
    along, normal, run,
    section: [[run, 0], frontFoot, [normal[0] * depth, railTop + normal[1] * depth], backTop],
    middle: (z) => {
      const reach = (z - normal[1] * depth / 2) / along[1];
      return run + along[0] * reach + normal[0] * depth / 2;
    },
  };
}

function rungSection(v, z) {
  return Array.from({ length: LADDER.segments }, (_, index) => {
    const angle = (index * 2 * Math.PI) / LADDER.segments;
    return [v + LADDER.rungRadius * Math.cos(angle), z + LADDER.rungRadius * Math.sin(angle)];
  });
}

// The page x of a straight page edge from a to b at height y.
function edgeX([ax, ay], [bx, by], y) {
  return ax + ((bx - ax) * (y - ay)) / (by - ay);
}

function measureLevels({ levels, currentMarker }, measureText, options) {
  const titleStyle = styleText(options).title;
  const badgeSize = badgeDimensions(PLATE.badge).badgeSize;
  const measured = levels.map((level, index) => ({
    ...level,
    index,
    current: level.label === currentMarker?.currentLevel,
    number: measureBadgeLabel(String(index + 1), { size: PLATE.badge, measureText }),
    titleBlock: wrapLines(level.label, { style: titleStyle, maxWidth: PLATE.titleWidth, wordCap: PLATE.titleCap, measureText }),
    noteBlock: wrapLines(level.description, { style: TYPE_SCALE.body, maxWidth: NOTE.width, wordCap: NOTE.width, measureText }),
  }));
  const titleWidth = Math.max(...measured.map((level) => level.titleBlock.width));
  const plateWidth = evenCeil(PLATE.padX * 2 + badgeSize + PLATE.badgeGap + titleWidth);
  const plateHeight = evenCeil(PLATE.padY * 2 + Math.max(badgeSize, ...measured.map((level) => level.titleBlock.height)));
  const pill = currentMarker ? measurePill(currentMarker.currentLabel, { measureText }) : null;
  return { measured, plateWidth, plateHeight, badgeSize, pill };
}

export function layoutLeaningLadder(parameters, measureText, options) {
  const { measured, plateWidth, plateHeight, badgeSize, pill } = measureLevels(parameters, measureText, options);
  const { spacing } = styleGeometry(options);
  const radius = LADDER.rungRadius, width = LADDER.railWidth;
  const gap = plateWidth + PLATE.side * 2;
  const rightRail = width + gap;
  const noteHeight = Math.max(...measured.map((level) => level.noteBlock.height)) + (pill ? pill.height + NOTE.pillGap : 0);
  const clearance = PITCH.clearance + spacing * PITCH.spacingStep;
  const pitch = Math.max(radius * 2 + PLATE.hang + plateHeight + clearance, noteHeight + NOTE.clearance + spacing * PITCH.spacingStep);

  // The lowest rung rises until its plate clears the floor and its note sits inside the wall.
  let lowest = PITCH.floor + plateHeight + PLATE.hang + radius;
  let rail, rungs;
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const railTop = lowest + (measured.length - 1) * pitch + LADDER.top;
    rail = railSection(railTop);
    rungs = measured.map((level, index) => {
      const z = lowest + index * pitch;
      const v = rail.middle(z);
      return { level, z, v, y: roundCoordinate(v * VIEW.depthY - z) };
    });
    const noteFoot = rungs[0].y + measured[0].noteBlock.height / 2 + ROOM.edge;
    if (noteFoot <= 0) break;
    lowest += Math.ceil(noteFoot);
  }
  const railTop = rail.section[3][1];

  const rails = [0, rightRail].map((u0) => ({ u0, u1: u0 + width, faces: sweptFaces(rail.section, u0, u0 + width) }));
  const railDrawing = rails.map(({ u0, u1 }) => {
    const at = (u, [v, z]) => project([u, v, z]);
    const [backFoot, frontFoot, frontTop, backTop] = rail.section;
    return {
      side: rail.section.map((point) => at(u0, point)),
      front: [at(u0, frontFoot), at(u1, frontFoot), at(u1, frontTop), at(u0, frontTop)],
      top: [at(u0, frontTop), at(u1, frontTop), at(u1, backTop), at(u0, backTop)],
      foot: [[u0, backFoot[0]], [u1, backFoot[0]], [u1, frontFoot[0]], [u0, frontFoot[0]]],
    };
  });

  const [, frontFoot, frontTop] = rail.section;
  const railEdge = [project([rightRail + width, ...frontFoot]), project([rightRail + width, ...frontTop])];

  const placed = rungs.map(({ level, z, v, y }) => {
    const section = rungSection(v, z);
    const leftEnd = section.map(([sv, sz]) => project([0, sv, sz]));
    const rightEnd = section.map(([sv, sz]) => project([rightRail, sv, sz]));
    const topIndex = leftEnd.reduce((best, point, index) => (point[1] < leftEnd[best][1] ? index : best), 0);
    const bottomIndex = leftEnd.reduce((best, point, index) => (point[1] > leftEnd[best][1] ? index : best), 0);
    const body = rounded(unionParts([leftEnd, rightEnd, [leftEnd[topIndex], rightEnd[topIndex], rightEnd[bottomIndex], leftEnd[bottomIndex]]])[0][0]);
    const rungTop = leftEnd[topIndex][1], rungBottom = leftEnd[bottomIndex][1];

    const u0 = width + PLATE.side, u1 = u0 + plateWidth;
    const plateTop = z - radius - PLATE.hang, plateFoot = plateTop - plateHeight;
    const back = v - PLATE.thickness / 2, front = v + PLATE.thickness / 2;
    const plate = {
      front: [[u0, front, plateTop], [u1, front, plateTop], [u1, front, plateFoot], [u0, front, plateFoot]].map(project),
      top: [[u0, back, plateTop], [u1, back, plateTop], [u1, front, plateTop], [u0, front, plateTop]].map(project),
      side: [[u0, back, plateTop], [u0, front, plateTop], [u0, front, plateFoot], [u0, back, plateFoot]].map(project),
    };
    const [faceX, faceY] = plate.front[0];
    const straps = [u0 + PLATE.strapInset, u1 - PLATE.strapInset - PLATE.strap].map((su) => {
      const [left, bottom] = project([su, v + radius, plateTop]);
      const right = project([su + PLATE.strap, v + radius, plateTop])[0];
      const plateEdge = project([su, front, plateTop])[1];
      return [[left, rungTop + 1], [right, rungTop + 1], [right, Math.max(bottom, plateEdge)], [left, Math.max(bottom, plateEdge)]];
    });

    const leaderStart = roundCoordinate(edgeX(...railEdge, y) + NOTE.gap);
    return {
      level, z, v, y, body, rungTop, rungBottom, leftEnd: rounded(leftEnd), plate, straps, leaderStart,
      badge: { x: roundCoordinate(faceX + PLATE.padX), y: roundCoordinate(faceY + (plateHeight - badgeSize) / 2) },
      title: { x: roundCoordinate(faceX + PLATE.padX + badgeSize + PLATE.badgeGap), y: roundCoordinate(faceY + (plateHeight - level.titleBlock.height) / 2) },
      rungFaces: sweptFaces(section, 0, rightRail),
    };
  });

  // Notes share one column on the wall, past the farthest rail edge.
  const noteX = roundCoordinate(Math.max(...placed.map((rung) => rung.leaderStart)) + NOTE.leader);
  const notes = placed.map((rung) => {
    const textTop = roundCoordinate(rung.y - rung.level.noteBlock.height / 2);
    return {
      x: noteX, y: textTop, block: rung.level.noteBlock,
      pill: rung.level.current ? { x: noteX, y: roundCoordinate(textTop - NOTE.pillGap - pill.height) } : null,
    };
  });
  const noteRight = noteX + Math.max(...measured.map((level) => level.noteBlock.width), pill ? pill.width : 0);
  const noteTop = Math.min(...notes.map((note) => (note.pill ? note.pill.y : note.y)));

  // The cast shadow: rails whole, rungs only where the rails' shadows leave them.
  const railShadows = rails.flatMap((item) => castRings(item.faces));
  const rungShadows = placed.flatMap((rung) => castRings(rung.rungFaces))
    .flatMap((ring) => visibleParts(ring, railShadows).map((rings) => rounded(rings[0])));
  const shadows = [...railShadows, ...rungShadows];
  const floorU = ([x, y]) => (y > 0 ? x - (y / VIEW.depthY) * VIEW.depthX : x);
  const left = Math.floor(Math.min(0, ...shadows.flat().map(floorU))) - ROOM.side;
  const right = Math.ceil(noteRight) + ROOM.right;
  const wallTop = Math.ceil(Math.max(railTop + LADDER.railDepth, -noteTop + ROOM.edge) + ROOM.above);
  const floorDepth = Math.ceil(frontFoot[0] + ROOM.front);
  const slab = ROOM.slab;
  const room = {
    wall: {
      front: [[left, 0, wallTop], [right, 0, wallTop], [right, 0, 0], [left, 0, 0]].map(project),
      top: [[left, -slab, wallTop], [right, -slab, wallTop], [right, 0, wallTop], [left, 0, wallTop]].map(project),
      side: [[left, -slab, wallTop], [left, 0, wallTop], [left, 0, -slab], [left, -slab, -slab]].map(project),
    },
    floor: {
      top: [[left, 0, 0], [right, 0, 0], [right, floorDepth, 0], [left, floorDepth, 0]].map(project),
      front: [[left, floorDepth, 0], [right, floorDepth, 0], [right, floorDepth, -slab], [left, floorDepth, -slab]].map(project),
      side: [[left, 0, 0], [left, floorDepth, 0], [left, floorDepth, -slab], [left, 0, -slab]].map(project),
    },
  };
  const contacts = railDrawing.map((drawing) => contactShadow(project, drawing.foot, 0, 3));

  const minX = project([left, -slab, 0])[0], minY = project([left, -slab, wallTop])[1];
  const maxX = project([right, floorDepth, 0])[0], maxY = project([left, floorDepth, -slab])[1];
  return {
    offset: [roundCoordinate(-minX), roundCoordinate(-minY)],
    width: evenCeil(maxX - minX),
    height: evenCeil(maxY - minY),
    room, shadows, contacts, rails: railDrawing, rungs: placed, notes, pill,
  };
}

function Face({ points, color, paint, light, children }) {
  return <StyleShape points={points} color={color} treatment={paint} radius={SOLID_FACE_RADIUS} light={light}>{children}</StyleShape>;
}

function PlateTitle({ block, x, y }) {
  const { colors } = useTheme();
  return <TextLines textLines={block} x={x} y={y} textColor={colors.strong} />;
}

function Rail({ rail, fills, paint }) {
  return <g>
    <Face points={rail.side} color={fills.side} paint={paint} light="upright" />
    <Face points={rail.front} color={fills.front} paint={paint} light="upright" />
    <Face points={rail.top} color={fills.top} paint={paint} />
  </g>;
}

function Rung({ rung, fills }) {
  const id = scopedId("ladder-rung", [fills.lit, fills.front, fills.deep, rung.rungTop, rung.rungBottom]);
  return <g>
    <defs>
      <linearGradient id={id} gradientUnits="userSpaceOnUse" x1="0" y1={rung.rungTop} x2="0" y2={rung.rungBottom}>
        <stop offset="0" stopColor={fills.lit} />
        <stop offset="0.45" stopColor={fills.front} />
        <stop offset="1" stopColor={fills.deep} />
      </linearGradient>
    </defs>
    <polygon points={rung.body.map((point) => point.join(",")).join(" ")} fill={`url(#${id})`} />
  </g>;
}

export function LeaningLadderBody({ layout, options }) {
  const theme = useTheme();
  const paint = styleGeometry({ ...theme.options, cardFill: "solid", borderWeight: "none", shadow: "none" });
  const [light, shade] = theme.mode === "dark" ? [theme.colors.strong, theme.colors.surface] : [theme.colors.surface, theme.colors.strong];
  const base = options.accent ?? theme.colors.accent;
  const ladder = {
    top: mixHex(base, light, SHADE.top), front: base, side: mixHex(base, shade, SHADE.side),
    lit: mixHex(base, light, SHADE.rungLit), deep: mixHex(base, shade, SHADE.rungDeep),
    cap: mixHex(base, shade, SHADE.cap), capRim: mixHex(base, light, SHADE.capRim),
  };
  const levelColors = itemColors(layout.rungs.length, { accent: base, colors: options.colors, palette: options.palette || theme.colors.palette });
  const room = {
    wall: { front: theme.colors.soft, top: theme.colors.surface, side: theme.colors.edge },
    floor: { top: mixHex(theme.colors.soft, theme.colors.edge, 0.55), front: theme.colors.edge, side: mixHex(theme.colors.edge, theme.colors.muted, 0.25) },
  };
  const [left, right] = layout.rails;

  return <g className="steps-leaning-ladder-rungs" transform={`translate(${layout.offset[0]} ${layout.offset[1]})`}>
    <g className="ladder-room">
      {["side", "top", "front"].map((face) => <Face key={`wall-${face}`} points={layout.room.wall[face]} color={room.wall[face]} paint={paint} />)}
      {["side", "front", "top"].map((face) => <Face key={`floor-${face}`} points={layout.room.floor[face]} color={room.floor[face]} paint={paint} />)}
    </g>
    <g className="ladder-shadow">
      {layout.shadows.map((ring, index) => <SolidShadow key={`cast-${index}`} points={ring} kind="cast" />)}
      {layout.contacts.map((ring, index) => <SolidShadow key={`contact-${index}`} points={ring} kind="contact" />)}
    </g>
    <Rail rail={right} fills={ladder} paint={paint} />
    <g className="ladder-rungs">
      {layout.rungs.map((rung) => <Rung key={rung.level.index} rung={rung} fills={ladder} />)}
    </g>
    <g className="ladder-plates">
      {layout.rungs.map((rung, index) => {
        const color = levelColors[index], current = rung.level.current;
        const front = current ? color : accentTint(color, theme);
        const plate = { front, top: mixHex(front, light, SHADE.plateTop), side: mixHex(front, shade, current ? SHADE.solidSide : SHADE.plateSide) };
        const strap = mixHex(front, shade, SHADE.strap);
        return <g key={rung.level.index}>
          <Face points={rung.plate.side} color={plate.side} paint={paint} />
          <Face points={rung.plate.top} color={plate.top} paint={paint} />
          <Face points={rung.plate.front} color={plate.front} paint={paint} light="upright">
            <Badge label={rung.level.number} x={rung.badge.x} y={rung.badge.y} size={PLATE.badge} radius="full" color={color} />
            <PlateTitle block={rung.level.titleBlock} x={rung.title.x} y={rung.title.y} />
          </Face>
          {rung.straps.map((points, strapIndex) => <Face key={strapIndex} points={points} color={strap} paint={paint} />)}
        </g>;
      })}
    </g>
    <Rail rail={left} fills={ladder} paint={paint} />
    <g className="ladder-rung-ends">
      {layout.rungs.map((rung) => (
        <polygon key={rung.level.index} points={rung.leftEnd.map((point) => point.join(",")).join(" ")} fill={ladder.cap} stroke={ladder.capRim} strokeWidth={LINE_WIDTHS.hairline} />
      ))}
    </g>
    <g className="ladder-notes">
      {layout.rungs.map((rung, index) => {
        const note = layout.notes[index];
        return <g key={rung.level.index}>
          <Connector x1={rung.leaderStart} y1={rung.y} x2={roundCoordinate(note.x - NOTE.gap)} y2={rung.y} lineWidth={LINE_WIDTHS.light} dash="dotted" />
          {note.pill && <Pill pill={layout.pill} x={note.pill.x} y={note.pill.y} color={levelColors[index]} />}
          <TextLines textLines={note.block} x={note.x} y={note.y} textColor={rung.level.current ? theme.colors.strong : theme.colors.body} />
        </g>;
      })}
    </g>
  </g>;
}

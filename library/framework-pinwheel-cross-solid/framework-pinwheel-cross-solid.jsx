import React from "react";
import {
  englishLabels,
  BADGE_SIZES, Badge, Connector, Marker, Pill, SolidShadow, StyleSolid, Surface, TYPE_SCALE, TextLines, amountFormatter, contactShadow, evenCeil, flatFaceTransform,
  intersectParts, isometricPaintOrder, isometricProjection, measurePill, prismFaces, roundCoordinate, seriesColors, spreadLabels, styleGeometry, styleText, unionParts, useTheme,
  valuePosition, wrapLines,
} from "svgdiagram-ai/kit";

// Isometric view in grid pixels with the cross turned turn degrees on its floor, so its arms read as a plus (left, up,
// right, down) while every piece still shows its top and two lit sides; upright edges keep their length. Within 45° the
// viewer stays above the cross's +u, +v quarter, so pieces and sides keep their back-to-front order.
const VIEW = Object.freeze({ unitX: Math.sqrt(3) / 2, unitY: 0.5, unitZ: 1, turn: -20 });
// The plus in grid pixels: each arm's half-width, how far every seam sits off its arm's center line (so each piece has
// one wide and one narrow leg, and the four seams frame a square center post), how far an arm reaches from the center,
// the open seam between neighbouring pieces, the height of a full score (and of the center post), the shared height
// when no scores are given, and how far the contact band reaches past the footprint.
const CROSS = Object.freeze({ arm: 80, offset: 30, reach: 176, seam: 6, fullHeight: 110, schematicHeight: 64, contactSpread: 6 });
// The face numbers lie in their piece's wide leg, reading along +u (the turned view's nearly level direction), with at
// least this margin to the leg's edges, searched in steps of this many grid px for a spot no nearer solid covers.
const NUMBER = Object.freeze({ margin: 6, step: 4 });
// Labels: the text column's widest line, one long word's widest, the icon badge on the column's inner side and the gaps
// between badge, score pill, title and description. A leader steps stub px clear of the cross's silhouette, slants
// across the gutter and meets the badge level over its last reach px.
const LABEL = Object.freeze({ text: 210, badge: "md", textGap: 10, pillGap: 6, titleGap: 3, gap: 18, gutter: 56, stub: 10, reach: 12 });
// The note under the cross saying what height means.
const NOTE = Object.freeze({ gap: 14 });

// A quarter turn about the cross's center: each piece is the front piece turned this many times.
const turn = ([u, v], turns) => (turns ? turn([-v, u], turns - 1) : [u, v]);
const turnRect = (rect, turns) => {
  const corners = rect.map((point) => turn(point, turns));
  return [[Math.min(...corners.map(([u]) => u)), Math.min(...corners.map(([, v]) => v))], [Math.max(...corners.map(([u]) => u)), Math.max(...corners.map(([, v]) => v))]];
};
const rectPolygon = ([[u0, v0], [u1, v1]]) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];

// The front piece, its wide leg down the +v arm and its narrow leg along the +u arm, with every seam edge pulled back by
// half: its outline and the outer part of its wide leg, where its number lies.
function frontPiece(half) {
  const { arm, offset, reach } = CROSS;
  return {
    outline: [[-offset + half, offset + half], [reach, offset + half], [reach, arm], [arm, arm], [arm, reach], [-offset + half, reach]],
    numberRect: [[-offset + half, arm], [arm, reach]],
  };
}

// The page projection of a point of the cross: turned on the floor, then projected.
function crossProjection() {
  const base = isometricProjection({ x: 0, y: 0, ...VIEW }), radians = (VIEW.turn * Math.PI) / 180;
  const floor = ([u, v]) => [u * Math.cos(radians) - v * Math.sin(radians), u * Math.sin(radians) + v * Math.cos(radians)];
  return { base, floor, project: ([u, v, z]) => base([...floor([u, v]), z]) };
}

// Where each piece's leader leaves, by the quarter turns from the front piece: a point on the silhouette and the way
// the leader steps clear of the cross. The two side pieces leave from their arm tip's outermost upright edge; the back
// and front pieces from the end edge of their arm tip, straight up or down.
const ANCHORS = Object.freeze({
  0: { side: "left", step: "down", at: (height, half) => [(CROSS.arm - CROSS.offset + half) / 2, CROSS.reach, 0] },
  1: { side: "left", step: "side", at: (height) => [-CROSS.reach, CROSS.arm, height / 2] },
  2: { side: "right", step: "up", at: (height, half) => [(CROSS.offset - half - CROSS.arm) / 2, -CROSS.reach, height] },
  3: { side: "right", step: "side", at: (height) => [CROSS.reach, -CROSS.arm, height / 2] },
});

const boundsOf = (points) => ({
  left: Math.min(...points.map(([x]) => x)), right: Math.max(...points.map(([x]) => x)),
  top: Math.min(...points.map(([, y]) => y)), bottom: Math.max(...points.map(([, y]) => y)),
});
const samePoint = ([x1, y1], [x2, y2]) => x1 === x2 && y1 === y2;
const boxOf = (outline, height) => {
  const [[u0, v0], [u1, v1]] = turnRect(outline, 0);
  return { at: [u0, v0, 0], size: [u1 - u0, v1 - v0, height] };
};

// A piece's visible faces with its upright sides painted back to front: an L's inner corner can turn one leg's side
// toward the viewer behind the other leg, so each side is ordered as the thin box it is.
function solidFaces({ base, floor, project }, outline, height) {
  if (height === 0) return { top: outline.map(([u, v]) => project([u, v, 0])), sides: [] };
  const { top, sides } = prismFaces(base, outline.map(floor), 0, height);
  const edges = outline.map((point, index) => [point, outline[(index + 1) % outline.length]]);
  const boxed = sides.map((side) => {
    const [[u0, v0], [u1, v1]] = edges.find(([from, to]) => samePoint(project([...from, 0]), side.points[0]) && samePoint(project([...to, 0]), side.points[1]));
    return { at: [Math.min(u0, u1), Math.min(v0, v1), 0], size: [Math.abs(u1 - u0), Math.abs(v1 - v0), height], side };
  });
  return { top, sides: isometricPaintOrder(boxed).map(({ side }) => side) };
}

// Offsets from -slack to slack in steps, nearest the middle first.
function offsets(slack) {
  const count = Math.floor(slack / NUMBER.step);
  return Array.from({ length: count * 2 + 1 }, (_, index) => (index - count) * NUMBER.step).sort((a, b) => Math.abs(a) - Math.abs(b));
}

// The spot nearest the middle of a piece's wide leg where its number lies in the top face with no nearer solid over
// it, as the transform laying the number's frame into that face; null when no spot fits.
function placeNumber(project, piece, number, covers) {
  const [[u0, v0], [u1, v1]] = piece.numberRect;
  const uSlack = (u1 - u0 - number.width) / 2 - NUMBER.margin, vSlack = (v1 - v0 - number.height) / 2 - NUMBER.margin;
  if (uSlack < 0 || vSlack < 0) return null;
  const candidates = offsets(uSlack).flatMap((du) => offsets(vSlack).map((dv) => [du, dv])).sort((a, b) => Math.hypot(...a) - Math.hypot(...b));
  for (const [du, dv] of candidates) {
    const origin = [(u0 + u1 - number.width) / 2 + du, (v0 + v1 - number.height) / 2 + dv];
    const corner = (width, height) => project([origin[0] + width, origin[1] + height, piece.height]);
    const box = [corner(0, 0), corner(number.width, 0), corner(number.width, number.height), corner(0, number.height)];
    const area = boundsOf(box);
    const clear = covers.every((cover) => {
      const reach = boundsOf(cover);
      if (reach.right <= area.left || reach.left >= area.right || reach.bottom <= area.top || reach.top >= area.bottom) return true;
      return !intersectParts(box, cover).length;
    });
    if (clear) return flatFaceTransform(project, [...origin, piece.height]);
  }
  return null;
}

// One polygon per region of the union, which never has holes: a cross of two rectangles stays simply connected.
function outerRings(polygons) {
  return unionParts(polygons).map((rings) => {
    if (rings.length !== 1) throw new Error("A cross shadow should have no holes");
    return rings[0];
  });
}

export function layoutPinwheelCross({ pillars, axis }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const view = crossProjection(), { project } = view;
  const scored = axis !== undefined, half = CROSS.seam / 2;
  const heightOf = (value) => (scored ? roundCoordinate(CROSS.fullHeight * valuePosition(value, 0, axis.maximum)) : CROSS.schematicHeight);
  const seamed = frontPiece(half);

  const pieces = pillars.map((pillar, index) => {
    const turns = (index + 1) % 4, height = heightOf(pillar.value);
    const outline = seamed.outline.map((point) => turn(point, turns));
    return {
      index, height, outline, anchor: ANCHORS[turns],
      numberRect: turnRect(seamed.numberRect, turns), faces: solidFaces(view, outline, height), ...boxOf(outline, height),
    };
  });
  const postHeight = scored ? CROSS.fullHeight : CROSS.schematicHeight, postSide = CROSS.offset - half;
  const postOutline = rectPolygon([[-postSide, -postSide], [postSide, postSide]]);
  const post = { index: null, height: postHeight, outline: postOutline, faces: solidFaces(view, postOutline, postHeight), ...boxOf(postOutline, postHeight) };
  const painted = isometricPaintOrder([...pieces, post]);
  const facesOf = (solid) => [solid.faces.top, ...solid.faces.sides.map((side) => side.points)];

  const number = (index) => wrapLines(String(index + 1).padStart(2, "0"), { style: TYPE_SCALE.display, maxWidth: CROSS.reach, measureText });
  painted.forEach((solid, position) => {
    if (solid.index === null) return;
    solid.number = number(solid.index);
    solid.numberTransform = placeNumber(project, solid, solid.number, painted.slice(position + 1).flatMap(facesOf));
  });

  const { arm, reach } = CROSS;
  const contact = outerRings([[[-reach, -arm], [reach, -arm], [reach, arm], [-reach, arm]], [[-arm, -reach], [arm, -reach], [arm, reach], [-arm, reach]]]
    .map((bar) => contactShadow(project, bar, 0, CROSS.contactSpread)));

  const cross = boundsOf(painted.flatMap(facesOf).flat());
  const badgeSize = BADGE_SIZES[LABEL.badge].badgeSize;
  const format = scored && amountFormatter([...pillars.map((pillar) => pillar.value), axis.maximum], undefined, localize.language);

  const labels = pieces.map((piece) => {
    const pillar = pillars[piece.index], left = piece.anchor.side === "left";
    const [anchorX, anchorY] = project(piece.anchor.at(piece.height, half));
    const elbow = {
      side: [left ? cross.left - LABEL.stub : cross.right + LABEL.stub, anchorY],
      up: [anchorX, cross.top - LABEL.stub],
      down: [anchorX, cross.bottom + LABEL.stub],
    }[piece.anchor.step];
    const pill = scored && measurePill(format(pillar.value), { size: "sm", measureText });
    const pillReserve = pill ? pill.width + LABEL.pillGap : 0;
    const titleWidth = Math.max(LABEL.text / 2, LABEL.text - pillReserve);
    const title = wrapLines(pillar.title, { style: style.title, maxWidth: titleWidth, wordCap: Infinity, measureText });
    const description = wrapLines(pillar.description, { style: TYPE_SCALE.small, maxWidth: LABEL.text, wordCap: Infinity, measureText });
    const headHeight = Math.max(title.height, pill ? pill.height : 0);
    const textHeight = headHeight + LABEL.titleGap + description.height, height = Math.max(badgeSize, textHeight);
    const center = { side: anchorY, up: elbow[1] + height / 2, down: elbow[1] - height / 2 }[piece.anchor.step];
    return { piece, pillar, left, anchor: [anchorX, anchorY], elbow, pill, pillReserve, title, description, headHeight, textHeight, height, center };
  });
  ["left", "right"].forEach((side) => {
    const column = labels.filter((label) => label.piece.anchor.side === side);
    spreadLabels(column, { top: -Infinity, gap: LABEL.gap }).forEach((top, index) => { column[index].top = top; });
  });

  const placed = labels.map((label) => {
    const { left, top, height, pill, pillReserve, title, description, textHeight } = label, out = left ? -1 : 1;
    const y = roundCoordinate(top + height / 2), edge = left ? cross.left - LABEL.gutter : cross.right + LABEL.gutter;
    const badgeX = left ? edge - badgeSize : edge, textX = left ? badgeX - LABEL.textGap : badgeX + badgeSize + LABEL.textGap;
    const textY = y - textHeight / 2, textWidth = Math.max(pillReserve + title.width, description.width);
    const leader = [label.anchor, label.elbow, [edge - out * LABEL.reach, y], [edge, y]].map((point) => point.map(roundCoordinate));
    return {
      ...label, leader, textAnchor: left ? "end" : "start",
      badgeX: roundCoordinate(badgeX), badgeY: roundCoordinate(y - badgeSize / 2),
      textX: roundCoordinate(textX), titleX: roundCoordinate(textX + out * pillReserve), textY: roundCoordinate(textY),
      titleY: roundCoordinate(textY + (label.headHeight - title.height) / 2), descriptionY: roundCoordinate(textY + label.headHeight + LABEL.titleGap),
      ...(pill && { pillX: roundCoordinate(left ? textX - pill.width : textX), pillY: roundCoordinate(textY + (style.title.lineSpacing - pill.height) / 2) }),
      box: { left: left ? textX - textWidth : badgeX, right: left ? badgeX + badgeSize : textX + textWidth, top, bottom: top + height },
    };
  });

  const shadows = contact.flat();
  const ground = boundsOf([...painted.flatMap(facesOf).flat(), ...shadows]);
  const noteText = scored ? localize("Heights to scale: {0}, 0 to {1}. The center post marks {2}.", [axis.label, format(axis.maximum), format(axis.maximum)]) : localize("Piece sizes are schematic");
  const note = wrapLines(noteText, { style: TYPE_SCALE.small, maxWidth: cross.right - cross.left, wordCap: Infinity, measureText });
  const noteX = roundCoordinate((cross.left + cross.right) / 2);
  const noteY = roundCoordinate(Math.max(ground.bottom, ...placed.map((label) => label.elbow[1])) + NOTE.gap);
  const leaderPoints = placed.flatMap((label) => label.leader);
  const extent = {
    left: Math.min(ground.left, noteX - note.width / 2, ...placed.map(({ box }) => box.left), ...leaderPoints.map(([x]) => x)),
    right: Math.max(ground.right, noteX + note.width / 2, ...placed.map(({ box }) => box.right), ...leaderPoints.map(([x]) => x)),
    top: Math.min(ground.top, ...placed.map(({ box }) => box.top), ...leaderPoints.map(([, y]) => y)),
    bottom: Math.max(noteY + note.height, ...placed.map(({ box }) => box.bottom), ...leaderPoints.map(([, y]) => y)),
  };
  return {
    width: evenCeil(extent.right - extent.left + padding * 2), height: evenCeil(extent.bottom - extent.top + padding * 2),
    shiftX: roundCoordinate(padding - extent.left), shiftY: roundCoordinate(padding - extent.top),
    painted, labels: placed, contact, note, noteX, noteY,
  };
}

// A piece's number in the strongest ink its top face's colors allow.
function FaceNumber(props) {
  return <TextLines {...props} anchor="middle" textColor={useTheme().colors.strong} />;
}

export function PinwheelCrossBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const fills = seriesColors(layout.labels.length, { palette: options.palette || colors.palette, theme });
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} />
    <g transform={`translate(${layout.shiftX} ${layout.shiftY})`}>
      {layout.contact.map((points, index) => <SolidShadow key={`contact-${index}`} kind="contact" points={points} />)}
      {layout.painted.map((solid) => (
        <StyleSolid key={solid.index ?? "post"} faces={solid.faces} color={solid.index === null ? colors.edge : fills[solid.index]} treatment={paint} labels={solid.numberTransform ? {
          top: <g transform={solid.numberTransform}><FaceNumber textLines={solid.number} x={roundCoordinate(solid.number.width / 2)} y={0} /></g>,
        } : {}} />
      ))}
      {layout.labels.map((label) => {
        const index = label.piece.index;
        return <g key={index}>
          {label.leader.slice(1).map((point, segment) => {
            const [x1, y1] = label.leader[segment], [x2, y2] = point;
            return x1 === x2 && y1 === y2 ? null : <Connector key={segment} x1={x1} y1={y1} x2={x2} y2={y2} route="straight" lineWidth={1} cap="round" color={colors.muted} />;
          })}
          <Marker x={label.leader[0][0]} y={label.leader[0][1]} size="sm" color={fills[index]} />
          <Badge icon={label.pillar.icon} size={LABEL.badge} x={label.badgeX} y={label.badgeY} radius="full" color={fills[index]} variant="solid" />
          {label.pill && <Pill pill={label.pill} x={label.pillX} y={label.pillY} color={fills[index]} variant="tint" />}
          <TextLines textLines={label.title} x={label.titleX} y={label.titleY} anchor={label.textAnchor} textColor={colors.strong} />
          <TextLines textLines={label.description} x={label.textX} y={label.descriptionY} anchor={label.textAnchor} textColor={colors.muted} />
        </g>;
      })}
      <TextLines textLines={layout.note} x={layout.noteX} y={layout.noteY} anchor="middle" textColor={colors.muted} />
    </g>
  </g>;
}

import React from "react";
import {
  BADGE_SIZES, Badge, Callout, MARKER_SIZES, SolidShadow, StyleSolid, Surface, TYPE_SCALE, TextLines, boxesOverlap, castShadow, contactShadow, evenCeil,
  flatFaceTransform, floorCirclePoint, isometricProjection, measureCallout, mixHex, prismFaceFills, prismFaces, ringSectorFaces,
  roundCoordinate, seriesColors, styleGeometry, styleText, textOn, uprightFaceTransform, useTheme, wordFitWidth, wrapLines,
} from "svgdiagram-ai/kit";

// One grid unit spans one page pixel across and one up, in true isometric.
const VIEW = Object.freeze({ unitX: 1, unitZ: 1 });
// The key lies along v, its bow ring centred at v = 0 and its blade running toward +v (down and left on the page). Each
// tooth is toothLength long and width wide; the tooth at the tip stands firstHeight tall and every next one rise taller,
// and the bow stands one rise above the last tooth, so the goal is the top of the staircase. The bow is one ring sector
// turning bowTurn degrees from the back, so its top and walls are single faces with no seam. The tip keeps tipPoint of
// the width at its point and bevels tipBevel of the width back along each side. The last tooth meets the bow along its
// outer circle, sampled arcSteps times; the bow's floor outline takes rimSteps points. Contact shadows spread
// contactSpread units; tooth colors mix pastel toward the surface.
const KEY = Object.freeze({
  width: 88, toothLength: 96, firstHeight: 40, rise: 32, bowOuter: 86, bowInner: 34, tipPoint: 0.4, tipBevel: 0.24, arcSteps: 12, rimSteps: 48, bowTurn: 359.99, contactSpread: 6, pastel: 0.06,
});
// Each tooth's icon lies flat on its top; a top-side leader lands anchorInset of the width in from the tooth's far edge.
const FACE = Object.freeze({ badge: "lg", anchorInset: 0.14 });
// Step notes alternate above and below the blade, starting above at the tip: each sits lead pixels across from its
// anchor, at least rise above or below it and clearance clear of the key; notes stay gap apart.
const NOTE = Object.freeze({ width: 160, lead: 26, rise: 22, clearance: 14, gap: 14 });
// The bow's leader lands on the middle of its top band at this floor angle; its label sits lead past the bow, rise up.
const GOAL = Object.freeze({ angle: 75, lead: 30, rise: 26 });

// The highest (above) or lowest (below) page y the polygons reach over the page span [left, right].
function spanEdge(polygons, left, right, above) {
  const ys = polygons.flatMap((polygon) => polygon.flatMap((start, index) => {
    const end = polygon[(index + 1) % polygon.length];
    const [x0, x1] = start[0] <= end[0] ? [start, end] : [end, start];
    if (x1[0] < left || x0[0] > right) return [];
    const at = (x) => (x1[0] === x0[0] ? [x0[1], x1[1]] : [x0[1] + (x1[1] - x0[1]) * (x - x0[0]) / (x1[0] - x0[0])]);
    return [...at(Math.max(left, x0[0])), ...at(Math.min(right, x1[0]))];
  }));
  return above ? Math.min(...ys) : Math.max(...ys);
}

function toothFootprint(index, count, front, toothLength) {
  const { width, bowOuter, tipPoint, tipBevel, arcSteps } = KEY, back = front - toothLength;
  if (index === 0) {
    const bevel = width * tipBevel, point = (width * tipPoint) / 2;
    return [[0, back], [width, back], [width, front - bevel], [width / 2 + point, front], [width / 2 - point, front], [0, front - bevel]];
  }
  if (index === count - 1) {
    const arc = Array.from({ length: arcSteps + 1 }, (_, step) => {
      const u = width - (width * step) / arcSteps;
      return [u, Math.sqrt(bowOuter ** 2 - (u - width / 2) ** 2)];
    });
    return [...arc, [0, front], [width, front]];
  }
  return [[0, back], [width, back], [width, front], [0, front]];
}

export function layoutKeyTeeth({ goal, steps }, measureText, options) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const { width, rise, bowOuter, bowInner } = KEY, count = steps.length;
  const measureNote = ({ title, description }) => {
    const wordWidth = (value, part) => wordFitWidth(value, style[part], { maxWidth: NOTE.width, wordCap: Infinity, measureText });
    const wordCap = Math.max(wordWidth(title, "title"), description ? wordWidth(description, "description") : 0);
    return measureCallout({ title, description }, { maxWidth: NOTE.width, wordCap, measureText, style });
  };
  const callouts = steps.map(measureNote);
  const sameSideReach = Math.max(...callouts.slice(2).map((callout, index) => (callout.width + callouts[index].width) / 2 + NOTE.gap));
  const toothLength = Math.max(KEY.toothLength, Math.ceil(sameSideReach / (2 * VIEW.unitX)));
  const project = isometricProjection({ x: 0, y: 0, ...VIEW });
  const heightOf = (index) => KEY.firstHeight + index * rise, bowHeight = heightOf(count);
  const bowCenter = [width / 2, 0];

  const bow = ringSectorFaces(project, [...bowCenter, 0], bowInner, bowOuter, 0, KEY.bowTurn, bowHeight);

  const teeth = steps.map((step, index) => {
    const front = bowOuter + (count - index) * toothLength, back = front - toothLength, middle = (front + back) / 2, height = heightOf(index);
    const riserBottom = index ? heightOf(index - 1) : 0;
    const [riserLeft, riserRight] = index ? [0, width] : [width / 2 - (width * KEY.tipPoint) / 2, width / 2 + (width * KEY.tipPoint) / 2];
    const above = index % 2 === 0;
    const anchor = above ? project([width * FACE.anchorInset, middle, height]) : project([width, middle, height / 2]);
    return {
      index, step, height, above, anchor,
      faces: prismFaces(project, toothFootprint(index, count, front, toothLength), 0, height),
      iconTransform: flatFaceTransform(project, [width / 2, middle, height], [0, -1], [1, 0]),
      riserTransform: uprightFaceTransform(project, [riserLeft, front, height], [1, 0]),
      riserWidth: riserRight - riserLeft, riserHeight: height - riserBottom,
      number: wrapLines(String(index + 1), { style: TYPE_SCALE.title, maxWidth: riserRight - riserLeft, measureText }),
      callout: callouts[index],
    };
  });

  const facePolygons = (faces) => [faces.top, ...faces.sides.map((side) => side.points)];
  const bowPolygons = facePolygons(bow), solidPolygons = [...bowPolygons, ...teeth.flatMap((tooth) => facePolygons(tooth.faces))];
  const notes = teeth.map((tooth) => {
    const { callout, anchor: [anchorX, anchorY] } = tooth;
    if (tooth.above) {
      const x = roundCoordinate(anchorX - NOTE.lead), bottom = Math.min(spanEdge(solidPolygons, x - callout.width, x, true) - NOTE.clearance, anchorY - NOTE.rise);
      return { x, y: roundCoordinate(bottom - callout.height), side: "left", box: { left: x - callout.width, right: x, top: bottom - callout.height, bottom } };
    }
    const x = roundCoordinate(anchorX + NOTE.lead), top = Math.max(spanEdge(solidPolygons, x, x + callout.width, false) + NOTE.clearance, anchorY + NOTE.rise);
    return { x, y: roundCoordinate(top), side: "right", box: { left: x, right: x + callout.width, top, bottom: top + callout.height } };
  });

  const goalCallout = measureNote({ title: goal });
  const goalAnchor = project([...floorCirclePoint(bowCenter, (bowInner + bowOuter) / 2, GOAL.angle), bowHeight]);
  const bowRight = Math.max(...bowPolygons.flat().map(([x]) => x));
  const goalX = roundCoordinate(Math.max(bowRight, goalAnchor[0]) + GOAL.lead), goalY = roundCoordinate(goalAnchor[1] - GOAL.rise - goalCallout.lineY);
  const goalNote = { x: goalX, y: goalY, box: { left: goalX, right: goalX + goalCallout.width, top: goalY, bottom: goalY + goalCallout.height } };

  const boxes = [...notes.map((note) => note.box), goalNote.box];
  boxes.forEach((box, index) => boxes.slice(index + 1).forEach((other) => {
    if (boxesOverlap(box, other, NOTE.gap)) throw new Error("Key tooth notes overlap; the note spacing no longer clears the tooth pitch");
  }));

  const bowFootprint = Array.from({ length: KEY.rimSteps }, (_, step) => floorCirclePoint(bowCenter, bowOuter, (360 * step) / KEY.rimSteps));
  const bladeFootprint = [[0, bowOuter * 0.8], [width, bowOuter * 0.8], [width, bowOuter + count * toothLength], [0, bowOuter + count * toothLength]];
  const shadows = {
    cast: castShadow(project, bowFootprint, 0, bowHeight),
    contact: [contactShadow(project, bowFootprint, 0, KEY.contactSpread), contactShadow(project, bladeFootprint, 0, KEY.contactSpread)],
  };

  const reach = MARKER_SIZES.sm.discRadius + MARKER_SIZES.sm.ringWidth;
  const points = [
    ...solidPolygons.flat(), ...shadows.cast, ...shadows.contact.flat(),
    ...boxes.flatMap((box) => [[box.left, box.top], [box.right, box.bottom]]),
    ...[...teeth.map((tooth) => tooth.anchor), goalAnchor].flatMap(([x, y]) => [[x - reach, y - reach], [x + reach, y + reach]]),
  ];
  const minX = Math.min(...points.map(([x]) => x)), minY = Math.min(...points.map(([, y]) => y));
  const maxX = Math.max(...points.map(([x]) => x)), maxY = Math.max(...points.map(([, y]) => y));
  return {
    width: evenCeil(maxX - minX + padding * 2), height: evenCeil(maxY - minY + padding * 2),
    offset: [roundCoordinate(padding - minX), roundCoordinate(padding - minY)],
    bow, teeth, notes, shadows, goal: { ...goalNote, callout: goalCallout, anchor: goalAnchor },
  };
}

export function KeyTeethBody({ layout, options }) {
  const theme = useTheme();
  const { colors } = theme;
  const fills = seriesColors(layout.teeth.length + 1, { palette: options.palette || colors.palette, theme }).map((color) => mixHex(color, colors.surface, KEY.pastel));
  const bowFill = fills[layout.teeth.length];
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const badgeSize = BADGE_SIZES[FACE.badge].badgeSize;
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} />
    <g transform={`translate(${layout.offset[0]} ${layout.offset[1]})`}>
      <SolidShadow kind="cast" points={layout.shadows.cast} />
      {layout.shadows.contact.map((points, index) => <SolidShadow key={index} kind="contact" points={points} />)}
      <StyleSolid faces={layout.bow} color={bowFill} treatment={paint} />
      {[...layout.teeth].reverse().map((tooth) => {
        const fill = fills[tooth.index];
        return <g key={tooth.index}>
          <StyleSolid faces={tooth.faces} color={fill} treatment={paint} />
          <g transform={tooth.iconTransform}>
            <Badge icon={tooth.step.icon} size={FACE.badge} x={-badgeSize / 2} y={-badgeSize / 2} radius="full" color={fill} variant="tint" />
          </g>
          <g transform={tooth.riserTransform}>
            <TextLines textLines={tooth.number} x={roundCoordinate(tooth.riserWidth / 2)} y={roundCoordinate((tooth.riserHeight - tooth.number.height) / 2)} anchor="middle" textColor={textOn(fill)} />
          </g>
        </g>;
      })}
      {layout.teeth.map((tooth) => {
        const note = layout.notes[tooth.index], faceFills = prismFaceFills(fills[tooth.index], theme);
        return <Callout key={tooth.index} callout={tooth.callout} x={note.x} y={note.y} side={note.side} anchorX={tooth.anchor[0]} anchorY={tooth.anchor[1]}
          marker={{ size: "sm", backdrop: tooth.above ? faceFills.top : faceFills.right }} color={fills[tooth.index]} />;
      })}
      <Callout callout={layout.goal.callout} x={layout.goal.x} y={layout.goal.y} side="right" anchorX={layout.goal.anchor[0]} anchorY={layout.goal.anchor[1]}
        marker={{ size: "sm", backdrop: prismFaceFills(bowFill, theme).top }} color={bowFill} />
    </g>
  </g>;
}

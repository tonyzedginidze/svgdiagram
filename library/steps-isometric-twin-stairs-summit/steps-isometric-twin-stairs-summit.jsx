import React from "react";
import {
  Connector, SolidShadow, StyleSolid, Surface, TYPE_SCALE, TextLines, accentShade, boxFaces, contactShadow, evenCeil, isometricPaintOrder, isometricProjection, mixHex,
  prismFaceFills, roundCoordinate, seriesColors, spreadLabels, styleGeometry, styleText, textOn, unionParts, uprightFaceTransform, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

const VIEW = Object.freeze({ unitX: Math.sqrt(3) / 2, unitZ: 1 });
// Both flights are width across; every step is run deep along its climb, and the shortest rise (the flight with more
// steps) is at least rise tall. The summit block is width square and one rise of each flight above its top step.
// Faces are pastel mixed this far toward the card surface, and the contact band reaches shadowSpread past the footprint.
const STAIR = Object.freeze({ width: 112, run: 50, rise: 36, pastel: 0.3, shadowSpread: 8 });
// Step labels stand gap px beyond the stair's widest point, wrapped to text px and spread at least spread apart; a dot
// marks the riser edge each leader leaves from. The goal stands goalGap above the summit's back corner. A track name
// stays on one line along its side wall, at most name px.
const LABEL = Object.freeze({ name: 320, gap: 32, text: 176, titleGap: 2, spread: 12, dot: 2.5, goalGap: 26, goalText: 240, goalLeader: 6 });
// Left-flight steps are labelled on the left (-1), right-flight steps on the right (+1).
const SIDES = Object.freeze({ left: -1, right: 1 });

// Each flight's blocks from its lowest (front) step to its highest, beside the summit: the left flight climbs toward -v,
// the right toward -u, both standing on the floor, each step one equal share of the summit's height taller than the last.
function flightBlocks(side, count, run, summit) {
  const { width } = STAIR, rise = summit / (count + 1);
  return Array.from({ length: count }, (_, index) => {
    const offset = width + (count - 1 - index) * run, height = (index + 1) * rise;
    const front = offset + run;
    return side === "left"
      ? { side, index, rise, at: [0, offset, 0], size: [width, run, height], riser: [0, front, height], riserDirection: [1, 0], edge: [0, front, height - rise / 2] }
      : { side, index, rise, at: [offset, 0, 0], size: [run, width, height], riser: [front, width, height], riserDirection: [0, -1], edge: [front, 0, height - rise / 2] };
  });
}

const corners = ({ at: [u, v, z], size: [du, dv, dz] }) => [0, du].flatMap((su) => [0, dv].flatMap((sv) => [0, dz].map((sz) => [u + su, v + sv, z + sz])));

function measureTexts(parameters, measureText, options) {
  const style = styleText(options);
  const step = (item) => {
    const title = wrapLines(item.title, { style: style.title, maxWidth: LABEL.text, wordCap: Infinity, measureText });
    const description = wrapLines(item.description, { style: TYPE_SCALE.small, maxWidth: LABEL.text, wordCap: Infinity, measureText });
    return { title, description, height: title.height + LABEL.titleGap + description.height, width: Math.ceil(Math.max(title.width, description.width)) };
  };
  return Object.fromEntries(Object.keys(SIDES).map((side) => {
    const track = parameters[side];
    return [side, {
      name: wrapLines(track.name, { style: style.title, maxWidth: LABEL.name, maxLines: 1, measureText }),
      steps: track.steps.map(step),
      numbers: track.steps.map((item, index) => wrapLines(String(index + 1), { style: style.title, maxWidth: STAIR.width, measureText })),
    }];
  }).concat([["goal", wrapLines(parameters.goal, { style: style.title, maxWidth: LABEL.goalText, wordCap: Infinity, measureText })]]));
}

export function layoutTwinStairs(parameters, measureText, options) {
  const { padding } = styleGeometry(options), texts = measureTexts(parameters, measureText, options);
  const counts = { left: parameters.left.steps.length, right: parameters.right.steps.length };
  // The run holds each track's name along the lowest band of its side wall; the shortest rise holds a riser number and
  // a name, each with padding above and below.
  const run = evenCeil(Math.max(STAIR.run, ...Object.keys(SIDES).map((side) => (texts[side].name.width + padding * 2) / (counts[side] * VIEW.unitX))));
  const rise = evenCeil(Math.max(STAIR.rise, ...Object.keys(SIDES).flatMap((side) => [texts[side].name.height, ...texts[side].numbers.map((number) => number.height)]).map((height) => height + padding * 2)));
  const summitHeight = rise * (Math.max(counts.left, counts.right) + 1), { width } = STAIR;
  const summit = { side: "summit", at: [0, 0, 0], size: [width, width, summitHeight] };
  const flights = { left: flightBlocks("left", counts.left, run, summitHeight), right: flightBlocks("right", counts.right, run, summitHeight) };
  const blocks = [summit, ...flights.left, ...flights.right];
  const footprints = [
    [[0, 0], [width, 0], [width, width + counts.left * run], [0, width + counts.left * run]],
    [[width, 0], [width + counts.right * run, 0], [width + counts.right * run, width], [width, width]],
  ];

  function place(originX, originY) {
    const project = isometricProjection({ x: originX, y: originY, ...VIEW });
    const stair = blocks.flatMap(corners).map(project);
    const stairLeft = Math.min(...stair.map(([x]) => x)), stairRight = Math.max(...stair.map(([x]) => x));
    const [[outline]] = unionParts(footprints.map((footprint) => contactShadow(project, footprint, 0, STAIR.shadowSpread)));
    const shadow = outline.map(([x, y]) => [roundCoordinate(x), roundCoordinate(y)]);
    const solids = isometricPaintOrder(blocks).map((block) => {
      const solid = { key: block.side === "summit" ? "summit" : `${block.side}-${block.index}`, side: block.side, faces: boxFaces(project, block.at, block.size) };
      if (block.side === "summit") return solid;
      const number = texts[block.side].numbers[block.index];
      return {
        ...solid, number, riserFace: block.side,
        numberTransform: uprightFaceTransform(project, block.riser, block.riserDirection),
        numberX: roundCoordinate((width * VIEW.unitX) / 2), numberY: roundCoordinate((block.rise - number.height) / 2),
      };
    });
    const walls = Object.keys(SIDES).map((side) => {
      const name = texts[side].name, sideRise = summitHeight / (counts[side] + 1), length = counts[side] * run * VIEW.unitX;
      const start = side === "left" ? [width, width + counts.left * run, sideRise] : [width, width, sideRise];
      return { side, name, transform: uprightFaceTransform(project, start, side === "left" ? [0, -1] : [1, 0]), x: roundCoordinate((length - name.width) / 2), y: roundCoordinate((sideRise - name.height) / 2) };
    });
    const labels = Object.entries(SIDES).flatMap(([side, direction]) => {
      const anchors = flights[side].map((block) => project(block.edge));
      const tops = spreadLabels(anchors.map(([, y], index) => ({ center: y, height: texts[side].steps[index].height })), { top: -Infinity, gap: LABEL.spread });
      const edge = direction < 0 ? stairLeft - LABEL.gap : stairRight + LABEL.gap;
      return flights[side].map((block, index) => {
        const text = texts[side].steps[index], top = tops[index];
        return {
          key: `${side}-${index}`, side, text, anchor: direction < 0 ? "end" : "start", textX: roundCoordinate(edge), titleY: roundCoordinate(top),
          box: direction < 0 ? [edge - text.width, top, edge, top + text.height] : [edge, top, edge + text.width, top + text.height],
          leader: { from: anchors[index], to: [roundCoordinate(edge - (direction * LABEL.gap) / 4), roundCoordinate(top + text.title.height / 2)] },
        };
      });
    });
    const [peakX, peakY] = project([0, 0, summitHeight]), goalText = texts.goal, goalTop = peakY - LABEL.goalGap - goalText.height;
    const goal = {
      text: goalText, x: peakX, y: roundCoordinate(goalTop),
      box: [peakX - goalText.width / 2, goalTop, peakX + goalText.width / 2, goalTop + goalText.height],
      leader: { from: [peakX, roundCoordinate(goalTop + goalText.height + LABEL.goalLeader)], to: project([width / 2, width / 2, summitHeight]) },
    };
    const extent = [...stair, ...shadow, ...[...labels, goal].flatMap(({ box: [left, top, right, bottom] }) => [[left, top], [right, bottom]])];
    return { solids, walls, labels, goal, shadow, extent };
  }

  const draft = place(0, 0).extent;
  const minX = Math.min(...draft.map(([x]) => x)), minY = Math.min(...draft.map(([, y]) => y));
  const placed = place(padding - minX, padding - minY);
  return {
    ...placed,
    width: evenCeil(Math.max(...placed.extent.map(([x]) => x)) + padding),
    height: evenCeil(Math.max(...placed.extent.map(([, y]) => y)) + padding),
  };
}

// A riser's step number in the strongest ink its face's card theme gives.
function RiserNumber(props) {
  return <TextLines {...props} anchor="middle" textColor={useTheme().colors.strong} />;
}

export function TwinStairsBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const [left, right, summit] = seriesColors(3, { palette: options.palette || colors.palette, theme });
  const tones = { left, right, summit };
  const fills = Object.fromEntries(Object.entries(tones).map(([side, tone]) => [side, mixHex(tone, colors.surface, STAIR.pastel)]));
  // The left flight's side wall faces +u (the shaded face), the right flight's faces +v (the base face).
  const wallInk = { left: textOn(prismFaceFills(fills.left, theme).right), right: textOn(prismFaceFills(fills.right, theme).left) };
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} />
    <SolidShadow kind="contact" points={layout.shadow} />
    {layout.solids.map((solid) => (
      <StyleSolid
        key={solid.key}
        faces={solid.faces}
        color={fills[solid.side]}
        treatment={paint}
        labels={solid.number ? { [solid.riserFace]: <g transform={solid.numberTransform}><RiserNumber textLines={solid.number} x={solid.numberX} y={solid.numberY} /></g> } : {}}
      />
    ))}
    {layout.walls.map((wall) => <g key={wall.side} transform={wall.transform}>
      <TextLines textLines={wall.name} x={wall.x} y={wall.y} textColor={wallInk[wall.side]} />
    </g>)}
    {[...layout.labels, layout.goal].map((label, index) => <g key={index}>
      <Connector x1={label.leader.from[0]} y1={label.leader.from[1]} x2={label.leader.to[0]} y2={label.leader.to[1]} color={colors.muted} lineWidth={1} />
      <circle cx={label.side ? label.leader.from[0] : label.leader.to[0]} cy={label.side ? label.leader.from[1] : label.leader.to[1]} r={LABEL.dot} fill={colors.muted} />
    </g>)}
    {layout.labels.map((label) => <g key={label.key}>
      <TextLines textLines={label.text.title} x={label.textX} y={label.titleY} anchor={label.anchor} textColor={accentShade(tones[label.side], theme)} />
      <TextLines textLines={label.text.description} x={label.textX} y={label.titleY + label.text.title.height + LABEL.titleGap} anchor={label.anchor} textColor={colors.muted} />
    </g>)}
    <TextLines textLines={layout.goal.text} x={layout.goal.x} y={layout.goal.y} anchor="middle" textColor={accentShade(tones.summit, theme)} />
  </g>;
}

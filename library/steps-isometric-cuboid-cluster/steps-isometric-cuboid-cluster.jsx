import React from "react";
import {
  Connector, Marker, Pill, SolidShadow, StyleSolid, TYPE_SCALE, TextLines, boxFaces, contactShadow, evenCeil, flatFaceTransform, intersectParts,
  isometricPaintOrder, isometricProjection, markerExtent, measurePill, mixHex, prismFaceFills, rampColors, roundCoordinate, seriesColors, spreadLabels,
  styleGeometry, styleText, textOn, unionParts, useTheme, visibleParts, wrapLines,
} from "svgdiagram-ai/kit";

// True isometric 30-degree projection: u runs right-down, v left-down, z straight up.
const VIEW = Object.freeze({ unitX: Math.sqrt(3) / 2, unitZ: 1 });
// The shared grid: every cuboid is one cell square (side) and one course high (course). Two courses project exactly one
// cell's depth, so a step two or more courses tall hides the foot of the step two cells behind it. Only the steps whose
// foot meets visible floor (grounded, the first three) cast the contact shadow, each cell grown by shadowSpread; a band
// around a hidden foot would only peek out beside the ridge.
const GRID = Object.freeze({ side: 88, course: 44, grounded: 3, shadowSpread: 7 });
// How far the step colors fade toward the card surface at the first step (one accent ramp), how far a palette color
// softens, how quiet the neutral supporting blocks are, and how much room the flat step number leaves on its top face.
const TONE = Object.freeze({ faintest: 0.46, pastel: 0.06, supportMix: 0.35, numberInset: 16 });
// Where a leader lands on a step's outer side face, as a fraction of the face's width in from its outer edge; probe is
// the half width of the strip a leader is checked with, and sliver the largest overlap (square pixels) that only touches.
const ANCHOR = Object.freeze({ inset: 0.3, probe: 1, sliver: 0.5 });
// Label column typography, leader geometry and spacing.
const LABEL = Object.freeze({
  text: 208, wordCap: 244, leader: 28, pillGap: 8, titleGap: 3, spread: 14, lane: 8,
  markerSize: "sm", markerKind: "ring", pillSize: "sm", pillRadius: 5, elbowRadius: 6, lineWidth: 1.5,
});

const stepNumber = (index) => String(index + 1).padStart(2, "0");

// Even steps (01, 03, 05) stand in the right column of the ridge and label to the right, odd steps in the left.
const stepSide = (index) => (index % 2 ? -1 : 1);

// The deterministic ridge: step 1 at the front corner; each next step one cell farther back, alternately back-left (-u)
// and back-right (-v), so it shares a full side with the step before and the steps wind upward in two page columns.
// Step k stands on k neutral blocks, one course above the step before, and every cell in front of it is lower, so each
// step's top and its outer side face stay in full view.
function ridgeCells(count) {
  const depth = Math.ceil((count - 1) / 2) + 1, across = Math.floor((count - 1) / 2) + 1;
  return Array.from({ length: count }, (_, index) => ({
    u: (depth - 1 - Math.ceil(index / 2)) * GRID.side,
    v: (across - 1 - Math.floor(index / 2)) * GRID.side,
  }));
}

function ridgeBlocks(cells) {
  const { side, course } = GRID;
  return cells.flatMap((cell, index) => [
    ...Array.from({ length: index }, (_, level) => ({ key: `support-${index}-${level}`, index, kind: "support", at: [cell.u, cell.v, level * course], size: [side, side, course] })),
    { key: `step-${index}`, index, kind: "step", at: [cell.u, cell.v, index * course], size: [side, side, course] },
  ]);
}

const boxCorners = ({ at: [u, v, z], size: [du, dv, dz] }) =>
  [0, du].flatMap((su) => [0, dv].flatMap((sv) => [0, dz].map((sz) => [u + su, v + sv, z + sz])));

// Where a step's leader lands, at mid-course on its outer side: the left (+v) face measured from its left edge, or the
// right (+u) face measured from its right edge.
function stepLanding(cell, index) {
  const z = index * GRID.course + GRID.course / 2, inset = ANCHOR.inset * GRID.side;
  return stepSide(index) < 0 ? [cell.u + inset, cell.v + GRID.side, z] : [cell.u + GRID.side, cell.v + inset, z];
}

const ringArea = (ring) => Math.abs(ring.reduce((sum, [x, y], index) => {
  const [nextX, nextY] = ring[(index + 1) % ring.length];
  return sum + x * nextY - nextX * y;
}, 0)) / 2;

// Whether a level leader shows over any solid other than the step it lands on, counting only what a viewer sees of each:
// a solid's faces minus every nearer solid (solids come in paint order) and minus the landing step.
function leaderCrosses([x, y], edgeX, solids, ownKey) {
  const [left, right] = x < edgeX ? [x, edgeX] : [edgeX, x];
  const strip = [[left, y - ANCHOR.probe], [right, y - ANCHOR.probe], [right, y + ANCHOR.probe], [left, y + ANCHOR.probe]];
  const own = solids.find((solid) => solid.key === ownKey);
  return solids.some((solid, order) => solid !== own && Object.values(solid.faces).some((face) => {
    const covers = [...solids.slice(order + 1), own].flatMap((nearer) => Object.values(nearer.faces));
    return intersectParts(strip, face).some(([ring]) => visibleParts(ring, covers).some(([part]) => ringArea(part) > ANCHOR.sliver));
  }));
}

export function layoutCuboidRidge({ steps }, measureText, options) {
  const { padding, gap, spacing, textScale } = styleGeometry(options);
  const style = styleText(options);
  const scale = Math.max(1, textScale);
  const maxWidth = Math.round(LABEL.text * scale);
  const wordCap = Math.round(LABEL.wordCap * scale);
  const leaderGap = LABEL.leader + gap;
  const labelSpread = LABEL.spread + spacing * 4;
  const markerReach = markerExtent(LABEL.markerSize, LABEL.markerKind);

  const items = steps.map((step, index) => {
    const code = stepNumber(index);
    const title = wrapLines(step.title, { style: style.title, maxWidth, wordCap, measureText });
    const description = wrapLines(step.description, { style: TYPE_SCALE.small, maxWidth, wordCap, measureText });
    const pill = measurePill(code, { size: LABEL.pillSize, radius: LABEL.pillRadius, measureText });
    const number = wrapLines(code, { style: TYPE_SCALE.display, maxWidth: GRID.side, measureText });
    if (number.width > GRID.side - 2 * TONE.numberInset || number.height > GRID.side - 2 * TONE.numberInset) {
      throw new RangeError(`Step number ${code} does not fit flat on its ${GRID.side}-unit top face`);
    }
    const textWidth = Math.ceil(Math.max(title.width, description.width));
    const height = title.height + LABEL.titleGap + description.height;
    return { index, side: stepSide(index), code, title, description, pill, number, textWidth, height };
  });
  const pillColumn = Math.max(...items.map((item) => item.pill.width));
  const columnWidth = (side) => pillColumn + LABEL.pillGap + Math.max(...items.filter((item) => item.side === side).map((item) => item.textWidth)) + leaderGap;

  const cells = ridgeCells(steps.length);
  const blocks = isometricPaintOrder(ridgeBlocks(cells));
  const footprints = cells.map((cell) => [[cell.u, cell.v], [cell.u + GRID.side, cell.v], [cell.u + GRID.side, cell.v + GRID.side], [cell.u, cell.v + GRID.side]]);
  const draft = isometricProjection({ x: 0, y: 0, ...VIEW });
  const grounded = footprints.slice(0, GRID.grounded);
  const extent = [...blocks.flatMap(boxCorners).map(draft), ...grounded.flatMap((footprint) => contactShadow(draft, footprint, 0, GRID.shadowSpread))];
  const minX = Math.min(...extent.map(([x]) => x)), maxX = Math.max(...extent.map(([x]) => x));
  const minY = Math.min(...extent.map(([, y]) => y)), maxY = Math.max(...extent.map(([, y]) => y));

  const originX = roundCoordinate(padding + columnWidth(-1) - minX);
  const originY = roundCoordinate(padding - minY);
  const project = isometricProjection({ x: originX, y: originY, ...VIEW });
  const ridgeLeft = roundCoordinate(originX + minX), ridgeRight = roundCoordinate(originX + maxX);

  const [shadowRings] = unionParts(grounded.map((footprint) => contactShadow(project, footprint, 0, GRID.shadowSpread)));
  const shadow = shadowRings[0].map(([x, y]) => [roundCoordinate(x), roundCoordinate(y)]);

  const solids = blocks.map((block) => {
    const [u, v, z] = block.at, [du, dv, dz] = block.size;
    return {
      key: block.key,
      index: block.index,
      kind: block.kind,
      faces: boxFaces(project, block.at, block.size),
      number: block.kind === "step" ? items[block.index].number : null,
      numberTransform: block.kind === "step" ? flatFaceTransform(project, [u + du / 2, v + dv / 2, z + dz], [1, 0], [0, 1]) : null,
    };
  });

  const anchors = items.map((item) => project(stepLanding(cells[item.index], item.index)));
  items.forEach((item) => {
    const edgeX = item.side < 0 ? ridgeLeft - leaderGap : ridgeRight + leaderGap;
    if (leaderCrosses(anchors[item.index], edgeX, solids, `step-${item.index}`)) throw new Error(`Step ${item.code}'s leader crosses another block`);
  });

  const callouts = [-1, 1].flatMap((side) => {
    const members = items.filter((item) => item.side === side).sort((a, b) => anchors[a.index][1] - anchors[b.index][1]);
    const targets = members.map((item) => ({ center: anchors[item.index][1] - item.title.style.lineSpacing / 2 + item.height / 2, height: item.height }));
    const tops = spreadLabels(targets, { top: padding, gap: labelSpread });
    const innerEdge = side < 0 ? roundCoordinate(ridgeLeft - leaderGap) : roundCoordinate(ridgeRight + leaderGap);
    return members.map((item, order) => {
      const titleY = roundCoordinate(tops[order]);
      const pillY = roundCoordinate(titleY + item.title.style.lineSpacing / 2 - item.pill.height / 2);
      const pillX = side < 0 ? roundCoordinate(innerEdge - item.pill.width) : innerEdge;
      const textX = side < 0 ? roundCoordinate(innerEdge - pillColumn - LABEL.pillGap) : roundCoordinate(innerEdge + pillColumn + LABEL.pillGap);
      const [anchorX, anchorY] = anchors[item.index];
      const fromX = roundCoordinate(anchorX + side * markerReach);
      const toY = roundCoordinate(pillY + item.pill.height / 2);
      const lane = roundCoordinate((side < 0 ? ridgeLeft : ridgeRight) + side * (gap / 2 + order * LABEL.lane));
      return {
        index: item.index,
        side,
        anchor: side < 0 ? "end" : "start",
        title: item.title,
        description: item.description,
        pill: item.pill,
        pillX,
        pillY,
        textX,
        titleY,
        descriptionY: roundCoordinate(titleY + item.title.height + LABEL.titleGap),
        bottom: titleY + item.height,
        marker: { x: anchorX, y: anchorY },
        leader: Math.abs(anchorY - toY) <= 0.5
          ? { x1: fromX, y1: anchorY, x2: innerEdge, y2: anchorY }
          : { points: [[fromX, anchorY], [lane, anchorY], [lane, toY], [innerEdge, toY]] },
      };
    });
  });

  const bottom = Math.max(originY + maxY, ...callouts.map((callout) => callout.bottom));
  return {
    width: evenCeil(ridgeRight + columnWidth(1) + padding),
    height: evenCeil(bottom + padding),
    count: steps.length,
    solids,
    shadow,
    callouts,
  };
}

function stepTones(count, options, theme) {
  if (options.colors === "palette") {
    return seriesColors(count, { palette: options.palette || theme.colors.palette, theme }).map((tone) => mixHex(tone, theme.colors.surface, TONE.pastel));
  }
  return rampColors(options.accent ?? theme.colors.accent, count, { faintest: TONE.faintest, theme });
}

export function CuboidRidgeBody({ layout, options }) {
  const theme = useTheme();
  const { colors } = theme;
  const fills = stepTones(layout.count, options, theme);
  const faceFills = fills.map((fill) => prismFaceFills(fill, theme));
  const supportColor = mixHex(colors.rule, colors.faint, TONE.supportMix);
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };

  return (
    <g>
      <SolidShadow kind="contact" points={layout.shadow} />
      {layout.solids.map((solid) => {
        if (solid.kind === "support") return <StyleSolid key={solid.key} faces={solid.faces} color={supportColor} treatment={paint} />;
        const label = (
          <g transform={solid.numberTransform}>
            <TextLines textLines={solid.number} x={0} y={roundCoordinate(-solid.number.height / 2)} anchor="middle" textColor={textOn(faceFills[solid.index].top)} />
          </g>
        );
        return <StyleSolid key={solid.key} faces={solid.faces} color={fills[solid.index]} treatment={paint} labels={{ top: label }} />;
      })}
      {layout.callouts.map((callout) => (
        <g key={`leader-${callout.index}`}>
          {callout.leader.points
            ? <Connector points={callout.leader.points} route="orthogonal" radius={LABEL.elbowRadius} lineWidth={LABEL.lineWidth} cap="round" />
            : <Connector {...callout.leader} lineWidth={LABEL.lineWidth} cap="round" />}
          <Marker x={callout.marker.x} y={callout.marker.y} size={LABEL.markerSize} kind={LABEL.markerKind} color={fills[callout.index]} backdrop={callout.side < 0 ? faceFills[callout.index].left : faceFills[callout.index].right} />
        </g>
      ))}
      {layout.callouts.map((callout) => (
        <g key={`callout-${callout.index}`}>
          <Pill pill={callout.pill} x={callout.pillX} y={callout.pillY} variant="solid" color={fills[callout.index]} />
          <TextLines textLines={callout.title} x={callout.textX} y={callout.titleY} anchor={callout.anchor} textColor={colors.strong} />
          <TextLines textLines={callout.description} x={callout.textX} y={callout.descriptionY} anchor={callout.anchor} textColor={colors.muted} />
        </g>
      ))}
    </g>
  );
}

import React from "react";
import {
  Connector, Marker, Pill, SolidShadow, StyleSolid, Surface, TYPE_SCALE, TextLines, accentShade, boxFaces, contactShadow, evenCeil, flatFaceTransform,
  isometricPaintOrder, isometricProjection, markerExtent, measurePill, mixHex, prismFaceFills, roundCoordinate, seriesColors, spreadLabels, styleGeometry,
  styleText, textOn, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// True isometric 30-degree projection: u runs right-down, v left-down, z straight up.
const VIEW = Object.freeze({ unitX: Math.sqrt(3) / 2, unitZ: 1 });
// A compact 2x2 grid of equal square quadrants; every colored cap has height cap = 2 * rise so each neutral plinth sits
// flush with or below its foreground neighbor's top face with no thin interior seams.
const TOWER = Object.freeze({ side: 104, rise: 28, cap: 56, pastel: 0.06, plinthMix: 0.35, shadowSpread: 8 });
// Grid [colU, colV] quadrant of steps 01..04: front (01), left (02), right (03), back (04).
const QUADRANTS = Object.freeze([[1, 1], [0, 1], [1, 0], [0, 0]]);
// Callout column side for steps 01..04: 04 and 02 on the left (-1), 03 and 01 on the right (+1).
const CALLOUT_SIDE = Object.freeze([1, -1, 1, -1]);
// Callout typography, leader geometry, and spacing constants.
const LABEL = Object.freeze({
  text: 204, wordCap: 244, leader: 24, pillGap: 8, titleGap: 3, spread: 16,
  markerSize: "sm", markerKind: "ring", pillSize: "sm", pillRadius: 5, elbowRadius: 6, lineWidth: 1.5,
});

const stepNumber = (index) => String(index + 1).padStart(2, "0");

// Builds the 7 non-intersecting boxes (3 neutral support pedestals + 4 colored caps) in back-to-front preference order so
// shared crease seams paint cleanly under isometricPaintOrder.
function towerBlocks() {
  const { side, rise, cap } = TOWER;
  const order = [3, 1, 2, 0];
  const blocks = [];
  for (const index of order) {
    const [colU, colV] = QUADRANTS[index];
    const u = colU * side, v = colV * side, base = index * rise;
    if (base > 0) blocks.push({ key: `plinth-${index}`, index, kind: "plinth", at: [u, v, 0], size: [side, side, base] });
    blocks.push({ key: `cap-${index}`, index, kind: "cap", at: [u, v, base], size: [side, side, cap] });
  }
  return blocks;
}

const boxCorners = ({ at: [u, v, z], size: [du, dv, dz] }) =>
  [0, du].flatMap((su) => [0, dv].flatMap((sv) => [0, dz].map((sz) => [u + su, v + sv, z + sz])));

// Outer exposed anchor point in [u, v, z] for each step so every horizontal leader clears every solid.
function stepAnchorPoint(index) {
  const { side, rise, cap } = TOWER;
  const topZ = index * rise + cap;
  if (index === 0) return [2 * side, 1.25 * side, 0];
  if (index === 1) return [0, 2 * side, rise + cap / 2];
  if (index === 2) return [2 * side, 0, topZ];
  return [0, side, topZ];
}

function towerFootprint() {
  const span = 2 * TOWER.side;
  return [[0, 0], [span, 0], [span, span], [0, span]];
}

export function layoutPinwheelCuboids({ steps }, measureText, options) {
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
    const number = wrapLines(code, { style: TYPE_SCALE.display, maxWidth: TOWER.side - 20, measureText });
    const textWidth = Math.ceil(Math.max(title.width, description.width));
    const height = title.height + LABEL.titleGap + description.height;
    return { index, code, title, description, pill, number, textWidth, height };
  });
  const pillColumn = Math.max(...items.map((item) => item.pill.width));

  const blocks = towerBlocks();
  const footprint = towerFootprint();
  const draft = isometricProjection({ x: 0, y: 0, ...VIEW });
  const draftShadow = contactShadow(draft, footprint, 0, TOWER.shadowSpread);
  const extent = [...blocks.flatMap(boxCorners).map(draft), ...draftShadow];
  const minX = Math.min(...extent.map(([x]) => x)), maxX = Math.max(...extent.map(([x]) => x));
  const minY = Math.min(...extent.map(([, y]) => y)), maxY = Math.max(...extent.map(([, y]) => y));

  const sideColumnWidth = (side) =>
    pillColumn + LABEL.pillGap + Math.max(...items.filter((item) => CALLOUT_SIDE[item.index] === side).map((item) => item.textWidth));
  const leftColumn = sideColumnWidth(-1);
  const rightColumn = sideColumnWidth(1);
  const originX = roundCoordinate(padding + leftColumn + leaderGap - minX);
  const originY = roundCoordinate(padding - minY);
  const project = isometricProjection({ x: originX, y: originY, ...VIEW });
  const towerLeft = roundCoordinate(originX + minX);
  const towerRight = roundCoordinate(originX + maxX);
  const shadow = contactShadow(project, footprint, 0, TOWER.shadowSpread).map(([x, y]) => [roundCoordinate(x), roundCoordinate(y)]);

  const solids = isometricPaintOrder(blocks).map((block) => {
    const faces = boxFaces(project, block.at, block.size);
    const [u, v, z] = block.at, [du, dv, dz] = block.size;
    return {
      key: block.key,
      index: block.index,
      kind: block.kind,
      faces,
      number: block.kind === "cap" ? items[block.index].number : null,
      numberTransform: block.kind === "cap" ? flatFaceTransform(project, [u + du / 2, v + dv / 2, z + dz], [1, 0], [0, 1]) : null,
    };
  });

  const anchors = items.map((item) => project(stepAnchorPoint(item.index)));

  const callouts = [-1, 1].flatMap((side) => {
    const members = items.filter((item) => CALLOUT_SIDE[item.index] === side).sort((a, b) => anchors[a.index][1] - anchors[b.index][1]);
    const targets = members.map((item) => {
      const firstLineMid = item.title.style.lineSpacing / 2;
      return { center: anchors[item.index][1] - firstLineMid + item.height / 2, height: item.height };
    });
    const tops = spreadLabels(targets, { top: padding, gap: labelSpread });
    const innerEdge = side < 0 ? roundCoordinate(towerLeft - leaderGap) : roundCoordinate(towerRight + leaderGap);
    return members.map((item, order) => {
      const titleY = roundCoordinate(tops[order]);
      const firstLineMid = item.title.style.lineSpacing / 2;
      const pillY = roundCoordinate(titleY + firstLineMid - item.pill.height / 2);
      const pillX = side < 0 ? roundCoordinate(innerEdge - item.pill.width) : innerEdge;
      const textX = side < 0 ? roundCoordinate(innerEdge - pillColumn - LABEL.pillGap) : roundCoordinate(innerEdge + pillColumn + LABEL.pillGap);
      const anchor = anchors[item.index];
      const fromX = roundCoordinate(anchor[0] + side * markerReach);
      const fromY = roundCoordinate(anchor[1]);
      const toX = innerEdge;
      const toY = roundCoordinate(pillY + item.pill.height / 2);
      const straight = Math.abs(fromY - toY) <= 0.5;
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
        marker: { x: roundCoordinate(anchor[0]), y: roundCoordinate(anchor[1]) },
        leader: { fromX, fromY, toX, toY: straight ? fromY : toY, straight },
      };
    });
  });

  const bottom = Math.max(originY + maxY, ...callouts.map((callout) => callout.bottom));
  return {
    width: evenCeil(towerRight + leaderGap + rightColumn + padding),
    height: evenCeil(bottom + padding),
    solids,
    shadow,
    callouts,
  };
}

export function PinwheelCuboidsBody({ layout, options }) {
  const theme = useTheme();
  const { colors } = theme;
  const tones = seriesColors(layout.callouts.length, { palette: options.palette || colors.palette, theme });
  const plinthColor = mixHex(colors.rule, colors.faint, TOWER.plinthMix);
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const stepFills = tones.map((tone) => mixHex(tone, colors.surface, TOWER.pastel));

  return (
    <g>
      <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} radius={0} />
      <SolidShadow kind="contact" points={layout.shadow} />
      {layout.solids.map((solid) => {
        if (solid.kind === "plinth") {
          return <StyleSolid key={solid.key} faces={solid.faces} color={plinthColor} treatment={paint} />;
        }
        const fill = stepFills[solid.index];
        const topFill = prismFaceFills(fill, theme).top;
        const label = (
          <g transform={solid.numberTransform}>
            <TextLines textLines={solid.number} x={0} y={roundCoordinate(-solid.number.height / 2)} anchor="middle" textColor={textOn(topFill)} />
          </g>
        );
        return <StyleSolid key={solid.key} faces={solid.faces} color={fill} treatment={paint} labels={{ top: label }} />;
      })}
      {layout.callouts.map((callout) => {
        const fill = stepFills[callout.index];
        const { fromX, fromY, toX, toY, straight } = callout.leader;
        return (
          <g key={`leader-${callout.index}`}>
            {straight ? (
              <Connector x1={fromX} y1={fromY} x2={toX} y2={toY} lineWidth={LABEL.lineWidth} cap="round" />
            ) : (
              <Connector x1={fromX} y1={fromY} x2={toX} y2={toY} route="elbow" orientation="horizontal" radius={LABEL.elbowRadius} lineWidth={LABEL.lineWidth} cap="round" />
            )}
            <Marker x={callout.marker.x} y={callout.marker.y} size={LABEL.markerSize} kind={LABEL.markerKind} color={fill} backdrop={colors.soft} />
          </g>
        );
      })}
      {layout.callouts.map((callout) => {
        const tone = tones[callout.index];
        const fill = stepFills[callout.index];
        return (
          <g key={`callout-${callout.index}`}>
            <Pill pill={callout.pill} x={callout.pillX} y={callout.pillY} variant="solid" color={fill} backdrop={colors.soft} />
            <TextLines textLines={callout.title} x={callout.textX} y={callout.titleY} anchor={callout.anchor} textColor={accentShade(tone, theme)} />
            <TextLines textLines={callout.description} x={callout.textX} y={callout.descriptionY} anchor={callout.anchor} textColor={colors.muted} />
          </g>
        );
      })}
    </g>
  );
}

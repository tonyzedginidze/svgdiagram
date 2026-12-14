import React from "react";
import {
  Badge, Connector, Marker, Pill, Surface, TYPE_SCALE, TextFitError, TextLines, badgeDimensions, boxesOverlap, evenCeil, markerExtent, measureMarkerLabel, measurePill,
  mixHex, placeRadialLabel, pointOnCircle, roundCoordinate, styleGeometry, styleText, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// The ribbon widens and deepens from its first point to its last: band runs from start to end width, tint from the
// faintest mix with the surface to the deepest, sampled every sampleStep degrees. pitch is the radial gap between turns,
// wide enough for a round marker beside the ribbon; firstRadius is where the coil starts without a center name.
const RIBBON = Object.freeze({ bandStart: 8, bandEnd: 20, pitch: 64, firstRadius: 22, sampleStep: 3, faintest: 0.78, deepest: 0 });
// The arrowhead that ends the last round.
const HEAD = Object.freeze({ length: 20, width: 32 });
// Stage markers sit where the ribbon crosses each stage's spoke; a round marker sits just outside the point its round starts.
const MARKER = Object.freeze({ stage: "md", round: "lg", clearance: 4, roundGap: 3 });
// A stage's icon badge and title outside the spiral; labels keep clearance from the ribbon and markers, and a spoke stops
// spokeGap short of its label.
const STAGE = Object.freeze({ badge: "sm", gap: 8, titleWidth: 112, offset: 12, clearance: 12, spokeGap: 6 });
// Each ledger row keys its round with a short piece of ribbon in that round's tint under its number marker.
const LEDGER = Object.freeze({ gap: 40, textWidth: 210, swatch: 46, markerGap: 12, titleGap: 2 });
// The optional center name, and the gap between it and the coil's first point.
const CENTER = Object.freeze({ width: 84, clearance: 6 });
const OUTCOME = Object.freeze({ gap: 8 });
const RADIUS_STEP = 2;

const radiusAt = (layout, turn) => layout.firstRadius + layout.pitch * turn / 360;
const bandAt = (fraction) => RIBBON.bandStart + (RIBBON.bandEnd - RIBBON.bandStart) * fraction;

function spiralPoint(layout, turn) {
  const [x, y] = pointOnCircle({ cx: 0, cy: 0, radius: radiusAt(layout, turn), angle: turn });
  return { x, y };
}

function measureStage(stage, style, measureText) {
  const title = wrapLines(stage.title, { style, maxWidth: STAGE.titleWidth, wordCap: Infinity, measureText });
  const badge = badgeDimensions(STAGE.badge).badgeSize;
  return { ...stage, titleBlock: title, badge, width: badge + STAGE.gap + title.width, height: Math.max(badge, title.height) };
}

function measureRound(round, index, style, measureText) {
  const title = wrapLines(round.title, { style, maxWidth: LEDGER.textWidth, wordCap: Infinity, measureText });
  const description = round.description && wrapLines(round.description, { style: TYPE_SCALE.small, maxWidth: LEDGER.textWidth, wordCap: Infinity, measureText });
  const textHeight = title.height + (description ? LEDGER.titleGap + description.height : 0);
  const marker = markerExtent(MARKER.round) * 2;
  return { ...round, number: measureMarkerLabel(String(index + 1), { size: MARKER.round, measureText }), title, description, textWidth: Math.max(title.width, description?.width ?? 0), height: Math.max(marker, textHeight), textHeight, marker };
}

// The round markers beside each round's start and the stage markers where each turn crosses a spoke.
function placeMarkers(layout, rounds, stageAngles, turns) {
  const roundReach = markerExtent(MARKER.round);
  const roundMarkers = Array.from({ length: rounds }, (_, round) => {
    const turn = round * 360;
    const radius = radiusAt(layout, turn) + bandAt(turn / turns) / 2 + MARKER.roundGap + roundReach;
    const [x, y] = pointOnCircle({ cx: 0, cy: 0, radius, angle: 0 });
    return { x, y, turn };
  });
  const stageMarkers = Array.from({ length: rounds }, (_, round) => stageAngles.map((angle, stage) => ({ round, stage, turn: round * 360 + angle, ...spiralPoint(layout, round * 360 + angle) }))).flat();
  return { roundMarkers, stageMarkers };
}

function markersClear({ roundMarkers, stageMarkers }) {
  const discs = [
    ...roundMarkers.map((marker) => ({ ...marker, radius: markerExtent(MARKER.round) })),
    ...stageMarkers.map((marker) => ({ ...marker, radius: markerExtent(MARKER.stage) })),
  ];
  return discs.every((disc, index) => discs.slice(index + 1).every((other) => Math.hypot(disc.x - other.x, disc.y - other.y) >= disc.radius + other.radius + MARKER.clearance));
}

// The smallest first radius that holds the center name inside the coil and keeps every marker apart.
function fitCoil(centerBlock, pitch, rounds, stageAngles, turns) {
  const centerRoom = centerBlock ? Math.hypot(centerBlock.width / 2, centerBlock.height / 2) + RIBBON.bandStart / 2 + CENTER.clearance : RIBBON.firstRadius;
  for (let firstRadius = evenCeil(centerRoom); ; firstRadius += RADIUS_STEP) {
    const layout = { firstRadius, pitch };
    const markers = placeMarkers(layout, rounds, stageAngles, turns);
    if (markersClear(markers)) return { layout, markers };
  }
}

function outcomeBox(outcome, tip, labelBoxes) {
  const candidates = [
    { left: tip.x + OUTCOME.gap, top: tip.y - outcome.height / 2 },
    { left: tip.x - outcome.width / 2, top: tip.y - HEAD.width / 2 - OUTCOME.gap - outcome.height },
  ].map(({ left, top }) => ({ left: roundCoordinate(left), top: roundCoordinate(top), right: roundCoordinate(left + outcome.width), bottom: roundCoordinate(top + outcome.height) }));
  const clear = candidates.find((box) => labelBoxes.every((label) => !boxesOverlap(box, label, OUTCOME.gap)));
  if (!clear) throw new TextFitError("The outcome does not fit beside the end of the spiral; shorten it");
  return clear;
}

export function layoutSpiral({ center, stages, rounds, outcome }, measureText, options) {
  const text = styleText(options);
  const geometry = styleGeometry(options);
  const centerBlock = center && wrapLines(center, { style: TYPE_SCALE.smallStrong, maxWidth: CENTER.width, wordCap: Infinity, measureText });
  const turns = rounds.length * 360;
  const stageAngles = stages.map((_, index) => (360 * (index + 0.5)) / stages.length);
  const { layout, markers } = fitCoil(centerBlock, RIBBON.pitch + geometry.spacing * 6, rounds.length, stageAngles, turns);
  const { roundMarkers, stageMarkers } = markers;

  const endRadius = radiusAt(layout, turns);
  const ribbonEnd = turns - (HEAD.length / (2 * Math.PI * endRadius)) * 360;
  const samples = [];
  for (let turn = 0; turn < ribbonEnd; turn += RIBBON.sampleStep) samples.push({ turn, ...spiralPoint(layout, turn) });
  samples.push({ turn: ribbonEnd, ...spiralPoint(layout, ribbonEnd) });
  const pieces = samples.slice(1).map((point, index) => {
    const from = samples[index];
    const fraction = (from.turn + point.turn) / 2 / turns;
    return { x1: from.x, y1: from.y, x2: point.x, y2: point.y, fraction, width: roundCoordinate(bandAt(fraction)) };
  });
  const headBase = samples.at(-1);
  const tip = spiralPoint(layout, turns);

  const occupied = [
    ...samples.map((point) => ({ x: point.x, y: point.y, radius: Math.max(bandAt(point.turn / turns) / 2, markerExtent(MARKER.stage)) })),
    ...roundMarkers.map((marker) => ({ x: marker.x, y: marker.y, radius: markerExtent(MARKER.round) })),
    { x: headBase.x, y: headBase.y, radius: HEAD.width / 2 },
    { x: tip.x, y: tip.y, radius: RIBBON.bandEnd / 2 },
  ];
  const clearOf = occupied.map((disc) => ({ ...disc, radius: disc.radius + STAGE.clearance }));
  const measuredStages = stages.map((stage, index) => {
    const measured = measureStage(stage, text.title, measureText);
    const angle = stageAngles[index];
    const outerTurn = radiusAt(layout, turns - 360 + angle) + RIBBON.bandEnd / 2;
    const [x, y] = pointOnCircle({ cx: 0, cy: 0, radius: outerTurn, angle });
    const box = placeRadialLabel({ x, y, angle, offset: STAGE.offset, width: measured.width, height: measured.height, discs: clearOf });
    const nearest = Math.hypot(Math.max(box.left, 0, -box.right), Math.max(box.top, 0, -box.bottom));
    const [spokeX, spokeY] = pointOnCircle({ cx: 0, cy: 0, radius: Math.max(outerTurn, nearest - STAGE.spokeGap), angle });
    const first = stageMarkers[index];
    return { ...measured, angle, box, spoke: { x1: first.x, y1: first.y, x2: spokeX, y2: spokeY } };
  });
  const labelBoxes = measuredStages.map((stage) => stage.box);
  const outcomePill = outcome && measurePill(outcome.title, { measureText });
  const outcomePlace = outcomePill && outcomeBox(outcomePill, tip, labelBoxes);

  const spiralBoxes = [
    ...labelBoxes,
    ...occupied.map((disc) => ({ left: disc.x - disc.radius, top: disc.y - disc.radius, right: disc.x + disc.radius, bottom: disc.y + disc.radius })),
    ...(outcomePlace ? [outcomePlace] : []),
  ];
  const bounds = {
    left: Math.min(...spiralBoxes.map((box) => box.left)),
    top: Math.min(...spiralBoxes.map((box) => box.top)),
    right: Math.max(...spiralBoxes.map((box) => box.right)),
    bottom: Math.max(...spiralBoxes.map((box) => box.bottom)),
  };

  const ledgerRows = rounds.map((round, index) => ({ ...measureRound(round, index, text.title, measureText), fraction: (index + 0.5) / rounds.length }));
  const ledgerHeight = ledgerRows.reduce((sum, row) => sum + row.height, 0) + geometry.gap * (ledgerRows.length - 1);
  const ledgerWidth = Math.max(...ledgerRows.map((row) => LEDGER.swatch + LEDGER.markerGap + row.textWidth));
  const spiralHeight = bounds.bottom - bounds.top;
  const contentHeight = Math.max(spiralHeight, ledgerHeight);
  const padding = geometry.padding + 6;
  const cx = roundCoordinate(padding - bounds.left);
  const cy = roundCoordinate(padding + (contentHeight - spiralHeight) / 2 - bounds.top);
  const ledgerX = roundCoordinate(padding + (bounds.right - bounds.left) + LEDGER.gap);
  let rowY = padding + (contentHeight - ledgerHeight) / 2;
  const ledger = ledgerRows.map((row) => {
    const placed = { ...row, x: ledgerX, y: roundCoordinate(rowY) };
    rowY += row.height + geometry.gap;
    return placed;
  });

  return {
    width: evenCeil(ledgerX + ledgerWidth + padding),
    height: evenCeil(contentHeight + padding * 2),
    cx, cy, turns, pieces, headBase, tip, stages: measuredStages, centerBlock, ledger,
    roundMarkers: roundMarkers.map((marker, round) => ({ ...marker, fraction: marker.turn / turns, number: measureMarkerLabel(String(round + 1), { size: MARKER.round, measureText }) })),
    stageMarkers: stageMarkers.map((marker) => ({ ...marker, fraction: marker.turn / turns })),
    outcome: outcomePlace && { pill: outcomePill, ...outcomePlace },
  };
}

function headPoints(base, tip, cx, cy) {
  const dx = tip.x - base.x;
  const dy = tip.y - base.y;
  const length = Math.hypot(dx, dy);
  const nx = (-dy / length) * (HEAD.width / 2);
  const ny = (dx / length) * (HEAD.width / 2);
  const ux = (dx / length) * HEAD.length;
  const uy = (dy / length) * HEAD.length;
  return [[base.x + nx, base.y + ny], [base.x + ux, base.y + uy], [base.x - nx, base.y - ny]]
    .map(([x, y]) => `${roundCoordinate(cx + x)},${roundCoordinate(cy + y)}`).join(" ");
}

export function SpiralBody({ layout: l, options }) {
  const theme = useTheme();
  const accent = options.accent ?? theme.colors.accent;
  const tintAt = (fraction) => mixHex(accent, theme.colors.surface, RIBBON.faintest + (RIBBON.deepest - RIBBON.faintest) * fraction);
  const at = (point) => ({ x: roundCoordinate(l.cx + point.x), y: roundCoordinate(l.cy + point.y) });
  return (
    <g>
      <Surface x={0} y={0} width={l.width} height={l.height} fill={theme.colors.soft} border={false} />
      {l.stages.map((stage, index) => (
        <Connector key={`spoke-${index}`} x1={l.cx + stage.spoke.x1} y1={l.cy + stage.spoke.y1} x2={l.cx + stage.spoke.x2} y2={l.cy + stage.spoke.y2} dash="dashed" lineWidth={1} color={theme.colors.faint} />
      ))}
      <g fill="none" strokeLinecap="round">
        {l.pieces.map((piece, index) => (
          <path key={index} d={`M${roundCoordinate(l.cx + piece.x1)} ${roundCoordinate(l.cy + piece.y1)}L${roundCoordinate(l.cx + piece.x2)} ${roundCoordinate(l.cy + piece.y2)}`} stroke={tintAt(piece.fraction)} strokeWidth={piece.width} />
        ))}
      </g>
      <polygon points={headPoints(l.headBase, l.tip, l.cx, l.cy)} fill={tintAt(1)} />
      {l.stageMarkers.map((marker) => (
        <Marker key={`stage-${marker.round}-${marker.stage}`} {...at(marker)} size={MARKER.stage} color={accent} backdrop={tintAt(marker.fraction)} />
      ))}
      {l.roundMarkers.map((marker, index) => (
        <Marker key={`round-${index}`} {...at(marker)} size={MARKER.round} label={marker.number} color={accent} backdrop={theme.colors.soft} />
      ))}
      {l.centerBlock && <TextLines textLines={l.centerBlock} x={l.cx} y={roundCoordinate(l.cy - l.centerBlock.height / 2)} anchor="middle" textColor={theme.colors.strong} />}
      {l.stages.map((stage, index) => {
        const left = l.cx + stage.box.left;
        const top = l.cy + stage.box.top;
        return (
          <g key={`label-${index}`}>
            <Badge icon={stage.icon} size={STAGE.badge} x={left} y={roundCoordinate(top + (stage.height - stage.badge) / 2)} color={accent} />
            <TextLines textLines={stage.titleBlock} x={left + stage.badge + STAGE.gap} y={roundCoordinate(top + (stage.height - stage.titleBlock.height) / 2)} textColor={theme.colors.strong} />
          </g>
        );
      })}
      {l.outcome && <Pill pill={l.outcome.pill} x={l.cx + l.outcome.left} y={l.cy + l.outcome.top} color={accent} variant="solid" />}
      {l.ledger.map((row, index) => {
        const textX = row.x + LEDGER.swatch + LEDGER.markerGap;
        const textY = roundCoordinate(row.y + (row.height - row.textHeight) / 2);
        const middle = roundCoordinate(row.y + row.height / 2);
        return (
          <g key={`ledger-${index}`}>
            <path d={`M${row.x} ${middle}H${row.x + LEDGER.swatch}`} stroke={tintAt(row.fraction)} strokeWidth={roundCoordinate(bandAt(row.fraction))} strokeLinecap="round" />
            <Marker x={row.x + LEDGER.swatch / 2} y={middle} size={MARKER.round} label={row.number} color={accent} backdrop={tintAt(row.fraction)} />
            <TextLines textLines={row.title} x={textX} y={textY} textColor={theme.colors.strong} />
            {row.description && <TextLines textLines={row.description} x={textX} y={textY + row.title.height + LEDGER.titleGap} textColor={theme.colors.muted} />}
          </g>
        );
      })}
    </g>
  );
}

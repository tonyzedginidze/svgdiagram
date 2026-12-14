import React from "react";
import {
  Surface, TYPE_SCALE, TextLines, evenCeil, measureLines, rampColors, roundCoordinate,
  seriesColors, styleText, textOn, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// Concentric spiral core and ring geometry.
const RING = Object.freeze({
  coreRadius: 26,     // radius of the innermost solid disc (01)
  baseBandWidth: 27,  // minimum radial thickness of each concentric band (02..0N)
  seam: 3,            // uniform surface-colored gap between rings and across arrow crossings
  filletRadius: 7,    // exact concave tangent fillet radius where each band peels into its arrow
  highlightInset: 3,  // subtle inner rim inset for light-mode specular edge
  pad: 14,            // outer margin around the measured drawing
});

// Horizontal opposing arrows peeling off each concentric layer.
const ARROW = Object.freeze({
  shaftHeight: 13,    // vertical thickness of each horizontal arrow shaft
  headLength: 13,     // horizontal length of each sharp arrowhead
  barb: 4,            // vertical overhang of the arrowhead barb past the shaft edge
  reach: 34,          // horizontal shaft run past the outermost ring rim before the arrowhead
});

// Per-layer arrow labels sitting flush beside each arrowhead.
const LABEL = Object.freeze({
  maxWidth: 184,      // default wrap width for arrow labels
  gap: 10,            // horizontal gap between arrowhead tip and label text
  rowGap: 8,          // minimum vertical breathing room between adjacent arrow labels
});

// Optional opposing summary notes in the open upper-left and lower-right bays.
const NOTE = Object.freeze({
  minWidth: 176,      // minimum width of a summary note block
  maxWidth: 228,      // maximum wrap width for note title and description
  ruleWidth: 24,      // quiet accent rule above the note title
  ruleHeight: 2.5,    // thickness of the accent rule
  ruleGap: 7,         // gap between accent rule and note title
  titleGap: 5,        // gap between note title and description
  arrowGap: 20,       // minimum vertical clearance between a note and its adjacent arrow stack
});

const stepNumber = (index) => String(index + 1).padStart(2, "0");

// Exact tangent fillet coordinates where a horizontal line at `yBot = cy - R + shaftH` meets
// a circle of radius `R` centered at `(cx, cy)` through an externally tangent concave arc of radius `rF`.
function upperRightFillet(cx, cy, radius, shaftHeight, filletRadius) {
  const yBot = cy - radius + shaftHeight;
  const dy = -radius + shaftHeight + filletRadius;
  const dx = Math.sqrt((2 * radius - shaftHeight) * (2 * filletRadius + shaftHeight));
  const scale = radius / (radius + filletRadius);
  return {
    lineX: cx + dx,
    lineY: yBot,
    arcX: cx + dx * scale,
    arcY: cy + dy * scale,
  };
}

// Closed SVG path for a concentric layer (0..N-2): full circle of radius `R` with an upper-right
// peeling horizontal arrow joined by an exact concave tangent fillet.
function singleArrowRingPath(cx, cy, radius, shaftEndX, tipX) {
  const { shaftHeight, barb } = ARROW;
  const rF = RING.filletRadius;
  const topY = cy - radius;
  const botY = topY + shaftHeight;
  const midY = topY + shaftHeight / 2;
  const fillet = upperRightFillet(cx, cy, radius, shaftHeight, rF);

  const p = (x, y) => `${roundCoordinate(x)} ${roundCoordinate(y)}`;
  const r = roundCoordinate(radius);
  const rf = roundCoordinate(rF);

  return [
    `M${p(cx, topY)}`,
    `L${p(shaftEndX, topY)}`,
    `L${p(shaftEndX, topY - barb)}`,
    `L${p(tipX, midY)}`,
    `L${p(shaftEndX, botY + barb)}`,
    `L${p(shaftEndX, botY)}`,
    `L${p(fillet.lineX, fillet.lineY)}`,
    `A${rf} ${rf} 0 0 0 ${p(fillet.arcX, fillet.arcY)}`,
    `A${r} ${r} 0 1 1 ${p(cx, topY)}`,
    "Z",
  ].join("");
}

// Closed SVG path for the outermost layer (N-1): 180-degree point-symmetric ring with BOTH an
// upper-right peeling arrow and a lower-left peeling arrow, each joined by an exact concave fillet.
function opposingArrowRingPath(cx, cy, radius, rightShaftEndX, rightTipX, leftShaftEndX, leftTipX) {
  const { shaftHeight, barb } = ARROW;
  const rF = RING.filletRadius;
  const topY = cy - radius;
  const topBotY = topY + shaftHeight;
  const topMidY = topY + shaftHeight / 2;

  const botY = cy + radius;
  const botTopY = botY - shaftHeight;
  const botMidY = botY - shaftHeight / 2;

  const rightFillet = upperRightFillet(cx, cy, radius, shaftHeight, rF);
  const leftFillet = {
    lineX: 2 * cx - rightFillet.lineX,
    lineY: 2 * cy - rightFillet.lineY,
    arcX: 2 * cx - rightFillet.arcX,
    arcY: 2 * cy - rightFillet.arcY,
  };

  const p = (x, y) => `${roundCoordinate(x)} ${roundCoordinate(y)}`;
  const r = roundCoordinate(radius);
  const rf = roundCoordinate(rF);

  return [
    `M${p(cx, topY)}`,
    `L${p(rightShaftEndX, topY)}`,
    `L${p(rightShaftEndX, topY - barb)}`,
    `L${p(rightTipX, topMidY)}`,
    `L${p(rightShaftEndX, topBotY + barb)}`,
    `L${p(rightShaftEndX, topBotY)}`,
    `L${p(rightFillet.lineX, rightFillet.lineY)}`,
    `A${rf} ${rf} 0 0 0 ${p(rightFillet.arcX, rightFillet.arcY)}`,
    `A${r} ${r} 0 0 1 ${p(cx, botY)}`,
    `L${p(leftShaftEndX, botY)}`,
    `L${p(leftShaftEndX, botY + barb)}`,
    `L${p(leftTipX, botMidY)}`,
    `L${p(leftShaftEndX, botTopY - barb)}`,
    `L${p(leftShaftEndX, botTopY)}`,
    `L${p(leftFillet.lineX, leftFillet.lineY)}`,
    `A${rf} ${rf} 0 0 0 ${p(leftFillet.arcX, leftFillet.arcY)}`,
    `A${r} ${r} 0 0 1 ${p(cx, topY)}`,
    "Z",
  ].join("");
}

// Horizontal left-pointing arrow path for inner layers (0..N-2), emerging from behind the outermost ring.
function leftInnerArrowPath(startX, centerY, shaftEndX, tipX) {
  const halfShaft = ARROW.shaftHeight / 2;
  const topY = centerY - halfShaft;
  const botY = centerY + halfShaft;
  const p = (x, y) => `${roundCoordinate(x)} ${roundCoordinate(y)}`;

  return [
    `M${p(startX, topY)}`,
    `L${p(shaftEndX, topY)}`,
    `L${p(shaftEndX, topY - ARROW.barb)}`,
    `L${p(tipX, centerY)}`,
    `L${p(shaftEndX, botY + ARROW.barb)}`,
    `L${p(shaftEndX, botY)}`,
    `L${p(startX, botY)}`,
    "Z",
  ].join("");
}

// Subtle semicircular highlight arc along the upper-left lit flank of a ring.
function highlightArcPath(cx, cy, radius) {
  const r = radius - RING.highlightInset;
  if (r <= 4) return null;
  const startAngle = (-145 * Math.PI) / 180;
  const endAngle = (-80 * Math.PI) / 180;
  const sx = cx + r * Math.cos(startAngle);
  const sy = cy + r * Math.sin(startAngle);
  const ex = cx + r * Math.cos(endAngle);
  const ey = cy + r * Math.sin(endAngle);
  const rr = roundCoordinate(r);
  return `M${roundCoordinate(sx)} ${roundCoordinate(sy)}A${rr} ${rr} 0 0 1 ${roundCoordinate(ex)} ${roundCoordinate(ey)}`;
}

function measureNote(note, text, measureText, maxWidth) {
  const title = wrapLines(note.title, { style: text.title, maxWidth, wordCap: Infinity, measureText });
  const description = wrapLines(note.description, { style: TYPE_SCALE.body, maxWidth, wordCap: Infinity, measureText });
  const width = Math.max(title.width, description.width, NOTE.ruleWidth);
  const height = NOTE.ruleHeight + NOTE.ruleGap + title.height + NOTE.titleGap + description.height;
  return { title, description, width, height };
}

export function layoutOpposingSpiralLoops({ steps, notes }, measureText, options) {
  const text = styleText(options);
  const count = steps.length;
  const labelStyle = text.title;
  const { left, right } = notes ?? {};

  const measuredSteps = steps.map((step, index) => ({
    index,
    number: measureLines([stepNumber(index)], { style: TYPE_SCALE.smallStrong, measureText }),
    rightLabel: wrapLines(step.rightLabel, { style: labelStyle, maxWidth: LABEL.maxWidth, wordCap: Infinity, measureText }),
    leftLabel: wrapLines(step.leftLabel, { style: labelStyle, maxWidth: LABEL.maxWidth, wordCap: Infinity, measureText }),
  }));

  const maxLabelHeight = Math.max(
    ...measuredSteps.map((step) => Math.max(step.rightLabel.height, step.leftLabel.height)),
  );
  const minStepR = Math.max(
    RING.baseBandWidth + RING.seam,
    Math.ceil(maxLabelHeight + LABEL.rowGap),
  );
  const bandWidth = minStepR - RING.seam;
  const stepR = bandWidth + RING.seam;
  const radii = measuredSteps.map((_, index) => RING.coreRadius + index * stepR);
  const outerRadius = radii[count - 1];

  const rightLabelWidth = Math.max(...measuredSteps.map((step) => step.rightLabel.width));
  const leftLabelWidth = Math.max(...measuredSteps.map((step) => step.leftLabel.width));

  const leftNoteWidth = Math.min(NOTE.maxWidth, Math.max(NOTE.minWidth, leftLabelWidth));
  const rightNoteWidth = Math.min(NOTE.maxWidth, Math.max(NOTE.minWidth, rightLabelWidth));
  const leftNote = left ? measureNote(left, text, measureText, leftNoteWidth) : null;
  const rightNote = right ? measureNote(right, text, measureText, rightNoteWidth) : null;

  const leftColWidth = Math.max(leftLabelWidth, leftNote ? leftNote.width : 0);
  const rightColWidth = Math.max(rightLabelWidth, rightNote ? rightNote.width : 0);

  // Place spiral center in local coordinates (0, 0) first, then shift into positive padded bounds.
  const rightShaftEndX = outerRadius + ARROW.reach;
  const rightTipX = rightShaftEndX + ARROW.headLength;
  const rightLabelX = rightTipX + LABEL.gap;

  const leftShaftEndX = -(outerRadius + ARROW.reach);
  const leftTipX = leftShaftEndX - ARROW.headLength;
  const leftLabelRightX = leftTipX - LABEL.gap;
  const leftColLeftX = leftLabelRightX - leftColWidth;

  const arrowHalfHead = ARROW.shaftHeight / 2 + ARROW.barb;

  const layerGeoms = measuredSteps.map((step, index) => {
    const radius = radii[index];
    const rightY = -radius + ARROW.shaftHeight / 2;
    const leftY = radius - ARROW.shaftHeight / 2;
    const numberY = index === 0 ? 0 : radius - bandWidth / 2;
    return {
      ...step,
      radius,
      rightY,
      leftY,
      numberY,
    };
  });

  // Compute vertical bounds of the left arrow stack and right arrow stack.
  const leftStackTop = Math.min(...layerGeoms.map((layer) => Math.min(layer.leftY - arrowHalfHead, layer.leftY - layer.leftLabel.height / 2)));
  const leftStackBottom = Math.max(...layerGeoms.map((layer) => Math.max(layer.leftY + arrowHalfHead, layer.leftY + layer.leftLabel.height / 2)));
  const rightStackTop = Math.min(...layerGeoms.map((layer) => Math.min(layer.rightY - arrowHalfHead, layer.rightY - layer.rightLabel.height / 2)));
  const rightStackBottom = Math.max(...layerGeoms.map((layer) => Math.max(layer.rightY + arrowHalfHead, layer.rightY + layer.rightLabel.height / 2)));

  // Position optional notes in the open upper-left and lower-right bays, aligned with the spiral top/bottom
  // while guaranteeing clearance from the adjacent arrow stack.
  let leftNoteBox = null;
  if (leftNote) {
    const maxTop = leftStackTop - NOTE.arrowGap - leftNote.height;
    const top = Math.min(-outerRadius, maxTop);
    leftNoteBox = {
      ...leftNote,
      x: leftColLeftX,
      y: top,
      bottom: top + leftNote.height,
    };
  }

  let rightNoteBox = null;
  if (rightNote) {
    const minTop = rightStackBottom + NOTE.arrowGap;
    const top = Math.max(outerRadius - rightNote.height, minTop);
    rightNoteBox = {
      ...rightNote,
      x: rightLabelX,
      y: top,
      bottom: top + rightNote.height,
    };
  }

  const minX = Math.min(leftColLeftX, leftTipX);
  const maxX = Math.max(rightLabelX + rightColWidth, rightTipX);
  const minY = Math.min(
    -outerRadius - RING.seam,
    rightStackTop,
    leftNoteBox ? leftNoteBox.y : Infinity,
  );
  const maxY = Math.max(
    outerRadius + RING.seam,
    leftStackBottom,
    rightNoteBox ? rightNoteBox.bottom : -Infinity,
  );

  const cx = roundCoordinate(RING.pad - minX);
  const cy = roundCoordinate(RING.pad - minY);
  const shiftX = (x) => roundCoordinate(cx + x);
  const shiftY = (y) => roundCoordinate(cy + y);

  const absRightShaftEndX = shiftX(rightShaftEndX);
  const absRightTipX = shiftX(rightTipX);
  const absRightLabelX = shiftX(rightLabelX);
  const absLeftShaftEndX = shiftX(leftShaftEndX);
  const absLeftTipX = shiftX(leftTipX);
  const absLeftLabelRightX = shiftX(leftLabelRightX);

  const layers = layerGeoms.map((layer, index) => {
    const isOuter = index === count - 1;
    const rightY = shiftY(layer.rightY);
    const leftY = shiftY(layer.leftY);
    return {
      index: layer.index,
      number: layer.number,
      radius: layer.radius,
      isOuter,
      ringPath: isOuter
        ? opposingArrowRingPath(cx, cy, layer.radius, absRightShaftEndX, absRightTipX, absLeftShaftEndX, absLeftTipX)
        : singleArrowRingPath(cx, cy, layer.radius, absRightShaftEndX, absRightTipX),
      leftArrowPath: isOuter ? null : leftInnerArrowPath(cx, leftY, absLeftShaftEndX, absLeftTipX),
      highlightPath: highlightArcPath(cx, cy, layer.radius),
      numberX: cx,
      numberY: roundCoordinate(shiftY(layer.numberY) - layer.number.height / 2),
      rightLabel: layer.rightLabel,
      rightLabelX: absRightLabelX,
      rightLabelY: roundCoordinate(rightY - layer.rightLabel.height / 2),
      leftLabel: layer.leftLabel,
      leftLabelX: absLeftLabelRightX,
      leftLabelY: roundCoordinate(leftY - layer.leftLabel.height / 2),
    };
  });

  return {
    cx,
    cy,
    outerRadius,
    layers,
    leftNote: leftNoteBox ? { ...leftNoteBox, x: shiftX(leftNoteBox.x), y: shiftY(leftNoteBox.y) } : null,
    rightNote: rightNoteBox ? { ...rightNoteBox, x: shiftX(rightNoteBox.x), y: shiftY(rightNoteBox.y) } : null,
    width: evenCeil(maxX - minX + RING.pad * 2),
    height: evenCeil(maxY - minY + RING.pad * 2),
  };
}

function layerFills(count, options, theme) {
  const accent = options?.accent ?? theme.colors.accent;
  if (options?.colors === "palette") {
    return seriesColors(count, { palette: options.palette || theme.colors.palette, theme });
  }
  return rampColors(accent, count, { faintest: 0.56, theme }).reverse();
}

function SummaryNote({ note, accent, colors }) {
  const titleY = roundCoordinate(note.y + NOTE.ruleHeight + NOTE.ruleGap);
  const descY = roundCoordinate(titleY + note.title.height + NOTE.titleGap);
  return (
    <g>
      <rect
        x={note.x}
        y={note.y}
        width={NOTE.ruleWidth}
        height={NOTE.ruleHeight}
        rx={roundCoordinate(NOTE.ruleHeight / 2)}
        fill={accent}
      />
      <TextLines x={note.x} y={titleY} textLines={note.title} anchor="start" textColor={colors.strong} />
      <TextLines x={note.x} y={descY} textLines={note.description} anchor="start" textColor={colors.muted} />
    </g>
  );
}

export function OpposingSpiralLoopsBody({ layout, options }) {
  const theme = useTheme();
  const { colors } = theme;
  const fills = layerFills(layout.layers.length, options, theme);
  const shaded = theme.mode !== "dark";
  const seamStroke = RING.seam * 2;
  const coreAccent = fills[0];
  const outerAccent = fills[fills.length - 1];

  return (
    <g>
      <Surface x={0} y={0} width={layout.width} height={layout.height} border={false} />

      {/* Left-pointing inner arrows (0..N-2) emerge cleanly from behind the outermost ring. */}
      {layout.layers.slice(0, -1).map((layer) => (
        <path key={`left-arrow-${layer.index}`} d={layer.leftArrowPath} fill={fills[layer.index]} />
      ))}

      {/* Concentric spiral bands painted outermost (N-1) to innermost (0) with uniform surface seams. */}
      {[...layout.layers].reverse().map((layer) => {
        const fill = fills[layer.index];
        return (
          <g key={`ring-${layer.index}`}>
            <path
              d={layer.ringPath}
              fill="none"
              stroke={colors.surface}
              strokeWidth={seamStroke}
              strokeLinejoin="round"
            />
            <path d={layer.ringPath} fill={fill} />
            {shaded && layer.highlightPath && (
              <path
                d={layer.highlightPath}
                fill="none"
                stroke={colors.surface}
                strokeOpacity={0.22}
                strokeWidth={1.25}
                strokeLinecap="round"
              />
            )}
          </g>
        );
      })}

      {/* Step numerals centered in core 01 and stacked vertically along the lower axis of rings 02..0N. */}
      {layout.layers.map((layer) => (
        <TextLines
          key={`num-${layer.index}`}
          x={layer.numberX}
          y={layer.numberY}
          textLines={layer.number}
          anchor="middle"
          textColor={textOn(fills[layer.index])}
        />
      ))}

      {/* Paired left and right arrow labels. */}
      {layout.layers.map((layer) => (
        <g key={`labels-${layer.index}`}>
          <TextLines
            x={layer.rightLabelX}
            y={layer.rightLabelY}
            textLines={layer.rightLabel}
            anchor="start"
            textColor={colors.strong}
          />
          <TextLines
            x={layer.leftLabelX}
            y={layer.leftLabelY}
            textLines={layer.leftLabel}
            anchor="end"
            textColor={colors.strong}
          />
        </g>
      ))}

      {/* Optional opposing summary notes in the open upper-left and lower-right bays. */}
      {layout.leftNote && <SummaryNote note={layout.leftNote} accent={outerAccent} colors={colors} />}
      {layout.rightNote && <SummaryNote note={layout.rightNote} accent={coreAccent} colors={colors} />}
    </g>
  );
}

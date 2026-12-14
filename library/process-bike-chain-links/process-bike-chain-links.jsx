import React from "react";
import {
  Badge, Surface, TYPE_SCALE, TextLines, accentShade, accentTint, anyBoxesOverlap, badgeDimensions, evenCeil, itemColors,
  mixHex, roundCoordinate, scopedId, styleText, useTheme, wrapEyebrow, wrapLines,
} from "svgdiagram-ai/kit";

// Each sprocket joint holds a circular link head around a recessed disc and circular icon badge.
const SPROCKET = Object.freeze({
  outerRadius: 44,      // outer radius of each link plate's circular head
  innerPlateInset: 4.5, // inset of the stamped inner chamfer line on each link plate
  wellRadius: 31,       // radius of the recessed center disc
  bushingRadius: 27,    // radius of the fine inner bushing ring inside the well
  badgeSize: "lg",      // circular icon badge centered in the recessed well
  shadowDrop: 2.5,      // vertical contact shadow offset under overlapping plates
  strokeWidth: 1.2,     // outer edge stroke width of each link plate
});

// Concave waisted roller-chain link plates connecting consecutive sprockets along a 3-tier S-wave.
const LINK = Object.freeze({
  waistHalf: 22,        // half-width of the link plate at its narrowest midpoint
  innerWaistHalf: 17.5, // half-width of the stamped inner chamfer at its midpoint
  baseStepX: 118,       // starting horizontal pitch between consecutive sprockets
  maxStepX: 214,        // widest horizontal pitch tested to guarantee caption clearance
  stepXIncrement: 8,    // pitch search increment
  stepY: 94,            // vertical pitch between adjacent wave tiers (top, mid, bottom)
  pad: 12,              // outer margin around the measured drawing
});

// Captions sit in the open bay beside each sprocket, never crossing a link plate or neighbor caption.
const CAPTION = Object.freeze({
  maxWidth: 176,        // wrap width of a caption
  gap: 14,              // clearance between a caption and its owning sprocket rim
  bayClearance: 16,     // minimum clearance between a caption and non-owning links or captions
  bayAnchorOffset: 12,  // overhang of a tucked mid-tier caption past its sprocket center
  lineGap: 4,           // vertical gap between step number, label, and optional description
});

// Three-tier S-wave rows (0 = top, 1 = mid, 2 = bottom) for up to 6 steps, always moving left to right.
const WAVE_ROWS = Object.freeze([1, 0, 1, 2, 1, 0]);

const stepNumber = (index) => String(index + 1).padStart(2, "0");

// Exact figure-eight roller-chain link plate between two equal circles of radius `outerRadius` centered at `from` and
// `to`, bridged by two externally tangent concave circular arcs whose narrowest midpoint half-width is `waistHalf`.
function chainLinkPath(from, to, outerRadius, waistHalf) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const distance = Math.hypot(dx, dy);
  if (!(distance > outerRadius * 2)) throw new Error("Chain sprockets overlap");
  if (!(waistHalf > 0 && waistHalf < outerRadius)) throw new Error("Chain link waist must sit inside the head radius");

  const half = distance / 2;
  const concaveRadius = (half * half + waistHalf * waistHalf - outerRadius * outerRadius) / (2 * (outerRadius - waistHalf));
  const concaveOffset = waistHalf + concaveRadius;
  const span = outerRadius + concaveRadius;
  const tangentU = half * (concaveRadius / span);
  const tangentV = concaveOffset * (outerRadius / span);

  const ux = dx / distance;
  const uy = dy / distance;
  const vx = -uy;
  const vy = ux;
  const mx = (from.x + to.x) / 2;
  const my = (from.y + to.y) / 2;

  const point = (u, v) => `${roundCoordinate(mx + u * ux + v * vx)} ${roundCoordinate(my + u * uy + v * vy)}`;
  const rOut = roundCoordinate(outerRadius);
  const rConcave = roundCoordinate(concaveRadius);

  return [
    `M${point(-tangentU, tangentV)}`,
    `A${rConcave} ${rConcave} 0 0 1 ${point(tangentU, tangentV)}`,
    `A${rOut} ${rOut} 0 1 0 ${point(tangentU, -tangentV)}`,
    `A${rConcave} ${rConcave} 0 0 1 ${point(-tangentU, -tangentV)}`,
    `A${rOut} ${rOut} 0 1 0 ${point(-tangentU, tangentV)}Z`,
  ].join("");
}

// Minimum distance from a rectangle to a point.
function boxPointDistance(box, px, py) {
  const dx = Math.max(box.left - px, 0, px - box.right);
  const dy = Math.max(box.top - py, 0, py - box.bottom);
  return Math.hypot(dx, dy);
}

// Shortest distance from a point to a line segment.
function pointSegmentDistance(px, py, a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(px - a.x, py - a.y);
  const t = Math.max(0, Math.min(1, ((px - a.x) * dx + (py - a.y) * dy) / lenSq));
  return Math.hypot(px - (a.x + t * dx), py - (a.y + t * dy));
}

// Shortest distance from a rectangle's corners and mid-edges to a segment (conservatively checks clearance from link waists).
function boxSegmentDistance(box, a, b) {
  const midX = (box.left + box.right) / 2;
  const midY = (box.top + box.bottom) / 2;
  const samples = [
    [box.left, box.top], [box.right, box.top], [box.right, box.bottom], [box.left, box.bottom],
    [midX, box.top], [midX, box.bottom], [box.left, midY], [box.right, midY],
  ];
  return Math.min(...samples.map(([x, y]) => pointSegmentDistance(x, y, a, b)));
}

function captionPlacement(index, count, rows) {
  if (index === 0) return "left";
  if (index === count - 1) return "right";
  const row = rows[index];
  if (row === 0) return "above";
  if (row === 2) return "below";
  return rows[index + 1] > row ? "below-left" : "above-left";
}

function placeCaptionBox(node, caption, placement) {
  const reach = SPROCKET.outerRadius + CAPTION.gap;
  if (placement === "left") {
    const right = node.x - reach;
    const top = node.y - caption.height / 2;
    return { left: right - caption.width, right, top, bottom: top + caption.height, anchor: "end", anchorX: right };
  }
  if (placement === "right") {
    const left = node.x + reach;
    const top = node.y - caption.height / 2;
    return { left, right: left + caption.width, top, bottom: top + caption.height, anchor: "start", anchorX: left };
  }
  if (placement === "above") {
    const bottom = node.y - reach;
    const left = node.x - caption.width / 2;
    return { left, right: left + caption.width, top: bottom - caption.height, bottom, anchor: "middle", anchorX: node.x };
  }
  if (placement === "below") {
    const top = node.y + reach;
    const left = node.x - caption.width / 2;
    return { left, right: left + caption.width, top, bottom: top + caption.height, anchor: "middle", anchorX: node.x };
  }
  if (placement === "below-left") {
    const right = node.x + CAPTION.bayAnchorOffset;
    const top = node.y + reach;
    return { left: right - caption.width, right, top, bottom: top + caption.height, anchor: "end", anchorX: right };
  }
  const right = node.x + CAPTION.bayAnchorOffset;
  const bottom = node.y - reach;
  return { left: right - caption.width, right, top: bottom - caption.height, bottom, anchor: "end", anchorX: right };
}

function layoutClears(nodes, boxes) {
  const padded = boxes.map((box) => ({
    left: box.left - CAPTION.bayClearance / 2,
    right: box.right + CAPTION.bayClearance / 2,
    top: box.top - CAPTION.bayClearance / 2,
    bottom: box.bottom + CAPTION.bayClearance / 2,
  }));
  if (anyBoxesOverlap(padded)) return false;

  for (let i = 0; i < boxes.length; i++) {
    const box = boxes[i];
    for (let j = 0; j < nodes.length; j++) {
      const minGap = i === j ? CAPTION.gap - 0.5 : CAPTION.bayClearance;
      if (boxPointDistance(box, nodes[j].x, nodes[j].y) < SPROCKET.outerRadius + minGap) return false;
    }
    for (let j = 0; j < nodes.length - 1; j++) {
      const from = nodes[j];
      const to = nodes[j + 1];
      const midX = (from.x + to.x) / 2;
      const midY = (from.y + to.y) / 2;
      if (boxPointDistance(box, midX, midY) < LINK.waistHalf + CAPTION.bayClearance) return false;
      if (i !== j && i !== j + 1) {
        if (boxSegmentDistance(box, from, to) < LINK.waistHalf + CAPTION.bayClearance) return false;
      }
    }
  }
  return true;
}

export function layoutBikeChain({ steps }, measureText, options) {
  const text = styleText(options);
  const rows = WAVE_ROWS.slice(0, steps.length);
  const captions = steps.map((step, index) => {
    const wrap = (content, style) => wrapLines(content, { style, maxWidth: CAPTION.maxWidth, wordCap: Infinity, measureText });
    const number = wrapEyebrow(stepNumber(index), { maxWidth: CAPTION.maxWidth, measureText });
    const label = wrap(step.label, text.title);
    const description = step.description !== undefined ? wrap(step.description, TYPE_SCALE.body) : null;
    const width = Math.max(number.width, label.width, description ? description.width : 0);
    const height = number.height + label.height + CAPTION.lineGap + (description ? description.height + CAPTION.lineGap : 0);
    return { number, label, description, width, height };
  });

  let chosenNodes = null;
  let chosenBoxes = null;
  const widestCaption = Math.max(...captions.map(({ width }) => width));
  const maxStepX = LINK.maxStepX + Math.max(0, widestCaption - CAPTION.maxWidth);
  for (let stepX = LINK.baseStepX; stepX <= maxStepX; stepX += LINK.stepXIncrement) {
    const candidateNodes = steps.map((step, index) => ({
      index,
      icon: step.icon,
      x: index * stepX,
      y: rows[index] * LINK.stepY,
      placement: captionPlacement(index, steps.length, rows),
    }));
    const candidateBoxes = candidateNodes.map((node, index) => placeCaptionBox(node, captions[index], node.placement));
    chosenNodes = candidateNodes;
    chosenBoxes = candidateBoxes;
    if (layoutClears(candidateNodes, candidateBoxes)) break;
  }

  const plateReach = SPROCKET.outerRadius + SPROCKET.strokeWidth;
  const minX = Math.min(
    ...chosenNodes.map((node) => node.x - plateReach),
    ...chosenBoxes.map((box) => box.left),
  );
  const maxX = Math.max(
    ...chosenNodes.map((node) => node.x + plateReach),
    ...chosenBoxes.map((box) => box.right),
  );
  const minY = Math.min(
    ...chosenNodes.map((node) => node.y - plateReach),
    ...chosenBoxes.map((box) => box.top),
  );
  const maxY = Math.max(
    ...chosenNodes.map((node) => node.y + plateReach + SPROCKET.shadowDrop),
    ...chosenBoxes.map((box) => box.bottom),
  );

  const offsetX = LINK.pad - minX;
  const offsetY = LINK.pad - minY;

  const nodes = chosenNodes.map((node, index) => {
    const box = chosenBoxes[index];
    return {
      index: node.index,
      icon: node.icon,
      x: roundCoordinate(node.x + offsetX),
      y: roundCoordinate(node.y + offsetY),
      caption: captions[index],
      captionAnchor: box.anchor,
      captionX: roundCoordinate(box.anchorX + offsetX),
      captionY: roundCoordinate(box.top + offsetY),
    };
  });

  const links = nodes.slice(1).map((next, index) => ({
    index,
    outerPath: chainLinkPath(nodes[index], next, SPROCKET.outerRadius, LINK.waistHalf),
    innerPath: chainLinkPath(nodes[index], next, SPROCKET.outerRadius - SPROCKET.innerPlateInset, LINK.innerWaistHalf),
  }));

  return {
    nodes,
    links,
    width: evenCeil(maxX - minX + LINK.pad * 2),
    height: evenCeil(maxY - minY + LINK.pad * 2),
  };
}

function plateTone(accent, index, singleAccent, theme) {
  if (!singleAccent || index % 2 === 0) return accent;
  return mixHex(accent, accentShade(accent, theme), theme.mode === "dark" ? 0.24 : 0.2);
}

export function BikeChainBody({ layout, options }) {
  const theme = useTheme();
  const { colors } = theme;
  const accents = itemColors(layout.nodes.length, {
    ...options,
    accent: options.accent ?? colors.accent,
    palette: options.palette || colors.palette,
  });
  const singleAccent = options?.colors !== "palette";
  const shaded = theme.mode !== "dark";
  const badgeSize = badgeDimensions(SPROCKET.badgeSize).badgeSize;
  const lastNode = layout.nodes[layout.nodes.length - 1];
  const lastPlate = plateTone(accents[lastNode.index], lastNode.index, singleAccent, theme);
  const lastEdge = accentShade(lastPlate, theme);

  return (
    <g>
      <Surface x={0} y={0} width={layout.width} height={layout.height} border={false} />
      <defs>
        {layout.nodes.map(({ index, x, y }) => (
          <clipPath key={index} id={scopedId("chain-well", [x, y, SPROCKET.wellRadius])}>
            <circle cx={x} cy={y} r={SPROCKET.wellRadius} />
          </clipPath>
        ))}
      </defs>

      {layout.links.map(({ index, outerPath, innerPath }) => {
        const fill = plateTone(accents[index], index, singleAccent, theme);
        const edge = accentShade(fill, theme);
        return (
          <g key={`link-${index}`}>
            {shaded && (
              <path
                d={outerPath}
                transform={`translate(0 ${SPROCKET.shadowDrop})`}
                fill={colors.strong}
                fillOpacity={0.11}
              />
            )}
            <path d={outerPath} fill={fill} stroke={edge} strokeWidth={SPROCKET.strokeWidth} strokeLinejoin="round" />
            <path
              d={innerPath}
              fill="none"
              stroke={colors.surface}
              strokeOpacity={shaded ? 0.24 : 0.16}
              strokeWidth={1}
              strokeLinejoin="round"
            />
          </g>
        );
      })}

      <g>
        {shaded && (
          <circle
            cx={lastNode.x}
            cy={roundCoordinate(lastNode.y + SPROCKET.shadowDrop)}
            r={SPROCKET.outerRadius}
            fill={colors.strong}
            fillOpacity={0.11}
          />
        )}
        <circle
          cx={lastNode.x}
          cy={lastNode.y}
          r={SPROCKET.outerRadius}
          fill={lastPlate}
          stroke={lastEdge}
          strokeWidth={SPROCKET.strokeWidth}
        />
        <circle
          cx={lastNode.x}
          cy={lastNode.y}
          r={SPROCKET.outerRadius - SPROCKET.innerPlateInset}
          fill="none"
          stroke={colors.surface}
          strokeOpacity={shaded ? 0.24 : 0.16}
          strokeWidth={1}
        />
      </g>

      {layout.nodes.map(({ index, icon, x, y, caption, captionAnchor, captionX, captionY }) => {
        const accent = accents[index];
        const plate = plateTone(accent, index, singleAccent, theme);
        const shade = accentShade(accent, theme);
        const plateEdge = accentShade(plate, theme);
        const wellClip = scopedId("chain-well", [x, y, SPROCKET.wellRadius]);
        let line = captionY;
        const place = (block) => {
          const top = line;
          line += block.height + CAPTION.lineGap;
          return top;
        };

        return (
          <g key={`node-${index}`}>
            <circle cx={x} cy={y} r={SPROCKET.wellRadius} fill={colors.surface} stroke={plateEdge} strokeWidth={1.2} />
            {shaded && (
              <circle
                cx={x}
                cy={roundCoordinate(y + 1.5)}
                r={SPROCKET.wellRadius}
                fill="none"
                stroke={colors.strong}
                strokeOpacity={0.1}
                strokeWidth={2.5}
                clipPath={`url(#${wellClip})`}
              />
            )}
            <circle
              cx={x}
              cy={y}
              r={SPROCKET.bushingRadius}
              fill="none"
              stroke={accentTint(accent, theme)}
              strokeWidth={1.5}
            />
            <Badge
              icon={icon}
              size={SPROCKET.badgeSize}
              radius="full"
              borderStyle="none"
              x={roundCoordinate(x - badgeSize / 2)}
              y={roundCoordinate(y - badgeSize / 2)}
              color={accent}
            />
            <TextLines x={captionX} y={place(caption.number)} textLines={caption.number} anchor={captionAnchor} textColor={shade} />
            <TextLines x={captionX} y={place(caption.label)} textLines={caption.label} anchor={captionAnchor} textColor={colors.strong} />
            {caption.description && (
              <TextLines x={captionX} y={place(caption.description)} textLines={caption.description} anchor={captionAnchor} textColor={colors.muted} />
            )}
          </g>
        );
      })}
    </g>
  );
}

import React from "react";
import {
  Surface, Badge, BADGE_SIZES, Connector, Marker, TextLines, wrapLines,
  stackOffsets, pointOnCircle, evenAngles, evenCeil, roundCoordinate,
  placeRadialLabel, radialBounds, styleGeometry, styleText, markerExtent,
  itemColors, useTheme,
} from "svgdiagram-ai/kit";

// The radial field reserves a circular topic and outward-facing branch rails.
const RADIAL = Object.freeze({ margin: 24, hub: 150, textWidth: 174, topicWidth: 120, leafGap: 8, rail: 18, branchGap: 34, clearance: 6, wordCap: 480 });

export function layoutRadialMindMap({ topic, branches }, measureText, options) {
  const treatment = styleGeometry(options), text = styleText(options);
  const badgeSize = BADGE_SIZES[treatment.icon].badgeSize;
  const markerRadius = markerExtent(options.markerSize, options.markerKind);
  const badgeReach = badgeSize / Math.SQRT2 + RADIAL.clearance;
  const badgeHalfWidth = treatment.iconShape === "hexagon"
    ? pointOnCircle({ cx: 0, cy: 0, radius: badgeSize / 2, angle: 60 })[0]
    : badgeSize / 2;
  const wrap = (value, maxWidth, style) => wrapLines(value, {
    style, maxWidth: maxWidth * treatment.textScale, wordCap: RADIAL.wordCap * treatment.textScale, measureText,
  });
  const topicText = wrap(topic, RADIAL.topicWidth, text.title);
  const hub = evenCeil(Math.max(RADIAL.hub, Math.hypot(topicText.width + treatment.padding * 2, topicText.height + treatment.padding * 2)));
  const angles = evenAngles(branches.length, { start: 30 });
  const railReach = Math.max(RADIAL.rail, markerRadius * 2 + RADIAL.clearance);
  const blocks = branches.map((branch, index) => {
    const labelText = wrap(branch.label, RADIAL.textWidth, text.title);
    const leaves = branch.points.map(point => ({ text: wrap(point, RADIAL.textWidth, text.description) }));
    const leafHeights = leaves.map(leaf => Math.max(leaf.text.height, markerRadius * 2));
    const offsets = stackOffsets(leafHeights, Math.max(RADIAL.leafGap, treatment.gap / 2));
    const leafTop = labelText.height + treatment.gap;
    const leafHeight = leaves.length ? offsets.at(-1) + leafHeights.at(-1) : 0;
    const leafWidth = Math.max(0, ...leaves.map(leaf => leaf.text.width));
    return {
      ...branch, labelText, leaves: leaves.map((leaf, at) => ({
        ...leaf, top: leafTop + offsets[at] + (leafHeights[at] - leaf.text.height) / 2,
        center: leafTop + offsets[at] + leafHeights[at] / 2,
      })),
      leafWidth, width: Math.max(labelText.width, leaves.length ? railReach + RADIAL.clearance + leafWidth : 0),
      height: labelText.height + (leaves.length ? treatment.gap + leafHeight : 0),
      angle: angles[index], outward: angles[index] < 180,
      vertical: -Math.cos(angles[index] * Math.PI / 180),
    };
  });
  let radius = Math.max(hub / 2 + badgeReach + RADIAL.branchGap + treatment.gap,
    (badgeSize + treatment.gap) / (2 * Math.sin(Math.PI / branches.length)));
  for (const [index, block] of blocks.entries()) {
    for (const other of blocks.slice(index + 1)) {
      if (block.outward === other.outward) radius = Math.max(radius,
        ((Math.max(block.height, badgeSize) + Math.max(other.height, badgeSize)) / 2 + treatment.gap) / Math.abs(block.vertical - other.vertical));
    }
  }
  radius = evenCeil(radius);
  const positions = blocks.map(block => {
    const [radialX, y] = pointOnCircle({ cx: 0, cy: 0, radius, angle: block.angle });
    const [startX, startY] = pointOnCircle({ cx: 0, cy: 0, radius: hub / 2 + RADIAL.clearance, angle: block.angle });
    const direction = block.outward ? 1 : -1;
    const x = roundCoordinate(direction * Math.max(Math.abs(radialX), Math.abs(startX) + badgeSize / 2 + RADIAL.clearance));
    return { x, y, startX, startY, endX: roundCoordinate(x - direction * badgeHalfWidth), endY: y };
  });
  const discs = [{ x: 0, y: 0, radius: hub / 2 + RADIAL.clearance },
    ...positions.map(({ x, y }) => ({ x, y, radius: badgeReach }))];
  const placed = blocks.map((block, index) => {
    const position = positions[index];
    const { x, y } = position;
    const box = placeRadialLabel({ x, y, angle: block.outward ? 90 : 270,
      offset: badgeSize / 2 + treatment.gap, width: block.width, height: block.height, discs });
    return { ...block, ...position, ...box };
  });
  const bounds = radialBounds(placed, discs);
  const cx = roundCoordinate(RADIAL.margin - bounds.left), cy = roundCoordinate(RADIAL.margin - bounds.top);
  return {
    topicText, hub, cx, cy, treatment, badgeSize, badgeHalfWidth, markerRadius, railReach,
    branches: placed.map(branch => ({ ...branch, x: roundCoordinate(branch.x + cx), y: roundCoordinate(branch.y + cy),
      textX: roundCoordinate(branch.textX + cx), top: roundCoordinate(branch.top + cy),
      left: roundCoordinate(branch.left + cx), right: roundCoordinate(branch.right + cx),
      bottom: roundCoordinate(branch.bottom + cy),
      startX: roundCoordinate(branch.startX + cx), startY: roundCoordinate(branch.startY + cy),
      endX: roundCoordinate(branch.endX + cx), endY: roundCoordinate(branch.endY + cy),
    })),
    width: evenCeil(bounds.right - bounds.left + RADIAL.margin * 2),
    height: evenCeil(bounds.bottom - bounds.top + RADIAL.margin * 2),
  };
}

export function RadialMindMapBody({ layout: l, options }) {
  const theme = useTheme(), { colors } = theme;
  const accents = itemColors(l.branches.length, { ...options, accent: options.accent ?? colors.accent, palette: options.palette || colors.palette });
  const { treatment } = l;
  const line = { lineWidth: treatment.lineWidth, dash: treatment.dash };
  return <g>
    <Surface x={0} y={0} width={l.width} height={l.height} fill={colors.soft} border={false} finish="flat" lift={false} />
    {l.branches.map((branch, index) => <Connector key={index} x1={branch.startX} y1={branch.startY} x2={branch.endX} y2={branch.endY} route="curve" {...line} />)}
    <Surface x={l.cx - l.hub / 2} y={l.cy - l.hub / 2} width={l.hub} height={l.hub} radius="full" />
    <TextLines textLines={l.topicText} x={l.cx} y={l.cy - l.topicText.height / 2} anchor="middle" textColor={colors.strong} />
    {l.branches.map((branch, index) => {
      const direction = branch.outward ? 1 : -1;
      const railX = branch.textX;
      const labelX = treatment.centered ? railX + direction * branch.width / 2 : railX;
      const leafX = railX + direction * (l.railReach + RADIAL.clearance + (treatment.centered ? branch.leafWidth / 2 : 0));
      const anchor = treatment.centered ? "middle" : branch.outward ? "start" : "end";
      return <g key={index}>
        <Badge icon={branch.icon} size={treatment.icon} x={branch.x - l.badgeSize / 2} y={branch.y - l.badgeSize / 2}
          radius={treatment.iconRadius} shape={treatment.iconShape} shell={treatment.shell} color={accents[index]} />
        <TextLines textLines={branch.labelText} x={labelX} y={branch.top} anchor={anchor} textColor={colors.strong} />
        {branch.leaves.map((leaf, at) => <g key={at}>
          <Connector x1={railX} y1={branch.top + (at ? branch.leaves[at - 1].center + l.markerRadius : branch.labelText.height + RADIAL.clearance)}
            x2={railX} y2={branch.top + leaf.center - l.markerRadius} {...line} />
          <Connector x1={railX + direction * l.markerRadius} y1={branch.top + leaf.center}
            x2={railX + direction * l.railReach} y2={branch.top + leaf.center} {...line} />
          <Marker size={options.markerSize} kind={options.markerKind} x={railX} y={branch.top + leaf.center} color={accents[index]} />
          <TextLines textLines={leaf.text} x={leafX} y={branch.top + leaf.top} anchor={anchor} />
        </g>)}
      </g>;
    })}
  </g>;
}

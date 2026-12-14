import React from "react";
import { BADGE_SIZES, Badge, Connector, Pill, TextLines, anyBoxesOverlap, itemColors, measurePill, placeRadialLabel, pointOnCircle, radialBounds, roundCoordinate, styleGeometry, styleText, useTheme, wrapLines } from "svgdiagram-ai/kit";

const LABEL = Object.freeze({ width: 128, wordCap: 440 });
const ORBIT = Object.freeze({ clearance: 8, step: 6, attempts: 500 });
const DEGREES = 180 / Math.PI;
const box = (left, top, width, height) => ({ left, top, right: left + width, bottom: top + height });
const cornerRadius = entry => Math.max(...[entry.left, entry.right].flatMap(x => [entry.top, entry.bottom].map(y => Math.hypot(x, y))));

function placeRing(entries, radius, pill, badgeRadius, gap) {
  const labelGap = Math.asin(Math.min(0.9, (pill.width / 2 + gap) / (radius - pill.height / 2 - gap))) * DEGREES;
  const badgeGap = Math.asin((badgeRadius + ORBIT.clearance) / radius) * DEGREES;
  const span = 360 - labelGap * 2;
  const items = entries.map((entry, index) => {
    const angle = labelGap + span * (index + 0.5) / entries.length;
    const [x, y] = pointOnCircle({ cx: 0, cy: 0, radius, angle });
    const bounds = box(x - badgeRadius, y - badgeRadius, badgeRadius * 2, badgeRadius * 2);
    const label = placeRadialLabel({ x, y, angle, offset: badgeRadius + gap, width: entry.text.width, height: entry.text.height, discs: [{ x: 0, y: 0, radius: radius + gap }, { x, y, radius: badgeRadius + gap }] });
    return { ...entry, angle, x, y, bounds, label };
  });
  const labelBounds = box(-pill.width / 2, -radius - pill.height / 2, pill.width, pill.height);
  const arcs = [];
  let start = labelGap;
  for (const item of items) {
    if (item.angle - badgeGap <= start) return null;
    arcs.push({ start, end: item.angle - badgeGap });
    start = item.angle + badgeGap;
  }
  if (360 - labelGap <= start) return null;
  arcs.push({ start, end: 360 - labelGap });
  return { radius, pill, labelBounds, items, arcs };
}

export function layoutOrbit(hub, rings, satellites, measureText, options) {
  const treatment = styleGeometry(options);
  const satelliteSize = treatment.icon;
  const hubSize = { md: "lg", lg: "xl", xl: "xl" }[satelliteSize];
  const hubIconSize = BADGE_SIZES[hubSize].badgeSize;
  const badgeRadius = BADGE_SIZES[satelliteSize].badgeSize / 2;
  const gap = Math.max(ORBIT.clearance + 2, treatment.gap / 2);
  const wrap = text => wrapLines(text, { style: styleText(options).title, maxWidth: LABEL.width, wordCap: LABEL.wordCap * treatment.textScale, measureText });
  const title = wrap(hub.title);
  const hubHeight = hubIconSize + gap + title.height;
  const hubBounds = box(-Math.max(hubIconSize, title.width) / 2, -hubHeight / 2, Math.max(hubIconSize, title.width), hubHeight);
  const blocks = satellites.map((satellite, index) => ({ index, text: wrap(satellite.title), ring: satellite.ring }));
  const placed = [];
  let previousBounds = [hubBounds];
  for (let ringIndex = 0; ringIndex < rings.length; ringIndex++) {
    const pill = measurePill(rings[ringIndex], { measureText });
    const entries = blocks.filter(entry => entry.ring === ringIndex);
    let radius = Math.ceil(Math.max(...previousBounds.map(cornerRadius)) + badgeRadius + treatment.gap + pill.height / 2);
    radius = Math.max(radius, pill.width / 2 + pill.height + treatment.gap);
    let ring;
    for (let attempt = 0; attempt < ORBIT.attempts; attempt++, radius += ORBIT.step) {
      const candidate = placeRing(entries, radius, pill, badgeRadius, gap);
      if (!candidate) continue;
      const bounds = [candidate.labelBounds, ...candidate.items.flatMap(item => [item.bounds, item.label])];
      if (!anyBoxesOverlap([...previousBounds, ...bounds], ORBIT.clearance)) { ring = candidate; previousBounds.push(...bounds); break; }
    }
    if (!ring) throw new RangeError("Orbit layout could not separate its measured badges and labels");
    placed.push(ring);
  }
  const bounds = radialBounds(previousBounds, [{ x: 0, y: 0, radius: placed.at(-1).radius + treatment.lineWidth / 2 }]);
  const padding = ORBIT.clearance;
  const cx = Math.ceil(padding - bounds.left), cy = Math.ceil(padding - bounds.top);
  const shiftBox = entry => ({ ...entry, left: roundCoordinate(entry.left + cx), right: roundCoordinate(entry.right + cx), top: roundCoordinate(entry.top + cy), bottom: roundCoordinate(entry.bottom + cy) });
  return { width: Math.ceil(bounds.right + cx + padding), height: Math.ceil(bounds.bottom + cy + padding), cx, cy, treatment, hubSize, hubIconSize, hubHeight, hubBounds: shiftBox(hubBounds), satelliteSize, badgeRadius, gap, title, rings: placed.map(ring => ({ ...ring, labelBounds: shiftBox(ring.labelBounds), items: ring.items.map(item => ({ ...item, x: roundCoordinate(item.x + cx), y: roundCoordinate(item.y + cy), bounds: shiftBox(item.bounds), label: { ...shiftBox(item.label), textX: roundCoordinate(item.label.textX + cx) } })) })) };
}

export function OrbitBody({ hub, satellites, layout, options }) {
  const theme = useTheme();
  const colors = itemColors(satellites.length, { ...options, palette: options.palette || theme.colors.palette });
  const { cx, cy, rings, treatment, hubHeight, hubIconSize, badgeRadius } = layout;
  const hubTop = cy - hubHeight / 2;
  return <g>
    {rings.map((ring, index) => <g key={index}>
      {ring.arcs.map((arc, arcIndex) => <Connector key={arcIndex} route="arc" arc={{ cx, cy, radius: ring.radius, ...arc }} lineWidth={treatment.lineWidth} dash={treatment.dash} />)}
      <Pill pill={ring.pill} x={ring.labelBounds.left} y={ring.labelBounds.top} color={options.accent || theme.colors.accent} variant="tint" />
    </g>)}
    <Badge icon={hub.icon} size={layout.hubSize} x={cx - hubIconSize / 2} y={hubTop} radius="full" shell={treatment.shell} color={options.accent || theme.colors.accent} />
    <TextLines textLines={layout.title} x={cx} y={hubTop + hubIconSize + layout.gap} anchor="middle" />
    {rings.flatMap(ring => ring.items).map(item => <g key={item.index}>
      <Badge icon={satellites[item.index].icon} size={layout.satelliteSize} x={item.x - badgeRadius} y={item.y - badgeRadius} radius="full" shell={treatment.shell} color={colors[item.index]} />
      <TextLines textLines={item.text} x={item.label.textX} y={item.label.top} anchor={item.label.anchor} />
    </g>)}
  </g>;
}

import React from "react";
import {
  englishLabels,
  Connector, LegendItem, SolidShadow, StyleSolid, Surface, TYPE_SCALE, TextLines, accentShade, amountFormatter, boxFaces, contactShadow, evenCeil,
  extrusionFaces, intersectParts, isometricProjection, legendColumns, measureLegendItem, measureLines, mixHex, roundCoordinate, styleGeometry, styleText,
  sumAmounts, useTheme, valuePosition, wrapLines,
} from "svgdiagram-ai/kit";

// A dimetric view, flatter than isometric, so a long climbing belt stays compact on the page.
const VIEW = Object.freeze({ unitX: 1, unitY: 0.5, unitZ: 1 });
// The belt climbs at a fixed angle; its loop wraps two drums of this radius and is a crate wide plus a margin each side.
// lead and tail run from the drum axles to the first and last crate; each drum's arc is sampled in arcSteps.
const BELT = Object.freeze({ incline: (11 * Math.PI) / 180, radius: 11, margin: 12, lead: 30, tail: 40, arcSteps: 12 });
// Floor height of the front drum's axle: the shortest legs stand there.
const FRONT_AXLE = 46;
// A crate: length along the belt, width across it, and the height (square to the belt) of the largest running total.
// Crates start minGap apart and move apart in pitchStep until every stage card clears its neighbours.
const CRATE = Object.freeze({ length: 58, width: 52, height: 150, minGap: 30, pitchStep: 4, contactSpread: 2 });
// The side rail on the belt's near edge, the roller and drum hubs bolted to it (sampled in hubSteps), and the legs.
const RAIL = Object.freeze({ thickness: 4, halfHeight: 6, rollerPitch: 44, hub: 4.5, drumHub: 8, bolt: 1.6, hubSteps: 20 });
const LEG = Object.freeze({ size: 7, contactSpread: 3, positions: [0.06, 0.5, 0.94] });
// A flow chevron lying on the belt after each crate: half its span across the belt, its point's reach, its thickness.
const CHEVRON = Object.freeze({ halfSpan: 13, reach: 7, thickness: 4.5 });
// A stage card hangs up and left of its crate, tuck past the leader that drops into the crate's top.
const CARD = Object.freeze({ maxWidth: 132, wordCap: Infinity, paddingX: 10, paddingY: 7, rowGap: 3, valueGap: 5, leader: 18, tuck: 14, clearance: 8 });
// Carried layers alternate between two tints of the accent so each earlier stage stays its own band.
const CARRIED_TINTS = Object.freeze([0.5, 0.66]);
const KEY = Object.freeze({ maxWidth: 220, gap: 6, padding: 10 });
const MARGIN = 2;

const SIN = Math.sin(BELT.incline), COS = Math.cos(BELT.incline);
const BELT_WIDTH = CRATE.width + 2 * BELT.margin;

// A point in the belt's own frame, s along the belt from the front axle (climbing) and h square to it (up), as floor
// [v, z]: the belt climbs toward -v, up and to the right on the page.
const beltPoint = (s, h) => [-s * COS + h * SIN, FRONT_AXLE + s * SIN + h * COS];

// Each running total from the original values, never from a rounded earlier total.
export function runningTotals(stages) {
  return stages.map((_, index) => sumAmounts(stages.slice(0, index + 1).map((stage) => stage.value)));
}

// The loop of the belt around both drums, as a [v, z] ring: over the top, round the far drum, back underneath, round
// the near drum.
function loopRing(length) {
  const arc = (centerS, from, to) => Array.from({ length: BELT.arcSteps + 1 }, (_, step) => {
    const angle = ((from + ((to - from) * step) / BELT.arcSteps) * Math.PI) / 180;
    return beltPoint(centerS + BELT.radius * Math.cos(angle), BELT.radius * Math.sin(angle));
  });
  return [...arc(length, 90, -90), ...arc(0, 270, 90)];
}

const beltRectangle = (s0, s1, h0, h1) => [beltPoint(s0, h0), beltPoint(s1, h0), beltPoint(s1, h1), beltPoint(s0, h1)];

// A solid whose [v, z] profile runs across the belt from u to u + width, as StyleSolid faces under the shared light:
// faces turned up take the lit top, faces turned toward the viewer's end take the base color, and the near cap
// (facing +u) is the shaded side. The profile is extruded along u by treating u as extrusionFaces' height.
function acrossSolid(project, ring, u, width) {
  const faces = extrusionFaces(([v, z, across]) => project([across, v, z]), [ring], u, width);
  const upward = faces.sides.filter((side) => side.facing === "left");
  if (upward.length !== 1) throw new Error("An across-belt solid shows exactly one upward run");
  return {
    top: upward[0].points,
    sides: [
      ...faces.sides.filter((side) => side.facing === "right").map((side) => ({ facing: "left", points: side.points })),
      { facing: "right", points: faces.top },
    ],
  };
}

const pointsOf = (faces) => [faces.top, ...(faces.sides ? faces.sides.map((side) => side.points) : [faces.left, faces.right])].flat();
const boundsOf = (points) => ({
  left: Math.min(...points.map(([x]) => x)), top: Math.min(...points.map(([, y]) => y)),
  right: Math.max(...points.map(([x]) => x)), bottom: Math.max(...points.map(([, y]) => y)),
});
const overlaps = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
const grow = (box, by) => ({ left: box.left - by, top: box.top - by, right: box.right + by, bottom: box.bottom + by });

function measureCards(stages, totals, format, text, measureText, localize) {
  return stages.map((stage, index) => {
    const name = wrapLines(stage.name, { style: text.title, maxWidth: CARD.maxWidth, wordCap: CARD.wordCap, measureText });
    const added = measureLines([`+${format(stage.value)}`], { style: TYPE_SCALE.smallStrong, measureText });
    const total = measureLines([localize("of {0}", [format(totals[index])])], { style: TYPE_SCALE.small, measureText });
    const rowWidth = added.width + CARD.valueGap + total.width;
    return {
      name, added, total,
      width: evenCeil(Math.max(name.width, rowWidth) + 2 * CARD.paddingX),
      height: evenCeil(name.height + CARD.rowGap + added.height + 2 * CARD.paddingY),
    };
  });
}

// Every solid, shadow and card for crates pitch apart along the belt, under project.
function place(project, { stages, totals, levels, cards, pitch }) {
  const length = BELT.lead + (stages.length - 1) * pitch + CRATE.length + BELT.tail;
  const at = (u, s, h) => project([u, ...beltPoint(s, h)]);
  const loop = loopRing(length);
  const belt = acrossSolid(project, loop, 0, BELT_WIDTH);
  const rail = acrossSolid(project, beltRectangle(0, length, -RAIL.halfHeight, RAIL.halfHeight), BELT_WIDTH, RAIL.thickness);
  const railFace = BELT_WIDTH + RAIL.thickness;
  const disc = (s, radius) => Array.from({ length: RAIL.hubSteps }, (_, step) => {
    const angle = (step * 2 * Math.PI) / RAIL.hubSteps;
    return at(railFace, s + radius * Math.cos(angle), radius * Math.sin(angle));
  });
  const rollers = Math.max(1, Math.round(length / RAIL.rollerPitch));
  const hubs = Array.from({ length: rollers + 1 }, (_, index) => {
    const s = (length * index) / rollers, drum = index === 0 || index === rollers;
    return { outline: disc(s, drum ? RAIL.drumHub : RAIL.hub), center: at(railFace, s, 0) };
  });

  // Legs stand on the floor under both edges of the belt, each reaching the belt's centerline at its station.
  const legs = LEG.positions.flatMap((share) => {
    const [v, z] = beltPoint(length * share, 0);
    return [-RAIL.thickness - LEG.size, railFace].map((u) => {
      const footprint = [[u, v - LEG.size / 2], [u + LEG.size, v - LEG.size / 2], [u + LEG.size, v + LEG.size / 2], [u, v + LEG.size / 2]];
      return {
        near: u > 0,
        faces: boxFaces(project, [u, v - LEG.size / 2, 0], [LEG.size, LEG.size, z]),
        contact: contactShadow(project, footprint, 0, LEG.contactSpread),
      };
    });
  });
  const loopV = loop.map(([v]) => v);
  const floorShadow = [[0, Math.min(...loopV)], [BELT_WIDTH, Math.min(...loopV)], [BELT_WIDTH, Math.max(...loopV)], [0, Math.max(...loopV)]]
    .map(([u, v]) => project([u, v, 0]));

  const u0 = BELT.margin, u1 = u0 + CRATE.width;
  const crates = stages.map((stage, index) => {
    const s0 = BELT.lead + index * pitch, s1 = s0 + CRATE.length;
    const layers = levels.slice(0, index + 1).flatMap((top, layer) => {
      const bottom = layer ? levels[layer - 1] : 0;
      if (top === bottom) return [];
      return [{ added: layer === index, tint: CARRIED_TINTS[layer % 2], faces: acrossSolid(project, beltRectangle(s0, s1, BELT.radius + bottom, BELT.radius + top), u0, CRATE.width) }];
    });
    const height = BELT.radius + levels[index];
    const anchor = at((u0 + u1) / 2, (s0 + s1) / 2, height);
    const crown = layers.length ? Math.min(...layers.flatMap((layer) => pointsOf(layer.faces)).map(([, y]) => y)) : anchor[1];
    const card = cards[index];
    const right = anchor[0] + CARD.tuck, bottom = crown - CARD.leader;
    const contact = [[u0, s0], [u1, s0], [u1, s1], [u0, s1]]
      .map(([u, s], corner) => [u + (corner === 1 || corner === 2 ? 1 : -1) * CRATE.contactSpread, s + (corner >= 2 ? 1 : -1) * CRATE.contactSpread])
      .map(([u, s]) => at(u, s, BELT.radius));
    // The chevron sits midway along the free belt after the crate: the gap to the next crate, or to the far drum.
    const free = index === stages.length - 1 ? BELT.tail - BELT.radius : pitch - CRATE.length;
    const chevronStart = s1 + (free - CHEVRON.reach - CHEVRON.thickness) / 2;
    const chevron = [[-1, 0, 0], [0, 1, 0], [1, 0, 0], [1, 0, 1], [0, 1, 1], [-1, 0, 1]]
      .map(([side, tip, back]) => at(BELT_WIDTH / 2 + side * CHEVRON.halfSpan, chevronStart + tip * CHEVRON.reach + back * CHEVRON.thickness, BELT.radius));
    return {
      layers, contact, chevron,
      box: layers.length ? boundsOf(layers.flatMap((layer) => pointsOf(layer.faces))) : null,
      leader: { x: anchor[0], y1: bottom, y2: anchor[1] },
      card: { ...card, x: roundCoordinate(right - card.width), y: roundCoordinate(bottom - card.height) },
    };
  });
  return { belt, rail, hubs, legs, floorShadow, crates };
}

const cardBox = (card) => ({ left: card.x, top: card.y, right: card.x + card.width, bottom: card.y + card.height });

// Whether any stage card comes within clearance of another card or of another stage's crate.
function cardsCollide(crates) {
  return crates.some((crate, index) => {
    const own = grow(cardBox(crate.card), CARD.clearance);
    return crates.some((other, otherIndex) => otherIndex !== index && ((other.box && overlaps(own, other.box)) || overlaps(own, cardBox(other.card))));
  });
}

export function layoutInclineConveyor({ stages, prefix, suffix }, measureText, options, localize = englishLabels) {
  const text = styleText(options);
  const totals = runningTotals(stages);
  const highest = totals.at(-1);
  const levels = totals.map((total) => roundCoordinate(valuePosition(total, 0, highest) * CRATE.height));
  const format = amountFormatter([...stages.map((stage) => stage.value), ...totals], { prefix, suffix }, localize.language);
  const cards = measureCards(stages, totals, format, text, measureText, localize);
  const origin = isometricProjection({ x: 0, y: 0, ...VIEW });

  let pitch = CRATE.length + CRATE.minGap;
  while (cardsCollide(place(origin, { stages, totals, levels, cards, pitch }).crates)) pitch += CRATE.pitchStep;

  const key = [localize("Added at the stage"), localize("Carried from earlier stages")].map((label) => measureLegendItem({ label }, { size: "sm", maxWidth: KEY.maxWidth, measureText }));
  const keyColumns = legendColumns(key);
  const keySize = { width: evenCeil(keyColumns.width + 2 * KEY.padding), height: evenCeil(key.reduce((sum, item) => sum + item.height, 0) + KEY.gap + 2 * KEY.padding) };

  const draft = place(origin, { stages, totals, levels, cards, pitch });
  const points = [
    ...pointsOf(draft.belt), ...pointsOf(draft.rail), ...draft.floorShadow,
    ...draft.legs.flatMap((leg) => [...pointsOf(leg.faces), ...leg.contact]),
    ...draft.crates.flatMap((crate) => [...crate.layers.flatMap((layer) => pointsOf(layer.faces)), [crate.card.x, crate.card.y], [crate.card.x + crate.card.width, crate.card.y + crate.card.height]]),
  ];
  const bounds = boundsOf(points);
  // The key sits in the empty corner above the belt's low end, unless a card or crate reaches it; then above everything.
  const corner = { left: bounds.left, top: bounds.top, right: bounds.left + keySize.width, bottom: bounds.top + keySize.height };
  const taken = draft.crates.flatMap((crate) => [cardBox(crate.card), ...(crate.box ? [crate.box] : [])]);
  const keyFits = !taken.some((box) => overlaps(grow(corner, CARD.clearance), box));
  const keyAt = keyFits ? { x: bounds.left, y: bounds.top } : { x: bounds.left, y: bounds.top - keySize.height - CARD.clearance };
  const minX = bounds.left, minY = Math.min(bounds.top, keyAt.y);
  const project = isometricProjection({ x: MARGIN - minX, y: MARGIN - minY, ...VIEW });
  const shift = ([x, y]) => [x + MARGIN - minX, y + MARGIN - minY];
  return {
    width: evenCeil(Math.max(bounds.right, keyAt.x + keySize.width) - minX + 2 * MARGIN),
    height: evenCeil(bounds.bottom - minY + 2 * MARGIN),
    format,
    key: { items: key, columns: keyColumns, ...keySize, x: shift([keyAt.x, keyAt.y])[0], y: shift([keyAt.x, keyAt.y])[1] },
    ...place(project, { stages, totals, levels, cards, pitch }),
  };
}

const polygon = (points) => points.map((point) => point.join(",")).join(" ");

export function InclineConveyorBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const accent = options.accent ?? colors.accent;
  const light = theme.mode === "dark" ? colors.strong : colors.surface;
  const treatment = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const rubber = mixHex(colors.muted, colors.strong, 0.35);
  const steel = mixHex(colors.line, colors.muted, 0.35);
  const hubFill = mixHex(steel, light, 0.45), bolt = mixHex(steel, colors.strong, 0.35);
  const carried = (tint) => mixHex(accent, colors.surface, tint);
  const ink = accentShade(accent, theme);
  const legs = (near) => layout.legs.filter((leg) => leg.near === near).map((leg, index) => <StyleSolid key={index} faces={leg.faces} color={steel} treatment={treatment} />);

  return <g>
    <SolidShadow kind="cast" points={layout.floorShadow} />
    {layout.legs.map((leg, index) => <SolidShadow key={index} kind="contact" points={leg.contact} />)}
    {legs(false)}
    <StyleSolid faces={layout.belt} color={rubber} treatment={treatment} />
    <StyleSolid faces={layout.rail} color={steel} treatment={treatment} />
    {layout.hubs.map((hub, index) => <g key={index}>
      <polygon points={polygon(hub.outline)} fill={hubFill} stroke={bolt} strokeOpacity={0.4} strokeWidth={1} />
      <circle cx={hub.center[0]} cy={hub.center[1]} r={RAIL.bolt} fill={bolt} />
    </g>)}
    {legs(true)}
    {layout.crates.map((crate, index) => <g key={index}>
      <polygon points={polygon(crate.chevron)} fill={light} fillOpacity={0.4} />
      <SolidShadow kind="contact" points={crate.contact} />
    </g>)}
    {[...layout.crates].reverse().map((crate, index) => <g key={index}>
      {crate.layers.map((layer, layerIndex) => <StyleSolid key={layerIndex} faces={layer.faces} color={layer.added ? accent : carried(layer.tint)} treatment={treatment} />)}
    </g>)}
    {layout.crates.map((crate, index) => {
      const { card, leader } = crate;
      const rowY = card.y + CARD.paddingY + card.name.height + CARD.rowGap;
      return <g key={index}>
        <Connector x1={leader.x} y1={leader.y1} x2={leader.x} y2={leader.y2} />
        <circle cx={leader.x} cy={leader.y2} r={2.5} fill={ink} />
        <Surface x={card.x} y={card.y} width={card.width} height={card.height} />
        <TextLines textLines={card.name} x={card.x + CARD.paddingX} y={card.y + CARD.paddingY} textColor={colors.strong} />
        <TextLines textLines={card.added} x={card.x + CARD.paddingX} y={rowY} textColor={ink} />
        <TextLines textLines={card.total} x={card.x + CARD.paddingX + card.added.width + CARD.valueGap} y={rowY} textColor={colors.muted} />
      </g>;
    })}
    <Surface x={layout.key.x} y={layout.key.y} width={layout.key.width} height={layout.key.height} />
    {layout.key.items.map((item, index) => <LegendItem
      key={index}
      legendItem={item}
      columns={layout.key.columns}
      x={layout.key.x + KEY.padding}
      y={layout.key.y + KEY.padding + index * (layout.key.items[0].height + KEY.gap)}
      color={index === 0 ? accent : carried(CARRIED_TINTS[0])}
    />)}
  </g>;
}

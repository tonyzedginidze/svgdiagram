import React from "react";
import {
  BADGE_SIZES, Badge, LegendItem, STATUS_TONES, SolidShadow, StyleSolid, TYPE_SCALE, TextLines, accentShade, contactShadow, evenCeil, extrusionFaces, intersectParts,
  legendColumns, measureBadgeLabel, measureLegendItem, mixHex, roundCoordinate, spreadLabels, styleGeometry, styleText, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// The oblique view: u runs right, z up, and depth v toward the viewer, so a card's far end shows up and to the right
// by recede.x and recede.y page px per unit of depth.
const VIEW = Object.freeze({ recede: Object.freeze({ x: 0.42, y: 0.3 }) });
// Every card is length long, thick and deep (its width, receding); leaning cards tilt lean degrees from upright with
// their upper inner corners touch apart, and neighbouring tents stand footGap apart. A bridging card is flatGap shorter
// than the pitch, so two bridges meeting over one tent leave a seam.
const CARD = Object.freeze({ length: 118, thickness: 5, depth: 64, lean: 24, touch: 1, footGap: 10, flatGap: 4 });
// A contact shadow reaches spread units around each foot; stable cards are mixed pastel toward the card surface.
const SHADE = Object.freeze({ spread: 2, pastel: 0.45 });
// Each tent's number sits lift px above its floor in the opening; labels stand gap px beside the house in columns
// text wide, a numbered badge then the text textGap past it, spread px apart; the key sits keyGap below.
const LABEL = Object.freeze({ badge: "sm", lift: 12, gap: 36, text: 200, textGap: 10, titleGap: 2, spread: 14, keyGap: 26, keyItemGap: 28, keyWidth: 200 });

const lean = (CARD.lean * Math.PI) / 180;
const reach = { across: CARD.touch + CARD.length * Math.sin(lean) + CARD.thickness * Math.cos(lean), rise: CARD.length * Math.cos(lean) + CARD.thickness * Math.sin(lean) };
const PITCH = 2 * reach.across + CARD.footGap;
const LEVEL_HEIGHT = reach.rise + CARD.thickness;

const pageProjection = (x, y) => ([u, v, z]) => [roundCoordinate(x + u - VIEW.recede.x * (CARD.depth - v)), roundCoordinate(y - z - VIEW.recede.y * (CARD.depth - v))];
// Cards are drawn as cross-sections in [u, z] extruded along depth v, from the back (0) to the front (depth).
const profileView = (project) => ([u, z, v]) => project([u, v, z]);

// The [u, z] cross-sections of one tent standing on floor z at center: two cards leaning together, their upper inner
// corners touch apart at the apex, their lower inner corners on the floor.
function tentProfiles(center, floor) {
  const along = [Math.sin(lean), Math.cos(lean)], out = [Math.cos(lean), Math.sin(lean)];
  const card = (side) => {
    const innerTop = [center + side * CARD.touch, floor + CARD.length * Math.cos(lean)];
    const outerTop = [innerTop[0] + side * out[0] * CARD.thickness, innerTop[1] + out[1] * CARD.thickness];
    const down = [side * along[0] * CARD.length, -along[1] * CARD.length];
    return [[innerTop[0] + down[0], innerTop[1] + down[1]], innerTop, outerTop, [outerTop[0] + down[0], outerTop[1] + down[1]]];
  };
  return [card(-1), card(1)];
}

// A card's faces with the shared light: its front cross-section takes the base color as a front (+v) face, the largest
// upward side is its top, and the rest keep their shading.
function cardFaces(project, profile) {
  const faces = extrusionFaces(profileView(project), [profile], 0, CARD.depth);
  const upward = faces.sides.filter((side) => side.facing === "left");
  const area = (points) => Math.abs(points.reduce((sum, [x, y], index) => {
    const [nextX, nextY] = points[(index + 1) % points.length];
    return sum + x * nextY - nextX * y;
  }, 0)) / 2;
  const top = upward.reduce((largest, side) => (area(side.points) > area(largest.points) ? side : largest), upward[0]);
  return {
    front: faces.top,
    faces: { top: top.points, sides: [...faces.sides.filter((side) => side !== top), { facing: "left", points: faces.top }] },
  };
}

const partsArea = (parts) => parts.reduce((sum, rings) => sum + rings.reduce((ringSum, ring, index) => {
  const area = Math.abs(ring.reduce((total, [x, y], at) => {
    const [nextX, nextY] = ring[(at + 1) % ring.length];
    return total + x * nextY - nextX * y;
  }, 0)) / 2;
  return ringSum + (index ? -area : area);
}, 0), 0);

// Back to front: a card whose receding faces pass behind another card's front paints first.
function paintOrder(cards) {
  const covers = cards.map((card) => cards.map((other) => other !== card
    && [card.faces.top, ...card.faces.sides.map((side) => side.points)].some((face) => partsArea(intersectParts(face, other.front)) > 1)));
  const order = [], painted = new Set();
  while (order.length < cards.length) {
    const next = cards.findIndex((_, index) => !painted.has(index) && cards.every((__, other) => painted.has(other) || other === index || !covers[other][index]));
    if (next < 0) throw new Error("House of cards has no back-to-front paint order");
    painted.add(next);
    order.push(next);
  }
  return order.map((index) => cards[index]);
}

function stackStatus(components, fragile) {
  const status = new Map([[fragile, "fragile"]]);
  let changed = true;
  while (changed) {
    changed = false;
    components.forEach((component) => {
      if (!status.has(component.name) && component.restsOn?.some((name) => status.has(name))) {
        status.set(component.name, "atRisk");
        changed = true;
      }
    });
  }
  return status;
}

// The tents' [u, z] positions: the base PITCH apart, each level above centered over the gap it bridges.
function tentPositions(levels) {
  const positions = new Map();
  levels.forEach((level, depth) => level.names.forEach((name, index) => {
    const below = levels[depth - 1]?.names;
    const center = depth ? (positions.get(below[level.gaps[index]]).center + positions.get(below[level.gaps[index] + 1]).center) / 2 : index * PITCH;
    positions.set(name, { center, floor: depth * LEVEL_HEIGHT, level: depth });
  }));
  return positions;
}

export function layoutHouseOfCards({ components, levels, fragile, fragileLabel, atRiskLabel }, measureText, options) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const badgeSize = BADGE_SIZES[LABEL.badge].badgeSize;
  const status = stackStatus(components, fragile);
  const positions = tentPositions(levels);
  const order = levels.flatMap((level) => level.names).reverse();
  const numberOf = new Map([...levels].reverse().flatMap((level) => level.names).map((name, index) => [name, index + 1]));

  const houseAt = (project) => {
    const tents = order.map((name) => {
      const { center, floor } = positions.get(name);
      return { name, cards: tentProfiles(center, floor).map((profile) => cardFaces(project, profile)) };
    });
    const feetOf = (name) => {
      const { center, floor } = positions.get(name);
      return [-1, 1].map((side) => {
        const foot = center + side * (CARD.touch + CARD.length * Math.sin(lean)), half = CARD.thickness / 2;
        return contactShadow(project, [[foot - half, SHADE.spread], [foot + half, SHADE.spread], [foot + half, CARD.depth - SHADE.spread], [foot - half, CARD.depth - SHADE.spread]], floor, SHADE.spread);
      });
    };
    const bridges = levels.slice(1).flatMap((level, at) => level.names.map((name) => {
      const { center, floor } = positions.get(name), length = PITCH - CARD.flatGap;
      const profile = [[center - length / 2, floor - CARD.thickness], [center + length / 2, floor - CARD.thickness], [center + length / 2, floor], [center - length / 2, floor]];
      return { name, level: at + 1, card: cardFaces(project, profile), feet: feetOf(name) };
    }));
    const feet = levels[0].names.flatMap(feetOf);
    const points = [...tents.flatMap((tent) => tent.cards), ...bridges.map((bridge) => bridge.card)].flatMap((card) => [card.faces.top, ...card.faces.sides.map((side) => side.points)]).flat();
    const extent = { minX: Math.min(...points.map(([x]) => x)), maxX: Math.max(...points.map(([x]) => x)), minY: Math.min(...points.map(([, y]) => y)), maxY: Math.max(...points.map(([, y]) => y)) };
    return { tents, bridges, feet, extent };
  };

  const texts = new Map(components.map((component) => {
    const title = wrapLines(component.name, { style: style.title, maxWidth: LABEL.text, wordCap: Infinity, measureText });
    const description = wrapLines(component.description, { style: TYPE_SCALE.small, maxWidth: LABEL.text, wordCap: Infinity, measureText });
    return [component.name, {
      title, description, number: measureBadgeLabel(String(numberOf.get(component.name)), { size: LABEL.badge, measureText }),
      width: Math.ceil(Math.max(title.width, description.width)) + badgeSize + LABEL.textGap,
      height: Math.max(badgeSize, title.height + LABEL.titleGap + description.height),
    }];
  }));

  // Tents left of the house's middle label on the left, right of it on the right; a middle tent joins the shorter column.
  const middle = (Math.max(...[...positions.values()].map((place) => place.center))) / 2;
  const sides = new Map(), columnHeight = { [-1]: 0, [1]: 0 };
  [...levels].reverse().forEach((level) => level.names.forEach((name) => {
    const offset = positions.get(name).center - middle;
    const side = Math.abs(offset) < 1 ? (columnHeight[-1] <= columnHeight[1] ? -1 : 1) : Math.sign(offset);
    sides.set(name, side);
    columnHeight[side] += texts.get(name).height;
  }));
  const columnWidth = (side) => Math.max(0, ...[...sides].filter(([, at]) => at === side).map(([name]) => texts.get(name).width));
  const leftWidth = columnWidth(-1) + LABEL.gap, rightWidth = columnWidth(1) + LABEL.gap;

  const draft = houseAt(pageProjection(0, 0)).extent;
  const project = pageProjection(padding + leftWidth - draft.minX, padding - draft.minY);
  const house = houseAt(project);
  const { extent } = house;

  const labels = [-1, 1].flatMap((side) => {
    const members = [...sides].filter(([, at]) => at === side).map(([name]) => name);
    const centerOf = (name) => {
      const { center, floor } = positions.get(name);
      return project([center, CARD.depth, floor + LEVEL_HEIGHT * 0.4])[1];
    };
    const tops = spreadLabels(members.map((name) => ({ center: centerOf(name), height: texts.get(name).height })), { top: padding, gap: LABEL.spread });
    return members.map((name, index) => {
      const text = texts.get(name), y = tops[index];
      const badgeX = side < 0 ? padding : extent.maxX + LABEL.gap;
      return {
        name, text, top: y, badgeX: roundCoordinate(badgeX), badgeY: roundCoordinate(y + (text.height - badgeSize) / 2),
        textX: roundCoordinate(badgeX + badgeSize + LABEL.textGap),
        titleY: roundCoordinate(y + (text.height - text.title.height - LABEL.titleGap - text.description.height) / 2),
      };
    });
  });

  const numbers = order.map((name) => {
    const { center, floor } = positions.get(name);
    const [x, y] = project([center, CARD.depth, floor + LABEL.lift]);
    return { name, x: roundCoordinate(x - badgeSize / 2), y: roundCoordinate(y - badgeSize), label: texts.get(name).number };
  });

  const keyItems = [["fragile", fragileLabel], ["atRisk", atRiskLabel]].map(([kind, label]) => ({ kind, item: measureLegendItem({ label }, { maxWidth: LABEL.keyWidth, measureText }) }));
  const keyWidth = keyItems.reduce((sum, { item }) => sum + item.width, 0) + LABEL.keyItemGap * (keyItems.length - 1);
  const contentBottom = Math.max(extent.maxY, ...labels.map((label) => label.top + label.text.height));
  const keyTop = roundCoordinate(contentBottom + LABEL.keyGap);
  let keyX = roundCoordinate((extent.minX + extent.maxX - keyWidth) / 2);
  const key = keyItems.map(({ kind, item }) => {
    const placed = { kind, item, x: keyX, y: keyTop };
    keyX = roundCoordinate(keyX + item.width + LABEL.keyItemGap);
    return placed;
  });
  const keyHeight = Math.max(...keyItems.map(({ item }) => item.height));
  const width = evenCeil(Math.max(extent.maxX + rightWidth, keyX) + padding);

  return {
    width, height: evenCeil(keyTop + keyHeight + padding),
    cards: paintOrder([
      ...house.tents.flatMap((tent) => tent.cards.map((card) => ({ ...card, name: tent.name, kind: "tent" }))),
      ...house.bridges.map((bridge) => ({ ...bridge.card, name: bridge.name, kind: "bridge", feet: bridge.feet })),
    ]),
    feet: house.feet, status: Object.fromEntries(status), numbers, labels, key,
  };
}

function useTones(options) {
  const theme = useTheme();
  const stable = options.accent ?? theme.colors.accent;
  return {
    stable: mixHex(stable, theme.colors.surface, SHADE.pastel), stableInk: stable,
    fragile: STATUS_TONES.negative, atRisk: STATUS_TONES.warning, bridge: theme.colors.rule,
  };
}

export function HouseOfCardsBody({ layout, options }) {
  const theme = useTheme();
  const tones = useTones(options);
  const toneOf = (name) => tones[layout.status[name]] ?? tones.stable;
  const inkOf = (name) => (layout.status[name] ? toneOf(name) : tones.stableInk);
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  return <g>
    {layout.feet.map((points, index) => <SolidShadow key={index} points={points} kind="contact" />)}
    {layout.cards.map((card, index) => <g key={index}>
      <StyleSolid faces={card.faces} color={card.kind === "bridge" ? tones.bridge : toneOf(card.name)} treatment={paint} />
      {card.feet?.map((points, at) => <SolidShadow key={at} points={points} kind="contact" />)}
    </g>)}
    {layout.numbers.map((number) => <Badge key={number.name} label={number.label} size={LABEL.badge} x={number.x} y={number.y} color={inkOf(number.name)} variant="solid" />)}
    {layout.labels.map((label) => <g key={label.name}>
      <Badge label={label.text.number} size={LABEL.badge} x={label.badgeX} y={label.badgeY} color={inkOf(label.name)} variant="solid" />
      <TextLines textLines={label.text.title} x={label.textX} y={label.titleY} textColor={layout.status[label.name] ? accentShade(toneOf(label.name), theme) : theme.colors.strong} />
      <TextLines textLines={label.text.description} x={label.textX} y={label.titleY + label.text.title.height + LABEL.titleGap} textColor={theme.colors.muted} />
    </g>)}
    {layout.key.map(({ kind, item, x, y }) => <LegendItem key={kind} legendItem={item} x={x} y={y} color={tones[kind]} columns={legendColumns([item])} />)}
  </g>;
}

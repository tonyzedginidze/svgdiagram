import React from "react";
import {
  englishLabels,
  Badge, BADGE_SIZES, Connector, LegendItem, SolidShadow, StyleShape, StyleSolid, Surface, TYPE_SCALE, TextLines, accentShade, accentTint, castShadow, contactShadow, evenCeil,
  extrusionFaces, insidePolygon, measureBadgeLabel, measureLegendItem, mixHex, roundCoordinate, scopedId, segmentBoxRange, spreadLabels, styleGeometry, styleText, useTheme,
  wrapLines,
} from "svgdiagram-ai/kit";

// The board is seen from above and in front: each unit of depth (v, toward the viewer) drops squash px and shifts shear
// px left, so the board's front and right edges show.
const VIEW = Object.freeze({ squash: 0.58, shear: 0.22 });
// The board slab is thickness tall; its frame is frame wide and rises rise above the cork; the cork keeps margin clear
// around the outermost pins.
const BOARD = Object.freeze({ thickness: 16, frame: 16, rise: 6, margin: 34 });
// Pushpin parts as [radius, base, height] above the cork, each sampled on segments; strings tie round the body at tie,
// and the contact shadow spreads contact beyond the flange.
const PIN = Object.freeze({
  parts: Object.freeze({ needle: [1.6, 0, 5], flange: [10, 5, 4], body: [5, 9, 13], head: [9.5, 22, 8] }), tie: 16, segments: 20, contact: 2,
});
// A string sags sag of its floor length, at most maxSag; its cord is width wide with a core highlight; its shadow falls
// on the cork at shadow opacity.
const STRING = Object.freeze({ sag: 0.05, maxSag: 14, width: 2.4, core: 0.9, shadow: 0.12, shade: 0.28, lit: 0.5 });
// Conclusion pins stand on the smallest circle, in step units, whose loop clears the conclusion text (wrapped at text
// px) by clearance px, trying turns rotations of the loop; the other pins stand on a ring gap units further out.
const LOOP = Object.freeze({ text: 150, clearance: 10, step: 4, turns: 12, gap: 84, radius: 6, captionInset: 5 });
// Labels stand gap px beyond the board, a number badge then the text textGap past it, spread at least spread apart.
const LABEL = Object.freeze({ gap: 30, badge: "sm", textGap: 8, text: 190, titleGap: 1, spread: 10 });
// The key sits gap px under the board, its entries itemGap apart.
const KEY = Object.freeze({ gap: 22, itemGap: 22, maxWidth: 220, note: "Pin positions are schematic" });
// The muted pin's color, mixed from the theme's muted ink toward its surface.
const MUTED_PIN = 0.4;

const view = (x, y) => ([u, v, z]) => [roundCoordinate(x + u - v * VIEW.shear), roundCoordinate(y + v * VIEW.squash - z)];
const circle = (radius, [u, v] = [0, 0]) => Array.from({ length: PIN.segments }, (_, index) => {
  const angle = (2 * Math.PI * index) / PIN.segments;
  return [u + radius * Math.cos(angle), v + radius * Math.sin(angle)];
});
const headTop = PIN.parts.head[1] + PIN.parts.head[2];
const floorDistance = ([au, av], [bu, bv]) => Math.hypot(bu - au, bv - av);

function extentOf(points) {
  return {
    minX: Math.min(...points.map(([x]) => x)), maxX: Math.max(...points.map(([x]) => x)),
    minY: Math.min(...points.map(([, y]) => y)), maxY: Math.max(...points.map(([, y]) => y)),
  };
}

// The smallest loop circle (and its rotation) whose polygon of count pins holds the text box centered on the board.
function fitLoop(count, box) {
  const project = view(0, 0), half = [box.width / 2 + LOOP.clearance, box.height / 2 + LOOP.clearance];
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sy]) => [sx * half[0], sy * half[1]]);
  for (let radius = LOOP.step; radius < 2000; radius += LOOP.step) {
    for (let turn = 0; turn < LOOP.turns; turn++) {
      const start = -Math.PI / 2 + (turn * 2 * Math.PI) / (count * LOOP.turns);
      const floor = Array.from({ length: count }, (_, index) => {
        const angle = start + (index * 2 * Math.PI) / count;
        return [radius * Math.cos(angle), radius * Math.sin(angle)];
      });
      const polygon = floor.map(([u, v]) => project([u, v, 0]));
      if (corners.every((corner) => insidePolygon(corner, [polygon]))) return { radius, start, floor };
    }
  }
  throw new Error("The conclusion loop found no circle that holds its text");
}

// Assigns the outer pins to ring slots so strings run short and none crosses the conclusion text: pairwise swaps from
// the supplied order until no swap helps, so equal inputs always settle on the same board.
function assignSlots(outer, slots, fixed, edges, box) {
  const project = view(0, 0), crossing = 10000;
  const placeOf = (assignment) => {
    const places = new Map(fixed);
    outer.forEach((node, index) => places.set(node, slots[assignment[index]]));
    return places;
  };
  const cost = (assignment) => {
    const places = placeOf(assignment);
    return edges.reduce((sum, edge) => {
      const a = places.get(edge.from), b = places.get(edge.to);
      const crosses = segmentBoxRange(project([...a, 0]), project([...b, 0]), box) ? crossing : 0;
      return sum + floorDistance(a, b) + crosses;
    }, 0);
  };
  let assignment = outer.map((_, index) => index), best = cost(assignment), improved = true;
  while (improved) {
    improved = false;
    for (let a = 0; a < slots.length; a++) {
      for (let b = a + 1; b < slots.length; b++) {
        const swapped = assignment.map((slot) => (slot === a ? b : slot === b ? a : slot));
        const next = cost(swapped);
        if (next < best - 1e-9) {
          assignment = swapped;
          best = next;
          improved = true;
        }
      }
    }
  }
  return placeOf(assignment);
}

// A string tied between two pins at tie height, sagging in its middle: a parabola in space projects to a quadratic
// curve, whose control point sits twice the sag below the chord's midpoint. Its shadow falls toward the back of the
// board by the height it hangs at, so it is a quadratic too.
function stringPaths(project, a, b, top, shadowReach) {
  const drop = Math.min(STRING.maxSag, STRING.sag * floorDistance(a, b)), tie = top + PIN.tie;
  const curve = (start, end, bump) => {
    const control = [roundCoordinate((start[0] + end[0]) / 2 + bump[0] * 2), roundCoordinate((start[1] + end[1]) / 2 + bump[1] * 2)];
    return { d: `M${start.join(" ")}Q${control.join(" ")} ${end.join(" ")}`, points: [start, control, end] };
  };
  const cord = curve(project([...a, tie]), project([...b, tie]), [0, drop]);
  const reach = PIN.tie * shadowReach, lift = drop * shadowReach;
  const shadow = curve(project([a[0], a[1] - reach, top]), project([b[0], b[1] - reach, top]), [-lift * VIEW.shear, lift * VIEW.squash]);
  return { cord, shadow };
}

export function layoutPinboard({ nodes, edges, conclusion }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const badgeSize = BADGE_SIZES[LABEL.badge].badgeSize;
  const members = new Set(conclusion.members);
  const linked = new Set([...conclusion.members, ...edges.flatMap((edge) => [edge.from, edge.to])]);

  const conclusionText = wrapLines(conclusion.label, { style: style.title, maxWidth: LOOP.text, wordCap: Infinity, measureText });
  const textBox = { x: -conclusionText.width / 2 - LOOP.clearance, y: -conclusionText.height / 2 - LOOP.clearance, width: conclusionText.width + 2 * LOOP.clearance, height: conclusionText.height + 2 * LOOP.clearance };
  const loop = fitLoop(conclusion.members.length, textBox);
  const outer = nodes.map((node) => node.label).filter((label) => !members.has(label));
  const ringRadius = loop.radius + LOOP.gap;
  const slots = outer.map((_, index) => {
    const angle = loop.start + Math.PI / conclusion.members.length + (index * 2 * Math.PI) / outer.length;
    return [ringRadius * Math.cos(angle), ringRadius * Math.sin(angle)];
  });
  const places = assignSlots(outer, slots, conclusion.members.map((label, index) => [label, loop.floor[index]]), edges, textBox);

  // The cork spans every pin with margin to spare; the frame surrounds it.
  const floors = [...places.values()];
  const cork = {
    u0: Math.min(...floors.map(([u]) => u)) - BOARD.margin, u1: Math.max(...floors.map(([u]) => u)) + BOARD.margin,
    v0: Math.min(...floors.map(([, v]) => v)) - BOARD.margin, v1: Math.max(...floors.map(([, v]) => v)) + BOARD.margin,
  };
  const rect = (grow) => [[cork.u0 - grow, cork.v0 - grow], [cork.u1 + grow, cork.v0 - grow], [cork.u1 + grow, cork.v1 + grow], [cork.u0 - grow, cork.v1 + grow]];
  const top = BOARD.thickness;

  const texts = nodes.map((node, index) => {
    const title = wrapLines(node.label, { style: style.title, maxWidth: LABEL.text, wordCap: Infinity, measureText });
    const description = wrapLines(node.description, { style: TYPE_SCALE.small, maxWidth: LABEL.text, wordCap: Infinity, measureText });
    return {
      title, description, width: Math.ceil(Math.max(title.width, description.width)), height: Math.max(badgeSize, title.height + LABEL.titleGap + description.height),
      number: measureBadgeLabel(String(index + 1), { size: LABEL.badge, measureText }),
    };
  });

  const boardAt = (project) => ({
    base: extrusionFaces(project, [rect(BOARD.frame)], 0, top),
    frame: extrusionFaces(project, [rect(BOARD.frame), rect(0)], top, BOARD.rise),
    cork: rect(0).map(([u, v]) => project([u, v, top])),
  });
  const draft = view(0, 0), draftBoard = boardAt(draft);
  const boardExtent = extentOf([...draftBoard.base.top, ...draftBoard.base.sides.flatMap((side) => side.points), ...draftBoard.frame.top]);
  const centerX = (boardExtent.minX + boardExtent.maxX) / 2;
  const sideOf = (label) => (draft([...places.get(label), top])[0] < centerX ? -1 : 1);
  const sideWidth = (sign) => {
    const widths = nodes.flatMap((node, index) => (sideOf(node.label) === sign ? [texts[index].width] : []));
    return widths.length ? LABEL.gap + badgeSize + LABEL.textGap + Math.max(...widths) : 0;
  };
  const leftWidth = sideWidth(-1), rightWidth = sideWidth(1);
  const originX = padding + leftWidth - boardExtent.minX, originY = padding - boardExtent.minY;
  const project = view(originX, originY);
  const board = boardAt(project);
  const extent = { minX: originX + boardExtent.minX, maxX: originX + boardExtent.maxX, minY: originY + boardExtent.minY, maxY: originY + boardExtent.maxY };

  const proto = view(0, 0), pinFloor = circle(PIN.parts.flange[0]);
  const prototype = {
    lower: ["needle", "flange", "body"].map((part) => extrusionFaces(proto, [circle(PIN.parts[part][0])], PIN.parts[part][1], PIN.parts[part][2])),
    head: extrusionFaces(proto, [circle(PIN.parts.head[0])], PIN.parts.head[1], PIN.parts.head[2]),
    cast: castShadow(proto, circle(PIN.parts.head[0]), 0, headTop),
    contact: contactShadow(proto, pinFloor, 0, PIN.contact),
  };
  const pins = nodes.map((node, index) => {
    const floor = places.get(node.label), at = project([...floor, top]);
    return { index, label: node.label, floor, at, head: [at[0], roundCoordinate(at[1] - headTop)], member: members.has(node.label), linked: linked.has(node.label) };
  }).sort((a, b) => a.floor[1] - b.floor[1] || a.floor[0] - b.floor[0]);

  const shadowReach = 0.5 / Math.hypot(VIEW.shear, VIEW.squash);
  const loopStrings = conclusion.members.map((label, index) => {
    const next = conclusion.members[(index + 1) % conclusion.members.length];
    return { key: `loop-${index}`, ...stringPaths(project, places.get(label), places.get(next), top, shadowReach) };
  });
  const edgeStrings = edges.map((edge, index) => ({ key: `edge-${index}`, ...stringPaths(project, places.get(edge.from), places.get(edge.to), top, shadowReach) }));
  const region = loop.floor.map(([u, v]) => project([u, v, top]));
  const regionCenter = project([0, 0, top]);

  const labels = [-1, 1].flatMap((sign) => {
    const side = pins.filter((pin) => sideOf(pin.label) === sign);
    const tops = spreadLabels(side.map((pin) => ({ center: pin.head[1], height: texts[pin.index].height })), { top: padding, gap: LABEL.spread });
    return side.map((pin, order) => {
      const text = texts[pin.index], y = tops[order] + text.height / 2;
      const badgeX = sign < 0 ? extent.minX - LABEL.gap - badgeSize : extent.maxX + LABEL.gap;
      const textX = sign < 0 ? badgeX - LABEL.textGap : badgeX + badgeSize + LABEL.textGap;
      return {
        index: pin.index, text, anchor: sign < 0 ? "end" : "start", linked: pin.linked,
        leader: { from: pin.head, to: [roundCoordinate(sign < 0 ? badgeX + badgeSize : badgeX), roundCoordinate(y)] },
        badgeX: roundCoordinate(badgeX), badgeY: roundCoordinate(y - badgeSize / 2), textX: roundCoordinate(textX),
        titleY: roundCoordinate(y - (text.title.height + LABEL.titleGap + text.description.height) / 2), bottom: y + text.height / 2,
      };
    });
  });

  const keyTop = Math.max(extent.maxY, ...labels.map((label) => label.bottom)) + KEY.gap;
  const keyEntries = [
    { kind: "loop", label: localize("Conclusion loop"), shape: "line" },
    { kind: "edge", label: localize("Connection"), shape: "line" },
    { kind: "muted", label: localize("Unconnected signal"), shape: "circle" },
  ].map((entry) => ({ ...entry, item: measureLegendItem({ label: entry.label }, { shape: entry.shape, maxWidth: KEY.maxWidth, measureText }) }));
  const note = wrapLines(localize(KEY.note), { style: TYPE_SCALE.small, maxWidth: KEY.maxWidth, measureText });
  let keyX = extent.minX;
  const key = keyEntries.map((entry) => {
    const x = keyX;
    keyX += entry.item.width + KEY.itemGap;
    return { ...entry, x: roundCoordinate(x), y: roundCoordinate(keyTop) };
  });
  const keyHeight = Math.max(note.height, ...keyEntries.map((entry) => entry.item.height));
  const keyNote = { text: note, x: roundCoordinate(keyX), y: roundCoordinate(keyTop + (keyEntries[0].item.height - note.height) / 2) };

  return {
    width: evenCeil(Math.max(extent.maxX + rightWidth, keyX + note.width) + padding),
    height: evenCeil(keyTop + keyHeight + padding),
    board, prototype, pins, loopStrings, edgeStrings, region, regionCenter, conclusionText, labels, key, keyNote,
  };
}

// A pin prototype's ids name its color, the theme colors its shading mixes in, and its geometry.
function pinIds(tone, theme) {
  const parts = [tone, theme.colors.surface, theme.colors.strong, theme.mode, VIEW.squash, VIEW.shear, PIN.segments, ...Object.values(PIN.parts).flat()];
  return { lower: scopedId("pinboard-pin-lower", parts), head: scopedId("pinboard-pin-head", parts) };
}

function PinPrototypes({ layout, tone, ids, paint }) {
  return <defs>
    <g id={ids.lower}>
      <SolidShadow points={layout.prototype.cast} kind="cast" />
      <SolidShadow points={layout.prototype.contact} kind="contact" />
      {layout.prototype.lower.map((faces, index) => <StyleSolid key={index} faces={faces} color={tone} treatment={paint} />)}
    </g>
    <g id={ids.head}>
      <StyleSolid faces={layout.prototype.head} color={tone} treatment={paint} />
    </g>
  </defs>;
}

function Cord({ cord, color }) {
  const { colors } = useTheme();
  return <g>
    <path d={cord.d} fill="none" stroke={mixHex(color, colors.strong, STRING.shade)} strokeWidth={STRING.width} strokeLinecap="round" />
    <path d={cord.d} fill="none" stroke={mixHex(color, colors.surface, STRING.lit)} strokeWidth={STRING.core} strokeLinecap="round" />
  </g>;
}

export function PinboardBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const accent = options.accent ?? colors.accent;
  const mutedTone = mixHex(colors.muted, colors.surface, MUTED_PIN);
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const ids = { accent: pinIds(accent, theme), muted: pinIds(mutedTone, theme) };
  const toneOf = (pin) => (pin.linked ? "accent" : "muted");
  const at = (pin) => `translate(${pin.at[0]} ${pin.at[1]})`;
  const stringShadow = theme.mode !== "dark";
  const { width: conclusionWidth, height: conclusionHeight } = layout.conclusionText;
  const [conclusionX, conclusionY] = layout.regionCenter;
  const inset = LOOP.captionInset;
  return <g>
    <PinPrototypes layout={layout} tone={accent} ids={ids.accent} paint={paint} />
    <PinPrototypes layout={layout} tone={mutedTone} ids={ids.muted} paint={paint} />
    <StyleSolid faces={layout.board.base} color={colors.edge} treatment={paint} />
    <StyleShape points={layout.board.cork} color={colors.soft} treatment={paint} radius={0} />
    <StyleSolid faces={layout.board.frame} color={colors.edge} treatment={paint} />
    <StyleShape points={layout.region} color={accentTint(accent, theme)} treatment={paint} radius={LOOP.radius} />
    {stringShadow && [...layout.edgeStrings, ...layout.loopStrings].map((string) => (
      <path key={string.key} d={string.shadow.d} fill="none" stroke={colors.strong} strokeOpacity={STRING.shadow} strokeWidth={STRING.width} strokeLinecap="round" />
    ))}
    {layout.pins.map((pin) => <use key={pin.index} href={`#${ids[toneOf(pin)].lower}`} transform={at(pin)} />)}
    {layout.edgeStrings.map((string) => <Cord key={string.key} cord={string.cord} color={colors.body} />)}
    {layout.loopStrings.map((string) => <Cord key={string.key} cord={string.cord} color={accent} />)}
    <Surface x={roundCoordinate(conclusionX - conclusionWidth / 2 - inset)} y={roundCoordinate(conclusionY - conclusionHeight / 2 - inset)}
      width={conclusionWidth + 2 * inset} height={conclusionHeight + 2 * inset} radius={inset}
      fill={colors.surface} border={false} finish="flat" lift={false} />
    {layout.pins.map((pin) => <use key={pin.index} href={`#${ids[toneOf(pin)].head}`} transform={at(pin)} />)}
    <TextLines textLines={layout.conclusionText} x={layout.regionCenter[0]} y={roundCoordinate(layout.regionCenter[1] - layout.conclusionText.height / 2)} anchor="middle" textColor={accentShade(accent, theme)} />
    {layout.labels.map((label) => <Connector key={label.index} x1={label.leader.from[0]} y1={label.leader.from[1]} x2={label.leader.to[0]} y2={label.leader.to[1]} color={colors.muted} lineWidth={1} />)}
    {layout.labels.map((label) => (
      <g key={label.index}>
        <Badge label={label.text.number} size={LABEL.badge} x={label.badgeX} y={label.badgeY} color={label.linked ? accent : mutedTone} variant="solid" />
        <TextLines textLines={label.text.title} x={label.textX} y={label.titleY} anchor={label.anchor} textColor={label.linked ? colors.strong : colors.muted} />
        <TextLines textLines={label.text.description} x={label.textX} y={label.titleY + label.text.title.height + LABEL.titleGap} anchor={label.anchor} textColor={colors.muted} />
      </g>
    ))}
    {layout.key.map((entry) => (
      <LegendItem key={entry.kind} legendItem={entry.item} x={entry.x} y={entry.y} color={entry.kind === "loop" ? accent : entry.kind === "edge" ? colors.body : mutedTone} />
    ))}
    <TextLines textLines={layout.keyNote.text} x={layout.keyNote.x} y={layout.keyNote.y} textColor={colors.muted} />
  </g>;
}

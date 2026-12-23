import React from "react";
import {
  Badge, BADGE_SIZES, Connector, LINE_WIDTHS, Surface, TYPE_SCALE, TextLines, evenCeil, interiorLabelPoint, measureBadgeLabel, mixHex, roundCoordinate,
  scopedId, seriesColors, spreadLabels, styleGeometry, styleText, unionParts, useTheme, visibleParts, wrapLines,
} from "svgdiagram-ai/kit";

// The folded paper boat in boat space (x toward the stern, y up from the keel, z toward the viewer): the gunwale tips stand
// tipX either side at gunwaleY, the keel runs keelX either side at the bottom, and the hull opens beam to the front and back
// at mid-ship. The sail rises to sailY; its lower corners sit at sailX, sailFootY, hidden inside the hull, and its middle
// crease folds forward by crease down to creaseY. The water's surface lies at waterY.
const BOAT = Object.freeze({ tipX: 232, keelX: 118, gunwaleY: 150, beam: 72, sailY: 292, sailX: 112, sailFootY: 80, creaseY: 60, crease: 26, waterY: 44 });
// Seen from tilt degrees above and turned yaw degrees, so the stern swings slightly toward the viewer.
const VIEW = Object.freeze({ tilt: 22, yaw: -9 });
// One light, from above, the left and the front in view space; a facet's fill lightens toward the light role by up to lift
// and deepens toward the shade role by up to shade around the brightness base takes its own color. Item papers are pastel
// toward the surface; the hull's inside is the edge role moved inside toward the muted role. Creases are hairlines in the
// light role at crease opacity.
const LIGHT = Object.freeze({ direction: [-0.46, 0.74, 0.5], base: 0.32, lift: 0.5, shade: 0.4, pastel: 0.24, inside: 0.3, crease: 0.75 });
// The pond is a circle of radius on the water's surface; ripples are rings at these shares of the hull's half length,
// drawn over arc of their front half and broken around the hull. The reflection is the hull mirrored in the surface,
// mixed fade toward the water and cut into strips that thin and part with depth.
const WATER = Object.freeze({ radius: 268, tint: 0.84, line: 0.55, ripples: [0.78, 1.04], arc: 0.34, steps: 12, fade: 0.76, strip: 10, stripShrink: 0.9, gapGrow: 1.4 });
// The icon badge on each facet leads gap px past the widest of hull and pond to a numbered entry, the text textGap past the
// number, entries entryGap apart.
const LEADER = Object.freeze({ icon: "md", number: "sm", gap: 30, textGap: 10, entryGap: 18 });
const ENTRY = Object.freeze({ text: 210, wordCap: 320, titleGap: 2 });
const NOTE = Object.freeze({ text: "Schematic shape", gap: 10 });
// Which supplied part each facet carries: the sail, the bow flap, the stern flap and the hull's base; the first two are
// labelled on the left, the last two on the right. The base sits between both flaps, so its leader drops below the waterline
// and runs out under the stern flap, its entry centred at least below px under the waterline.
const PART = Object.freeze({ sail: 0, bow: 1, stern: 2, base: 3 });
const LEFT_PARTS = 2;
const BASE_LEADER = Object.freeze({ below: 22 });

const radians = (degrees) => (degrees * Math.PI) / 180;
const subtract = (a, b) => a.map((value, index) => value - b[index]);
const dot = (a, b) => a.reduce((sum, value, index) => sum + value * b[index], 0);
const normalize = (vector) => vector.map((value) => value / Math.hypot(...vector));
const average = (points) => points[0].map((_, axis) => points.reduce((sum, point) => sum + point[axis], 0) / points.length);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const along = (from, to, y) => from.map((value, axis) => value + ((to[axis] - value) * (y - from[1])) / (to[1] - from[1]));
const pointsText = (points) => points.map((point) => point.join(",")).join(" ");

// The part of a facet at or above the water's surface.
function aboveWater(points) {
  return points.flatMap((point, index) => {
    const next = points[(index + 1) % points.length];
    const crossing = (point[1] - BOAT.waterY) * (next[1] - BOAT.waterY) < 0 ? [along(point, next, BOAT.waterY)] : [];
    return point[1] >= BOAT.waterY ? [point, ...crossing] : crossing;
  });
}

// Every facet of the folded boat in paint order: the inside of the far hull wall, the sail's two halves, then the near hull
// wall's bow flap, base and stern flap. Each knows the part it carries (null for the inside) and which way it faces.
function boatFacets() {
  const { tipX, keelX, gunwaleY, beam, sailY, sailX, sailFootY, creaseY, crease } = BOAT;
  const bow = [-tipX, gunwaleY, 0], stern = [tipX, gunwaleY, 0], near = [0, gunwaleY, beam], far = [0, gunwaleY, -beam];
  const keelBow = [-keelX, 0, 0], keelStern = [keelX, 0, 0];
  const apex = [0, sailY, 0], creaseFoot = [0, creaseY, crease];
  return {
    near, keelBow, keelStern, bow, stern,
    facets: [
      { points: [bow, far, keelBow], part: null, facing: "inside" },
      { points: [far, keelStern, keelBow], part: null, facing: "inside" },
      { points: [far, stern, keelStern], part: null, facing: "inside" },
      { points: [apex, [-sailX, sailFootY, 0], creaseFoot], part: PART.sail, facing: "viewer" },
      { points: [apex, creaseFoot, [sailX, sailFootY, 0]], part: PART.sail, facing: "viewer" },
      { points: [bow, near, keelBow], part: PART.bow, facing: "outside", hull: true },
      { points: [near, keelBow, keelStern], part: PART.base, facing: "outside", hull: true },
      { points: [near, stern, keelStern], part: PART.stern, facing: "outside", hull: true },
    ],
  };
}

export function layoutOrigamiBoat({ pillars }, measureText, options, label) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const tilt = radians(VIEW.tilt), yaw = radians(VIEW.yaw);
  const turn = ([x, y, z]) => [x * Math.cos(yaw) + z * Math.sin(yaw), y, -x * Math.sin(yaw) + z * Math.cos(yaw)];
  const page = ([x, y, z]) => [x, -(y * Math.cos(tilt) - z * Math.sin(tilt))];
  const project = (point) => page(turn(point));
  const view = [0, Math.sin(tilt), Math.cos(tilt)], light = normalize(LIGHT.direction), center = turn([0, BOAT.gunwaleY / 2, 0]);

  const boat = boatFacets();
  const facets = boat.facets.map((facet) => {
    const turned = facet.points.map(turn);
    const raw = normalize(cross(subtract(turned[1], turned[0]), subtract(turned[2], turned[0])));
    const outward = dot(raw, subtract(average(turned), center)) < 0 ? raw.map((value) => -value) : raw;
    const normal = facet.facing === "inside" ? outward.map((value) => -value) : facet.facing === "viewer" && dot(raw, view) < 0 ? raw.map((value) => -value) : facet.facing === "viewer" ? raw : outward;
    if (dot(normal, view) <= 0) throw new Error("A boat facet faces away from the viewer");
    const wet = aboveWater(facet.points);
    return { ...facet, brightness: dot(normal, light), page: wet.map(project), mirror: facet.hull ? wet.map(([x, y, z]) => project([x, 2 * BOAT.waterY - y, z])) : null };
  });

  const pond = Array.from({ length: WATER.steps * 4 }, (_, step) => {
    const angle = (2 * Math.PI * step) / (WATER.steps * 4);
    return page([WATER.radius * Math.cos(angle), BOAT.waterY, WATER.radius * Math.sin(angle)]);
  });
  const ripples = WATER.ripples.flatMap((share) => [-1, 1].map((side) => Array.from({ length: WATER.steps + 1 }, (_, step) => {
    const angle = Math.PI / 2 + side * Math.PI * (0.5 - WATER.arc + (WATER.arc * step) / WATER.steps);
    return project([BOAT.tipX * share * Math.cos(angle), BOAT.waterY, BOAT.tipX * share * Math.sin(angle) * 0.62]);
  })));
  const waterline = [along(boat.bow, boat.keelBow, BOAT.waterY), along(boat.near, boat.keelBow, BOAT.waterY), along(boat.near, boat.keelStern, BOAT.waterY), along(boat.stern, boat.keelStern, BOAT.waterY)].map(project);

  const paintedAfter = (index) => facets.slice(index + 1).map((facet) => facet.page);
  const anchors = pillars.map((_, part) => {
    const parts = facets.flatMap((facet, index) => (facet.part === part ? visibleParts(facet.page, paintedAfter(index)) : []));
    return interiorLabelPoint(unionParts(parts.map((rings) => rings[0])));
  });

  const entries = pillars.map((pillar, index) => {
    const title = wrapLines(pillar.title, { style: style.title, maxWidth: ENTRY.text, wordCap: ENTRY.wordCap, measureText });
    const description = wrapLines(pillar.description, { style: TYPE_SCALE.small, maxWidth: ENTRY.text, wordCap: ENTRY.wordCap, measureText });
    const number = measureBadgeLabel(String(index + 1).padStart(2, "0"), { size: LEADER.number, measureText });
    return { title, description, number, width: Math.ceil(Math.max(title.width, description.width)), height: title.height + ENTRY.titleGap + description.height };
  });
  const note = wrapLines(label(NOTE.text), { style: TYPE_SCALE.small, maxWidth: ENTRY.text, measureText });

  const waterlineBottom = Math.max(...waterline.map(([, y]) => y));
  const boatPoints = [...facets.flatMap((facet) => [...facet.page, ...(facet.mirror ?? [])]), ...pond];
  const boatLeft = Math.min(...boatPoints.map(([x]) => x)), boatRight = Math.max(...boatPoints.map(([x]) => x));
  const boatTop = Math.min(...boatPoints.map(([, y]) => y)), pondBottom = Math.max(...pond.map(([, y]) => y));
  const iconSize = BADGE_SIZES[LEADER.icon].badgeSize, numberSize = BADGE_SIZES[LEADER.number].badgeSize;
  const sides = [
    { side: -1, members: pillars.map((_, index) => index).slice(0, LEFT_PARTS) },
    { side: 1, members: pillars.map((_, index) => index).slice(LEFT_PARTS) },
  ];
  const rows = sides.flatMap(({ side, members }) => {
    const target = (index) => (index === PART.base ? Math.max(anchors[index].y, waterlineBottom + BASE_LEADER.below + entries[index].height / 2) : anchors[index].y);
    const tops = spreadLabels(members.map((index) => ({ center: target(index), height: entries[index].height })), { top: boatTop, gap: LEADER.entryGap });
    return members.map((index, order) => {
      const entry = entries[index], top = tops[order], middle = top + entry.height / 2;
      const numberX = side < 0 ? boatLeft - LEADER.gap - numberSize : boatRight + LEADER.gap;
      const textX = side < 0 ? numberX - LEADER.textGap : numberX + numberSize + LEADER.textGap;
      const anchor = anchors[index];
      return {
        ...entry, index, iconId: pillars[index].icon, top, anchor: side < 0 ? "end" : "start", textX, numberX, numberY: middle - numberSize / 2,
        icon: { x: anchor.x - iconSize / 2, y: anchor.y - iconSize / 2 },
        leader: index === PART.base
          ? { points: [[anchor.x, anchor.y + iconSize / 2], [anchor.x, middle], [side < 0 ? numberX + numberSize : numberX, middle]] }
          : { x1: anchor.x + side * iconSize / 2, y1: anchor.y, x2: side < 0 ? numberX + numberSize : numberX, y2: middle },
        textLeft: side < 0 ? textX - entry.width : textX, textRight: side < 0 ? textX : textX + entry.width,
      };
    });
  });

  const noteY = pondBottom + NOTE.gap;
  const left = Math.min(boatLeft, ...rows.map((row) => row.textLeft)), right = Math.max(boatRight, ...rows.map((row) => row.textRight));
  const top = Math.min(boatTop, ...rows.map((row) => row.top)), bottom = Math.max(noteY + note.height, ...rows.map((row) => row.top + row.height));
  const dx = padding - left, dy = padding - top;
  const place = ([x, y]) => [roundCoordinate(x + dx), roundCoordinate(y + dy)];
  const placeX = (x) => roundCoordinate(x + dx), placeY = (y) => roundCoordinate(y + dy);
  const pondPage = pond.map(place);
  const pondYs = pondPage.map(([, y]) => y);
  return {
    width: evenCeil(right - left + 2 * padding), height: evenCeil(bottom - top + 2 * padding),
    facets: facets.map((facet) => ({ part: facet.part, brightness: facet.brightness, points: facet.page.map(place), mirror: facet.mirror && facet.mirror.map(place) })),
    pond: pondPage, pondTop: Math.min(...pondYs), pondBottom: Math.max(...pondYs),
    ripples: ripples.map((ripple) => ripple.map(place)), waterline: waterline.map(place),
    note, noteX: placeX(project([0, BOAT.waterY, 0])[0]), noteY: placeY(noteY),
    rows: rows.map((row) => ({
      ...row, top: placeY(row.top), textX: placeX(row.textX), numberX: placeX(row.numberX), numberY: placeY(row.numberY),
      icon: { x: placeX(row.icon.x), y: placeY(row.icon.y) },
      leader: row.leader.points
        ? { points: row.leader.points.map(place), route: "orthogonal" }
        : { x1: placeX(row.leader.x1), y1: placeY(row.leader.y1), x2: placeX(row.leader.x2), y2: placeY(row.leader.y2), route: "curve", orientation: "horizontal" },
    })),
  };
}

function facetFill(base, brightness, theme) {
  const [light, shade] = theme.mode === "dark" ? [theme.colors.strong, theme.colors.surface] : [theme.colors.surface, theme.colors.strong];
  return brightness >= LIGHT.base
    ? mixHex(base, light, (LIGHT.lift * (brightness - LIGHT.base)) / (1 - LIGHT.base))
    : mixHex(base, shade, (LIGHT.shade * (LIGHT.base - brightness)) / (1 + LIGHT.base));
}

// Horizontal strips down the pond below the waterline, each thinner and further from the last, so the reflection breaks up
// like light on calm water.
function reflectionStrips(top, bottom) {
  const strips = [];
  for (let y = top, index = 0; y < bottom; index += 1) {
    const height = Math.max(1, WATER.strip - index * WATER.stripShrink);
    strips.push({ y: roundCoordinate(y), height: roundCoordinate(height) });
    y += height + 1 + index * WATER.gapGrow;
  }
  return strips;
}

// A line on the water's surface, run through its projected points.
function WaterLine({ points, color }) {
  return <g>{points.slice(1).map((point, index) => (
    <Connector key={index} x1={points[index][0]} y1={points[index][1]} x2={point[0]} y2={point[1]} route="straight" color={color} lineWidth={LINE_WIDTHS.light} />
  ))}</g>;
}

export function OrigamiBoatBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme, lit = theme.mode !== "dark";
  const tones = seriesColors(layout.rows.length, { palette: options.palette || colors.palette, theme });
  const papers = tones.map((tone) => mixHex(tone, colors.surface, LIGHT.pastel));
  const inside = mixHex(colors.edge, colors.muted, LIGHT.inside);
  const water = mixHex(colors.accent, colors.surface, WATER.tint), waterLine = mixHex(colors.accent, colors.surface, WATER.line);
  const fills = layout.facets.map((facet) => facetFill(facet.part === null ? inside : papers[facet.part], facet.brightness, theme));
  const waterTop = Math.min(...layout.waterline.map(([, y]) => y));
  const clipId = scopedId("origami-boat-water", [layout.width, layout.height, layout.pondTop, layout.pondBottom, waterTop]);
  const strips = reflectionStrips(waterTop, layout.pondBottom);
  return <g>
    <defs>
      <clipPath id={clipId}>
        <polygon points={pointsText(layout.pond)} />
      </clipPath>
      <clipPath id={`${clipId}-strips`}>
        {strips.map((strip, index) => <rect key={index} x={0} y={strip.y} width={layout.width} height={strip.height} />)}
      </clipPath>
    </defs>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} />
    <polygon points={pointsText(layout.pond)} fill={water} />
    <g clipPath={`url(#${clipId})`}>
      <g clipPath={`url(#${clipId}-strips)`}>
        {layout.facets.map((facet, index) => facet.mirror && <polygon key={index} points={pointsText(facet.mirror)} fill={mixHex(fills[index], water, WATER.fade)} />)}
      </g>
    </g>
    {layout.ripples.map((ripple, index) => <WaterLine key={index} points={ripple} color={waterLine} />)}
    {layout.facets.map((facet, index) => <polygon key={index} points={pointsText(facet.points)} fill={fills[index]}
      stroke={lit ? colors.surface : fills[index]} strokeOpacity={lit ? LIGHT.crease : 1} strokeWidth={LINE_WIDTHS.hairline} strokeLinejoin="round" />)}
    <WaterLine points={layout.waterline} color={waterLine} />
    <TextLines textLines={layout.note} x={layout.noteX} y={layout.noteY} anchor="middle" textColor={colors.muted} />
    {layout.rows.map((row) => <g key={row.index}>
      <Connector {...row.leader} color={colors.muted} lineWidth={LINE_WIDTHS.light} />
      <Badge icon={row.iconId} size={LEADER.icon} x={row.icon.x} y={row.icon.y} radius="full" color={tones[row.index]} variant="solid" />
      <Badge label={row.number} size={LEADER.number} x={row.numberX} y={row.numberY} radius="full" color={tones[row.index]} variant="solid" />
      <TextLines textLines={row.title} x={row.textX} y={row.top} anchor={row.anchor} textColor={colors.strong} />
      <TextLines textLines={row.description} x={row.textX} y={row.top + row.title.height + ENTRY.titleGap} anchor={row.anchor} textColor={colors.muted} />
    </g>)}
  </g>;
}

import React from "react";
import {
  englishLabels,
  Badge, BADGE_SIZES, Connector, LINE_WIDTHS, Marker, SolidShadow, Surface, TYPE_SCALE, TextLines, evenCeil, markerExtent, measureMarkerLabel, mixHex, pointOnCircle,
  roundCoordinate, seriesColors, spreadLabels, styleGeometry, styleText, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// The shared score scale: a point's length beyond the star's body (the valley circle) is its score times STAR.step.
export const SCORE = Object.freeze({ min: 1, max: 5 });
// The center disc is at least minDisc in radius and pads its measured topic by discPad; the valleys between points lie
// valleyGap outside it, on the circle that is the scale's zero. The folded star rises to a ridge height of lift times the
// valley radius at its center, so every crease is a real mountain fold running down to a tip on the paper.
const STAR = Object.freeze({ minDisc: 56, discPad: 12, centerText: 108, valleyGap: 44, step: 24, lift: 0.85 });
// One light, from the upper left and in front (x right, y down, z toward the viewer); a facet's paper lightens toward the
// light role by up to lift and deepens toward the shade role by up to shade, around the brightness flat paper takes. Item
// papers are softened toward the surface by pastel; creases are hairlines in the light role at crease opacity.
const LIGHT = Object.freeze({ direction: [-0.5, -0.66, 0.6], lift: 0.55, shade: 0.5, pastel: 0.14, crease: 0.8 });
// The star and the disc cast flat shadows offset away from the light, the star by star px and the disc by disc px.
const SHADOW = Object.freeze({ star: 7, disc: 3, discSteps: 48 });
// Scale rings carry their score at the bisector before the first point, with an arc gap of pad px either side of it.
const RING = Object.freeze({ pad: 4 });
// The score marker sits gap px past its tip; the leader runs gap px past the widest possible marker to the entry's icon.
const LEADER = Object.freeze({ marker: "lg", icon: "md", gap: 6, column: 28, textGap: 10, entryGap: 14 });
const ENTRY = Object.freeze({ text: 196, titleGap: 2 });
const NOTE = Object.freeze({ gap: 12 });

const subtract = (a, b) => a.map((value, index) => value - b[index]);
const dot = (a, b) => a.reduce((sum, value, index) => sum + value * b[index], 0);
const normalize = (vector) => vector.map((value) => value / Math.hypot(...vector));
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const onCircle = (radius, angle) => pointOnCircle({ cx: 0, cy: 0, radius, angle });
const pointsText = (points) => points.map((point) => point.join(",")).join(" ");

// How brightly the light falls on a flat facet through a, b, c (3D points, z toward the viewer).
function facetBrightness([a, b, c], light) {
  const normal = normalize(cross(subtract(b, a), subtract(c, a)));
  return dot(normal[2] < 0 ? normal.map((value) => -value) : normal, light);
}

export function layoutFoldedStar({ center, valueLabel, satellites }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const light = normalize(LIGHT.direction);
  const count = satellites.length, half = 180 / count;

  const topic = wrapLines(center, { style: style.title, maxWidth: STAR.centerText, wordCap: Infinity, measureText });
  const disc = Math.max(STAR.minDisc, Math.ceil(Math.hypot(topic.width / 2, topic.height / 2)) + STAR.discPad);
  const valley = disc + STAR.valleyGap, ridge = [0, 0, STAR.lift * valley];
  const radiusOf = (score) => valley + score * STAR.step;
  const flat = light[2];

  const points = satellites.map((satellite, index) => {
    const angle = index * (360 / count);
    const tip = onCircle(radiusOf(satellite.value), angle);
    const before = onCircle(valley, angle - half), after = onCircle(valley, angle + half);
    const lift = (point) => [...point, 0];
    const facets = [[before, tip], [tip, after]].map(([a, b]) => ({
      points: [[0, 0], a, b],
      brightness: facetBrightness([ridge, lift(a), lift(b)], light),
    }));
    return { angle, tip, before, facets };
  });
  const outline = points.flatMap((point) => [point.before, point.tip]);

  const markerReach = markerExtent(LEADER.marker);
  const reach = radiusOf(SCORE.max) + LEADER.gap + 2 * markerReach;
  const iconSize = BADGE_SIZES[LEADER.icon].badgeSize;
  const rings = Array.from({ length: SCORE.max - SCORE.min + 1 }, (_, index) => {
    const score = SCORE.min + index, radius = radiusOf(score);
    const text = wrapLines(String(score), { style: TYPE_SCALE.small, maxWidth: ENTRY.text, measureText });
    const gap = ((Math.hypot(text.width, text.height) / 2 + RING.pad) / radius) * (180 / Math.PI);
    const labelAngle = 360 - half;
    const [x, y] = onCircle(radius, labelAngle);
    return { radius, text, x, y: y - text.height / 2, arc: { start: labelAngle + gap - 360, end: labelAngle - gap } };
  });

  const entries = satellites.map((satellite, index) => {
    const title = wrapLines(satellite.title, { style: style.title, maxWidth: ENTRY.text, wordCap: Infinity, measureText });
    const description = wrapLines(satellite.description, { style: TYPE_SCALE.small, maxWidth: ENTRY.text, wordCap: Infinity, measureText });
    const textHeight = title.height + ENTRY.titleGap + description.height;
    const score = measureMarkerLabel(String(satellite.value), { size: LEADER.marker, measureText });
    const marker = onCircle(radiusOf(satellite.value) + LEADER.gap + markerReach, points[index].angle);
    return { iconId: satellite.icon, title, description, textHeight, score, marker, width: Math.max(title.width, description.width), height: Math.max(iconSize, textHeight), side: points[index].angle < 180 ? 1 : -1 };
  });

  const rows = [1, -1].flatMap((side) => {
    const members = entries.map((_, index) => index).filter((index) => entries[index].side === side);
    const tops = spreadLabels(members.map((index) => ({ center: entries[index].marker[1], height: entries[index].height })), { top: -Infinity, gap: LEADER.entryGap });
    const edge = side * (reach + LEADER.column);
    return members.map((index, order) => {
      const entry = entries[index], middle = tops[order] + entry.height / 2;
      const iconX = side > 0 ? edge : edge - iconSize;
      const textX = side > 0 ? edge + iconSize + LEADER.textGap : iconX - LEADER.textGap;
      return {
        ...entry, index, icon: { x: iconX, y: middle - iconSize / 2 }, textX, textTop: middle - entry.textHeight / 2, anchor: side > 0 ? "start" : "end",
        textLeft: side > 0 ? textX : textX - entry.width, textRight: side > 0 ? textX + entry.width : textX,
        top: tops[order], bottom: tops[order] + entry.height,
        leader: { x1: entry.marker[0] + side * markerReach, y1: entry.marker[1], x2: edge, y2: middle },
      };
    });
  });

  const note = wrapLines(localize("{0}: point length on a {1} to {2} scale", [valueLabel, SCORE.min, SCORE.max]), { style: TYPE_SCALE.small, maxWidth: 2 * reach, measureText });
  const noteY = reach + NOTE.gap;
  const left = Math.min(-reach, ...rows.map((row) => row.textLeft)), right = Math.max(reach, ...rows.map((row) => row.textRight));
  const top = Math.min(-reach, ...rows.map((row) => row.top)), bottom = Math.max(noteY + note.height, ...rows.map((row) => row.bottom));
  const dx = padding - left, dy = padding - top;
  const place = ([x, y]) => [roundCoordinate(x + dx), roundCoordinate(y + dy)];
  const placeX = (x) => roundCoordinate(x + dx), placeY = (y) => roundCoordinate(y + dy);
  const away = normalize([-light[0], -light[1]]);
  const shift = (distance) => ([x, y]) => [x + away[0] * distance, y + away[1] * distance];
  const discShadow = Array.from({ length: SHADOW.discSteps }, (_, step) => onCircle(disc, (360 * step) / SHADOW.discSteps)).map(shift(SHADOW.disc));

  return {
    width: evenCeil(right - left + 2 * padding), height: evenCeil(bottom - top + 2 * padding),
    cx: placeX(0), cy: placeY(0), disc, topic, topicY: placeY(-topic.height / 2),
    facets: points.flatMap((point, index) => point.facets.map((facet) => ({ part: index, brightness: facet.brightness, points: facet.points.map(place) }))),
    flat,
    starShadow: outline.map(shift(SHADOW.star)).map(place), discShadow: discShadow.map(place),
    rings: rings.map((ring) => ({ ...ring, x: placeX(ring.x), y: placeY(ring.y), arc: { ...ring.arc, cx: placeX(0), cy: placeY(0), radius: ring.radius } })),
    note, noteY: placeY(noteY),
    rows: rows.map((row) => ({
      ...row, marker: place(row.marker), icon: { x: placeX(row.icon.x), y: placeY(row.icon.y) }, textX: placeX(row.textX), textTop: placeY(row.textTop),
      leader: { x1: placeX(row.leader.x1), y1: placeY(row.leader.y1), x2: placeX(row.leader.x2), y2: placeY(row.leader.y2) },
    })),
  };
}

function facetFill(paper, brightness, flat, theme) {
  const [light, shade] = theme.mode === "dark" ? [theme.colors.strong, theme.colors.surface] : [theme.colors.surface, theme.colors.strong];
  return brightness >= flat
    ? mixHex(paper, light, (LIGHT.lift * (brightness - flat)) / (1 - flat))
    : mixHex(paper, shade, (LIGHT.shade * (flat - brightness)) / (1 + flat));
}

export function FoldedStarBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme, lit = theme.mode !== "dark";
  const tones = seriesColors(layout.rows.length, { palette: options.palette || colors.palette, theme });
  const papers = tones.map((tone) => mixHex(tone, colors.surface, LIGHT.pastel));
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} />
    {layout.rings.map((ring, index) => <g key={index}>
      <Connector route="arc" arc={ring.arc} color={colors.edge} lineWidth={LINE_WIDTHS.hairline} />
      <TextLines textLines={ring.text} x={ring.x} y={ring.y} anchor="middle" textColor={colors.muted} />
    </g>)}
    <SolidShadow points={layout.starShadow} kind="cast" />
    {layout.facets.map((facet, index) => {
      const fill = facetFill(papers[facet.part], facet.brightness, layout.flat, theme);
      return <polygon key={index} points={pointsText(facet.points)} fill={fill}
        stroke={lit ? colors.surface : fill} strokeOpacity={lit ? LIGHT.crease : 1} strokeWidth={LINE_WIDTHS.hairline} strokeLinejoin="round" />;
    })}
    <SolidShadow points={layout.discShadow} kind="contact" />
    <Surface x={layout.cx - layout.disc} y={layout.cy - layout.disc} width={2 * layout.disc} height={2 * layout.disc} radius="full" />
    <TextLines textLines={layout.topic} x={layout.cx} y={layout.topicY} anchor="middle" textColor={colors.strong} />
    <TextLines textLines={layout.note} x={layout.cx} y={layout.noteY} anchor="middle" textColor={colors.muted} />
    {layout.rows.map((row) => <g key={row.index}>
      <Connector {...row.leader} route="curve" orientation="horizontal" color={colors.muted} lineWidth={LINE_WIDTHS.light} />
      <Marker x={row.marker[0]} y={row.marker[1]} size={LEADER.marker} label={row.score} color={tones[row.index]} backdrop={colors.soft} />
      <Badge icon={row.iconId} size={LEADER.icon} x={row.icon.x} y={row.icon.y} radius="full" color={tones[row.index]} variant="solid" />
      <TextLines textLines={row.title} x={row.textX} y={row.textTop} anchor={row.anchor} textColor={colors.strong} />
      <TextLines textLines={row.description} x={row.textX} y={row.textTop + row.title.height + ENTRY.titleGap} anchor={row.anchor} textColor={colors.muted} />
    </g>)}
  </g>;
}

import React from "react";
import {
  englishLabels,
  BADGE_SIZES, Badge, SolidShadow, StyleSolid, TYPE_SCALE, TextLines, accentShade, calendarDay, contactShadow, contrastRatio, evenCeil, extrusionFaces, itemColors, measureBadgeLabel,
  mixHex, offsetBand, prismFaceFills, roundCoordinate, styleGeometry, styleText, textOn, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// Page px one unit of floor depth climbs: the floor is seen from above and in front, so the spiral reads as ellipses.
const VIEW = Object.freeze({ squash: 0.5 });
// The road's centerline turns this many times while its radius grows linearly from inner to outer, ending endAngle
// radians past the right of the centre (in the foreground); it is sampled samples times along its sweep.
const SPIRAL = Object.freeze({ turns: 1.6, inner: 22, outer: 250, endAngle: 0.35, samples: 120 });
// The road's half width grows from innerHalf at the first date to outerHalf at the last; it is thickness tall.
const ROAD = Object.freeze({ innerHalf: 6, outerHalf: 26, thickness: 8 });
// A pole is a sides-gon of radius standing height above the road; its contact shadow spreads spread units.
const POLE = Object.freeze({ radius: 3.5, sides: 12, height: 66, spread: 2 });
// A flag hangs from the pole's top, width long toward the right, height tall and depth thick; its front carries the
// milestone's number.
const FLAG = Object.freeze({ width: 28, height: 20, depth: 2.4 });
// The dashed lane line along the road's centre: dash, space and stroke width.
const MARKING = Object.freeze({ dash: 8, space: 6, width: 1.5 });
// Label columns stand gap beyond the spiral: a numbered badge, then text width wide textGap past it, lines lineGap
// apart, labels spread apart. The earlier half of the milestones fills the left column, the later half the right.
const LABEL = Object.freeze({ badge: "sm", width: 176, textGap: 10, gap: 28, lineGap: 2, spread: 18 });
const MONTHS = Object.freeze(["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]);
// Asphalt is the strong text role mixed this far toward the card surface (light) or toward strong (dark); the lane line
// takes the card surface when it keeps markingContrast on the lit top. Poles take the muted role.
const ASPHALT = Object.freeze({ light: 0.06, dark: 0.3, markingContrast: 3 });

const SWEEP = SPIRAL.turns * 2 * Math.PI;

// The road's centerline on the floor ([u, v], v toward the viewer) from the first date to the last, each sample's half
// width, and the floor distance travelled to it.
function spiralCenterline() {
  const start = SPIRAL.endAngle - SWEEP;
  const samples = Array.from({ length: SPIRAL.samples + 1 }, (_, index) => {
    const t = index / SPIRAL.samples, radius = SPIRAL.inner + (SPIRAL.outer - SPIRAL.inner) * t, angle = start + SWEEP * t;
    return { point: [radius * Math.cos(angle), radius * Math.sin(angle)], half: ROAD.innerHalf + (ROAD.outerHalf - ROAD.innerHalf) * t };
  });
  let travelled = 0;
  return samples.map((sample, index) => {
    if (index) travelled += Math.hypot(sample.point[0] - samples[index - 1].point[0], sample.point[1] - samples[index - 1].point[1]);
    return { ...sample, travelled };
  });
}

// The floor point a fraction of the centerline's length along it.
function pointAlong(centerline, fraction) {
  const target = fraction * centerline.at(-1).travelled;
  const next = centerline.findIndex((sample) => sample.travelled >= target);
  if (next <= 0) return centerline[0].point;
  const from = centerline[next - 1], to = centerline[next], t = (target - from.travelled) / (to.travelled - from.travelled);
  return [from.point[0] + (to.point[0] - from.point[0]) * t, from.point[1] + (to.point[1] - from.point[1]) * t];
}

const poleRing = ([u, v]) => Array.from({ length: POLE.sides }, (_, index) => {
  const angle = (index * 2 * Math.PI) / POLE.sides;
  return [u + POLE.radius * Math.cos(angle), v + POLE.radius * Math.sin(angle)];
});

const flagLeft = (u) => u + POLE.radius / 2;

// A supplied YYYY-MM-DD date shown as month and year; the exact day still places the pole.
const monthYear = (date, localize) => localize.language
  ? new Intl.DateTimeFormat(localize.language, { month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(date))
  : `${MONTHS[Number(date.slice(5, 7)) - 1]} ${date.slice(0, 4)}`;

const flagFootprint = ([u, v]) => {
  const left = flagLeft(u), half = FLAG.depth / 2;
  return [[left, v - half], [left + FLAG.width, v - half], [left + FLAG.width, v + half], [left, v + half]];
};

function sceneAt(x, y, centerline, fractions) {
  const project = ([u, v, z]) => [roundCoordinate(x + u), roundCoordinate(y + v * VIEW.squash - z)];
  const band = offsetBand(centerline.map((sample) => sample.point), centerline.map((sample) => sample.half));
  const road = extrusionFaces(project, [band.points], 0, ROAD.thickness);
  const lane = centerline.map(({ point: [u, v] }) => project([u, v, ROAD.thickness]));
  const poles = fractions.map((fraction, index) => {
    const base = pointAlong(centerline, fraction), ring = poleRing(base), top = ROAD.thickness + POLE.height;
    return {
      index, depth: base[1],
      shadow: contactShadow(project, ring, ROAD.thickness, POLE.spread),
      pole: extrusionFaces(project, [ring], ROAD.thickness, POLE.height),
      flag: extrusionFaces(project, [flagFootprint(base)], top - FLAG.height, FLAG.height),
      number: project([flagLeft(base[0]) + FLAG.width / 2, base[1] + FLAG.depth / 2, top - FLAG.height / 2]),
    };
  }).sort((a, b) => a.depth - b.depth);
  const points = [road, ...poles.flatMap((pole) => [pole.pole, pole.flag])].flatMap((faces) => [faces.top, ...faces.sides.map((side) => side.points)]).flat();
  const bounds = {
    minX: Math.min(...points.map(([px]) => px)), maxX: Math.max(...points.map(([px]) => px)),
    minY: Math.min(...points.map(([, py]) => py)), maxY: Math.max(...points.map(([, py]) => py)),
  };
  return { road, lane, poles, bounds };
}

export function layoutGroundSpiral({ milestones }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const days = milestones.map(({ date }, index) => calendarDay(date, `milestones[${index}].date`));
  const fractions = days.map((day) => (day - days[0]) / (days.at(-1) - days[0]));
  const centerline = spiralCenterline();
  const badgeSize = BADGE_SIZES[LABEL.badge].badgeSize;
  const texts = milestones.map((milestone, index) => {
    const parts = [
      wrapLines(monthYear(milestone.date, localize), { style: TYPE_SCALE.smallStrong, maxWidth: LABEL.width, wordCap: Infinity, measureText }),
      wrapLines(milestone.title, { style: style.title, maxWidth: LABEL.width, wordCap: Infinity, measureText }),
      wrapLines(milestone.description, { style: TYPE_SCALE.small, maxWidth: LABEL.width, wordCap: Infinity, measureText }),
    ];
    const textHeight = parts.reduce((sum, part) => sum + part.height, 0) + LABEL.lineGap * (parts.length - 1);
    return {
      parts, number: measureBadgeLabel(String(index + 1), { size: LABEL.badge, measureText }),
      flagNumber: wrapLines(String(index + 1), { style: TYPE_SCALE.smallStrong, maxWidth: FLAG.width, measureText }),
      width: badgeSize + LABEL.textGap + Math.ceil(Math.max(...parts.map((part) => part.width))), height: Math.max(badgeSize, textHeight),
    };
  });
  const split = Math.ceil(milestones.length / 2);
  const columns = [texts.slice(0, split), texts.slice(split)];
  const columnWidth = (column) => Math.max(...column.map((text) => text.width));
  const columnHeight = (column) => column.reduce((sum, text) => sum + text.height, 0) + LABEL.spread * (column.length - 1);

  const draft = sceneAt(0, 0, centerline, fractions);
  const leftWidth = columnWidth(columns[0]) + LABEL.gap;
  const spiralHeight = draft.bounds.maxY - draft.bounds.minY, inner = Math.max(spiralHeight, ...columns.map(columnHeight));
  const scene = sceneAt(padding + leftWidth - draft.bounds.minX, padding + (inner - spiralHeight) / 2 - draft.bounds.minY, centerline, fractions);
  const labels = columns.flatMap((column, side) => {
    let y = padding + (inner - columnHeight(column)) / 2;
    const x = side ? scene.bounds.maxX + LABEL.gap : padding;
    return column.map((text, order) => {
      const top = y;
      y += text.height + LABEL.spread;
      return { index: side * split + order, text, x: roundCoordinate(x), textX: roundCoordinate(x + badgeSize + LABEL.textGap), top: roundCoordinate(top) };
    });
  });
  return { width: evenCeil(scene.bounds.maxX + LABEL.gap + columnWidth(columns[1]) + padding), height: evenCeil(inner + 2 * padding), ...scene, labels, texts };
}

export function GroundSpiralBody({ layout, options }) {
  const theme = useTheme();
  const tones = itemColors(layout.poles.length, { ...options, accent: options.accent ?? theme.colors.accent, palette: options.palette || theme.colors.palette });
  const asphalt = theme.mode === "dark" ? mixHex(theme.colors.surface, theme.colors.strong, ASPHALT.dark) : mixHex(theme.colors.strong, theme.colors.surface, ASPHALT.light);
  const roadTop = prismFaceFills(asphalt, theme).top;
  const lane = contrastRatio(roadTop, theme.colors.surface) >= ASPHALT.markingContrast ? theme.colors.surface : textOn(roadTop);
  const treatment = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const lanePath = `M${layout.lane.map((point) => point.join(" ")).join("L")}`;
  return <g>
    <StyleSolid faces={layout.road} color={asphalt} treatment={treatment} />
    <path d={lanePath} fill="none" stroke={lane} strokeWidth={MARKING.width} strokeDasharray={`${MARKING.dash} ${MARKING.space}`} strokeLinecap="round" />
    {layout.poles.map((pole) => <SolidShadow key={pole.index} points={pole.shadow} kind="contact" />)}
    {layout.poles.map((pole) => <g key={pole.index}>
      <StyleSolid faces={pole.pole} color={theme.colors.muted} treatment={treatment} />
      <StyleSolid faces={pole.flag} color={tones[pole.index]} treatment={treatment} />
      <TextLines textLines={layout.texts[pole.index].flagNumber} x={pole.number[0]} y={roundCoordinate(pole.number[1] - TYPE_SCALE.smallStrong.lineSpacing / 2)} anchor="middle" textColor={textOn(prismFaceFills(tones[pole.index], theme).left)} />
    </g>)}
    {layout.labels.map((label) => {
      const [date, title, description] = label.text.parts;
      const titleY = label.top + date.height + LABEL.lineGap, descriptionY = titleY + title.height + LABEL.lineGap;
      return <g key={label.index}>
        <Badge label={label.text.number} size={LABEL.badge} x={label.x} y={label.top} color={tones[label.index]} variant="solid" />
        <TextLines textLines={date} x={label.textX} y={label.top} textColor={accentShade(tones[label.index], theme)} />
        <TextLines textLines={title} x={label.textX} y={titleY} textColor={theme.colors.strong} />
        <TextLines textLines={description} x={label.textX} y={descriptionY} textColor={theme.colors.muted} />
      </g>;
    })}
  </g>;
}

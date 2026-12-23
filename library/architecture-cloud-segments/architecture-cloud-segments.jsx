import React from "react";
import {
  BADGE_SIZES, Badge, Connector, Marker, Surface, TYPE_SCALE, TextLines, evenCeil, markerExtent, mixHex, roundCoordinate, scopedId, seriesColors,
  styleGeometry, styleText, textOn, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// The cloud's lobes as fractions of its width: centre x, radius, and centre height above the flat base. The outer lobes
// rest on the base; the inner ones dip below it and are cut flat. Neighbouring lobes meet in a concave fillet of fillet
// widths, so the outline is one smooth curve.
const CLOUD = Object.freeze({
  lobes: Object.freeze([[0.1, 0.1, 0.1], [0.27, 0.15, 0.12], [0.5, 0.19, 0.12], [0.72, 0.15, 0.1], [0.9, 0.1, 0.1]]),
  fillet: 0.03,
});
// The cloud is a slab depth px thick, receding x px right and y px up. Its silhouette is sampled every step px and every
// depth fraction in slices; the top wall and the cut faces take the light from above and the right.
const DEPTH = Object.freeze({ x: 22, y: 16, step: 3, slices: 24, wallFrom: 0.5, wallTo: 0.22, cut: 0.24, frontLift: 0.12, frontShade: 0.12, rim: 0.6, rimWidth: 1.5 });
// Each segment is at least minWidth wide, gap px apart, and widens by growth until its badge and title fit inset px clear of
// its outline, sitting padBottom above the base with badgeGap between badge and title.
const SEGMENT = Object.freeze({ minWidth: 150, gap: 10, growth: 8, maxWidth: 430, text: 150, wordCap: 330, inset: 10, padBottom: 18, badge: "lg", badgeGap: 8 });
// A rain line drops drop px from each segment to a marker; the description hangs textGap px below it.
const RAIN = Object.freeze({ drop: 26, line: 1.5, marker: "sm", textGap: 8, text: 160, wordCap: 300 });
const NOTE = Object.freeze({ text: "Schematic shape", gap: 14 });

function upperIntersection([ax, ay], ra, [bx, by], rb) {
  const dx = bx - ax, dy = by - ay, distance = Math.hypot(dx, dy);
  const along = (distance ** 2 + ra ** 2 - rb ** 2) / (2 * distance), rise = Math.sqrt(Math.max(0, ra ** 2 - along ** 2));
  const mx = ax + (dx * along) / distance, my = ay + (dy * along) / distance;
  const first = [mx + (rise * dy) / distance, my - (rise * dx) / distance], second = [mx - (rise * dy) / distance, my + (rise * dx) / distance];
  return first[1] < second[1] ? first : second;
}

function cloudProfile(width) {
  const lobes = CLOUD.lobes.map(([x, radius, height]) => ({ x: x * width, y: -height * width, radius: radius * width }));
  const fillet = CLOUD.fillet * width;
  const valleys = lobes.slice(0, -1).map((lobe, index) => {
    const next = lobes[index + 1];
    const [x, y] = upperIntersection([lobe.x, lobe.y], lobe.radius + fillet, [next.x, next.y], next.radius + fillet);
    const touch = (circle) => circle.x + ((x - circle.x) * circle.radius) / (circle.radius + fillet);
    return { x, y, from: touch(lobe), to: touch(next) };
  });
  const reach = (radius, dx) => Math.sqrt(Math.max(0, radius ** 2 - dx ** 2));
  const first = lobes[0], last = lobes.at(-1);
  const topOf = (lobe, x) => lobe.y - reach(lobe.radius, x - lobe.x);
  const top = (x) => {
    if (x <= first.x) return topOf(first, x);
    if (x >= last.x) return topOf(last, x);
    const valley = valleys.find((candidate) => x >= candidate.from && x <= candidate.to);
    if (valley) return valley.y + reach(fillet, x - valley.x);
    return Math.min(...lobes.filter((lobe) => Math.abs(x - lobe.x) <= lobe.radius).map((lobe) => topOf(lobe, x)));
  };
  const bottom = (x) => {
    if (x >= first.x && x <= last.x) return 0;
    const lobe = x < first.x ? first : last;
    return Math.min(0, lobe.y + reach(lobe.radius, x - lobe.x));
  };
  return { top, bottom };
}

function spaced(from, to, step) {
  const count = Math.max(2, Math.ceil((to - from) / step) + 1);
  return Array.from({ length: count }, (_, index) => from + ((to - from) * index) / (count - 1));
}

// One slice of the slab between x0 and x1: its front face, the silhouette it sweeps receding into depth, and its right
// cut face.
function sliceSolid(profile, x0, x1) {
  const front = spaced(x0, x1, DEPTH.step);
  const behind = spaced(x1, x1 + DEPTH.x, DEPTH.step).slice(1);
  const envelope = (x) => {
    const near = Math.max(0, (x - x1) / DEPTH.x), far = Math.min(1, (x - x0) / DEPTH.x);
    const depths = spaced(near, far, (far - near) / DEPTH.slices || 1);
    const points = depths.map((depth) => x - depth * DEPTH.x).map((at, index) => [profile.top(at) - depths[index] * DEPTH.y, profile.bottom(at) - depths[index] * DEPTH.y]);
    return [Math.min(...points.map(([upper]) => upper)), Math.max(...points.map(([, lower]) => lower))];
  };
  const sweep = [...front, ...behind].map((x) => [x, ...envelope(x)]);
  const rim = front.map((x) => [x, profile.top(x)]);
  return {
    front: [...rim, ...[...front].reverse().map((x) => [x, profile.bottom(x)])],
    rim,
    silhouette: [...sweep.map(([x, upper]) => [x, upper]), ...[...sweep].reverse().map(([x, , lower]) => [x, lower])],
    cut: [[x1, profile.top(x1)], [x1 + DEPTH.x, profile.top(x1) - DEPTH.y], [x1 + DEPTH.x, profile.bottom(x1) - DEPTH.y], [x1, profile.bottom(x1)]],
  };
}

export function layoutCloud({ parts }, measureText, options, label) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const badgeSize = BADGE_SIZES[SEGMENT.badge].badgeSize, markerReach = markerExtent(RAIN.marker);
  const blocks = parts.map((part) => {
    const title = wrapLines(part.title, { style: style.title, maxWidth: SEGMENT.text, wordCap: SEGMENT.wordCap, measureText });
    const description = wrapLines(part.description, { style: TYPE_SCALE.small, maxWidth: RAIN.text, wordCap: RAIN.wordCap, measureText });
    return { title, description, contentWidth: Math.max(badgeSize, title.width) };
  });
  const count = parts.length;
  const contentHeight = badgeSize + SEGMENT.badgeGap + Math.max(...blocks.map((block) => block.title.height));
  const widest = Math.max(...blocks.map((block) => block.contentWidth + SEGMENT.inset * 2), ...blocks.map((block) => block.description.width));

  let column = evenCeil(Math.max(SEGMENT.minWidth, widest));
  const fitted = (segmentWidth) => {
    const width = count * segmentWidth + (count - 1) * SEGMENT.gap, profile = cloudProfile(width);
    const labelSpan = blocks.flatMap((block, index) => {
      const center = index * (segmentWidth + SEGMENT.gap) + segmentWidth / 2;
      const half = block.contentWidth / 2 + SEGMENT.inset;
      return spaced(center - half, center + half, DEPTH.step);
    });
    const contentBottom = Math.min(-SEGMENT.padBottom, ...labelSpan.map((x) => profile.bottom(x) - SEGMENT.inset));
    const contentTop = contentBottom - contentHeight;
    return labelSpan.every((x) => profile.top(x) <= contentTop - SEGMENT.inset) && { width, profile, contentTop };
  };
  let cloud = fitted(column);
  while (!cloud) {
    column += SEGMENT.growth;
    if (column > SEGMENT.maxWidth) throw new Error(`Cloud cannot hold ${count} segments`);
    cloud = fitted(column);
  }
  const { width, profile, contentTop } = cloud;
  const pitch = column + SEGMENT.gap;
  const slices = parts.map((_, index) => sliceSolid(profile, index * pitch, index * pitch + column));
  const cloudTop = Math.min(...slices.flatMap((slice) => slice.silhouette.map(([, y]) => y)));
  const markerY = RAIN.drop, descriptionTop = markerY + markerReach + RAIN.textGap;
  const descriptionBottom = descriptionTop + Math.max(...blocks.map((block) => block.description.height));
  const note = wrapLines(label(NOTE.text), { style: TYPE_SCALE.small, maxWidth: RAIN.text, measureText });
  const noteTop = descriptionBottom + NOTE.gap;

  const ox = padding, oy = roundCoordinate(padding - cloudTop);
  const at = ([x, y]) => [roundCoordinate(ox + x), roundCoordinate(oy + y)];
  const path = (points, closed = true) => `M${points.map((point) => at(point).join(" ")).join("L")}${closed ? "Z" : ""}`;
  const contentY = roundCoordinate(oy + contentTop);

  return {
    width: evenCeil(ox + width + DEPTH.x + padding), height: evenCeil(oy + noteTop + note.height + padding),
    cloudTop: roundCoordinate(oy + cloudTop), baseY: oy,
    segments: parts.map((part, index) => {
      const center = index * pitch + column / 2, block = blocks[index], slice = slices[index];
      return {
        index, icon: part.icon, block,
        silhouette: path(slice.silhouette), cut: path(slice.cut), front: path(slice.front), rim: path(slice.rim, false), last: index === count - 1,
        x: roundCoordinate(ox + center), badgeX: roundCoordinate(ox + center - badgeSize / 2), badgeY: contentY, titleY: contentY + badgeSize + SEGMENT.badgeGap,
        rainTop: roundCoordinate(oy + profile.bottom(center)), markerY: oy + markerY, descriptionY: oy + descriptionTop,
      };
    }),
    note: { text: note, x: roundCoordinate(ox + width), y: roundCoordinate(oy + noteTop) },
  };
}

export function CloudBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const dark = theme.mode === "dark";
  const ink = dark ? colors.surface : colors.strong, light = dark ? colors.strong : colors.surface;
  const tones = seriesColors(layout.segments.length, { palette: options.palette || colors.palette, theme });
  const shades = tones.map((tone) => {
    const front = [mixHex(tone, light, DEPTH.frontLift), mixHex(tone, ink, DEPTH.frontShade)];
    const wall = [mixHex(tone, light, DEPTH.wallFrom), mixHex(tone, light, DEPTH.wallTo)];
    return {
      tone, front, wall, cut: mixHex(tone, ink, DEPTH.cut), text: textOn(front[1]),
      frontId: scopedId("cloud-front", [...front, layout.cloudTop, layout.baseY]), wallId: scopedId("cloud-wall", [...wall, layout.cloudTop, layout.baseY]),
    };
  });
  const gradient = (id, [from, to]) => <linearGradient key={id} id={id} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={layout.cloudTop} y2={layout.baseY}>
    <stop offset="0" stopColor={from} />
    <stop offset="1" stopColor={to} />
  </linearGradient>;
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} />
    {!dark && <defs>{shades.flatMap((shade) => [gradient(shade.frontId, shade.front), gradient(shade.wallId, shade.wall)])}</defs>}
    {layout.segments.map((segment) => {
      const shade = shades[segment.index];
      return <g key={segment.index}>
        <path d={segment.silhouette} fill={dark ? shade.wall[1] : `url(#${shade.wallId})`} />
        {!segment.last && <path d={segment.cut} fill={shade.cut} />}
        <path d={segment.front} fill={dark ? shade.tone : `url(#${shade.frontId})`} />
        {!dark && <path d={segment.rim} fill="none" stroke={light} strokeOpacity={DEPTH.rim} strokeWidth={DEPTH.rimWidth} strokeLinecap="round" />}
        <Badge icon={segment.icon} size={SEGMENT.badge} x={segment.badgeX} y={segment.badgeY} radius="full" color={shade.tone} />
        <TextLines textLines={segment.block.title} x={segment.x} y={segment.titleY} anchor="middle" textColor={shade.text} />
        <Connector x1={segment.x} y1={segment.rainTop} x2={segment.x} y2={segment.markerY} color={shade.tone} lineWidth={RAIN.line} />
        <Marker x={segment.x} y={segment.markerY} size={RAIN.marker} color={shade.tone} />
        <TextLines textLines={segment.block.description} x={segment.x} y={segment.descriptionY} anchor="middle" textColor={colors.body} />
      </g>;
    })}
    <TextLines textLines={layout.note.text} x={layout.note.x} y={layout.note.y} anchor="end" textColor={colors.muted} />
  </g>;
}

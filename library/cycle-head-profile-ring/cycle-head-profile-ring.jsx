import React from "react";
import {
  BADGE_SIZES, Badge, Connector, Icon, Marker, Surface, TYPE_SCALE, TextLines, accentShade, evenCeil, roundCoordinate, scopedId, sectorPath, seriesColors, smoothPath,
  spreadLabels, styleGeometry, styleText, textOn, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// The head in side view, facing left, in skull radii around the skull's center: from the front of the neck, under the
// chin, up the lips, nose and brow, over the crown and down the back of the head to the back of the neck. The neck is
// cut straight across between the first and last points.
const PROFILE = Object.freeze([
  [-0.5, 1.36], [-0.5, 1.2], [-0.66, 1.1], [-0.92, 1.04], [-1.04, 0.94], [-1, 0.85], [-1.07, 0.77], [-1.03, 0.7], [-1.09, 0.63],
  [-1.07, 0.53], [-1.27, 0.42], [-1.06, 0.17], [-1.01, 0.05], [-1.06, -0.1], [-1.03, -0.4], [-0.86, -0.7], [-0.5, -0.94],
  [0, -1.02], [0.55, -0.88], [0.92, -0.44], [1, 0.05], [0.92, 0.48], [0.68, 0.84], [0.56, 1.14], [0.58, 1.36],
]);
// The skull ring, in skull radii and degrees clockwise from the top: it runs clockwise from the throat to the nape around
// an inner disc; each joint between segments bends forward by kink px at the middle of the ring's skull thickness and
// runs straight from there to the head's edge.
const RING = Object.freeze({ radius: 150, start: 205, sweep: 285, inner: 0.56, outer: 1.6, kink: 11, gap: 3, rim: 7, rimOpacity: 0.14 });
// A segment's icon and number sit at these radii, nudged forward by lean of the joint's bend.
const SEGMENT = Object.freeze({ icon: 22, iconRadius: 0.69, numberRadius: 0.88, lean: 0.6 });
// The disc inside the ring: a panel-colored gap, the bulb badge and the focus label under it.
const CORE = Object.freeze({ gap: 5, badge: "lg", textGap: 6, textWidth: 0.72 });
// A leader leaves the head's edge at a segment's middle, bends knee px beyond the head's widest point toward its label
// and runs tail px more before the text, textGap px from the label.
const LEADER = Object.freeze({ knee: 18, tail: 22, textGap: 8, marker: "sm", spreadAbove: 30 });
// Labels: text width and its widening cap, the gap between stacked labels and between title and description.
const LABEL = Object.freeze({ width: 200, wordCap: 320, gap: 14, titleGap: 2 });

const radians = (angle) => (angle * Math.PI) / 180;
const direction = (angle) => [Math.sin(radians(angle)), -Math.cos(radians(angle))];

// How far from the skull's center a ray at angle leaves the profile, in skull radii.
function profileReach(angle) {
  const [dx, dy] = direction(angle);
  return PROFILE.reduce((reach, [x1, y1], index) => {
    const [x2, y2] = PROFILE[(index + 1) % PROFILE.length];
    const ex = x2 - x1, ey = y2 - y1, denominator = dx * ey - dy * ex;
    if (!denominator) return reach;
    const t = (x1 * ey - y1 * ex) / denominator, s = (x1 * dy - y1 * dx) / denominator;
    return s >= 0 && s <= 1 && t > reach ? t : reach;
  }, 0);
}

export function layoutHeadProfileRing({ center, stages }, measureText, options) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const badgeSize = BADGE_SIZES[CORE.badge].badgeSize;
  const baseDiscRadius = RING.radius * RING.inner - CORE.gap;
  const centerText = wrapLines(center, { style: TYPE_SCALE.bodyStrong, maxWidth: Math.floor(baseDiscRadius * 2 * CORE.textWidth), wordCap: 190, measureText });
  const coreHeight = badgeSize + CORE.textGap + centerText.height;
  const coreReach = Math.hypot(centerText.width / 2, coreHeight / 2) + CORE.gap;
  const R = Math.max(RING.radius, evenCeil((coreReach + CORE.gap) / RING.inner));
  const xs = PROFILE.map(([x]) => x), ys = PROFILE.map(([, y]) => y);
  const head = { left: Math.min(...xs) * R, right: Math.max(...xs) * R, top: Math.min(...ys) * R, bottom: Math.max(...ys) * R };
  const blocks = stages.map((stage) => {
    const title = wrapLines(stage.title, { style: style.title, maxWidth: LABEL.width, wordCap: LABEL.wordCap, measureText });
    const description = wrapLines(stage.description, { style: TYPE_SCALE.small, maxWidth: LABEL.width, wordCap: LABEL.wordCap, measureText });
    return { title, description, width: Math.ceil(Math.max(title.width, description.width)), height: title.height + LABEL.titleGap + description.height };
  });
  const leftCount = Math.ceil(stages.length / 2);
  const sideWidth = (from, to) => Math.max(...blocks.slice(from, to).map((block) => block.width));
  const leftWidth = sideWidth(0, leftCount), rightWidth = sideWidth(leftCount, stages.length);
  const reachOut = LEADER.knee + LEADER.tail + LEADER.textGap;
  const cx = roundCoordinate(padding + leftWidth + reachOut - head.left), cy = 0;
  const at = (radius, angle) => {
    const [dx, dy] = direction(angle);
    return [roundCoordinate(cx + radius * dx), roundCoordinate(cy + radius * dy)];
  };
  const point = (radius, angle) => at(radius, angle).join(" ");

  const inner = RING.inner * R, middle = (RING.inner + 1) / 2 * R, outer = RING.outer * R;
  const width = RING.sweep / stages.length, bend = (RING.kink / middle) * 180 / Math.PI;
  const joint = (angle) => [point(middle, angle + bend), point(profileReach(angle) * R + RING.gap, angle)];
  const firstLine = style.title.lineSpacing / 2;
  const segments = stages.map((stage, index) => {
    const start = RING.start + index * width, end = start + width, mid = start + width / 2;
    const [kneeEnd, edgeEnd] = joint(end), [kneeStart, edgeStart] = joint(start);
    const path = `M${point(inner, start)}A${inner} ${inner} 0 0 1 ${point(inner, end)}L${kneeEnd}L${edgeEnd}L${point(outer, end)}A${outer} ${outer} 0 0 0 ${point(outer, start)}L${edgeStart}L${kneeStart}Z`;
    const lean = mid + bend * SEGMENT.lean;
    const number = wrapLines(String(index + 1).padStart(2, "0"), { style: TYPE_SCALE.smallStrong, maxWidth: R, measureText });
    const [iconX, iconY] = at(SEGMENT.iconRadius * R, lean), [numberX, numberY] = at(SEGMENT.numberRadius * R, lean);
    const anchor = at(profileReach(mid) * R, mid);
    return {
      index, path, icon: stage.icon, number, anchor, side: index < leftCount ? -1 : 1,
      iconX: roundCoordinate(iconX - SEGMENT.icon / 2), iconY: roundCoordinate(iconY - SEGMENT.icon / 2),
      numberX, numberY: roundCoordinate(numberY - number.height / 2),
      target: anchor[1] - firstLine + blocks[index].height / 2,
    };
  });

  const placeSide = (members) => {
    const tops = spreadLabels(members.map((segment) => ({ center: segment.target, height: blocks[segment.index].height })), { top: cy + head.top - LEADER.spreadAbove, gap: LABEL.gap });
    return members.map((segment, order) => {
      const block = blocks[segment.index], side = segment.side, top = tops[order];
      const rowY = roundCoordinate(top + firstLine);
      const kneeX = side < 0 ? cx + head.left - LEADER.knee : cx + head.right + LEADER.knee;
      const tailX = kneeX + side * LEADER.tail;
      return {
        ...segment, block, anchorSide: side < 0 ? "end" : "start",
        leader: [segment.anchor, [roundCoordinate(kneeX), rowY], [roundCoordinate(tailX), rowY]],
        textX: roundCoordinate(tailX + side * LEADER.textGap), titleY: roundCoordinate(top),
      };
    });
  };
  const labels = [...placeSide(segments.slice(0, leftCount)), ...placeSide(segments.slice(leftCount))];

  const discRadius = inner - CORE.gap;
  const coreTop = cy - coreHeight / 2;

  const top = Math.min(cy + head.top, ...labels.map((label) => label.titleY));
  const bottom = Math.max(cy + head.bottom, ...labels.map((label) => label.titleY + label.block.height));
  const shift = roundCoordinate(padding - top);
  const right = cx + head.right + reachOut + rightWidth;
  const profile = PROFILE.map(([x, y]) => [roundCoordinate(cx + x * R), roundCoordinate(cy + y * R)]);
  return {
    width: evenCeil(right + padding), height: evenCeil(bottom - top + padding * 2), shift,
    cx, cy, inner, discRadius,
    head: `${smoothPath(profile)}Z`,
    rim: sectorPath({ cx, cy, inner, outer: inner + RING.rim, start: RING.start, end: RING.start + RING.sweep }),
    labels,
    core: {
      badgeX: roundCoordinate(cx - badgeSize / 2), badgeY: roundCoordinate(coreTop),
      text: centerText, textY: roundCoordinate(coreTop + badgeSize + CORE.textGap),
    },
  };
}

export function HeadProfileRingBody({ layout, options }) {
  const theme = useTheme();
  const { colors } = theme;
  const tones = seriesColors(layout.labels.length, { palette: options.palette || colors.palette, theme });
  const clip = scopedId("head-profile-ring", [layout.cx, layout.inner, layout.labels.length]);
    return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} />
    <g transform={`translate(0 ${layout.shift})`}>
      <defs><clipPath id={clip}><path d={layout.head} /></clipPath></defs>
      <path d={layout.head} fill={colors.edge} />
      <g clipPath={`url(#${clip})`}>
        {layout.labels.map((label) => <path key={label.index} d={label.path} fill={tones[label.index]} />)}
        <path d={layout.rim} fill={colors.strong} fillOpacity={RING.rimOpacity} />
        {layout.labels.map((label) => <path key={label.index} d={label.path} fill="none" stroke={colors.soft} strokeWidth={RING.gap} strokeLinejoin="round" />)}
      </g>
      <circle cx={layout.cx} cy={layout.cy} r={layout.inner} fill={colors.soft} />
      <circle cx={layout.cx} cy={layout.cy} r={layout.discRadius} fill={colors.surface} stroke={colors.edge} strokeWidth={1.5} />
      <Badge icon="tabler:bulb" size={CORE.badge} x={layout.core.badgeX} y={layout.core.badgeY} radius="full" variant="tint" />
      <TextLines textLines={layout.core.text} x={layout.cx} y={layout.core.textY} anchor="middle" textColor={colors.strong} />
      {layout.labels.map((label) => {
        const tone = tones[label.index], ink = textOn(tone);
        return <g key={label.index}>
          <Icon icon={label.icon} x={label.iconX} y={label.iconY} size={SEGMENT.icon} color={ink} />
          <TextLines textLines={label.number} x={label.numberX} y={label.numberY} anchor="middle" textColor={ink} />
          {label.leader.slice(1).map(([x2, y2], leg) => {
            const [x1, y1] = label.leader[leg];
            return <Connector key={leg} x1={x1} y1={y1} x2={x2} y2={y2} color={tone} lineWidth={1.5} />;
          })}
          <Marker x={label.anchor[0]} y={label.anchor[1]} size={LEADER.marker} color={tone} />
          <TextLines textLines={label.block.title} x={label.textX} y={label.titleY} anchor={label.anchorSide} textColor={accentShade(tone, theme)} />
          <TextLines textLines={label.block.description} x={label.textX} y={label.titleY + label.block.title.height + LABEL.titleGap} anchor={label.anchorSide} textColor={colors.muted} />
        </g>;
      })}
    </g>
  </g>;
}

import React from "react";
import {
  Badge, BADGE_SIZES, Connector, Pill, Surface, TYPE_SCALE, TextLines, TwistShade, evenCeil, measurePill, mixHex, roundCoordinate, scopedId, seriesColors, styleGeometry, styleText,
  useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// Two ribbons, ribbon px wide and thickness px thick, wind around a vertical axis at radius. Each step's rung sits a
// quarter turn below the last, at least minPitch px apart, so the strands cross between pairs of rungs and turn edge-on
// at the sides. Every quarter turn is sampled samples times. A strand's far face is mixed backShade toward the theme's
// darkest role, its outline edgeShade.
const HELIX = Object.freeze({ radius: 86, ribbon: 30, thickness: 3, minPitch: 80, samples: 12, edgeShade: 0.24, backShade: 0.34 });
// A rung is a rod height px thick through the axis, blending from one strand's color to the other's; its far end is mixed
// depthShade toward the darkest role, and a sheen over its top and a shade under it round it.
const RUNG = Object.freeze({ height: 18, depthShade: 0.3, edgeShade: 0.22, sheen: 0.34, shade: 0.16 });
// A label sits gap px beyond the ribbons' widest reach: its number pill, then its text pillGap further out. Labels on one
// side clear by rowGap; the leader leaves the ribbon reachGap px out from its edge, at a knob.
const LABEL = Object.freeze({ width: 228, gap: 30, pillGap: 8, titleGap: 3, rowGap: 18, reachGap: 4, knob: 2.5 });
// The side names sit gap px above the strands' top ends, never closer than centerGap to the axis.
const NAME = Object.freeze({ gap: 10, centerGap: 6 });
const ICON = Object.freeze({ size: "sm" });

const QUARTER_TURN = Math.PI / 2;
const polygonPath = (points) => `M${points.map((point) => point.join(" ")).join("L")}Z`;
const roundPoint = (point) => point.map(roundCoordinate);

function crossingsAt(points, y) {
  return points.flatMap((from, index) => {
    const to = points[(index + 1) % points.length];
    if (from[1] === to[1] || (from[1] - y) * (to[1] - y) > 0) return [];
    return [from[0] + (to[0] - from[0]) * (y - from[1]) / (to[1] - from[1])];
  });
}

export function layoutDoubleHelix({ leftLabel, rightLabel, steps }, measureText, options) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const labels = steps.map((step, index) => {
    const title = wrapLines(step.title, { style: style.title, maxWidth: LABEL.width, wordCap: Infinity, measureText });
    const description = wrapLines(step.description, { style: TYPE_SCALE.small, maxWidth: LABEL.width, wordCap: Infinity, measureText });
    const pill = measurePill(String(index + 1).padStart(2, "0"), { size: "sm", measureText });
    return { title, description, pill, textWidth: Math.ceil(Math.max(title.width, description.width)), height: title.height + LABEL.titleGap + description.height };
  });
  const pitch = Math.max(HELIX.minPitch, evenCeil((Math.max(...labels.map((label) => label.height)) + LABEL.rowGap) / 2));
  const rise = pitch / QUARTER_TURN, radius = HELIX.radius, half = HELIX.ribbon / 2, slant = Math.hypot(rise, radius);
  const halfTurns = steps.length / 2;

  // A strand is a ribbon lying on the cylinder: its width runs across its path within the cylinder's surface, so it shows
  // its face where it crosses the middle and turns edge-on at the sides. offset is the strand's angle around the axis.
  const ribbonAt = (phase, offset) => {
    const angle = phase + offset, y = rise * phase, x = radius * Math.cos(angle);
    const across = [-Math.sin(angle) * rise / slant * half, -radius / slant * half];
    return { center: roundPoint([x, y]), plus: roundPoint([x + across[0], y + across[1]]), minus: roundPoint([x - across[0], y - across[1]]) };
  };
  const samples = 2 * HELIX.samples;
  const strands = [Math.PI, 0].map((offset) => {
    const lobes = Array.from({ length: halfTurns }, (_, turn) => {
      const cut = Array.from({ length: samples + 1 }, (_, index) => ribbonAt(Math.PI * (turn + index / samples), offset));
      const outline = (part) => [...part.map((point) => point.plus), ...[...part].reverse().map((point) => point.minus)];
      const middle = cut[HELIX.samples].center;
      return {
        front: Math.cos(Math.PI * turn + offset) > 0,
        points: outline(cut),
        halves: [cut.slice(0, HELIX.samples + 1), cut.slice(HELIX.samples)].map((part, index) => ({ points: outline(part), from: middle, to: index ? cut.at(-1).center : cut[0].center })),
      };
    });
    const pinches = Array.from({ length: halfTurns + 1 }, (_, turn) => {
      const { plus, minus } = ribbonAt(Math.PI * turn, offset);
      return { from: plus, to: minus };
    });
    return { lobes, pinches };
  });
  const lobes = strands.flatMap((strand) => strand.lobes);

  const outer = radius + half, anchor = outer + LABEL.gap;
  const rungs = steps.map((step, index) => {
    const phase = QUARTER_TURN / 2 + index * QUARTER_TURN, y = roundCoordinate(rise * phase);
    const side = index % 2 ? 1 : -1, label = labels[index];
    const reach = Math.max(...lobes.flatMap((lobe) => crossingsAt(lobe.points, y)).map((x) => side * x));
    const pillX = side < 0 ? -anchor - label.pill.width : anchor;
    const titleTop = roundCoordinate(y - style.title.lineSpacing / 2);
    return {
      step, label, side, y,
      ends: [roundCoordinate(-radius * Math.cos(phase)), roundCoordinate(radius * Math.cos(phase))],
      secondFront: Math.sin(phase) > 0,
      leader: { from: [roundCoordinate(side * (reach + LABEL.reachGap)), y], to: [side * (anchor - LABEL.reachGap), y] },
      pillX, pillY: roundCoordinate(y - label.pill.height / 2),
      textX: side < 0 ? pillX - LABEL.pillGap : anchor + label.pill.width + LABEL.pillGap,
      titleTop, descriptionTop: titleTop + label.title.height + LABEL.titleGap,
    };
  });

  const pinchHalf = radius / slant * half;
  const names = [leftLabel, rightLabel].map((label) => measurePill(label, { size: "md", measureText }));
  const nameY = roundCoordinate(-pinchHalf - NAME.gap - names[0].height);
  const nameXs = [Math.min(-radius - names[0].width / 2, -NAME.centerGap - names[0].width), Math.max(radius - names[1].width / 2, NAME.centerGap)].map(roundCoordinate);

  const left = Math.min(nameXs[0], ...rungs.map((rung) => rung.side < 0 ? rung.textX - rung.label.textWidth : -outer));
  const right = Math.max(nameXs[1] + names[1].width, ...rungs.map((rung) => rung.side > 0 ? rung.textX + rung.label.textWidth : outer));
  const bottom = Math.max(rise * Math.PI * halfTurns + pinchHalf + HELIX.thickness, ...rungs.map((rung) => rung.descriptionTop + rung.label.description.height));
  return {
    width: evenCeil(right - left + 2 * padding), height: evenCeil(bottom - nameY + 2 * padding),
    shift: [Math.round(padding - left), Math.round(padding - nameY)],
    strands, rungs, names, nameXs, nameY, badgeSize: BADGE_SIZES[ICON.size].badgeSize,
  };
}

export function DoubleHelixBody({ layout, options }) {
  const theme = useTheme();
  const { colors } = theme;
  const light = theme.mode !== "dark";
  const shadeInk = light ? colors.strong : colors.surface;
  const strandColors = seriesColors(2, { palette: options.palette || colors.palette, theme });
  const faceOf = (color, front) => front ? color : mixHex(color, shadeInk, HELIX.backShade);
  const sheenId = scopedId("helix-rung-sheen", [RUNG.height, RUNG.sheen, RUNG.shade]);

  const lobe = (item, color, key) => {
    const fill = faceOf(color, item.front);
    return <g key={key}>
      <path d={polygonPath(item.points)} fill={fill} />
      {item.halves.map((part, index) => <TwistShade key={index} points={part.points} from={part.from} to={part.to} color={fill} />)}
      <path d={polygonPath(item.points)} fill="none" stroke={mixHex(fill, shadeInk, HELIX.edgeShade)} strokeWidth={1} strokeLinejoin="round" />
    </g>;
  };
  const strandLobes = (front) => layout.strands.flatMap((strand, index) => strand.lobes.filter((item) => item.front === front).map((item, order) => lobe(item, strandColors[index], `${index}-${order}`)));

  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} />
    {light && <defs>
      <linearGradient id={sheenId} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={colors.surface} stopOpacity={RUNG.sheen} />
        <stop offset="0.5" stopColor={colors.surface} stopOpacity="0" />
        <stop offset="0.6" stopColor={colors.strong} stopOpacity="0" />
        <stop offset="1" stopColor={colors.strong} stopOpacity={RUNG.shade} />
      </linearGradient>
    </defs>}
    <g transform={`translate(${layout.shift[0]} ${layout.shift[1]})`}>
      {strandLobes(false)}
      {layout.rungs.map((rung, index) => {
        const [x1, x2] = rung.ends, top = rung.y - RUNG.height / 2;
        const endColors = strandColors.map((color, end) => (end === 1) === rung.secondFront ? color : mixHex(color, shadeInk, RUNG.depthShade));
        const id = scopedId("helix-rung", [x1, x2, rung.y, ...endColors]);
        const box = { x: Math.min(x1, x2), y: top, width: Math.abs(x2 - x1), height: RUNG.height, rx: RUNG.height / 2 };
        return <g key={index}>
          <defs>
            <linearGradient id={id} gradientUnits="userSpaceOnUse" x1={x1} y1={rung.y} x2={x2} y2={rung.y}>
              <stop offset="0" stopColor={endColors[0]} />
              <stop offset="1" stopColor={endColors[1]} />
            </linearGradient>
          </defs>
          <rect {...box} fill={`url(#${id})`} stroke={mixHex(mixHex(endColors[0], endColors[1], 0.5), shadeInk, RUNG.edgeShade)} strokeWidth={1} />
          {light && <rect {...box} fill={`url(#${sheenId})`} />}
        </g>;
      })}
      {strandLobes(true)}
      {layout.strands.map((strand, index) => strand.pinches.map((pinch, order) => <Connector key={`${index}-${order}`} x1={pinch.from[0]} y1={pinch.from[1]} x2={pinch.to[0]} y2={pinch.to[1]} color={mixHex(strandColors[index], shadeInk, HELIX.edgeShade)} lineWidth={HELIX.thickness} />))}
      {layout.rungs.map((rung, index) => <g key={index}>
        <Connector x1={rung.leader.from[0]} y1={rung.y} x2={rung.leader.to[0]} y2={rung.y} />
        <circle cx={rung.leader.from[0]} cy={rung.y} r={LABEL.knob} fill={colors.line} />
        <Badge icon={rung.step.icon} size={ICON.size} radius="full" x={roundCoordinate(-layout.badgeSize / 2)} y={roundCoordinate(rung.y - layout.badgeSize / 2)} />
        <Pill pill={rung.label.pill} x={rung.pillX} y={rung.pillY} variant="solid" />
        <TextLines textLines={rung.label.title} x={rung.textX} y={rung.titleTop} anchor={rung.side < 0 ? "end" : "start"} />
        <TextLines textLines={rung.label.description} x={rung.textX} y={rung.descriptionTop} anchor={rung.side < 0 ? "end" : "start"} textColor={colors.muted} />
      </g>)}
      {layout.names.map((pill, index) => <Pill key={index} pill={pill} x={layout.nameXs[index]} y={layout.nameY} color={strandColors[index]} variant="solid" />)}
    </g>
  </g>;
}

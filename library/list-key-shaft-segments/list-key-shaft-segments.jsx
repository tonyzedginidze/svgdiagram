import React from "react";
import {
  Badge, BADGE_SIZES, Connector, Surface, TYPE_SCALE, TextFitError, TextLines, accentShade, evenCeil, mixHex, roundCoordinate, roundedPolygonPath, scopedId, seriesColors, styleGeometry,
  styleText, textOn, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// The blade is height tall with one tooth of tooth depth under each segment, its flanks run segment fractions long; the
// key is thick px deep, seen as an edge under every face; corners soften by corner px.
const KEY = Object.freeze({ blade: 76, tooth: 16, flank: 0.2, thick: 7, corner: 3, segment: 116 });
// The round bow grows from minRadius until the goal fits beside its hole (hole of the radius, centered offset radii
// left of the middle), keeping inset px clear of the rim; a neck shoulder px taller than the blade joins it to the blade.
const BOW = Object.freeze({ minRadius: 84, maxRadius: 245, hole: 0.17, offset: 0.55, holeGap: 12, inset: 12, goal: 150, wordCap: 310, shoulder: 8, fillet: 18, neck: 22 });
// The tip: a chamfered point length px long, its top running top of the length before it slopes to the point.
const TIP = Object.freeze({ length: 62, top: 0.42, point: 0.18, heel: 0.78 });
// Labels alternate above and below, leader px from the key, one segment-pair wide less gap; title and description
// stack titleGap apart.
const LABEL = Object.freeze({ leader: 24, gap: 14, titleGap: 3, wordCap: 340, endGap: 4 });
// The face gradient lightens the top by light and deepens the bottom by deep; the edge is shaded by edge; highlights are
// the surface color at highlight opacity.
const MATERIAL = Object.freeze({ light: 0.24, deep: 0.08, edge: 0.34, metal: 0.5, highlight: 0.55, highlightWidth: 1.5, badge: "md", numberGap: 2 });

const point = ([x, y]) => [roundCoordinate(x), roundCoordinate(y)];
const polygon = (points) => roundedPolygonPath(points.map(point), KEY.corner);

function bowRadius(goal) {
  for (let radius = BOW.minRadius; radius <= BOW.maxRadius; radius += 2) {
    const left = radius * (BOW.hole - BOW.offset) + BOW.holeGap, right = left + goal.width, half = goal.height / 2, rim = radius - BOW.inset;
    if (Math.hypot(left, half) <= rim && Math.hypot(right, half) <= rim) return radius;
  }
  throw new TextFitError("The goal does not fit inside the key's bow; shorten it");
}

export function layoutKeyShaft({ goal, entries }, measureText, options) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const count = entries.length, labelWidth = KEY.segment * 2 - LABEL.gap;
  const goalBlock = wrapLines(goal, { style: style.title, maxWidth: BOW.goal, wordCap: BOW.wordCap, measureText });
  const radius = bowRadius(goalBlock);
  const labels = entries.map((entry) => {
    const title = wrapLines(entry.title, { style: style.title, maxWidth: labelWidth, wordCap: LABEL.wordCap, measureText });
    const description = wrapLines(entry.description, { style: TYPE_SCALE.small, maxWidth: labelWidth, wordCap: LABEL.wordCap, measureText });
    return { title, description, width: Math.max(title.width, description.width), height: title.height + LABEL.titleGap + description.height };
  });
  const segment = evenCeil(Math.max(KEY.segment, ...labels.map((label) => (label.width + LABEL.gap) / 2)));
  const above = labels.filter((_, index) => index % 2 === 0), below = labels.filter((_, index) => index % 2 === 1);
  const aboveHeight = Math.max(...above.map((label) => label.height)), belowHeight = Math.max(0, ...below.map((label) => label.height));
  const halfBlade = KEY.blade / 2, aboveReach = halfBlade + LABEL.leader, belowReach = halfBlade + KEY.tooth + KEY.thick + LABEL.leader;

  const top = Math.min(-radius, -aboveReach - aboveHeight);
  const by = padding - top, bx = padding + radius;
  const clearance = (label, index) => {
    const reach = index % 2 ? belowReach : aboveReach;
    if (reach >= radius) return -Infinity;
    return bx + Math.sqrt(radius * radius - reach * reach) + LABEL.gap - (index + 0.5) * segment + label.width / 2;
  };
  const x0 = Math.ceil(Math.max(bx + radius + BOW.neck, ...labels.map(clearance)));
  const x1 = x0 + count * segment, bladeTop = by - halfBlade, bladeBottom = by + halfBlade, toothBottom = bladeBottom + KEY.tooth;
  const flank = segment * KEY.flank, badgeSize = BADGE_SIZES[MATERIAL.badge].badgeSize;

  const segments = entries.map((entry, index) => {
    const left = x0 + index * segment, right = left + segment, center = left + segment / 2;
    const number = wrapLines(String(index + 1).padStart(2, "0"), { style: TYPE_SCALE.smallStrong, maxWidth: segment, measureText });
    const stack = badgeSize + MATERIAL.numberGap + number.height, stackTop = (bladeTop + toothBottom - stack) / 2;
    const label = labels[index], isAbove = index % 2 === 0;
    const labelTop = isAbove ? bladeTop - LABEL.leader - label.height : by + belowReach;
    return {
      icon: entry.icon, center: roundCoordinate(center), label, number, labelTop: roundCoordinate(labelTop),
      face: polygon([[left, bladeTop], [right, bladeTop], [right, bladeBottom], [right - flank, toothBottom], [left + flank, toothBottom], [left, bladeBottom]]),
      badgeX: roundCoordinate(center - badgeSize / 2), badgeY: roundCoordinate(stackTop), numberY: roundCoordinate(stackTop + badgeSize + MATERIAL.numberGap),
      leader: isAbove ? { from: bladeTop, to: labelTop + label.height + LABEL.endGap } : { from: toothBottom + KEY.thick, to: labelTop - LABEL.endGap },
    };
  });

  const neckHalf = halfBlade + BOW.shoulder, filletY = neckHalf + BOW.fillet, filletX = bx + Math.sqrt(radius * radius - filletY * filletY);
  const neck = `M${point([bx, by]).join(" ")}L${point([filletX, by - filletY]).join(" ")}Q${point([filletX + BOW.fillet * 0.4, by - neckHalf]).join(" ")} ${point([filletX + BOW.fillet * 1.4, by - neckHalf]).join(" ")}`
    + `L${point([x0 + KEY.corner * 2, by - neckHalf]).join(" ")}L${point([x0 + KEY.corner * 2, by + neckHalf]).join(" ")}L${point([filletX + BOW.fillet * 1.4, by + neckHalf]).join(" ")}`
    + `Q${point([filletX + BOW.fillet * 0.4, by + neckHalf]).join(" ")} ${point([filletX, by + filletY]).join(" ")}Z`;
  const tipEnd = x1 + TIP.length;
  const tip = polygon([[x1 - KEY.corner * 2, bladeTop], [x1 + TIP.length * TIP.top, bladeTop], [tipEnd, by + KEY.blade * TIP.point], [x1 + TIP.length * TIP.heel, bladeBottom], [x1 - KEY.corner * 2, bladeBottom]]);
  const holeRadius = radius * BOW.hole, holeX = bx - radius * BOW.offset;
  const chord = Math.sqrt(holeRadius * holeRadius - KEY.thick * KEY.thick / 4), chordY = by + KEY.thick / 2;
  const holeWall = `M${point([holeX - chord, chordY]).join(" ")}A${roundCoordinate(holeRadius)} ${roundCoordinate(holeRadius)} 0 1 1 ${point([holeX + chord, chordY]).join(" ")}`
    + `A${roundCoordinate(holeRadius)} ${roundCoordinate(holeRadius)} 0 0 0 ${point([holeX - chord, chordY]).join(" ")}Z`;

  const right = Math.max(tipEnd, ...segments.map((item) => item.center + item.label.width / 2));
  const bottom = Math.max(by + radius + KEY.thick, by + belowReach + belowHeight);
  return {
    width: evenCeil(right + padding), height: evenCeil(bottom + padding),
    bow: { cx: roundCoordinate(bx), cy: roundCoordinate(by), r: radius },
    hole: { cx: roundCoordinate(holeX), cy: roundCoordinate(by), r: roundCoordinate(holeRadius) }, holeWall,
    goal: goalBlock, goalX: roundCoordinate(holeX + holeRadius + BOW.holeGap), goalY: roundCoordinate(by - goalBlock.height / 2),
    neck, tip, segments,
    highlight: `M${point([x0, bladeTop + 1.5]).join(" ")}H${roundCoordinate(x1 + TIP.length * TIP.top - KEY.corner)}`,
    seams: segments.slice(1).map((item) => roundCoordinate(item.center - segment / 2 + 1)), bladeTop: roundCoordinate(bladeTop + KEY.corner), bladeBottom: roundCoordinate(bladeBottom),
  };
}

function FaceGradient({ id, fill }) {
  const { colors } = useTheme();
  return <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stopColor={mixHex(fill, colors.surface, MATERIAL.light)} />
    <stop offset="1" stopColor={mixHex(fill, colors.strong, MATERIAL.deep)} />
  </linearGradient>;
}

export function KeyShaftBody({ layout, options }) {
  const theme = useTheme();
  const { colors } = theme, lit = theme.mode !== "dark";
  const fills = seriesColors(layout.segments.length, { palette: options.palette || colors.palette, theme });
  const metal = mixHex(colors.muted, colors.surface, MATERIAL.metal);
  const paint = (fill) => (lit ? `url(#${scopedId("key-face", [fill])})` : fill);
  const edge = (fill) => mixHex(fill, colors.strong, MATERIAL.edge);
  const { bow, hole } = layout;
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} />
    {lit && <defs>{[metal, ...new Set(fills)].map((fill) => <FaceGradient key={fill} id={scopedId("key-face", [fill])} fill={fill} />)}</defs>}
    <g transform={`translate(0 ${KEY.thick})`}>
      <circle cx={bow.cx} cy={bow.cy} r={bow.r} fill={edge(metal)} />
      <path d={layout.neck} fill={edge(metal)} />
      <path d={layout.tip} fill={edge(metal)} />
      {layout.segments.map((item, index) => <path key={index} d={item.face} fill={edge(fills[index])} />)}
    </g>
    <circle cx={bow.cx} cy={bow.cy} r={bow.r} fill={paint(metal)} />
    <path d={layout.neck} fill={paint(metal)} />
    <path d={layout.tip} fill={paint(metal)} />
    <circle cx={hole.cx} cy={hole.cy} r={hole.r} fill={colors.soft} />
    <path d={layout.holeWall} fill={edge(metal)} />
    {layout.segments.map((item, index) => <path key={index} d={item.face} fill={paint(fills[index])} />)}
    {lit && <g stroke={colors.surface} strokeOpacity={MATERIAL.highlight} strokeWidth={MATERIAL.highlightWidth} fill="none">
      <path d={layout.highlight} />
      {layout.seams.map((x) => <path key={x} d={`M${x} ${layout.bladeTop}V${layout.bladeBottom}`} />)}
      <circle cx={bow.cx} cy={bow.cy} r={bow.r - 1.5} strokeDasharray={`${roundCoordinate(bow.r * 1.6)} ${roundCoordinate(bow.r * 10)}`} transform={`rotate(-150 ${bow.cx} ${bow.cy})`} />
    </g>}
    <TextLines textLines={layout.goal} x={layout.goalX} y={layout.goalY} textColor={textOn(metal)} />
    {layout.segments.map((item, index) => {
      const fill = fills[index];
      return <g key={index}>
        <Badge icon={item.icon} size={MATERIAL.badge} x={item.badgeX} y={item.badgeY} radius="full" color={fill} variant="tint" />
        <TextLines textLines={item.number} x={item.center} y={item.numberY} anchor="middle" textColor={textOn(fill)} />
        <Connector x1={item.center} y1={item.leader.from} x2={item.center} y2={item.leader.to} color={fill} cap="round" />
        <TextLines textLines={item.label.title} x={item.center} y={item.labelTop} anchor="middle" textColor={accentShade(fill, theme)} />
        <TextLines textLines={item.label.description} x={item.center} y={item.labelTop + item.label.title.height + LABEL.titleGap} anchor="middle" textColor={colors.muted} />
      </g>;
    })}
  </g>;
}

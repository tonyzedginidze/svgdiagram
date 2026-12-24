import React from "react";
import {
  englishLabels,
  Connector, StyleShape, StyleSolid, TYPE_SCALE, TextLines, accentShade, amountFormatter, evenCeil, extrusionFaces, intersectParts, mixHex, prismFaceFills, roundCoordinate,
  styleGeometry, styleText, textOn, useTheme, visibleParts, wrapLines,
} from "svgdiagram-ai/kit";

// The view looks down on the tool lying on its side: each unit of height lifts a point rise px and shifts it lean px,
// so the body shows its front and right walls while the floor keeps its true shape and every opening angle stays exact.
const VIEW = Object.freeze({ lean: -0.25, rise: 0.72 });
// The body is length long and width deep with round ends, height thick: two scales scale thick around a steel core set
// inset in from their edge; each round end is drawn with segments points.
const BODY = Object.freeze({ length: 330, width: 66, height: 30, scale: 3, inset: 1.5, segments: 16 });
// Tools reach this far from their pivot to the tip; up to perPivot of them sit in layers pitch apart, thickness thick,
// from the core's floor plus lift. A folded tool's last tip px show as its dashed outline and its key icon.
const TOOL = Object.freeze({ reach: 200, thickness: 4, pitch: 6, lift: 1, perPivot: 4, tip: 56, sample: 6 });
// A steel rivet this wide and tall caps each pivot.
const RIVET = Object.freeze({ radius: 7, height: 1.5, segments: 18 });
// Steel takes the theme's line color deepened this much toward its muted text, so open tools hold on light grounds.
const STEEL = 0.3;
// The opening gauge runs offset px past the tool tips, with ticks this long at each quarter.
const GAUGE = Object.freeze({ offset: 10, tick: 4, quarters: [25, 50, 75] });
// Tip labels start gap px past the tip, wrap at width, and move out step px at a time until they clear the body,
// every other label and every open tool by clearance px.
const LABEL = Object.freeze({ gap: 22, width: 150, lineGap: 1, step: 4, tries: 80, clearance: 6, leaderGap: 3 });
// The key sits gap px below the drawing; each folded tool shows its tip at iconScale along and full size across, iconGap
// px before its label,
// entries entryGap px apart in rows rowGap px apart.
const KEY = Object.freeze({ gap: 26, iconScale: 0.5, iconGap: 8, statusGap: 6, entryGap: 24, rowGap: 8, textGap: 10 });
const KEY_TEXT = "Opening angle shows adoption: folded 0%, upright 50%, fully open 100%";
const PLANNED = "Planned";

const quadratic = ([x0, y0], [cx, cy], [x1, y1]) => Array.from({ length: TOOL.sample }, (_, step) => {
  const t = (step + 1) / TOOL.sample, s = 1 - t;
  return [s * s * x0 + 2 * s * t * cx + t * t * x1, s * s * y0 + 2 * s * t * cy + t * t * y1];
});

// Each tool's outline along its own axis: x from the pivot to the tip at reach, y across. `back` and `edge` run from the
// pivot to the tip on either side; `split` is drawn between their tip ends.
const SHAPES = Object.freeze([
  { kind: "blade", back: [[0, -9], [150, -9], ...quadratic([150, -9], [186, -9], [200, 1])], edge: [[0, 9], [160, 9], ...quadratic([160, 9], [192, 8], [200, 1])] },
  { kind: "saw", back: [[0, -9], [186, -9], [200, -4]], edge: [[0, 9], ...Array.from({ length: 21 }, (_, step) => [[16 + 8 * step, 4], [22 + 8 * step, 9]]).flat(), [190, 6], [200, -4]] },
  { kind: "screwdriver", back: [[0, -9], [14, -5], [172, -5], [186, -8], [200, -7]], edge: [[0, 9], [14, 5], [172, 5], [186, 8], [200, 7]] },
  { kind: "scissors", back: [[0, -9], [14, -8], [140, -8], [200, -1]], edge: [[0, 9], [14, 8], [120, 8], [200, 1]], split: [[166, 0]] },
  { kind: "opener", back: [[0, -9], [14, -6], [150, -6], [164, -9], [200, -8]], edge: [[0, 9], [14, 6], [150, 6], [156, 9], [168, 9], [168, 2], [180, 2], [186, 9], [200, 8]] },
  { kind: "file", back: [[0, -9], [14, -6], [176, -6], ...quadratic([176, -6], [198, -6], [200, 0])], edge: [[0, 9], [14, 6], [176, 6], ...quadratic([176, 6], [198, 6], [200, 0])] },
  { kind: "awl", back: [[0, -9], [14, -7], [40, -6], [200, 0]], edge: [[0, 9], [14, 7], [40, 6], [200, 0]] },
  { kind: "pen blade", back: [[0, -9], [14, -6], [136, -6], [200, -1]], edge: [[0, 9], [14, 6], [176, 6], ...quadratic([176, 6], [196, 5], [200, -1])] },
]);

// The closed outline of a shape: a round tang around the pivot, the back to the tip, the split, and the edge back.
function shapeOutline(shape) {
  const tang = Array.from({ length: 9 }, (_, step) => {
    const angle = Math.PI / 2 + (Math.PI * step) / 8;
    return [9 * Math.cos(angle), 9 * Math.sin(angle)];
  });
  const points = [...tang, ...shape.back, ...(shape.split ?? []), ...[...shape.edge].reverse()];
  return points.filter((point, index) => {
    const next = points[(index + 1) % points.length];
    return Math.hypot(point[0] - next[0], point[1] - next[1]) > 1e-6;
  });
}

// The last TOOL.tip px of a shape, tip at the right, as the folded outline and the key icon show it.
function tipOutline(shape) {
  const from = TOOL.reach - TOOL.tip;
  return intersectParts(shapeOutline(shape), [[from, -20], [TOOL.reach + 1, -20], [TOOL.reach + 1, 20], [from, 20]])[0][0];
}

function stadium(left, right, radius) {
  const arc = (center, from) => Array.from({ length: BODY.segments + 1 }, (_, step) => {
    const angle = from + (Math.PI * step) / BODY.segments;
    return [center + radius * Math.cos(angle), radius * Math.sin(angle)];
  });
  return [...arc(right, -Math.PI / 2), ...arc(left, Math.PI / 2)];
}

function extentOf(points) {
  return {
    minX: Math.min(...points.map(([x]) => x)), maxX: Math.max(...points.map(([x]) => x)),
    minY: Math.min(...points.map(([, y]) => y)), maxY: Math.max(...points.map(([, y]) => y)),
  };
}

const facePoints = (faces) => [faces.top, ...faces.sides.map((side) => side.points)].flat();

function boxDistance(box, [x, y]) {
  return Math.hypot(Math.max(box.x - x, 0, x - box.x - box.width), Math.max(box.y - y, 0, y - box.y - box.height));
}

function segmentClear(box, [from, to], clearance) {
  return Array.from({ length: 33 }, (_, step) => [from[0] + ((to[0] - from[0]) * step) / 32, from[1] + ((to[1] - from[1]) * step) / 32])
    .every((point) => boxDistance(box, point) >= clearance);
}

const boxesClear = (a, b, gap) => a.x + a.width + gap <= b.x || b.x + b.width + gap <= a.x || a.y + a.height + gap <= b.y || b.y + b.height + gap <= a.y;

// The first pivot fans its tools over the back of the body, the second over the front; each turns from lying along the
// body toward the other pivot (0%) to pointing straight out past its own end (100%).
function toolDirection(side, percent) {
  const turn = (Math.PI * percent) / 100;
  return side === 0 ? [Math.cos(turn), -Math.sin(turn)] : [-Math.cos(turn), Math.sin(turn)];
}

function placeTool(shape, pivot, direction) {
  const across = [-direction[1], direction[0]];
  return shapeOutline(shape).map(([x, y]) => [pivot[0] + x * direction[0] + y * across[0], pivot[1] + x * direction[1] + y * across[1]]);
}

function composeMultitool(tools, origin) {
  const project = ([u, v, z]) => [roundCoordinate(origin[0] + u + z * VIEW.lean), roundCoordinate(origin[1] + v - z * VIEW.rise)];
  const radius = BODY.width / 2, pivots = [[radius, 0], [BODY.length - radius, 0]];
  const outline = stadium(radius, BODY.length - radius, radius);
  const body = [
    { part: "scale", faces: extrusionFaces(project, [outline], 0, BODY.scale) },
    { part: "core", faces: extrusionFaces(project, [stadium(radius, BODY.length - radius, radius - BODY.inset)], BODY.scale, BODY.height - 2 * BODY.scale) },
    { part: "scale", faces: extrusionFaces(project, [outline], BODY.height - BODY.scale, BODY.scale) },
  ];
  const rivetRing = (center) => Array.from({ length: RIVET.segments }, (_, step) => {
    const angle = (2 * Math.PI * step) / RIVET.segments;
    return [center[0] + RIVET.radius * Math.cos(angle), center[1] + RIVET.radius * Math.sin(angle)];
  });
  const rivets = pivots.map((pivot) => extrusionFaces(project, [rivetRing(pivot)], BODY.height, RIVET.height));
  const backCount = Math.ceil(tools.length / 2);
  const placed = tools.map((tool, index) => {
    const side = index < backCount ? 0 : 1, layer = side === 0 ? index : index - backCount;
    const z = BODY.scale + TOOL.lift + layer * TOOL.pitch, shape = SHAPES[index];
    const percent = tool.adoptionPercent ?? 0, direction = toolDirection(side, percent), pivot = pivots[side];
    const parts = percent > 0 ? visibleParts(placeTool(shape, pivot, direction), [outline]) : [];
    const folded = toolDirection(side, 0);
    const tipRing = tipOutline(shape).map(([x, y]) => [pivot[0] + x * folded[0] - y * folded[1], pivot[1] + x * folded[1] + y * folded[0]]);
    const tipZ = parts.length ? z + TOOL.thickness : BODY.height;
    return {
      index, side, z, shape, percent, open: percent > 0, direction,
      solids: parts.map((rings) => extrusionFaces(project, rings, z, TOOL.thickness)),
      dashed: parts.length ? null : tipRing.map(([u, v]) => project([u, v, BODY.height])),
      pivot: project([...pivot, tipZ]), tip: project([pivot[0] + direction[0] * TOOL.reach, pivot[1] + direction[1] * TOOL.reach, tipZ]),
      at: (reach) => project([pivot[0] + direction[0] * reach, pivot[1] + direction[1] * reach, tipZ]),
    };
  });
  const gaugeZ = BODY.height / 2;
  const gauges = [0, 1].filter((side) => placed.some((tool) => tool.side === side && tool.solids.length)).map((side) => {
    const [cx, cy] = project([...pivots[side], gaugeZ]), r = TOOL.reach + GAUGE.offset;
    const [from, to] = side === 0 ? [[cx + r, cy], [cx - r, cy]] : [[cx - r, cy], [cx + r, cy]];
    return {
      side, path: `M${roundCoordinate(from[0])} ${roundCoordinate(from[1])}A${r} ${r} 0 0 0 ${roundCoordinate(to[0])} ${roundCoordinate(to[1])}`,
      extent: [[cx - r, cy], [cx + r, cy], [cx, side === 0 ? cy - r : cy + r]],
      ticks: GAUGE.quarters.map((quarter) => {
        const [du, dv] = toolDirection(side, quarter);
        return [[cx + du * (r - GAUGE.tick), cy + dv * (r - GAUGE.tick)], [cx + du * (r + GAUGE.tick), cy + dv * (r + GAUGE.tick)]].map((point) => point.map(roundCoordinate));
      }),
    };
  });
  return { project, body, rivets, placed, gauges, bodyExtent: extentOf(body.flatMap(({ faces }) => facePoints(faces))) };
}

// A label's box at the given reach from its pivot: beside the point when the tool points sideways, else centered over
// (back fan) or under (front fan) it; `alternate` always takes the over or under spot.
function labelBox(tool, text, reach, alternate) {
  const [x, y] = tool.at(reach), [dx] = tool.direction;
  if (!alternate && dx > 0.35) return { x, y: y - text.height / 2, width: text.width, height: text.height, anchor: "start" };
  if (!alternate && dx < -0.35) return { x: x - text.width, y: y - text.height / 2, width: text.width, height: text.height, anchor: "end" };
  return { x: x - text.width / 2, y: tool.side === 0 ? y - text.height : y, width: text.width, height: text.height, anchor: "middle" };
}

function placeLabels(placed, texts, bodyExtent) {
  const bodyBox = { x: bodyExtent.minX, y: bodyExtent.minY, width: bodyExtent.maxX - bodyExtent.minX, height: bodyExtent.maxY - bodyExtent.minY };
  const segments = placed.filter((tool) => tool.solids.length).map((tool) => [tool.pivot, tool.tip]);
  const boxes = [];
  return placed.filter((tool) => tool.open).map((tool) => {
    const text = texts[tool.index], start = TOOL.reach + LABEL.gap;
    for (let attempt = 0; attempt < LABEL.tries; attempt++) {
      const reach = start + attempt * LABEL.step;
      for (const alternate of [false, true]) {
        const box = labelBox(tool, text, reach, alternate);
        const clear = boxesClear(box, bodyBox, LABEL.clearance) && boxes.every((other) => boxesClear(box, other, LABEL.clearance))
          && segments.every((segment) => segmentClear(box, segment, LABEL.clearance + TOOL.thickness * 2));
        if (!clear) continue;
        boxes.push(box);
        const nearest = [Math.max(box.x, Math.min(tool.tip[0], box.x + box.width)), Math.max(box.y, Math.min(tool.tip[1], box.y + box.height))];
        const length = Math.hypot(nearest[0] - tool.tip[0], nearest[1] - tool.tip[1]);
        const leader = length > LABEL.gap + LABEL.leaderGap
          ? [tool.tip.map((value, axis) => value + ((nearest[axis] - tool.tip[axis]) * LABEL.leaderGap) / length), nearest].map((point) => point.map(roundCoordinate))
          : null;
        return { index: tool.index, box, text, leader };
      }
    }
    throw new Error(`No clear place for the label of tool ${tool.index + 1}`);
  });
}

export function layoutMultitool({ tools }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const format = amountFormatter(tools.flatMap((tool) => (tool.adoptionPercent === undefined ? [] : [tool.adoptionPercent])).concat(0), { suffix: "%" }, localize.language);
  const texts = tools.map((tool) => {
    const label = wrapLines(tool.label, { style: style.title, maxWidth: LABEL.width, wordCap: Infinity, measureText });
    const status = wrapLines(tool.adoptionPercent === undefined ? localize(PLANNED) : format(tool.adoptionPercent), { style: TYPE_SCALE.smallStrong, maxWidth: LABEL.width, wordCap: Infinity, measureText });
    return { label, status, width: Math.ceil(Math.max(label.width, status.width)), height: label.height + LABEL.lineGap + status.height };
  });
  const extentAt = (origin) => {
    const drawn = composeMultitool(tools, origin), labels = placeLabels(drawn.placed, texts, drawn.bodyExtent);
    const points = [
      ...drawn.body.flatMap(({ faces }) => facePoints(faces)), ...drawn.placed.flatMap((tool) => [...tool.solids.flatMap(facePoints), ...(tool.dashed ?? [])]),
      ...drawn.gauges.flatMap((gauge) => gauge.extent), ...labels.flatMap(({ box }) => [[box.x, box.y], [box.x + box.width, box.y + box.height]]),
    ];
    return { drawn, labels, extent: extentOf(points) };
  };
  const draft = extentAt([0, 0]).extent;
  const { drawn, labels, extent } = extentAt([padding - draft.minX, padding - draft.minY]);

  const keyWidth = extent.maxX - extent.minX;
  const keyLine = wrapLines(localize(KEY_TEXT), { style: TYPE_SCALE.small, maxWidth: keyWidth, measureText });
  const iconOutline = (shape) => tipOutline(shape).map(([x, y]) => [(x - (TOOL.reach - TOOL.tip)) * KEY.iconScale, y]);
  const iconWidth = TOOL.tip * KEY.iconScale;
  const keyTop = extent.maxY + KEY.gap;
  let x = extent.minX, y = keyTop + keyLine.height + KEY.textGap, rowHeight = 0;
  const entries = drawn.placed.filter((tool) => !tool.solids.length).map((tool) => {
    const text = texts[tool.index], width = iconWidth + KEY.iconGap + text.label.width + KEY.statusGap + text.status.width;
    if (x > extent.minX && x + width > extent.maxX) {
      x = extent.minX;
      y += rowHeight + KEY.rowGap;
      rowHeight = 0;
    }
    const height = Math.max(text.label.height, text.status.height), middle = y + height / 2;
    const entry = {
      index: tool.index, text,
      icon: iconOutline(tool.shape).map(([px, py]) => [roundCoordinate(x + px), roundCoordinate(middle + py)]),
      labelX: roundCoordinate(x + iconWidth + KEY.iconGap), labelY: roundCoordinate(middle - text.label.height / 2),
      statusX: roundCoordinate(x + iconWidth + KEY.iconGap + text.label.width + KEY.statusGap), statusY: roundCoordinate(middle - text.status.height / 2),
    };
    x += width + KEY.entryGap;
    rowHeight = Math.max(rowHeight, height);
    return entry;
  });
  const bottom = entries.length ? y + rowHeight : keyTop + keyLine.height;
  return {
    width: evenCeil(extent.maxX + padding), height: evenCeil(bottom + padding),
    ...drawn, labels, key: { line: keyLine, x: roundCoordinate(extent.minX), y: roundCoordinate(keyTop), entries },
  };
}

export function MultitoolBody({ layout, options }) {
  const theme = useTheme();
  const accent = options.accent ?? theme.colors.accent, steel = mixHex(theme.colors.line, theme.colors.muted, STEEL);
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const toolSolids = (side) => layout.placed.filter((tool) => tool.side === side).sort((a, b) => a.z - b.z)
    .flatMap((tool) => tool.solids.map((faces, part) => <StyleSolid key={`${tool.index}-${part}`} faces={faces} color={steel} treatment={paint} />));
  const engraving = textOn(prismFaceFills(accent, theme).top);
  const ink = accentShade(accent, theme);
  return <g>
    {layout.gauges.map((gauge) => <g key={gauge.side}>
      <path d={gauge.path} fill="none" stroke={theme.colors.line} strokeWidth={1} strokeDasharray="2 4" strokeLinecap="round" />
      {gauge.ticks.map(([from, to], index) => <Connector key={index} x1={from[0]} y1={from[1]} x2={to[0]} y2={to[1]} lineWidth={1} />)}
    </g>)}
    {toolSolids(0)}
    {layout.body.map(({ part, faces }, index) => <StyleSolid key={index} faces={faces} color={part === "core" ? steel : accent} treatment={paint} />)}
    {layout.placed.filter((tool) => tool.dashed).map((tool) => (
      <polygon key={tool.index} points={tool.dashed.map((point) => point.join(",")).join(" ")} fill="none" stroke={engraving} strokeOpacity={0.6} strokeWidth={1} strokeDasharray="3 3" strokeLinejoin="round" />
    ))}
    {layout.rivets.map((faces, index) => <StyleSolid key={index} faces={faces} color={steel} treatment={paint} />)}
    {toolSolids(1)}
    {layout.labels.filter((label) => label.leader).map((label) => (
      <Connector key={label.index} x1={label.leader[0][0]} y1={label.leader[0][1]} x2={label.leader[1][0]} y2={label.leader[1][1]} color={theme.colors.muted} lineWidth={1} />
    ))}
    {layout.labels.map(({ index, box, text }) => {
      const x = roundCoordinate(box.anchor === "start" ? box.x : box.anchor === "end" ? box.x + box.width : box.x + box.width / 2);
      return <g key={index}>
        <TextLines textLines={text.label} x={x} y={roundCoordinate(box.y)} anchor={box.anchor} textColor={theme.colors.strong} />
        <TextLines textLines={text.status} x={x} y={roundCoordinate(box.y + text.label.height + LABEL.lineGap)} anchor={box.anchor} textColor={ink} />
      </g>;
    })}
    <TextLines textLines={layout.key.line} x={layout.key.x} y={layout.key.y} textColor={theme.colors.muted} />
    {layout.key.entries.map((entry) => <g key={entry.index}>
      <StyleShape points={entry.icon} color={steel} treatment={paint} radius={0} />
      <TextLines textLines={entry.text.label} x={entry.labelX} y={entry.labelY} textColor={theme.colors.strong} />
      <TextLines textLines={entry.text.status} x={entry.statusX} y={entry.statusY} textColor={theme.colors.muted} />
    </g>)}
  </g>;
}

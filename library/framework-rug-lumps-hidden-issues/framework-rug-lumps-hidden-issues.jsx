import React from "react";
import {
  englishLabels,
  Connector, SolidShadow, StyleSolid, TYPE_SCALE, TextLines, accentShade, amountFormatter, boxFaces, contactShadow, evenCeil, extrusionFaces, isometricProjection,
  mixHex, prismFaceFills, roundCoordinate, spreadLabels, styleGeometry, styleText, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// The floor recedes unitX px across and unitY px down per grid unit; a lump rises unitZ px per unit of height.
const VIEW = Object.freeze({ unitX: 0.78, unitY: 0.39, unitZ: 1 });
// The rug is thickness units thick with a woven border band border wide; lumps keep pad clear of the border; the folded
// corner's legs are at most fold long, never more than foldShare of the rug's width, with lumps clear of it; fringe
// threads reach fringe units past each short end, one every fringeStep.
const RUG = Object.freeze({ thickness: 5, border: 22, pad: 12, fold: 96, foldShare: 0.42, foldClear: 10, fringe: 13, fringeStep: 6.5 });
// Diamonds woven along the border's center line: each size units across, one every pitch.
const WEAVE = Object.freeze({ size: 9, pitch: 15 });
// The largest size rises height units; footprint radius grows spread units per square-rooted month, so footprint area
// is proportional to age; crests sit at least step apart on the rug and crestGap px apart on the page; the surface is
// sampled every cell.
const LUMP = Object.freeze({ height: 66, spread: 10, step: 30, crestGap: 56, share: 0.4, cell: 10 });
// The floor extends margin units around the rug and is thickness deep, with plank seams every plank.
const FLOOR = Object.freeze({ margin: 16, thickness: 12, plank: 28 });
// Labels stand gap px beside the rug, at most width wide, spread at least spread apart; leaders start in a dot.
const LABEL = Object.freeze({ width: 150, gap: 26, spread: 10, titleGap: 2, dot: 3, keyGap: 14 });
// Light for the rug surface, mostly from above and the far (-u, -v) side, matching the solids' lit top and shaded sides.
const LIGHT = (() => {
  const vector = [-0.45, -0.25, 1], length = Math.hypot(...vector);
  return vector.map((part) => part / length);
})();
// How far a slope turned fully toward or away from the light moves from the flat top color.
const SHADING = Object.freeze({ highlight: 0.7, shadow: 0.85 });

const radiusOf = (months) => LUMP.spread * Math.sqrt(months);
const bump = (height, radius, distance) => (distance >= radius ? 0 : (height * (1 + Math.cos((Math.PI * distance) / radius))) / 2);
const monthsText = (months, localize) => localize(months === 1 ? "{0} month" : "{0} months", [months]);

// Lumps along the rug in the supplied order, alternating back and front rows, each as close to the last as lets
// neighbouring footprints merge while no lump's tail reaches past share of another's height at that one's crest, so
// every crest is exactly its own size.
function placeLumps(issues, maxValue) {
  const lumps = issues.map((issue, index) => ({ index, height: (issue.value / maxValue) * LUMP.height, radius: radiusOf(issue.ageMonths) }));
  const inset = RUG.border + RUG.pad;
  const width = inset * 2 + Math.max(...lumps.map((lump) => lump.radius * 2), ...lumps.slice(1).map((lump, index) => lump.radius + lumps[index].radius));
  const clear = (lump, other) => {
    const distance = Math.hypot(lump.u - other.u, lump.v - other.v);
    const apart = Math.hypot((lump.u - lump.v - other.u + other.v) * VIEW.unitX, (lump.u + lump.v - other.u - other.v) * VIEW.unitY - (lump.height - other.height) * VIEW.unitZ);
    return distance >= LUMP.step && apart >= LUMP.crestGap && bump(other.height, other.radius, distance) <= lump.height * LUMP.share && bump(lump.height, lump.radius, distance) <= other.height * LUMP.share;
  };
  lumps.forEach((lump, index) => {
    lump.v = index % 2 ? width - inset - lump.radius : inset + lump.radius;
    lump.u = Math.max(inset + lump.radius, index ? lumps[index - 1].u + LUMP.step : 0);
    while (!lumps.slice(0, index).every((other) => clear(lump, other))) lump.u += 1;
  });
  const fold = Math.min(RUG.fold, width * RUG.foldShare);
  const length = Math.max(...lumps.map((lump) => {
    const end = lump.u + lump.radius + inset;
    return lump.v + lump.radius + RUG.foldClear > width - fold ? Math.max(end, lump.u + lump.radius + RUG.foldClear + fold) : end;
  }));
  return { lumps, length, width, fold };
}

// The rug's surface height above its top at [u, v]: the highest lump there, one draped surface over overlapping footprints.
const surfaceAt = (lumps, u, v) => Math.max(0, ...lumps.map((lump) => bump(lump.height, lump.radius, Math.hypot(u - lump.u, v - lump.v))));

// Surface cells inside any footprint, back to front, each with its four corners and the slope its shading follows.
function surfaceCells(lumps) {
  const keys = new Set();
  lumps.forEach((lump) => {
    const [first, last] = [lump.u - lump.radius, lump.u + lump.radius].map((edge) => Math.floor(edge / LUMP.cell));
    const [near, far] = [lump.v - lump.radius, lump.v + lump.radius].map((edge) => Math.floor(edge / LUMP.cell));
    for (let i = first; i <= last; i++) for (let j = near; j <= far; j++) keys.add(`${i},${j}`);
  });
  return [...keys].map((key) => key.split(",").map(Number)).flatMap(([i, j]) => {
    const corners = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([a, b]) => [a * LUMP.cell, b * LUMP.cell, surfaceAt(lumps, a * LUMP.cell, b * LUMP.cell)]);
    if (corners.every(([, , z]) => z === 0)) return [];
    const [z00, z10, z11, z01] = corners.map(([, , z]) => z);
    return [{ order: i + j, i, corners, slope: [(z10 + z11 - z00 - z01) / (2 * LUMP.cell), (z01 + z11 - z00 - z10) / (2 * LUMP.cell)] }];
  }).sort((a, b) => a.order - b.order || a.i - b.i);
}

// Keeps the part of a convex [u, v] polygon where u + v stays at most limit.
function clipBelow(points, limit) {
  const inside = ([u, v]) => u + v <= limit;
  return points.flatMap((point, index) => {
    const next = points[(index + 1) % points.length], out = [];
    if (inside(point)) out.push(point);
    if (inside(point) !== inside(next)) {
      const t = (limit - point[0] - point[1]) / (next[0] + next[1] - point[0] - point[1]);
      out.push([point[0] + (next[0] - point[0]) * t, point[1] + (next[1] - point[1]) * t]);
    }
    return out;
  });
}

// The woven diamonds along the border's center line, kept clear of the fold.
function weaveDiamonds(length, width, crease) {
  const middle = RUG.border / 2, half = WEAVE.size / 2;
  const runs = [
    { from: [middle, middle], to: [length - middle, middle] }, { from: [length - middle, middle], to: [length - middle, width - middle] },
    { from: [length - middle, width - middle], to: [middle, width - middle] }, { from: [middle, width - middle], to: [middle, middle] },
  ];
  return runs.flatMap(({ from, to }) => {
    const span = Math.hypot(to[0] - from[0], to[1] - from[1]), count = Math.max(1, Math.round(span / WEAVE.pitch));
    return Array.from({ length: count }, (_, index) => {
      const t = (index + 0.5) / count;
      return [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t];
    });
  }).filter(([u, v]) => u + v + half * 2 <= crease)
    .map(([u, v]) => [[u - half, v], [u, v - half], [u + half, v], [u, v + half]]);
}

function rugGeometry(project, placed) {
  const { lumps, length, width, fold } = placed, t = RUG.thickness, crease = length + width - fold;
  const outline = [[0, 0], [length, 0], [length, width - fold], [length - fold, width], [0, width]];
  const flap = [[length - fold, width], [length, width - fold], [length - fold, width - fold]];
  const inner = [[length - fold + RUG.border, width - RUG.border], [length - RUG.border, width - fold + RUG.border], [length - fold + RUG.border, width - fold + RUG.border]];
  const field = clipBelow([[RUG.border, RUG.border], [length - RUG.border, RUG.border], [length - RUG.border, width - RUG.border], [RUG.border, width - RUG.border]], crease);
  const steps = (from, to) => Array.from({ length: Math.floor((to - from) / RUG.fringeStep) + 1 }, (_, index) => from + index * RUG.fringeStep);
  const threads = [
    ...steps(RUG.fringeStep / 2, width - RUG.fringeStep / 2).map((v) => [[0, v, t / 2], [-RUG.fringe, v, 0]]),
    ...steps(RUG.fringeStep / 2, width - RUG.fringeStep / 2).filter((v) => v < width - fold).map((v) => [[length, v, t / 2], [length + RUG.fringe, v, 0]]),
    ...steps(RUG.fringeStep / 2, width - RUG.fringeStep / 2).filter((v) => v > width - fold).map((v) => [[crease - v, width - fold, t * 2], [crease - v, width - fold - RUG.fringe, t * 2]]),
  ].map(([from, to]) => [project(from), project(to)]);
  const floorOrigin = [-RUG.fringe - FLOOR.margin, -FLOOR.margin], floorSize = [length + 2 * (RUG.fringe + FLOOR.margin), width + 2 * FLOOR.margin];
  const seams = Array.from({ length: Math.floor(floorSize[1] / FLOOR.plank) - 1 }, (_, index) => floorOrigin[1] + (index + 1) * FLOOR.plank)
    .map((v) => [project([floorOrigin[0], v, 0]), project([floorOrigin[0] + floorSize[0], v, 0])]);
  return {
    floor: boxFaces(project, [...floorOrigin, -FLOOR.thickness], [...floorSize, FLOOR.thickness]), seams,
    shadow: contactShadow(project, outline, 0, 3),
    rug: extrusionFaces(project, [outline], 0, t),
    field: field.map(([u, v]) => project([u, v, t])),
    weave: weaveDiamonds(length, width, crease).map((diamond) => diamond.map(([u, v]) => project([u, v, t]))),
    cells: surfaceCells(lumps).map((cell) => ({ ...cell, points: cell.corners.map(([u, v, z]) => project([u, v, t + z])) })),
    flapShadow: contactShadow(project, flap, t, 2),
    flap: extrusionFaces(project, [flap], t, t),
    flapBand: [flap, inner].map((ring) => ring.map(([u, v]) => project([u, v, t * 2]))),
    threads,
    crests: lumps.map((lump) => ({ index: lump.index, point: project([lump.u, lump.v, t + surfaceAt(lumps, lump.u, lump.v)]) })),
  };
}

function extentOf(geometry) {
  const points = [
    ...geometry.floor.top, ...geometry.floor.left, ...geometry.floor.right, ...geometry.cells.flatMap((cell) => cell.points), ...geometry.threads.flat(),
    ...geometry.flap.top, ...geometry.crests.map((crest) => crest.point),
  ];
  return { minX: Math.min(...points.map(([x]) => x)), maxX: Math.max(...points.map(([x]) => x)), minY: Math.min(...points.map(([, y]) => y)), maxY: Math.max(...points.map(([, y]) => y)) };
}

export function layoutRugLumps({ issues, valueLabel, unit }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const format = amountFormatter(issues.map((issue) => issue.value), { suffix: unit }, localize.language);
  const texts = issues.map((issue) => {
    const title = wrapLines(issue.label, { style: style.title, maxWidth: LABEL.width, wordCap: Infinity, measureText });
    const detail = wrapLines(`${format(issue.value)} · ${monthsText(issue.ageMonths, localize)}`, { style: TYPE_SCALE.small, maxWidth: LABEL.width, wordCap: Infinity, measureText });
    return { title, detail, width: Math.ceil(Math.max(title.width, detail.width)), height: title.height + LABEL.titleGap + detail.height };
  });
  const placed = placeLumps(issues, Math.max(...issues.map((issue) => issue.value)));
  const draft = rugGeometry(isometricProjection({ x: 0, y: 0, ...VIEW }), placed);
  const draftExtent = extentOf(draft), middle = (draftExtent.minX + draftExtent.maxX) / 2;
  const sideOf = (index) => (draft.crests[index].point[0] < middle ? -1 : 1);
  const columnWidth = (sign) => {
    const widths = issues.map((_, index) => index).filter((index) => sideOf(index) === sign).map((index) => texts[index].width);
    return widths.length ? Math.max(...widths) + LABEL.gap : 0;
  };
  const leftWidth = columnWidth(-1), rightWidth = columnWidth(1);
  const project = isometricProjection({ x: padding + leftWidth - draftExtent.minX, y: padding - draftExtent.minY, ...VIEW });
  const geometry = rugGeometry(project, placed), extent = extentOf(geometry);

  const labels = [-1, 1].flatMap((sign) => {
    const members = geometry.crests.filter((crest) => sideOf(crest.index) === sign);
    const tops = spreadLabels(members.map((crest) => ({ center: crest.point[1], height: texts[crest.index].height })), { top: padding, gap: LABEL.spread });
    return members.map((crest, order) => {
      const text = texts[crest.index], top = tops[order];
      const edge = sign < 0 ? extent.minX - LABEL.gap : extent.maxX + LABEL.gap;
      return {
        index: crest.index, text, anchor: sign < 0 ? "end" : "start", x: roundCoordinate(edge), top,
        leader: { from: crest.point, to: [roundCoordinate(edge + (sign < 0 ? 6 : -6)), roundCoordinate(top + text.title.height / 2)] },
      };
    });
  });
  const key = wrapLines(localize("Lump height: {0} ({1}) · Footprint area: months hidden · Placement: list order", [valueLabel, unit]), {
    style: TYPE_SCALE.small, maxWidth: extent.maxX - extent.minX, measureText,
  });
  const contentBottom = Math.max(extent.maxY, ...labels.map((label) => label.top + label.text.height));
  return {
    width: evenCeil(extent.maxX + rightWidth + padding),
    height: evenCeil(contentBottom + LABEL.keyGap + key.height + padding),
    geometry, labels,
    key: { text: key, x: roundCoordinate((extent.minX + extent.maxX) / 2), y: roundCoordinate(contentBottom + LABEL.keyGap) },
  };
}

const points = (list) => list.map(([x, y]) => `${Math.round(x * 10) / 10},${Math.round(y * 10) / 10}`).join(" ");

export function RugLumpsBody({ layout, options }) {
  const theme = useTheme(), { geometry } = layout;
  const accent = options.accent ?? theme.colors.accent;
  const [light, shade] = theme.mode === "dark" ? [theme.colors.strong, theme.colors.surface] : [theme.colors.surface, theme.colors.strong];
  const fieldBase = mixHex(accent, theme.colors.surface, 0.45), field = prismFaceFills(fieldBase, theme).top;
  const border = accentShade(accent, theme), weave = mixHex(fieldBase, light, 0.3);
  const backing = mixHex(theme.colors.edge, theme.colors.surface, 0.4), backingBand = mixHex(border, backing, 0.6);
  const flat = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const floorPlanks = prismFaceFills(theme.colors.edge, theme).left;
  const cellFill = ([du, dv]) => {
    const length = Math.hypot(du, dv, 1), facing = (-du * LIGHT[0] - dv * LIGHT[1] + LIGHT[2]) / length;
    const level = Math.round(((facing - LIGHT[2]) / (facing >= LIGHT[2] ? 1 - LIGHT[2] : LIGHT[2])) * 20) / 20;
    return level >= 0 ? mixHex(field, light, level * SHADING.highlight) : mixHex(field, mixHex(fieldBase, shade, 0.3), -level * SHADING.shadow);
  };
  return <g>
    <StyleSolid faces={geometry.floor} color={theme.colors.edge} treatment={flat} />
    {geometry.seams.map(([from, to], index) => <Connector key={index} x1={from[0]} y1={from[1]} x2={to[0]} y2={to[1]} color={floorPlanks} lineWidth={1} />)}
    <SolidShadow points={geometry.shadow} kind="contact" />
    <path d={geometry.threads.map(([from, to]) => `M${from.join(",")}L${to.join(",")}`).join("")} stroke={border} strokeWidth={1.2} strokeLinecap="round" fill="none" />
    <StyleSolid faces={geometry.rug} color={border} treatment={flat} />
    <polygon points={points(geometry.field)} fill={field} />
    <path d={geometry.weave.map((diamond) => `M${points(diamond).replaceAll(" ", "L")}Z`).join("")} fill={weave} />
    {geometry.cells.map((cell, index) => {
      const fill = cellFill(cell.slope);
      return <polygon key={index} points={points(cell.points)} fill={fill} stroke={fill} strokeWidth={0.6} strokeLinejoin="round" />;
    })}
    <SolidShadow points={geometry.flapShadow} kind="contact" />
    <StyleSolid faces={geometry.flap} color={border} treatment={flat} />
    <polygon points={points(geometry.flap.top)} fill={backing} />
    <path d={geometry.flapBand.map((ring) => `M${points(ring).replaceAll(" ", "L")}Z`).join("")} fill={backingBand} fillRule="evenodd" />
    {layout.labels.map((label) => <Connector key={label.index} x1={label.leader.from[0]} y1={label.leader.from[1]} x2={label.leader.to[0]} y2={label.leader.to[1]} color={theme.colors.muted} lineWidth={1} />)}
    {layout.labels.map((label) => <circle key={label.index} cx={label.leader.from[0]} cy={label.leader.from[1]} r={LABEL.dot} fill={theme.colors.strong} />)}
    {layout.labels.map((label) => <g key={label.index}>
      <TextLines textLines={label.text.title} x={label.x} y={label.top} anchor={label.anchor} textColor={theme.colors.strong} />
      <TextLines textLines={label.text.detail} x={label.x} y={label.top + label.text.title.height + LABEL.titleGap} anchor={label.anchor} textColor={theme.colors.muted} />
    </g>)}
    <TextLines textLines={layout.key.text} x={layout.key.x} y={layout.key.y} anchor="middle" textColor={theme.colors.muted} />
  </g>;
}

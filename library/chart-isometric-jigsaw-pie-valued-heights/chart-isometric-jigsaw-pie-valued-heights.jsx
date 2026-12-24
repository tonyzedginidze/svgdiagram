import React from "react";
import {
  englishLabels,
  Connector, SOLID_FACE_RADIUS, SolidShadow, StyleShape, StyleSolid, TYPE_SCALE, TextFitError, TextLines, accentShade, amountFormatter, contactShadow, evenCeil, extrusionFaces,
  floorCirclePoint, interiorLabelPoint, isometricProjection, mixHex, prismFaceFills, prismFaces, roundCoordinate, scopedId, seriesColors, spreadLabels, styleGeometry, styleText,
  sumAmounts, useTheme, visibleParts, wrapEyebrow, wrapLines,
} from "svgdiagram-ai/kit";

const VIEW = Object.freeze({ unitX: Math.SQRT1_2, unitY: Math.SQRT1_2 * 0.62, unitZ: 1 });
// The pie's floor radius, the height of the largest second value, the rim sampled every step degrees, the contact
// shadow's spread, and how far each wedge's color leans toward the surface.
const PIE = Object.freeze({ radius: 170, height: 96, step: 4, shadow: 5, pastel: 0.06 });
// Each wedge locks into the next with a tab on its clockwise edge: a round head (radius head) whose centre stands rise
// from the edge, joined to the edge by fillets (radius fillet), centred at fraction at along the edge; all in radii.
const TAB = Object.freeze({ at: 0.6, head: 0.068, rise: 0.074, fillet: 0.032, headSamples: 14, filletSamples: 5 });
// Labels stand gap px beyond the pie in columns up to text px wide, spread px apart, their detail line detailGap under
// the name; a leader runs from a dot of radius dot to reach px short of the text. The key sits keyGap px under the pie.
const LABEL = Object.freeze({ gap: 34, text: 170, spread: 12, detailGap: 2, dot: 3, reach: 8, keyGap: 22 });
// Wall bands overlap the band below by seam px so no hairline shows where one band's clip meets the next.
const SEAM = 0.6;

const pointsText = (points) => points.map((point) => point.join(",")).join(" ");

// A jigsaw tab along an edge, in [along, across] edge coordinates: a round head on two fillets, rising off the edge.
function tabProfile() {
  const head = TAB.head * PIE.radius, rise = TAB.rise * PIE.radius, fillet = TAB.fillet * PIE.radius, middle = TAB.at * PIE.radius;
  const reach = Math.sqrt((head + fillet) ** 2 - (rise - fillet) ** 2), tilt = Math.atan2(rise - fillet, reach);
  const arc = (centerX, centerY, radius, from, to, count) => Array.from({ length: count + 1 }, (_, index) => {
    const angle = from + ((to - from) * index) / count;
    return [centerX + radius * Math.cos(angle), centerY + radius * Math.sin(angle)];
  });
  return [
    ...arc(middle - reach, fillet, fillet, -Math.PI / 2, tilt, TAB.filletSamples),
    ...arc(middle, rise, head, Math.PI + tilt, -tilt, TAB.headSamples).slice(1, -1),
    ...arc(middle + reach, fillet, fillet, Math.PI - tilt, 1.5 * Math.PI, TAB.filletSamples),
  ];
}

// The seam at a floor angle from the centre out to the rim, its tab bulging clockwise into the wedge that starts there.
function seamCurve(angle, profile) {
  const out = floorCirclePoint([0, 0], 1, angle), clockwise = floorCirclePoint([0, 0], 1, angle + 90);
  const at = ([along, across]) => [out[0] * along + clockwise[0] * across, out[1] * along + clockwise[1] * across];
  return [[0, 0], ...profile.map(at), at([PIE.radius, 0])];
}

// A wedge's floor outline: out along its start seam (its socket), clockwise round the rim, back along its end seam
// (its tab). Each edge is tagged with what lies across it: the previous wedge, the rim, or the next wedge.
function wedgeOutline(start, end, from, to) {
  const rim = [];
  for (let angle = (Math.floor(from / PIE.step) + 1) * PIE.step; angle < to; angle += PIE.step) rim.push(floorCirclePoint([0, 0], PIE.radius, angle));
  const outline = [...start, ...rim, ...[...end].reverse().slice(0, -1)];
  const kinds = outline.map((_, index) => {
    if (index < start.length - 1) return "previous";
    return index < start.length + rim.length ? "rim" : "next";
  });
  return { outline, kinds };
}

// Which shade each edge's upright wall takes when the viewer sees it, as prismFaces tags it; null when it turns away.
function edgeFacings(outline) {
  const project = isometricProjection({ x: 0, y: 0, ...VIEW });
  const edgeKey = (from, to) => `${from.join(",")}>${to.join(",")}`;
  const facing = new Map(prismFaces(project, outline, 0, 1).sides.map((side) => [edgeKey(side.points[0], side.points[1]), side.facing]));
  return outline.map((point, index) => facing.get(edgeKey(project([...point, 0]), project([...outline[(index + 1) % outline.length], 0]))) ?? null);
}

// Runs of consecutive visible edges of one wedge, of one kind and shade, that stand exposed in a band.
function wallRuns(wedge, exposed) {
  const runs = [];
  wedge.outline.forEach((point, index) => {
    const facing = wedge.facings[index], kind = wedge.kinds[index];
    if (!facing || !exposed(kind)) return;
    const next = wedge.outline[(index + 1) % wedge.outline.length], last = runs.at(-1);
    if (last && last.facing === facing && last.kind === kind && last.end === index - 1) {
      last.points.push(next);
      last.end = index;
    } else runs.push({ facing, kind, end: index, points: [point, next] });
  });
  return runs;
}

// Whether wall run a stands farther from the viewer than run b, where their page spans overlap (null where they do
// not): every visible run moves one way across the page, so its floor line has one depth at each page x.
function fartherRun(a, b) {
  const span = (points) => [Math.min(...points.map(([x]) => x)), Math.max(...points.map(([x]) => x))];
  const [aFrom, aTo] = span(a), [bFrom, bTo] = span(b), from = Math.max(aFrom, bFrom), to = Math.min(aTo, bTo);
  if (to - from <= 0.01) return null;
  const depthAt = (points, x) => {
    for (let index = 1; index < points.length; index++) {
      const [[x0, y0], [x1, y1]] = [points[index - 1], points[index]];
      if ((x - x0) * (x - x1) <= 0 && x0 !== x1) return y0 + ((x - x0) / (x1 - x0)) * (y1 - y0);
    }
    throw new RangeError("A wall run must span the page position it is read at");
  };
  return depthAt(a, (from + to) / 2) < depthAt(b, (from + to) / 2);
}

function backToFront(walls) {
  const before = walls.map(() => new Set());
  walls.forEach((wall, index) => walls.slice(index + 1).forEach((other, offset) => {
    const farther = fartherRun(wall.floor, other.floor);
    if (farther === true) before[index + offset + 1].add(index);
    if (farther === false) before[index].add(index + offset + 1);
  }));
  const painted = new Set(), order = [];
  while (order.length < walls.length) {
    const next = walls.findIndex((_, index) => !painted.has(index) && [...before[index]].every((farther) => painted.has(farther)));
    if (next < 0) throw new RangeError("Jigsaw pie walls form a covering cycle");
    painted.add(next);
    order.push(walls[next]);
  }
  return order;
}

// The pie painted in height bands, lowest first: every surface in a higher band stands nearer the viewer than any in a
// lower one, so within a band the exposed walls paint back to front and the tops that end there paint last. A wall is
// drawn whole and clipped to each band it crosses, so its light runs unbroken from foot to top.
function pieAt(project, wedges, heights) {
  const lift = (points, z) => points.map(([u, v]) => project([u, v, z]));
  const extrude = (points, from, to) => [...lift(points, from), ...lift([...points].reverse(), to)];
  const levels = [...new Set(heights.filter((height) => height > 0))].sort((a, b) => a - b);
  const count = wedges.length;
  const across = (index, kind) => heights[(index + (kind === "previous" ? count - 1 : 1)) % count];
  const fullWall = (index, run) => {
    const base = run.kind === "rim" ? 0 : across(index, run.kind);
    return { index, base, facing: run.facing, run: run.points, points: extrude(run.points, base, heights[index]) };
  };
  const bands = levels.map((high, level) => {
    const low = level ? levels[level - 1] : 0;
    const walls = wedges.flatMap((wedge, index) => (heights[index] < high ? [] : wallRuns(wedge, (kind) => kind === "rim" || across(index, kind) <= low).map((run) => {
      const wall = fullWall(index, run);
      return { ...wall, floor: lift(run.points, 0), clip: extrude(run.points, Math.max(wall.base, low - SEAM), high) };
    })));
    const tops = wedges.flatMap((wedge, index) => (heights[index] === high ? [{
      index, points: lift(wedge.outline, high),
      sides: walls.filter((wall) => wall.index === index).map((wall) => ({ facing: wall.facing, points: wall.points })),
    }] : []));
    return { walls: backToFront(walls), tops };
  });
  const flatTops = wedges.flatMap((wedge, index) => (heights[index] === 0 ? [{ index, points: lift(wedge.outline, 0) }] : []));
  const rim = Array.from({ length: 360 / PIE.step }, (_, index) => floorCirclePoint([0, 0], PIE.radius, index * PIE.step));
  return { bands, flatTops, shadow: contactShadow(project, rim, 0, PIE.shadow), center: project([0, 0, 0]) };
}

// Where each wedge's top stays in view past every taller wedge: its roomiest visible point anchors its leader.
function topAnchors(project, wedges, heights) {
  return wedges.map((wedge, index) => {
    const top = wedge.outline.map(([u, v]) => project([u, v, heights[index]]));
    const covers = wedges.flatMap((other, at) => {
      if (heights[at] <= heights[index]) return [];
      const faces = extrusionFaces(project, [other.outline], heights[index], heights[at] - heights[index]);
      return [faces.top, other.outline.map(([u, v]) => project([u, v, heights[index]])), ...faces.sides.map((side) => side.points)];
    });
    const parts = visibleParts(top, covers);
    return parts.length ? interiorLabelPoint(parts) : null;
  });
}

function extentOf(pie) {
  const points = [
    ...pie.shadow, ...pie.flatTops.flatMap((top) => top.points),
    ...pie.bands.flatMap((band) => [...band.walls.flatMap((wall) => wall.points), ...band.tops.flatMap((top) => top.points)]),
  ];
  return { minX: Math.min(...points.map(([x]) => x)), maxX: Math.max(...points.map(([x]) => x)), minY: Math.min(...points.map(([, y]) => y)), maxY: Math.max(...points.map(([, y]) => y)) };
}

export function layoutJigsawPie({ heightLabel, heightUnit, segments }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const count = segments.length, values = segments.map((segment) => segment.value);
  const angles = [0, ...values.slice(0, -1).map((_, index) => (360 * sumAmounts(values.slice(0, index + 1))) / 100), 360];
  const profile = tabProfile();
  const peak = Math.max(...segments.map((segment) => segment.heightValue));
  const heights = segments.map((segment) => (PIE.height * segment.heightValue) / peak);
  const draftProject = isometricProjection({ x: 0, y: 0, ...VIEW });
  let wedges, draftAnchors;
  for (let rotation = 0; rotation < 360; rotation += 30) {
    const turned = angles.map((angle) => angle + rotation);
    const seams = turned.slice(0, count).map((angle) => seamCurve(angle, profile));
    wedges = segments.map((_, index) => {
      const wedge = wedgeOutline(seams[index], seams[(index + 1) % count], turned[index], turned[index + 1]);
      return { ...wedge, facings: edgeFacings(wedge.outline) };
    });
    draftAnchors = topAnchors(draftProject, wedges, heights);
    if (draftAnchors.every(Boolean)) break;
  }
  if (draftAnchors.some((anchor) => !anchor)) throw new TextFitError("A wedge is hidden behind taller wedges at every viewing angle; choose a different chart for these shares and heights");

  const share = amountFormatter(values, { suffix: "%" }, localize.language);
  const amount = amountFormatter(segments.map((segment) => segment.heightValue), { suffix: heightUnit ?? "" }, localize.language);
  const texts = segments.map((segment) => {
    const title = wrapLines(segment.label, { style: style.title, maxWidth: LABEL.text, wordCap: Infinity, measureText });
    const detail = wrapLines(localize("{0} share · {1} {2}", [share(segment.value), heightLabel, amount(segment.heightValue)]), { style: TYPE_SCALE.small, maxWidth: LABEL.text, wordCap: Infinity, measureText });
    return { title, detail, width: Math.ceil(Math.max(title.width, detail.width)), height: title.height + LABEL.detailGap + detail.height };
  });

  const draft = extentOf(pieAt(draftProject, wedges, heights));
  const sideOf = (anchor, center) => (anchor.x < center[0] ? -1 : 1);
  const columnWidth = (sign) => {
    const widths = draftAnchors.flatMap((anchor, index) => (sideOf(anchor, draftProject([0, 0, 0])) === sign ? [texts[index].width] : []));
    return widths.length ? Math.max(...widths) + LABEL.gap : 0;
  };
  const leftWidth = columnWidth(-1), rightWidth = columnWidth(1);
  const project = isometricProjection({ x: roundCoordinate(padding + leftWidth - draft.minX), y: roundCoordinate(padding - draft.minY), ...VIEW });
  const pie = pieAt(project, wedges, heights);
  const extent = extentOf(pie);
  const anchorDelta = project([0, 0, 0]);
  const anchors = draftAnchors.map(({ x, y }) => ({ x: roundCoordinate(x + anchorDelta[0]), y: roundCoordinate(y + anchorDelta[1]) }));

  const labels = [-1, 1].flatMap((sign) => {
    const members = anchors.flatMap((anchor, index) => (sideOf(anchor, pie.center) === sign ? [index] : []));
    const tops = spreadLabels(members.map((index) => ({ center: anchors[index].y, height: texts[index].height })), { top: padding, gap: LABEL.spread });
    return members.map((index, order) => {
      const text = texts[index], top = tops[order];
      const textX = sign < 0 ? extent.minX - LABEL.gap : extent.maxX + LABEL.gap;
      const leaderY = top + text.title.style.lineSpacing / 2;
      return {
        index, text, anchor: sign < 0 ? "end" : "start", textX: roundCoordinate(textX), titleY: roundCoordinate(top),
        detailY: roundCoordinate(top + text.title.height + LABEL.detailGap), bottom: top + text.height,
        dot: [anchors[index].x, anchors[index].y], leaderEnd: [roundCoordinate(textX - sign * LABEL.reach), roundCoordinate(leaderY)],
      };
    });
  });

  const keyText = wrapEyebrow(localize("Angle shows share · height shows {0} from zero", [heightLabel]), { maxWidth: extent.maxX - extent.minX, measureText });
  const keyY = Math.max(extent.maxY, ...labels.map((label) => label.bottom)) + LABEL.keyGap;
  const keyX = roundCoordinate(pie.center[0]);
  return {
    count, pie, labels,
    key: { text: keyText, x: keyX, y: roundCoordinate(keyY) },
    width: evenCeil(Math.max(extent.maxX + rightWidth, keyX + keyText.width / 2) + padding),
    height: evenCeil(keyY + keyText.height + padding),
  };
}

function BandWall({ wall, color, treatment }) {
  const theme = useTheme(), fills = prismFaceFills(color, theme);
  const clipId = scopedId("jigsaw-pie-band", [pointsText(wall.clip)]);
  return <g>
    <defs><clipPath id={clipId}><polygon points={pointsText(wall.clip)} /></clipPath></defs>
    <g clipPath={`url(#${clipId})`}>
      <StyleShape points={wall.points} color={wall.facing === "right" ? fills.right : fills.left} treatment={treatment} radius={SOLID_FACE_RADIUS} light="upright" />
    </g>
  </g>;
}

// A top paints with the walls that meet it, so its lit rim forms, clipped to the top so the walls below stay as their
// bands painted them.
function WedgeTop({ top, color, treatment }) {
  const clipId = scopedId("jigsaw-pie-top", [pointsText(top.points)]);
  return <g>
    <defs><clipPath id={clipId}><polygon points={pointsText(top.points)} /></clipPath></defs>
    <g clipPath={`url(#${clipId})`}>
      <StyleSolid faces={{ top: top.points, sides: top.sides ?? [] }} color={color} treatment={treatment} />
    </g>
  </g>;
}

export function JigsawPieBody({ layout, options }) {
  const theme = useTheme();
  const tones = seriesColors(layout.count, { palette: options.palette || theme.colors.palette, theme });
  const colors = tones.map((tone) => mixHex(tone, theme.colors.surface, PIE.pastel));
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  return <g>
    <SolidShadow points={layout.pie.shadow} kind="contact" />
    {layout.pie.flatTops.map((top) => <WedgeTop key={top.index} top={top} color={colors[top.index]} treatment={paint} />)}
    {layout.pie.bands.map((band, level) => <g key={level}>
      {band.walls.map((wall, index) => <BandWall key={index} wall={wall} color={colors[wall.index]} treatment={paint} />)}
      {band.tops.map((top) => <WedgeTop key={top.index} top={top} color={colors[top.index]} treatment={paint} />)}
    </g>)}
    {layout.labels.map((label) => <Connector key={label.index} x1={label.dot[0]} y1={label.dot[1]} x2={label.leaderEnd[0]} y2={label.leaderEnd[1]} color={theme.colors.muted} lineWidth={1} />)}
    {layout.labels.map((label) => <circle key={label.index} cx={label.dot[0]} cy={label.dot[1]} r={LABEL.dot} fill={theme.colors.surface} stroke={theme.colors.muted} strokeWidth={1.5} />)}
    {layout.labels.map((label) => <g key={label.index}>
      <TextLines textLines={label.text.title} x={label.textX} y={label.titleY} anchor={label.anchor} textColor={accentShade(tones[label.index], theme)} />
      <TextLines textLines={label.text.detail} x={label.textX} y={label.detailY} anchor={label.anchor} textColor={theme.colors.muted} />
    </g>)}
    <TextLines textLines={layout.key.text} x={layout.key.x} y={layout.key.y} anchor="middle" textColor={theme.colors.muted} />
  </g>;
}

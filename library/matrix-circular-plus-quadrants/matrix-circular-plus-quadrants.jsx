import React from "react";
import {
  englishLabels,
  BADGE_SIZES, Badge, Connector, Marker, Surface, TYPE_SCALE, TextLines, accentShade, evenCeil, markerExtent, mixHex,
  roundCoordinate, scopedId, seriesColors, spreadLabels, styleGeometry, styleText, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// Sculpted circular-plus geometry in centered px around the central cross (0, 0). Four rotationally symmetric circular
// quadrant brackets wrap a crisp negative-space plus cavity with an inlaid plus hub holding the shared outcome label.
const RING = Object.freeze({
  radius: 164,
  halfGap: 5.5,
  armHalf: 42,
  armReach: 96,
  bevel: 4.5,
  extrudeY: 6.5,
  seamOverlap: 1,
  outerCornerR: 8,
  stepOutR: 8,
  stepInR: 12,
  arcSamples: 40,
  cornerSamples: 6,
  badge: "lg",
  badgeOffset: 82,
  outlineWidth: 1,
});

// Inlaid central plus medallion sitting inside the negative-space cross cavity with uniform clearance from all four
// brackets and their downward extrusion skirts.
const HUB = Object.freeze({
  gap: 9,
  outerR: 10,
  innerR: 8,
  textPaddingX: 16,
  textPaddingY: 8,
  shadowDrop: 2,
  shadowOpacity: 0.06,
});

// Upper-left directional lighting across each beveled circular bracket: chamfer rim brightens on lit upper-left slopes
// and deepens toward lower-right; the inset pillowed face carries a radial highlight toward its lit crown; the extruded
// thickness skirts shade across exposed lower arcs, channel rims, and stepped cross walls.
const SHADE = Object.freeze({
  lightDir: Object.freeze([-0.72, -0.69]),
  crestThreshold: 0.24,
  bevelLit: 0.42,
  bevelMid: 0.12,
  bevelDark: 0.24,
  pillowLit: 0.28,
  pillowDark: 0.15,
  skirtLit: 0.16,
  skirtMid: 0.32,
  skirtDark: 0.46,
  crestOpacity: 0.56,
  crestWidth: 1.15,
  recessOpacity: 0.2,
  recessWidth: 1,
  outlineDark: 0.28,
  darkRimLift: 0.18,
  darkSkirtMix: 0.46,
});

// Flat layered contact shadow centered beneath the sculpted circular assembly, grounding it without blur.
const SHADOW = Object.freeze({
  gap: 12,
  outerRx: 112,
  outerRy: 7.5,
  outerOpacity: 0.055,
  innerRx: 72,
  innerRy: 4,
  innerOpacity: 0.085,
});

// Flanking callout columns: markers sit on the exact outer circular contour at each quadrant's badge height, and
// leaders stop outside the marker extent and run straight or through a clean orthogonal elbow to aligned text columns.
const CALLOUT = Object.freeze({
  gap: 44,
  elbow: 16,
  text: 204,
  wordCap: 244,
  lineGap: 4,
  spread: 20,
  marker: "md",
  textGap: 10,
});

const NOTE = Object.freeze({ text: "Section areas are schematic", gap: 18 });

// Quadrant slots in reading order: top-left, top-right, bottom-left, bottom-right, each with its clockwise quarter-turn
// count from the canonical top-right bracket (0 = TR, 1 = BR, 2 = BL, 3 = TL).
const SLOTS = Object.freeze([
  Object.freeze({ key: "top-left", side: -1, row: -1, turns: 3 }),
  Object.freeze({ key: "top-right", side: 1, row: -1, turns: 0 }),
  Object.freeze({ key: "bottom-left", side: -1, row: 1, turns: 2 }),
  Object.freeze({ key: "bottom-right", side: 1, row: 1, turns: 1 }),
]);

const pointText = ([x, y]) => `${roundCoordinate(x)} ${roundCoordinate(y)}`;
const pointsPath = (points, close = true) => `M${points.map(pointText).join("L")}${close ? "Z" : ""}`;

function quadFillet(entry, corner, exit, steps = RING.cornerSamples) {
  return Array.from({ length: steps + 1 }, (_, index) => {
    const t = index / steps;
    const u = 1 - t;
    return [u * u * entry[0] + 2 * u * t * corner[0] + t * t * exit[0], u * u * entry[1] + 2 * u * t * corner[1] + t * t * exit[1]];
  });
}

function sampleArc(cx, cy, radius, startAngle, endAngle, steps) {
  return Array.from({ length: steps + 1 }, (_, index) => {
    const angle = startAngle + ((endAngle - startAngle) * index) / steps;
    return [cx + radius * Math.cos(angle), cy + radius * Math.sin(angle)];
  });
}

function dedupePolygon(points) {
  const clean = [];
  for (const point of points) {
    const prev = clean.at(-1);
    if (!prev || Math.hypot(point[0] - prev[0], point[1] - prev[1]) > 0.05) clean.push(point);
  }
  if (clean.length > 2 && Math.hypot(clean[0][0] - clean.at(-1)[0], clean[0][1] - clean.at(-1)[1]) <= 0.05) clean.pop();
  return clean;
}

// Build the canonical top-right circular-plus bracket in clockwise winding order (screen coordinates: +x right, +y down)
// at uniform inward offset `inset` (0 for outer rim, bevel for inner pillowed face).
function buildCanonicalBracket(inset, { outerR, stepOutR, stepInR }, ring) {
  const r = ring.radius - inset;
  const g = RING.halfGap + inset;
  const a = ring.armHalf + inset;
  const l = ring.armReach + inset;

  const yTop = -Math.sqrt(r * r - g * g);
  const xRight = Math.sqrt(r * r - g * g);
  const thetaTop = Math.atan2(yTop, g);
  const thetaRight = Math.atan2(-g, xRight);
  const arcTrim = outerR / r;

  const arcStart = [r * Math.cos(thetaTop + arcTrim), r * Math.sin(thetaTop + arcTrim)];
  const arcEnd = [r * Math.cos(thetaRight - arcTrim), r * Math.sin(thetaRight - arcTrim)];
  const outerArc = sampleArc(0, 0, r, thetaTop + arcTrim, thetaRight - arcTrim, RING.arcSamples);

  return dedupePolygon([
    ...quadFillet([g, yTop + outerR], [g, yTop], arcStart),
    ...outerArc.slice(1, -1),
    ...quadFillet(arcEnd, [xRight, -g], [xRight - outerR, -g]),
    ...quadFillet([l + stepOutR, -g], [l, -g], [l, -g - stepOutR]),
    ...quadFillet([l, -a + stepInR], [l, -a], [l - stepInR, -a]),
    ...quadFillet([a + stepOutR, -a], [a, -a], [a, -a - stepOutR]),
    ...quadFillet([a, -l + stepInR], [a, -l], [a - stepInR, -l]),
    ...quadFillet([g + stepOutR, -l], [g, -l], [g, -l - stepOutR]),
  ]);
}

// Build the symmetric inlaid central plus (+) medallion polygon with rounded outer tips and inner corners.
function buildPlusHubPath(ring) {
  const h = ring.armHalf - HUB.gap;
  const l = ring.armReach - HUB.gap;
  const o = HUB.outerR;
  const i = HUB.innerR;
  const corners = [
    [[-h, -l + o], [-h, -l], [-h + o, -l]],
    [[h - o, -l], [h, -l], [h, -l + o]],
    [[h, -h - i], [h, -h], [h + i, -h]],
    [[l - o, -h], [l, -h], [l, -h + o]],
    [[l, h - o], [l, h], [l - o, h]],
    [[h + i, h], [h, h], [h, h + i]],
    [[h, l - o], [h, l], [h - o, l]],
    [[-h + o, l], [-h, l], [-h, l - o]],
    [[-h, h + i], [-h, h], [-h - i, h]],
    [[-l + o, h], [-l, h], [-l, h - o]],
    [[-l, -h + o], [-l, -h], [-l + o, -h]],
    [[-h - i, -h], [-h, -h], [-h, -h - i]],
  ];
  return pointsPath(dedupePolygon(corners.flatMap(([entry, corner, exit]) => quadFillet(entry, corner, exit))));
}

function rotateClockwise(points, turns) {
  const count = ((turns % 4) + 4) % 4;
  if (count === 0) return points;
  return points.map(([x, y]) => {
    if (count === 1) return [-y, x];
    if (count === 2) return [-x, -y];
    return [y, -x];
  });
}

// Extract every contiguous downward-facing edge run (dx < 0 on a clockwise polygon in screen space) and extrude each
// run downward by extrudeY to form the 3D thickness skirts on lower outer arcs, channel edges, and stepped cross walls.
function buildSkirtPaths(polygon, extrudeY) {
  const downward = polygon.map((a, index) => {
    const b = polygon[(index + 1) % polygon.length];
    return b[0] - a[0] < -0.02;
  });
  const firstBreak = downward.findIndex((down) => !down);
  if (firstBreak === -1) return [];

  const runs = [];
  let current = [];
  for (let step = 0; step < polygon.length; step += 1) {
    const index = (firstBreak + 1 + step) % polygon.length;
    if (downward[index]) {
      if (!current.length) current.push(polygon[index]);
      current.push(polygon[(index + 1) % polygon.length]);
    } else if (current.length >= 2) {
      runs.push(current);
      current = [];
    }
  }
  if (current.length >= 2) runs.push(current);

  return runs.map((run) => {
    const tuckedTop = run.map(([x, y]) => [x, y - RING.seamOverlap]);
    const droppedBottom = [...run].reverse().map(([x, y]) => [x, y + extrudeY]);
    return pointsPath([...tuckedTop, ...droppedBottom]);
  });
}

// Contiguous upper-left lit crest runs on a clockwise polygon whose outward normals catch the directional light.
function litCrestPaths(polygon) {
  const [lx, ly] = SHADE.lightDir;
  const litEdges = polygon.map((a, index) => {
    const b = polygon[(index + 1) % polygon.length];
    const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy);
    if (len < 0.01) return false;
    const nx = dy / len, ny = -dx / len;
    return nx * lx + ny * ly >= SHADE.crestThreshold;
  });
  const firstBreak = litEdges.findIndex((lit) => !lit);
  if (firstBreak === -1) return [pointsPath(polygon, true)];
  const runs = [];
  let current = [];
  for (let step = 0; step < polygon.length; step += 1) {
    const index = (firstBreak + 1 + step) % polygon.length;
    if (litEdges[index]) {
      if (!current.length) current.push(polygon[index]);
      current.push(polygon[(index + 1) % polygon.length]);
    } else if (current.length >= 2) {
      runs.push(pointsPath(current, false));
      current = [];
    }
  }
  if (current.length >= 2) runs.push(pointsPath(current, false));
  return runs;
}

function buildRingGeometry(ring) {
  const outerBase = buildCanonicalBracket(0, {
    outerR: RING.outerCornerR,
    stepOutR: RING.stepOutR,
    stepInR: RING.stepInR,
  }, ring);
  const innerBase = buildCanonicalBracket(RING.bevel, {
    outerR: Math.max(3, RING.outerCornerR - RING.bevel * 0.5),
    stepOutR: Math.max(3, RING.stepOutR - RING.bevel * 0.5),
    stepInR: RING.stepInR + RING.bevel * 0.6,
  }, ring);

  const badgeSize = BADGE_SIZES[RING.badge].badgeSize;
  const anchorX = roundCoordinate(Math.sqrt(ring.radius ** 2 - ring.badgeOffset ** 2));

  const pieces = SLOTS.map((slot, index) => {
    const outer = rotateClockwise(outerBase, slot.turns);
    const inner = rotateClockwise(innerBase, slot.turns);
    const badgeCenter = [slot.side * ring.badgeOffset, slot.row * ring.badgeOffset];
    const anchor = { x: slot.side * anchorX, y: badgeCenter[1] };
    const xs = outer.map(([x]) => x);
    const ys = outer.map(([, y]) => y);
    return {
      index,
      ...slot,
      outerPath: pointsPath(outer),
      innerPath: pointsPath(inner),
      skirtPaths: buildSkirtPaths(outer, RING.extrudeY),
      crestPaths: litCrestPaths(inner),
      badge: { x: roundCoordinate(badgeCenter[0] - badgeSize / 2), y: roundCoordinate(badgeCenter[1] - badgeSize / 2) },
      anchor,
      bounds: { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) + RING.extrudeY },
    };
  });

  const maxHalfWidth = ring.radius;
  const ringTop = Math.min(...pieces.map((piece) => piece.bounds.top));
  const ringBottom = Math.max(...pieces.map((piece) => piece.bounds.bottom));
  return { pieces, hubPath: buildPlusHubPath(ring), maxHalfWidth, ringTop, ringBottom };
}

export function layoutCircularPlus({ center, quadrants }, measureText, options = {}, localize = englishLabels) {
  const { padding, spacing, textScale } = styleGeometry(options);
  const style = styleText(options);
  const hubWidth = (RING.armReach - HUB.gap - HUB.textPaddingX) * 2;
  const centerLabel = wrapLines(center, { style: style.title, maxWidth: hubWidth, wordCap: Infinity, measureText });
  const armHalf = Math.max(RING.armHalf, Math.ceil(centerLabel.height / 2 + HUB.gap + HUB.textPaddingY));
  const armReach = Math.max(RING.armReach + armHalf - RING.armHalf, Math.ceil(centerLabel.width / 2 + HUB.gap + HUB.textPaddingX));
  const growth = Math.max(armReach - RING.armReach, armHalf - RING.armHalf);
  const ring = buildRingGeometry({ armHalf, armReach, radius: RING.radius + growth, badgeOffset: RING.badgeOffset + growth / 2 });

  const scaledWordCap = Math.round(CALLOUT.wordCap * Math.max(1, textScale));
  const blocks = quadrants.map((quadrant) => {
    const title = wrapLines(quadrant.title, { style: style.title, maxWidth: CALLOUT.text, wordCap: scaledWordCap, measureText });
    const description = wrapLines(quadrant.description, { style: TYPE_SCALE.small, maxWidth: CALLOUT.text, wordCap: scaledWordCap, measureText });
    return { title, description, width: Math.ceil(Math.max(title.width, description.width)), height: title.height + CALLOUT.lineGap + description.height };
  });

  const markerReach = markerExtent(CALLOUT.marker);
  const columnEdge = roundCoordinate(ring.maxHalfWidth + CALLOUT.gap + spacing * 4);
  const rowGap = CALLOUT.spread + spacing * 6;

  const labels = [-1, 1].flatMap((side) => {
    const members = ring.pieces.filter((piece) => piece.side === side);
    const tops = spreadLabels(
      members.map((piece) => ({ center: piece.anchor.y, height: blocks[piece.index].height })),
      { top: -Infinity, gap: rowGap },
    );
    return members.map((piece, order) => {
      const block = blocks[piece.index];
      const top = roundCoordinate(tops[order]);
      const labelCenterY = roundCoordinate(top + block.height / 2);
      const markerX = piece.anchor.x;
      const markerY = piece.anchor.y;
      const textX = roundCoordinate(side * columnEdge);
      const startX = roundCoordinate(markerX + side * markerReach);
      const endX = roundCoordinate(textX - side * CALLOUT.textGap);
      const elbowX = roundCoordinate(endX - side * CALLOUT.elbow);
      const bend = Math.abs(labelCenterY - markerY) >= 1;
      return {
        index: piece.index,
        side,
        block,
        anchor: side > 0 ? "start" : "end",
        textX,
        titleY: top,
        descriptionY: roundCoordinate(top + block.title.height + CALLOUT.lineGap),
        top,
        bottom: top + block.height,
        marker: { x: markerX, y: markerY },
        leader: bend
          ? { points: [[startX, markerY], [elbowX, markerY], [elbowX, labelCenterY], [endX, labelCenterY]] }
          : { x1: startX, y1: markerY, x2: endX, y2: markerY },
      };
    });
  }).sort((a, b) => a.index - b.index);

  const shadowCy = roundCoordinate(ring.ringBottom + SHADOW.gap);
  const shadowBottom = shadowCy + SHADOW.outerRy;
  const note = wrapLines(localize(NOTE.text), { style: TYPE_SCALE.small, maxWidth: Math.max(ring.maxHalfWidth * 2, 260), measureText });
  const noteY = roundCoordinate(shadowBottom + NOTE.gap);

  const columnWidth = (side) => Math.max(0, ...labels.filter((label) => label.side === side).map((label) => label.block.width));
  const left = Math.max(columnEdge + columnWidth(-1), ring.maxHalfWidth + 2, note.width / 2);
  const right = Math.max(columnEdge + columnWidth(1), ring.maxHalfWidth + 2, note.width / 2);
  const top = Math.min(ring.ringTop - 2, ...labels.map((label) => label.top));
  const bottom = Math.max(noteY + note.height, ...labels.map((label) => label.bottom));

  return {
    width: evenCeil(left + right + padding * 2),
    height: evenCeil(bottom - top + padding * 2),
    shiftX: roundCoordinate(padding + left),
    shiftY: roundCoordinate(padding - top),
    pieces: ring.pieces,
    hubPath: ring.hubPath,
    centerLabel,
    centerY: roundCoordinate(-centerLabel.height / 2),
    shadowCy,
    labels,
    note,
    noteY,
    icons: quadrants.map((quadrant) => quadrant.icon),
  };
}

export function CircularPlusBody({ layout, options = {} }) {
  const theme = useTheme();
  const { colors } = theme;
  const dark = theme.mode === "dark";
  const ink = dark ? colors.surface : colors.strong;
  const light = dark ? colors.strong : colors.surface;
  const tones = seriesColors(layout.pieces.length, { palette: options.palette || colors.palette, theme });

  const paints = layout.pieces.map((piece) => {
    const tone = tones[piece.index];
    const bevelStops = [
      [0, mixHex(tone, light, SHADE.bevelLit)],
      [0.48, mixHex(tone, light, SHADE.bevelMid)],
      [1, mixHex(tone, ink, SHADE.bevelDark)],
    ];
    const pillowStops = [
      [0, mixHex(tone, light, SHADE.pillowLit)],
      [0.54, tone],
      [1, mixHex(tone, ink, SHADE.pillowDark)],
    ];
    const skirtStops = [
      [0, mixHex(tone, ink, SHADE.skirtLit)],
      [0.48, mixHex(tone, ink, SHADE.skirtMid)],
      [1, mixHex(tone, ink, SHADE.skirtDark)],
    ];
    const radialCx = piece.side < 0 ? "0.34" : "0.28";
    const radialCy = piece.row < 0 ? "0.32" : "0.26";
    return {
      tone,
      outline: dark ? colors.edge : mixHex(tone, ink, SHADE.outlineDark),
      darkRim: mixHex(tone, light, SHADE.darkRimLift),
      darkSkirt: mixHex(tone, colors.surface, SHADE.darkSkirtMix),
      bevelGrad: { id: scopedId("cplus-bevel", bevelStops.map(([, c]) => c)), stops: bevelStops },
      pillowGrad: { id: scopedId("cplus-pillow", [radialCx, radialCy, ...pillowStops.map(([, c]) => c)]), cx: radialCx, cy: radialCy, stops: pillowStops },
      skirtGrad: { id: scopedId("cplus-skirt", skirtStops.map(([, c]) => c)), stops: skirtStops },
    };
  });

  const uniqueLinear = [...new Map(paints.flatMap((p) => [p.bevelGrad, p.skirtGrad]).map((g) => [g.id, g])).values()];
  const uniqueRadial = [...new Map(paints.map((p) => [p.pillowGrad.id, p.pillowGrad])).values()];

  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} radius={0} />
    <g transform={`translate(${layout.shiftX} ${layout.shiftY})`}>
      {!dark && <defs>
        {uniqueLinear.map((grad) => (
          <linearGradient key={grad.id} id={grad.id} x1="0.1" y1="0.05" x2="0.92" y2="0.95">
            {grad.stops.map(([offset, color]) => <stop key={offset} offset={offset} stopColor={color} />)}
          </linearGradient>
        ))}
        {uniqueRadial.map((grad) => (
          <radialGradient key={grad.id} id={grad.id} cx={grad.cx} cy={grad.cy} r="0.82" fx={grad.cx} fy={grad.cy}>
            {grad.stops.map(([offset, color]) => <stop key={offset} offset={offset} stopColor={color} />)}
          </radialGradient>
        ))}
      </defs>}

      {!dark && <g>
        <ellipse cx={0} cy={layout.shadowCy} rx={SHADOW.outerRx} ry={SHADOW.outerRy} fill={colors.strong} fillOpacity={SHADOW.outerOpacity} />
        <ellipse cx={0} cy={layout.shadowCy} rx={SHADOW.innerRx} ry={SHADOW.innerRy} fill={colors.strong} fillOpacity={SHADOW.innerOpacity} />
      </g>}

      {layout.pieces.map((piece) => {
        const paint = paints[piece.index];
        return <g key={piece.key}>
          {piece.skirtPaths.map((d, at) => (
            <path key={at} d={d} fill={dark ? paint.darkSkirt : `url(#${paint.skirtGrad.id})`} />
          ))}
          <path d={piece.outerPath} fill={dark ? paint.darkRim : `url(#${paint.bevelGrad.id})`} stroke={paint.outline} strokeWidth={RING.outlineWidth} strokeLinejoin="round" />
          <path d={piece.innerPath} fill={dark ? paint.tone : `url(#${paint.pillowGrad.id})`} stroke={dark ? colors.edge : ink} strokeOpacity={dark ? 0.35 : SHADE.recessOpacity} strokeWidth={SHADE.recessWidth} strokeLinejoin="round" />
          {!dark && piece.crestPaths.map((d, at) => (
            <path key={at} d={d} fill="none" stroke={light} strokeOpacity={SHADE.crestOpacity} strokeWidth={SHADE.crestWidth} strokeLinecap="round" strokeLinejoin="round" />
          ))}
          <Badge icon={layout.icons[piece.index]} size={RING.badge} x={piece.badge.x} y={piece.badge.y} radius="full" color={paint.tone} />
        </g>;
      })}

      <g>
        {!dark && <path d={layout.hubPath} transform={`translate(0 ${HUB.shadowDrop})`} fill={colors.strong} fillOpacity={HUB.shadowOpacity} />}
        <path d={layout.hubPath} fill={colors.surface} stroke={colors.edge} strokeWidth={RING.outlineWidth} strokeLinejoin="round" />
        <TextLines textLines={layout.centerLabel} x={0} y={layout.centerY} anchor="middle" textColor={colors.strong} />
      </g>

      {layout.labels.map((label) => (
        label.leader.points
          ? <Connector key={label.index} route="orthogonal" points={label.leader.points} cap="round" />
          : <Connector key={label.index} {...label.leader} cap="round" />
      ))}

      {layout.labels.map((label) => <g key={label.index}>
        <Marker x={label.marker.x} y={label.marker.y} size={CALLOUT.marker} color={tones[label.index]} backdrop={tones[label.index]} />
        <TextLines textLines={label.block.title} x={label.textX} y={label.titleY} anchor={label.anchor} textColor={accentShade(tones[label.index], theme)} />
        <TextLines textLines={label.block.description} x={label.textX} y={label.descriptionY} anchor={label.anchor} textColor={colors.muted} />
      </g>)}

      <TextLines textLines={layout.note} x={0} y={layout.noteY} anchor="middle" textColor={colors.muted} />
    </g>
  </g>;
}

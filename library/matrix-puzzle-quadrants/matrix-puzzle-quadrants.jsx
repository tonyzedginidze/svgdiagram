import React from "react";
import {
  englishLabels,
  BADGE_SIZES, Badge, Connector, Marker, Surface, TYPE_SCALE, TextLines, accentShade, evenCeil, markerExtent, mixHex,
  roundCoordinate, scopedId, seriesColors, spreadLabels, styleGeometry, styleText, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// Sculpted 2x2 interlocking puzzle geometry in centered px around the four-way seam intersection (0, 0). Each quadrant
// is an exact 90-degree rotation of one canonical tile with one tab and one socket built from tangent circular arcs, so
// parallel offsets for the uniform seam channel and chamfer bevel stay C1-continuous with exact channel clearance.
const PUZZLE = Object.freeze({
  cell: 156,
  halfGap: 4.5,
  bevel: 4,
  extrudeY: 6.5,
  seamOverlap: 1,
  outerRadius: 16,
  seamRadius: 6,
  centerRadius: 6,
  tabHeadRadius: 17,
  tabFilletRadius: 11,
  tabRise: 26,
  filletSamples: 10,
  headSamples: 28,
  cornerSamples: 6,
  badge: "lg",
  badgeOffset: 94,
  outlineWidth: 1,
});

// Upper-left directional lighting across each beveled jigsaw tile: chamfer rim brightens on lit upper-left slopes and
// deepens toward lower-right; the inset pillowed face carries a radial highlight toward its lit crown; the extruded
// thickness skirts shade across exposed lower rims, tab undersides, and interior socket walls.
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

// Flat layered contact shadow centered beneath the puzzle's bottom edge, grounding the 3D assembly without blur.
const SHADOW = Object.freeze({
  gap: 12,
  outerRx: 136,
  outerRy: 7.5,
  outerOpacity: 0.055,
  innerRx: 92,
  innerRy: 4,
  innerOpacity: 0.085,
});

// Flanking callout columns: markers sit on the exact outer vertical edges aligned with each badge's height, and leaders
// stop outside the marker extent and run straight or through a clean orthogonal elbow to aligned text columns.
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

const NOTE = Object.freeze({ text: "Piece areas are schematic", gap: 16 });

// Quadrant slots in reading order: top-left, top-right, bottom-left, bottom-right, each with its clockwise quarter-turn
// count from the canonical top-left tile (0 = TL, 1 = TR, 2 = BR, 3 = BL).
const SLOTS = Object.freeze([
  Object.freeze({ key: "top-left", side: -1, row: -1, turns: 0 }),
  Object.freeze({ key: "top-right", side: 1, row: -1, turns: 1 }),
  Object.freeze({ key: "bottom-left", side: -1, row: 1, turns: 3 }),
  Object.freeze({ key: "bottom-right", side: 1, row: 1, turns: 2 }),
]);

const pointText = ([x, y]) => `${roundCoordinate(x)} ${roundCoordinate(y)}`;
const pointsPath = (points, close = true) => `M${points.map(pointText).join("L")}${close ? "Z" : ""}`;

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

// Analytical jigsaw edge profile in local coordinates: u runs along the edge from start (0) to end (cell), v runs
// outward from the piece's body (positive for a tab, negative for a socket). Both tab and socket share the same tangent
// circle centers shifted by signed offset d (inset from nominal seam), keeping exact C1 continuity and uniform gap.
function jigsawSeamPoints(sign, inset) {
  const mid = PUZZLE.cell / 2;
  const rHead = PUZZLE.tabHeadRadius;
  const rFillet = PUZZLE.tabFilletRadius;
  const rise = PUZZLE.tabRise;
  const dy = rise - rFillet;
  const dx = Math.sqrt((rHead + rFillet) ** 2 - dy ** 2);
  const alpha = Math.atan2(dy, dx);

  // Offset inward from nominal seam: a tab shrinks its head and grows its shoulder fillets; a socket does the reverse.
  const headR = sign > 0 ? rHead - inset : rHead + inset;
  const filletR = sign > 0 ? rFillet + inset : rFillet - inset;
  if (headR <= 1 || filletR <= 0.5) throw new Error(`Jigsaw offset ${inset} collapses arc radii`);

  // Left shoulder fillet center at (mid - dx, sign * rFillet), curving from the straight seam into the neck.
  const leftFillet = sign > 0
    ? sampleArc(mid - dx, rFillet, filletR, -Math.PI / 2, alpha, PUZZLE.filletSamples)
    : sampleArc(mid - dx, -rFillet, filletR, Math.PI / 2, -alpha, PUZZLE.filletSamples);

  // Circular bulb head centered at (mid, sign * rise), tangent to both shoulder fillets.
  const head = sign > 0
    ? sampleArc(mid, rise, headR, Math.PI + alpha, -alpha, PUZZLE.headSamples)
    : sampleArc(mid, -rise, headR, Math.PI - alpha, 2 * Math.PI + alpha, PUZZLE.headSamples);

  // Right shoulder fillet center at (mid + dx, sign * rFillet), curving from the neck back to the straight seam.
  const rightFillet = sign > 0
    ? sampleArc(mid + dx, rFillet, filletR, Math.PI - alpha, (3 * Math.PI) / 2, PUZZLE.filletSamples)
    : sampleArc(mid + dx, -rFillet, filletR, -Math.PI + alpha, -(3 * Math.PI) / 2, PUZZLE.filletSamples);

  return [...leftFillet, ...head.slice(1, -1), ...rightFillet];
}

// Build the canonical top-left puzzle piece polygon in clockwise winding order (screen coordinates: +x right, +y down).
// insetFromOuter shifts the two outer square edges inward (0 for outer rim, bevel for inner face); insetFromSeam shifts
// the two inner jigsaw edges inward (halfGap for outer rim, halfGap + bevel for inner face).
function buildCanonicalTile(insetFromOuter, insetFromSeam, { outerR, seamR, centerR }) {
  const s = PUZZLE.cell;
  const left = -s + insetFromOuter;
  const top = -s + insetFromOuter;
  const right = -insetFromSeam;
  const bottom = -insetFromSeam;

  // Map a right-edge tab (u from 0 at y = -s to s at y = 0, v outward +x) into tile coordinates.
  const rightTab = jigsawSeamPoints(1, insetFromSeam).map(([u, v]) => [v, -s + u]);
  // Map a bottom-edge socket (u from 0 at x = -s to s at x = 0, v outward +y) into tile coordinates, reversed right-to-left.
  const bottomSocket = jigsawSeamPoints(-1, insetFromSeam).reverse().map(([u, v]) => [-s + u, v]);

  const topLeftCorner = sampleArc(left + outerR, top + outerR, outerR, Math.PI, (3 * Math.PI) / 2, PUZZLE.cornerSamples);
  const topRightCorner = sampleArc(right - seamR, top + seamR, seamR, -Math.PI / 2, 0, PUZZLE.cornerSamples);
  const bottomRightCorner = sampleArc(right - centerR, bottom - centerR, centerR, 0, Math.PI / 2, PUZZLE.cornerSamples);
  const bottomLeftCorner = sampleArc(left + seamR, bottom - seamR, seamR, Math.PI / 2, Math.PI, PUZZLE.cornerSamples);

  return dedupePolygon([
    ...topLeftCorner,
    ...topRightCorner,
    ...rightTab,
    ...bottomRightCorner,
    ...bottomSocket,
    ...bottomLeftCorner,
  ]);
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
// run downward by extrudeY to form the 3D thickness skirts on outer rims, protruding tabs, and interior socket walls.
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
    const tuckedTop = run.map(([x, y]) => [x, y - PUZZLE.seamOverlap]);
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

function buildPuzzleGeometry() {
  const outerBase = buildCanonicalTile(0, PUZZLE.halfGap, {
    outerR: PUZZLE.outerRadius,
    seamR: PUZZLE.seamRadius,
    centerR: PUZZLE.centerRadius,
  });
  const innerBase = buildCanonicalTile(PUZZLE.bevel, PUZZLE.halfGap + PUZZLE.bevel, {
    outerR: Math.max(4, PUZZLE.outerRadius - PUZZLE.bevel),
    seamR: Math.max(2, PUZZLE.seamRadius - PUZZLE.bevel * 0.5),
    centerR: Math.max(2, PUZZLE.centerRadius - PUZZLE.bevel * 0.5),
  });

  const badgeSize = BADGE_SIZES[PUZZLE.badge].badgeSize;

  const pieces = SLOTS.map((slot, index) => {
    const outer = rotateClockwise(outerBase, slot.turns);
    const inner = rotateClockwise(innerBase, slot.turns);
    const badgeCenter = [slot.side * PUZZLE.badgeOffset, slot.row * PUZZLE.badgeOffset];
    const anchor = { x: slot.side * PUZZLE.cell, y: badgeCenter[1] };
    const xs = outer.map(([x]) => x);
    const ys = outer.map(([, y]) => y);
    return {
      index,
      ...slot,
      outerPath: pointsPath(outer),
      innerPath: pointsPath(inner),
      skirtPaths: buildSkirtPaths(outer, PUZZLE.extrudeY),
      crestPaths: litCrestPaths(inner),
      badge: { x: roundCoordinate(badgeCenter[0] - badgeSize / 2), y: roundCoordinate(badgeCenter[1] - badgeSize / 2) },
      anchor,
      bounds: { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) + PUZZLE.extrudeY },
    };
  });

  const maxHalfWidth = PUZZLE.cell;
  const puzzleTop = Math.min(...pieces.map((piece) => piece.bounds.top));
  const puzzleBottom = Math.max(...pieces.map((piece) => piece.bounds.bottom));
  return { pieces, maxHalfWidth, puzzleTop, puzzleBottom };
}

export function layoutPuzzleQuadrants({ quadrants }, measureText, options = {}, localize = englishLabels) {
  const { padding, spacing, textScale } = styleGeometry(options);
  const style = styleText(options);
  const puzzle = buildPuzzleGeometry();

  const scaledWordCap = Math.round(CALLOUT.wordCap * Math.max(1, textScale));
  const blocks = quadrants.map((quadrant) => {
    const title = wrapLines(quadrant.title, { style: style.title, maxWidth: CALLOUT.text, wordCap: scaledWordCap, measureText });
    const description = wrapLines(quadrant.description, { style: TYPE_SCALE.small, maxWidth: CALLOUT.text, wordCap: scaledWordCap, measureText });
    return { title, description, width: Math.ceil(Math.max(title.width, description.width)), height: title.height + CALLOUT.lineGap + description.height };
  });

  const markerReach = markerExtent(CALLOUT.marker);
  const columnEdge = roundCoordinate(puzzle.maxHalfWidth + CALLOUT.gap + spacing * 4);
  const rowGap = CALLOUT.spread + spacing * 6;

  const labels = [-1, 1].flatMap((side) => {
    const members = puzzle.pieces.filter((piece) => piece.side === side);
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

  const shadowCy = roundCoordinate(puzzle.puzzleBottom + SHADOW.gap);
  const shadowBottom = shadowCy + SHADOW.outerRy;
  const note = wrapLines(localize(NOTE.text), { style: TYPE_SCALE.small, maxWidth: Math.max(puzzle.maxHalfWidth * 2, 260), measureText });
  const noteY = roundCoordinate(shadowBottom + NOTE.gap);

  const columnWidth = (side) => Math.max(0, ...labels.filter((label) => label.side === side).map((label) => label.block.width));
  const left = Math.max(columnEdge + columnWidth(-1), puzzle.maxHalfWidth + 2, note.width / 2);
  const right = Math.max(columnEdge + columnWidth(1), puzzle.maxHalfWidth + 2, note.width / 2);
  const top = Math.min(puzzle.puzzleTop - 2, ...labels.map((label) => label.top));
  const bottom = Math.max(noteY + note.height, ...labels.map((label) => label.bottom));

  return {
    width: evenCeil(left + right + padding * 2),
    height: evenCeil(bottom - top + padding * 2),
    shiftX: roundCoordinate(padding + left),
    shiftY: roundCoordinate(padding - top),
    pieces: puzzle.pieces,
    shadowCy,
    labels,
    note,
    noteY,
    icons: quadrants.map((quadrant) => quadrant.icon),
  };
}

export function PuzzleQuadrantsBody({ layout, options = {} }) {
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
      bevelGrad: { id: scopedId("puzzle-bevel", bevelStops.map(([, c]) => c)), stops: bevelStops },
      pillowGrad: { id: scopedId("puzzle-pillow", [radialCx, radialCy, ...pillowStops.map(([, c]) => c)]), cx: radialCx, cy: radialCy, stops: pillowStops },
      skirtGrad: { id: scopedId("puzzle-skirt", skirtStops.map(([, c]) => c)), stops: skirtStops },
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
          <path d={piece.outerPath} fill={dark ? paint.darkRim : `url(#${paint.bevelGrad.id})`} stroke={paint.outline} strokeWidth={PUZZLE.outlineWidth} strokeLinejoin="round" />
          <path d={piece.innerPath} fill={dark ? paint.tone : `url(#${paint.pillowGrad.id})`} stroke={dark ? colors.edge : ink} strokeOpacity={dark ? 0.35 : SHADE.recessOpacity} strokeWidth={SHADE.recessWidth} strokeLinejoin="round" />
          {!dark && piece.crestPaths.map((d, at) => (
            <path key={at} d={d} fill="none" stroke={light} strokeOpacity={SHADE.crestOpacity} strokeWidth={SHADE.crestWidth} strokeLinecap="round" strokeLinejoin="round" />
          ))}
          <Badge icon={layout.icons[piece.index]} size={PUZZLE.badge} x={piece.badge.x} y={piece.badge.y} radius="full" color={paint.tone} />
        </g>;
      })}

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

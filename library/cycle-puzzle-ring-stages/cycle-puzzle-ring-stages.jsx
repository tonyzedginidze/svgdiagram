import React from "react";
import {
  englishLabels,
  BADGE_SIZES, Badge, Connector, Marker, Surface, TYPE_SCALE, TextLines, accentShade, evenCeil, markerExtent,
  measureBadgeLabel, mixHex, pointOnCircle, rampColors, roundCoordinate, scopedId, seriesColors, spreadLabels, styleGeometry,
  styleText, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// Sculpted annular jigsaw ring geometry around (0, 0). Each of the N stages occupies a 360/N-degree curved annular
// sector with an exact C1-continuous tangent-arc tab protruding clockwise into the next stage's matching socket,
// separated by an exact uniform parallel channel (2 * halfGap wide) around every straight radial wall and knob curve.
const RING = Object.freeze({
  outerR: 168,
  innerR: 88,
  hubR: 68,
  halfGap: 4,
  bevel: 4,
  extrudeY: 6,
  seamOverlap: 1,
  cornerR: 7,
  tabHeadR: 12.5,
  tabFilletR: 9.5,
  tabRise: 17,
  filletSamples: 8,
  headSamples: 22,
  arcSamples: 28,
  cornerSamples: 5,
  badge: "md",
  badgeBiasDeg: 5,
  outlineWidth: 1,
});

// Upper-left directional lighting across each beveled jigsaw arc tile: chamfer rim brightens on lit upper-left slopes
// and deepens toward lower-right; inner pillowed face carries a radial highlight; skirts shade downward-facing edges.
const SHADE = Object.freeze({
  lightDir: Object.freeze([-0.72, -0.69]),
  crestThreshold: 0.24,
  bevelLit: 0.42,
  bevelMid: 0.12,
  bevelDark: 0.24,
  pillowLit: 0.28,
  pillowDark: 0.14,
  skirtLit: 0.16,
  skirtMid: 0.32,
  skirtDark: 0.46,
  crestOpacity: 0.54,
  crestWidth: 1.15,
  recessOpacity: 0.18,
  recessWidth: 1,
  outlineDark: 0.26,
  darkRimLift: 0.18,
  darkSkirtMix: 0.44,
  rampFaintest: 0.62,
  hubShadowDrop: 2,
  hubShadowOpacity: 0.06,
});

// Flat layered contact shadow centered beneath the sculpted ring, grounding the 3D assembly without blur.
const SHADOW = Object.freeze({
  gap: 12,
  outerRx: 118,
  outerRy: 7.5,
  outerOpacity: 0.055,
  innerRx: 74,
  innerRy: 4,
  innerOpacity: 0.085,
});

// Flanking numbered callout columns: markers sit on the exact outer ring contour at each piece's bisector angle,
// leaders stop outside the marker extent and run straight or through a clean orthogonal elbow to aligned columns.
const CALLOUT = Object.freeze({
  gap: 44,
  elbow: 16,
  text: 204,
  wordCap: 244,
  numBadge: "xs",
  numGap: 8,
  lineGap: 4,
  spread: 18,
  marker: "sm",
  textGap: 10,
  hubMaxWidth: 104,
  hubMargin: 12,
});

const NOTE = Object.freeze({ text: "Stage arcs are schematic", gap: 16 });

const DEG = Math.PI / 180;
const pointText = ([x, y]) => `${roundCoordinate(x)} ${roundCoordinate(y)}`;
const pointsPath = (points, close = true) => `M${points.map(pointText).join("L")}${close ? "Z" : ""}`;

function sampleArc(cx, cy, radius, startAngle, endAngle, steps) {
  return Array.from({ length: steps + 1 }, (_, index) => {
    const angle = startAngle + ((endAngle - startAngle) * index) / steps;
    return [cx + radius * Math.cos(angle), cy + radius * Math.sin(angle)];
  });
}

function polarClockwise(radius, angleDeg) {
  const rad = angleDeg * DEG;
  return [radius * Math.sin(rad), -radius * Math.cos(rad)];
}

function samplePolarArc(radius, startDeg, endDeg, steps) {
  return Array.from({ length: steps + 1 }, (_, index) => {
    const angle = startDeg + ((endDeg - startDeg) * index) / steps;
    return polarClockwise(radius, angle);
  });
}

function quadFillet(entry, corner, exit, steps = RING.cornerSamples) {
  return Array.from({ length: steps + 1 }, (_, index) => {
    const t = index / steps;
    const u = 1 - t;
    return [u * u * entry[0] + 2 * u * t * corner[0] + t * t * exit[0], u * u * entry[1] + 2 * u * t * corner[1] + t * t * exit[1]];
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

// Analytical C1-continuous jigsaw seam along a radial edge of length `radialLen` (from r = innerR to r = outerR):
// sign = +1 for a clockwise-protruding tab, sign = -1 for a matching counterclockwise socket, shifted inward by `inset`.
function radialJigsawPoints(radialLen, sign, inset) {
  const mid = radialLen / 2;
  const rHead = RING.tabHeadR;
  const rFillet = RING.tabFilletR;
  const rise = RING.tabRise;
  const dy = rise - rFillet;
  const dx = Math.sqrt((rHead + rFillet) ** 2 - dy ** 2);
  const alpha = Math.atan2(dy, dx);

  const headR = sign > 0 ? rHead - inset : rHead + inset;
  const filletR = sign > 0 ? rFillet + inset : rFillet - inset;
  if (headR <= 1 || filletR <= 0.5) throw new Error(`Cycle jigsaw offset ${inset} collapses arc radii`);

  const leftFillet = sign > 0
    ? sampleArc(mid - dx, rFillet, filletR, -Math.PI / 2, alpha, RING.filletSamples)
    : sampleArc(mid - dx, -rFillet, filletR, Math.PI / 2, -alpha, RING.filletSamples);

  const head = sign > 0
    ? sampleArc(mid, rise, headR, Math.PI + alpha, -alpha, RING.headSamples)
    : sampleArc(mid, -rise, headR, Math.PI - alpha, 2 * Math.PI + alpha, RING.headSamples);

  const rightFillet = sign > 0
    ? sampleArc(mid + dx, rFillet, filletR, Math.PI - alpha, (3 * Math.PI) / 2, RING.filletSamples)
    : sampleArc(mid + dx, -rFillet, filletR, -Math.PI + alpha, -(3 * Math.PI) / 2, RING.filletSamples);

  return [...leftFillet, ...head.slice(1, -1), ...rightFillet];
}

// Map a local radial jigsaw point (u along radial from innerR to outerR, v perpendicular outward) onto a radial ray at
// `rayAngleDeg` (clockwise from 12 o'clock). `side = +1` is the clockwise trailing/leading edge (outward = +tangent),
// `side = -1` is the counterclockwise edge (outward = -tangent).
function mapRadialPoint(u, v, rayAngleDeg, side, innerRadius) {
  const rad = rayAngleDeg * DEG;
  const r = innerRadius + u;
  const rx = Math.sin(rad), ry = -Math.cos(rad);
  // Clockwise tangent unit vector at angle rad: (cos(rad), sin(rad)).
  const tx = Math.cos(rad) * side, ty = Math.sin(rad) * side;
  return [r * rx + v * tx, r * ry + v * ty];
}

// Build one clockwise annular jigsaw piece spanning [startDeg, endDeg] (clockwise from 12 o'clock):
// trailing edge at startDeg carries a socket (-1); leading edge at endDeg carries a tab (+1).
function buildAnnularPiece(startDeg, endDeg, radialInset, seamInset, cornerR, ringInset) {
  const outerR = RING.outerR + ringInset - radialInset;
  const innerR = RING.innerR + ringInset + radialInset;
  const radialLen = RING.outerR - RING.innerR;

  const shiftOutDeg = Math.asin(seamInset / outerR) / DEG;
  const shiftInDeg = Math.asin(seamInset / innerR) / DEG;
  const outStart = startDeg + shiftOutDeg;
  const outEnd = endDeg - shiftOutDeg;
  const inStart = startDeg + shiftInDeg;
  const inEnd = endDeg - shiftInDeg;

  const outTrimDeg = (cornerR / outerR) / DEG;
  const inTrimDeg = (cornerR / innerR) / DEG;

  const outLeftCorner = polarClockwise(outerR, outStart);
  const outRightCorner = polarClockwise(outerR, outEnd);
  const inRightCorner = polarClockwise(innerR, inEnd);
  const inLeftCorner = polarClockwise(innerR, inStart);

  const stepToward = (from, to, dist) => {
    const dx = to[0] - from[0], dy = to[1] - from[1], len = Math.hypot(dx, dy);
    return [from[0] + (dx / len) * dist, from[1] + (dy / len) * dist];
  };

  const outerArc = samplePolarArc(outerR, outStart + outTrimDeg, outEnd - outTrimDeg, RING.arcSamples);
  const innerArc = samplePolarArc(innerR, inEnd - inTrimDeg, inStart + inTrimDeg, RING.arcSamples);

  // Leading clockwise edge (at endDeg, going outer -> inner): carries a protruding tab (+1, outward = clockwise).
  const leadingTab = radialJigsawPoints(radialLen, 1, seamInset)
    .reverse()
    .map(([u, v]) => mapRadialPoint(u, v, endDeg, 1, RING.innerR + ringInset));

  // Trailing counterclockwise edge (at startDeg, going inner -> outer): carries a socket (-1, outward = ccw).
  const trailingSocket = radialJigsawPoints(radialLen, -1, seamInset)
    .map(([u, v]) => mapRadialPoint(u, v, startDeg, -1, RING.innerR + ringInset));

  return dedupePolygon([
    ...quadFillet(stepToward(outLeftCorner, inLeftCorner, cornerR), outLeftCorner, outerArc[0]),
    ...outerArc.slice(1, -1),
    ...quadFillet(outerArc.at(-1), outRightCorner, stepToward(outRightCorner, inRightCorner, cornerR)),
    ...leadingTab,
    ...quadFillet(stepToward(inRightCorner, outRightCorner, cornerR), inRightCorner, innerArc[0]),
    ...innerArc.slice(1, -1),
    ...quadFillet(innerArc.at(-1), inLeftCorner, stepToward(inLeftCorner, outLeftCorner, cornerR)),
    ...trailingSocket,
  ]);
}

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

export function layoutPuzzleCycle({ center, stages }, measureText, options = {}, localize = englishLabels) {
  const { padding, spacing, textScale } = styleGeometry(options);
  const style = styleText(options);
  const count = stages.length;
  const stepDeg = 360 / count;
  const badgeSize = BADGE_SIZES[RING.badge].badgeSize;
  const numBadgeSize = BADGE_SIZES[CALLOUT.numBadge].badgeSize;
  const centerLabel = wrapLines(center, { style: style.title, maxWidth: CALLOUT.hubMaxWidth, wordCap: Infinity, measureText });
  const hubRadius = Math.max(RING.hubR, evenCeil(Math.hypot(centerLabel.width / 2, centerLabel.height / 2) + CALLOUT.hubMargin));
  const ringInset = hubRadius - RING.hubR;
  const outerRadius = RING.outerR + ringInset;
  const midR = (RING.outerR + RING.innerR) / 2 + ringInset;

  const pieces = stages.map((stage, index) => {
    const startDeg = index * stepDeg;
    const endDeg = (index + 1) * stepDeg;
    const midDeg = startDeg + stepDeg / 2;
    const outer = buildAnnularPiece(startDeg, endDeg, 0, RING.halfGap, RING.cornerR, ringInset);
    const inner = buildAnnularPiece(startDeg, endDeg, RING.bevel, RING.halfGap + RING.bevel, Math.max(3, RING.cornerR - RING.bevel * 0.5), ringInset);
    const [bx, by] = pointOnCircle({ cx: 0, cy: 0, radius: midR, angle: midDeg + RING.badgeBiasDeg });
    const [ax, ay] = pointOnCircle({ cx: 0, cy: 0, radius: outerRadius, angle: midDeg });
    const side = ax >= -0.01 ? 1 : -1;
    const xs = outer.map(([x]) => x);
    const ys = outer.map(([, y]) => y);
    return {
      index,
      midDeg,
      side,
      outerPath: pointsPath(outer),
      innerPath: pointsPath(inner),
      skirtPaths: buildSkirtPaths(outer, RING.extrudeY),
      crestPaths: litCrestPaths(inner),
      badge: { x: roundCoordinate(bx - badgeSize / 2), y: roundCoordinate(by - badgeSize / 2) },
      anchor: { x: roundCoordinate(ax), y: roundCoordinate(ay) },
      icon: stage.icon,
      bounds: { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) + RING.extrudeY },
    };
  });

  const scaledWordCap = Math.round(CALLOUT.wordCap * Math.max(1, textScale));
  const titleMaxW = CALLOUT.text - numBadgeSize - CALLOUT.numGap;
  const blocks = stages.map((stage, index) => {
    const numLabel = measureBadgeLabel(String(index + 1), { size: CALLOUT.numBadge, measureText });
    const title = wrapLines(stage.title, { style: style.title, maxWidth: titleMaxW, wordCap: scaledWordCap, measureText });
    const description = wrapLines(stage.description, { style: TYPE_SCALE.small, maxWidth: CALLOUT.text, wordCap: scaledWordCap, measureText });
    const headerHeight = Math.max(numBadgeSize, title.height);
    const headerWidth = numBadgeSize + CALLOUT.numGap + title.width;
    return {
      numLabel,
      title,
      description,
      headerHeight,
      width: Math.ceil(Math.max(headerWidth, description.width)),
      height: headerHeight + CALLOUT.lineGap + description.height,
    };
  });

  const markerReach = markerExtent(CALLOUT.marker);
  const columnEdge = roundCoordinate(outerRadius + CALLOUT.gap + spacing * 4);
  const rowGap = CALLOUT.spread + spacing * 5;

  const labels = [-1, 1].flatMap((side) => {
    const members = pieces
      .filter((piece) => piece.side === side)
      .sort((a, b) => a.anchor.y - b.anchor.y);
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
      const numX = side > 0 ? textX : roundCoordinate(textX - numBadgeSize);
      const numY = roundCoordinate(top + (block.headerHeight - numBadgeSize) / 2);
      const titleX = side > 0 ? roundCoordinate(textX + numBadgeSize + CALLOUT.numGap) : roundCoordinate(textX - numBadgeSize - CALLOUT.numGap);
      const titleY = roundCoordinate(top + (block.headerHeight - block.title.height) / 2);
      return {
        index: piece.index,
        side,
        block,
        anchor: side > 0 ? "start" : "end",
        textX,
        numX,
        numY,
        titleX,
        titleY,
        descriptionY: roundCoordinate(top + block.headerHeight + CALLOUT.lineGap),
        top,
        bottom: top + block.height,
        marker: { x: markerX, y: markerY },
        leader: bend
          ? { points: [[startX, markerY], [elbowX, markerY], [elbowX, labelCenterY], [endX, labelCenterY]] }
          : { x1: startX, y1: markerY, x2: endX, y2: markerY },
      };
    });
  }).sort((a, b) => a.index - b.index);

  const ringTop = Math.min(...pieces.map((p) => p.bounds.top));
  const ringBottom = Math.max(...pieces.map((p) => p.bounds.bottom));
  const shadowCy = roundCoordinate(ringBottom + SHADOW.gap);
  const shadowBottom = shadowCy + SHADOW.outerRy;
  const note = wrapLines(localize(NOTE.text), { style: TYPE_SCALE.small, maxWidth: Math.max(outerRadius * 2, 260), measureText });
  const noteY = roundCoordinate(shadowBottom + NOTE.gap);

  const columnWidth = (side) => Math.max(0, ...labels.filter((label) => label.side === side).map((label) => label.block.width));
  const left = Math.max(columnEdge + columnWidth(-1), outerRadius + 2, note.width / 2);
  const right = Math.max(columnEdge + columnWidth(1), outerRadius + 2, note.width / 2);
  const top = Math.min(ringTop - 2, ...labels.map((label) => label.top));
  const bottom = Math.max(noteY + note.height, ...labels.map((label) => label.bottom));

  return {
    width: evenCeil(left + right + padding * 2),
    height: evenCeil(bottom - top + padding * 2),
    shiftX: roundCoordinate(padding + left),
    shiftY: roundCoordinate(padding - top),
    pieces,
    hubRadius,
    centerLabel,
    centerY: roundCoordinate(-centerLabel.height / 2),
    shadowCy,
    labels,
    note,
    noteY,
  };
}

export function PuzzleCycleBody({ layout, options = {} }) {
  const theme = useTheme();
  const { colors } = theme;
  const dark = theme.mode === "dark";
  const ink = dark ? colors.surface : colors.strong;
  const light = dark ? colors.strong : colors.surface;
  const accent = options.accent || colors.accent;

  const tones = options.colors === "palette"
    ? seriesColors(layout.pieces.length, { palette: options.palette || colors.palette, theme })
    : rampColors(accent, layout.pieces.length, { faintest: SHADE.rampFaintest, deepest: 0, theme });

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
    return {
      tone,
      outline: dark ? colors.edge : mixHex(tone, ink, SHADE.outlineDark),
      darkRim: mixHex(tone, light, SHADE.darkRimLift),
      darkSkirt: mixHex(tone, colors.surface, SHADE.darkSkirtMix),
      bevelGrad: { id: scopedId("pcyc-bevel", bevelStops.map(([, c]) => c)), stops: bevelStops },
      pillowGrad: { id: scopedId("pcyc-pillow", pillowStops.map(([, c]) => c)), stops: pillowStops },
      skirtGrad: { id: scopedId("pcyc-skirt", skirtStops.map(([, c]) => c)), stops: skirtStops },
    };
  });

  const uniqueLinear = [...new Map(paints.flatMap((p) => [p.bevelGrad, p.skirtGrad]).map((g) => [g.id, g])).values()];
  const uniqueRadial = [...new Map(paints.map((p) => [p.pillowGrad.id, p.pillowGrad])).values()];

  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} radius={0} />
    <g transform={`translate(${layout.shiftX} ${layout.shiftY})`}>
      {!dark && <defs>
        {uniqueLinear.map((grad) => (
          <linearGradient key={grad.id} id={grad.id} x1="0.1" y1="0.06" x2="0.92" y2="0.94">
            {grad.stops.map(([offset, color]) => <stop key={offset} offset={offset} stopColor={color} />)}
          </linearGradient>
        ))}
        {uniqueRadial.map((grad) => (
          <radialGradient key={grad.id} id={grad.id} cx="0.32" cy="0.28" r="0.82" fx="0.32" fy="0.28">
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
        return <g key={piece.index}>
          {piece.skirtPaths.map((d, at) => (
            <path key={at} d={d} fill={dark ? paint.darkSkirt : `url(#${paint.skirtGrad.id})`} />
          ))}
          <path d={piece.outerPath} fill={dark ? paint.darkRim : `url(#${paint.bevelGrad.id})`} stroke={paint.outline} strokeWidth={RING.outlineWidth} strokeLinejoin="round" />
          <path d={piece.innerPath} fill={dark ? paint.tone : `url(#${paint.pillowGrad.id})`} stroke={dark ? colors.edge : ink} strokeOpacity={dark ? 0.35 : SHADE.recessOpacity} strokeWidth={SHADE.recessWidth} strokeLinejoin="round" />
          {!dark && piece.crestPaths.map((d, at) => (
            <path key={at} d={d} fill="none" stroke={light} strokeOpacity={SHADE.crestOpacity} strokeWidth={SHADE.crestWidth} strokeLinecap="round" strokeLinejoin="round" />
          ))}
          <Badge icon={piece.icon} size={RING.badge} x={piece.badge.x} y={piece.badge.y} radius="full" color={options.colors === "palette" ? paint.tone : accent} />
        </g>;
      })}

      <g>
        {!dark && <circle cx={0} cy={SHADE.hubShadowDrop} r={layout.hubRadius} fill={colors.strong} fillOpacity={SHADE.hubShadowOpacity} />}
        <circle cx={0} cy={0} r={layout.hubRadius} fill={colors.surface} stroke={colors.edge} strokeWidth={RING.outlineWidth} />
        <TextLines textLines={layout.centerLabel} x={0} y={layout.centerY} anchor="middle" textColor={colors.strong} />
      </g>

      {layout.labels.map((label) => (
        label.leader.points
          ? <Connector key={label.index} route="orthogonal" points={label.leader.points} cap="round" />
          : <Connector key={label.index} {...label.leader} cap="round" />
      ))}

      {layout.labels.map((label) => {
        const tone = tones[label.index];
        const labelColor = options.colors === "palette" ? tone : accent;
        return <g key={label.index}>
          <Marker x={label.marker.x} y={label.marker.y} size={CALLOUT.marker} color={labelColor} backdrop={tone} />
          <Badge label={label.block.numLabel} size={CALLOUT.numBadge} x={label.numX} y={label.numY} radius="full" variant="solid" shell={false} color={labelColor} />
          <TextLines textLines={label.block.title} x={label.titleX} y={label.titleY} anchor={label.anchor} textColor={accentShade(labelColor, theme)} />
          <TextLines textLines={label.block.description} x={label.textX} y={label.descriptionY} anchor={label.anchor} textColor={colors.muted} />
        </g>;
      })}

      <TextLines textLines={layout.note} x={0} y={layout.noteY} anchor="middle" textColor={colors.muted} />
    </g>
  </g>;
}

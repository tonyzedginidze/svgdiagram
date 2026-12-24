import React from "react";
import {
  englishLabels,
  BADGE_SIZES, Badge, Connector, Marker, Surface, TYPE_SCALE, TextLines, accentShade, arcPath, evenCeil, markerExtent,
  mixHex, pointOnCircle, rampColors, roundCoordinate, scopedId, seriesColors, spreadLabels, styleGeometry, styleText,
  useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// Right-facing semicircular fan geometry centered on (0, 0). N equal annular wedges sweep across [startDeg, endDeg]
// clockwise from 12 o'clock with exact parallel inter-wedge channels, recessed shaded inner collars, directional
// beveled 3D faces, and centered circular icon badges linked back to a raised circular hub medallion.
const FAN = Object.freeze({
  startDeg: 7,
  endDeg: 173,
  outerR: 214,
  collarR: 136,
  innerR: 120,
  hubR: 44,
  orbitalR: 58,
  spokeStartR: 66,
  spokeEndR: 108,
  halfGap: 3.5,
  bevel: 4,
  extrudeY: 5.5,
  seamOverlap: 1,
  cornerR: 7,
  arcSamples: 22,
  cornerSamples: 5,
  badge: "md",
  hubBadge: "lg",
  outlineWidth: 1,
});

// Left hub text block and right arc-staggered callout blocks anchored to each wedge's exact outer contour.
const CALLOUT = Object.freeze({
  hubGap: 24,
  hubWidth: 204,
  hubLineGap: 6,
  leaderLen: 36,
  elbow: 14,
  textWidth: 212,
  wordCap: 248,
  lineGap: 4,
  spread: 16,
  marker: "sm",
  textGap: 10,
});

// Upper-left directional lighting across each beveled semicircular wedge and its recessed inner collar.
const SHADE = Object.freeze({
  lightDir: Object.freeze([-0.72, -0.69]),
  crestThreshold: 0.24,
  bevelLit: 0.4,
  bevelMid: 0.1,
  bevelDark: 0.22,
  pillowLit: 0.26,
  pillowDark: 0.14,
  collarDark: 0.28,
  skirtLit: 0.16,
  skirtMid: 0.3,
  skirtDark: 0.44,
  crestOpacity: 0.52,
  crestWidth: 1.1,
  recessOpacity: 0.18,
  outlineDark: 0.24,
  darkRimLift: 0.18,
  darkSkirtMix: 0.44,
  rampFaintest: 0.62,
  hubShadowDrop: 2,
  hubShadowOpacity: 0.06,
  shadowGap: 12,
  shadowRy: 6,
  shadowOpacity: 0.05,
});

const NOTE = Object.freeze({ text: "Segment areas are schematic", gap: 14 });

const DEG = Math.PI / 180;
const pointText = ([x, y]) => `${roundCoordinate(x)} ${roundCoordinate(y)}`;
const pointsPath = (points, close = true) => `M${points.map(pointText).join("L")}${close ? "Z" : ""}`;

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

function quadFillet(entry, corner, exit, steps = FAN.cornerSamples) {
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

// Build a rounded annular wedge spanning [startDeg, endDeg] with exact parallel channel inset `gap` along both
// radial sides and corner fillets of radius `cornerR`.
function buildAnnularWedge(startDeg, endDeg, innerR, outerR, gap, cornerR) {
  const shiftOut = Math.asin(gap / outerR) / DEG;
  const shiftIn = Math.asin(gap / innerR) / DEG;
  const outStart = startDeg + shiftOut;
  const outEnd = endDeg - shiftOut;
  const inStart = startDeg + shiftIn;
  const inEnd = endDeg - shiftIn;

  const outTrim = (cornerR / outerR) / DEG;
  const inTrim = (cornerR / innerR) / DEG;

  const outLeft = polarClockwise(outerR, outStart);
  const outRight = polarClockwise(outerR, outEnd);
  const inRight = polarClockwise(innerR, inEnd);
  const inLeft = polarClockwise(innerR, inStart);

  const stepToward = (from, to, dist) => {
    const dx = to[0] - from[0], dy = to[1] - from[1], len = Math.hypot(dx, dy);
    return [from[0] + (dx / len) * dist, from[1] + (dy / len) * dist];
  };

  const outerArc = samplePolarArc(outerR, outStart + outTrim, outEnd - outTrim, FAN.arcSamples);
  const innerArc = samplePolarArc(innerR, inEnd - inTrim, inStart + inTrim, FAN.arcSamples);

  return dedupePolygon([
    ...quadFillet(stepToward(outLeft, inLeft, cornerR), outLeft, outerArc[0]),
    ...outerArc.slice(1, -1),
    ...quadFillet(outerArc.at(-1), outRight, stepToward(outRight, inRight, cornerR)),
    ...quadFillet(stepToward(inRight, outRight, cornerR), inRight, innerArc[0]),
    ...innerArc.slice(1, -1),
    ...quadFillet(innerArc.at(-1), inLeft, stepToward(inLeft, outLeft, cornerR)),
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
    const tuckedTop = run.map(([x, y]) => [x, y - FAN.seamOverlap]);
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

export function layoutSemicircleFan({ hub, segments }, measureText, options = {}, localize = englishLabels) {
  const { padding, spacing, textScale } = styleGeometry(options);
  const style = styleText(options);
  const count = segments.length;
  const spanDeg = FAN.endDeg - FAN.startDeg;
  const stepDeg = spanDeg / count;
  const badgeSize = BADGE_SIZES[FAN.badge].badgeSize;
  const hubBadgeSize = BADGE_SIZES[FAN.hubBadge].badgeSize;
  const markerReach = markerExtent(CALLOUT.marker);
  const scaledWordCap = Math.round(CALLOUT.wordCap * Math.max(1, textScale));

  const hubTitle = wrapLines(hub.title, { style: style.title, maxWidth: CALLOUT.hubWidth, wordCap: Infinity, measureText });
  const hubDesc = wrapLines(hub.description, { style: TYPE_SCALE.small, maxWidth: CALLOUT.hubWidth, wordCap: Infinity, measureText });
  const hubTextW = Math.ceil(Math.max(hubTitle.width, hubDesc.width));
  const hubTextH = hubTitle.height + CALLOUT.hubLineGap + hubDesc.height;
  const hubTextX = roundCoordinate(-FAN.hubR - CALLOUT.hubGap);
  const hubTitleY = roundCoordinate(-hubTextH / 2);
  const hubDescY = roundCoordinate(hubTitleY + hubTitle.height + CALLOUT.hubLineGap);

  const wedges = segments.map((segment, index) => {
    const startDeg = FAN.startDeg + index * stepDeg;
    const endDeg = startDeg + stepDeg;
    const midDeg = (startDeg + endDeg) / 2;

    const fullOuter = buildAnnularWedge(startDeg, endDeg, FAN.innerR, FAN.outerR, FAN.halfGap, FAN.cornerR);
    const collarPoly = buildAnnularWedge(startDeg, endDeg, FAN.innerR, FAN.collarR + 2, FAN.halfGap, Math.max(3, FAN.cornerR - 2));
    const faceOuter = buildAnnularWedge(startDeg, endDeg, FAN.collarR, FAN.outerR, FAN.halfGap, FAN.cornerR);
    const faceInner = buildAnnularWedge(startDeg, endDeg, FAN.collarR + FAN.bevel, FAN.outerR - FAN.bevel, FAN.halfGap + FAN.bevel, Math.max(3, FAN.cornerR - FAN.bevel * 0.5));

    const badgeR = (FAN.collarR + FAN.outerR) / 2;
    const [bx, by] = pointOnCircle({ cx: 0, cy: 0, radius: badgeR, angle: midDeg });
    const [ax, ay] = pointOnCircle({ cx: 0, cy: 0, radius: FAN.outerR, angle: midDeg });
    const [sx1, sy1] = pointOnCircle({ cx: 0, cy: 0, radius: FAN.spokeStartR, angle: midDeg });
    const [sx2, sy2] = pointOnCircle({ cx: 0, cy: 0, radius: FAN.spokeEndR, angle: midDeg });

    const xs = fullOuter.map(([x]) => x);
    const ys = fullOuter.map(([, y]) => y);

    return {
      index,
      midDeg,
      collarPath: pointsPath(collarPoly),
      outerPath: pointsPath(faceOuter),
      innerPath: pointsPath(faceInner),
      skirtPaths: buildSkirtPaths(fullOuter, FAN.extrudeY),
      crestPaths: litCrestPaths(faceInner),
      orbitalPath: arcPath({ cx: 0, cy: 0, radius: FAN.orbitalR, start: startDeg + 4, end: endDeg - 4 }),
      spoke: { x1: roundCoordinate(sx1), y1: roundCoordinate(sy1), x2: roundCoordinate(sx2), y2: roundCoordinate(sy2) },
      badge: { x: roundCoordinate(bx - badgeSize / 2), y: roundCoordinate(by - badgeSize / 2) },
      anchor: { x: roundCoordinate(ax), y: roundCoordinate(ay) },
      icon: segment.icon,
      bounds: { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) + FAN.extrudeY },
    };
  });

  const blocks = segments.map((segment) => {
    const title = wrapLines(segment.title, { style: style.title, maxWidth: CALLOUT.textWidth, wordCap: scaledWordCap, measureText });
    const description = wrapLines(segment.description, { style: TYPE_SCALE.small, maxWidth: CALLOUT.textWidth, wordCap: scaledWordCap, measureText });
    return { title, description, width: Math.ceil(Math.max(title.width, description.width)), height: title.height + CALLOUT.lineGap + description.height };
  });

  const rowGap = CALLOUT.spread + spacing * 4;
  const tops = spreadLabels(
    wedges.map((wedge) => ({ center: wedge.anchor.y, height: blocks[wedge.index].height })),
    { top: -Infinity, gap: rowGap },
  );

  const labels = wedges.map((wedge, index) => {
    const block = blocks[index];
    const top = roundCoordinate(tops[index]);
    const labelCenterY = roundCoordinate(top + block.height / 2);
    const markerX = wedge.anchor.x;
    const markerY = wedge.anchor.y;
    const startX = roundCoordinate(markerX + markerReach);
    const endX = roundCoordinate(startX + CALLOUT.leaderLen + spacing * 4);
    const textX = roundCoordinate(endX + CALLOUT.textGap);
    const elbowX = roundCoordinate(endX - CALLOUT.elbow);
    const bend = Math.abs(labelCenterY - markerY) >= 1;
    return {
      index,
      block,
      textX,
      titleY: top,
      descriptionY: roundCoordinate(top + block.title.height + CALLOUT.lineGap),
      top,
      bottom: top + block.height,
      right: textX + block.width,
      marker: { x: markerX, y: markerY },
      leader: bend
        ? { points: [[startX, markerY], [elbowX, markerY], [elbowX, labelCenterY], [endX, labelCenterY]] }
        : { x1: startX, y1: markerY, x2: endX, y2: markerY },
    };
  });

  const fanTop = Math.min(...wedges.map((w) => w.bounds.top));
  const fanBottom = Math.max(...wedges.map((w) => w.bounds.bottom));
  const shadowCx = roundCoordinate(FAN.outerR * 0.42);
  const shadowCy = roundCoordinate(fanBottom + SHADE.shadowGap);
  const shadowBottom = shadowCy + SHADE.shadowRy;
  const note = wrapLines(localize(NOTE.text), { style: TYPE_SCALE.small, maxWidth: 260, measureText });
  const noteY = roundCoordinate(shadowBottom + NOTE.gap);

  const left = Math.min(hubTextX - hubTextW, -FAN.hubR - 2);
  const right = Math.max(...labels.map((l) => l.right), FAN.outerR + 2, shadowCx + note.width / 2);
  const top = Math.min(fanTop - 2, ...labels.map((l) => l.top), hubTitleY);
  const bottom = Math.max(noteY + note.height, ...labels.map((l) => l.bottom), hubDescY + hubDesc.height);

  return {
    width: evenCeil(right - left + padding * 2),
    height: evenCeil(bottom - top + padding * 2),
    shiftX: roundCoordinate(padding - left),
    shiftY: roundCoordinate(padding - top),
    hub: {
      icon: hub.icon,
      badge: { x: roundCoordinate(-hubBadgeSize / 2), y: roundCoordinate(-hubBadgeSize / 2) },
      title: hubTitle,
      description: hubDesc,
      textX: hubTextX,
      titleY: hubTitleY,
      descY: hubDescY,
    },
    wedges,
    labels,
    shadow: { cx: shadowCx, cy: shadowCy, rx: roundCoordinate(FAN.outerR * 0.44), ry: SHADE.shadowRy },
    note,
    noteX: shadowCx,
    noteY,
  };
}

export function SemicircleFanBody({ layout, options = {} }) {
  const theme = useTheme();
  const { colors } = theme;
  const dark = theme.mode === "dark";
  const ink = dark ? colors.surface : colors.strong;
  const light = dark ? colors.strong : colors.surface;
  const accent = options.accent || colors.accent;

  const tones = options.colors === "palette"
    ? seriesColors(layout.wedges.length, { palette: options.palette || colors.palette, theme })
    : rampColors(accent, layout.wedges.length, { faintest: SHADE.rampFaintest, deepest: 0, theme });

  const paints = layout.wedges.map((wedge) => {
    const tone = tones[wedge.index];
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
      collar: dark ? mixHex(tone, colors.surface, 0.36) : mixHex(tone, ink, SHADE.collarDark),
      outline: dark ? colors.edge : mixHex(tone, ink, SHADE.outlineDark),
      darkRim: mixHex(tone, light, SHADE.darkRimLift),
      darkSkirt: mixHex(tone, colors.surface, SHADE.darkSkirtMix),
      bevelGrad: { id: scopedId("semi-bevel", bevelStops.map(([, c]) => c)), stops: bevelStops },
      pillowGrad: { id: scopedId("semi-pillow", pillowStops.map(([, c]) => c)), stops: pillowStops },
      skirtGrad: { id: scopedId("semi-skirt", skirtStops.map(([, c]) => c)), stops: skirtStops },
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

      {!dark && <ellipse cx={layout.shadow.cx} cy={layout.shadow.cy} rx={layout.shadow.rx} ry={layout.shadow.ry} fill={colors.strong} fillOpacity={SHADE.shadowOpacity} />}

      {/* Orbital arcs & quiet radial spokes linking the central hub to each semicircular wedge */}
      <g>
        {layout.wedges.map((wedge) => {
          const arcColor = options.colors === "palette" ? tones[wedge.index] : accent;
          return <g key={`spoke-${wedge.index}`}>
            <path d={wedge.orbitalPath} fill="none" stroke={arcColor} strokeWidth={2.5} strokeLinecap="round" strokeOpacity={0.75} />
            <Connector {...wedge.spoke} dash="dotted" cap="round" />
          </g>;
        })}
      </g>

      {/* Sculpted 3D beveled semicircular wedges with recessed inner collars */}
      {layout.wedges.map((wedge) => {
        const paint = paints[wedge.index];
        return <g key={wedge.index}>
          {wedge.skirtPaths.map((d, at) => (
            <path key={at} d={d} fill={dark ? paint.darkSkirt : `url(#${paint.skirtGrad.id})`} />
          ))}
          <path d={wedge.collarPath} fill={paint.collar} stroke={paint.outline} strokeWidth={FAN.outlineWidth} strokeLinejoin="round" />
          <path d={wedge.outerPath} fill={dark ? paint.darkRim : `url(#${paint.bevelGrad.id})`} stroke={paint.outline} strokeWidth={FAN.outlineWidth} strokeLinejoin="round" />
          <path d={wedge.innerPath} fill={dark ? paint.tone : `url(#${paint.pillowGrad.id})`} stroke={dark ? colors.edge : ink} strokeOpacity={dark ? 0.35 : SHADE.recessOpacity} strokeWidth={1} strokeLinejoin="round" />
          {!dark && wedge.crestPaths.map((d, at) => (
            <path key={at} d={d} fill="none" stroke={light} strokeOpacity={SHADE.crestOpacity} strokeWidth={SHADE.crestWidth} strokeLinecap="round" strokeLinejoin="round" />
          ))}
          <Badge icon={wedge.icon} size={FAN.badge} x={wedge.badge.x} y={wedge.badge.y} radius="full" color={options.colors === "palette" ? paint.tone : accent} />
        </g>;
      })}

      {/* Central focal hub medallion & left-side hub block */}
      <g>
        {!dark && <circle cx={0} cy={SHADE.hubShadowDrop} r={FAN.hubR} fill={colors.strong} fillOpacity={SHADE.hubShadowOpacity} />}
        <circle cx={0} cy={0} r={FAN.hubR} fill={colors.surface} stroke={colors.edge} strokeWidth={FAN.outlineWidth} />
        <Badge icon={layout.hub.icon} size={FAN.hubBadge} x={layout.hub.badge.x} y={layout.hub.badge.y} radius="full" color={accent} />
        <TextLines textLines={layout.hub.title} x={layout.hub.textX} y={layout.hub.titleY} anchor="end" textColor={colors.strong} />
        <TextLines textLines={layout.hub.description} x={layout.hub.textX} y={layout.hub.descY} anchor="end" textColor={colors.muted} />
      </g>

      {/* Arc-staggered right-side callouts */}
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
          <TextLines textLines={label.block.title} x={label.textX} y={label.titleY} anchor="start" textColor={accentShade(labelColor, theme)} />
          <TextLines textLines={label.block.description} x={label.textX} y={label.descriptionY} anchor="start" textColor={colors.muted} />
        </g>;
      })}

      <TextLines textLines={layout.note} x={layout.noteX} y={layout.noteY} anchor="middle" textColor={colors.muted} />
    </g>
  </g>;
}

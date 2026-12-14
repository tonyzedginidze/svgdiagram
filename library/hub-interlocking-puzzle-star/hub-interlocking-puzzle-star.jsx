import React from "react";
import {
  Connector,
  FONT_WEIGHTS,
  LINE_WIDTHS,
  Marker,
  StableIcon,
  TYPE_SCALE,
  TextLines,
  evenCeil,
  markerExtent,
  mixHex,
  roundCoordinate,
  scopedId,
  seriesColors,
  styleGeometry,
  styleText,
  textOn,
  useTheme,
  wordFitWidth,
  wrapLines,
} from "svgdiagram-ai/kit";

// Regular 5-point interlocking jigsaw star geometry.
const STAR = Object.freeze({
  innerR: 102,
  outerR: 204,
  gutter: 5,
  tipRadius: 12,
  iconSize: 26,
  bulbR: 11.2,
  bulbCy: 15.2,
  neckX: 15.5,
  arcSamples: 22,
  neckSamples: 10,
});

// Flanking callout columns and canvas padding.
const CALLOUT = Object.freeze({
  baseWidth: 196,
  maxWidth: 224,
  titleGap: 4,
  rowGap: 20,
  leaderGap: 18,
  colGap: 26,
  padX: 18,
  padY: 18,
});

function evalCubic(p0, p1, p2, p3, t) {
  const m = 1 - t;
  const u = m * m * m * p0[0] + 3 * m * m * t * p1[0] + 3 * m * t * t * p2[0] + t * t * t * p3[0];
  const v = m * m * m * p0[1] + 3 * m * m * t * p1[1] + 3 * m * t * t * p2[1] + t * t * t * p3[1];
  const du = 3 * m * m * (p1[0] - p0[0]) + 6 * m * t * (p2[0] - p1[0]) + 3 * t * t * (p3[0] - p2[0]);
  const dv = 3 * m * m * (p1[1] - p0[1]) + 6 * m * t * (p2[1] - p1[1]) + 3 * t * t * (p3[1] - p2[1]);
  return { u, v, du, dv };
}

// Sample the canonical local jigsaw edge from u = -halfLen to +halfLen,
// then offset every point by `offset` along the outward normal (negative for core, positive for star point).
function sampleJigsawEdge(halfLen, offset) {
  const samples = [];
  const pushPt = (u, v, du, dv) => {
    const len = Math.hypot(du, dv) || 1;
    // As u moves from -halfLen to +halfLen, the outward (+v) normal to (du, dv) is (-dv/len, du/len).
    const nu = -dv / len;
    const nv = du / len;
    samples.push([u + nu * offset, v + nv * offset]);
  };

  // Left shoulder start
  pushPt(-halfLen, 0, 1, 0);

  // Left neck cubic Bezier joining (-neckX, 0) smoothly into bulb circle at 222 deg
  const startDeg = 222;
  const endDeg = -42;
  const startRad = (startDeg * Math.PI) / 180;
  const joinU = STAR.bulbR * Math.cos(startRad);
  const joinV = STAR.bulbCy + STAR.bulbR * Math.sin(startRad);

  const l0 = [-STAR.neckX, 0];
  const l1 = [-8.4, 0];
  const l2 = [-5.0, 4.0];
  const l3 = [joinU, joinV];

  for (let i = 0; i <= STAR.neckSamples; i++) {
    const t = i / STAR.neckSamples;
    const { u, v, du, dv } = evalCubic(l0, l1, l2, l3, t);
    pushPt(u, v, du, dv);
  }

  // Circular bulb arc from 222 deg clockwise (decreasing angle in +v-up local frame) to -42 deg
  for (let i = 1; i < STAR.arcSamples; i++) {
    const t = i / STAR.arcSamples;
    const rad = ((startDeg + t * (endDeg - startDeg)) * Math.PI) / 180;
    const u = STAR.bulbR * Math.cos(rad);
    const v = STAR.bulbCy + STAR.bulbR * Math.sin(rad);
    // Decreasing rad -> tangent is (+sin(rad), -cos(rad))
    pushPt(u, v, Math.sin(rad), -Math.cos(rad));
  }

  // Mirror right neck cubic Bezier from (-joinU, joinV) back to (+neckX, 0)
  const r0 = [-joinU, joinV];
  const r1 = [5.0, 4.0];
  const r2 = [8.4, 0];
  const r3 = [STAR.neckX, 0];

  for (let i = 0; i <= STAR.neckSamples; i++) {
    const t = i / STAR.neckSamples;
    const { u, v, du, dv } = evalCubic(r0, r1, r2, r3, t);
    pushPt(u, v, du, dv);
  }

  // Right shoulder end
  pushPt(halfLen, 0, 1, 0);

  return samples;
}

function mapEdgeToWorld(localPts, p0, p1) {
  const dx = p1[0] - p0[0];
  const dy = p1[1] - p0[1];
  const len = Math.hypot(dx, dy);
  const tx = dx / len;
  const ty = dy / len;
  // Clockwise edge in SVG (+Y down) has outward normal (ty, -tx)
  const nx = ty;
  const ny = -tx;
  const mx = (p0[0] + p1[0]) / 2;
  const my = (p0[1] + p1[1]) / 2;
  return localPts.map(([u, v]) => [
    roundCoordinate(mx + u * tx + v * nx),
    roundCoordinate(my + u * ty + v * ny),
  ]);
}

function pointsToPath(pts) {
  return pts.map((p, idx) => `${idx === 0 ? "M" : "L"} ${p[0]} ${p[1]}`).join(" ") + " Z";
}

function buildStarPointGeometry(cx, cy, idx) {
  // Clockwise from 12 o'clock (-PI/2 in SVG angle)
  const pointAngle = -Math.PI / 2 + (idx * 2 * Math.PI) / 5;
  const leftVertAngle = pointAngle - Math.PI / 5;
  const rightVertAngle = pointAngle + Math.PI / 5;

  const p0 = [cx + STAR.innerR * Math.cos(leftVertAngle), cy + STAR.innerR * Math.sin(leftVertAngle)];
  const p1 = [cx + STAR.innerR * Math.cos(rightVertAngle), cy + STAR.innerR * Math.sin(rightVertAngle)];
  const tip = [cx + STAR.outerR * Math.cos(pointAngle), cy + STAR.outerR * Math.sin(pointAngle)];

  const edgeLen = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
  const halfLen = edgeLen / 2;

  // Star-point socket edge offset outward by +gutter/2, trimmed slightly at the corners so adjacent star points
  // also keep a clean gap at the inner vertices.
  const socketLocal = sampleJigsawEdge(halfLen - 2.2, STAR.gutter / 2);
  const socketWorld = mapEdgeToWorld(socketLocal, p0, p1);
  const baseLeft = socketWorld[0];
  const baseRight = socketWorld[socketWorld.length - 1];

  // Exact tangent fillet at the outer star tip
  const vL = [baseLeft[0] - tip[0], baseLeft[1] - tip[1]];
  const vR = [baseRight[0] - tip[0], baseRight[1] - tip[1]];
  const lenL = Math.hypot(vL[0], vL[1]);
  const lenR = Math.hypot(vR[0], vR[1]);
  const uL = [vL[0] / lenL, vL[1] / lenL];
  const uR = [vR[0] / lenR, vR[1] / lenR];
  const cosAlpha = Math.max(-1, Math.min(1, uL[0] * uR[0] + uL[1] * uR[1]));
  const alpha = Math.acos(cosAlpha);
  const tipTangentDist = STAR.tipRadius / Math.tan(alpha / 2);

  const tipLeft = [
    roundCoordinate(tip[0] + uL[0] * tipTangentDist),
    roundCoordinate(tip[1] + uL[1] * tipTangentDist),
  ];
  const tipRight = [
    roundCoordinate(tip[0] + uR[0] * tipTangentDist),
    roundCoordinate(tip[1] + uR[1] * tipTangentDist),
  ];

  // Build closed star-point path: socketLeft -> socketRight -> tipRight -> rounded tip arc -> tipLeft -> Z
  const pathParts = [
    ...socketWorld.map((pt, i) => `${i === 0 ? "M" : "L"} ${pt[0]} ${pt[1]}`),
    `L ${tipRight[0]} ${tipRight[1]}`,
    `A ${STAR.tipRadius} ${STAR.tipRadius} 0 0 0 ${tipLeft[0]} ${tipLeft[1]}`,
    "Z",
  ];
  const pathD = pathParts.join(" ");

  // Outer faceted highlight (left half of triangle from tip to midline)
  const midSocket = socketWorld[Math.floor(socketWorld.length / 2)];
  const facetD = [
    `M ${tipLeft[0]} ${tipLeft[1]}`,
    `A ${STAR.tipRadius} ${STAR.tipRadius} 0 0 1 ${tipRight[0]} ${tipRight[1]}`,
    `L ${roundCoordinate((tipRight[0] + baseRight[0]) / 2)} ${roundCoordinate((tipRight[1] + baseRight[1]) / 2)}`,
    `L ${midSocket[0]} ${midSocket[1]}`,
    `L ${baseLeft[0]} ${baseLeft[1]}`,
    "Z",
  ].join(" ");

  // Outer specular rim highlight along the two outer edges and tip
  const rimD = `M ${roundCoordinate(baseLeft[0] + (tipLeft[0] - baseLeft[0]) * 0.14)} ${roundCoordinate(baseLeft[1] + (tipLeft[1] - baseLeft[1]) * 0.14)} L ${tipLeft[0]} ${tipLeft[1]} A ${STAR.tipRadius} ${STAR.tipRadius} 0 0 1 ${tipRight[0]} ${tipRight[1]} L ${roundCoordinate(baseRight[0] + (tipRight[0] - baseRight[0]) * 0.14)} ${roundCoordinate(baseRight[1] + (tipRight[1] - baseRight[1]) * 0.14)}`;

  // Icon center positioned in the roomy upper-center of the triangle, well clear of the jigsaw socket
  const iconR = STAR.innerR * Math.cos(Math.PI / 5) + STAR.bulbCy + STAR.bulbR + (STAR.outerR - (STAR.innerR * Math.cos(Math.PI / 5) + STAR.bulbCy + STAR.bulbR)) * 0.44;
  const iconCx = roundCoordinate(cx + iconR * Math.cos(pointAngle));
  const iconCy = roundCoordinate(cy + iconR * Math.sin(pointAngle));

  // Anchor point on outer edge for leader line:
  // Point 0 (top): right slope midpoint; Points 1,2 (right): outer tip; Points 3,4 (left): outer tip.
  let anchorPt;
  if (idx === 0) {
    anchorPt = [
      roundCoordinate(tipRight[0] + (baseRight[0] - tipRight[0]) * 0.38),
      roundCoordinate(tipRight[1] + (baseRight[1] - tipRight[1]) * 0.38),
    ];
  } else {
    const outerAnchorR = STAR.outerR - STAR.tipRadius * 0.42;
    anchorPt = [
      roundCoordinate(cx + outerAnchorR * Math.cos(pointAngle)),
      roundCoordinate(cy + outerAnchorR * Math.sin(pointAngle)),
    ];
  }

  return {
    idx,
    pointAngle,
    p0,
    p1,
    tip: [roundCoordinate(tip[0]), roundCoordinate(tip[1])],
    pathD,
    facetD,
    rimD,
    iconCx,
    iconCy,
    iconX: roundCoordinate(iconCx - STAR.iconSize / 2),
    iconY: roundCoordinate(iconCy - STAR.iconSize / 2),
    anchorPt,
    gradStart: [roundCoordinate(tip[0]), roundCoordinate(tip[1])],
    gradEnd: midSocket,
  };
}

function buildCorePentagonPath(cx, cy) {
  const allPts = [];
  for (let idx = 0; idx < 5; idx++) {
    const pointAngle = -Math.PI / 2 + (idx * 2 * Math.PI) / 5;
    const leftVertAngle = pointAngle - Math.PI / 5;
    const rightVertAngle = pointAngle + Math.PI / 5;
    const p0 = [cx + STAR.innerR * Math.cos(leftVertAngle), cy + STAR.innerR * Math.sin(leftVertAngle)];
    const p1 = [cx + STAR.innerR * Math.cos(rightVertAngle), cy + STAR.innerR * Math.sin(rightVertAngle)];
    const edgeLen = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
    // Offset inward by -gutter/2 so exact parallel gutter = STAR.gutter everywhere!
    const localPts = sampleJigsawEdge(edgeLen / 2 - 4, -STAR.gutter / 2);
    const worldPts = mapEdgeToWorld(localPts, p0, p1);
    allPts.push(...worldPts);
  }
  return pointsToPath(allPts);
}

export function layoutPuzzleStar(parameters, measureText, options = {}) {
  const { hub, satellites } = parameters;
  const geom = styleGeometry(options);
  const typography = styleText(options);

  const hubTitleStyle = {
    ...TYPE_SCALE.title,
    size: Math.min(18, typography.title.size + 2),
    lineSpacing: Math.min(22, typography.title.lineSpacing + 2),
  };
  const hubDescStyle = TYPE_SCALE.small;
  const satTitleStyle = {
    ...TYPE_SCALE.title,
    size: Math.min(15, typography.title.size),
    lineSpacing: Math.min(19.5, typography.title.lineSpacing),
  };
  const satDescStyle = TYPE_SCALE.small;
  const markerR = markerExtent("sm", "ring");

  // 1. Measure hub text inside the inscribed circle of the pentagon core.
  const hubMaxW = evenCeil((STAR.innerR * Math.cos(Math.PI / 5) - 18) * 1.75);
  const hubTitleBlock = wrapLines(hub.label, { style: hubTitleStyle, maxWidth: hubMaxW, wordCap: hubMaxW, measureText });
  const hubDescBlock = hub.description
    ? wrapLines(hub.description, { style: hubDescStyle, maxWidth: hubMaxW, wordCap: hubMaxW, measureText })
    : null;
  const hubTotalH = evenCeil(hubTitleBlock.height + (hubDescBlock ? 5 + hubDescBlock.height : 0));

  // 2. Measure uniform callout column width and per-pillar heights.
  let colW = CALLOUT.baseWidth;
  for (const s of satellites) {
    colW = Math.max(
      colW,
      wordFitWidth(s.label, satTitleStyle, { maxWidth: CALLOUT.baseWidth, wordCap: CALLOUT.maxWidth, measureText }),
      wordFitWidth(s.description, satDescStyle, { maxWidth: CALLOUT.baseWidth, wordCap: CALLOUT.maxWidth, measureText }),
    );
  }
  colW = evenCeil(Math.min(CALLOUT.maxWidth, colW));

  const measuredSats = satellites.map((sat, index) => {
    const titleBlock = wrapLines(sat.label, { style: satTitleStyle, maxWidth: colW, wordCap: colW, measureText });
    const descBlock = wrapLines(sat.description, { style: satDescStyle, maxWidth: colW, wordCap: colW, measureText });
    const height = evenCeil(titleBlock.height + CALLOUT.titleGap + descBlock.height);
    return { index, sat, titleBlock, descBlock, height };
  });

  // 3. Determine star center (cx, cy) and overall canvas size.
  // Right column holds satellites 0 (top), 1 (upper-right), 2 (lower-right).
  // Left column holds satellites 4 (upper-left), 3 (lower-left).
  const starHorizReach = Math.ceil(STAR.outerR * Math.sin((72 * Math.PI) / 180));
  const starTopReach = STAR.outerR;
  const starBotReach = Math.ceil(STAR.outerR * Math.cos((36 * Math.PI) / 180));

  const rowGap = CALLOUT.rowGap + geom.spacing;
  const rightStackH = measuredSats[0].height + measuredSats[1].height + measuredSats[2].height + rowGap * 2;
  const leftStackH = measuredSats[4].height + measuredSats[3].height + rowGap;

  const starTotalH = starTopReach + starBotReach;
  const bodyH = Math.max(starTotalH, rightStackH, leftStackH);
  const height = evenCeil(bodyH + CALLOUT.padY * 2);

  // Place cy so the star sits optically centered in the vertical space.
  const cy = roundCoordinate(CALLOUT.padY + (bodyH - starTotalH) / 2 + starTopReach);

  const sideGap = CALLOUT.colGap + CALLOUT.leaderGap + geom.spacing;
  const cx = evenCeil(CALLOUT.padX + colW + sideGap + starHorizReach);
  const width = evenCeil(cx + starHorizReach + sideGap + colW + CALLOUT.padX);

  // 4. Build core pentagon and 5 star-point geometries.
  const coreD = buildCorePentagonPath(cx, cy);
  const points = measuredSats.map((item, idx) => ({
    ...item,
    ...buildStarPointGeometry(cx, cy, idx),
  }));

  // 5. Place flanking callouts along crisp left/right rails, optically aligned to each star point's anchor
  //    while guaranteeing non-overlapping vertical stacks.
  const rightRailX = roundCoordinate(cx + starHorizReach + sideGap);
  const leftRailX = roundCoordinate(cx - starHorizReach - sideGap);

  // Right side: indices [0, 1, 2] top to bottom
  const rightTargets = [0, 1, 2].map((i) => ({
    idx: i,
    desiredTop: roundCoordinate(points[i].anchorPt[1] - points[i].titleBlock.style.lineSpacing * 0.5),
    h: points[i].height,
  }));
  // Pack non-overlapping top-to-bottom within [CALLOUT.padY, height - CALLOUT.padY]
  const packStack = (targets) => {
    const tops = targets.map((t) => t.desiredTop);
    for (let i = 1; i < tops.length; i++) {
      const minTop = tops[i - 1] + targets[i - 1].h + rowGap;
      if (tops[i] < minTop) tops[i] = minTop;
    }
    const lastIdx = tops.length - 1;
    const maxLastTop = height - CALLOUT.padY - targets[lastIdx].h;
    if (tops[lastIdx] > maxLastTop) {
      tops[lastIdx] = maxLastTop;
      for (let i = lastIdx - 1; i >= 0; i--) {
        const maxTop = tops[i + 1] - rowGap - targets[i].h;
        if (tops[i] > maxTop) tops[i] = maxTop;
      }
    }
    if (tops[0] < CALLOUT.padY) {
      tops[0] = CALLOUT.padY;
      for (let i = 1; i < tops.length; i++) {
        const minTop = tops[i - 1] + targets[i - 1].h + rowGap;
        if (tops[i] < minTop) tops[i] = minTop;
      }
    }
    return tops.map((y) => roundCoordinate(y));
  };

  const rightTops = packStack(rightTargets);
  const leftTargets = [4, 3].map((i) => ({
    idx: i,
    desiredTop: roundCoordinate(points[i].anchorPt[1] - points[i].titleBlock.style.lineSpacing * 0.5),
    h: points[i].height,
  }));
  const leftTops = packStack(leftTargets);

  const calloutMap = new Map();
  [0, 1, 2].forEach((idx, pos) => {
    const top = rightTops[pos];
    const p = points[idx];
    const titleMidY = roundCoordinate(top + p.titleBlock.style.lineSpacing * 0.5);
    const [ax, ay] = p.anchorPt;
    const textX = rightRailX;
    const leaderEndX = roundCoordinate(textX - 10);
    // Clean orthogonal elbow when anchor y differs noticeably from titleMidY, else straight line
    const elbowX = roundCoordinate(ax + Math.min(28, (leaderEndX - ax) * 0.42));
    const leaderPoints =
      Math.abs(ay - titleMidY) > 6
        ? [
            [roundCoordinate(ax + markerR), ay],
            [elbowX, ay],
            [elbowX, titleMidY],
            [leaderEndX, titleMidY],
          ]
        : [
            [roundCoordinate(ax + markerR), titleMidY],
            [leaderEndX, titleMidY],
          ];
    calloutMap.set(idx, {
      side: "right",
      anchor: "start",
      textX,
      titleY: top,
      descY: roundCoordinate(top + p.titleBlock.height + CALLOUT.titleGap),
      markerX: ax,
      markerY: Math.abs(ay - titleMidY) > 6 ? ay : titleMidY,
      leaderPoints,
    });
  });

  [4, 3].forEach((idx, pos) => {
    const top = leftTops[pos];
    const p = points[idx];
    const titleMidY = roundCoordinate(top + p.titleBlock.style.lineSpacing * 0.5);
    const [ax, ay] = p.anchorPt;
    const textX = leftRailX;
    const leaderEndX = roundCoordinate(textX + 10);
    const elbowX = roundCoordinate(ax - Math.min(28, (ax - leaderEndX) * 0.42));
    const leaderPoints =
      Math.abs(ay - titleMidY) > 6
        ? [
            [roundCoordinate(ax - markerR), ay],
            [elbowX, ay],
            [elbowX, titleMidY],
            [leaderEndX, titleMidY],
          ]
        : [
            [roundCoordinate(ax - markerR), titleMidY],
            [leaderEndX, titleMidY],
          ];
    calloutMap.set(idx, {
      side: "left",
      anchor: "end",
      textX,
      titleY: top,
      descY: roundCoordinate(top + p.titleBlock.height + CALLOUT.titleGap),
      markerX: ax,
      markerY: Math.abs(ay - titleMidY) > 6 ? ay : titleMidY,
      leaderPoints,
    });
  });

  const finalizedPoints = points.map((p) => ({
    ...p,
    callout: calloutMap.get(p.idx),
  }));

  const hubTitleY = roundCoordinate(cy - hubTotalH / 2);
  const hubDescY = roundCoordinate(hubTitleY + hubTitleBlock.height + 5);

  return {
    width,
    height,
    cx,
    cy,
    coreD,
    points: finalizedPoints,
    hub: {
      titleBlock: hubTitleBlock,
      descBlock: hubDescBlock,
      x: cx,
      titleY: hubTitleY,
      descY: hubDescY,
    },
  };
}

export function PuzzleStarBody({ layout, options = {} }) {
  const theme = useTheme();
  const { colors } = theme;
  const isDark = theme.mode === "dark";

  const pointColors = seriesColors(layout.points.length, {
    palette: options.palette?.length ? options.palette : colors.palette,
    theme,
  });

  const coreTop = isDark ? mixHex(colors.surface, colors.strong, 0.16) : mixHex(colors.soft, "#ffffff", 0.45);
  const coreBot = isDark ? mixHex(colors.surface, "#000000", 0.15) : mixHex(colors.soft, colors.strong, 0.08);
  const coreGradId = scopedId("puzzle-core-grad", [coreTop, coreBot, layout.cy, isDark ? 1 : 0]);
  const coreClipId = scopedId("puzzle-core-clip", [layout.cx, layout.cy]);

  return (
    <g className="hub-interlocking-puzzle-star">
      <defs>
        <linearGradient
          id={coreGradId}
          x1="0"
          y1={roundCoordinate(layout.cy - STAR.innerR)}
          x2="0"
          y2={roundCoordinate(layout.cy + STAR.innerR)}
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor={coreTop} />
          <stop offset="100%" stopColor={coreBot} />
        </linearGradient>
        <clipPath id={coreClipId}>
          <path d={layout.coreD} />
        </clipPath>

        {layout.points.map((pt, index) => {
          const color = pointColors[index];
          const lit = mixHex(color, "#ffffff", isDark ? 0.1 : 0.18);
          const shaded = mixHex(color, colors.strong, isDark ? 0.28 : 0.16);
          const gradId = scopedId("puzzle-pt-grad", [index, color, pt.gradStart[0], pt.gradEnd[0], isDark ? 1 : 0]);
          const clipId = scopedId("puzzle-pt-clip", [index, pt.tip[0], pt.tip[1]]);
          return (
            <React.Fragment key={`pt-defs-${index}`}>
              <linearGradient
                id={gradId}
                x1={pt.gradStart[0]}
                y1={pt.gradStart[1]}
                x2={pt.gradEnd[0]}
                y2={pt.gradEnd[1]}
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor={lit} />
                <stop offset="56%" stopColor={color} />
                <stop offset="100%" stopColor={shaded} />
              </linearGradient>
              <clipPath id={clipId}>
                <path d={pt.pathD} />
              </clipPath>
            </React.Fragment>
          );
        })}
      </defs>

      {/* Layer 1: Grounded elevation shadow behind entire puzzle star on light mode */}
      {!isDark ? (
        <g className="puzzle-star-shadow" transform="translate(0, 3.5)">
          <path d={layout.coreD} fill={colors.strong} fillOpacity={0.09} />
          {layout.points.map((pt) => (
            <path key={`sh-${pt.idx}`} d={pt.pathD} fill={colors.strong} fillOpacity={0.09} />
          ))}
        </g>
      ) : null}

      {/* Layer 2: Five interlocking star-point puzzle pieces */}
      <g className="puzzle-star-points">
        {layout.points.map((pt, index) => {
          const color = pointColors[index];
          const ink = textOn(color);
          const gradId = scopedId("puzzle-pt-grad", [index, color, pt.gradStart[0], pt.gradEnd[0], isDark ? 1 : 0]);
          const clipId = scopedId("puzzle-pt-clip", [index, pt.tip[0], pt.tip[1]]);

          return (
            <g key={`pt-${pt.idx}`} className="puzzle-star-point">
              <path d={pt.pathD} fill={`url(#${gradId})`} />
              <g clipPath={`url(#${clipId})`}>
                <path d={pt.facetD} fill="#ffffff" fillOpacity={isDark ? 0.06 : 0.11} />
                <path
                  d={pt.rimD}
                  fill="none"
                  stroke="#ffffff"
                  strokeOpacity={isDark ? 0.18 : 0.3}
                  strokeWidth={1.6}
                  strokeLinecap="round"
                />
              </g>
              <StableIcon
                icon={pt.sat.icon}
                x={pt.iconX}
                y={pt.iconY}
                size={STAR.iconSize}
                color={ink}
              />
            </g>
          );
        })}
      </g>

      {/* Layer 3: Central sculpted pentagon core with 5 jigsaw tabs */}
      <g className="puzzle-star-core">
        <path
          d={layout.coreD}
          fill={`url(#${coreGradId})`}
          stroke={colors.edge}
          strokeWidth={LINE_WIDTHS.hairline}
        />
        <g clipPath={`url(#${coreClipId})`}>
          <circle
            cx={layout.cx}
            cy={roundCoordinate(layout.cy - STAR.innerR * 0.45)}
            r={STAR.innerR * 0.9}
            fill="#ffffff"
            fillOpacity={isDark ? 0.05 : 0.24}
          />
        </g>
        <TextLines
          textLines={layout.hub.titleBlock}
          x={layout.hub.x}
          y={layout.hub.titleY}
          anchor="middle"
          textColor={colors.strong}
        />
        {layout.hub.descBlock ? (
          <TextLines
            textLines={layout.hub.descBlock}
            x={layout.hub.x}
            y={layout.hub.descY}
            anchor="middle"
            textColor={colors.muted}
          />
        ) : null}
      </g>

      {/* Layer 4: Leaders, ring markers, and flanking callouts */}
      <g className="puzzle-star-callouts">
        {layout.points.map((pt, index) => {
          const color = pointColors[index];
          const c = pt.callout;
          const headingColor = isDark ? mixHex(color, "#ffffff", 0.25) : mixHex(color, colors.strong, 0.22);
          return (
            <g key={`callout-${pt.idx}`} className="puzzle-star-callout">
              <Connector
                points={c.leaderPoints}
                route="orthogonal"
                color={colors.line}
                lineWidth={LINE_WIDTHS.light}
                dash="dotted"
              />
              <Marker
                x={c.markerX}
                y={c.markerY}
                size="sm"
                kind="ring"
                color={color}
                backdrop={colors.surface}
              />
              <TextLines
                textLines={pt.titleBlock}
                x={c.textX}
                y={c.titleY}
                anchor={c.anchor}
                textColor={headingColor}
              />
              <TextLines
                textLines={pt.descBlock}
                x={c.textX}
                y={c.descY}
                anchor={c.anchor}
                textColor={colors.muted}
              />
            </g>
          );
        })}
      </g>
    </g>
  );
}

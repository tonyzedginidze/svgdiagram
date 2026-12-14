import React from "react";
import {
  StableIcon,
  TYPE_SCALE,
  TextLines,
  accentShade,
  evenCeil,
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

// Central S-curve spine and diverging ribbon arrow geometry (relative to center 0,0).
const RIBBON = Object.freeze({
  spineHalfWidth: 21,
  branchNeckHalf: 17.5,
  headHalfWidth: 31,
  headLength: 42,
  headCornerRadius: 4,
  iconSize: 22,
  samples: 28,
  bridgeHalf: 42,
  spineEndX: 162,
  spineEndY: 130,
  bayPadX: 24,
  bayPadY: 18,
});

// Outer branch label typography and clearances.
const LABEL = Object.freeze({
  maxWidth: 148,
  gap: 14,
  diagGapX: 14,
  diagGapY: 10,
  bayTitleGap: 6,
  bayRuleGap: 8,
  bayRuleWidth: 28,
  bayRuleHeight: 2.5,
  padX: 18,
  padY: 16,
});

function evalCubic(p0, p1, p2, p3, t) {
  const mt = 1 - t;
  const mt2 = mt * mt;
  const t2 = t * t;
  const x = mt2 * mt * p0[0] + 3 * mt2 * t * p1[0] + 3 * mt * t2 * p2[0] + t2 * t * p3[0];
  const y = mt2 * mt * p0[1] + 3 * mt2 * t * p1[1] + 3 * mt * t2 * p2[1] + t2 * t * p3[1];
  const dx = 3 * mt2 * (p1[0] - p0[0]) + 6 * mt * t * (p2[0] - p1[0]) + 3 * t2 * (p3[0] - p2[0]);
  const dy = 3 * mt2 * (p1[1] - p0[1]) + 6 * mt * t * (p2[1] - p1[1]) + 3 * t2 * (p3[1] - p2[1]);
  const len = Math.hypot(dx, dy) || 1;
  return { x, y, tx: dx / len, ty: dy / len };
}

function rotate180(pt) {
  return [-pt[0], -pt[1]];
}

function buildArrowheadPoints(neck, dir, headHalf, headLen) {
  const [tx, ty] = dir;
  const [nx, ny] = [-ty, tx];
  const shoulderLeft = [neck[0] + nx * headHalf, neck[1] + ny * headHalf];
  const tip = [neck[0] + tx * headLen, neck[1] + ty * headLen];
  const shoulderRight = [neck[0] - nx * headHalf, neck[1] - ny * headHalf];
  const iconCenter = [neck[0] + tx * (headLen * 0.34), neck[1] + ty * (headLen * 0.34)];
  return { shoulderLeft, tip, shoulderRight, iconCenter };
}

function roundedCornerCmd(prev, corner, next, r) {
  const v1x = prev[0] - corner[0];
  const v1y = prev[1] - corner[1];
  const v2x = next[0] - corner[0];
  const v2y = next[1] - corner[1];
  const l1 = Math.hypot(v1x, v1y) || 1;
  const l2 = Math.hypot(v2x, v2y) || 1;
  const rad = Math.min(r, l1 * 0.35, l2 * 0.35);
  const pA = [roundCoordinate(corner[0] + (v1x / l1) * rad), roundCoordinate(corner[1] + (v1y / l1) * rad)];
  const pB = [roundCoordinate(corner[0] + (v2x / l2) * rad), roundCoordinate(corner[1] + (v2y / l2) * rad)];
  return `L ${pA[0]} ${pA[1]} Q ${roundCoordinate(corner[0])} ${roundCoordinate(corner[1])} ${pB[0]} ${pB[1]}`;
}

function buildTaperedArrowPath(curvePoints, neckHalf, headHalf, headLen, mirror = false) {
  const pts = mirror ? curvePoints.map(rotate180) : curvePoints;
  const [p0, p1, p2, p3] = pts;
  const left = [];
  const right = [];
  const n = RIBBON.samples;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const { x, y, tx, ty } = evalCubic(p0, p1, p2, p3, t);
    const nx = -ty;
    const ny = tx;
    const hw = neckHalf * Math.pow(t, 0.72);
    left.push([roundCoordinate(x + nx * hw), roundCoordinate(y + ny * hw)]);
    right.push([roundCoordinate(x - nx * hw), roundCoordinate(y - ny * hw)]);
  }
  const end = evalCubic(p0, p1, p2, p3, 1);
  const neck = [end.x, end.y];
  const dir = [end.tx, end.ty];
  const { shoulderLeft, tip, shoulderRight, iconCenter } = buildArrowheadPoints(neck, dir, headHalf, headLen);
  const neckLeft = left[left.length - 1];
  const neckRight = right[right.length - 1];

  const cmds = [`M ${left[0][0]} ${left[0][1]}`];
  for (let i = 1; i < left.length; i++) {
    cmds.push(`L ${left[i][0]} ${left[i][1]}`);
  }
  cmds.push(roundedCornerCmd(neckLeft, shoulderLeft, tip, RIBBON.headCornerRadius));
  cmds.push(roundedCornerCmd(shoulderLeft, tip, shoulderRight, RIBBON.headCornerRadius + 1));
  cmds.push(roundedCornerCmd(tip, shoulderRight, neckRight, RIBBON.headCornerRadius));
  cmds.push(`L ${neckRight[0]} ${neckRight[1]}`);
  for (let i = right.length - 2; i >= 0; i--) {
    cmds.push(`L ${right[i][0]} ${right[i][1]}`);
  }
  cmds.push("Z");

  const allPts = [...left, shoulderLeft, tip, shoulderRight, ...right];
  return {
    d: cmds.join(" "),
    tip: [roundCoordinate(tip[0]), roundCoordinate(tip[1])],
    dir: [dir[0], dir[1]],
    iconCenter: [roundCoordinate(iconCenter[0]), roundCoordinate(iconCenter[1])],
    tail: [roundCoordinate(p0[0]), roundCoordinate(p0[1])],
    allPts,
  };
}

function buildSCurveSpinePath(bridgeHalf, endX, endY, spineHalf, headHalf, headLen) {
  // Continuous S-curve centerline from bottom-left neck (-endX, +endY) through bridge to top-right neck (+endX, -endY).
  const nArc = 24;
  const nBridge = 8;
  const samples = [];

  // 1. Lower-left curve: from (-endX, endY) curving up-right into (-bridgeHalf, 0).
  const blP0 = [-endX, endY];
  const blP1 = [-endX, endY * 0.28];
  const blP2 = [-bridgeHalf - (endX - bridgeHalf) * 0.45, 0];
  const blP3 = [-bridgeHalf, 0];
  for (let i = 0; i < nArc; i++) {
    const t = i / nArc;
    samples.push(evalCubic(blP0, blP1, blP2, blP3, t));
  }

  // 2. Central horizontal bridge: from (-bridgeHalf, 0) to (+bridgeHalf, 0).
  for (let i = 0; i < nBridge; i++) {
    const t = i / nBridge;
    samples.push({ x: -bridgeHalf + 2 * bridgeHalf * t, y: 0, tx: 1, ty: 0 });
  }

  // 3. Upper-right curve: from (+bridgeHalf, 0) curving up-right to (+endX, -endY).
  const trP0 = [bridgeHalf, 0];
  const trP1 = [bridgeHalf + (endX - bridgeHalf) * 0.45, 0];
  const trP2 = [endX, -endY * 0.28];
  const trP3 = [endX, -endY];
  for (let i = 0; i <= nArc; i++) {
    const t = i / nArc;
    samples.push(evalCubic(trP0, trP1, trP2, trP3, t));
  }

  const left = [];
  const right = [];
  for (const s of samples) {
    const nx = -s.ty;
    const ny = s.tx;
    left.push([roundCoordinate(s.x + nx * spineHalf), roundCoordinate(s.y + ny * spineHalf)]);
    right.push([roundCoordinate(s.x - nx * spineHalf), roundCoordinate(s.y - ny * spineHalf)]);
  }

  // Top-right arrowhead (travel direction = +end tangent)
  const trEnd = samples[samples.length - 1];
  const trHead = buildArrowheadPoints([trEnd.x, trEnd.y], [trEnd.tx, trEnd.ty], headHalf, headLen);

  // Bottom-left arrowhead (travel direction = -start tangent)
  const blStart = samples[0];
  const blHead = buildArrowheadPoints([blStart.x, blStart.y], [-blStart.tx, -blStart.ty], headHalf, headLen);

  const cmds = [`M ${left[0][0]} ${left[0][1]}`];
  for (let i = 1; i < left.length; i++) {
    cmds.push(`L ${left[i][0]} ${left[i][1]}`);
  }
  // Top-right arrowhead
  cmds.push(roundedCornerCmd(left[left.length - 1], trHead.shoulderLeft, trHead.tip, RIBBON.headCornerRadius));
  cmds.push(roundedCornerCmd(trHead.shoulderLeft, trHead.tip, trHead.shoulderRight, RIBBON.headCornerRadius + 1));
  cmds.push(roundedCornerCmd(trHead.tip, trHead.shoulderRight, right[right.length - 1], RIBBON.headCornerRadius));
  cmds.push(`L ${right[right.length - 1][0]} ${right[right.length - 1][1]}`);

  // Return along right edge
  for (let i = right.length - 2; i >= 0; i--) {
    cmds.push(`L ${right[i][0]} ${right[i][1]}`);
  }

  // Bottom-left arrowhead (note: moving from right[0] -> blHead.shoulderLeft -> blHead.tip -> blHead.shoulderRight -> left[0])
  cmds.push(roundedCornerCmd(right[0], blHead.shoulderLeft, blHead.tip, RIBBON.headCornerRadius));
  cmds.push(roundedCornerCmd(blHead.shoulderLeft, blHead.tip, blHead.shoulderRight, RIBBON.headCornerRadius + 1));
  cmds.push(roundedCornerCmd(blHead.tip, blHead.shoulderRight, left[0], RIBBON.headCornerRadius));
  cmds.push("Z");

  const allPts = [
    ...left,
    trHead.shoulderLeft,
    trHead.tip,
    trHead.shoulderRight,
    ...right,
    blHead.shoulderLeft,
    blHead.tip,
    blHead.shoulderRight,
  ];

  // Centerline highlight path (quiet inner sheen along the S-curve)
  const centerLineD = samples
    .map((s, idx) => `${idx === 0 ? "M" : "L"} ${roundCoordinate(s.x)} ${roundCoordinate(s.y)}`)
    .join(" ");

  return {
    d: cmds.join(" "),
    centerLineD,
    topRight: {
      tip: [roundCoordinate(trHead.tip[0]), roundCoordinate(trHead.tip[1])],
      dir: [trEnd.tx, trEnd.ty],
      iconCenter: [roundCoordinate(trHead.iconCenter[0]), roundCoordinate(trHead.iconCenter[1])],
    },
    bottomLeft: {
      tip: [roundCoordinate(blHead.tip[0]), roundCoordinate(blHead.tip[1])],
      dir: [-blStart.tx, -blStart.ty],
      iconCenter: [roundCoordinate(blHead.iconCenter[0]), roundCoordinate(blHead.iconCenter[1])],
    },
    allPts,
  };
}

// Right-side satellite Bezier definitions (from tail tucked near spine to arrowhead neck)
// for 4 satellites (10-branch canonical), 3 satellites (8-branch), or 2 satellites (6-branch).
function rightSatelliteSpecs(satCount, bridgeHalf, spineEndX, spineEndY) {
  const dx = spineEndX - 162;
  if (satCount === 4) {
    return [
      {
        slot: "upper-diag",
        colorIndex: 1,
        points: [
          [bridgeHalf + 20, 8],
          [bridgeHalf + 88 + dx * 0.4, -8],
          [spineEndX + 42 + dx * 0.25, -46],
          [spineEndX + 82, -74],
        ],
      },
      {
        slot: "mid-horizontal",
        colorIndex: 2,
        points: [
          [bridgeHalf + 48, 17],
          [bridgeHalf + 116 + dx * 0.4, 6],
          [spineEndX + 64, 0],
          [spineEndX + 104, 0],
        ],
      },
      {
        slot: "lower-diag",
        colorIndex: 3,
        points: [
          [bridgeHalf + 42, 26],
          [bridgeHalf + 108 + dx * 0.4, 26],
          [spineEndX + 54, 48],
          [spineEndX + 82, 78],
        ],
      },
      {
        slot: "bottom-vertical",
        colorIndex: 4,
        points: [
          [bridgeHalf + 14, 29],
          [bridgeHalf + 74 + dx * 0.4, 34],
          [spineEndX - 2, 74],
          [spineEndX, spineEndY],
        ],
      },
    ];
  }
  if (satCount === 3) {
    return [
      {
        slot: "upper-diag",
        colorIndex: 1,
        points: [
          [bridgeHalf + 22, 16],
          [bridgeHalf + 94 + dx * 0.4, -2],
          [spineEndX + 52, -38],
          [spineEndX + 92, -60],
        ],
      },
      {
        slot: "lower-diag",
        colorIndex: 2,
        points: [
          [bridgeHalf + 40, 22],
          [bridgeHalf + 108 + dx * 0.4, 20],
          [spineEndX + 56, 36],
          [spineEndX + 92, 58],
        ],
      },
      {
        slot: "bottom-vertical",
        colorIndex: 3,
        points: [
          [bridgeHalf + 14, 29],
          [bridgeHalf + 74 + dx * 0.4, 34],
          [spineEndX - 2, 74],
          [spineEndX, spineEndY],
        ],
      },
    ];
  }
  // satCount === 2 (6 branches total)
  return [
    {
      slot: "mid-horizontal",
      colorIndex: 1,
      points: [
        [bridgeHalf + 34, 16],
        [bridgeHalf + 106 + dx * 0.4, 4],
        [spineEndX + 58, 0],
        [spineEndX + 100, 0],
      ],
    },
    {
      slot: "bottom-vertical",
      colorIndex: 2,
      points: [
        [bridgeHalf + 14, 29],
        [bridgeHalf + 74 + dx * 0.4, 34],
        [spineEndX - 2, 74],
        [spineEndX, spineEndY],
      ],
    },
  ];
}

function placeBranchLabel(tip, slot, isLeft, textBlock) {
  const [tx, ty] = tip;
  if (slot === "top-vertical") {
    const x = tx;
    const y = ty - LABEL.gap - textBlock.height;
    return {
      x: roundCoordinate(x),
      y: roundCoordinate(y),
      anchor: "middle",
      left: x - textBlock.width / 2,
      right: x + textBlock.width / 2,
      top: y,
      bottom: y + textBlock.height,
    };
  }
  if (slot === "bottom-vertical") {
    const x = tx;
    const y = ty + LABEL.gap;
    return {
      x: roundCoordinate(x),
      y: roundCoordinate(y),
      anchor: "middle",
      left: x - textBlock.width / 2,
      right: x + textBlock.width / 2,
      top: y,
      bottom: y + textBlock.height,
    };
  }
  if (slot === "mid-horizontal") {
    const x = isLeft ? tx - LABEL.gap : tx + LABEL.gap;
    const y = ty - textBlock.height / 2;
    return {
      x: roundCoordinate(x),
      y: roundCoordinate(y),
      anchor: isLeft ? "end" : "start",
      left: isLeft ? x - textBlock.width : x,
      right: isLeft ? x : x + textBlock.width,
      top: y,
      bottom: y + textBlock.height,
    };
  }
  if (slot === "upper-diag") {
    const x = isLeft ? tx - LABEL.diagGapX : tx + LABEL.diagGapX;
    const y = ty - LABEL.diagGapY - textBlock.height * 0.72;
    return {
      x: roundCoordinate(x),
      y: roundCoordinate(y),
      anchor: isLeft ? "end" : "start",
      left: isLeft ? x - textBlock.width : x,
      right: isLeft ? x : x + textBlock.width,
      top: y,
      bottom: y + textBlock.height,
    };
  }
  // lower-diag
  const x = isLeft ? tx - LABEL.diagGapX : tx + LABEL.diagGapX;
  const y = ty + LABEL.diagGapY - textBlock.height * 0.28;
  return {
    x: roundCoordinate(x),
    y: roundCoordinate(y),
    anchor: isLeft ? "end" : "start",
    left: isLeft ? x - textBlock.width : x,
    right: isLeft ? x : x + textBlock.width,
    top: y,
    bottom: y + textBlock.height,
  };
}

export function layoutDivergingSCurveBranches(parameters, measureText, options = {}) {
  const { groups, branches } = parameters;
  const half = branches.length / 2;
  const satCount = half - 1;
  const geom = styleGeometry(options);
  const typography = styleText(options);

  const bayTitleStyle = {
    ...TYPE_SCALE.title,
    size: Math.min(16, typography.title.size),
    lineSpacing: Math.min(21, typography.title.lineSpacing),
  };
  const bayDescStyle = TYPE_SCALE.small;
  const branchLabelStyle = TYPE_SCALE.bodyStrong;

  // 1. Measure the two central summary blocks so the S-curve bay accommodates them with generous breathing room.
  const baseBayW = 216;
  let bayWidth = baseBayW;
  for (const group of groups) {
    bayWidth = Math.max(
      bayWidth,
      wordFitWidth(group.title, bayTitleStyle, { maxWidth: baseBayW, wordCap: Infinity, measureText }),
      wordFitWidth(group.description, bayDescStyle, { maxWidth: baseBayW, wordCap: Infinity, measureText }),
    );
  }
  bayWidth = evenCeil(Math.min(264, Math.max(baseBayW, bayWidth)));

  const measuredGroups = groups.map((group) => {
    const titleBlock = wrapLines(group.title, {
      style: bayTitleStyle,
      maxWidth: bayWidth,
      wordCap: bayWidth,
      measureText,
    });
    const descBlock = wrapLines(group.description, {
      style: bayDescStyle,
      maxWidth: bayWidth,
      wordCap: bayWidth,
      measureText,
    });
    const height = evenCeil(
      titleBlock.height + LABEL.bayTitleGap + LABEL.bayRuleHeight + LABEL.bayRuleGap + descBlock.height,
    );
    return { group, titleBlock, descBlock, height };
  });

  // Derive horizontal S-curve span and vertical arrow reach from the measured bay blocks.
  const maxBayH = Math.max(measuredGroups[0].height, measuredGroups[1].height);
  const spineEndX = evenCeil(Math.max(RIBBON.spineEndX, bayWidth / 2 + RIBBON.spineHalfWidth + RIBBON.bayPadX + 16));
  const spineEndY = evenCeil(
    Math.max(RIBBON.spineEndY, RIBBON.spineHalfWidth + RIBBON.bayPadY + maxBayH + 14),
  );
  const bridgeHalf = evenCeil(Math.max(RIBBON.bridgeHalf, Math.round(spineEndX * 0.25)));

  // 2. Build central S-curve spine.
  const spine = buildSCurveSpinePath(
    bridgeHalf,
    spineEndX,
    spineEndY,
    RIBBON.spineHalfWidth,
    RIBBON.headHalfWidth,
    RIBBON.headLength,
  );

  // 3. Build satellite ribbons on right and mirrored left.
  const rightSpecs = rightSatelliteSpecs(satCount, bridgeHalf, spineEndX, spineEndY);
  const leftBranches = branches.slice(0, half);
  const rightBranches = branches.slice(half);

  // Assemble all branch items in canonical order:
  // Left side (top to bottom): left[0..satCount-1] mirror rightSpecs reversed, left[half-1] is spine bottom-left.
  // Right side (top to bottom): right[0] is spine top-right, right[1..half-1] are rightSpecs in order.
  const satRibbons = [];
  const labelItems = [];
  const iconItems = [];

  const measureBranchText = (text) => {
    const w = Math.max(
      LABEL.maxWidth,
      wordFitWidth(text, branchLabelStyle, { maxWidth: LABEL.maxWidth, wordCap: Infinity, measureText }),
    );
    return wrapLines(text, { style: branchLabelStyle, maxWidth: w, wordCap: w, measureText });
  };

  // Left satellites (top to bottom = reverse of rightSpecs, mirrored 180 deg)
  for (let i = 0; i < satCount; i++) {
    const spec = rightSpecs[satCount - 1 - i];
    const branch = leftBranches[i];
    const mirroredSlot =
      spec.slot === "bottom-vertical"
        ? "top-vertical"
        : spec.slot === "lower-diag"
          ? "upper-diag"
          : spec.slot === "upper-diag"
            ? "lower-diag"
            : "mid-horizontal";
    const geomRibbon = buildTaperedArrowPath(
      spec.points,
      RIBBON.branchNeckHalf,
      RIBBON.headHalfWidth,
      RIBBON.headLength,
      true,
    );
    satRibbons.push({
      id: `left-${i}`,
      side: "left",
      colorIndex: spec.colorIndex,
      ...geomRibbon,
    });
    const textBlock = measureBranchText(branch.label);
    const placed = placeBranchLabel(geomRibbon.tip, mirroredSlot, true, textBlock);
    labelItems.push({ id: `left-${i}`, colorIndex: spec.colorIndex, textBlock, ...placed });
    iconItems.push({ id: `left-${i}`, colorIndex: spec.colorIndex, icon: branch.icon, center: geomRibbon.iconCenter });
  }

  // Left bottom (S-curve spine bottom-left end)
  {
    const branch = leftBranches[half - 1];
    const textBlock = measureBranchText(branch.label);
    const placed = placeBranchLabel(spine.bottomLeft.tip, "bottom-vertical", true, textBlock);
    labelItems.push({ id: `left-${half - 1}`, colorIndex: 0, textBlock, ...placed });
    iconItems.push({
      id: `left-${half - 1}`,
      colorIndex: 0,
      icon: branch.icon,
      center: spine.bottomLeft.iconCenter,
    });
  }

  // Right top (S-curve spine top-right end)
  {
    const branch = rightBranches[0];
    const textBlock = measureBranchText(branch.label);
    const placed = placeBranchLabel(spine.topRight.tip, "top-vertical", false, textBlock);
    labelItems.push({ id: "right-0", colorIndex: 0, textBlock, ...placed });
    iconItems.push({ id: "right-0", colorIndex: 0, icon: branch.icon, center: spine.topRight.iconCenter });
  }

  // Right satellites (top to bottom)
  for (let i = 0; i < satCount; i++) {
    const spec = rightSpecs[i];
    const branch = rightBranches[i + 1];
    const geomRibbon = buildTaperedArrowPath(
      spec.points,
      RIBBON.branchNeckHalf,
      RIBBON.headHalfWidth,
      RIBBON.headLength,
      false,
    );
    satRibbons.push({
      id: `right-${i + 1}`,
      side: "right",
      colorIndex: spec.colorIndex,
      ...geomRibbon,
    });
    const textBlock = measureBranchText(branch.label);
    const placed = placeBranchLabel(geomRibbon.tip, spec.slot, false, textBlock);
    labelItems.push({ id: `right-${i + 1}`, colorIndex: spec.colorIndex, textBlock, ...placed });
    iconItems.push({
      id: `right-${i + 1}`,
      colorIndex: spec.colorIndex,
      icon: branch.icon,
      center: geomRibbon.iconCenter,
    });
  }

  // 4. Position the two central bay summary blocks cleanly above and below the S-bridge.
  const upperBayTop = roundCoordinate(-RIBBON.spineHalfWidth - RIBBON.bayPadY - measuredGroups[0].height);
  const lowerBayTop = roundCoordinate(RIBBON.spineHalfWidth + RIBBON.bayPadY);
  const bayPlacements = [
    { ...measuredGroups[0], cx: 0, top: upperBayTop, bottom: upperBayTop + measuredGroups[0].height },
    { ...measuredGroups[1], cx: 0, top: lowerBayTop, bottom: lowerBayTop + measuredGroups[1].height },
  ];

  // 5. Compute tight measured bounding box across all ribbons, labels, and bays.
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;

  const includePt = ([x, y]) => {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  };
  const includeBox = (left, top, right, bottom) => {
    includePt([left, top]);
    includePt([right, bottom]);
  };

  for (const pt of spine.allPts) includePt(pt);
  for (const r of satRibbons) {
    for (const pt of r.allPts) includePt(pt);
  }
  for (const lbl of labelItems) {
    includeBox(lbl.left, lbl.top, lbl.right, lbl.bottom);
  }
  for (const bay of bayPlacements) {
    includeBox(-bayWidth / 2, bay.top, bayWidth / 2, bay.bottom);
  }

  const padX = evenCeil(LABEL.padX + geom.spacing);
  const padY = evenCeil(LABEL.padY + geom.spacing);
  const originX = roundCoordinate(-minX + padX);
  const originY = roundCoordinate(-minY + padY);
  const width = evenCeil(maxX - minX + padX * 2);
  const height = evenCeil(maxY - minY + padY * 2);

  return {
    width,
    height,
    originX,
    originY,
    pairCount: half,
    spine,
    satRibbons,
    labelItems,
    iconItems,
    bayPlacements,
  };
}

export function DivergingSCurveBranchesBody({ layout, options = {} }) {
  const theme = useTheme();
  const { colors } = theme;
  const isDark = theme.mode === "dark";
  const pairColors = seriesColors(layout.pairCount, {
    palette: options.palette?.length ? options.palette : colors.palette,
    theme,
  });

  // Give the central S-curve spine a confident, slightly deeper primary tone for visual anchoring.
  const spineBase = mixHex(pairColors[0], colors.strong, isDark ? 0.08 : 0.24);
  const ribbonColors = [spineBase, ...pairColors.slice(1)];

  const spineGradId = scopedId("s-spine-grad", [spineBase, layout.width, isDark ? 1 : 0]);
  const spineLit = mixHex(spineBase, "#ffffff", isDark ? 0.14 : 0.16);
  const spineDeep = mixHex(spineBase, colors.strong, isDark ? 0.28 : 0.2);

  return (
    <g className="flow-diverging-s-curve-branches">
      <defs>
        <linearGradient
          id={spineGradId}
          x1={layout.spine.bottomLeft.tip[0]}
          y1={layout.spine.bottomLeft.tip[1]}
          x2={layout.spine.topRight.tip[0]}
          y2={layout.spine.topRight.tip[1]}
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor={spineDeep} />
          <stop offset="50%" stopColor={spineBase} />
          <stop offset="100%" stopColor={spineLit} />
        </linearGradient>

        {layout.satRibbons.map((ribbon) => {
          const base = ribbonColors[ribbon.colorIndex];
          const tailTone = mixHex(base, colors.strong, isDark ? 0.22 : 0.14);
          const tipTone = mixHex(base, "#ffffff", isDark ? 0.1 : 0.14);
          const gradId = scopedId("branch-grad", [ribbon.id, base, isDark ? 1 : 0]);
          return (
            <linearGradient
              key={gradId}
              id={gradId}
              x1={ribbon.tail[0]}
              y1={ribbon.tail[1]}
              x2={ribbon.tip[0]}
              y2={ribbon.tip[1]}
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor={tailTone} />
              <stop offset="55%" stopColor={base} />
              <stop offset="100%" stopColor={tipTone} />
            </linearGradient>
          );
        })}
      </defs>

      <g transform={`translate(${layout.originX} ${layout.originY})`}>
        {/* Layer 1: Satellite diverging tapered arrow ribbons */}
        <g className="diverging-satellites">
          {layout.satRibbons.map((ribbon) => {
            const base = ribbonColors[ribbon.colorIndex];
            const gradId = scopedId("branch-grad", [ribbon.id, base, isDark ? 1 : 0]);
            return (
              <path
                key={ribbon.id}
                d={ribbon.d}
                fill={`url(#${gradId})`}
              />
            );
          })}
        </g>

        {/* Layer 2: Continuous central S-curve spine with subtle axial sheen */}
        <g className="diverging-spine">
          <path d={layout.spine.d} fill={`url(#${spineGradId})`} />
          <path
            d={layout.spine.centerLineD}
            fill="none"
            stroke="#ffffff"
            strokeOpacity={isDark ? 0.14 : 0.18}
            strokeWidth={2}
            strokeLinecap="round"
          />
        </g>

        {/* Layer 3: Crisp icons centered inside every arrowhead */}
        <g className="diverging-icons">
          {layout.iconItems.map((item) => {
            const base = ribbonColors[item.colorIndex];
            const iconInk = textOn(base);
            return (
              <StableIcon
                key={`icon-${item.id}`}
                icon={item.icon}
                x={roundCoordinate(item.center[0] - RIBBON.iconSize / 2)}
                y={roundCoordinate(item.center[1] - RIBBON.iconSize / 2)}
                size={RIBBON.iconSize}
                color={iconInk}
              />
            );
          })}
        </g>

        {/* Layer 4: Outer labels aligned to each arrowhead */}
        <g className="diverging-labels">
          {layout.labelItems.map((item) => {
            const base = ribbonColors[item.colorIndex];
            const ink = accentShade(base, theme);
            return (
              <TextLines
                key={`label-${item.id}`}
                textLines={item.textBlock}
                x={item.x}
                y={item.y}
                anchor={item.anchor}
                textColor={ink}
              />
            );
          })}
        </g>

        {/* Layer 5: Two central summary blocks nestled in the upper and lower bays */}
        <g className="diverging-bays">
          {layout.bayPlacements.map((bay, index) => {
            const ruleY = roundCoordinate(bay.top + bay.titleBlock.height + LABEL.bayTitleGap);
            const descY = roundCoordinate(ruleY + LABEL.bayRuleHeight + LABEL.bayRuleGap);
            return (
              <g key={`bay-${index}`} className="diverging-bay">
                <TextLines
                  textLines={bay.titleBlock}
                  x={bay.cx}
                  y={bay.top}
                  anchor="middle"
                  textColor={colors.strong}
                />
                <rect
                  x={roundCoordinate(bay.cx - LABEL.bayRuleWidth / 2)}
                  y={ruleY}
                  width={LABEL.bayRuleWidth}
                  height={LABEL.bayRuleHeight}
                  rx={1.25}
                  fill={spineBase}
                  fillOpacity={0.75}
                />
                <TextLines
                  textLines={bay.descBlock}
                  x={bay.cx}
                  y={descY}
                  anchor="middle"
                  textColor={colors.body}
                />
              </g>
            );
          })}
        </g>
      </g>
    </g>
  );
}

import React from "react";
import {
  englishLabels,
  Connector,
  FONT_WEIGHTS,
  LINE_WIDTHS,
  TYPE_SCALE,
  TextLines,
  centeredBaseline,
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
  wrapEyebrow,
  wrapLines,
} from "svgdiagram-ai/kit";

// Sculpted central spine, tail fin, and rounded triangular effect head.
const SPINE = Object.freeze({
  halfH: 7.5,
  tailW: 54,
  tailHalfH: 60,
  tailTipR: 6.5,
  tailFillet: 24,
  headMinW: 158,
  headMinHalfH: 88,
  headTipR: 15,
  headCornerR: 9,
  headFillet: 28,
  headGap: 20,
  headPadL: 16,
  headPadV: 14,
});

// Rounded right-triangle category fin wedges.
const FIN = Object.freeze({
  minW: 166,
  minH: 154,
  outerR: 38,
  tipR: 8.5,
  numSize: 34,
  numPadRight: 18,
  numPadOuter: 18,
  catGap: 6,
  diagClearance: 16,
});

// Diagonal dot-anchored cause callouts and outer canvas padding.
const CAUSE = Object.freeze({
  baseWidth: 162,
  maxWidth: 190,
  titleGap: 3,
  rowGap: 14,
  outerPad: 8,
  spineClearance: 12,
  dotOuterR: 6.5,
  dotCoreR: 4.2,
  leaderLen: 12,
  leaderGap: 20,
  colGap: 22,
  tailClearance: 18,
  padX: 16,
  padY: 16,
});

function buildFinWedgePath(xLeft, xRight, ySpineEdge, yOuter, isTop) {
  const finW = xRight - xLeft;
  const finH = Math.abs(yOuter - ySpineEdge);
  const outerR = Math.min(FIN.outerR, finW * 0.34, finH * 0.34);
  const L = Math.hypot(finW, finH);
  const ux = finW / L;
  const uy = finH / L;
  const theta = Math.acos(Math.max(-1, Math.min(1, ux)));
  const d = Math.min(FIN.tipR / Math.tan(theta / 2), finW * 0.22, finH * 0.22);
  const tipR = roundCoordinate(d * Math.tan(theta / 2));

  const txHoriz = roundCoordinate(xLeft + d);
  const txDiag = roundCoordinate(xLeft + d * ux);

  if (isTop) {
    const tyDiag = roundCoordinate(yOuter + d * uy);
    const rootY = roundCoordinate(ySpineEdge + 1.5);
    return [
      `M ${txHoriz} ${roundCoordinate(yOuter)}`,
      `L ${roundCoordinate(xRight - outerR)} ${roundCoordinate(yOuter)}`,
      `A ${roundCoordinate(outerR)} ${roundCoordinate(outerR)} 0 0 1 ${roundCoordinate(xRight)} ${roundCoordinate(yOuter + outerR)}`,
      `L ${roundCoordinate(xRight)} ${rootY}`,
      `L ${roundCoordinate(xRight - 2)} ${rootY}`,
      `L ${txDiag} ${tyDiag}`,
      `A ${tipR} ${tipR} 0 0 1 ${txHoriz} ${roundCoordinate(yOuter)}`,
      "Z",
    ].join(" ");
  }

  const tyDiag = roundCoordinate(yOuter - d * uy);
  const rootY = roundCoordinate(ySpineEdge - 1.5);
  return [
    `M ${roundCoordinate(xRight)} ${rootY}`,
    `L ${roundCoordinate(xRight)} ${roundCoordinate(yOuter - outerR)}`,
    `A ${roundCoordinate(outerR)} ${roundCoordinate(outerR)} 0 0 1 ${roundCoordinate(xRight - outerR)} ${roundCoordinate(yOuter)}`,
    `L ${txHoriz} ${roundCoordinate(yOuter)}`,
    `A ${tipR} ${tipR} 0 0 1 ${txDiag} ${tyDiag}`,
    `L ${roundCoordinate(xRight - 2)} ${rootY}`,
    "Z",
  ].join(" ");
}

function buildFinHighlightArc(xLeft, xRight, ySpineEdge, yOuter, isTop) {
  const finW = xRight - xLeft;
  const finH = Math.abs(yOuter - ySpineEdge);
  const outerR = Math.min(FIN.outerR, finW * 0.34, finH * 0.34);
  const inset = 2.5;
  const r = roundCoordinate(Math.max(4, outerR - inset));
  const startX = roundCoordinate(xLeft + 26);

  if (isTop) {
    const y = roundCoordinate(yOuter + inset);
    return `M ${startX} ${y} L ${roundCoordinate(xRight - outerR)} ${y} A ${r} ${r} 0 0 1 ${roundCoordinate(xRight - inset)} ${roundCoordinate(yOuter + outerR)} L ${roundCoordinate(xRight - inset)} ${roundCoordinate(ySpineEdge - 6)}`;
  }
  const y = roundCoordinate(yOuter - inset);
  return `M ${startX} ${y} L ${roundCoordinate(xRight - outerR)} ${y} A ${r} ${r} 0 0 0 ${roundCoordinate(xRight - inset)} ${roundCoordinate(yOuter - outerR)} L ${roundCoordinate(xRight - inset)} ${roundCoordinate(ySpineEdge + 6)}`;
}

function buildFinFacetPath(xLeft, xRight, ySpineEdge, yOuter, isTop) {
  const finW = xRight - xLeft;
  const finH = Math.abs(yOuter - ySpineEdge);
  const shiftX = finW * 0.42;
  if (isTop) {
    return [
      `M ${roundCoordinate(xLeft + shiftX)} ${roundCoordinate(yOuter)}`,
      `L ${roundCoordinate(xRight)} ${roundCoordinate(yOuter)}`,
      `L ${roundCoordinate(xRight)} ${roundCoordinate(ySpineEdge + 2)}`,
      `L ${roundCoordinate(xRight - finW * 0.04)} ${roundCoordinate(ySpineEdge + 2)}`,
      "Z",
    ].join(" ");
  }
  return [
    `M ${roundCoordinate(xRight - finW * 0.04)} ${roundCoordinate(ySpineEdge - 2)}`,
    `L ${roundCoordinate(xRight)} ${roundCoordinate(ySpineEdge - 2)}`,
    `L ${roundCoordinate(xRight)} ${roundCoordinate(yOuter)}`,
    `L ${roundCoordinate(xLeft + shiftX)} ${roundCoordinate(yOuter)}`,
    "Z",
  ].join(" ");
}

function buildSpineSilhouettePath({ tailLeftX, spineY, headBaseX, headW, headHalfH }) {
  const sh = SPINE.halfH;
  const th = SPINE.tailHalfH;
  const tw = SPINE.tailW;
  const tailNeckX = tailLeftX + tw;
  const tailBarStartX = tailNeckX + SPINE.tailFillet;
  const headBarEndX = headBaseX - SPINE.headFillet;
  const headTipX = headBaseX + headW;

  const ttr = SPINE.tailTipR;
  const hcr = SPINE.headCornerR;
  const htr = SPINE.headTipR;

  // Tail top/bottom diagonal slope from (tailLeftX, spineY ± th) to (tailNeckX, spineY ± sh).
  const tailDx = tw;
  const tailDy = th - sh;
  const tailL = Math.hypot(tailDx, tailDy);
  const tUx = tailDx / tailL;
  const tUy = tailDy / tailL;
  const tailTipOffset = ttr * 1.35;

  // Head front slopes from (headBaseX, spineY ± headHalfH) to (headTipX, spineY).
  const headDx = headW;
  const headDy = headHalfH;
  const headL = Math.hypot(headDx, headDy);
  const hUx = headDx / headL;
  const hUy = headDy / headL;
  const noseOffset = htr * 1.45;
  const cornerOffset = hcr * 1.45;

  const ySpineTop = roundCoordinate(spineY - sh);
  const ySpineBot = roundCoordinate(spineY + sh);

  return [
    // Start on top edge of central spine after tail fillet
    `M ${roundCoordinate(tailBarStartX)} ${ySpineTop}`,
    // Top edge of spine to head fillet start
    `L ${roundCoordinate(headBarEndX)} ${ySpineTop}`,
    // Concave fillet curving up into head's vertical back edge
    `C ${roundCoordinate(headBaseX - 6)} ${ySpineTop} ${roundCoordinate(headBaseX)} ${roundCoordinate(spineY - sh - 6)} ${roundCoordinate(headBaseX)} ${roundCoordinate(spineY - sh - 26)}`,
    // Up to head's rounded top-left corner
    `L ${roundCoordinate(headBaseX)} ${roundCoordinate(spineY - headHalfH + cornerOffset)}`,
    `Q ${roundCoordinate(headBaseX)} ${roundCoordinate(spineY - headHalfH)} ${roundCoordinate(headBaseX + cornerOffset * hUx)} ${roundCoordinate(spineY - headHalfH + cornerOffset * hUy)}`,
    // Upper diagonal edge of fish head to rounded nose
    `L ${roundCoordinate(headTipX - noseOffset * hUx)} ${roundCoordinate(spineY - noseOffset * hUy)}`,
    `Q ${roundCoordinate(headTipX + 4)} ${roundCoordinate(spineY)} ${roundCoordinate(headTipX - noseOffset * hUx)} ${roundCoordinate(spineY + noseOffset * hUy)}`,
    // Lower diagonal edge of fish head to rounded bottom-left corner
    `L ${roundCoordinate(headBaseX + cornerOffset * hUx)} ${roundCoordinate(spineY + headHalfH - cornerOffset * hUy)}`,
    `Q ${roundCoordinate(headBaseX)} ${roundCoordinate(spineY + headHalfH)} ${roundCoordinate(headBaseX)} ${roundCoordinate(spineY + headHalfH - cornerOffset)}`,
    // Concave fillet curving back into bottom edge of central spine
    `L ${roundCoordinate(headBaseX)} ${roundCoordinate(spineY + sh + 26)}`,
    `C ${roundCoordinate(headBaseX)} ${roundCoordinate(spineY + sh + 6)} ${roundCoordinate(headBaseX - 6)} ${ySpineBot} ${roundCoordinate(headBarEndX)} ${ySpineBot}`,
    // Bottom edge of central spine back to tail fillet
    `L ${roundCoordinate(tailBarStartX)} ${ySpineBot}`,
    // Concave fillet curving down into tail's lower diagonal edge
    `C ${roundCoordinate(tailNeckX + 4)} ${ySpineBot} ${roundCoordinate(tailNeckX - 4)} ${roundCoordinate(spineY + sh + 3)} ${roundCoordinate(tailNeckX - 12 * tUx)} ${roundCoordinate(spineY + sh + 12 * tUy)}`,
    // Lower diagonal of tail to rounded bottom-left tip
    `L ${roundCoordinate(tailLeftX + tailTipOffset * tUx)} ${roundCoordinate(spineY + th - tailTipOffset * tUy)}`,
    `Q ${roundCoordinate(tailLeftX)} ${roundCoordinate(spineY + th)} ${roundCoordinate(tailLeftX)} ${roundCoordinate(spineY + th - tailTipOffset)}`,
    // Vertical left edge of tail up to rounded top-left tip
    `L ${roundCoordinate(tailLeftX)} ${roundCoordinate(spineY - th + tailTipOffset)}`,
    `Q ${roundCoordinate(tailLeftX)} ${roundCoordinate(spineY - th)} ${roundCoordinate(tailLeftX + tailTipOffset * tUx)} ${roundCoordinate(spineY - th + tailTipOffset * tUy)}`,
    // Upper diagonal of tail into concave fillet back to top spine edge
    `L ${roundCoordinate(tailNeckX - 12 * tUx)} ${roundCoordinate(spineY - sh - 12 * tUy)}`,
    `C ${roundCoordinate(tailNeckX - 4)} ${roundCoordinate(spineY - sh - 3)} ${roundCoordinate(tailNeckX + 4)} ${ySpineTop} ${roundCoordinate(tailBarStartX)} ${ySpineTop}`,
    "Z",
  ].join(" ");
}

export function layoutFinWedgeFishbone(parameters, measureText, options = {}, localize = englishLabels) {
  const { effect, categories, causes } = parameters;
  const geom = styleGeometry(options);
  const typography = styleText(options);

  const causeTitleStyle = {
    ...TYPE_SCALE.title,
    size: Math.min(14, typography.title.size),
    lineSpacing: Math.min(18.5, typography.title.lineSpacing),
  };
  const causeDescStyle = TYPE_SCALE.small;
  const catNameStyle = {
    ...TYPE_SCALE.bodyStrong,
    size: 13,
    lineSpacing: 16.5,
  };
  const effectTitleStyle = {
    ...TYPE_SCALE.title,
    size: Math.min(15, typography.title.size),
    lineSpacing: Math.min(19.5, typography.title.lineSpacing),
  };
  const effectDescStyle = TYPE_SCALE.small;
  const numStyle = { size: FIN.numSize, weight: FONT_WEIGHTS.bold, lineSpacing: FIN.numSize };

  // 1. Group causes by category in supplied order.
  const catCount = categories.length;
  const topCount = Math.ceil(catCount / 2);

  // Measure uniform cause text width.
  let causeTextW = CAUSE.baseWidth;
  for (const cause of causes) {
    causeTextW = Math.max(
      causeTextW,
      wordFitWidth(cause.label, causeTitleStyle, { maxWidth: CAUSE.baseWidth, wordCap: CAUSE.maxWidth, measureText }),
      wordFitWidth(cause.description, causeDescStyle, { maxWidth: CAUSE.baseWidth, wordCap: CAUSE.maxWidth, measureText }),
    );
  }
  causeTextW = evenCeil(Math.min(CAUSE.maxWidth, causeTextW));

  // Measure each category's number, wrapped name, and wrapped causes.
  const catRecords = categories.map((name, index) => {
    const isTop = index < topCount;
    const col = isTop ? index : index - topCount;
    const numberText = String(index + 1).padStart(2, "0");
    const numberWidth = measureText(numberText, numStyle);
    const catMaxW = Math.max(84, wordFitWidth(name, catNameStyle, { maxWidth: 102, wordCap: Infinity, measureText }));
    const catBlock = wrapLines(name, { style: catNameStyle, maxWidth: catMaxW, wordCap: catMaxW, measureText });

    const catCauses = causes
      .filter((c) => c.category === name)
      .map((c) => {
        const titleBlock = wrapLines(c.label, { style: causeTitleStyle, maxWidth: causeTextW, wordCap: causeTextW, measureText });
        const descBlock = wrapLines(c.description, { style: causeDescStyle, maxWidth: causeTextW, wordCap: causeTextW, measureText });
        const height = evenCeil(titleBlock.height + CAUSE.titleGap + descBlock.height);
        return { cause: c, titleBlock, descBlock, height };
      });

    return { index, name, isTop, col, numberText, numberWidth, catBlock, causes: catCauses };
  });

  // 2. Size uniform fin height and width so every cause stack fits vertically and every category label clears the diagonal.
  let maxTopStack = 0;
  let maxBotStack = 0;
  for (const rec of catRecords) {
    const k = rec.causes.length;
    if (k === 0) continue;
    const stackH = rec.causes.reduce((sum, c) => sum + c.height, 0)
      + (k - 1) * CAUSE.rowGap
      + CAUSE.outerPad
      + CAUSE.spineClearance;
    if (rec.isTop) maxTopStack = Math.max(maxTopStack, stackH);
    else maxBotStack = Math.max(maxBotStack, stackH);
  }

  const finH = evenCeil(Math.max(FIN.minH, maxTopStack, maxBotStack));

  // Verify category numeral + name clear the diagonal hypotenuse:
  // At distance `d` from outer edge, available width inside the right triangle is `finW * (1 - d / finH)`.
  // We need `FIN.numPadRight + labelWidth + FIN.diagClearance <= finW * (1 - d / finH)`.
  let finW = FIN.minW;
  for (const rec of catRecords) {
    const numDepth = FIN.numPadOuter + FIN.numSize * 0.88;
    const catDepth = numDepth + FIN.catGap + rec.catBlock.height;
    const numReqW = (FIN.numPadRight + rec.numberWidth + FIN.diagClearance) / Math.max(0.25, 1 - numDepth / finH);
    const catReqW = (FIN.numPadRight + rec.catBlock.width + FIN.diagClearance) / Math.max(0.25, 1 - catDepth / finH);
    finW = Math.max(finW, numReqW, catReqW);
  }
  finW = evenCeil(finW);

  // 3. Measure effect text and size the rounded triangular fish head so it holds the text cleanly.
  const effectEyebrow = wrapEyebrow(localize("EFFECT"), { maxWidth: 120, measureText });
  const effectMaxW = Math.max(
    112,
    wordFitWidth(effect.label, effectTitleStyle, { maxWidth: 118, wordCap: 152, measureText }),
    effect.description ? wordFitWidth(effect.description, effectDescStyle, { maxWidth: 118, wordCap: 152, measureText }) : 0,
  );
  const effectTitleBlock = wrapLines(effect.label, { style: effectTitleStyle, maxWidth: effectMaxW, wordCap: effectMaxW, measureText });
  const effectDescBlock = effect.description
    ? wrapLines(effect.description, { style: effectDescStyle, maxWidth: effectMaxW, wordCap: effectMaxW, measureText })
    : null;
  const effectBlockW = Math.max(effectEyebrow.width, effectTitleBlock.width, effectDescBlock ? effectDescBlock.width : 0);
  const effectBlockH = evenCeil(
    effectEyebrow.height + 4 + effectTitleBlock.height + (effectDescBlock ? 4 + effectDescBlock.height : 0),
  );

  // Inside the isosceles triangle pointing right, at x = headBaseX + headPadL + effectBlockW,
  // triangle half-height is headHalfH * (1 - (headPadL + effectBlockW) / headW).
  const headW = evenCeil(Math.max(SPINE.headMinW, (SPINE.headPadL + effectBlockW) / 0.62));
  const remainFrac = Math.max(0.32, 1 - (SPINE.headPadL + effectBlockW) / headW);
  const headHalfH = evenCeil(Math.max(SPINE.headMinHalfH, (effectBlockH / 2 + SPINE.headPadV) / remainFrac));

  // 4. Compute vertical anchor coordinates for every cause relative to spineY, and horizontal pitch between columns.
  const topReach = Math.max(SPINE.halfH + finH, headHalfH, SPINE.tailHalfH);
  const botReach = Math.max(SPINE.halfH + finH, headHalfH, SPINE.tailHalfH);
  const spineY = evenCeil(CAUSE.padY + topReach);
  const height = evenCeil(spineY + botReach + CAUSE.padY);

  // First compute each cause's relative diagonal fraction `t` (0 at outer edge, 1 at spine) and y-bounds.
  const positionedRecords = catRecords.map((rec) => {
    const ySpineEdge = rec.isTop ? spineY - SPINE.halfH : spineY + SPINE.halfH;
    const yOuter = rec.isTop ? ySpineEdge - finH : ySpineEdge + finH;
    const k = rec.causes.length;
    const placedCauses = [];

    if (k > 0) {
      const totalContentH = rec.causes.reduce((sum, c) => sum + c.height, 0) + (k - 1) * CAUSE.rowGap;
      const usableH = finH - CAUSE.outerPad - CAUSE.spineClearance;
      const extraSpace = Math.max(0, usableH - totalContentH);
      const stepGap = k > 1 ? CAUSE.rowGap + Math.min(18, extraSpace / (k + 0.5)) : 0;
      const placedTotalH = rec.causes.reduce((sum, c) => sum + c.height, 0) + (k - 1) * stepGap;

      if (rec.isTop) {
        // Stack top-to-bottom starting near yOuter + CAUSE.outerPad
        let curY = yOuter + CAUSE.outerPad + Math.max(0, (usableH - placedTotalH) * 0.35);
        for (const c of rec.causes) {
          const blockTop = roundCoordinate(curY);
          const blockBottom = roundCoordinate(curY + c.height);
          const anchorY = roundCoordinate(curY + c.titleBlock.style.lineSpacing * 0.5);
          const t = Math.max(0.06, Math.min(0.92, (anchorY - yOuter) / finH));
          const tClear = Math.max(0.02, Math.min(t, (blockTop - yOuter) / finH));
          placedCauses.push({
            ...c,
            blockTop,
            blockBottom,
            anchorY,
            t,
            tClear,
          });
          curY += c.height + stepGap;
        }
      } else {
        // Bottom fin: stack top-to-bottom from spine toward yOuter so reading order is top-to-bottom.
        let curY = ySpineEdge + CAUSE.spineClearance + Math.max(0, (usableH - placedTotalH) * 0.35);
        for (const c of rec.causes) {
          const blockTop = roundCoordinate(curY);
          const blockBottom = roundCoordinate(curY + c.height);
          const anchorY = roundCoordinate(curY + c.titleBlock.style.lineSpacing * 0.5);
          const t = Math.max(0.06, Math.min(0.92, (yOuter - anchorY) / finH));
          const tClear = Math.max(0.0, Math.min(t, (yOuter - blockBottom) / finH));
          placedCauses.push({
            ...c,
            blockTop,
            blockBottom,
            anchorY,
            t,
            tClear,
          });
          curY += c.height + stepGap;
        }
      }
    }

    return { ...rec, ySpineEdge, yOuter, causes: placedCauses };
  });

  // Compute minimum finGap so column `col >= 1` causes clear column `col - 1`'s vertical right edge.
  let minFinGap = 54 + geom.spacing * 2;
  for (const rec of positionedRecords) {
    if (rec.col === 0) continue;
    for (const c of rec.causes) {
      const maxBlockW = Math.max(c.titleBlock.width, c.descBlock.width);
      const textRightOffset = Math.min(c.t * finW - CAUSE.leaderGap, c.tClear * finW - 14);
      const reqGap = maxBlockW + CAUSE.colGap - textRightOffset;
      minFinGap = Math.max(minFinGap, reqGap);
    }
  }
  const finGap = evenCeil(minFinGap);
  const finPitch = finW + finGap;

  // Compute left offset of column 0 (`firstFinXLeft`) so:
  // 1) All column 0 causes clear the left canvas edge (`CAUSE.padX`).
  // 2) Column 0 causes that vertically overlap the tail fin (`[spineY - tailHalfH - 10, spineY + tailHalfH + 10]`)
  //    clear the tail fin's right shoulder (`tailLeftX + SPINE.tailW + CAUSE.tailClearance`).
  const tailLeftX = CAUSE.padX;
  const tailRightClearX = tailLeftX + SPINE.tailW + CAUSE.tailClearance;
  const tailBandTop = spineY - SPINE.tailHalfH - 10;
  const tailBandBot = spineY + SPINE.tailHalfH + 10;

  let firstFinXLeft = tailLeftX + SPINE.tailW + SPINE.tailFillet + 24;
  for (const rec of positionedRecords) {
    if (rec.col !== 0) continue;
    for (const c of rec.causes) {
      const maxBlockW = Math.max(c.titleBlock.width, c.descBlock.width);
      const textRightOffset = Math.min(c.t * finW - CAUSE.leaderGap, c.tClear * finW - 14);
      // Clear left canvas padding
      firstFinXLeft = Math.max(firstFinXLeft, CAUSE.padX + maxBlockW - textRightOffset);
      // Clear tail fin if vertically overlapping tail band
      if (c.blockBottom >= tailBandTop && c.blockTop <= tailBandBot) {
        firstFinXLeft = Math.max(firstFinXLeft, tailRightClearX + maxBlockW - textRightOffset);
      }
    }
  }
  firstFinXLeft = evenCeil(firstFinXLeft);

  // Finalize horizontal coordinates for every fin and cause.
  const fins = positionedRecords.map((rec) => {
    const xLeft = roundCoordinate(firstFinXLeft + rec.col * finPitch);
    const xRight = roundCoordinate(xLeft + finW);
    const finD = buildFinWedgePath(xLeft, xRight, rec.ySpineEdge, rec.yOuter, rec.isTop);
    const highlightD = buildFinHighlightArc(xLeft, xRight, rec.ySpineEdge, rec.yOuter, rec.isTop);
    const facetD = buildFinFacetPath(xLeft, xRight, rec.ySpineEdge, rec.yOuter, rec.isTop);

    const numX = roundCoordinate(xRight - FIN.numPadRight);
    const numY = rec.isTop
      ? roundCoordinate(rec.yOuter + FIN.numPadOuter + FIN.numSize * 0.78)
      : roundCoordinate(rec.yOuter - FIN.numPadOuter - FIN.numSize * 0.14);
    const catX = roundCoordinate(xRight - FIN.numPadRight);
    const catY = rec.isTop
      ? roundCoordinate(rec.yOuter + FIN.numPadOuter + FIN.numSize * 0.88 + FIN.catGap)
      : roundCoordinate(rec.yOuter - FIN.numPadOuter - FIN.numSize * 0.92 - FIN.catGap - rec.catBlock.height);

    const finalizedCauses = rec.causes.map((c) => {
      const anchorX = roundCoordinate(xLeft + c.t * finW);
      const textRightX = roundCoordinate(Math.min(anchorX - CAUSE.leaderGap, xLeft + c.tClear * finW - 14));
      const leaderX1 = roundCoordinate(anchorX - CAUSE.dotOuterR - 1);
      const leaderX2 = roundCoordinate(textRightX + 6);
      return {
        ...c,
        anchorX,
        textRightX,
        leaderX1,
        leaderX2,
        descTop: roundCoordinate(c.blockTop + c.titleBlock.height + CAUSE.titleGap),
      };
    });

    return {
      ...rec,
      xLeft,
      xRight,
      finD,
      highlightD,
      facetD,
      numX,
      numY,
      catX,
      catY,
      causes: finalizedCauses,
    };
  });

  const lastFinRightX = firstFinXLeft + (topCount - 1) * finPitch + finW;
  const headBaseX = evenCeil(lastFinRightX + SPINE.headFillet + SPINE.headGap);
  const width = evenCeil(headBaseX + headW + CAUSE.padX + 4);

  const spineD = buildSpineSilhouettePath({ tailLeftX, spineY, headBaseX, headW, headHalfH });

  const effectTextX = roundCoordinate(headBaseX + SPINE.headPadL);
  const effectTextTop = roundCoordinate(spineY - effectBlockH / 2);

  return {
    width,
    height,
    spineY,
    finW,
    finH,
    tailLeftX,
    headBaseX,
    headW,
    headHalfH,
    spineD,
    fins,
    effect: {
      eyebrow: effectEyebrow,
      titleBlock: effectTitleBlock,
      descBlock: effectDescBlock,
      x: effectTextX,
      eyebrowY: effectTextTop,
      titleY: roundCoordinate(effectTextTop + effectEyebrow.height + 4),
      descY: roundCoordinate(effectTextTop + effectEyebrow.height + 4 + effectTitleBlock.height + 4),
    },
  };
}

export function FinWedgeFishboneBody({ layout, options = {} }) {
  const theme = useTheme();
  const { colors } = theme;
  const isDark = theme.mode === "dark";

  const finColors = seriesColors(layout.fins.length, {
    palette: options.palette?.length ? options.palette : colors.palette,
    theme,
  });

  const spineBaseColor = isDark ? mixHex(colors.surface, colors.strong, 0.22) : colors.strong;
  const spineLitTop = mixHex(spineBaseColor, "#ffffff", isDark ? 0.14 : 0.16);
  const spineDeepBot = mixHex(spineBaseColor, "#000000", isDark ? 0.25 : 0.2);
  const headInk = textOn(spineBaseColor);
  const headMutedInk = mixHex(headInk, spineBaseColor, 0.28);

  const spineGradId = scopedId("fishbone-spine-grad", [spineBaseColor, layout.spineY, layout.headHalfH, isDark ? 1 : 0]);
  const spineClipId = scopedId("fishbone-spine-clip", [layout.tailLeftX, layout.headBaseX, layout.spineY]);

  return (
    <g className="fishbone-fin-wedge-causes">
      <defs>
        <linearGradient
          id={spineGradId}
          x1="0"
          y1={roundCoordinate(layout.spineY - layout.headHalfH)}
          x2="0"
          y2={roundCoordinate(layout.spineY + layout.headHalfH)}
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor={spineLitTop} />
          <stop offset="48%" stopColor={spineBaseColor} />
          <stop offset="100%" stopColor={spineDeepBot} />
        </linearGradient>
        <clipPath id={spineClipId}>
          <path d={layout.spineD} />
        </clipPath>

        {layout.fins.map((fin, index) => {
          const color = finColors[index];
          const litColor = mixHex(color, "#ffffff", isDark ? 0.08 : 0.14);
          const shadedColor = mixHex(color, colors.strong, isDark ? 0.28 : 0.16);
          const finGradId = scopedId("fin-grad", [index, color, fin.xLeft, fin.yOuter, isDark ? 1 : 0]);
          const finClipId = scopedId("fin-clip", [index, fin.xLeft, fin.yOuter, fin.ySpineEdge]);
          return (
            <React.Fragment key={`fin-defs-${fin.index}`}>
              <linearGradient
                id={finGradId}
                x1={fin.xLeft}
                y1={fin.yOuter}
                x2={fin.xRight}
                y2={fin.ySpineEdge}
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor={litColor} />
                <stop offset="52%" stopColor={color} />
                <stop offset="100%" stopColor={shadedColor} />
              </linearGradient>
              <clipPath id={finClipId}>
                <path d={fin.finD} />
              </clipPath>
            </React.Fragment>
          );
        })}
      </defs>

      {/* Layer 1: Rounded right-triangle category fin wedges (tucked cleanly behind spine edge) */}
      <g className="fishbone-fins">
        {layout.fins.map((fin, index) => {
          const color = finColors[index];
          const ink = textOn(color);
          const finGradId = scopedId("fin-grad", [index, color, fin.xLeft, fin.yOuter, isDark ? 1 : 0]);
          const finClipId = scopedId("fin-clip", [index, fin.xLeft, fin.yOuter, fin.ySpineEdge]);

          return (
            <g key={`fin-${fin.index}`} className="fishbone-fin">
              {/* Subtle grounded drop shadow behind fin on light mode */}
              {!isDark ? (
                <path
                  d={fin.finD}
                  transform={`translate(0, ${fin.isTop ? 2 : 3})`}
                  fill={colors.strong}
                  fillOpacity={0.07}
                />
              ) : null}

              {/* Sculpted gradient fin body */}
              <path d={fin.finD} fill={`url(#${finGradId})`} />

              {/* Inner dimensional bevel facet + outer edge highlight + spine-root contact shadow */}
              <g clipPath={`url(#${finClipId})`}>
                <path d={fin.facetD} fill={colors.strong} fillOpacity={isDark ? 0.14 : 0.08} />
                <path
                  d={fin.highlightD}
                  fill="none"
                  stroke="#ffffff"
                  strokeOpacity={isDark ? 0.16 : 0.26}
                  strokeWidth={1.6}
                  strokeLinecap="round"
                />
                <rect
                  x={fin.xLeft}
                  y={fin.isTop ? roundCoordinate(fin.ySpineEdge - 7) : roundCoordinate(fin.ySpineEdge - 1)}
                  width={layout.finW + 2}
                  height={9}
                  fill={colors.strong}
                  fillOpacity={0.14}
                />
              </g>

              {/* Oversized fin numeral */}
              <text
                x={fin.numX}
                y={fin.numY}
                textAnchor="end"
                fontSize={FIN.numSize}
                fontWeight={FONT_WEIGHTS.bold}
                fill={ink}
                letterSpacing="-0.5"
              >
                {fin.numberText}
              </text>

              {/* Measured category name inside the fin */}
              <TextLines
                textLines={fin.catBlock}
                x={fin.catX}
                y={fin.catY}
                anchor="end"
                textColor={ink}
              />
            </g>
          );
        })}
      </g>

      {/* Layer 2: Unified sculpted dark spine, tail fin, and rounded triangular effect head */}
      <g className="fishbone-spine">
        {!isDark ? (
          <path
            d={layout.spineD}
            transform="translate(0, 3)"
            fill={colors.strong}
            fillOpacity={0.12}
          />
        ) : null}
        <path
          d={layout.spineD}
          fill={`url(#${spineGradId})`}
          stroke={isDark ? colors.edge : "none"}
          strokeWidth={isDark ? LINE_WIDTHS.hairline : 0}
        />
        {/* Crisp upper specular ridge along spine bar */}
        <g clipPath={`url(#${spineClipId})`}>
          <line
            x1={roundCoordinate(layout.tailLeftX + SPINE.tailW)}
            y1={roundCoordinate(layout.spineY - SPINE.halfH + 1.5)}
            x2={roundCoordinate(layout.headBaseX)}
            y2={roundCoordinate(layout.spineY - SPINE.halfH + 1.5)}
            stroke="#ffffff"
            strokeOpacity={isDark ? 0.18 : 0.14}
            strokeWidth={1.5}
          />
        </g>

        {/* Effect label & optional description inside the fish head */}
        <g className="fishbone-effect">
          <TextLines
            textLines={layout.effect.eyebrow}
            x={layout.effect.x}
            y={layout.effect.eyebrowY}
            anchor="start"
            textColor={headMutedInk}
          />
          <TextLines
            textLines={layout.effect.titleBlock}
            x={layout.effect.x}
            y={layout.effect.titleY}
            anchor="start"
            textColor={headInk}
          />
          {layout.effect.descBlock ? (
            <TextLines
              textLines={layout.effect.descBlock}
              x={layout.effect.x}
              y={layout.effect.descY}
              anchor="start"
              textColor={headMutedInk}
            />
          ) : null}
        </g>
      </g>

      {/* Layer 3: Diagonal dot-anchored cause callouts */}
      <g className="fishbone-causes">
        {layout.fins.map((fin, index) => {
          const color = finColors[index];
          return fin.causes.map((c, cIdx) => (
            <g key={`cause-${fin.index}-${cIdx}`} className="fishbone-cause">
              {/* Crisp horizontal leader tick from anchor dot to right-aligned title */}
              <Connector
                x1={c.leaderX1}
                y1={c.anchorY}
                x2={c.leaderX2}
                y2={c.anchorY}
                color={colors.line}
                lineWidth={LINE_WIDTHS.light}
              />

              {/* Machined anchor pin seated directly on the fin's diagonal hypotenuse */}
              <circle
                cx={c.anchorX}
                cy={c.anchorY}
                r={CAUSE.dotOuterR}
                fill={colors.surface}
              />
              <circle
                cx={c.anchorX}
                cy={c.anchorY}
                r={CAUSE.dotCoreR}
                fill={spineBaseColor}
              />
              <circle
                cx={c.anchorX}
                cy={c.anchorY}
                r={1.5}
                fill={mixHex(color, "#ffffff", 0.35)}
              />

              {/* Right-aligned cause title and description */}
              <TextLines
                textLines={c.titleBlock}
                x={c.textRightX}
                y={c.blockTop}
                anchor="end"
                textColor={colors.strong}
              />
              <TextLines
                textLines={c.descBlock}
                x={c.textRightX}
                y={c.descTop}
                anchor="end"
                textColor={colors.muted}
              />
            </g>
          ));
        })}
      </g>
    </g>
  );
}

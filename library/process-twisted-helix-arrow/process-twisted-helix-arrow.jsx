import React from "react";
import {
  Connector,
  FONT_WEIGHTS,
  LINE_WIDTHS,
  Marker,
  StableIcon,
  TYPE_SCALE,
  TextLines,
  accentPaint,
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
  wrapLines,
} from "svgdiagram-ai/kit";

// Helical ribbon turn dimensions, 45-degree tilt, and final ascending arrowhead.
const HELIX = Object.freeze({
  radius: 54,
  pitch: 96,
  diagonalRun: 78,
  arrowShaftRun: 146,
  arrowWingOut: 22,
  arrowHeadLength: 82,
  arrowCornerRadius: 7,
  shadowWidth: 18,
  iconSize: 26,
  numberSize: 24,
  arrowNumberSize: 26,
});

// Alternating caption columns, stem connectors, and outer padding.
const CAPTION = Object.freeze({
  baseWidth: 162,
  colGap: 18,
  padX: 16,
  padY: 14,
  titleGap: 4,
  stemGap: 28,
  stemInset: 6,
});

const S = Math.SQRT1_2;

// Build a 45-degree tilted stadium from bottom center (bx, by) to top center (tx, ty) with radius r.
function buildTurnPath(bx, by, tx, ty, r) {
  const rs = r * S;
  const blX = roundCoordinate(bx - rs);
  const blY = roundCoordinate(by - rs);
  const tlX = roundCoordinate(tx - rs);
  const tlY = roundCoordinate(ty - rs);
  const trX = roundCoordinate(tx + rs);
  const trY = roundCoordinate(ty + rs);
  const brX = roundCoordinate(bx + rs);
  const brY = roundCoordinate(by + rs);
  const rr = roundCoordinate(r);
  return [
    `M ${blX} ${blY}`,
    `L ${tlX} ${tlY}`,
    `A ${rr} ${rr} 0 0 1 ${trX} ${trY}`,
    `L ${brX} ${brY}`,
    `A ${rr} ${rr} 0 0 1 ${blX} ${blY}`,
    "Z",
  ].join(" ");
}

// Build the leading outer crest highlight path (left edge + upper arc) of an intermediate turn.
function buildTurnRimPath(bx, by, tx, ty, r) {
  const ri = r - 1.5;
  const rs = ri * S;
  const blX = roundCoordinate(bx - rs);
  const blY = roundCoordinate(by - rs);
  const tlX = roundCoordinate(tx - rs);
  const tlY = roundCoordinate(ty - rs);
  const topX = roundCoordinate(tx);
  const topY = roundCoordinate(ty - ri);
  const rr = roundCoordinate(ri);
  return `M ${blX} ${blY} L ${tlX} ${tlY} A ${rr} ${rr} 0 0 1 ${topX} ${topY}`;
}

// Build the overlap cast-shadow strip cast by turn (i + 1) onto turn i along (i + 1)'s left contour.
function buildOverlapShadowPath(nextBx, nextBy, nextTx, nextTy, r, shadowW) {
  const rs = r * S;
  const swS = shadowW * S;
  // Inner edge: follows next turn's bottom-left arc and left straight edge.
  const botX = roundCoordinate(nextBx);
  const botY = roundCoordinate(nextBy + r);
  const blX = roundCoordinate(nextBx - rs);
  const blY = roundCoordinate(nextBy - rs);
  const tlX = roundCoordinate(nextTx - rs);
  const tlY = roundCoordinate(nextTy - rs);
  // Outer edge: offset outward (up-left perpendicular to 45 deg) by shadowW.
  const outTlX = roundCoordinate(tlX - swS);
  const outTlY = roundCoordinate(tlY - swS);
  const outBlX = roundCoordinate(blX - swS);
  const outBlY = roundCoordinate(blY - swS);
  const outBotX = roundCoordinate(nextBx);
  const outBotY = roundCoordinate(nextBy + r + shadowW);
  const rInner = roundCoordinate(r);
  const rOuter = roundCoordinate(r + shadowW);
  return [
    `M ${botX} ${botY}`,
    `A ${rInner} ${rInner} 0 0 1 ${blX} ${blY}`,
    `L ${tlX} ${tlY}`,
    `L ${outTlX} ${outTlY}`,
    `L ${outBlX} ${outBlY}`,
    `A ${rOuter} ${rOuter} 0 0 0 ${outBotX} ${outBotY}`,
    "Z",
  ].join(" ");
}

// Interpolate a rounded corner between pPrev -> pCorner -> pNext with radius cr.
function roundedCorner(pPrev, pCorner, pNext, cr) {
  const d1x = pPrev[0] - pCorner[0];
  const d1y = pPrev[1] - pCorner[1];
  const l1 = Math.hypot(d1x, d1y);
  const d2x = pNext[0] - pCorner[0];
  const d2y = pNext[1] - pCorner[1];
  const l2 = Math.hypot(d2x, d2y);
  const k1 = Math.min(cr, l1 * 0.4) / l1;
  const k2 = Math.min(cr, l2 * 0.4) / l2;
  return {
    inPt: [roundCoordinate(pCorner[0] + d1x * k1), roundCoordinate(pCorner[1] + d1y * k1)],
    ctrl: [roundCoordinate(pCorner[0]), roundCoordinate(pCorner[1])],
    outPt: [roundCoordinate(pCorner[0] + d2x * k2), roundCoordinate(pCorner[1] + d2y * k2)],
  };
}

// Build the final ascending arrow segment: exact R semicircular bottom cap (matching turns 0..n-2
// with C1 circular tangency on both edges) extending straight at 45 degrees into a bold rounded arrowhead.
function buildFinalArrow(bx, by, r, shaftRun, wingOut, headLen, cornerR) {
  const rs = r * S;
  const bl = [bx - rs, by - rs];
  const br = [bx + rs, by + rs];
  const shaftW = 2 * r;

  // Unit vectors: u = up-right 45 deg, v = down-right 45 deg (perpendicular to shaft).
  const ux = S;
  const uy = -S;
  const vx = S;
  const vy = S;

  const winL = [bl[0] + ux * shaftRun, bl[1] + uy * shaftRun];
  const winR = [br[0] + ux * shaftRun, br[1] + uy * shaftRun];
  const baseMid = [winL[0] + vx * (shaftW / 2), winL[1] + vy * (shaftW / 2)];

  const wingL = [winL[0] - vx * wingOut, winL[1] - vy * wingOut];
  const wingR = [winR[0] + vx * wingOut, winR[1] + vy * wingOut];
  const tip = [baseMid[0] + ux * headLen, baseMid[1] + uy * headLen];

  const cWingL = roundedCorner(winL, wingL, tip, cornerR);
  const cTip = roundedCorner(wingL, tip, wingR, cornerR);
  const cWingR = roundedCorner(tip, wingR, winR, cornerR);

  const rr = roundCoordinate(r);
  const d = [
    `M ${roundCoordinate(br[0])} ${roundCoordinate(br[1])}`,
    `A ${rr} ${rr} 0 0 1 ${roundCoordinate(bl[0])} ${roundCoordinate(bl[1])}`,
    `L ${roundCoordinate(winL[0])} ${roundCoordinate(winL[1])}`,
    `L ${cWingL.inPt[0]} ${cWingL.inPt[1]}`,
    `Q ${cWingL.ctrl[0]} ${cWingL.ctrl[1]} ${cWingL.outPt[0]} ${cWingL.outPt[1]}`,
    `L ${cTip.inPt[0]} ${cTip.inPt[1]}`,
    `Q ${cTip.ctrl[0]} ${cTip.ctrl[1]} ${cTip.outPt[0]} ${cTip.outPt[1]}`,
    `L ${cWingR.inPt[0]} ${cWingR.inPt[1]}`,
    `Q ${cWingR.ctrl[0]} ${cWingR.ctrl[1]} ${cWingR.outPt[0]} ${cWingR.outPt[1]}`,
    `L ${roundCoordinate(winR[0])} ${roundCoordinate(winR[1])}`,
    `L ${roundCoordinate(br[0])} ${roundCoordinate(br[1])}`,
    "Z",
  ].join(" ");

  const rimD = [
    `M ${roundCoordinate(bl[0] + vx * 1.5)} ${roundCoordinate(bl[1] + vy * 1.5)}`,
    `L ${roundCoordinate(winL[0] + vx * 1.5)} ${roundCoordinate(winL[1] + vy * 1.5)}`,
  ].join(" ");

  const headCenter = [
    roundCoordinate(baseMid[0] + ux * (headLen * 0.34)),
    roundCoordinate(baseMid[1] + uy * (headLen * 0.34)),
  ];

  const minY = Math.min(tip[1], wingL[1]);
  const maxX = Math.max(tip[0], wingR[0]);
  const topAnchorX = roundCoordinate((wingL[0] + tip[0]) * 0.5 + 10);
  const topAnchorY = roundCoordinate(minY);

  return {
    d,
    rimD,
    headCenter,
    minY,
    maxX,
    topAnchorX,
    topAnchorY,
    tip: [roundCoordinate(tip[0]), roundCoordinate(tip[1])],
    wingL: [roundCoordinate(wingL[0]), roundCoordinate(wingL[1])],
    wingR: [roundCoordinate(wingR[0]), roundCoordinate(wingR[1])],
  };
}

export function layoutTwistedHelixArrow(parameters, measureText, options = {}) {
  const { steps } = parameters;
  const count = steps.length;
  const geom = styleGeometry(options);
  const typography = styleText(options);

  const titleStyle = {
    ...TYPE_SCALE.title,
    size: Math.min(14.5, typography.title.size),
    lineSpacing: Math.min(19, typography.title.lineSpacing),
  };
  const descStyle = TYPE_SCALE.small;

  // 1. Measure uniform caption width; widen helix pitch proportionally only if a long word requires it.
  let colWidth = CAPTION.baseWidth;
  for (const step of steps) {
    colWidth = Math.max(
      colWidth,
      wordFitWidth(step.label, titleStyle, { maxWidth: CAPTION.baseWidth, wordCap: Infinity, measureText }),
      wordFitWidth(step.description, descStyle, { maxWidth: CAPTION.baseWidth, wordCap: Infinity, measureText }),
    );
  }
  colWidth = evenCeil(colWidth);

  const minPitch = Math.ceil((colWidth + CAPTION.colGap + geom.spacing * 2) / 2);
  const pitch = evenCeil(Math.max(HELIX.pitch, minPitch));
  const scale = pitch / HELIX.pitch;
  const radius = roundCoordinate(HELIX.radius * scale);
  const diagRun = roundCoordinate(HELIX.diagonalRun * scale);
  const diagDx = roundCoordinate(diagRun * S);
  const diagDy = roundCoordinate(diagRun * S);
  const arrowShaftRun = roundCoordinate(HELIX.arrowShaftRun * scale);
  const arrowWingOut = roundCoordinate(HELIX.arrowWingOut * scale);
  const arrowHeadLen = roundCoordinate(HELIX.arrowHeadLength * scale);

  // 2. Measure every step's caption block.
  const measured = steps.map((step, index) => {
    const isFinal = index === count - 1;
    const isAbove = isFinal || index % 2 === 1;
    const numberText = String(index + 1).padStart(2, "0");
    const titleBlock = wrapLines(step.label, { style: titleStyle, maxWidth: colWidth, wordCap: colWidth, measureText });
    const descBlock = wrapLines(step.description, { style: descStyle, maxWidth: colWidth, wordCap: colWidth, measureText });
    const captionHeight = evenCeil(titleBlock.height + CAPTION.titleGap + descBlock.height);
    return { index, step, isFinal, isAbove, numberText, titleBlock, descBlock, captionHeight };
  });

  // 3. Probe final arrow top offset relative to yBot to compute exact vertical canvas bounds.
  const probeArrow = buildFinalArrow(0, 0, radius, arrowShaftRun, arrowWingOut, arrowHeadLen, HELIX.arrowCornerRadius);
  const arrowTopAboveBot = -probeArrow.minY;
  const archTopAboveBot = diagDy + radius;

  const finalItem = measured[count - 1];
  const upperMidItems = measured.filter((m) => m.isAbove && !m.isFinal);
  const lowerItems = measured.filter((m) => !m.isAbove);

  const maxUpperMidH = upperMidItems.length ? Math.max(...upperMidItems.map((m) => m.captionHeight)) : 0;
  const maxLowerH = lowerItems.length ? Math.max(...lowerItems.map((m) => m.captionHeight)) : 0;

  const topReachForArch = archTopAboveBot + CAPTION.stemGap + maxUpperMidH;
  const topReachForArrow = arrowTopAboveBot + CAPTION.stemGap + finalItem.captionHeight;

  const yBot = evenCeil(CAPTION.padY + Math.max(topReachForArch, topReachForArrow));
  const yTop = roundCoordinate(yBot - diagDy);
  const height = evenCeil(yBot + radius + CAPTION.stemGap + maxLowerH + CAPTION.padY);

  // 4. Horizontal origin: clear both first lower caption and first turn's left semicircular cap.
  const firstBx = evenCeil(CAPTION.padX + Math.max(radius, colWidth / 2 + 6));

  // 5. Build geometry and exact caption anchors for every segment.
  const items = measured.map((item, index) => {
    const bx = roundCoordinate(firstBx + index * pitch);
    const tx = roundCoordinate(bx + diagDx);
    const ty = yTop;

    if (item.isFinal) {
      const arrow = buildFinalArrow(bx, yBot, radius, arrowShaftRun, arrowWingOut, arrowHeadLen, HELIX.arrowCornerRadius);
      const lowerMarkX = roundCoordinate(bx);
      const lowerMarkY = roundCoordinate(yBot + 8 * scale);
      const captionCx = roundCoordinate(arrow.topAnchorX);
      const captionTopY = roundCoordinate(arrow.topAnchorY - CAPTION.stemGap - item.captionHeight);
      const stemY1 = roundCoordinate(captionTopY + item.captionHeight + CAPTION.stemInset);
      const stemY2 = roundCoordinate(arrow.topAnchorY - CAPTION.stemInset);

      return {
        ...item,
        bx,
        by: yBot,
        tx,
        ty,
        pathD: arrow.d,
        rimD: arrow.rimD,
        arrow,
        lowerMark: { kind: "icon", x: lowerMarkX, y: lowerMarkY },
        upperMark: { kind: "number", x: arrow.headCenter[0], y: arrow.headCenter[1] },
        captionCx,
        captionTopY,
        stemX: captionCx,
        stemY1,
        stemY2,
      };
    }

    const pathD = buildTurnPath(bx, yBot, tx, ty, radius);
    const rimD = buildTurnRimPath(bx, yBot, tx, ty, radius);
    const nextBx = roundCoordinate(bx + pitch);
    const nextTx = roundCoordinate(nextBx + diagDx);
    const shadowD = buildOverlapShadowPath(nextBx, yBot, nextTx, ty, radius, HELIX.shadowWidth);

    const lowerMarkX = roundCoordinate(bx - 6 * scale);
    const lowerMarkY = roundCoordinate(yBot + 10 * scale);
    const upperMarkX = roundCoordinate(tx - 12 * scale);
    const upperMarkY = roundCoordinate(ty - 8 * scale);

    // Odd 1-based steps (index 0, 2, 4): number on lower lobe, icon on upper lobe, caption below.
    // Even 1-based steps (index 1, 3): icon on lower lobe, number on upper lobe, caption above.
    const lowerMark = { kind: item.isAbove ? "icon" : "number", x: lowerMarkX, y: lowerMarkY };
    const upperMark = { kind: item.isAbove ? "number" : "icon", x: upperMarkX, y: upperMarkY };

    const captionCx = item.isAbove ? upperMarkX : lowerMarkX;
    const captionTopY = item.isAbove
      ? roundCoordinate(yTop - radius - CAPTION.stemGap - item.captionHeight)
      : roundCoordinate(yBot + radius + CAPTION.stemGap);
    const stemY1 = item.isAbove
      ? roundCoordinate(captionTopY + item.captionHeight + CAPTION.stemInset)
      : roundCoordinate(yBot + radius + CAPTION.stemInset);
    const stemY2 = item.isAbove
      ? roundCoordinate(yTop - radius - CAPTION.stemInset)
      : roundCoordinate(captionTopY - CAPTION.stemInset);

    return {
      ...item,
      bx,
      by: yBot,
      tx,
      ty,
      pathD,
      rimD,
      shadowD,
      lowerMark,
      upperMark,
      captionCx,
      captionTopY,
      stemX: captionCx,
      stemY1,
      stemY2,
    };
  });

  // Ensure the final arrow caption clears the preceding upper caption horizontally when count is odd (e.g. 5 steps).
  const prevUpper = items.filter((item) => item.isAbove && !item.isFinal).at(-1);
  const lastItem = items[count - 1];
  if (prevUpper) {
    const minLastCx = prevUpper.captionCx + colWidth + CAPTION.colGap;
    if (lastItem.captionCx < minLastCx && lastItem.captionTopY + lastItem.captionHeight > prevUpper.captionTopY - 6) {
      lastItem.captionCx = roundCoordinate(minLastCx);
      lastItem.stemX = roundCoordinate(Math.min(lastItem.captionCx, lastItem.arrow.tip[0] - 8));
    }
  }

  const maxArrowX = lastItem.arrow.maxX;
  const maxCaptionRight = Math.max(...items.map((item) => item.captionCx + colWidth / 2));
  const width = evenCeil(Math.max(maxArrowX, maxCaptionRight) + CAPTION.padX);

  return {
    width,
    height,
    yBot,
    yTop,
    radius,
    colWidth,
    items,
  };
}

export function TwistedHelixArrowBody({ layout, options = {} }) {
  const theme = useTheme();
  const { colors } = theme;
  const isDark = theme.mode === "dark";
  const segColors = seriesColors(layout.items.length, {
    palette: options.palette?.length ? options.palette : colors.palette,
    theme,
  });

  return (
    <g className="process-twisted-helix-arrow">
      <defs>
        {layout.items.map((item, index) => {
          const color = segColors[index];
          const lit = mixHex(color, "#ffffff", isDark ? 0.08 : 0.22);
          const deep = mixHex(color, colors.strong, isDark ? 0.34 : 0.26);
          const gradId = scopedId("helix-grad", [index, color, item.bx, isDark ? 1 : 0]);
          const clipId = scopedId("helix-clip", [index, item.bx, item.by, layout.radius]);
          const shadowGradId = scopedId("helix-shadow", [index, color, item.bx, isDark ? 1 : 0]);
          const shadowInk = mixHex(color, colors.strong, isDark ? 0.55 : 0.48);

          // Gradient runs diagonally from lower-left (shaded curl) through bright upper-center ridge to upper-right curl.
          const gx1 = roundCoordinate(item.bx - layout.radius * 0.9);
          const gy1 = roundCoordinate(item.by + layout.radius * 0.9);
          const gx2 = roundCoordinate(item.isFinal ? item.arrow.tip[0] : item.tx + layout.radius * 0.7);
          const gy2 = roundCoordinate(item.isFinal ? item.arrow.tip[1] : item.ty - layout.radius * 0.8);

          // Cast shadow gradient runs perpendicular to 45 deg (from next turn's left edge outward up-left).
          const sx1 = roundCoordinate(item.bx + layout.radius * 0.5);
          const sy1 = roundCoordinate(item.by - layout.radius * 0.2);
          const sx2 = roundCoordinate(sx1 - HELIX.shadowWidth * S);
          const sy2 = roundCoordinate(sy1 - HELIX.shadowWidth * S);

          return (
            <React.Fragment key={`defs-${item.index}`}>
              <linearGradient
                id={gradId}
                x1={gx1}
                y1={gy1}
                x2={gx2}
                y2={gy2}
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor={deep} />
                <stop offset="32%" stopColor={color} />
                <stop offset="68%" stopColor={lit} />
                <stop offset="100%" stopColor={deep} />
              </linearGradient>
              <clipPath id={clipId}>
                <path d={item.pathD} />
              </clipPath>
              {!item.isFinal ? (
                <linearGradient
                  id={shadowGradId}
                  x1={sx1}
                  y1={sy1}
                  x2={sx2}
                  y2={sy2}
                  gradientUnits="userSpaceOnUse"
                >
                  <stop offset="0%" stopColor={shadowInk} stopOpacity={isDark ? 0.48 : 0.36} />
                  <stop offset="100%" stopColor={shadowInk} stopOpacity="0" />
                </linearGradient>
              ) : null}
            </React.Fragment>
          );
        })}
      </defs>

      {/* Layer 1: Quiet grounded contact ellipses beneath the helical bottom troughs */}
      {!isDark ? (
        <g className="helix-ground-shadows">
          {layout.items.map((item) => (
            <ellipse
              key={`ground-${item.index}`}
              cx={roundCoordinate(item.bx - 2)}
              cy={roundCoordinate(item.by + layout.radius + 5)}
              rx={roundCoordinate(layout.radius * 0.62)}
              ry={4.5}
              fill={colors.strong}
              fillOpacity={0.07}
            />
          ))}
        </g>
      ) : null}

      {/* Layer 2: Overlapping helical ribbon turns painted back-to-front (left to right) */}
      <g className="helix-ribbon-turns">
        {layout.items.map((item, index) => {
          const color = segColors[index];
          const gradId = scopedId("helix-grad", [index, color, item.bx, isDark ? 1 : 0]);
          const clipId = scopedId("helix-clip", [index, item.bx, item.by, layout.radius]);
          const shadowGradId = scopedId("helix-shadow", [index, color, item.bx, isDark ? 1 : 0]);
          const markInk = textOn(color);
          const numSize = item.isFinal ? HELIX.arrowNumberSize : HELIX.numberSize;

          const renderMark = (mark, key) => {
            if (mark.kind === "icon") {
              return (
                <StableIcon
                  key={key}
                  icon={item.step.icon}
                  x={roundCoordinate(mark.x - HELIX.iconSize / 2)}
                  y={roundCoordinate(mark.y - HELIX.iconSize / 2)}
                  size={HELIX.iconSize}
                  color={markInk}
                />
              );
            }
            return (
              <text
                key={key}
                x={mark.x}
                y={centeredBaseline(mark.y - numSize * 0.6, { size: numSize, lineSpacing: numSize * 1.2 })}
                textAnchor="middle"
                fontSize={numSize}
                fontWeight={FONT_WEIGHTS.bold}
                fill={markInk}
              >
                {item.numberText}
              </text>
            );
          };

          return (
            <g key={`turn-${item.index}`} className="helix-turn">
              <path d={item.pathD} fill={`url(#${gradId})`} />
              {!isDark ? (
                <path
                  d={item.rimD}
                  fill="none"
                  stroke="#ffffff"
                  strokeOpacity={0.28}
                  strokeWidth={1.5}
                  strokeLinecap="round"
                />
              ) : null}
              {!item.isFinal ? (
                <g clipPath={`url(#${clipId})`}>
                  <path d={item.shadowD} fill={`url(#${shadowGradId})`} />
                </g>
              ) : null}
              {renderMark(item.lowerMark, `lower-${item.index}`)}
              {renderMark(item.upperMark, `upper-${item.index}`)}
            </g>
          );
        })}
      </g>

      {/* Layer 3: Alternating captions and quiet connector stems */}
      <g className="helix-captions">
        {layout.items.map((item, index) => {
          const color = segColors[index];
          const titleInk = accentPaint(color, "outline", theme).text;
          const descY = roundCoordinate(item.captionTopY + item.titleBlock.height + CAPTION.titleGap);
          const hasStem = item.stemY2 - item.stemY1 >= 6;
          const markerY = item.isAbove ? item.stemY2 : item.stemY1;

          return (
            <g key={`caption-${item.index}`} className="helix-caption">
              {hasStem ? (
                <g>
                  <Connector
                    x1={item.stemX}
                    y1={item.stemY1}
                    x2={item.stemX}
                    y2={item.stemY2}
                    color={mixHex(color, colors.line, 0.45)}
                    lineWidth={LINE_WIDTHS.hairline}
                    dash="dotted"
                  />
                  <Marker
                    x={item.stemX}
                    y={markerY}
                    size="sm"
                    kind="ring"
                    color={color}
                    backdrop={colors.surface}
                  />
                </g>
              ) : null}
              <TextLines
                textLines={item.titleBlock}
                x={item.captionCx}
                y={item.captionTopY}
                anchor="middle"
                textColor={titleInk}
              />
              <TextLines
                textLines={item.descBlock}
                x={item.captionCx}
                y={descY}
                anchor="middle"
                textColor={colors.body}
              />
            </g>
          );
        })}
      </g>
    </g>
  );
}

import React from "react";
import {
  Badge, Surface, TYPE_SCALE, TextLines, badgeDimensions, evenCeil, mixHex, roundCoordinate, scopedId,
  seriesColors, styleText, textOn, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// Panel padding around the six-arm convergence body.
const PANEL = Object.freeze({ padding: 20 });
// Outer circular icon medallion size inside each capsule arm cap.
const BADGE_SIZE = "lg";
// Arm capsule layout: vertical inset, gap between badge and text, text width bounds, horizontal straight pad before
// the elbow, title-to-description gap, vertical gap between stacked arms, inner bend radius, and diagonal angle in deg.
const ARM = Object.freeze({
  padY: 9, badgeGap: 10, textMin: 112, textMax: 166, textEndPad: 14, textGap: 2,
  laneGap: 44, bendInnerRadius: 22, bendAngle: 62,
});
// Central 3-coil diagonal wrap knot: width and total length as shares of armHeight, center-to-center pitch as a share
// of coil width, how far behind Coil 1/3 the diagonal centerlines tuck, seam width, shadow drop and opacity, and
// cylindrical highlight/shade trims.
const KNOT = Object.freeze({
  widthRatio: 0.78, lengthRatio: 2.38, pitchRatio: 1.0, tuckRatio: 0.85, seamWidth: 2,
  shadowDx: 4, shadowDy: 4, shadowOpacity: 0.16,
  sheenWidth: 2.2, sheenInset: 0.56, sheenTint: 0.42, sheenOpacity: 0.52,
  shadeWidth: 3.5, shadeInset: 0.68, shadeTint: 0.18, shadeOpacity: 0.24,
});
// Subtle lengthwise highlight along the horizontal upper flank of each arm.
const ARM_SHEEN = Object.freeze({ inset: 0.62, width: 1.5, tint: 0.4, opacity: 0.48 });

const r = roundCoordinate;

function measureArm(arm, { titleStyle, measureText }) {
  const title = wrapLines(arm.title, { style: titleStyle, maxWidth: ARM.textMax, wordCap: Infinity, measureText });
  const description = arm.description
    ? wrapLines(arm.description, { style: TYPE_SCALE.small, maxWidth: ARM.textMax, wordCap: Infinity, measureText })
    : undefined;
  const textWidth = Math.max(title.width, description ? description.width : 0);
  const textHeight = description ? title.height + ARM.textGap + description.height : title.height;
  return { title, description, textWidth, textHeight };
}

// Analytic SVG path for a top-left bent capsule arm mirrored across centerX and/or yMid for all four outer arms.
function bentArmPath({ dx, dy, centerX, yMid, yTop, elbowX, h, bendR, theta, sideX, sideY }) {
  const sinT = Math.sin(theta), cosT = Math.cos(theta), tanT = Math.tan(theta);
  const arcCx = elbowX, arcCy = yTop + bendR;
  const rOut = bendR + h, rIn = bendR - h;
  const outBendX = arcCx + rOut * sinT, outBendY = arcCy - rOut * cosT;
  const inBendX = arcCx + rIn * sinT, inBendY = arcCy - rIn * cosT;
  const outMidX = outBendX + (yMid - outBendY) / tanT;
  const inMidX = inBendX + (yMid - inBendY) / tanT;

  const flip = sideX * sideY < 0;
  const sw = (flag) => (flip ? 1 - flag : flag);
  const pt = (x, y) => {
    const px = sideX < 0 ? x : 2 * centerX - x;
    const py = sideY < 0 ? y : 2 * yMid - y;
    return `${r(dx + px)} ${r(dy + py)}`;
  };

  return [
    `M${pt(h, yTop - h)}`,
    `L${pt(elbowX, yTop - h)}`,
    `A${r(rOut)} ${r(rOut)} 0 0 ${sw(1)} ${pt(outBendX, outBendY)}`,
    `L${pt(outMidX, yMid)}`,
    `L${pt(inMidX, yMid)}`,
    `L${pt(inBendX, inBendY)}`,
    `A${r(rIn)} ${r(rIn)} 0 0 ${sw(0)} ${pt(elbowX, yTop + h)}`,
    `L${pt(h, yTop + h)}`,
    `A${r(h)} ${r(h)} 0 0 ${sw(1)} ${pt(h, yTop - h)}`,
    "Z",
  ].join("");
}

function middleArmPath({ dx, dy, centerX, yMid, h, sideX }) {
  if (sideX < 0) {
    return [
      `M${r(dx + centerX)} ${r(dy + yMid - h)}`,
      `L${r(dx + h)} ${r(dy + yMid - h)}`,
      `A${r(h)} ${r(h)} 0 0 0 ${r(dx + h)} ${r(dy + yMid + h)}`,
      `L${r(dx + centerX)} ${r(dy + yMid + h)}`,
      "Z",
    ].join("");
  }
  const rightCapX = 2 * centerX - h;
  return [
    `M${r(dx + centerX)} ${r(dy + yMid - h)}`,
    `L${r(dx + rightCapX)} ${r(dy + yMid - h)}`,
    `A${r(h)} ${r(h)} 0 0 1 ${r(dx + rightCapX)} ${r(dy + yMid + h)}`,
    `L${r(dx + centerX)} ${r(dy + yMid + h)}`,
    "Z",
  ].join("");
}

// Analytic stadium (tilted capsule) path centered at (cx, cy), leaning along angle theta (down-right).
function coilCapsulePath(cx, cy, halfSpan, radius, theta) {
  const ux = Math.cos(theta), uy = Math.sin(theta);
  const nx = -uy, ny = ux;
  const ax = cx - halfSpan * ux, ay = cy - halfSpan * uy;
  const bx = cx + halfSpan * ux, by = cy + halfSpan * uy;
  const p1 = `${r(ax + radius * nx)} ${r(ay + radius * ny)}`;
  const p2 = `${r(bx + radius * nx)} ${r(by + radius * ny)}`;
  const p3 = `${r(bx - radius * nx)} ${r(by - radius * ny)}`;
  const p4 = `${r(ax - radius * nx)} ${r(ay - radius * ny)}`;
  return `M${p1}L${p2}A${r(radius)} ${r(radius)} 0 0 0 ${p3}L${p4}A${r(radius)} ${r(radius)} 0 0 0 ${p1}Z`;
}

// Offset line along a coil's flank for cylindrical highlight (upper-right) or shade (lower-left).
function coilTrimLine(cx, cy, halfSpan, offset, theta) {
  const ux = Math.cos(theta), uy = Math.sin(theta);
  const nx = -uy, ny = ux;
  const span = halfSpan * 0.78;
  const x1 = cx - span * ux + offset * nx, y1 = cy - span * uy + offset * ny;
  const x2 = cx + span * ux + offset * nx, y2 = cy + span * uy + offset * ny;
  return `M${r(x1)} ${r(y1)}L${r(x2)} ${r(y2)}`;
}

export function layoutBraidedKnot({ inputs, outputs }, measureText, options) {
  const style = styleText(options);
  const badge = badgeDimensions(BADGE_SIZE).badgeSize;
  const leftMeasured = inputs.map((arm) => measureArm(arm, { titleStyle: style.title, measureText }));
  const rightMeasured = outputs.map((arm) => measureArm(arm, { titleStyle: style.title, measureText }));
  const allMeasured = [...leftMeasured, ...rightMeasured];

  const sideTextWidth = Math.max(ARM.textMin, ...allMeasured.map((item) => item.textWidth));
  const maxTextHeight = Math.max(...allMeasured.map((item) => item.textHeight));
  const armHeight = evenCeil(Math.max(badge, maxTextHeight) + ARM.padY * 2);
  const h = armHeight / 2;

  const lanePitch = armHeight + ARM.laneGap;
  const yTop = h, yMid = h + lanePitch, yBot = h + lanePitch * 2;
  const laneYs = [yTop, yMid, yBot];

  const theta = (ARM.bendAngle * Math.PI) / 180;
  const bendR = h + ARM.bendInnerRadius;
  const elbowX = evenCeil(h + badge / 2 + ARM.badgeGap + sideTextWidth + ARM.textEndPad);

  const bendEndX = elbowX + bendR * Math.sin(theta);
  const bendEndY = yTop + bendR - bendR * Math.cos(theta);
  const meetX = bendEndX + (yMid - bendEndY) / Math.tan(theta);

  const coilW = evenCeil(armHeight * KNOT.widthRatio);
  const coilR = coilW / 2;
  const coilL = evenCeil(armHeight * KNOT.lengthRatio);
  const coilHalfSpan = (coilL - coilW) / 2;
  const coilPitch = evenCeil(coilW * KNOT.pitchRatio);

  const centerX = roundCoordinate(meetX + coilPitch + coilR * KNOT.tuckRatio);
  const bodyWidth = centerX * 2;
  const coilHalfY = coilHalfSpan * Math.sin(theta) + coilR;
  const top = Math.min(0, yMid - coilHalfY);
  const bottom = Math.max(yBot + h, yMid + coilHalfY + KNOT.shadowDy);

  const dx = PANEL.padding;
  const dy = PANEL.padding - top;

  const buildSide = (items, measured, sideX) => items.map((arm, row) => {
    const laneY = laneYs[row];
    const m = measured[row];
    const capCx = sideX < 0 ? dx + h : dx + bodyWidth - h;
    const textX = sideX < 0
      ? roundCoordinate(capCx + badge / 2 + ARM.badgeGap)
      : roundCoordinate(capCx - badge / 2 - ARM.badgeGap);
    const textY = roundCoordinate(dy + laneY - m.textHeight / 2);
    const path = row === 1
      ? middleArmPath({ dx, dy, centerX, yMid, h, sideX })
      : bentArmPath({ dx, dy, centerX, yMid, yTop, elbowX, h, bendR, theta, sideX, sideY: row === 0 ? -1 : 1 });
    const sheenY = roundCoordinate(dy + laneY - h * ARM_SHEEN.inset);
    const sheenStartX = sideX < 0 ? roundCoordinate(dx + h) : roundCoordinate(dx + bodyWidth - elbowX);
    const sheenEndX = sideX < 0 ? roundCoordinate(dx + elbowX) : roundCoordinate(dx + bodyWidth - h);
    return {
      key: `${sideX < 0 ? "in" : "out"}-${row}`,
      colorIndex: sideX < 0 ? row : row + 3,
      row,
      sideX,
      icon: arm.icon,
      path,
      sheen: `M${sheenStartX} ${sheenY}L${sheenEndX} ${sheenY}`,
      badge: { x: roundCoordinate(capCx - badge / 2), y: roundCoordinate(dy + laneY - badge / 2) },
      anchor: sideX < 0 ? "start" : "end",
      textX,
      title: { textLines: m.title, y: textY },
      description: m.description && { textLines: m.description, y: roundCoordinate(textY + m.title.height + ARM.textGap) },
    };
  });

  const leftArms = buildSide(inputs, leftMeasured, -1);
  const rightArms = buildSide(outputs, rightMeasured, 1);

  // Three central coils match the three incoming input tones (bottom, middle, top -> left, middle, right coil).
  const coilColorIndices = [2, 1, 0];
  const coils = [-1, 0, 1].map((slot, index) => {
    const cx = dx + centerX + slot * coilPitch;
    const cy = dy + yMid;
    const outline = coilCapsulePath(cx, cy, coilHalfSpan, coilR, theta);
    return {
      index,
      colorIndex: coilColorIndices[index],
      outline,
      shadow: coilCapsulePath(cx + KNOT.shadowDx, cy + KNOT.shadowDy, coilHalfSpan, coilR, theta),
      sheen: coilTrimLine(cx, cy, coilHalfSpan, -coilR * KNOT.sheenInset, theta),
      shade: coilTrimLine(cx, cy, coilHalfSpan, coilR * KNOT.shadeInset, theta),
      clipId: scopedId("knot-coil", [r(cx), r(cy), index]),
    };
  });

  const armsClipId = scopedId("knot-arms", [r(bodyWidth), r(armHeight), r(centerX)]);

  return {
    width: evenCeil(bodyWidth + PANEL.padding * 2),
    height: evenCeil(bottom - top + PANEL.padding * 2),
    leftArms,
    rightArms,
    coils,
    armsClipId,
  };
}

export function BraidedKnotBody({ layout, options }) {
  const theme = useTheme();
  const { colors } = theme;
  const panel = colors.soft;
  const showShadow = theme.mode !== "dark";
  const tones = seriesColors(6, { palette: options.palette || colors.palette, theme });
  const sheens = tones.map((tone) => mixHex(tone, colors.surface, ARM_SHEEN.tint));
  const coilSheens = tones.map((tone) => mixHex(tone, colors.surface, KNOT.sheenTint));
  const coilShades = tones.map((tone) => mixHex(tone, colors.strong, KNOT.shadeTint));

  const outerArms = [layout.leftArms[0], layout.leftArms[2], layout.rightArms[0], layout.rightArms[2]];
  const middleArms = [layout.leftArms[1], layout.rightArms[1]];
  const allArms = [...layout.leftArms, ...layout.rightArms];

  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={panel} border={false} finish="flat" lift={false} />

    {showShadow && <defs>
      <clipPath id={layout.armsClipId}>
        {allArms.map((arm) => <path key={arm.key} d={arm.path} />)}
      </clipPath>
      {layout.coils.map((coil) => <clipPath key={coil.index} id={coil.clipId}>
        <path d={coil.outline} />
      </clipPath>)}
    </defs>}

    {outerArms.map((arm) => <g key={arm.key}>
      <path d={arm.path} fill={tones[arm.colorIndex]} />
      <path d={arm.sheen} fill="none" stroke={sheens[arm.colorIndex]} strokeWidth={ARM_SHEEN.width} strokeOpacity={ARM_SHEEN.opacity} strokeLinecap="round" />
    </g>)}

    {middleArms.map((arm) => <g key={arm.key}>
      <path d={arm.path} fill={tones[arm.colorIndex]} />
      <path d={arm.sheen} fill="none" stroke={sheens[arm.colorIndex]} strokeWidth={ARM_SHEEN.width} strokeOpacity={ARM_SHEEN.opacity} strokeLinecap="round" />
    </g>)}

    {showShadow && <g clipPath={`url(#${layout.armsClipId})`}>
      {layout.coils.map((coil) => <path key={coil.index} d={coil.shadow} fill={colors.strong} fillOpacity={KNOT.shadowOpacity} />)}
    </g>}

    {layout.coils.map((coil) => {
      const tone = tones[coil.colorIndex];
      return <g key={coil.index}>
        <path d={coil.outline} fill={tone} stroke={panel} strokeWidth={KNOT.seamWidth} strokeLinejoin="round" />
        <path d={coil.outline} fill={tone} />
        <path d={coil.sheen} fill="none" stroke={coilSheens[coil.colorIndex]} strokeWidth={KNOT.sheenWidth} strokeOpacity={KNOT.sheenOpacity} strokeLinecap="round" />
        {showShadow && <path d={coil.shade} fill="none" stroke={coilShades[coil.colorIndex]} strokeWidth={KNOT.shadeWidth} strokeOpacity={KNOT.shadeOpacity} strokeLinecap="round" clipPath={`url(#${coil.clipId})`} />}
      </g>;
    })}

    {allArms.map((arm) => {
      const tone = tones[arm.colorIndex];
      const ink = textOn(tone);
      return <g key={arm.key}>
        <Badge icon={arm.icon} size={BADGE_SIZE} x={arm.badge.x} y={arm.badge.y} radius="full" color={tone} />
        <TextLines textLines={arm.title.textLines} x={arm.textX} y={arm.title.y} anchor={arm.anchor} textColor={ink} />
        {arm.description && <TextLines textLines={arm.description.textLines} x={arm.textX} y={arm.description.y} anchor={arm.anchor} textColor={ink} />}
      </g>;
    })}
  </g>;
}

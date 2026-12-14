import React from "react";
import {
  STATUS_TONES, Surface, TYPE_SCALE, TextLines, contrastRatio, evenCeil, measureLines, mixHex, readableInk, roundCoordinate, roundedRectPath, scopedId, styleGeometry, styleText, textOn, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// Three fixed semantic signal levels, strictly ordered top to bottom: stop/red, caution/amber, go/green.
const SIGNAL_TONES = Object.freeze([STATUS_TONES.negative, STATUS_TONES.warning, STATUS_TONES.positive]);

// Banner tone mixes toward deep slate ink so red and green take crisp white textOn ink (>= 4.5:1 across gradients)
// while amber keeps vivid warning gold with dark textOn ink.
const BANNER_INK_MIX = Object.freeze([0.22, 0, 0.4]);

// Sculpted vertical traffic-signal housing: outer chamfered metallic frame, recessed inner faceplate, top weather crown,
// corner fasteners, and a machined mounting collar with a flat floor contact shadow.
const HOUSING = Object.freeze({
  width: 116,
  radius: 28,
  bevelInset: 7,
  faceRadius: 22,
  endPad: 18,
  crownWidth: 46,
  crownHeight: 6,
  collarTopWidth: 42,
  collarBottomWidth: 32,
  collarHeight: 12,
  collarLipHeight: 4,
  shadowRx: 40,
  shadowRy: 6,
  shadowGap: 1,
  rivetInset: 19,
  rivetRadius: 2.3,
});

// Recessed circular signal lamp assembly centered on each row: socket bezel, dark well, convex glass lens with subtle
// Fresnel inner rings, specular crescent highlight, and an overhanging upper sun-hood visor casting a crescent shadow.
const LAMP = Object.freeze({
  bezelRadius: 34,
  wellRadius: 31,
  lensRadius: 27,
  fresnelOuter: 20.5,
  fresnelInner: 13.5,
  visorCrownOffset: 9.5,
  visorHingeOffset: 1.5,
});

// Alternating horizontal signal banners straddling the housing: uniform wing width and shared row height sized from
// measured text, tucked behind the housing walls so every wing emerges cleanly from the casing.
const BANNER = Object.freeze({
  tuck: 12,
  seamShadowWidth: 9,
  minHeight: 74,
  minWingWidth: 230,
  titleMaxWidth: 168,
  titleWordCap: 210,
  descMaxWidth: 240,
  descWordCap: 275,
  verticalPad: 13,
  descInnerPad: 18,
  descOuterPad: 18,
  titleInnerPad: 18,
  titleDiscGap: 14,
  descRadius: 16,
  rowGapBase: 14,
  rowGapStep: 5,
  discMinRadius: 17,
  discMaxRadius: 21,
  discHeightRatio: 0.275,
});

function arcPoint(cx, cy, radius, deg) {
  const rad = (deg * Math.PI) / 180;
  return [roundCoordinate(cx + radius * Math.cos(rad)), roundCoordinate(cy + radius * Math.sin(rad))];
}

// Smooth circular arc path between startDeg and endDeg (standard screen angles: 0 right, 90 down, 180 left, 270 up).
function circleArc(cx, cy, radius, startDeg, endDeg, sweep = 1) {
  const [x1, y1] = arcPoint(cx, cy, radius, startDeg);
  const [x2, y2] = arcPoint(cx, cy, radius, endDeg);
  const span = Math.abs(endDeg - startDeg);
  const largeArc = span > 180 ? 1 : 0;
  return `M${x1} ${y1}A${roundCoordinate(radius)} ${roundCoordinate(radius)} 0 ${largeArc} ${sweep} ${x2} ${y2}`;
}

// Crescent overhanging sun-hood visor over the upper hemisphere of a lamp socket, thickest at 12 o'clock and tapering to
// the 9 and 3 o'clock hinge points.
function visorGeometry(cy) {
  const outerR = LAMP.wellRadius + 2.5;
  const innerR = LAMP.lensRadius + 1.5;
  const leftX = roundCoordinate(-outerR);
  const rightX = roundCoordinate(outerR);
  const innerLeftX = roundCoordinate(-innerR);
  const innerRightX = roundCoordinate(innerR);
  const hingeY = roundCoordinate(cy + LAMP.visorHingeOffset);
  const outerTopY = roundCoordinate(cy - outerR - LAMP.visorCrownOffset * 0.32);
  const innerTopY = roundCoordinate(cy - innerR + LAMP.visorCrownOffset * 0.28);
  const shell = [
    `M${leftX} ${hingeY}`,
    `C${leftX} ${roundCoordinate(cy - outerR * 0.78)} ${roundCoordinate(-outerR * 0.62)} ${outerTopY} 0 ${outerTopY}`,
    `C${roundCoordinate(outerR * 0.62)} ${outerTopY} ${rightX} ${roundCoordinate(cy - outerR * 0.78)} ${rightX} ${hingeY}`,
    `L${innerRightX} ${hingeY}`,
    `C${innerRightX} ${roundCoordinate(cy - innerR * 0.56)} ${roundCoordinate(innerR * 0.54)} ${innerTopY} 0 ${innerTopY}`,
    `C${roundCoordinate(-innerR * 0.54)} ${innerTopY} ${innerLeftX} ${roundCoordinate(cy - innerR * 0.56)} ${innerLeftX} ${hingeY}`,
    "Z",
  ].join("");
  const crownRim = [
    `M${roundCoordinate(-outerR * 0.86)} ${roundCoordinate(cy - outerR * 0.44)}`,
    `C${roundCoordinate(-outerR * 0.56)} ${roundCoordinate(outerTopY + 1.2)} ${roundCoordinate(outerR * 0.56)} ${roundCoordinate(outerTopY + 1.2)} ${roundCoordinate(outerR * 0.86)} ${roundCoordinate(cy - outerR * 0.44)}`,
  ].join("");
  // Upper shadow crescent cast by the visor onto the lens (clipped inside the lens circle).
  const shadowR = LAMP.lensRadius + 2;
  const shadowSideY = roundCoordinate(cy - 6);
  const shadowCtrlY = roundCoordinate(cy - LAMP.lensRadius - 3);
  const shadow = [
    `M${roundCoordinate(-shadowR)} ${roundCoordinate(cy - shadowR)}`,
    `H${roundCoordinate(shadowR)}`,
    `V${shadowSideY}`,
    `Q0 ${shadowCtrlY} ${roundCoordinate(-shadowR)} ${shadowSideY}`,
    "Z",
  ].join("");
  // Tapered upper-left specular highlight crescent catching light on the convex glass below the visor shadow.
  const specOuterR = LAMP.lensRadius - 3.6;
  const specInnerR = LAMP.lensRadius - 8;
  const [s1x, s1y] = arcPoint(0, cy, specOuterR, 184);
  const [s2x, s2y] = arcPoint(0, cy, specOuterR, 232);
  const [s3x, s3y] = arcPoint(0, cy, specInnerR, 226);
  const [s4x, s4y] = arcPoint(0, cy, specInnerR, 190);
  const specular = [
    `M${s1x} ${s1y}`,
    `A${roundCoordinate(specOuterR)} ${roundCoordinate(specOuterR)} 0 0 1 ${s2x} ${s2y}`,
    `Q${roundCoordinate((s2x + s3x) / 2 + 1)} ${roundCoordinate((s2y + s3y) / 2 + 0.8)} ${s3x} ${s3y}`,
    `A${roundCoordinate(specInnerR)} ${roundCoordinate(specInnerR)} 0 0 0 ${s4x} ${s4y}`,
    `Q${roundCoordinate((s4x + s1x) / 2 - 0.8)} ${roundCoordinate((s4y + s1y) / 2 + 1)} ${s1x} ${s1y}`,
    "Z",
  ].join("");
  const [glintX, glintY] = arcPoint(0, cy, LAMP.lensRadius - 5.8, 245);
  return { shell, crownRim, shadow, specular, glint: { cx: glintX, cy: glintY, r: 1.7 } };
}

export function layoutTrafficLight({ levels }, measureText, options = {}) {
  const { padding, spacing, textScale } = styleGeometry(options);
  const style = styleText(options);
  const titleStyle = style.title;
  const descStyle = TYPE_SCALE.body;

  const titleMaxWidth = Math.round(BANNER.titleMaxWidth * Math.max(1, textScale));
  const titleWordCap = Math.round(BANNER.titleWordCap * Math.max(1, textScale));
  const descWordCap = Math.round(BANNER.descWordCap * Math.max(1, textScale));
  const verticalPad = BANNER.verticalPad + spacing * 2;
  const rowGap = BANNER.rowGapBase + spacing * BANNER.rowGapStep;

  const measured = levels.map((level, index) => {
    const title = wrapLines(level.title, { style: titleStyle, maxWidth: titleMaxWidth, wordCap: titleWordCap, measureText });
    const description = wrapLines(level.description, { style: descStyle, maxWidth: BANNER.descMaxWidth, wordCap: descWordCap, measureText });
    const numeral = measureLines([String(index + 1)], { style: titleStyle, measureText });
    return { title, description, numeral };
  });

  const maxTitleHeight = Math.max(...measured.map((entry) => entry.title.height));
  const maxDescHeight = Math.max(...measured.map((entry) => entry.description.height));
  const rowHeight = evenCeil(Math.max(BANNER.minHeight, maxTitleHeight + verticalPad * 2, maxDescHeight + verticalPad * 2));
  const pillRadius = roundCoordinate(rowHeight / 2);
  const discRadius = roundCoordinate(Math.min(BANNER.discMaxRadius, Math.max(BANNER.discMinRadius, rowHeight * BANNER.discHeightRatio)));

  const maxTitleWidth = Math.ceil(Math.max(...measured.map((entry) => entry.title.width)));
  const maxDescWidth = Math.ceil(Math.max(...measured.map((entry) => entry.description.width)));
  const discInset = roundCoordinate(rowHeight / 2);
  const titleWingNeed = discInset + discRadius + BANNER.titleDiscGap + maxTitleWidth + BANNER.titleInnerPad;
  const descWingNeed = BANNER.descInnerPad + maxDescWidth + BANNER.descOuterPad;
  const wingWidth = evenCeil(Math.max(BANNER.minWingWidth, titleWingNeed, descWingNeed));

  const halfHousing = HOUSING.width / 2;
  const pitch = rowHeight + rowGap;
  const lampYs = levels.map((_, index) => roundCoordinate(index * pitch));

  const housingTop = roundCoordinate(lampYs[0] - rowHeight / 2 - HOUSING.endPad);
  const housingBottom = roundCoordinate(lampYs[lampYs.length - 1] + rowHeight / 2 + HOUSING.endPad);
  const housingHeight = roundCoordinate(housingBottom - housingTop);

  const housing = {
    x: roundCoordinate(-halfHousing),
    y: housingTop,
    width: HOUSING.width,
    height: housingHeight,
    radius: HOUSING.radius,
    face: {
      x: roundCoordinate(-halfHousing + HOUSING.bevelInset),
      y: roundCoordinate(housingTop + HOUSING.bevelInset),
      width: roundCoordinate(HOUSING.width - HOUSING.bevelInset * 2),
      height: roundCoordinate(housingHeight - HOUSING.bevelInset * 2),
      radius: HOUSING.faceRadius,
    },
    crown: {
      path: [
        `M${roundCoordinate(-HOUSING.crownWidth / 2)} ${housingTop}`,
        `Q${roundCoordinate(-HOUSING.crownWidth / 2 + 4)} ${roundCoordinate(housingTop - HOUSING.crownHeight)} ${roundCoordinate(-HOUSING.crownWidth / 2 + 12)} ${roundCoordinate(housingTop - HOUSING.crownHeight)}`,
        `H${roundCoordinate(HOUSING.crownWidth / 2 - 12)}`,
        `Q${roundCoordinate(HOUSING.crownWidth / 2 - 4)} ${roundCoordinate(housingTop - HOUSING.crownHeight)} ${roundCoordinate(HOUSING.crownWidth / 2)} ${housingTop}`,
        "Z",
      ].join(""),
      topY: roundCoordinate(housingTop - HOUSING.crownHeight),
    },
    collar: {
      topY: housingBottom,
      lipPath: roundedRectPath({
        x: roundCoordinate(-HOUSING.collarTopWidth / 2 - 4),
        y: roundCoordinate(housingBottom - 1),
        width: roundCoordinate(HOUSING.collarTopWidth + 8),
        height: HOUSING.collarLipHeight + 1,
        radius: [0, 0, 3, 3],
      }),
      neckPath: [
        `M${roundCoordinate(-HOUSING.collarTopWidth / 2)} ${roundCoordinate(housingBottom + HOUSING.collarLipHeight)}`,
        `H${roundCoordinate(HOUSING.collarTopWidth / 2)}`,
        `L${roundCoordinate(HOUSING.collarBottomWidth / 2)} ${roundCoordinate(housingBottom + HOUSING.collarHeight)}`,
        `H${roundCoordinate(-HOUSING.collarBottomWidth / 2)}`,
        "Z",
      ].join(""),
      grooveY: roundCoordinate(housingBottom + HOUSING.collarLipHeight + (HOUSING.collarHeight - HOUSING.collarLipHeight) * 0.52),
      grooveHalf: roundCoordinate((HOUSING.collarTopWidth + HOUSING.collarBottomWidth) / 4 - 2),
      bottomY: roundCoordinate(housingBottom + HOUSING.collarHeight),
    },
    shadow: {
      cx: 0,
      cy: roundCoordinate(housingBottom + HOUSING.collarHeight + HOUSING.shadowGap),
      rx: HOUSING.shadowRx,
      ry: HOUSING.shadowRy,
    },
    rivets: [
      [roundCoordinate(-halfHousing + HOUSING.rivetInset), roundCoordinate(housingTop + HOUSING.rivetInset)],
      [roundCoordinate(halfHousing - HOUSING.rivetInset), roundCoordinate(housingTop + HOUSING.rivetInset)],
      [roundCoordinate(-halfHousing + HOUSING.rivetInset), roundCoordinate(housingBottom - HOUSING.rivetInset)],
      [roundCoordinate(halfHousing - HOUSING.rivetInset), roundCoordinate(housingBottom - HOUSING.rivetInset)],
    ],
  };

  const rows = measured.map(({ title, description, numeral }, index) => {
    const cy = lampYs[index];
    const top = roundCoordinate(cy - rowHeight / 2);
    const titleSide = index % 2 === 0 ? -1 : 1;
    const descSide = -titleSide;
    const wingFullWidth = wingWidth + BANNER.tuck;

    const titleBox = {
      x: roundCoordinate(titleSide < 0 ? -halfHousing - wingWidth : halfHousing - BANNER.tuck),
      y: top,
      width: wingFullWidth,
      height: rowHeight,
      radius: titleSide < 0 ? [pillRadius, 0, 0, pillRadius] : [0, pillRadius, pillRadius, 0],
    };
    const titlePath = roundedRectPath(titleBox);
    const titleHighlightY = roundCoordinate(top + 1.5);
    const titleHighlightX1 = roundCoordinate(titleSide < 0 ? titleBox.x + pillRadius : halfHousing);
    const titleHighlightX2 = roundCoordinate(titleSide < 0 ? -halfHousing : titleBox.x + titleBox.width - pillRadius);

    const discCx = roundCoordinate(titleSide < 0 ? titleBox.x + discInset : titleBox.x + titleBox.width - discInset);
    const titleSpanStart = titleSide < 0 ? discCx + discRadius + BANNER.titleDiscGap : halfHousing + BANNER.titleInnerPad;
    const titleSpanEnd = titleSide < 0 ? -halfHousing - BANNER.titleInnerPad : discCx - discRadius - BANNER.titleDiscGap;
    const titleCenterX = roundCoordinate((titleSpanStart + titleSpanEnd) / 2);

    const descBox = {
      x: roundCoordinate(descSide < 0 ? -halfHousing - wingWidth : halfHousing - BANNER.tuck),
      y: top,
      width: wingFullWidth,
      height: rowHeight,
      radius: descSide < 0 ? [BANNER.descRadius, 0, 0, BANNER.descRadius] : [0, BANNER.descRadius, BANNER.descRadius, 0],
    };
    const descTextX = roundCoordinate(descSide < 0 ? descBox.x + BANNER.descOuterPad : halfHousing + BANNER.descInnerPad);

    const seamShadow = (side) => ({
      x: roundCoordinate(side < 0 ? -halfHousing - BANNER.seamShadowWidth : halfHousing),
      y: top,
      width: BANNER.seamShadowWidth,
      height: rowHeight,
    });

    return {
      index,
      cy,
      top,
      titleSide,
      descSide,
      title,
      description,
      numeral,
      titleBox,
      titlePath,
      titleHighlight: { x1: titleHighlightX1, x2: titleHighlightX2, y: titleHighlightY },
      titleText: { x: titleCenterX, y: roundCoordinate(cy - title.height / 2) },
      disc: { cx: discCx, cy, r: discRadius, numeralY: roundCoordinate(cy - numeral.height / 2) },
      descBox,
      descText: { x: descTextX, y: roundCoordinate(cy - description.height / 2) },
      titleSeam: seamShadow(titleSide),
      descSeam: seamShadow(descSide),
      visor: visorGeometry(cy),
      fresnelOuterArc: circleArc(0, cy, LAMP.fresnelOuter, 25, 155, 1),
      fresnelInnerArc: circleArc(0, cy, LAMP.fresnelInner, 35, 145, 1),
      lowerBounceArc: circleArc(0, cy, LAMP.lensRadius - 3.2, 42, 138, 1),
      bezelCatchArc: circleArc(0, cy, LAMP.bezelRadius - 0.8, 32, 148, 1),
    };
  });

  const outerHalfWidth = halfHousing + wingWidth;
  const topBound = housing.crown.topY - 1;
  const bottomBound = housing.shadow.cy + housing.shadow.ry + 1;

  return {
    width: evenCeil(outerHalfWidth * 2 + padding * 2),
    height: evenCeil(bottomBound - topBound + padding * 2),
    shiftX: roundCoordinate(padding + outerHalfWidth),
    shiftY: roundCoordinate(padding - topBound),
    housing,
    rows,
  };
}

export function TrafficLightBody({ layout }) {
  const theme = useTheme();
  const { colors } = theme;
  const dark = theme.mode === "dark";
  const ink = dark ? colors.surface : colors.strong;
  const light = dark ? colors.strong : colors.surface;
  const deepInk = mixHex(ink, colors.contrast, dark ? 0 : 0.45);
  const { housing, rows } = layout;

  const shellTop = dark ? mixHex(colors.surface, colors.strong, 0.16) : mixHex(colors.muted, ink, 0.34);
  const shellMid = dark ? mixHex(colors.surface, colors.strong, 0.12) : mixHex(colors.muted, ink, 0.58);
  const shellBot = dark ? mixHex(colors.surface, colors.strong, 0.08) : mixHex(colors.muted, ink, 0.76);
  const shellStroke = dark ? colors.rule : mixHex(ink, colors.contrast, 0.3);

  const faceTop = dark ? mixHex(colors.soft, colors.surface, 0.32) : mixHex(ink, colors.muted, 0.12);
  const faceBot = dark ? mixHex(colors.soft, colors.surface, 0.2) : mixHex(ink, colors.contrast, 0.32);
  const faceStroke = dark ? colors.edge : mixHex(ink, colors.contrast, 0.5);

  const wellFill = dark ? mixHex(colors.soft, colors.surface, 0.15) : mixHex(ink, colors.contrast, 0.62);
  const bezelFill = dark ? mixHex(colors.surface, colors.strong, 0.06) : mixHex(ink, colors.muted, 0.22);
  const visorTop = dark ? mixHex(colors.surface, colors.strong, 0.24) : mixHex(colors.muted, ink, 0.22);
  const visorBot = dark ? mixHex(colors.surface, colors.strong, 0.14) : mixHex(ink, colors.contrast, 0.35);

  const shellGradId = scopedId("tl-shell", [shellTop, shellMid, shellBot]);
  const faceGradId = scopedId("tl-face", [faceTop, faceBot]);
  const collarGradId = scopedId("tl-collar", [shellTop, shellBot]);
  const visorGradId = scopedId("tl-visor", [visorTop, visorBot]);
  const seamLeftId = scopedId("tl-seam-l", [ink]);
  const seamRightId = scopedId("tl-seam-r", [ink]);

  const rowPaints = rows.map((row) => {
    const lampTone = SIGNAL_TONES[row.index];
    const bannerBase = BANNER_INK_MIX[row.index] > 0 ? mixHex(lampTone, ink, BANNER_INK_MIX[row.index]) : lampTone;
    const titleInk = textOn(bannerBase);
    const isLightTitle = contrastRatio(titleInk, ink) > contrastRatio(titleInk, light);
    const bannerTop = mixHex(bannerBase, light, isLightTitle ? 0.04 : 0.12);
    const bannerBot = mixHex(bannerBase, ink, 0.12);
    const bannerBorder = dark ? mixHex(bannerBase, light, 0.22) : mixHex(bannerBase, ink, 0.24);
    const discFill = isLightTitle ? mixHex(bannerBase, light, 0.84) : mixHex(bannerBase, ink, 0.72);
    const discInk = isLightTitle
      ? readableInk(bannerBase, ink, discFill, 5)
      : readableInk(mixHex(bannerBase, light, 0.55), light, discFill, 5);
    const lensHi = mixHex(lampTone, light, 0.44);
    const lensEdge = mixHex(lampTone, ink, 0.36);

    return {
      lampTone,
      bannerBase,
      bannerTop,
      bannerBot,
      bannerBorder,
      titleInk,
      discFill,
      discInk,
      lensHi,
      lensEdge,
      bannerGradId: scopedId("tl-banner", [row.index, bannerTop, bannerBase, bannerBot]),
      lensGradId: scopedId("tl-lens", [row.index, lensHi, lampTone, lensEdge]),
      lensClipId: scopedId("tl-clip", [row.index, row.cy, LAMP.lensRadius]),
    };
  });

  const outerBevelPath = roundedRectPath({
    x: roundCoordinate(housing.x + 1.5),
    y: roundCoordinate(housing.y + 1.5),
    width: roundCoordinate(housing.width - 3),
    height: roundCoordinate(housing.height - 3),
    radius: housing.radius - 1.5,
  });

  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} radius={0} />
    <g transform={`translate(${layout.shiftX} ${layout.shiftY})`}>
      <defs>
        {!dark && <>
          <linearGradient id={shellGradId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor={shellTop} />
            <stop offset="0.52" stopColor={shellMid} />
            <stop offset="1" stopColor={shellBot} />
          </linearGradient>
          <linearGradient id={faceGradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={faceTop} />
            <stop offset="1" stopColor={faceBot} />
          </linearGradient>
          <linearGradient id={collarGradId} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor={shellBot} />
            <stop offset="0.35" stopColor={shellTop} />
            <stop offset="0.7" stopColor={shellMid} />
            <stop offset="1" stopColor={shellBot} />
          </linearGradient>
          <linearGradient id={visorGradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={visorTop} />
            <stop offset="1" stopColor={visorBot} />
          </linearGradient>
          <linearGradient id={seamLeftId} x1="1" y1="0" x2="0" y2="0">
            <stop offset="0" stopColor={deepInk} stopOpacity={0.22} />
            <stop offset="1" stopColor={deepInk} stopOpacity={0} />
          </linearGradient>
          <linearGradient id={seamRightId} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor={deepInk} stopOpacity={0.22} />
            <stop offset="1" stopColor={deepInk} stopOpacity={0} />
          </linearGradient>
        </>}
        {rows.map((row) => {
          const paint = rowPaints[row.index];
          return <React.Fragment key={row.index}>
            <clipPath id={paint.lensClipId}>
              <circle cx={0} cy={row.cy} r={LAMP.lensRadius} />
            </clipPath>
            {!dark && <>
              <linearGradient id={paint.bannerGradId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor={paint.bannerTop} />
                <stop offset="0.48" stopColor={paint.bannerBase} />
                <stop offset="1" stopColor={paint.bannerBot} />
              </linearGradient>
              <radialGradient id={paint.lensGradId} cx="0.38" cy="0.34" r="0.7" fx="0.34" fy="0.3">
                <stop offset="0" stopColor={paint.lensHi} />
                <stop offset="0.52" stopColor={paint.lampTone} />
                <stop offset="1" stopColor={paint.lensEdge} />
              </radialGradient>
            </>}
          </React.Fragment>;
        })}
      </defs>

      {/* Banners paint beneath the traffic-signal housing so each wing emerges crisply from behind the casing. */}
      {rows.map((row) => {
        const paint = rowPaints[row.index];
        return <g key={row.index}>
          <Surface
            x={row.descBox.x}
            y={row.descBox.y}
            width={row.descBox.width}
            height={row.descBox.height}
            radius={row.descBox.radius}
            fill={colors.surface}
            border={colors.edge}
            borderWidth={1}
            finish="flat"
            lift={false}
          />
          {!dark && (
            <rect
              x={row.descSeam.x}
              y={row.descSeam.y + 0.5}
              width={row.descSeam.width}
              height={row.descSeam.height - 1}
              fill={`url(#${row.descSide < 0 ? seamLeftId : seamRightId})`}
            />
          )}
          <TextLines textLines={row.description} x={row.descText.x} y={row.descText.y} anchor="start" textColor={colors.body} />

          <path
            d={row.titlePath}
            fill={dark ? paint.bannerBase : `url(#${paint.bannerGradId})`}
            stroke={paint.bannerBorder}
            strokeWidth={1}
          />
          {!dark && (
            <line
              x1={row.titleHighlight.x1}
              y1={row.titleHighlight.y}
              x2={row.titleHighlight.x2}
              y2={row.titleHighlight.y}
              stroke={light}
              strokeOpacity={0.22}
              strokeWidth={1}
            />
          )}
          {!dark && (
            <rect
              x={row.titleSeam.x}
              y={row.titleSeam.y + 0.5}
              width={row.titleSeam.width}
              height={row.titleSeam.height - 1}
              fill={`url(#${row.titleSide < 0 ? seamLeftId : seamRightId})`}
            />
          )}

          <circle cx={row.disc.cx} cy={row.disc.cy} r={row.disc.r + 2} fill="none" stroke={paint.titleInk} strokeOpacity={0.16} strokeWidth={1} />
          <circle cx={row.disc.cx} cy={row.disc.cy} r={row.disc.r} fill={paint.discFill} />
          <TextLines textLines={row.numeral} x={row.disc.cx} y={row.disc.numeralY} anchor="middle" textColor={paint.discInk} />
          <TextLines textLines={row.title} x={row.titleText.x} y={row.titleText.y} anchor="middle" textColor={paint.titleInk} />
        </g>;
      })}

      {/* Flat floor contact shadow beneath the mounting collar (dropped on Dark). */}
      {!dark && <g>
        <ellipse cx={housing.shadow.cx} cy={housing.shadow.cy} rx={housing.shadow.rx} ry={housing.shadow.ry} fill={deepInk} fillOpacity={0.14} />
        <ellipse cx={housing.shadow.cx} cy={housing.shadow.cy} rx={roundCoordinate(housing.shadow.rx * 0.62)} ry={roundCoordinate(housing.shadow.ry * 0.6)} fill={deepInk} fillOpacity={0.18} />
      </g>}

      {/* Mounting collar and low-profile weather crown. */}
      <path d={housing.collar.neckPath} fill={dark ? shellBot : `url(#${collarGradId})`} stroke={shellStroke} strokeWidth={1} strokeLinejoin="round" />
      <line
        x1={-housing.collar.grooveHalf}
        y1={housing.collar.grooveY}
        x2={housing.collar.grooveHalf}
        y2={housing.collar.grooveY}
        stroke={dark ? colors.edge : light}
        strokeOpacity={dark ? 0.6 : 0.25}
        strokeWidth={1}
      />
      <path d={housing.collar.lipPath} fill={dark ? shellMid : `url(#${collarGradId})`} stroke={shellStroke} strokeWidth={1} />
      <path d={housing.crown.path} fill={dark ? shellMid : `url(#${shellGradId})`} stroke={shellStroke} strokeWidth={1} strokeLinejoin="round" />

      {/* Chamfered outer housing shell and recessed inner faceplate. */}
      <rect
        x={housing.x}
        y={housing.y}
        width={housing.width}
        height={housing.height}
        rx={housing.radius}
        fill={dark ? shellMid : `url(#${shellGradId})`}
        stroke={shellStroke}
        strokeWidth={1.2}
      />
      {!dark && <path d={outerBevelPath} fill="none" stroke={light} strokeOpacity={0.22} strokeWidth={1} />}
      <rect
        x={housing.face.x}
        y={housing.face.y}
        width={housing.face.width}
        height={housing.face.height}
        rx={housing.face.radius}
        fill={dark ? faceTop : `url(#${faceGradId})`}
        stroke={faceStroke}
        strokeWidth={1}
      />

      {/* Precision corner fasteners in the bezel corners. */}
      {housing.rivets.map(([rx, ry], at) => <g key={at}>
        <circle cx={rx} cy={ry} r={HOUSING.rivetRadius} fill={dark ? colors.edge : shellBot} stroke={shellStroke} strokeWidth={0.75} />
        {!dark && <circle cx={roundCoordinate(rx - 0.6)} cy={roundCoordinate(ry - 0.6)} r={0.8} fill={light} fillOpacity={0.45} />}
      </g>)}

      {/* Three deeply recessed optical lamp wells with convex Fresnel lenses and curved sun-hood visors. */}
      {rows.map((row) => {
        const paint = rowPaints[row.index];
        return <g key={row.index}>
          <circle cx={0} cy={row.cy} r={LAMP.bezelRadius} fill={bezelFill} stroke={shellStroke} strokeWidth={1} />
          {!dark && <path d={row.bezelCatchArc} fill="none" stroke={light} strokeOpacity={0.22} strokeWidth={1.1} strokeLinecap="round" />}
          <circle cx={0} cy={row.cy} r={LAMP.wellRadius} fill={wellFill} />

          <g clipPath={`url(#${paint.lensClipId})`}>
            <circle cx={0} cy={row.cy} r={LAMP.lensRadius} fill={dark ? paint.lampTone : `url(#${paint.lensGradId})`} />
            <path d={row.fresnelOuterArc} fill="none" stroke={light} strokeOpacity={dark ? 0.14 : 0.22} strokeWidth={1} strokeLinecap="round" />
            <path d={row.fresnelInnerArc} fill="none" stroke={light} strokeOpacity={dark ? 0.12 : 0.18} strokeWidth={0.9} strokeLinecap="round" />
            <path d={row.lowerBounceArc} fill="none" stroke={light} strokeOpacity={dark ? 0.18 : 0.3} strokeWidth={1.4} strokeLinecap="round" />
            <path d={row.visor.shadow} fill={deepInk} fillOpacity={dark ? 0.3 : 0.36} />
            <path d={row.visor.specular} fill={light} fillOpacity={dark ? 0.38 : 0.72} />
            <circle cx={row.visor.glint.cx} cy={row.visor.glint.cy} r={row.visor.glint.r} fill={light} fillOpacity={dark ? 0.32 : 0.64} />
          </g>
          <circle cx={0} cy={row.cy} r={LAMP.lensRadius} fill="none" stroke={paint.lensEdge} strokeOpacity={dark ? 0.55 : 0.7} strokeWidth={1.1} />

          <path d={row.visor.shell} fill={dark ? visorTop : `url(#${visorGradId})`} stroke={shellStroke} strokeWidth={0.9} strokeLinejoin="round" />
          <path d={row.visor.crownRim} fill="none" stroke={light} strokeOpacity={dark ? 0.24 : 0.34} strokeWidth={1.1} strokeLinecap="round" />
        </g>;
      })}
    </g>
  </g>;
}

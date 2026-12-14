import React from "react";
import {
  Connector,
  Marker,
  SOLID_FACE_RADIUS,
  SolidShadow,
  Surface,
  TYPE_SCALE,
  TextFitError,
  TextLines,
  accentShade,
  contrastRatio,
  evenCeil,
  itemColors,
  markerExtent,
  mixHex,
  rampColors,
  roundCoordinate,
  roundedPolygonPath,
  scopedId,
  styleGeometry,
  styleText,
  textOn,
  useTheme,
  wordFitWidth,
  wrapLines,
} from "svgdiagram-ai/kit";

// Central chevron slab geometry: upward-looking 3D ridge where each slab joins a mid-lit left front face and a
// brighter right front face at x = 0 over a deep shaded diamond underside visible between stacked tiers.
const SLAB = Object.freeze({
  minHalfWidth: 164,
  maxHalfWidth: 216,
  riseRatio: 0.145,
  minHeight: 54,
  gap: 12,
  facePadX: 16,
  facePadY: 12,
  numGap: 12,
  spineRimOpacity: 0.55,
  shadowDrop: 10,
  shadowSpreadX: 10,
  shadowSpreadY: 4,
});

// Alternating left (odd) and right (even) callout columns flanking the central slab stack.
const CALLOUT = Object.freeze({
  minTextWidth: 184,
  maxTextWidth: 232,
  wordCap: 270,
  titleGap: 4,
  verticalGap: 18,
  leaderLength: 34,
  leaderTextGap: 12,
  markerGap: 8,
  markerSize: "sm",
  markerKind: "ring",
});

// Progressive single-accent ramp from top layer (lighter) to bottom foundation (full accent).
const RAMP_FAINTEST = 0.42;

const numberText = (index) => String(index + 1).padStart(2, "0");

function wrapCallout(layer, index, textStyle, measureText) {
  const heading = `${numberText(index)} · ${layer.title}`;
  const maxWidth = Math.max(
    CALLOUT.maxTextWidth,
    wordFitWidth(heading, textStyle.title, { maxWidth: CALLOUT.maxTextWidth, wordCap: CALLOUT.wordCap, measureText }),
    layer.description
      ? wordFitWidth(layer.description, TYPE_SCALE.small, { maxWidth: CALLOUT.maxTextWidth, wordCap: CALLOUT.wordCap, measureText })
      : 0,
  );
  const title = wrapLines(heading, { style: textStyle.title, maxWidth, wordCap: CALLOUT.wordCap, measureText });
  const description = layer.description
    ? wrapLines(layer.description, { style: TYPE_SCALE.small, maxWidth, wordCap: CALLOUT.wordCap, measureText })
    : null;
  const width = Math.max(title.width, description ? description.width : 0);
  const height = title.height + (description ? CALLOUT.titleGap + description.height : 0);
  const firstLineCenter = title.style.lineSpacing / 2;
  return { title, description, width, height, firstLineCenter };
}

function measureFaceLine(text, style, maxWidth, fieldName, measureText) {
  const measured = wrapLines(text, { style, maxWidth, measureText });
  if (measured.lines.length > 1 || measured.width > maxWidth) {
    throw new TextFitError(`${fieldName} ("${text}") is too wide to fit on its 3D slab face; shorten it`);
  }
  return measured;
}

export function layoutChevronSlabStack({ layers }, measureText, options) {
  const geometry = styleGeometry(options);
  const { padding, gap: styleGap } = geometry;
  const textStyle = styleText(options);
  const hasValues = layers.some((layer) => layer.value !== undefined);

  const calloutBlocks = layers.map((layer, index) => wrapCallout(layer, index, textStyle, measureText));
  const maxCalloutHeight = Math.max(...calloutBlocks.map((block) => block.height));

  // Measure single-line face captions so the chevron slabs size cleanly from actual text widths in every bundled font.
  const numberStyle = hasValues ? TYPE_SCALE.bodyStrong : TYPE_SCALE.title;
  const faceLabelStyle = TYPE_SCALE.bodyStrong;
  const faceValueStyle = TYPE_SCALE.bodyStrong;
  const maxFaceTextSpan = SLAB.maxHalfWidth - SLAB.facePadX * 2;

  const faceItems = layers.map((layer, index) => {
    const num = measureFaceLine(numberText(index), numberStyle, maxFaceTextSpan, `layers[${index}] index`, measureText);
    const label = measureFaceLine(layer.label, faceLabelStyle, maxFaceTextSpan, `layers[${index}].label`, measureText);
    const value = layer.value !== undefined
      ? measureFaceLine(layer.value, faceValueStyle, maxFaceTextSpan, `layers[${index}].value`, measureText)
      : null;
    const leftNeeded = hasValues
      ? SLAB.facePadX * 2 + num.width + SLAB.numGap + label.width
      : SLAB.facePadX * 2 + num.width;
    const rightNeeded = hasValues
      ? SLAB.facePadX * 2 + value.width
      : SLAB.facePadX * 2 + label.width;
    if (leftNeeded > SLAB.maxHalfWidth) {
      throw new TextFitError(`layers[${index}].label ("${layer.label}") does not fit beside its index on the left slab face; shorten it`);
    }
    if (rightNeeded > SLAB.maxHalfWidth) {
      const target = hasValues ? `layers[${index}].value ("${layer.value}")` : `layers[${index}].label ("${layer.label}")`;
      throw new TextFitError(`${target} does not fit on the right slab face; shorten it`);
    }
    return { num, label, value, leftNeeded, rightNeeded };
  });

  const halfWidth = evenCeil(Math.max(
    SLAB.minHalfWidth,
    ...faceItems.map((item) => Math.max(item.leftNeeded, item.rightNeeded)),
  ));
  const rise = evenCeil(halfWidth * SLAB.riseRatio);
  const slope = roundCoordinate(rise / halfWidth);

  const maxFaceTextHeight = Math.max(
    ...faceItems.map((item) => Math.max(item.num.height, item.label.height, item.value ? item.value.height : 0)),
  );
  // Ensure consecutive callouts on the same side (spaced by 2 * pitch) always clear each other vertically.
  const minPitchForCallouts = Math.ceil((maxCalloutHeight + CALLOUT.verticalGap) / 2);
  const slabHeight = evenCeil(Math.max(
    SLAB.minHeight,
    maxFaceTextHeight + SLAB.facePadY * 2,
    minPitchForCallouts - SLAB.gap,
  ));
  const pitch = slabHeight + SLAB.gap;

  const markerRadius = markerExtent(CALLOUT.markerSize, CALLOUT.markerKind);
  const leaderLength = CALLOUT.leaderLength + Math.max(0, styleGap - 18);

  // Measure left and right column widths independently from their own callouts so short stacks stay compact.
  const leftCallouts = calloutBlocks.filter((_, index) => index % 2 === 0);
  const rightCallouts = calloutBlocks.filter((_, index) => index % 2 === 1);
  const leftColWidth = evenCeil(Math.max(CALLOUT.minTextWidth, ...leftCallouts.map((block) => block.width)));
  const rightColWidth = evenCeil(Math.max(CALLOUT.minTextWidth, ...rightCallouts.map((block) => block.width)));

  const slabs = layers.map((_, index) => {
    const y = index * pitch;
    const face = faceItems[index];
    const side = index % 2 === 0 ? "left" : "right";
    const block = calloutBlocks[index];

    const leftOuterTop = [-halfWidth, y + rise];
    const centerTop = [0, y];
    const rightOuterTop = [halfWidth, y + rise];
    const leftOuterBottom = [-halfWidth, y + rise + slabHeight];
    const centerBottom = [0, y + slabHeight];
    const rightOuterBottom = [halfWidth, y + rise + slabHeight];
    const rearBottom = [0, y + 2 * rise + slabHeight];

    const leftFace = [leftOuterTop, centerTop, centerBottom, leftOuterBottom];
    const rightFace = [centerTop, rightOuterTop, rightOuterBottom, centerBottom];
    const underside = [centerBottom, rightOuterBottom, rearBottom, leftOuterBottom];

    // Pure vertical shear transforms match the exact top/bottom edge slope of each front face.
    const leftTransform = `matrix(1 ${-slope} 0 1 ${-halfWidth} ${roundCoordinate(y + rise)})`;
    const rightTransform = `matrix(1 ${slope} 0 1 0 ${roundCoordinate(y)})`;

    const outerMidY = roundCoordinate(y + rise + slabHeight / 2);
    const calloutTop = roundCoordinate(outerMidY - block.firstLineCenter);
    const dir = side === "left" ? -1 : 1;
    const markerX = roundCoordinate(dir * (halfWidth + CALLOUT.markerGap + markerRadius));
    const leaderSlabX = roundCoordinate(markerX + dir * markerRadius);
    const leaderCalloutX = roundCoordinate(dir * (halfWidth + CALLOUT.markerGap + markerRadius * 2 + leaderLength));
    const textX = roundCoordinate(leaderCalloutX + dir * CALLOUT.leaderTextGap);

    return {
      index,
      side,
      y,
      leftFace,
      rightFace,
      underside,
      spine: [centerTop, centerBottom],
      leftTransform,
      rightTransform,
      face: {
        hasValues,
        num: face.num,
        label: face.label,
        value: face.value,
        numX: hasValues ? SLAB.facePadX : roundCoordinate(halfWidth / 2),
        numY: roundCoordinate((slabHeight - face.num.height) / 2),
        numAnchor: hasValues ? "start" : "middle",
        labelX: hasValues
          ? roundCoordinate(SLAB.facePadX + face.num.width + SLAB.numGap)
          : roundCoordinate(halfWidth / 2),
        labelY: roundCoordinate((slabHeight - face.label.height) / 2),
        labelAnchor: hasValues ? "start" : "middle",
        valueX: roundCoordinate(halfWidth / 2),
        valueY: face.value ? roundCoordinate((slabHeight - face.value.height) / 2) : 0,
      },
      callout: {
        side,
        anchor: side === "left" ? "end" : "start",
        textX,
        titleY: calloutTop,
        descriptionY: roundCoordinate(calloutTop + block.title.height + CALLOUT.titleGap),
        markerX,
        markerY: outerMidY,
        leaderX1: leaderCalloutX,
        leaderX2: leaderSlabX,
        leaderY: outerMidY,
        block,
      },
    };
  });

  // Subtle floor shadow under the bottom-most slab's diamond underside to ground the floating stack.
  const lastSlab = slabs[slabs.length - 1];
  const shadowY = lastSlab.y + slabHeight + SLAB.shadowDrop;
  const shadow = [
    [0, roundCoordinate(shadowY - SLAB.shadowSpreadY)],
    [roundCoordinate(halfWidth + SLAB.shadowSpreadX), roundCoordinate(shadowY + rise)],
    [0, roundCoordinate(shadowY + 2 * rise + SLAB.shadowSpreadY)],
    [roundCoordinate(-(halfWidth + SLAB.shadowSpreadX)), roundCoordinate(shadowY + rise)],
  ];

  const leftEdge = Math.min(
    -(halfWidth + SLAB.shadowSpreadX),
    ...slabs.filter((slab) => slab.side === "left").map((slab) => slab.callout.textX - leftColWidth),
  );
  const rightEdge = Math.max(
    halfWidth + SLAB.shadowSpreadX,
    ...slabs.filter((slab) => slab.side === "right").map((slab) => slab.callout.textX + rightColWidth),
  );
  const topEdge = Math.min(
    0,
    ...slabs.map((slab) => slab.callout.titleY),
  );
  const bottomEdge = Math.max(
    ...shadow.map(([, py]) => py),
    ...slabs.map((slab) => slab.callout.titleY + slab.callout.block.height),
  );

  return {
    width: evenCeil(rightEdge - leftEdge + padding * 2),
    height: evenCeil(bottomEdge - topEdge + padding * 2),
    shiftX: roundCoordinate(padding - leftEdge),
    shiftY: roundCoordinate(padding - topEdge),
    halfWidth,
    slabHeight,
    slabs,
    shadow,
    lineWidth: geometry.lineWidth,
    dash: geometry.dash,
  };
}

function slabFaceFills(base, theme) {
  const { colors } = theme;
  if (theme.mode === "dark") {
    return {
      left: base,
      right: mixHex(base, colors.strong, 0.22),
      underside: mixHex(base, colors.surface, 0.52),
    };
  }
  return {
    left: base,
    right: mixHex(base, colors.surface, 0.24),
    underside: mixHex(base, colors.strong, 0.38),
  };
}

function readableAccentInk(color, backdrop, theme) {
  const candidate = accentShade(color, theme);
  if (contrastRatio(candidate, backdrop) >= 4.5) return candidate;
  const target = textOn(backdrop);
  for (let step = 1; step <= 20; step += 1) {
    const mixed = mixHex(candidate, target, step / 20);
    if (contrastRatio(mixed, backdrop) >= 4.5) return mixed;
  }
  return target;
}

function ChevronSlab({ slab, color }) {
  const theme = useTheme();
  const { colors } = theme;
  const fills = slabFaceFills(color, theme);
  const leftInk = textOn(fills.left);
  const rightInk = textOn(fills.right);
  const leftPath = roundedPolygonPath(slab.leftFace, SOLID_FACE_RADIUS);
  const rightPath = roundedPolygonPath(slab.rightFace, SOLID_FACE_RADIUS);
  const underPath = roundedPolygonPath(slab.underside, SOLID_FACE_RADIUS);
  const gradId = scopedId("chevron-slab-light", [slab.index, colors.surface, colors.strong]);
  const [spineTop, spineBottom] = slab.spine;

  return (
    <g>
      <path d={underPath} fill={fills.underside} />
      <path d={leftPath} fill={fills.left} />
      <path d={rightPath} fill={fills.right} />
      {theme.mode !== "dark" && (
        <g>
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor={colors.surface} stopOpacity={0.14} />
              <stop offset="0.55" stopColor={colors.surface} stopOpacity={0} />
              <stop offset="1" stopColor={colors.strong} stopOpacity={0.07} />
            </linearGradient>
          </defs>
          <path d={leftPath} fill={`url(#${gradId})`} />
          <path d={rightPath} fill={`url(#${gradId})`} />
          <line
            x1={spineTop[0]}
            y1={roundCoordinate(spineTop[1] + 1)}
            x2={spineBottom[0]}
            y2={roundCoordinate(spineBottom[1] - 1)}
            stroke={colors.surface}
            strokeOpacity={SLAB.spineRimOpacity}
            strokeWidth={1}
            strokeLinecap="round"
          />
        </g>
      )}
      <g transform={slab.leftTransform}>
        <TextLines
          textLines={slab.face.num}
          x={slab.face.numX}
          y={slab.face.numY}
          anchor={slab.face.numAnchor}
          textColor={leftInk}
        />
        {slab.face.hasValues && (
          <TextLines
            textLines={slab.face.label}
            x={slab.face.labelX}
            y={slab.face.labelY}
            anchor={slab.face.labelAnchor}
            textColor={leftInk}
          />
        )}
      </g>
      <g transform={slab.rightTransform}>
        {slab.face.hasValues ? (
          <TextLines
            textLines={slab.face.value}
            x={slab.face.valueX}
            y={slab.face.valueY}
            anchor="middle"
            textColor={rightInk}
          />
        ) : (
          <TextLines
            textLines={slab.face.label}
            x={slab.face.labelX}
            y={slab.face.labelY}
            anchor="middle"
            textColor={rightInk}
          />
        )}
      </g>
    </g>
  );
}

function LayerCallout({ callout, color, ground, lineWidth, dash }) {
  const theme = useTheme();
  const headingInk = readableAccentInk(color, ground, theme);
  return (
    <g>
      <Connector
        route="straight"
        x1={callout.leaderX1}
        y1={callout.leaderY}
        x2={callout.leaderX2}
        y2={callout.leaderY}
        lineWidth={lineWidth}
        dash={dash}
        cap="round"
      />
      <Marker
        x={callout.markerX}
        y={callout.markerY}
        size={CALLOUT.markerSize}
        kind={CALLOUT.markerKind}
        color={color}
        backdrop={ground}
      />
      <TextLines
        textLines={callout.block.title}
        x={callout.textX}
        y={callout.titleY}
        anchor={callout.anchor}
        textColor={headingInk}
      />
      {callout.block.description && (
        <TextLines
          textLines={callout.block.description}
          x={callout.textX}
          y={callout.descriptionY}
          anchor={callout.anchor}
          textColor={theme.colors.body}
        />
      )}
    </g>
  );
}

export function ChevronSlabStackBody({ layout, options }) {
  const theme = useTheme();
  const { colors } = theme;
  const accent = options.accent ?? colors.accent;
  const count = layout.slabs.length;
  const layerColors = options.colors === "palette"
    ? itemColors(count, { colors: "palette", palette: options.palette || colors.palette })
    : rampColors(accent, count, { faintest: RAMP_FAINTEST, deepest: 0, theme });

  return (
    <g>
      <Surface
        x={0}
        y={0}
        width={layout.width}
        height={layout.height}
        fill={colors.soft}
        border={false}
        finish="flat"
        lift={false}
      />
      <g transform={`translate(${layout.shiftX} ${layout.shiftY})`}>
        <SolidShadow kind="contact" points={layout.shadow} />
        {layout.slabs.map((slab) => (
          <LayerCallout
            key={`callout-${slab.index}`}
            callout={slab.callout}
            color={layerColors[slab.index]}
            ground={colors.soft}
            lineWidth={layout.lineWidth}
            dash={layout.dash}
          />
        ))}
        {layout.slabs.map((slab) => (
          <ChevronSlab
            key={`slab-${slab.index}`}
            slab={slab}
            color={layerColors[slab.index]}
          />
        ))}
      </g>
    </g>
  );
}

import React from "react";
import {
  englishLabels,
  Bracket, Connector, Marker, SOLID_FACE_RADIUS, SolidShadow, StyleShape, TITLE_BLOCK_STYLE,
  TYPE_SCALE, TitleBlock, castShadow, contactShadow, evenCeil, isometricProjection, itemColors,
  markerExtent, measureBracket, measureMarkerLabel, mixHex, prismFaceFills, roundCoordinate,
  styleGeometry, useTheme, wrapEyebrow, wrapTitleBlock,
} from "svgdiagram-ai/kit";

// Isometric grid scale and depth of the continuous faceted story ridge.
const RIDGE = Object.freeze({
  unitX: 54,
  unitZ: 44,
  depthV: 1.55,
  contactSpread: 0.14,
});

// Asymmetric Freytag silhouette along the u-axis: [uStart, uEnd, zStart, zEnd, crestU, crestZ].
const SEGMENTS = Object.freeze([
  Object.freeze({ u0: 0.0, u1: 1.8, z0: 0.45, z1: 0.55, cu: 0.9, cz: 0.5 }),
  Object.freeze({ u0: 1.8, u1: 4.5, z0: 0.55, z1: 2.85, cu: 3.15, cz: 1.7 }),
  Object.freeze({ u0: 4.5, u1: 6.1, z0: 2.85, z1: 2.55, peakU: 5.3, peakZ: 3.55, cu: 5.3, cz: 3.55 }),
  Object.freeze({ u0: 6.1, u1: 8.1, z0: 2.55, z1: 0.95, cu: 7.1, cz: 1.75 }),
  Object.freeze({ u0: 8.1, u1: 9.8, z0: 0.95, z1: 0.85, cu: 8.95, cz: 0.9 }),
]);

// Callout text box sizing, vertical stem clearance, and outer canvas padding.
const CALLOUT_BOX = Object.freeze({
  width: 158,
  gap: 14,
  stemRise: 34,
  markerSize: "lg",
  markerGap: 10,
  padX: 28,
  padTop: 22,
  padBottom: 18,
  bracketGap: 14,
});

const RIDGE_RIM = Object.freeze({ width: 1.2, opacity: 0.72 });

function segmentGeometry(project, seg) {
  const { u0, u1, z0, z1, peakU, peakZ } = seg;
  const v0 = 0;
  const v1 = RIDGE.depthV;
  const hasPeak = peakU !== undefined;
  const frontTop = hasPeak
    ? [[u0, v1, z0], [peakU, v1, peakZ], [u1, v1, z1]]
    : [[u0, v1, z0], [u1, v1, z1]];
  const backTop = hasPeak
    ? [[u0, v0, z0], [peakU, v0, peakZ], [u1, v0, z1]]
    : [[u0, v0, z0], [u1, v0, z1]];

  const frontFace = [[u0, v1, 0], [u1, v1, 0], ...[...frontTop].reverse()].map(project);
  const rightFace = [[u1, v1, 0], [u1, v0, 0], [u1, v0, z1], [u1, v1, z1]].map(project);

  const roofFaces = hasPeak
    ? [
        {
          kind: "up",
          points: [[u0, v0, z0], [peakU, v0, peakZ], [peakU, v1, peakZ], [u0, v1, z0]].map(project),
        },
        {
          kind: "down",
          points: [[peakU, v0, peakZ], [u1, v0, z1], [u1, v1, z1], [peakU, v1, peakZ]].map(project),
        },
      ]
    : [
        {
          kind: z1 > z0 + 0.2 ? "up" : z1 < z0 - 0.2 ? "down" : "flat",
          points: [[u0, v0, z0], [u1, v0, z1], [u1, v1, z1], [u0, v1, z0]].map(project),
        },
      ];

  const footprint = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
  const maxZ = hasPeak ? peakZ : Math.max(z0, z1);
  const cast = castShadow(project, footprint, 0, maxZ * 0.62);
  const contact = contactShadow(project, footprint, 0, RIDGE.contactSpread);
  const crest = project([seg.cu, v1 * 0.5, seg.cz]);
  const rimPoints = frontTop.map(project);

  return { frontFace, rightFace, roofFaces, cast, contact, crest, rimPoints };
}

export function layoutFreytagRidge(parameters, measureText, options = {}, localize = englishLabels) {
  const { stages } = parameters;
  const treatment = styleGeometry(options);
  const spacingScale = treatment.spacingScale ?? 1;
  const markerReach = markerExtent(CALLOUT_BOX.markerSize);

  const originProject = isometricProjection({ x: 0, y: 0, unitX: RIDGE.unitX, unitZ: RIDGE.unitZ });
  const rawSegments = SEGMENTS.map((seg) => segmentGeometry(originProject, seg));

  const callouts = stages.map((stage, index) => {
    const titleBlock = wrapTitleBlock(
      { title: stage.label, description: stage.description },
      { maxWidth: CALLOUT_BOX.width, wordCap: Infinity, measureText, style: TITLE_BLOCK_STYLE },
    );
    const markerLabel = measureMarkerLabel(String(index + 1), { size: CALLOUT_BOX.markerSize, measureText });
    return { index, titleBlock, markerLabel };
  });

  // Spread the 5 callout columns cleanly across the horizontal span of the ridge.
  const allRidgePoints = rawSegments.flatMap((s) => [...s.frontFace, ...s.rightFace, ...s.roofFaces.flatMap((f) => f.points), ...s.cast, ...s.contact]);
  const ridgeMinX = Math.min(...allRidgePoints.map(([x]) => x));
  const ridgeMaxX = Math.max(...allRidgePoints.map(([x]) => x));
  const ridgeMinY = Math.min(...allRidgePoints.map(([, y]) => y));
  const ridgeMaxY = Math.max(...allRidgePoints.map(([, y]) => y));

  // Position each callout above its ridge crest, resolving any horizontal overlap.
  const calloutGap = roundCoordinate(CALLOUT_BOX.gap * spacingScale);
  const rawNodes = callouts.map((item, index) => {
    const [cx, cy] = rawSegments[index].crest;
    const width = item.titleBlock.width;
    const height = item.titleBlock.height;
    // Anchor callout comfortably above the crest or stepped above the ridge line.
    const stemTopY = roundCoordinate(cy - CALLOUT_BOX.stemRise - markerReach);
    const boxY = roundCoordinate(stemTopY - markerReach - CALLOUT_BOX.markerGap - height);
    return {
      ...item,
      crestX: cx,
      crestY: cy,
      boxX: roundCoordinate(cx - width / 2),
      boxY,
      width,
      height,
      markerY: stemTopY,
    };
  });

  // Pack callout x-positions left-to-right so adjacent labels never collide.
  for (let i = 1; i < rawNodes.length; i++) {
    const prev = rawNodes[i - 1];
    const curr = rawNodes[i];
    const minLeft = prev.boxX + prev.width + calloutGap;
    if (curr.boxX < minLeft) {
      curr.boxX = roundCoordinate(minLeft);
    }
  }
  // Center the packed callout row gently over the ridge's horizontal center.
  const rowLeft = rawNodes[0].boxX;
  const rowRight = rawNodes[rawNodes.length - 1].boxX + rawNodes[rawNodes.length - 1].width;
  const ridgeCenterX = (ridgeMinX + ridgeMaxX) / 2;
  const rowShiftX = roundCoordinate(ridgeCenterX - (rowLeft + rowRight) / 2);
  rawNodes.forEach((node) => {
    node.boxX = roundCoordinate(node.boxX + rowShiftX);
    node.anchorX = roundCoordinate(node.boxX + node.width / 2);
  });

  // Ensure every callout clears every ridge vertex within its horizontal span.
  const ridgeUpperPts = rawSegments.flatMap((s) => s.roofFaces.flatMap((f) => f.points));
  rawNodes.forEach((node) => {
    const left = node.boxX - 8;
    const right = node.boxX + node.width + 8;
    const underPts = ridgeUpperPts.filter(([x]) => x >= left && x <= right);
    const highestY = underPts.length ? Math.min(node.crestY, ...underPts.map(([, y]) => y)) : node.crestY;
    const clearanceY = roundCoordinate(highestY - CALLOUT_BOX.stemRise - markerReach);
    node.markerY = Math.min(node.markerY, clearanceY);
    node.boxY = roundCoordinate(node.markerY - markerReach - CALLOUT_BOX.markerGap - node.height);
  });

  const bracketLabel = wrapEyebrow(localize("Narrative progression · schematic tension"), { maxWidth: 320, measureText });
  const ridgeSpanX = roundCoordinate(ridgeMaxX - ridgeMinX);
  const bracket = measureBracket({ label: bracketLabel }, { length: Math.max(260, ridgeSpanX * 0.78), shape: "square", side: "bottom" });

  const minX = Math.min(ridgeMinX, ...rawNodes.map((n) => n.boxX));
  const maxX = Math.max(ridgeMaxX, ...rawNodes.map((n) => n.boxX + n.width));
  const minY = Math.min(ridgeMinY, ...rawNodes.map((n) => n.boxY));
  const bracketY = roundCoordinate(ridgeMaxY + CALLOUT_BOX.bracketGap);
  const maxY = bracketY + bracket.reach;

  const dx = roundCoordinate(CALLOUT_BOX.padX - minX);
  const dy = roundCoordinate(CALLOUT_BOX.padTop - minY);

  const shiftPt = ([x, y]) => [roundCoordinate(x + dx), roundCoordinate(y + dy)];
  const segments = rawSegments.map((seg, index) => ({
    index,
    frontFace: seg.frontFace.map(shiftPt),
    rightFace: seg.rightFace.map(shiftPt),
    roofFaces: seg.roofFaces.map((f) => ({ kind: f.kind, points: f.points.map(shiftPt) })),
    cast: seg.cast.map(shiftPt),
    contact: seg.contact.map(shiftPt),
    crest: shiftPt(seg.crest),
    rimPoints: seg.rimPoints.map(shiftPt),
  }));

  const nodes = rawNodes.map((node) => ({
    ...node,
    crestX: roundCoordinate(node.crestX + dx),
    crestY: roundCoordinate(node.crestY + dy),
    boxX: roundCoordinate(node.boxX + dx),
    boxY: roundCoordinate(node.boxY + dy),
    anchorX: roundCoordinate(node.anchorX + dx),
    markerY: roundCoordinate(node.markerY + dy),
  }));

  const width = evenCeil(maxX - minX + CALLOUT_BOX.padX * 2);
  const height = evenCeil(maxY - minY + CALLOUT_BOX.padTop + CALLOUT_BOX.padBottom);
  const bracketX = roundCoordinate((width - bracket.length) / 2);

  return {
    width,
    height,
    segments,
    nodes,
    bracket,
    bracketX,
    bracketY: roundCoordinate(bracketY + dy),
    markerReach,
  };
}

export function FreytagRidgeBody({ layout, options = {} }) {
  const theme = useTheme();
  const baseAccent = options.accent ?? theme.colors.accent;
  const palette = options.palette || theme.colors.palette;
  const isPalette = options.colors === "palette";
  const stageColors = isPalette
    ? itemColors(layout.segments.length, { ...options, accent: baseAccent, palette })
    : [
        mixHex(baseAccent, theme.colors.surface, 0.42),
        mixHex(baseAccent, theme.colors.surface, 0.2),
        baseAccent,
        mixHex(baseAccent, theme.colors.surface, 0.22),
        mixHex(baseAccent, theme.colors.surface, 0.44),
      ];

  const solidTreatment = {
    ...styleGeometry(options),
    options: { ...styleGeometry(options).options, cardFill: "solid", borderWeight: "none", shadow: "none" },
  };

  return (
    <g className="story-arc-freytag-isometric-ridge">
      {/* Ground shadows painted first, back to front */}
      {layout.segments.map((seg) => (
        <g key={`shadow-${seg.index}`}>
          <SolidShadow points={seg.cast} kind="cast" />
          <SolidShadow points={seg.contact} kind="contact" />
        </g>
      ))}

      {/* Sculpted ridge segments painted left-to-right (back-to-front in isometric +u) */}
      {layout.segments.map((seg) => {
        const baseColor = stageColors[seg.index];
        const fills = prismFaceFills(baseColor, theme);
        const isLast = seg.index === layout.segments.length - 1;
        return (
          <g key={`seg-${seg.index}`}>
            {isLast && (
              <StyleShape points={seg.rightFace} color={fills.right} treatment={solidTreatment} radius={SOLID_FACE_RADIUS} light="upright" />
            )}
            <StyleShape points={seg.frontFace} color={fills.left} treatment={solidTreatment} radius={SOLID_FACE_RADIUS} light="upright" />
            {seg.roofFaces.map((roof, rIndex) => {
              const roofColor = roof.kind === "up"
                ? mixHex(fills.top, theme.colors.surface, 0.14)
                : roof.kind === "down"
                  ? mixHex(fills.top, fills.right, 0.24)
                  : fills.top;
              return (
                <StyleShape key={rIndex} points={roof.points} color={roofColor} treatment={solidTreatment} radius={SOLID_FACE_RADIUS} />
              );
            })}
            {theme.mode !== "dark" && (
              <polyline
                points={seg.rimPoints.map((pt) => pt.join(",")).join(" ")}
                fill="none"
                stroke={theme.colors.surface}
                strokeOpacity={RIDGE_RIM.opacity}
                strokeWidth={RIDGE_RIM.width}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}
          </g>
        );
      })}

      {/* Stems, crest markers, and upright callouts */}
      {layout.nodes.map((node) => {
        const stageColor = isPalette ? stageColors[node.index] : baseAccent;
        const isClimax = node.index === 2;
        const stemEndY = roundCoordinate(node.markerY + layout.markerReach);
        const stemPoints = node.crestX === node.anchorX
          ? [[node.crestX, node.crestY], [node.anchorX, stemEndY]]
          : [
              [node.crestX, node.crestY],
              [node.crestX, roundCoordinate((node.crestY + stemEndY) / 2)],
              [node.anchorX, roundCoordinate((node.crestY + stemEndY) / 2)],
              [node.anchorX, stemEndY],
            ];
        return (
          <g key={`node-${node.index}`}>
            <Connector points={stemPoints} route="orthogonal" dash="dotted" lineWidth={1.5} />
            <Marker x={node.crestX} y={node.crestY} size="sm" kind="solid" color={stageColor} />
            <Marker
              x={node.anchorX}
              y={node.markerY}
              size={CALLOUT_BOX.markerSize}
              kind={isClimax ? "solid" : "ring"}
              color={stageColor}
              label={node.markerLabel}
            />
            <TitleBlock
              titleBlock={node.titleBlock}
              x={node.anchorX}
              y={node.boxY}
              anchor="middle"
              textColor={theme.colors.strong}
              mutedColor={theme.colors.muted}
            />
          </g>
        );
      })}

      <Bracket bracket={layout.bracket} x={layout.bracketX} y={layout.bracketY} />
    </g>
  );
}

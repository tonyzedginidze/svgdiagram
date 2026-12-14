import React from "react";
import {
  BULLET_GEOMETRY,
  Badge,
  Bullet,
  Connector,
  Divider,
  FONT_WEIGHTS,
  LINE_WIDTHS,
  Marker,
  Surface,
  TYPE_SCALE,
  TextLines,
  accentShade,
  badgeDimensions,
  evenCeil,
  itemColors,
  markerExtent,
  measureLines,
  mixHex,
  rampColors,
  roundCoordinate,
  scopedId,
  useTheme,
  wrapLines,
} from "svgdiagram-ai/kit";

// Geometry of the 3D-extruded curved arrow solid (canonical top arrow pointing up-right, mirrored 180° for bottom).
const ARROW = Object.freeze({
  arcCx: 26,
  arcCy: -52,
  rOut: 92,
  rIn: 42,
  tailDeg: 140,
  neckDeg: 248,
  barbExtOut: 24,
  barbExtIn: 24,
  headLen: 58,
  arcSteps: 28,
  capSteps: 10,
  depthX: -4,
  depthY: 26,
  badgeSize: "md",
  padY: 16,
  shadowDy: 8,
});

// Geometry of the two paired outer narrative cards and their horizontal leader connectors.
const CARD = Object.freeze({
  minWidth: 244,
  maxWidth: 286,
  padX: 16,
  padY: 14,
  codeGap: 8,
  descGap: 6,
  dividerGap: 10,
  pointGap: 6,
  bulletGap: 8,
  connectorGap: 36,
  markerSize: "sm",
});

const CODE_STYLE = Object.freeze({
  ...TYPE_SCALE.smallStrong,
  weight: FONT_WEIGHTS.bold,
});

function degToRad(deg) {
  return (deg * Math.PI) / 180;
}

// Samples the clockwise closed 2D front-face contour of the canonical top arrow (pointing up-right) around (0, 0).
function buildCanonicalArrowContour() {
  const { arcCx, arcCy, rOut, rIn, tailDeg, neckDeg, barbExtOut, barbExtIn, headLen, arcSteps, capSteps } = ARROW;
  const pts = [];

  // 1. Outer sweeping arc from tailDeg clockwise up to neckDeg (increasing angle in screen coords).
  for (let i = 0; i <= arcSteps; i++) {
    const a = degToRad(tailDeg + ((neckDeg - tailDeg) * i) / arcSteps);
    pts.push([arcCx + rOut * Math.cos(a), arcCy + rOut * Math.sin(a)]);
  }

  // 2. Arrowhead: upper barb -> bold forward nose -> lower barb, aligned with tangent at neckDeg.
  const neckRad = degToRad(neckDeg);
  const radX = Math.cos(neckRad);
  const radY = Math.sin(neckRad);
  // Clockwise tangent at neckDeg (pointing forward along increasing angle).
  const tanX = -radY;
  const tanY = radX;

  const barbTop = [arcCx + (rOut + barbExtOut) * radX, arcCy + (rOut + barbExtOut) * radY];
  const rMid = (rOut + rIn) / 2;
  const noseCenter = [arcCx + rMid * radX + headLen * tanX, arcCy + rMid * radY + headLen * tanY];
  const barbBot = [arcCx + (rIn - barbExtIn) * radX, arcCy + (rIn - barbExtIn) * radY];

  // Softly round the arrowhead tip so it reads sculpted rather than needle-sharp.
  const tipBlend = 0.14;
  const noseIn = [
    noseCenter[0] + (barbTop[0] - noseCenter[0]) * tipBlend,
    noseCenter[1] + (barbTop[1] - noseCenter[1]) * tipBlend,
  ];
  const noseOut = [
    noseCenter[0] + (barbBot[0] - noseCenter[0]) * tipBlend,
    noseCenter[1] + (barbBot[1] - noseCenter[1]) * tipBlend,
  ];

  pts.push(barbTop, noseIn, noseOut, barbBot);

  // 3. Inner concave arc from neckDeg counter-clockwise back down to tailDeg.
  for (let i = 0; i <= arcSteps; i++) {
    const a = degToRad(neckDeg - ((neckDeg - tailDeg) * i) / arcSteps);
    pts.push([arcCx + rIn * Math.cos(a), arcCy + rIn * Math.sin(a)]);
  }

  // 4. Semicircular rounded tail cap closing from inner tail back to outer tail.
  const tailRad = degToRad(tailDeg);
  const capCx = arcCx + rMid * Math.cos(tailRad);
  const capCy = arcCy + rMid * Math.sin(tailRad);
  const capR = (rOut - rIn) / 2;
  // Sweep outward from inner-tail direction (tailRad + PI) through tailRad + 3PI/2 to outer-tail direction (tailRad).
  for (let i = 1; i < capSteps; i++) {
    const a = tailRad + Math.PI + (Math.PI * i) / capSteps;
    pts.push([capCx + capR * Math.cos(a), capCy + capR * Math.sin(a)]);
  }

  // Icon center sits comfortably along the broad mid-arc of the front face (~195°).
  const iconRad = degToRad(196);
  const iconCenter = [arcCx + rMid * Math.cos(iconRad), arcCy + rMid * Math.sin(iconRad)];

  // Leader anchor sits on the arrowhead nose tip.
  const anchorLocal = [
    (noseIn[0] + noseOut[0]) / 2,
    (noseIn[1] + noseOut[1]) / 2,
  ];

  return { contour: pts, iconCenter, anchorLocal };
}

// Extracts maximal contiguous front-facing sidewall runs for extrusion (dx, dy) from a clockwise contour -> zero striping.
function extractSidewallRuns(contour, dx, dy) {
  const n = contour.length;
  const visible = new Array(n);
  for (let i = 0; i < n; i++) {
    const [x1, y1] = contour[i];
    const [x2, y2] = contour[(i + 1) % n];
    // For a clockwise contour in screen coords (+x right, +y down), outward normal is (dy_edge, -dx_edge).
    // Dot with (dx, dy) > 0  <=>  (y2 - y1) * dx - (x2 - x1) * dy > 0.
    visible[i] = (y2 - y1) * dx - (x2 - x1) * dy > 0.5;
  }

  // Find a non-visible break so we don't split a contiguous run across index 0.
  let startBreak = visible.findIndex((v) => !v);
  if (startBreak === -1) startBreak = 0;

  const runs = [];
  let current = null;
  for (let step = 0; step < n; step++) {
    const idx = (startBreak + step) % n;
    if (visible[idx]) {
      if (!current) current = [contour[idx]];
      current.push(contour[(idx + 1) % n]);
    } else if (current) {
      runs.push(current);
      current = null;
    }
  }
  if (current) runs.push(current);

  return runs.map((frontPts) => {
    const backPts = [...frontPts].reverse().map(([x, y]) => [roundCoordinate(x + dx), roundCoordinate(y + dy)]);
    const poly = [...frontPts.map(([x, y]) => [roundCoordinate(x), roundCoordinate(y)]), ...backPts];
    return {
      front: frontPts.map(([x, y]) => [roundCoordinate(x), roundCoordinate(y)]),
      poly,
      // Average y of the wall for subtle back-to-front ordering if runs overlap.
      avgY: poly.reduce((sum, [, y]) => sum + y, 0) / poly.length,
    };
  });
}

function polyPath(points) {
  return `M${points.map(([x, y]) => `${roundCoordinate(x)} ${roundCoordinate(y)}`).join("L")}Z`;
}

function openPath(points) {
  return `M${points.map(([x, y]) => `${roundCoordinate(x)} ${roundCoordinate(y)}`).join("L")}`;
}

export function layoutExtrudedOpposingArrows({ sides }, measureText) {
  const badgeSizePx = badgeDimensions(ARROW.badgeSize).badgeSize;
  const markerR = markerExtent(CARD.markerSize, "ring");
  const bulletW = BULLET_GEOMETRY.dot.width;
  const canonical = buildCanonicalArrowContour();

  // Build both arrows in center-relative coordinates: index 0 = top (0°), index 1 = bottom (180°).
  const rawArrows = [0, 1].map((index) => {
    const rot = index === 0 ? 1 : -1;
    const contour = canonical.contour.map(([x, y]) => [x * rot, y * rot]);
    const dx = ARROW.depthX * rot;
    const dy = ARROW.depthY * rot;
    const walls = extractSidewallRuns(contour, dx, dy);
    const iconCenter = [canonical.iconCenter[0] * rot, canonical.iconCenter[1] * rot];
    const anchorLocal = [canonical.anchorLocal[0] * rot, canonical.anchorLocal[1] * rot];
    return { index, contour, dx, dy, walls, iconCenter, anchorLocal };
  });

  // Exact bounding box across both front faces and extruded back silhouettes.
  const allPts = rawArrows.flatMap((a) => [
    ...a.contour,
    ...a.contour.map(([x, y]) => [x + a.dx, y + a.dy]),
  ]);
  const minLocalX = Math.min(...allPts.map(([x]) => x));
  const maxLocalX = Math.max(...allPts.map(([x]) => x));
  const minLocalY = Math.min(...allPts.map(([, y]) => y));
  const maxLocalY = Math.max(...allPts.map(([, y]) => y));
  const arrowSpanW = maxLocalX - minLocalX;
  const arrowSpanH = maxLocalY - minLocalY;

  // 1. Measure both narrative cards to share one uniform width.
  const preMeasured = sides.map((side, index) => {
    const code = String(index + 1).padStart(2, "0");
    const placement = index === 0 ? "right" : "left";
    const codeBlock = measureLines([code], { style: CODE_STYLE, measureText });
    const labelNaturalW = measureText(side.label, TYPE_SCALE.title);
    const headerNaturalW = codeBlock.width + CARD.codeGap + labelNaturalW;
    const idealCardW = Math.ceil(CARD.padX * 2 + Math.max(headerNaturalW, CARD.minWidth - CARD.padX * 2));
    return { index, code, placement, side, codeBlock, idealCardW };
  });

  const cardWidth = evenCeil(Math.min(CARD.maxWidth, Math.max(CARD.minWidth, ...preMeasured.map((item) => item.idealCardW))));
  const cardInnerW = cardWidth - CARD.padX * 2;
  const pointTextW = cardInnerW - bulletW - CARD.bulletGap;

  const measured = preMeasured.map((item) => {
    const labelMaxW = Math.max(80, cardInnerW - item.codeBlock.width - CARD.codeGap);
    const labelBlock = wrapLines(item.side.label, { style: TYPE_SCALE.title, maxWidth: labelMaxW, wordCap: labelMaxW, measureText });
    const descBlock = wrapLines(item.side.description, { style: TYPE_SCALE.small, maxWidth: cardInnerW, wordCap: cardInnerW, measureText });
    const pointBlocks = (item.side.points ?? []).map((text) =>
      wrapLines(text, { style: TYPE_SCALE.small, maxWidth: pointTextW, wordCap: pointTextW, measureText }),
    );
    const pointsH = pointBlocks.length
      ? CARD.dividerGap * 2 + 1 + pointBlocks.reduce((sum, b, idx) => sum + b.height + (idx > 0 ? CARD.pointGap : 0), 0)
      : 0;
    const cardHeight = evenCeil(CARD.padY * 2 + labelBlock.height + CARD.descGap + descBlock.height + pointsH);
    return { ...item, labelBlock, descBlock, pointBlocks, cardHeight };
  });

  // 2. Horizontal layout: left card (Side 02) | leader gap | central 3D S-arrows | leader gap | right card (Side 01).
  const leftCardX = 0;
  const arrowsLeft = roundCoordinate(cardWidth + CARD.connectorGap);
  const centerX = roundCoordinate(arrowsLeft - minLocalX);
  const rightCardX = roundCoordinate(arrowsLeft + arrowSpanW + CARD.connectorGap);
  const totalWidth = Math.ceil(rightCardX + cardWidth);

  const maxCardH = Math.max(...measured.map((item) => item.cardHeight));
  const contentH = Math.max(arrowSpanH + ARROW.shadowDy, maxCardH + 24);
  const centerY = roundCoordinate(ARROW.padY + contentH / 2);

  // 3. Transform arrow geometry into world coordinates and align each narrative card cleanly to its arrow nose.
  const items = measured.map((item, index) => {
    const raw = rawArrows[index];
    const shift = ([x, y]) => [roundCoordinate(centerX + x), roundCoordinate(centerY + y)];
    const contour = raw.contour.map(shift);
    const walls = raw.walls.map((w) => ({
      front: w.front.map(shift),
      poly: w.poly.map(shift),
    }));
    const [iconCx, iconCy] = shift(raw.iconCenter);
    const [anchorX, anchorY] = shift(raw.anchorLocal);
    const isRight = item.placement === "right";
    const cardX = isRight ? rightCardX : leftCardX;
    const connectorTargetX = roundCoordinate(isRight ? anchorX + markerR : anchorX - markerR);

    // Top-right card aligns cleanly near the upper half; bottom-left card aligns cleanly near the lower half.
    const idealCardY = isRight
      ? roundCoordinate(Math.max(ARROW.padY, anchorY - 38))
      : roundCoordinate(Math.min(ARROW.padY + contentH - item.cardHeight, anchorY - item.cardHeight + 38));
    const cardY = roundCoordinate(Math.max(ARROW.padY, idealCardY));

    return {
      ...item,
      contour,
      walls,
      dx: raw.dx,
      dy: raw.dy,
      badgeX: roundCoordinate(iconCx - badgeSizePx / 2),
      badgeY: roundCoordinate(iconCy - badgeSizePx / 2),
      anchorX,
      anchorY,
      connectorTargetX,
      cardX,
      cardY,
      cardWidth,
    };
  });

  const maxArrowBottom = centerY + maxLocalY + ARROW.shadowDy;
  const maxCardBottom = Math.max(...items.map((item) => item.cardY + item.cardHeight));
  const totalHeight = Math.ceil(Math.max(maxArrowBottom, maxCardBottom) + ARROW.padY);

  return {
    items,
    width: totalWidth,
    height: totalHeight,
  };
}

function ExtrudedCurvedArrow({ item, color, theme }) {
  const { contour, walls, badgeX, badgeY, side, code, index } = item;
  const dark = theme.mode === "dark";
  const [lightMix, shadeMix] = dark
    ? [theme.colors.strong, theme.colors.surface]
    : [theme.colors.surface, theme.colors.strong];

  // Bright lit curved front face vs. deep shaded 3D vertical extrusion walls.
  const faceLit = mixHex(color, lightMix, dark ? 0.14 : 0.16);
  const faceMid = color;
  const faceDeep = mixHex(color, shadeMix, dark ? 0.14 : 0.10);

  const wallMid = mixHex(color, shadeMix, dark ? 0.34 : 0.30);
  const wallDeep = mixHex(color, shadeMix, dark ? 0.48 : 0.44);

  const faceGradId = scopedId("opposing-face", [code, faceLit, faceDeep]);
  const wallGradId = scopedId("opposing-wall", [code, wallMid, wallDeep]);

  const frontD = polyPath(contour);
  const shadowContour = contour.map(([x, y]) => [x, roundCoordinate(y + ARROW.shadowDy)]);

  return (
    <g className={`extruded-opposing-arrow extruded-opposing-arrow-${code}`}>
      <defs>
        <linearGradient id={faceGradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={faceLit} />
          <stop offset="55%" stopColor={faceMid} />
          <stop offset="100%" stopColor={faceDeep} />
        </linearGradient>
        <linearGradient id={wallGradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={wallMid} />
          <stop offset="100%" stopColor={wallDeep} />
        </linearGradient>
      </defs>

      {/* Soft grounded floor shadow under the lower arrow */}
      {index === 1 && !dark ? (
        <path d={polyPath(shadowContour)} fill={theme.colors.strong} fillOpacity={0.07} />
      ) : null}

      {/* Seamless contiguous 3D extruded vertical sidewalls */}
      <g className="extruded-arrow-walls">
        {walls.map((wall, wallIndex) => (
          <path key={wallIndex} d={polyPath(wall.poly)} fill={`url(#${wallGradId})`} />
        ))}
      </g>

      {/* Lit curved front face */}
      <path d={frontD} fill={`url(#${faceGradId})`} />

      {/* Crisp bright bevel highlight along every visible front-to-wall rim */}
      {!dark ? (
        <g fill="none" stroke={lightMix} strokeOpacity={0.45} strokeWidth={LINE_WIDTHS.hairline} strokeLinecap="round" strokeLinejoin="round">
          {walls.map((wall, wallIndex) => (
            <path key={wallIndex} d={openPath(wall.front)} />
          ))}
        </g>
      ) : null}

      {/* Circular icon badge centered on the broad mid-arc of the front face */}
      <Badge
        icon={side.icon}
        x={badgeX}
        y={badgeY}
        size={ARROW.badgeSize}
        radius="full"
        color={color}
        variant="tint"
        shell
        borderStyle="none"
      />
    </g>
  );
}

function OpposingNarrativeCard({ item, color, theme }) {
  const { placement, cardX, cardY, cardWidth, cardHeight, anchorX, anchorY, connectorTargetX, codeBlock, labelBlock, descBlock, pointBlocks, code } = item;
  const isRight = placement === "right";
  const cardEdgeX = isRight ? cardX : roundCoordinate(cardX + cardWidth);

  const contentX = roundCoordinate(cardX + CARD.padX);
  const headerTopY = roundCoordinate(cardY + CARD.padY);
  const labelX = roundCoordinate(contentX + codeBlock.width + CARD.codeGap);
  const descY = roundCoordinate(headerTopY + labelBlock.height + CARD.descGap);
  const dividerY = roundCoordinate(descY + descBlock.height + CARD.dividerGap);
  const cardInnerW = cardWidth - CARD.padX * 2;
  const bulletW = BULLET_GEOMETRY.dot.width;

  let pointCursorY = roundCoordinate(dividerY + 1 + CARD.dividerGap);

  return (
    <g className={`extruded-opposing-card extruded-opposing-card-${code}`}>
      <Connector
        x1={connectorTargetX}
        y1={anchorY}
        x2={cardEdgeX}
        y2={anchorY}
        lineWidth={LINE_WIDTHS.light}
      />

      <Marker
        x={anchorX}
        y={anchorY}
        size={CARD.markerSize}
        kind="ring"
        color={color}
        backdrop={theme.colors.surface}
      />

      <Surface x={cardX} y={cardY} width={cardWidth} height={cardHeight} />

      <TextLines
        textLines={codeBlock}
        x={contentX}
        y={roundCoordinate(headerTopY + (labelBlock.style.lineSpacing - codeBlock.style.lineSpacing) / 2)}
        color={accentShade(color, theme)}
      />

      <TextLines
        textLines={labelBlock}
        x={labelX}
        y={headerTopY}
        color={theme.colors.strong}
      />

      <TextLines
        textLines={descBlock}
        x={contentX}
        y={descY}
        color={theme.colors.muted}
      />

      {pointBlocks.length ? (
        <g className="extruded-opposing-points">
          <Divider x={contentX} y={dividerY} length={cardInnerW} color={theme.colors.edge} lineWidth={LINE_WIDTHS.hairline} />
          {pointBlocks.map((block, idx) => {
            const py = pointCursorY;
            pointCursorY = roundCoordinate(py + block.height + CARD.pointGap);
            return (
              <g key={idx}>
                <Bullet kind="dot" x={contentX} y={py} lineSpacing={block.style.lineSpacing} color={color} />
                <TextLines textLines={block} x={roundCoordinate(contentX + bulletW + CARD.bulletGap)} y={py} color={theme.colors.body} />
              </g>
            );
          })}
        </g>
      ) : null}
    </g>
  );
}

export function ExtrudedOpposingArrowsBody({ layout, options = {} }) {
  const theme = useTheme();
  const baseAccent = options.accent ?? theme.colors.accent;
  const palette = options.palette || theme.colors.palette;
  const sideColors = options.colors === "palette"
    ? itemColors(layout.items.length, { accent: baseAccent, colors: "palette", palette })
    : rampColors(baseAccent, layout.items.length, { faintest: 0.34, deepest: 0, theme });

  return (
    <g className="comparison-extruded-opposing-arrows">
      <g className="extruded-opposing-arrows-pair">
        {layout.items.map((item, index) => (
          <ExtrudedCurvedArrow key={item.code} item={item} color={sideColors[index]} theme={theme} />
        ))}
      </g>
      <g className="extruded-opposing-cards">
        {layout.items.map((item, index) => (
          <OpposingNarrativeCard key={item.code} item={item} color={sideColors[index]} theme={theme} />
        ))}
      </g>
    </g>
  );
}

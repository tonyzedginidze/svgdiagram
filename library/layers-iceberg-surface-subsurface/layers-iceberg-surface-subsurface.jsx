import React from "react";
import {
  Badge,
  Connector,
  LINE_WIDTHS,
  Marker,
  Pill,
  Surface,
  TYPE_SCALE,
  TitleBlock,
  accentTint,
  badgeDimensions,
  markerExtent,
  measurePill,
  mixHex,
  roundCoordinate,
  scopedId,
  useTheme,
  wrapTitleBlock,
} from "svgdiagram-ai/kit";

// Iceberg proportions, ocean field framing, and bilateral callout card geometry.
const ICEBERG = Object.freeze({
  halfWidth: 118,
  aboveHeight: 118,
  belowHeight: 274,
  oceanRadius: 14,
  oceanPadX: 20,
  oceanPadTop: 34,
  oceanPadBottom: 22,
  cardWidth: 248,
  cardWordCap: 276,
  cardPadX: 14,
  cardPadY: 12,
  cardBadgeSize: "sm",
  cardBadgeGap: 10,
  rowGap: 18,
  leaderGap: 30,
  deepIndent: 26,
  markerSize: "sm",
  zonePillGap: 8,
});

const CARD_TEXT_STYLE = Object.freeze({
  title: TYPE_SCALE.bodyStrong,
  description: TYPE_SCALE.small,
  gap: 3,
});

// Exact shared-vertex above-water glacial peak mesh (u in [-1, 1], v in [-1, 0]).
const ABOVE_VERTS = Object.freeze({
  W0: [-0.84, 0],
  W1: [-0.46, 0],
  W2: [-0.08, 0],
  W3: [0.34, 0],
  W4: [0.78, 0],
  A0: [-0.66, -0.32],
  A1: [-0.3, -0.44],
  A2: [0.06, -0.38],
  A3: [0.46, -0.48],
  A4: [0.64, -0.22],
  P0: [-0.42, -0.68],
  P1: [-0.04, -1.0],
  P2: [0.24, -0.74],
});

// [v1, v2, v3, lightWeight] where lightWeight 1.0 = sunlit white snow, 0.0 = shadowed glacial blue.
const ABOVE_TRIS = Object.freeze([
  ["W0", "A0", "W1", 0.88],
  ["A0", "P0", "A1", 0.96],
  ["A0", "A1", "W1", 0.72],
  ["P0", "P1", "A1", 0.98],
  ["A1", "P1", "A2", 0.56],
  ["A1", "A2", "W2", 0.82],
  ["W1", "A1", "W2", 0.64],
  ["P1", "P2", "A2", 0.36],
  ["A2", "P2", "A3", 0.48],
  ["A2", "A3", "W3", 0.28],
  ["W2", "A2", "W3", 0.42],
  ["A3", "A4", "W3", 0.62],
  ["A4", "W4", "W3", 0.22],
]);

const ABOVE_OUTLINE = Object.freeze(["W0", "A0", "P0", "P1", "P2", "A3", "A4", "W4"]);

// Exact shared-vertex submerged iceberg mass (u in [-1, 1], v in [0, 1]).
const BELOW_VERTS = Object.freeze({
  U0: [-0.94, 0],
  U1: [-0.46, 0],
  U2: [-0.06, 0],
  U3: [0.38, 0],
  U4: [0.9, 0],
  B0: [-0.98, 0.24],
  B1: [-0.52, 0.3],
  B2: [-0.08, 0.26],
  B3: [0.36, 0.32],
  B4: [0.84, 0.22],
  C0: [-0.68, 0.58],
  C1: [-0.26, 0.62],
  C2: [0.18, 0.56],
  C3: [0.6, 0.6],
  D0: [-0.36, 0.82],
  D1: [0.06, 0.8],
  D2: [0.34, 0.83],
  K0: [-0.04, 1.0],
});

// [v1, v2, v3, tone] where higher tone = brighter refracted cyan-blue, lower = deeper cobalt shadow.
const BELOW_TRIS = Object.freeze([
  ["U0", "U1", "B0", 0.72],
  ["U1", "B1", "B0", 0.58],
  ["U1", "U2", "B1", 0.84],
  ["U2", "B2", "B1", 0.64],
  ["U2", "U3", "B2", 0.46],
  ["U3", "B3", "B2", 0.34],
  ["U3", "U4", "B3", 0.54],
  ["U4", "B4", "B3", 0.26],
  ["B0", "B1", "C0", 0.52],
  ["B1", "B2", "C0", 0.7],
  ["B2", "C1", "C0", 0.44],
  ["B2", "B3", "C1", 0.58],
  ["B3", "C2", "C1", 0.32],
  ["B3", "B4", "C2", 0.46],
  ["B4", "C3", "C2", 0.2],
  ["C0", "C1", "D0", 0.42],
  ["C1", "C2", "D0", 0.54],
  ["C2", "D1", "D0", 0.28],
  ["C2", "C3", "D1", 0.38],
  ["C3", "D2", "D1", 0.16],
  ["D0", "D1", "K0", 0.34],
  ["D1", "D2", "K0", 0.14],
]);

const BELOW_OUTLINE = Object.freeze(["U0", "B0", "C0", "D0", "K0", "D2", "C3", "B4", "U4"]);

function mapPoint([u, v], cx, waterY, scaleY) {
  return [roundCoordinate(cx + u * ICEBERG.halfWidth), roundCoordinate(waterY + v * scaleY)];
}

// Finds the leftmost (side === "left") or rightmost (side === "right") x coordinate where a polygon outline crosses y.
function outlineXAtY(points, targetY, side) {
  const hits = [];
  for (let i = 0; i < points.length; i++) {
    const [x1, y1] = points[i];
    const [x2, y2] = points[(i + 1) % points.length];
    if ((y1 <= targetY && y2 >= targetY) || (y2 <= targetY && y1 >= targetY)) {
      if (Math.abs(y2 - y1) < 1e-6) continue;
      const t = (targetY - y1) / (y2 - y1);
      hits.push(x1 + t * (x2 - x1));
    }
  }
  if (!hits.length) return null;
  return roundCoordinate(side === "left" ? Math.min(...hits) : Math.max(...hits));
}

function measureCard(card, measureText) {
  const badgeDim = badgeDimensions(ICEBERG.cardBadgeSize).badgeSize;
  const textMax = ICEBERG.cardWidth - ICEBERG.cardPadX * 2 - badgeDim - ICEBERG.cardBadgeGap;
  const textCap = ICEBERG.cardWordCap - ICEBERG.cardPadX * 2 - badgeDim - ICEBERG.cardBadgeGap;
  const titleBlock = wrapTitleBlock(
    { title: card.title, description: card.description },
    { maxWidth: textMax, wordCap: textCap, measureText, style: CARD_TEXT_STYLE },
  );
  const width = Math.ceil(ICEBERG.cardPadX * 2 + badgeDim + ICEBERG.cardBadgeGap + titleBlock.width);
  const height = Math.ceil(ICEBERG.cardPadY * 2 + Math.max(badgeDim, titleBlock.height));
  return { card, titleBlock, width, height, badgeDim };
}

export function layoutIceberg({ aboveLabel, belowLabel, cards }, measureText) {
  const aboveCards = cards.filter((item) => item.layer === "above").map((item) => measureCard(item, measureText));
  const belowCards = cards.filter((item) => item.layer === "below").map((item) => measureCard(item, measureText));

  const cardWidth = Math.ceil(Math.max(ICEBERG.cardWidth, ...[...aboveCards, ...belowCards].map((item) => item.width)));
  const aboveCardH = Math.max(...aboveCards.map((item) => item.height));
  const belowCardH = Math.max(...belowCards.map((item) => item.height));

  const abovePill = measurePill(aboveLabel, { size: "sm", measureText });
  const belowPill = measurePill(belowLabel, { size: "sm", measureText });
  const markerReach = markerExtent(ICEBERG.markerSize);

  // Horizontal layout: [oceanPadX] [leftCard] [leaderGap] [iceberg 2*halfWidth] [leaderGap] [rightCard] [oceanPadX].
  const leftCardX = ICEBERG.oceanPadX;
  const cx = roundCoordinate(leftCardX + cardWidth + ICEBERG.leaderGap + ICEBERG.halfWidth);
  const rightCardX = roundCoordinate(cx + ICEBERG.halfWidth + ICEBERG.leaderGap);
  const totalWidth = Math.ceil(rightCardX + cardWidth + ICEBERG.oceanPadX);

  // Vertical layout around the waterline waterY.
  const aboveNeeded = Math.max(ICEBERG.aboveHeight, aboveCardH + abovePill.height + ICEBERG.zonePillGap + 18);
  const waterY = roundCoordinate(aboveNeeded + 6);

  const belowRows = Math.ceil(belowCards.length / 2);
  const belowCardsHeight = belowRows * belowCardH + Math.max(0, belowRows - 1) * ICEBERG.rowGap;
  const belowHeight = Math.max(ICEBERG.belowHeight, ICEBERG.oceanPadTop + belowCardsHeight + ICEBERG.oceanPadBottom);
  const oceanHeight = Math.ceil(belowHeight + 12);
  const totalHeight = Math.ceil(waterY + oceanHeight);

  const aboveVerts = Object.fromEntries(Object.entries(ABOVE_VERTS).map(([k, pt]) => [k, mapPoint(pt, cx, waterY, ICEBERG.aboveHeight)]));
  const belowVerts = Object.fromEntries(Object.entries(BELOW_VERTS).map(([k, pt]) => [k, mapPoint(pt, cx, waterY, ICEBERG.belowHeight)]));
  const abovePoly = ABOVE_OUTLINE.map((k) => aboveVerts[k]);
  const belowPoly = BELOW_OUTLINE.map((k) => belowVerts[k]);

  // Place 2 above-waterline cards (left and right of the peak), anchoring markers on the exact painted peak contour.
  const aboveCardY = roundCoordinate(waterY - abovePill.height - ICEBERG.zonePillGap - 14 - aboveCardH);
  const placedAbove = aboveCards.map((item, index) => {
    const left = index === 0;
    const x = left ? leftCardX : rightCardX;
    const y = aboveCardY;
    const midY = roundCoordinate(y + aboveCardH / 2);
    const contourX = outlineXAtY(abovePoly, midY, left ? "left" : "right");
    const anchorX = contourX ?? roundCoordinate(cx + (left ? -0.45 : 0.35) * ICEBERG.halfWidth);
    const cardEdgeX = left ? roundCoordinate(x + cardWidth) : x;
    return {
      ...item,
      layer: "above",
      left,
      x,
      y,
      width: cardWidth,
      height: aboveCardH,
      connectorStartX: cardEdgeX,
      connectorEndX: roundCoordinate(left ? anchorX - markerReach : anchorX + markerReach),
      anchorX,
      anchorY: midY,
    };
  });

  // Place 2 or 4 below-waterline cards, anchoring markers on the exact painted submerged contour.
  const belowStartY = roundCoordinate(waterY + ICEBERG.oceanPadTop + 8);
  const placedBelow = belowCards.map((item, index) => {
    const row = Math.floor(index / 2);
    const left = index % 2 === 0;
    const indent = row > 0 ? ICEBERG.deepIndent : 0;
    const x = roundCoordinate(left ? leftCardX + indent : rightCardX - indent);
    const y = roundCoordinate(belowStartY + row * (belowCardH + ICEBERG.rowGap));
    const midY = roundCoordinate(y + belowCardH / 2);
    const contourX = outlineXAtY(belowPoly, midY, left ? "left" : "right");
    const anchorX = contourX ?? roundCoordinate(cx + (left ? -0.6 : 0.6) * ICEBERG.halfWidth);
    const cardEdgeX = left ? roundCoordinate(x + cardWidth) : x;
    return {
      ...item,
      layer: "below",
      left,
      x,
      y,
      width: cardWidth,
      height: belowCardH,
      connectorStartX: cardEdgeX,
      connectorEndX: roundCoordinate(left ? anchorX - markerReach : anchorX + markerReach),
      anchorX,
      anchorY: midY,
    };
  });

  // Gentle organic waterline wave spanning cleanly between the ocean panel's top corner radii.
  const waveSamples = 40;
  const waveStartX = ICEBERG.oceanRadius;
  const waveEndX = totalWidth - ICEBERG.oceanRadius;
  const wavePoints = Array.from({ length: waveSamples + 1 }, (_, i) => {
    const t = i / waveSamples;
    const x = roundCoordinate(waveStartX + (waveEndX - waveStartX) * t);
    const dy = Math.sin(t * Math.PI * 6) * 1.8 * Math.sin(t * Math.PI);
    return [x, roundCoordinate(waterY + dy)];
  });

  return {
    width: totalWidth,
    height: totalHeight,
    cx,
    waterY,
    oceanHeight,
    abovePill,
    belowPill,
    abovePillX: ICEBERG.oceanPadX,
    abovePillY: roundCoordinate(waterY - ICEBERG.zonePillGap - abovePill.height),
    belowPillX: ICEBERG.oceanPadX,
    belowPillY: roundCoordinate(waterY + ICEBERG.zonePillGap),
    cards: [...placedAbove, ...placedBelow],
    aboveVerts,
    belowVerts,
    wavePoints,
  };
}

function triString(verts, [a, b, c]) {
  return [verts[a], verts[b], verts[c]].map(([x, y]) => `${x},${y}`).join(" ");
}

function outlineString(verts, keys) {
  return keys.map((key) => verts[key].join(",")).join(" ");
}

export function IcebergBody({ layout, options = {} }) {
  const theme = useTheme();
  const baseAccent = options.accent ?? theme.colors.accent;
  const [lightRole, shadeRole] = theme.mode === "dark"
    ? [theme.colors.strong, theme.colors.surface]
    : [theme.colors.surface, theme.colors.strong];

  const oceanTop = mixHex(accentTint(baseAccent, theme), baseAccent, theme.mode === "dark" ? 0.14 : 0.08);
  const oceanBottom = mixHex(accentTint(baseAccent, theme), baseAccent, theme.mode === "dark" ? 0.34 : 0.22);
  const oceanGradId = scopedId("iceberg-ocean", [oceanTop, oceanBottom, layout.waterY, layout.oceanHeight]);
  const wavePath = `M${layout.wavePoints.map(([x, y]) => `${x} ${y}`).join("L")}`;

  // Facet fill helpers: above-water crisp snow/ice facets; below-water refracted depth-shaded facets.
  const aboveFacetFill = (lightWeight) => mixHex(baseAccent, lightRole, theme.mode === "dark" ? 0.35 + lightWeight * 0.55 : 0.32 + lightWeight * 0.66);
  const belowFacetFill = (tone) => (
    tone >= 0.5
      ? mixHex(baseAccent, lightRole, theme.mode === "dark" ? (tone - 0.5) * 0.45 : (tone - 0.5) * 0.68)
      : mixHex(baseAccent, shadeRole, (0.5 - tone) * 0.92)
  );

  return (
    <g className="layers-iceberg-surface-subsurface">
      <defs>
        <linearGradient id={oceanGradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={oceanTop} />
          <stop offset="100%" stopColor={oceanBottom} />
        </linearGradient>
      </defs>

      <rect
        x={0}
        y={layout.waterY}
        width={layout.width}
        height={layout.oceanHeight}
        rx={ICEBERG.oceanRadius}
        fill={`url(#${oceanGradId})`}
        stroke={mixHex(baseAccent, theme.colors.edge, 0.65)}
        strokeWidth={LINE_WIDTHS.hairline}
      />

      <g className="iceberg-submerged">
        <polygon points={outlineString(layout.belowVerts, BELOW_OUTLINE)} fill={belowFacetFill(0.35)} />
        {BELOW_TRIS.map(([a, b, c, tone], index) => (
          <polygon key={`b-${index}`} points={triString(layout.belowVerts, [a, b, c])} fill={belowFacetFill(tone)} />
        ))}
        <line
          x1={layout.belowVerts.U0[0]}
          y1={roundCoordinate(layout.waterY + 2)}
          x2={layout.belowVerts.U4[0]}
          y2={roundCoordinate(layout.waterY + 2)}
          stroke={lightRole}
          strokeOpacity={theme.mode === "dark" ? 0.25 : 0.65}
          strokeWidth={2}
          strokeLinecap="round"
        />
      </g>

      <g className="iceberg-peak">
        <polygon points={outlineString(layout.aboveVerts, ABOVE_OUTLINE)} fill={aboveFacetFill(0.65)} />
        {ABOVE_TRIS.map(([a, b, c, weight], index) => (
          <polygon key={`a-${index}`} points={triString(layout.aboveVerts, [a, b, c])} fill={aboveFacetFill(weight)} />
        ))}
        <polygon
          points={outlineString(layout.aboveVerts, ABOVE_OUTLINE)}
          fill="none"
          stroke={mixHex(baseAccent, theme.colors.edge, 0.55)}
          strokeWidth={LINE_WIDTHS.hairline}
          strokeLinejoin="round"
        />
      </g>

      <path
        d={wavePath}
        fill="none"
        stroke={mixHex(baseAccent, lightRole, 0.35)}
        strokeWidth={2}
        strokeLinecap="round"
      />

      <Pill pill={layout.abovePill} x={layout.abovePillX} y={layout.abovePillY} color={baseAccent} />
      <Pill pill={layout.belowPill} x={layout.belowPillX} y={layout.belowPillY} color={baseAccent} variant="solid" />

      {layout.cards.map((item, index) => {
        const isBelow = item.layer === "below";
        const badgeColor = isBelow ? mixHex(baseAccent, shadeRole, 0.14) : baseAccent;
        const badgeX = roundCoordinate(item.x + ICEBERG.cardPadX);
        const badgeY = roundCoordinate(item.y + ICEBERG.cardPadY);
        const textX = roundCoordinate(badgeX + item.badgeDim + ICEBERG.cardBadgeGap);
        const textY = roundCoordinate(item.y + (item.height - item.titleBlock.height) / 2);

        return (
          <g key={`card-${index}`} className={`iceberg-callout iceberg-callout-${item.layer}`}>
            <Connector
              x1={item.connectorStartX}
              y1={item.anchorY}
              x2={item.connectorEndX}
              y2={item.anchorY}
              lineWidth={LINE_WIDTHS.light}
              color={isBelow ? mixHex(baseAccent, theme.colors.line, 0.5) : undefined}
            />
            <Marker x={item.anchorX} y={item.anchorY} size={ICEBERG.markerSize} kind="ring" color={badgeColor} />
            <Surface
              x={item.x}
              y={item.y}
              width={item.width}
              height={item.height}
              fill={theme.colors.surface}
              border={theme.colors.edge}
              lift={theme.mode === "dark" ? false : "sm"}
            />
            <Badge
              icon={item.card.icon}
              size={ICEBERG.cardBadgeSize}
              shape="square"
              x={badgeX}
              y={badgeY}
              color={badgeColor}
              shell={true}
              borderStyle="subtle"
            />
            <TitleBlock titleBlock={item.titleBlock} x={textX} y={textY} anchor="start" />
          </g>
        );
      })}
    </g>
  );
}

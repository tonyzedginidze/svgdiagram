import React from "react";
import {
  Badge,
  Connector,
  LINE_WIDTHS,
  Marker,
  SolidShadow,
  StyleShape,
  TITLE_BLOCK_STYLE,
  TYPE_SCALE,
  TextLines,
  TitleBlock,
  badgeDimensions,
  evenCeil,
  itemColors,
  markerExtent,
  measureBadgeLabel,
  mixHex,
  prismFaceFills,
  rampColors,
  roundCoordinate,
  scopedId,
  styleGeometry,
  styleText,
  useTheme,
  wordFitWidth,
  wrapLines,
  wrapTitleBlock,
} from "svgdiagram-ai/kit";

// Orthographic view from slightly above: a horizontal circle of radius r projects to an ellipse r wide and r * tilt tall.
const VIEW = Object.freeze({ tilt: 0.22, segments: 44, wallSegments: 28 });

// Frustum ring proportions: outer cone tapers linearly from topRadius at tier 0's top to bottomRadius at the last tier's
// bottom; rimRatio sets wall thickness relative to top outer radius (clamped at minRim so narrow rings stay crisp).
const RING = Object.freeze({
  topRadius: 164,
  bottomRadius: 68,
  height: 46,
  minGap: 14,
  rimRatio: 0.095,
  minRim: 10,
  shadowScale: 0.9,
  shadowDrop: 5,
  badgeSize: "sm",
});

// Right-side horizontal callouts: start dot sits flankGap past each ring's right wall, leader meets an aligned column of
// ringed markers minLeader past the widest ring, and the title-and-description column sits textGap beyond the markers.
const CALLOUT_LANE = Object.freeze({
  flankGap: 12,
  minLeader: 44,
  textGap: 14,
  maxWidth: 276,
  markerSize: "md",
  dotHead: Object.freeze({ length: 6, halfWidth: 6 }),
});

// Quiet schematic scale note centered under the bottom ring.
const NOTE = Object.freeze({ gap: 14, text: "Schematic shape" });

const MARGIN = 6;

function ellipseArc(cx, cy, radius, fromAngle, toAngle, steps) {
  const ry = radius * VIEW.tilt;
  return Array.from({ length: steps + 1 }, (_, index) => {
    const angle = fromAngle + ((toAngle - fromAngle) * index) / steps;
    return [roundCoordinate(cx + radius * Math.cos(angle)), roundCoordinate(cy + ry * Math.sin(angle))];
  });
}

function fullEllipse(cx, cy, radius, steps = VIEW.segments) {
  const ry = radius * VIEW.tilt;
  return Array.from({ length: steps }, (_, index) => {
    const angle = (index * 2 * Math.PI) / steps;
    return [roundCoordinate(cx + radius * Math.cos(angle)), roundCoordinate(cy + ry * Math.sin(angle))];
  });
}

function pathOf(points) {
  return `M${points.map(([x, y]) => `${x} ${y}`).join("L")}Z`;
}

// One tapered hollow 3D frustum ring centered on cx from yTop to yBot. Exact silhouette tangency on a conical frustum
// wraps slightly past the equator by aTan, so the outer wall meets the top rim without a pinch or seam.
function frustumRingGeometry(cx, yTop, yBot, outerTop, outerBot) {
  const height = yBot - yTop;
  const rim = Math.max(RING.minRim, Math.round(outerTop * RING.rimRatio));
  const innerTop = outerTop - rim;
  const innerBot = outerBot - rim;
  const slope = (outerTop - outerBot) / height;
  const sinTan = -Math.min(0.35, (VIEW.tilt / Math.sqrt(1 - VIEW.tilt * VIEW.tilt)) * slope);
  const aTan = Math.asin(sinTan);

  const topFront = ellipseArc(cx, yTop, outerTop, aTan, Math.PI - aTan, VIEW.wallSegments);
  const botFront = ellipseArc(cx, yBot, outerBot, Math.PI - aTan, aTan, VIEW.wallSegments);
  const outerWall = [...topFront, ...botFront];
  const topOuter = fullEllipse(cx, yTop, outerTop);
  const topInner = fullEllipse(cx, yTop, innerTop);

  // Back concave inner wall visible through the top elliptical opening.
  const innerBackTop = ellipseArc(cx, yTop, innerTop, Math.PI, 2 * Math.PI, VIEW.wallSegments);
  const innerBackBot = ellipseArc(cx, yBot, innerBot, 2 * Math.PI, Math.PI, VIEW.wallSegments);
  const innerBackWall = [...innerBackTop, ...innerBackBot];

  const shadowRadius = outerBot * RING.shadowScale;
  const shadow = fullEllipse(cx, yBot + RING.shadowDrop, shadowRadius, 36);

  const frontTopY = yTop + outerTop * VIEW.tilt;
  const frontBotY = yBot + outerBot * VIEW.tilt;
  const badgeCenterY = roundCoordinate((frontTopY + frontBotY) / 2);
  const flankMidX = cx + (outerTop + outerBot) / 2;
  const anchorY = roundCoordinate((yTop + yBot) / 2);

  return {
    yTop,
    yBot,
    outerTop,
    outerBot,
    outerWall,
    topOuter,
    topInner,
    topFront,
    innerBackTop,
    innerBackWall,
    shadow,
    badgeCenterY,
    flankMidX,
    anchorY,
  };
}

export function layoutHollowRingFunnel({ stages }, measureText, options, label) {
  const { padding, gap } = styleGeometry(options);
  const text = styleText(options);
  const blockStyle = { ...TITLE_BLOCK_STYLE, title: text.title, description: TYPE_SCALE.small };
  const badgeSize = badgeDimensions(RING.badgeSize).badgeSize;
  const markerReach = markerExtent(CALLOUT_LANE.markerSize, "ring");

  const blocks = stages.map((stage) => {
    const maxWidth = Math.max(
      CALLOUT_LANE.maxWidth,
      wordFitWidth(stage.title, text.title, { maxWidth: CALLOUT_LANE.maxWidth, wordCap: Infinity, measureText }),
      wordFitWidth(stage.description, TYPE_SCALE.small, { maxWidth: CALLOUT_LANE.maxWidth, wordCap: Infinity, measureText }),
    );
    return wrapTitleBlock({ title: stage.title, description: stage.description }, {
      maxWidth,
      measureText,
      style: blockStyle,
    });
  });

  const badgeLabels = stages.map((_, index) => measureBadgeLabel(String(index + 1), { size: RING.badgeSize, measureText }));

  // Shared vertical pitch guarantees every callout block clears its neighbor by at least gap while staying dead-level
  // with its ring's right flank.
  const adjacentBlockPitch = blocks.slice(1).map((block, index) => Math.ceil((blocks[index].height + block.height) / 2 + gap));
  const pitch = evenCeil(Math.max(RING.height + Math.max(RING.minGap, Math.round(gap * 0.85)), ...adjacentBlockPitch));

  const count = stages.length;
  const stackHeight = (count - 1) * pitch + RING.height;
  const coneRadiusAt = (y) => RING.topRadius - ((RING.topRadius - RING.bottomRadius) * y) / stackHeight;

  const cx = roundCoordinate(MARGIN + padding + RING.topRadius);
  const markerX = roundCoordinate(cx + RING.topRadius + CALLOUT_LANE.minLeader);
  const textX = roundCoordinate(markerX + markerReach + CALLOUT_LANE.textGap);
  const lineEndX = roundCoordinate(markerX - markerReach);

  const firstTopRy = RING.topRadius * VIEW.tilt;
  const topClearance = Math.max(firstTopRy, blocks[0].height / 2 - RING.height / 2);
  const firstYTop = roundCoordinate(MARGIN + padding + topClearance);

  const rings = stages.map((_, index) => {
    const yOffset = index * pitch;
    const yTop = firstYTop + yOffset;
    const yBot = yTop + RING.height;
    const outerTop = coneRadiusAt(yOffset);
    const outerBot = coneRadiusAt(yOffset + RING.height);
    const geometry = frustumRingGeometry(cx, yTop, yBot, outerTop, outerBot);
    const block = blocks[index];
    const lineStartX = roundCoordinate(geometry.flankMidX + CALLOUT_LANE.flankGap);
    return {
      index,
      ...geometry,
      badgeLabel: badgeLabels[index],
      badgeX: roundCoordinate(cx - badgeSize / 2),
      badgeY: roundCoordinate(geometry.badgeCenterY - badgeSize / 2),
      lineStartX,
      lineEndX,
      block,
      blockY: roundCoordinate(geometry.anchorY - block.height / 2),
    };
  });

  const lastRing = rings.at(-1);
  const funnelBottom = Math.max(
    lastRing.yBot + lastRing.outerBot * VIEW.tilt,
    lastRing.shadow.reduce((max, [, y]) => Math.max(max, y), -Infinity),
  );
  const note = wrapLines(label(NOTE.text), { measureText, style: TYPE_SCALE.small, maxWidth: RING.topRadius * 2 });
  const noteY = roundCoordinate(funnelBottom + NOTE.gap);

  const maxRight = Math.max(cx + RING.topRadius, ...rings.map((ring) => textX + ring.block.width));
  const maxBottom = Math.max(noteY + note.height, ...rings.map((ring) => ring.blockY + ring.block.height));

  return {
    width: evenCeil(maxRight + padding + MARGIN),
    height: evenCeil(maxBottom + padding + MARGIN),
    cx,
    markerX,
    textX,
    rings,
    note,
    noteY,
  };
}

export function HollowRingFunnelBody({ layout, options }) {
  const theme = useTheme();
  const { colors } = theme;
  const count = layout.rings.length;
  const accent = options.accent ?? colors.accent;
  const tierColors = options.colors === "palette"
    ? itemColors(count, { colors: "palette", palette: options.palette || colors.palette })
    : rampColors(accent, count, { faintest: 0.52, deepest: 0.0, theme });

  const paint = styleGeometry({ ...options, cardFill: "solid", borderWeight: "none", shadow: "none", spacing: "compact" });
  const dark = theme.mode === "dark";
  const deepMixTarget = dark ? colors.surface : colors.strong;

  // Paint bottom to top so upper frustum rings cleanly sit above lower ones.
  const paintedRings = [...layout.rings].reverse();

  return (
    <g>
      {paintedRings.map((ring) => {
        const baseColor = tierColors[ring.index];
        const fills = prismFaceFills(baseColor, theme);
        const bowlDeep = mixHex(baseColor, deepMixTarget, dark ? 0.56 : 0.48);
        const innerWallColor = mixHex(baseColor, bowlDeep, 0.45);
        const badgeColor = mixHex(baseColor, deepMixTarget, dark ? 0.45 : 0.52);
        const openingClipId = scopedId("ring-opening", [layout.cx, ring.yTop, ring.outerTop]);
        const mirroredInnerWall = ring.innerBackWall.map(([x, y]) => [roundCoordinate(layout.cx * 2 - x), y]);

        return (
          <g key={`ring-${ring.index}`}>
            <SolidShadow kind="contact" points={ring.shadow} />
            <StyleShape points={ring.outerWall} color={baseColor} treatment={paint} radius={0} light="round" />
            <StyleShape points={ring.topOuter} color={fills.top} treatment={paint} radius={0} />
            <defs>
              <clipPath id={openingClipId}>
                <path d={pathOf(ring.topInner)} />
              </clipPath>
            </defs>
            <path d={pathOf(ring.topInner)} fill={bowlDeep} />
            <g clipPath={`url(#${openingClipId})`}>
              <g transform={`matrix(-1 0 0 1 ${roundCoordinate(layout.cx * 2)} 0)`}>
                <StyleShape points={mirroredInnerWall} color={innerWallColor} treatment={paint} radius={0} light="round" />
              </g>
            </g>
            {!dark && (
              <>
                <polyline
                  points={ring.topFront.map((point) => point.join(",")).join(" ")}
                  fill="none"
                  stroke={colors.surface}
                  strokeOpacity={0.55}
                  strokeWidth={1}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <polyline
                  points={ring.innerBackTop.map((point) => point.join(",")).join(" ")}
                  fill="none"
                  stroke={colors.strong}
                  strokeOpacity={0.18}
                  strokeWidth={1}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </>
            )}
            <Badge
              x={ring.badgeX}
              y={ring.badgeY}
              size={RING.badgeSize}
              radius="full"
              label={ring.badgeLabel}
              color={badgeColor}
              variant="solid"
              shell={false}
              borderStyle="none"
            />
          </g>
        );
      })}

      {layout.rings.map((ring) => {
        const tierColor = tierColors[ring.index];
        return (
          <g key={`callout-${ring.index}`}>
            <Connector
              x1={ring.lineStartX}
              y1={ring.anchorY}
              x2={ring.lineEndX}
              y2={ring.anchorY}
              startHead={CALLOUT_LANE.dotHead}
              headStyle="dot"
              color={tierColor}
              lineWidth={LINE_WIDTHS.light}
            />
            <Marker
              x={layout.markerX}
              y={ring.anchorY}
              size={CALLOUT_LANE.markerSize}
              kind="ring"
              color={tierColor}
            />
            <TitleBlock
              titleBlock={ring.block}
              x={layout.textX}
              y={ring.blockY}
              anchor="start"
            />
          </g>
        );
      })}

      <TextLines
        textLines={layout.note}
        x={layout.cx}
        y={layout.noteY}
        anchor="middle"
        textColor={colors.muted}
      />
    </g>
  );
}

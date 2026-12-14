import React from "react";
import {
  Badge, TYPE_SCALE, TextLines, badgeDimensions, evenCeil, offsetBand, roundCoordinate,
  scopedId, styleText, useTheme, wordFitWidth, wrapLines,
} from "svgdiagram-ai/kit";

// Braided ribbon band dimensions, weave seams, and curve sampling density.
const RIBBON = Object.freeze({
  width: 24,          // full ribbon thickness
  halfWidth: 12,      // half ribbon thickness for offsetBand
  seam: 3,            // transparent knockout gap on each side of an over-passing strand
  shadowSpread: 5,    // subtle cast-shadow crease width on the under-passing strand
  cubicTension: 0.42, // vertical handle fraction for crossing S-curves
  archSamples: 32,    // sample count per 180-degree stadium arch
  crossSamples: 28,   // sample count per crossing transition
  exitSamples: 20,    // sample count per 90-degree exit quarter-turn
  maskTrim: 0.08,     // trim fraction at both ends of a crossing mask segment
});

// Vertical stadium bays enclosed between the two braided strands.
const BAY = Object.freeze({
  minInnerWidth: 132, // minimum inner width between ribbon walls
  probedInnerWidth: 164, // preferred width for probing stage title wrapping
  crossingSpread: 28, // horizontal span across each X-crossing (pitch = 2 * R + crossingSpread)
  straightHalf: 46,   // minimum vertical half-distance between top and bottom arch centers
  panelInset: 7,      // breathing gap between inner ribbon edge and inner stadium panel
  panelPadX: 12,      // horizontal padding for stage title inside the stadium panel
  titleBadgeGap: 14,  // vertical gap between stage title and icon Badge
  badgeSize: "lg",    // crisp 48px icon badge centered inside each bay
});

// Curved exit turns and bold arrowheads on the left and right ends.
const ARROW = Object.freeze({
  exitRadiusInset: 12, // exit quarter-turn radius = archRadius - exitRadiusInset
  shaftRun: 10,        // short horizontal shaft before each arrowhead base
  headLength: 26,      // arrowhead length from base to tip
  barb: 11,            // barb overhang past each side of the ribbon shaft
  cornerRadius: 3,     // subtle rounding on arrowhead barbs and tip
});

// Stream endpoint labels aligned flush beside the four outer arrowheads.
const ENDPOINT = Object.freeze({
  gap: 14,            // horizontal gap between arrowhead tip and label text
  maxWidth: 144,      // default wrap width for endpoint labels
});

// Stage description columns centered directly beneath each stadium bay.
const DESC = Object.freeze({
  topGap: 16,         // vertical gap below the bottom outer edge of the arches
  gutter: 18,         // minimum horizontal separation between adjacent description columns
  maxWidth: 168,      // maximum wrap width for stage descriptions
});

// Outer diagram margin.
const FRAME = Object.freeze({
  pad: 14,
});

const fmt = (x, y) => `${roundCoordinate(x)} ${roundCoordinate(y)}`;

function sampleArc(cx, cy, radius, startAngle, endAngle, steps) {
  const pts = [];
  for (let i = 0; i <= steps; i++) {
    const a = startAngle + ((endAngle - startAngle) * i) / steps;
    pts.push([cx + radius * Math.cos(a), cy + radius * Math.sin(a)]);
  }
  return pts;
}

function sampleCubic(p0, p1, p2, p3, steps) {
  const pts = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const u = 1 - t;
    const x = u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0];
    const y = u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1];
    pts.push([x, y]);
  }
  return pts;
}

function appendSegment(target, segment) {
  const start = target.length === 0 ? 0 : 1;
  for (let i = start; i < segment.length; i++) {
    const prev = target[target.length - 1];
    const curr = segment[i];
    if (!prev || Math.hypot(curr[0] - prev[0], curr[1] - prev[1]) > 1e-4) {
      target.push(curr);
    }
  }
}

function polylinePath(points) {
  return points.map(([x, y], index) => `${index === 0 ? "M" : "L"}${fmt(x, y)}`).join("");
}

// Rounds a single corner B between incoming point A and outgoing point C by radius r.
function roundedCornerCommands(a, b, c, r) {
  const d1 = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const d2 = Math.hypot(c[0] - b[0], c[1] - b[1]);
  const cut = Math.min(r, d1 * 0.4, d2 * 0.4);
  const p1 = [b[0] - ((b[0] - a[0]) / d1) * cut, b[1] - ((b[1] - a[1]) / d1) * cut];
  const p2 = [b[0] + ((c[0] - b[0]) / d2) * cut, b[1] + ((c[1] - b[1]) / d2) * cut];
  return `L${fmt(p1[0], p1[1])}Q${fmt(b[0], b[1])} ${fmt(p2[0], p2[1])}`;
}

// Builds one continuous closed ribbon polygon with smoothly integrated left and right arrowheads.
function ribbonWithArrowheadsPath(centerline, halfWidth, leftTipX, rightTipX) {
  const { left, right } = offsetBand(centerline, halfWidth);
  const r = ARROW.cornerRadius;

  const lTop = left[0];
  const lBot = right[0];
  const lMidY = (lTop[1] + lBot[1]) / 2;
  const lBarbTop = [lTop[0], lTop[1] - ARROW.barb];
  const lBarbBot = [lBot[0], lBot[1] + ARROW.barb];
  const lTip = [leftTipX, lMidY];

  const rTop = left[left.length - 1];
  const rBot = right[right.length - 1];
  const rMidY = (rTop[1] + rBot[1]) / 2;
  const rBarbTop = [rTop[0], rTop[1] - ARROW.barb];
  const rBarbBot = [rBot[0], rBot[1] + ARROW.barb];
  const rTip = [rightTipX, rMidY];

  const parts = [`M${fmt(lTop[0], lTop[1])}`];
  for (let i = 1; i < left.length; i++) {
    parts.push(`L${fmt(left[i][0], left[i][1])}`);
  }

  // Right arrowhead (pointing right).
  parts.push(roundedCornerCommands(rTop, rBarbTop, rTip, r));
  parts.push(roundedCornerCommands(rBarbTop, rTip, rBarbBot, r));
  parts.push(roundedCornerCommands(rTip, rBarbBot, rBot, r));
  parts.push(`L${fmt(rBot[0], rBot[1])}`);

  // Return edge along right side of centerline.
  for (let i = right.length - 2; i >= 0; i--) {
    parts.push(`L${fmt(right[i][0], right[i][1])}`);
  }

  // Left arrowhead (pointing left).
  parts.push(roundedCornerCommands(lBot, lBarbBot, lTip, r));
  parts.push(roundedCornerCommands(lBarbBot, lTip, lBarbTop, r));
  parts.push(roundedCornerCommands(lTip, lBarbTop, lTop, r));
  parts.push("Z");

  return parts.join("");
}

// Builds Strand A's full centerline (starting top-left, going DOWN at crossing 0) plus each crossing's
// trimmed down-going centerline for clean over/under seam masks and cast-shadow creases.
function buildStrandGeometry({
  count, firstBayX, pitch, archRadius, exitRadius, straightHalf, midY, leftBaseX, rightBaseX,
}) {
  const spreadHalf = (pitch - 2 * archRadius) / 2;
  const topArchY = midY - straightHalf;
  const botArchY = midY + straightHalf;
  const leftTurnX = firstBayX - pitch / 2 - spreadHalf - exitRadius;
  const rightTurnX = firstBayX + (count - 1) * pitch + pitch / 2 + spreadHalf + exitRadius;
  const topArrowY = topArchY - exitRadius;
  const botArrowY = botArchY + exitRadius;
  const handle = 2 * straightHalf * RIBBON.cubicTension;

  const strandAPoints = [];
  const crossingSegments = [];

  // Left exit shaft + 90-degree quarter-turn into crossing 0 (top-left, going down).
  appendSegment(strandAPoints, [[leftBaseX, topArrowY], [leftTurnX, topArrowY]]);
  appendSegment(strandAPoints, sampleArc(leftTurnX, topArchY, exitRadius, -Math.PI / 2, 0, RIBBON.exitSamples));

  // Crossing k helper: downward or upward S-curve across crossing k.
  const crossSegment = (k, goingDown) => {
    const xCross = firstBayX - pitch / 2 + k * pitch;
    const x0 = xCross - spreadHalf;
    const x1 = xCross + spreadHalf;
    const y0 = goingDown ? topArchY : botArchY;
    const y1 = goingDown ? botArchY : topArchY;
    const dir = goingDown ? 1 : -1;
    return sampleCubic(
      [x0, y0],
      [x0, y0 + dir * handle],
      [x1, y1 - dir * handle],
      [x1, y1],
      RIBBON.crossSamples,
    );
  };

  const trimCrossing = (pts) => {
    const trim = Math.max(1, Math.floor(pts.length * RIBBON.maskTrim));
    return pts.slice(trim, pts.length - trim);
  };

  // Crossing 0: Strand A goes DOWN (OVER).
  const cross0 = crossSegment(0, true);
  appendSegment(strandAPoints, cross0);
  crossingSegments.push({ index: 0, overStrand: "A", path: polylinePath(trimCrossing(cross0)) });

  // Loop through all N stadium bays and crossings 1..N.
  for (let i = 0; i < count; i++) {
    const cx = firstBayX + i * pitch;
    const isBottom = i % 2 === 0;
    if (isBottom) {
      // Bottom semicircle from left (PI) counter-clockwise through PI/2 to right (0).
      appendSegment(strandAPoints, sampleArc(cx, botArchY, archRadius, Math.PI, 0, RIBBON.archSamples));
    } else {
      // Top semicircle from left (PI) clockwise through -PI/2 to right (0).
      appendSegment(strandAPoints, sampleArc(cx, topArchY, archRadius, -Math.PI, 0, RIBBON.archSamples));
    }

    const k = i + 1;
    const aGoesDown = !isBottom;
    const segA = crossSegment(k, aGoesDown);
    appendSegment(strandAPoints, segA);

    // At every crossing k, the DOWN-going strand passes OVER the UP-going strand.
    const overPts = aGoesDown ? segA : crossSegment(k, true);
    crossingSegments.push({
      index: k,
      overStrand: aGoesDown ? "A" : "B",
      path: polylinePath(trimCrossing(overPts)),
    });
  }

  // Right exit 90-degree quarter-turn + horizontal shaft.
  const oddCount = count % 2 === 1;
  if (oddCount) {
    // Ended crossing N going UP -> top-right exit.
    appendSegment(strandAPoints, sampleArc(rightTurnX, topArchY, exitRadius, Math.PI, (3 * Math.PI) / 2, RIBBON.exitSamples));
    appendSegment(strandAPoints, [[rightTurnX, topArrowY], [rightBaseX, topArrowY]]);
  } else {
    // Ended crossing N going DOWN -> bottom-right exit.
    appendSegment(strandAPoints, sampleArc(rightTurnX, botArchY, exitRadius, Math.PI, Math.PI / 2, RIBBON.exitSamples));
    appendSegment(strandAPoints, [[rightTurnX, botArrowY], [rightBaseX, botArrowY]]);
  }

  // Strand B is the exact vertical mirror of Strand A across midY.
  const strandBPoints = strandAPoints.map(([x, y]) => [x, 2 * midY - y]);

  return {
    strandAPoints,
    strandBPoints,
    crossingSegments,
    topArrowY,
    botArrowY,
    strandARightY: oddCount ? topArrowY : botArrowY,
    strandBRightY: oddCount ? botArrowY : topArrowY,
  };
}

export function layoutBraidedOpposingArrows({ strands, stages }, measureText, options) {
  const text = styleText(options);
  const count = stages.length;
  const badgePx = badgeDimensions(BAY.badgeSize).badgeSize;
  const titleStyle = text.title;

  // Measure the four stream endpoint labels.
  const endpointStyle = text.title;
  const measuredStrands = strands.map((strand, index) => ({
    index,
    leftLabel: wrapLines(strand.leftLabel, {
      style: endpointStyle,
      maxWidth: ENDPOINT.maxWidth,
      wordCap: Infinity,
      measureText,
    }),
    rightLabel: wrapLines(strand.rightLabel, {
      style: endpointStyle,
      maxWidth: ENDPOINT.maxWidth,
      wordCap: Infinity,
      measureText,
    }),
  }));

  // First pass: measure stage titles to determine shared stadium bay width and height.
  const panelInsets = 2 * (BAY.panelInset + BAY.panelPadX);
  const probeTitleWidth = BAY.probedInnerWidth - panelInsets;
  const initialTitles = stages.map((stage) => wrapLines(stage.title, {
    style: titleStyle,
    maxWidth: probeTitleWidth,
    wordCap: Infinity,
    measureText,
  }));
  const widestTitle = Math.max(...initialTitles.map((t) => t.width));
  const requiredDescriptionWidth = Math.max(...stages.map(({ description }) => wordFitWidth(description, TYPE_SCALE.body, {
    maxWidth: DESC.maxWidth, wordCap: Infinity, measureText,
  })));
  const innerWidth = evenCeil(Math.max(
    BAY.minInnerWidth, widestTitle + panelInsets, requiredDescriptionWidth + DESC.gutter - RIBBON.width - BAY.crossingSpread,
  ));

  const panelWidth = innerWidth - BAY.panelInset * 2;
  const textInnerWidth = panelWidth - BAY.panelPadX * 2;

  // Re-wrap titles at the exact inner stadium text width.
  const measuredTitles = stages.map((stage) => wrapLines(stage.title, {
    style: titleStyle,
    maxWidth: textInnerWidth,
    wordCap: textInnerWidth,
    measureText,
  }));
  const maxTitleHeight = Math.max(...measuredTitles.map((t) => t.height));

  // Size bay pitch and vertical straight section from measured content.
  const archRadius = innerWidth / 2 + RIBBON.halfWidth;
  const pitch = evenCeil(2 * archRadius + BAY.crossingSpread);
  const exitRadius = archRadius - ARROW.exitRadiusInset;

  const contentHeight = maxTitleHeight + BAY.titleBadgeGap + badgePx;
  const straightHalf = Math.max(BAY.straightHalf, Math.ceil(contentHeight / 2) + 4);
  const panelRadius = panelWidth / 2;
  const panelHeight = 2 * straightHalf + panelWidth;

  // Measure stage description columns beneath each bay.
  const descMaxWidth = Math.min(DESC.maxWidth, pitch - DESC.gutter);
  const measuredDescriptions = stages.map((stage) => wrapLines(stage.description, {
    style: TYPE_SCALE.body,
    maxWidth: descMaxWidth,
    wordCap: pitch - DESC.gutter,
    measureText,
  }));
  const maxDescHeight = Math.max(...measuredDescriptions.map((d) => d.height));

  // Horizontal layout in local coordinates relative to firstBayX = 0, then shift into positive bounds.
  const spreadHalf = (pitch - 2 * archRadius) / 2;
  const leftTurnLocalX = -pitch / 2 - spreadHalf - exitRadius;
  const leftBaseLocalX = leftTurnLocalX - ARROW.shaftRun;
  const leftTipLocalX = leftBaseLocalX - ARROW.headLength;
  const leftLabelRightLocalX = leftTipLocalX - ENDPOINT.gap;
  const leftLabelWidth = Math.max(...measuredStrands.map((s) => s.leftLabel.width));
  const minLocalX = leftLabelRightLocalX - leftLabelWidth;

  const rightTurnLocalX = (count - 1) * pitch + pitch / 2 + spreadHalf + exitRadius;
  const rightBaseLocalX = rightTurnLocalX + ARROW.shaftRun;
  const rightTipLocalX = rightBaseLocalX + ARROW.headLength;
  const rightLabelLeftLocalX = rightTipLocalX + ENDPOINT.gap;
  const rightLabelWidth = Math.max(...measuredStrands.map((s) => s.rightLabel.width));
  const maxLocalX = rightLabelLeftLocalX + rightLabelWidth;

  // Vertical bounds in local coordinates relative to midY = 0.
  const archOuterReach = straightHalf + archRadius + RIBBON.halfWidth;
  const arrowOuterReach = straightHalf + exitRadius + RIBBON.halfWidth + ARROW.barb;
  const leftTopHalfH = measuredStrands[0].leftLabel.height / 2;
  const leftBotHalfH = measuredStrands[1].leftLabel.height / 2;
  const rightTopHalfH = Math.max(measuredStrands[0].rightLabel.height, measuredStrands[1].rightLabel.height) / 2;

  const topArrowLocalY = -(straightHalf + exitRadius);
  const botArrowLocalY = straightHalf + exitRadius;

  const minLocalY = Math.min(
    -archOuterReach,
    -arrowOuterReach,
    topArrowLocalY - Math.max(leftTopHalfH, rightTopHalfH),
  );
  const descTopLocalY = archOuterReach + DESC.topGap;
  const maxLocalY = Math.max(
    archOuterReach,
    arrowOuterReach,
    botArrowLocalY + Math.max(leftBotHalfH, rightTopHalfH),
    descTopLocalY + maxDescHeight,
  );

  // Shift into final positive padded coordinates.
  const firstBayX = roundCoordinate(FRAME.pad - minLocalX);
  const midY = roundCoordinate(FRAME.pad - minLocalY);
  const shiftX = (x) => roundCoordinate(firstBayX + x);
  const shiftY = (y) => roundCoordinate(midY + y);

  const leftBaseX = shiftX(leftBaseLocalX);
  const leftTipX = shiftX(leftTipLocalX);
  const rightBaseX = shiftX(rightBaseLocalX);
  const rightTipX = shiftX(rightTipLocalX);

  const geom = buildStrandGeometry({
    count,
    firstBayX,
    pitch,
    archRadius,
    exitRadius,
    straightHalf,
    midY,
    leftBaseX,
    rightBaseX,
  });

  const strandAPath = ribbonWithArrowheadsPath(geom.strandAPoints, RIBBON.halfWidth, leftTipX, rightTipX);
  const strandBPath = ribbonWithArrowheadsPath(geom.strandBPoints, RIBBON.halfWidth, leftTipX, rightTipX);

  const descY = shiftY(descTopLocalY);

  const laidStages = stages.map((stage, index) => {
    const cx = roundCoordinate(firstBayX + index * pitch);
    const title = measuredTitles[index];
    const description = measuredDescriptions[index];
    const blockHeight = title.height + BAY.titleBadgeGap + badgePx;
    const blockTop = roundCoordinate(midY - blockHeight / 2);
    const badgeX = roundCoordinate(cx - badgePx / 2);
    const badgeY = roundCoordinate(blockTop + title.height + BAY.titleBadgeGap);
    return {
      index,
      cx,
      icon: stage.icon,
      panel: {
        x: roundCoordinate(cx - panelWidth / 2),
        y: roundCoordinate(midY - panelHeight / 2),
        width: panelWidth,
        height: panelHeight,
        radius: panelRadius,
      },
      title,
      titleX: cx,
      titleY: blockTop,
      badgeX,
      badgeY,
      description,
      descX: cx,
      descY,
    };
  });

  const leftLabelX = shiftX(leftLabelRightLocalX);
  const rightLabelX = shiftX(rightLabelLeftLocalX);

  const laidEndpoints = [
    {
      key: "strand-a-left",
      strand: "A",
      anchor: "end",
      x: leftLabelX,
      y: roundCoordinate(geom.topArrowY - measuredStrands[0].leftLabel.height / 2),
      textLines: measuredStrands[0].leftLabel,
    },
    {
      key: "strand-b-left",
      strand: "B",
      anchor: "end",
      x: leftLabelX,
      y: roundCoordinate(geom.botArrowY - measuredStrands[1].leftLabel.height / 2),
      textLines: measuredStrands[1].leftLabel,
    },
    {
      key: "strand-a-right",
      strand: "A",
      anchor: "start",
      x: rightLabelX,
      y: roundCoordinate(geom.strandARightY - measuredStrands[0].rightLabel.height / 2),
      textLines: measuredStrands[0].rightLabel,
    },
    {
      key: "strand-b-right",
      strand: "B",
      anchor: "start",
      x: rightLabelX,
      y: roundCoordinate(geom.strandBRightY - measuredStrands[1].rightLabel.height / 2),
      textLines: measuredStrands[1].rightLabel,
    },
  ];

  return {
    width: evenCeil(maxLocalX - minLocalX + FRAME.pad * 2),
    height: evenCeil(maxLocalY - minLocalY + FRAME.pad * 2),
    midY,
    strandA: {
      path: strandAPath,
      centerPath: polylinePath(geom.strandAPoints),
    },
    strandB: {
      path: strandBPath,
      centerPath: polylinePath(geom.strandBPoints),
    },
    crossings: geom.crossingSegments,
    stages: laidStages,
    endpoints: laidEndpoints,
  };
}

export function BraidedOpposingArrowsBody({ layout, options }) {
  const theme = useTheme();
  const { colors } = theme;
  const [colorA, colorB] = options.accents;
  const shaded = theme.mode !== "dark";

  const knockoutWidth = RIBBON.width + RIBBON.seam * 2;
  const shadowWidth = knockoutWidth + RIBBON.shadowSpread * 2;

  const crossingsOverA = layout.crossings.filter((c) => c.overStrand === "B");
  const crossingsOverB = layout.crossings.filter((c) => c.overStrand === "A");

  const idParts = [layout.width, layout.height, layout.stages.length, layout.midY];
  const maskAId = scopedId("braid-mask-a", idParts);
  const maskBId = scopedId("braid-mask-b", idParts);
  const clipAId = scopedId("braid-clip-a", idParts);
  const clipBId = scopedId("braid-clip-b", idParts);

  return (
    <g>
      <defs>
        <mask id={maskAId} maskUnits="userSpaceOnUse" x={0} y={0} width={layout.width} height={layout.height}>
          <rect x={0} y={0} width={layout.width} height={layout.height} fill="#ffffff" />
          {crossingsOverA.map((crossing) => (
            <path
              key={`cut-a-${crossing.index}`}
              d={crossing.path}
              fill="none"
              stroke="#000000"
              strokeWidth={knockoutWidth}
              strokeLinecap="butt"
            />
          ))}
        </mask>
        <mask id={maskBId} maskUnits="userSpaceOnUse" x={0} y={0} width={layout.width} height={layout.height}>
          <rect x={0} y={0} width={layout.width} height={layout.height} fill="#ffffff" />
          {crossingsOverB.map((crossing) => (
            <path
              key={`cut-b-${crossing.index}`}
              d={crossing.path}
              fill="none"
              stroke="#000000"
              strokeWidth={knockoutWidth}
              strokeLinecap="butt"
            />
          ))}
        </mask>
        <clipPath id={clipAId}>
          <path d={layout.strandA.path} />
        </clipPath>
        <clipPath id={clipBId}>
          <path d={layout.strandB.path} />
        </clipPath>
      </defs>

      {/* Quiet inner stadium chambers behind each stage's title and icon badge. */}
      {layout.stages.map((stage) => (
        <rect
          key={`bay-${stage.index}`}
          x={stage.panel.x}
          y={stage.panel.y}
          width={stage.panel.width}
          height={stage.panel.height}
          rx={stage.panel.radius}
          ry={stage.panel.radius}
          fill={colors.surface}
          stroke={colors.edge}
          strokeWidth={1}
        />
      ))}

      {/* Strand B with transparent seam knockouts where Strand A passes over, plus subtle cast-shadow creases. */}
      <g mask={`url(#${maskBId})`}>
        <path d={layout.strandB.path} fill={colorB} />
        {shaded && (
          <g clipPath={`url(#${clipBId})`}>
            {crossingsOverB.map((crossing) => (
              <path
                key={`shadow-b-${crossing.index}`}
                d={crossing.path}
                fill="none"
                stroke={colors.strong}
                strokeOpacity={0.14}
                strokeWidth={shadowWidth}
                strokeLinecap="butt"
              />
            ))}
          </g>
        )}
        {shaded && (
          <path
            d={layout.strandB.centerPath}
            fill="none"
            stroke={colors.surface}
            strokeOpacity={0.16}
            strokeWidth={2}
            strokeLinecap="round"
          />
        )}
      </g>

      {/* Strand A with transparent seam knockouts where Strand B passes over, plus subtle cast-shadow creases. */}
      <g mask={`url(#${maskAId})`}>
        <path d={layout.strandA.path} fill={colorA} />
        {shaded && (
          <g clipPath={`url(#${clipAId})`}>
            {crossingsOverA.map((crossing) => (
              <path
                key={`shadow-a-${crossing.index}`}
                d={crossing.path}
                fill="none"
                stroke={colors.strong}
                strokeOpacity={0.14}
                strokeWidth={shadowWidth}
                strokeLinecap="butt"
              />
            ))}
          </g>
        )}
        {shaded && (
          <path
            d={layout.strandA.centerPath}
            fill="none"
            stroke={colors.surface}
            strokeOpacity={0.16}
            strokeWidth={2}
            strokeLinecap="round"
          />
        )}
      </g>

      {/* Stage titles and icon badges centered inside each enclosed stadium bay, with descriptions below. */}
      {layout.stages.map((stage) => {
        const badgeColor = stage.index % 2 === 0 ? colorA : colorB;
        return (
          <g key={`stage-${stage.index}`}>
            <TextLines
              x={stage.titleX}
              y={stage.titleY}
              textLines={stage.title}
              anchor="middle"
              textColor={colors.strong}
            />
            <Badge
              x={stage.badgeX}
              y={stage.badgeY}
              icon={stage.icon}
              size={BAY.badgeSize}
              color={badgeColor}
            />
            <TextLines
              x={stage.descX}
              y={stage.descY}
              textLines={stage.description}
              anchor="middle"
              textColor={colors.muted}
            />
          </g>
        );
      })}

      {/* Four stream endpoint labels aligned flush beside each arrowhead. */}
      {layout.endpoints.map((endpoint) => (
        <TextLines
          key={endpoint.key}
          x={endpoint.x}
          y={endpoint.y}
          textLines={endpoint.textLines}
          anchor={endpoint.anchor}
          textColor={colors.strong}
        />
      ))}
    </g>
  );
}

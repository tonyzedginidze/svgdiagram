import React from "react";
import {
  Badge, Connector, Marker, Surface, TYPE_SCALE, TextLines, accentPaint, badgeDimensions,
  evenAngles, evenCeil, markerExtent, measureLines, mixHex, pointOnCircle, rampColors, roundCoordinate,
  seriesColors, styleText, textOn, useTheme, wordFitWidth, wrapLines,
} from "svgdiagram-ai/kit";

// Central hub medallion and quiet clockwise orbital flow ring.
const HUB = Object.freeze({
  minRadius: 50,         // minimum radius of the central hub disc
  maxTextWidth: 88,      // default wrap width for the central core label
  textPadding: 14,       // radial clearance around the wrapped center text corners
  innerRingInset: 6,     // inset for the fine inner concentric hairline inside the hub
  orbitOffset: 11,       // radial offset outside the hub for the clockwise orbital flow ring
  chevronLength: 5,      // half-length of each quiet clockwise directional chevron on the orbit ring
  chevronWidth: 3.2,     // half-width of each directional chevron
});

// Sculpted 3D beveled boomerang blade geometry in local (u radial, v tangential) coordinates.
const BLADE = Object.freeze({
  hubGap: 22,            // radial gap from the hub outer edge to the virtual elbow vertex
  wingLength: 74,        // straight-to-tip length of each tapered boomerang wing
  elbowHalfWidth: 16,    // half-thickness of the blade at its rounded elbow
  tipHalfWidth: 10,      // half-thickness of the blade at its rounded airfoil tip
  spineRadius: 15,       // circular arc radius rounding the central spine at the elbow
  arcSamples: 10,        // angular samples along the elbow arc for smooth bevel polygons
  wingSamples: 8,        // longitudinal samples along each tapered wing
  capSamples: 7,         // semicircular samples on each airfoil wing tip
  badgeOffset: 56,       // radial distance from the virtual elbow vertex to the cradled badge center
  badgeSize: "md",       // kit Badge size cradled inside each boomerang V-pocket
  extrudeDx: 1.5,        // horizontal offset of the machined underside thickness lip
  extrudeDy: 4,          // vertical offset of the machined underside thickness lip
  shadowDx: 3,           // horizontal offset of the soft flat ground contact shadow (light mode)
  shadowDy: 7.5,         // vertical offset of the soft flat ground contact shadow (light mode)
});

// Flanking stage text columns and horizontal leaders.
const COLUMN = Object.freeze({
  defaultWidth: 214,     // default wrap width for each flanking stage column
  leaderGap: 36,         // horizontal breathing space between rosette outer edge and flanking text
  rowGap: 20,            // minimum vertical gap between stacked stage blocks in a column
  numberPadX: 6,         // horizontal padding inside the compact step-number tag
  numberHeight: 18,      // height of the compact step-number tag beside each stage heading
  numberGap: 8,          // gap between the step-number tag and the stage title
  titleGap: 5,           // vertical gap between the stage title and its description
  badgeLeaderGap: 6,     // gap between the circular icon badge outer rim and the leader start
  textLeaderGap: 10,     // gap between the leader end marker and the stage heading block
});

// Outer body padding.
const CANVAS = Object.freeze({
  padX: 16,              // horizontal outer margin around the flanking columns
  padY: 18,              // vertical outer margin around the tallest element
});

const WING_HALF_ANGLES = Object.freeze({
  4: 46,
  5: 44,
  6: 42,
});

const stageNumber = (index) => String(index + 1).padStart(2, "0");
const pt = (x, y) => `${roundCoordinate(x)} ${roundCoordinate(y)}`;

function pathFromPoints(points, closed = true) {
  const body = points.map(([x, y], index) => `${index === 0 ? "M" : "L"}${pt(x, y)}`).join("");
  return closed ? `${body}Z` : body;
}

// Transform local boomerang (u outward radial, v clockwise tangential) to canvas (x, y).
function localToWorld(cx, cy, angleDeg, u, v) {
  const rad = (angleDeg * Math.PI) / 180;
  const sinA = Math.sin(rad);
  const cosA = Math.cos(rad);
  return [
    cx + u * sinA + v * cosA,
    cy - u * cosA + v * sinA,
  ];
}

// Build a sculpted, tapered, beveled boomerang blade centered on `angleDeg` around (cx, cy).
function buildBoomerang(cx, cy, angleDeg, apexRadius, count) {
  const betaDeg = WING_HALF_ANGLES[count] ?? 42;
  const beta = (betaDeg * Math.PI) / 180;
  const sinB = Math.sin(beta);
  const cosB = Math.cos(beta);
  const { wingLength: L, elbowHalfWidth: h0, tipHalfWidth: h1, spineRadius: Rs } = BLADE;

  const uCenter = apexRadius + Rs / sinB;
  const tStart = Rs / Math.tan(beta);
  const maxArcPsi = Math.PI / 2 - beta;
  const halfWidthAt = (s) => h0 - (h0 - h1) * Math.pow(Math.max(0, Math.min(1, s)), 1.25);

  // Sample the spine continuously from CCW tip -> CCW wing -> elbow arc -> CW wing -> CW tip.
  const spine = [];
  const outer = [];
  const inner = [];

  // 1. CCW wing from tip (t = L) down to tangency (t = tStart).
  const ccwDir = [cosB, -sinB];
  const ccwOuterN = [-sinB, -cosB]; // points away from pocket (toward center/outside)
  const ccwInnerN = [sinB, cosB];   // points into the icon pocket
  for (let i = 0; i <= BLADE.wingSamples; i++) {
    const frac = i / BLADE.wingSamples;
    const t = L - frac * (L - tStart);
    const s = (t - tStart) / Math.max(1, L - tStart);
    const hw = halfWidthAt(s);
    const su = apexRadius + t * ccwDir[0];
    const sv = t * ccwDir[1];
    spine.push([su, sv]);
    outer.push([su + hw * ccwOuterN[0], sv + hw * ccwOuterN[1]]);
    inner.push([su + hw * ccwInnerN[0], sv + hw * ccwInnerN[1]]);
  }

  // 2. Smooth circular arc around the rounded elbow from -maxArcPsi to +maxArcPsi.
  for (let i = 1; i < BLADE.arcSamples; i++) {
    const frac = i / BLADE.arcSamples;
    const psi = -maxArcPsi + frac * (2 * maxArcPsi);
    const cosP = Math.cos(psi);
    const sinP = Math.sin(psi);
    const su = uCenter - Rs * cosP;
    const sv = Rs * sinP;
    const hw = h0;
    spine.push([su, sv]);
    outer.push([su - hw * cosP, sv + hw * sinP]);
    inner.push([su + hw * cosP, sv - hw * sinP]);
  }

  // 3. CW wing from tangency (t = tStart) out to tip (t = L).
  const cwDir = [cosB, sinB];
  const cwOuterN = [-sinB, cosB];
  const cwInnerN = [sinB, -cosB];
  for (let i = 0; i <= BLADE.wingSamples; i++) {
    const frac = i / BLADE.wingSamples;
    const t = tStart + frac * (L - tStart);
    const s = (t - tStart) / Math.max(1, L - tStart);
    const hw = halfWidthAt(s);
    const su = apexRadius + t * cwDir[0];
    const sv = t * cwDir[1];
    spine.push([su, sv]);
    outer.push([su + hw * cwOuterN[0], sv + hw * cwOuterN[1]]);
    inner.push([su + hw * cwInnerN[0], sv + hw * cwInnerN[1]]);
  }

  // Rounded semicircular airfoil nose caps at CCW tip and CW tip, split cleanly at the spine tip.
  const ccwTipCenter = spine[0];
  const cwTipCenter = spine[spine.length - 1];

  const ccwOuterCap = [];
  const ccwInnerCap = [];
  for (let i = 0; i <= BLADE.capSamples; i++) {
    const a = (i / BLADE.capSamples) * (Math.PI / 2); // 0 = spine tip, pi/2 = side
    const along = Math.cos(a) * h1;
    const across = Math.sin(a) * h1;
    ccwOuterCap.push([
      ccwTipCenter[0] + along * ccwDir[0] + across * ccwOuterN[0],
      ccwTipCenter[1] + along * ccwDir[1] + across * ccwOuterN[1],
    ]);
    ccwInnerCap.push([
      ccwTipCenter[0] + along * ccwDir[0] + across * ccwInnerN[0],
      ccwTipCenter[1] + along * ccwDir[1] + across * ccwInnerN[1],
    ]);
  }

  const cwOuterCap = [];
  const cwInnerCap = [];
  for (let i = 0; i <= BLADE.capSamples; i++) {
    const a = (i / BLADE.capSamples) * (Math.PI / 2);
    const along = Math.cos(a) * h1;
    const across = Math.sin(a) * h1;
    cwOuterCap.push([
      cwTipCenter[0] + along * cwDir[0] + across * cwOuterN[0],
      cwTipCenter[1] + along * cwDir[1] + across * cwOuterN[1],
    ]);
    cwInnerCap.push([
      cwTipCenter[0] + along * cwDir[0] + across * cwInnerN[0],
      cwTipCenter[1] + along * cwDir[1] + across * cwInnerN[1],
    ]);
  }

  const toWorld = (pts) => pts.map(([u, v]) => localToWorld(cx, cy, angleDeg, u, v));

  const spineWorld = toWorld([ccwOuterCap[0], ...spine, cwOuterCap[0]]);
  const outerBevelPts = toWorld([
    ...ccwOuterCap,
    ...outer.slice(1, -1),
    ...[...cwOuterCap].reverse(),
    ...[...spine].reverse(),
  ]);
  const innerBevelPts = toWorld([
    ...ccwInnerCap,
    ...inner.slice(1, -1),
    ...[...cwInnerCap].reverse(),
    ...[...spine].reverse(),
  ]);
  const silhouettePts = toWorld([
    ...ccwOuterCap,
    ...outer.slice(1, -1),
    ...[...cwOuterCap].reverse(),
    ...cwInnerCap.slice(1),
    ...[...inner.slice(1, -1)].reverse(),
    ...[...ccwInnerCap].reverse().slice(0, -1),
  ]);

  const badgeCenter = localToWorld(cx, cy, angleDeg, apexRadius + BLADE.badgeOffset, 0);

  return {
    silhouettePts,
    silhouettePath: pathFromPoints(silhouettePts, true),
    outerBevelPath: pathFromPoints(outerBevelPts, true),
    innerBevelPath: pathFromPoints(innerBevelPts, true),
    ridgePath: pathFromPoints(spineWorld, false),
    badgeCenter: [roundCoordinate(badgeCenter[0]), roundCoordinate(badgeCenter[1])],
  };
}

// Small directional chevron pointing clockwise along the orbital ring at `angleDeg`.
function orbitChevronPath(cx, cy, radius, angleDeg) {
  const tip = localToWorld(cx, cy, angleDeg, radius, HUB.chevronLength);
  const backOut = localToWorld(cx, cy, angleDeg, radius + HUB.chevronWidth, -HUB.chevronLength * 0.65);
  const backIn = localToWorld(cx, cy, angleDeg, radius - HUB.chevronWidth, -HUB.chevronLength * 0.65);
  return `M${pt(backOut[0], backOut[1])}L${pt(tip[0], tip[1])}L${pt(backIn[0], backIn[1])}`;
}

// Spread stacked blocks vertically in a column, staying as close as possible to their target Ys without overlap.
function resolveColumnPositions(entries, rowGap) {
  const placed = entries.map((entry) => ({
    ...entry,
    top: entry.targetHeadingY - entry.headingCenterOffset,
  }));

  // Forward pass: push down any overlapping blocks.
  for (let i = 1; i < placed.length; i++) {
    const prevBottom = placed[i - 1].top + placed[i - 1].blockHeight;
    if (placed[i].top < prevBottom + rowGap) {
      placed[i].top = prevBottom + rowGap;
    }
  }

  // Center the column's average shift back toward the target positions.
  const shifts = placed.map((item) => item.top - (item.targetHeadingY - item.headingCenterOffset));
  const avgShift = shifts.reduce((acc, v) => acc + v, 0) / Math.max(1, shifts.length);
  for (const item of placed) {
    item.top -= avgShift;
  }

  // Final guard against overlap after recentering.
  for (let i = 1; i < placed.length; i++) {
    const prevBottom = placed[i - 1].top + placed[i - 1].blockHeight;
    if (placed[i].top < prevBottom + rowGap) {
      placed[i].top = prevBottom + rowGap;
    }
  }

  return placed;
}

export function layoutBoomerangRing({ center, stages }, measureText, options) {
  const text = styleText(options);
  const titleStyle = text.title;
  const descStyle = TYPE_SCALE.body;
  const numberStyle = TYPE_SCALE.smallStrong;
  const centerStyle = text.title;
  const { badgeSize } = badgeDimensions(BLADE.badgeSize);
  const badgeRadius = badgeSize / 2;

  // Measure the central core label and size the hub disc from its corner reach.
  const centerWrapWidth = Math.max(
    HUB.maxTextWidth,
    wordFitWidth(center, centerStyle, { maxWidth: HUB.maxTextWidth, wordCap: Infinity, measureText }),
  );
  const centerText = wrapLines(center, { style: centerStyle, maxWidth: centerWrapWidth, wordCap: Infinity, measureText });
  const hubRadius = evenCeil(Math.max(
    HUB.minRadius,
    Math.hypot(centerText.width / 2, centerText.height / 2) + HUB.textPadding,
  ));
  const orbitRadius = roundCoordinate(hubRadius + HUB.orbitOffset);
  const apexRadius = roundCoordinate(hubRadius + BLADE.hubGap);

  // Measure the shared flanking column width so every title and description word fits cleanly.
  const numberMeasurements = stages.map((_, index) => measureLines([stageNumber(index)], { style: numberStyle, measureText }));
  const maxNumberTextWidth = Math.max(...numberMeasurements.map((m) => m.width));
  const numberTagWidth = evenCeil(maxNumberTextWidth + COLUMN.numberPadX * 2);

  let colWidth = COLUMN.defaultWidth;
  for (const stage of stages) {
    colWidth = Math.max(
      colWidth,
      wordFitWidth(stage.title, titleStyle, { maxWidth: COLUMN.defaultWidth - numberTagWidth - COLUMN.numberGap, wordCap: Infinity, measureText }) + numberTagWidth + COLUMN.numberGap,
      wordFitWidth(stage.description, descStyle, { maxWidth: COLUMN.defaultWidth, wordCap: Infinity, measureText }),
    );
  }
  colWidth = evenCeil(colWidth);
  const titleMaxWidth = colWidth - numberTagWidth - COLUMN.numberGap;

  // Choose evenly spaced clockwise angles that split cleanly into right and left halves (no 0/180 tie).
  const count = stages.length;
  const startAngle = count % 2 === 0 ? 180 / count : 90 / count;
  const angles = evenAngles(count, { start: startAngle });

  // Build provisional rosette centered at (0, 0) to measure its exact painted silhouette bounds.
  const provisionalBlades = angles.map((angle) => buildBoomerang(0, 0, angle, apexRadius, count));
  let minRx = -hubRadius;
  let maxRx = hubRadius;
  let minRy = -hubRadius;
  let maxRy = hubRadius;
  for (const blade of provisionalBlades) {
    for (const [x, y] of blade.silhouettePts) {
      minRx = Math.min(minRx, x, x + BLADE.shadowDx);
      maxRx = Math.max(maxRx, x, x + BLADE.shadowDx);
      minRy = Math.min(minRy, y, y + BLADE.shadowDy);
      maxRy = Math.max(maxRy, y, y + BLADE.shadowDy);
    }
    const [bx, by] = blade.badgeCenter;
    minRx = Math.min(minRx, bx - badgeRadius);
    maxRx = Math.max(maxRx, bx + badgeRadius);
    minRy = Math.min(minRy, by - badgeRadius);
    maxRy = Math.max(maxRy, by + badgeRadius);
  }

  const rosetteHalfW = Math.ceil(Math.max(Math.abs(minRx), Math.abs(maxRx)));
  const rosetteHalfH = Math.ceil(Math.max(Math.abs(minRy), Math.abs(maxRy)));

  // Measure each stage's text block and assign it to the right or left flanking column.
  const measuredStages = stages.map((stage, index) => {
    const angle = angles[index];
    const side = Math.sin((angle * Math.PI) / 180) >= 0 ? "right" : "left";
    const title = wrapLines(stage.title, { style: titleStyle, maxWidth: titleMaxWidth, wordCap: Infinity, measureText });
    const description = wrapLines(stage.description, { style: descStyle, maxWidth: colWidth, wordCap: Infinity, measureText });
    const number = numberMeasurements[index];
    const headingRowHeight = Math.max(title.height, COLUMN.numberHeight);
    const blockHeight = headingRowHeight + COLUMN.titleGap + description.height;
    const headingCenterOffset = headingRowHeight / 2;
    const badgeRel = provisionalBlades[index].badgeCenter;
    return {
      index,
      angle,
      side,
      icon: stage.icon,
      title,
      description,
      number,
      headingRowHeight,
      blockHeight,
      headingCenterOffset,
      targetHeadingY: badgeRel[1],
    };
  });

  const rightEntries = measuredStages
    .filter((s) => s.side === "right")
    .sort((a, b) => a.targetHeadingY - b.targetHeadingY);
  const leftEntries = measuredStages
    .filter((s) => s.side === "left")
    .sort((a, b) => a.targetHeadingY - b.targetHeadingY);

  const rightPlaced = resolveColumnPositions(rightEntries, COLUMN.rowGap);
  const leftPlaced = resolveColumnPositions(leftEntries, COLUMN.rowGap);
  const allPlaced = [...rightPlaced, ...leftPlaced];

  const minContentY = Math.min(
    -rosetteHalfH,
    ...allPlaced.map((s) => s.top),
  );
  const maxContentY = Math.max(
    rosetteHalfH,
    ...allPlaced.map((s) => s.top + s.blockHeight),
  );

  const cx = roundCoordinate(CANVAS.padX + colWidth + COLUMN.leaderGap + rosetteHalfW);
  const cy = roundCoordinate(CANVAS.padY - minContentY);
  const leftColInnerX = roundCoordinate(cx - rosetteHalfW - COLUMN.leaderGap);
  const rightColInnerX = roundCoordinate(cx + rosetteHalfW + COLUMN.leaderGap);

  // Finalize geometry in world coordinates centered at (cx, cy).
  const placedByIndex = new Map(allPlaced.map((s) => [s.index, s]));
  const items = angles.map((angle, index) => {
    const blade = buildBoomerang(cx, cy, angle, apexRadius, count);
    const placed = placedByIndex.get(index);
    const [bx, by] = blade.badgeCenter;
    const top = roundCoordinate(cy + placed.top);
    const headingCenterY = roundCoordinate(top + placed.headingCenterOffset);
    const titleY = roundCoordinate(headingCenterY - placed.title.height / 2);
    const numberTagY = roundCoordinate(headingCenterY - COLUMN.numberHeight / 2);
    const numberTextY = roundCoordinate(headingCenterY - placed.number.height / 2);
    const descY = roundCoordinate(top + placed.headingRowHeight + COLUMN.titleGap);

    const isRight = placed.side === "right";
    const sign = isRight ? 1 : -1;

    // Leader leaves the outer edge of the cradled icon badge and stops cleanly at the Marker edge.
    const markerReach = markerExtent("sm");
    const leaderStartX = roundCoordinate(bx + sign * (badgeRadius + COLUMN.badgeLeaderGap));
    const leaderStartY = by;
    const markerCx = roundCoordinate((isRight ? rightColInnerX : leftColInnerX) - sign * (COLUMN.textLeaderGap + markerReach));
    const leaderEndX = roundCoordinate(markerCx - sign * markerReach);
    const leaderEndY = headingCenterY;

    const numberTagX = isRight
      ? rightColInnerX
      : roundCoordinate(leftColInnerX - numberTagWidth);
    const numberTextX = roundCoordinate(numberTagX + numberTagWidth / 2);
    const titleX = isRight
      ? roundCoordinate(rightColInnerX + numberTagWidth + COLUMN.numberGap)
      : roundCoordinate(leftColInnerX - numberTagWidth - COLUMN.numberGap);
    const descX = isRight ? rightColInnerX : leftColInnerX;

    return {
      index,
      angle,
      side: placed.side,
      icon: placed.icon,
      title: placed.title,
      description: placed.description,
      number: placed.number,
      blade,
      badgeX: roundCoordinate(bx - badgeRadius),
      badgeY: roundCoordinate(by - badgeRadius),
      leaderStartX,
      leaderStartY,
      leaderEndX,
      leaderEndY,
      markerCx,
      numberTagX,
      numberTagY,
      numberTagWidth,
      numberTextX,
      numberTextY,
      titleX,
      titleY,
      descX,
      descY,
    };
  });

  // Directional chevrons sit halfway between adjacent boomerangs along the quiet orbital flow ring.
  const orbitChevrons = angles.map((angle, index) => {
    const nextAngle = angles[(index + 1) % count];
    const delta = ((nextAngle - angle) + 360) % 360;
    const midAngle = angle + delta / 2;
    return {
      index,
      path: orbitChevronPath(cx, cy, orbitRadius, midAngle),
    };
  });

  const width = evenCeil(rightColInnerX + colWidth + CANVAS.padX);
  const height = evenCeil(CANVAS.padY + (maxContentY - minContentY) + CANVAS.padY);

  return {
    cx,
    cy,
    hubRadius,
    orbitRadius,
    centerText,
    centerTextY: roundCoordinate(cy - centerText.height / 2),
    orbitChevrons,
    items,
    width,
    height,
  };
}

function stageFills(count, options, theme) {
  const accent = options?.accent ?? theme.colors.accent;
  if (options?.colors === "palette") {
    return seriesColors(count, { palette: options.palette || theme.colors.palette, theme });
  }
  return rampColors(accent, count, { faintest: 0.46, theme });
}

export function BoomerangRingBody({ layout, options }) {
  const theme = useTheme();
  const { colors } = theme;
  const isDark = theme.mode === "dark";
  const {
    cx, cy, hubRadius, orbitRadius, centerText, centerTextY, orbitChevrons, items, width, height,
  } = layout;
  const fills = stageFills(items.length, options, theme);
  const [lightRole, shadeRole] = isDark ? [colors.strong, colors.surface] : [colors.surface, colors.strong];

  return (
    <g>
      <Surface x={0} y={0} width={width} height={height} border={false} />

      {/* Quiet clockwise orbital flow ring with directional chevrons between adjacent boomerangs. */}
      <circle
        cx={cx}
        cy={cy}
        r={orbitRadius}
        fill="none"
        stroke={colors.line}
        strokeWidth={1.25}
        strokeDasharray="4 4"
        strokeOpacity={isDark ? 0.75 : 0.85}
      />
      {orbitChevrons.map(({ index, path }) => (
        <path
          key={`orbit-chevron-${index}`}
          d={path}
          fill="none"
          stroke={colors.line}
          strokeWidth={1.5}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}

      {/* Leaders linking each cradled icon pocket to its flanking stage heading. */}
      {items.map((item) => {
        const fill = fills[item.index];
        const isStraight = Math.abs(item.leaderStartY - item.leaderEndY) < 1;
        return (
          <g key={`leader-${item.index}`}>
            <Connector
              x1={item.leaderStartX}
              y1={item.leaderStartY}
              x2={item.leaderEndX}
              y2={item.leaderEndY}
              route={isStraight ? "straight" : "elbow"}
              orientation={isStraight ? undefined : "horizontal"}
              radius={isStraight ? undefined : 10}
              lineWidth={1.5}
            />
            <Marker x={item.markerCx} y={item.leaderEndY} size="sm" color={fill} />
          </g>
        );
      })}

      {/* Sculpted 3D beveled boomerang blades. */}
      {items.map((item) => {
        const fill = fills[item.index];
        const outerBevelFill = mixHex(fill, lightRole, isDark ? 0.16 : 0.2);
        const innerBevelFill = mixHex(fill, shadeRole, isDark ? 0.14 : 0.07);
        const extrudeFill = mixHex(fill, shadeRole, isDark ? 0.36 : 0.28);

        return (
          <g key={`boomerang-${item.index}`}>
            {/* Soft flat ground contact shadow on light themes. */}
            {!isDark && (
              <path
                d={item.blade.silhouettePath}
                transform={`translate(${BLADE.shadowDx} ${BLADE.shadowDy})`}
                fill={colors.strong}
                fillOpacity={0.07}
              />
            )}

            {/* Machined 3D underside thickness rim. */}
            <path
              d={item.blade.silhouettePath}
              transform={`translate(${BLADE.extrudeDx} ${BLADE.extrudeDy})`}
              fill={extrudeFill}
            />

            {/* Subpixel seal fill behind the two bevel facets. */}
            <path d={item.blade.silhouettePath} fill={fill} />

            {/* Lit outer bevel plane and shaded inner pocket bevel plane meeting at the ridge. */}
            <path d={item.blade.outerBevelPath} fill={outerBevelFill} />
            <path d={item.blade.innerBevelPath} fill={innerBevelFill} />

            {/* Crisp specular ridge highlight along the central boomerang spine. */}
            <path
              d={item.blade.ridgePath}
              fill="none"
              stroke={colors.surface}
              strokeOpacity={isDark ? 0.18 : 0.36}
              strokeWidth={1.25}
              strokeLinecap="round"
            />
          </g>
        );
      })}

      {/* Cradled circular icon badges inside each boomerang V-pocket. */}
      {items.map((item) => (
        <Badge
          key={`badge-${item.index}`}
          x={item.badgeX}
          y={item.badgeY}
          size={BLADE.badgeSize}
          radius="full"
          icon={item.icon}
          color={fills[item.index]}
        />
      ))}

      {/* Central architectural hub medallion naming the shared core outcome. */}
      {!isDark && (
        <circle
          cx={roundCoordinate(cx + 2)}
          cy={roundCoordinate(cy + 4)}
          r={hubRadius}
          fill={colors.strong}
          fillOpacity={0.06}
        />
      )}
      <circle
        cx={cx}
        cy={cy}
        r={hubRadius}
        fill={colors.surface}
        stroke={colors.edge}
        strokeWidth={1.5}
      />
      <circle
        cx={cx}
        cy={cy}
        r={roundCoordinate(hubRadius - HUB.innerRingInset)}
        fill="none"
        stroke={colors.edge}
        strokeWidth={1}
        strokeOpacity={0.65}
      />
      <TextLines
        x={cx}
        y={centerTextY}
        textLines={centerText}
        anchor="middle"
        textColor={colors.strong}
      />

      {/* Flanking stage columns with numbered step tags, headings, and descriptions. */}
      {items.map((item) => {
        const fill = fills[item.index];
        const headingColor = accentPaint(fill, "outline", theme).text;
        const anchor = item.side === "right" ? "start" : "end";

        return (
          <g key={`stage-text-${item.index}`}>
            <rect
              x={item.numberTagX}
              y={item.numberTagY}
              width={item.numberTagWidth}
              height={COLUMN.numberHeight}
              rx={roundCoordinate(COLUMN.numberHeight / 2)}
              fill={fill}
            />
            <TextLines
              x={item.numberTextX}
              y={item.numberTextY}
              textLines={item.number}
              anchor="middle"
              textColor={textOn(fill)}
            />
            <TextLines
              x={item.titleX}
              y={item.titleY}
              textLines={item.title}
              anchor={anchor}
              textColor={headingColor}
            />
            <TextLines
              x={item.descX}
              y={item.descY}
              textLines={item.description}
              anchor={anchor}
              textColor={colors.muted}
            />
          </g>
        );
      })}
    </g>
  );
}

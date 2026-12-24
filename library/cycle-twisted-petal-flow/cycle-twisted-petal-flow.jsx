import React from "react";
import {
  englishLabels,
  Badge, Connector, Icon, LINE_WIDTHS, TYPE_SCALE, TextFitError, TextLines, badgeDimensions,
  evenCeil, interiorLabelPoint, mixHex, rampColors, roundCoordinate, scopedId, seriesColors,
  styleText, textOn, useTheme, wrapEyebrow, wrapLines,
} from "svgdiagram-ai/kit";

// Circular twisted-petal aperture geometry: inner/outer radii, S-curve twist, outer lobe bulge, and uniform seam channel.
const RING = Object.freeze({
  innerRadius: 68,
  outerRadius: 142,
  bulge: 16,
  twist: 0.42,
  swerve: 0.14,
  halfGap: 2.0,
  seamSamples: 20,
  capSamples: 14,
  iconSize: 20,
  hubRadius: 54,
  orbitRadius: 61,
});
// Right-hand keyed grid of stage descriptions.
const GRID = Object.freeze({
  ringGap: 36,
  colGap: 20,
  rowGap: 18,
  badgeSize: "sm",
  badgeGap: 10,
  titleMaxWidth: 148,
  descMaxWidth: 184,
  descGap: 6,
});

const pt = (x, y) => `${roundCoordinate(x)} ${roundCoordinate(y)}`;
const polyPath = (points) => `M${points.map(([x, y]) => pt(x, y)).join("L")}Z`;

// Parametric S-curve seam from inner ring (t = 0) to outer ring (t = 1) rotated by baseAngle (0 = 12 o'clock, clockwise).
function seamPoint(cx, cy, baseAngle, t, ringInset) {
  const r = RING.innerRadius + ringInset + (RING.outerRadius - RING.innerRadius) * t;
  const phi = baseAngle + RING.twist * (t - 0.5) + RING.swerve * Math.sin(2 * Math.PI * t);
  // Measure clockwise from 12 o'clock: x = cx + r sin(phi), y = cy - r cos(phi).
  return [cx + r * Math.sin(phi), cy - r * Math.cos(phi)];
}

// Offsets a sampled curve along its local right-hand (sign = +1) or left-hand (sign = -1) unit normal by distance.
function offsetCurve(points, distance, sign) {
  return points.map(([x, y], index) => {
    const [px, py] = points[Math.max(0, index - 1)];
    const [nx, ny] = points[Math.min(points.length - 1, index + 1)];
    const len = Math.hypot(nx - px, ny - py) || 1;
    const ux = (nx - px) / len;
    const uy = (ny - py) / len;
    // Right normal in screen coords (x right, y down) is (-uy, ux); left normal is (uy, -ux).
    return [x + sign * (-uy) * distance, y + sign * ux * distance];
  });
}

// Builds one exact twisted petal blade polygon for stage index i of count, with uniform parallel S-curve channel gaps.
function buildPetal(cx, cy, index, count, ringInset) {
  const step = (2 * Math.PI) / count;
  // Start stage 0 near 12:30 so the first blade reads top-right clockwise like a clock face.
  const a0 = index * step;
  const a1 = (index + 1) * step;

  const trailRaw = [];
  const leadRaw = [];
  for (let s = 0; s <= RING.seamSamples; s += 1) {
    const t = s / RING.seamSamples;
    trailRaw.push(seamPoint(cx, cy, a0, t, ringInset));
    leadRaw.push(seamPoint(cx, cy, a1, 1 - t, ringInset));
  }

  // Trailing seam runs inner->outer; clockwise interior of blade is to its RIGHT (+1).
  const trail = offsetCurve(trailRaw, RING.halfGap, 1);
  // Leading seam runs outer->inner; clockwise interior of blade is to its RIGHT (+1).
  const lead = offsetCurve(leadRaw, RING.halfGap, 1);

  // Outer convex scalloped lobe connecting trail.at(-1) to lead[0] with smooth radial bulge.
  const pOut0 = trail.at(-1);
  const pOut1 = lead[0];
  const angOut0 = Math.atan2(pOut0[0] - cx, -(pOut0[1] - cy));
  let angOut1 = Math.atan2(pOut1[0] - cx, -(pOut1[1] - cy));
  if (angOut1 < angOut0) angOut1 += 2 * Math.PI;
  const rOut0 = Math.hypot(pOut0[0] - cx, pOut0[1] - cy);
  const rOut1 = Math.hypot(pOut1[0] - cx, pOut1[1] - cy);
  const outerCap = [];
  for (let s = 1; s < RING.capSamples; s += 1) {
    const u = s / RING.capSamples;
    const ang = angOut0 + (angOut1 - angOut0) * u;
    const r = rOut0 + (rOut1 - rOut0) * u + RING.bulge * Math.sin(Math.PI * u);
    outerCap.push([cx + r * Math.sin(ang), cy - r * Math.cos(ang)]);
  }

  // Inner smooth arc connecting lead.at(-1) back to trail[0].
  const pIn1 = lead.at(-1);
  const pIn0 = trail[0];
  const angIn1 = Math.atan2(pIn1[0] - cx, -(pIn1[1] - cy));
  let angIn0 = Math.atan2(pIn0[0] - cx, -(pIn0[1] - cy));
  if (angIn0 > angIn1) angIn0 -= 2 * Math.PI;
  const rIn1 = Math.hypot(pIn1[0] - cx, pIn1[1] - cy);
  const rIn0 = Math.hypot(pIn0[0] - cx, pIn0[1] - cy);
  const innerCap = [];
  for (let s = 1; s < 8; s += 1) {
    const u = s / 8;
    const ang = angIn1 + (angIn0 - angIn1) * u;
    const r = rIn1 + (rIn0 - rIn1) * u;
    innerCap.push([cx + r * Math.sin(ang), cy - r * Math.cos(ang)]);
  }

  const polygon = [...trail, ...outerCap, ...lead, ...innerCap];
  const iconAt = interiorLabelPoint([[polygon]]);
  if (iconAt.clearance < RING.iconSize * 0.55) {
    throw new TextFitError(`Stage ${index + 1} icon does not fit cleanly inside its twisted petal`);
  }

  // Gradient endpoints from outer lobe peak to inner seam midpoint for directional shading.
  const midOuter = outerCap[Math.floor(outerCap.length / 2)];
  const midInner = innerCap[Math.floor(innerCap.length / 2)];

  return {
    path: polyPath(polygon),
    iconAt,
    gradFrom: midOuter,
    gradTo: midInner,
  };
}

export function layoutTwistedPetal({ center, stages }, measureText, options = {}, localize = englishLabels) {
  const textStyle = styleText(options);
  const badgeBox = badgeDimensions(GRID.badgeSize).badgeSize;

  const centerEyebrow = wrapEyebrow(localize("{0}-step cycle", [stages.length]), { maxWidth: RING.hubRadius * 1.7, measureText });
  const centerTitle = wrapLines(center, {
    style: TYPE_SCALE.smallStrong,
    maxWidth: RING.hubRadius * 1.65,
    wordCap: Infinity,
    measureText,
  });
  const centerHeight = centerEyebrow.height + 3 + centerTitle.height;
  const hubRadius = Math.max(RING.hubRadius, evenCeil(Math.hypot(Math.max(centerEyebrow.width, centerTitle.width) / 2, centerHeight / 2) + 6));
  const ringInset = hubRadius - RING.hubRadius;

  const measured = stages.map((stage, index) => {
    const stepCode = wrapEyebrow(String(index + 1).padStart(2, "0"), { maxWidth: 28, measureText });
    const title = wrapLines(stage.title, {
      style: textStyle.title,
      maxWidth: GRID.titleMaxWidth,
      wordCap: Infinity,
      measureText,
    });
    const description = wrapLines(stage.description, {
      style: TYPE_SCALE.small,
      maxWidth: GRID.descMaxWidth,
      wordCap: Infinity,
      measureText,
    });
    const headerHeight = Math.max(badgeBox, stepCode.height + 2 + title.height);
    const cellWidth = Math.max(badgeBox + GRID.badgeGap + Math.max(stepCode.width, title.width), description.width);
    const cellHeight = headerHeight + GRID.descGap + description.height;
    return { ...stage, index, stepCode, title, description, headerHeight, cellWidth, cellHeight };
  });

  const cols = stages.length <= 6 ? 2 : 3;
  const rows = Math.ceil(stages.length / cols);
  const colWidth = evenCeil(Math.max(...measured.map((item) => item.cellWidth)));
  const rowHeight = evenCeil(Math.max(...measured.map((item) => item.cellHeight)));
  const gridWidth = cols * colWidth + (cols - 1) * GRID.colGap;
  const gridHeight = rows * rowHeight + (rows - 1) * GRID.rowGap;

  const ringOuterReach = RING.outerRadius + ringInset + RING.bulge + 6;
  const ringDiameter = evenCeil(ringOuterReach * 2);
  const totalHeight = evenCeil(Math.max(ringDiameter, gridHeight) + 8);
  const ringCx = evenCeil(ringOuterReach + 4);
  const ringCy = roundCoordinate(totalHeight / 2);
  const gridLeft = evenCeil(ringCx + ringOuterReach + GRID.ringGap);
  const gridTop = roundCoordinate((totalHeight - gridHeight) / 2);

  const petals = measured.map((item, index) => buildPetal(ringCx, ringCy, index, measured.length, ringInset));
  const cells = measured.map((item, index) => {
    const col = index % cols;
    const row = Math.floor(index / cols);
    const x = gridLeft + col * (colWidth + GRID.colGap);
    const y = gridTop + row * (rowHeight + GRID.rowGap);
    const titleX = roundCoordinate(x + badgeBox + GRID.badgeGap);
    const headerTextHeight = item.stepCode.height + 1 + item.title.height;
    const headerTextY = roundCoordinate(y + (item.headerHeight - headerTextHeight) / 2);
    const badgeY = roundCoordinate(y + (item.headerHeight - badgeBox) / 2);
    const descY = roundCoordinate(y + item.headerHeight + GRID.descGap);
    return { ...item, x, y, titleX, headerTextY, badgeY, descY };
  });

  const width = evenCeil(gridLeft + gridWidth + 6);

  return {
    width,
    height: totalHeight,
    ringCx,
    ringCy,
    hubRadius,
    orbitRadius: RING.orbitRadius + ringInset,
    centerEyebrow,
    centerTitle,
    centerHeight,
    petals,
    cells,
  };
}

export function TwistedPetalBody({ layout, options = {} }) {
  const theme = useTheme();
  const dark = theme.mode === "dark";
  const [light, shade] = dark
    ? [theme.colors.strong, theme.colors.surface]
    : [theme.colors.surface, theme.colors.strong];
  const baseAccent = options.accent ?? theme.colors.accent;
  const colors = options.colors === "palette"
    ? seriesColors(layout.cells.length, { palette: options.palette || theme.colors.palette, theme })
    : rampColors(baseAccent, layout.cells.length, { faintest: 0.68, deepest: 0.04, theme });

  const centerStartY = roundCoordinate(layout.ringCy - layout.centerHeight / 2);

  return (
    <g>
      <defs>
        {layout.petals.map((petal, index) => {
          const color = colors[index];
          const id = scopedId("twisted-petal-grad", [index, color, light, shade]);
          return (
            <linearGradient
              key={id}
              id={id}
              gradientUnits="userSpaceOnUse"
              x1={roundCoordinate(petal.gradFrom[0])}
              y1={roundCoordinate(petal.gradFrom[1])}
              x2={roundCoordinate(petal.gradTo[0])}
              y2={roundCoordinate(petal.gradTo[1])}
            >
              <stop offset="0" stopColor={mixHex(color, light, dark ? 0.14 : 0.20)} />
              <stop offset="0.58" stopColor={color} />
              <stop offset="1" stopColor={mixHex(color, shade, dark ? 0.16 : 0.12)} />
            </linearGradient>
          );
        })}
      </defs>

      {/* Twisted S-curve petal blades + centered icons */}
      {layout.petals.map((petal, index) => {
        const color = colors[index];
        const gradId = scopedId("twisted-petal-grad", [index, color, light, shade]);
        const ink = textOn(color);
        return (
          <g key={index}>
            <path d={petal.path} fill={`url(#${gradId})`} />
            <Icon
              icon={layout.cells[index].icon}
              x={roundCoordinate(petal.iconAt.x - RING.iconSize / 2)}
              y={roundCoordinate(petal.iconAt.y - RING.iconSize / 2)}
              size={RING.iconSize}
              color={ink}
            />
          </g>
        );
      })}

      {/* Quiet clockwise directional arcs framing the central medallion */}
      {[12, 132, 252].map((start) => (
        <Connector
          key={start}
          route="arc"
          arc={{ cx: layout.ringCx, cy: layout.ringCy, radius: layout.orbitRadius, start, end: start + 88 }}
          lineWidth={LINE_WIDTHS.hairline}
          cap="round"
          head={{ length: 6, halfWidth: 3.5 }}
          lineOpacity={0.75}
        />
      ))}

      {/* Central cycle medallion */}
      <circle
        cx={layout.ringCx}
        cy={layout.ringCy}
        r={layout.hubRadius}
        fill={theme.colors.soft}
        stroke={theme.colors.edge}
        strokeWidth={LINE_WIDTHS.hairline}
      />
      <TextLines
        textLines={layout.centerEyebrow}
        x={layout.ringCx}
        y={centerStartY}
        anchor="middle"
        textColor={theme.colors.muted}
      />
      <TextLines
        textLines={layout.centerTitle}
        x={layout.ringCx}
        y={roundCoordinate(centerStartY + layout.centerEyebrow.height + 3)}
        anchor="middle"
        textColor={theme.colors.strong}
      />

      {/* Right-hand icon- and number-keyed detail grid */}
      {layout.cells.map((cell, index) => (
        <g key={index}>
          <Badge
            x={cell.x}
            y={cell.badgeY}
            size={GRID.badgeSize}
            radius="full"
            variant="solid"
            shell={false}
            icon={cell.icon}
            color={colors[index]}
          />
          <TextLines
            textLines={cell.stepCode}
            x={cell.titleX}
            y={cell.headerTextY}
            anchor="start"
            textColor={theme.colors.muted}
          />
          <TextLines
            textLines={cell.title}
            x={cell.titleX}
            y={roundCoordinate(cell.headerTextY + cell.stepCode.height + 1)}
            anchor="start"
            textColor={theme.colors.strong}
          />
          <TextLines
            textLines={cell.description}
            x={cell.x}
            y={cell.descY}
            anchor="start"
            textColor={theme.colors.muted}
          />
        </g>
      ))}
    </g>
  );
}

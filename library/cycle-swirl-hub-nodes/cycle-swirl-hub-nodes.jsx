import React from "react";
import {
  Badge,
  Divider,
  Surface,
  TextLines,
  TitleBlock,
  TYPE_SCALE,
  badgeDimensions,
  evenAngles,
  evenCeil,
  measureBadgeLabel,
  mixHex,
  pointOnCircle,
  rampColors,
  roundCoordinate,
  seriesColors,
  styleGeometry,
  styleText,
  textOn,
  useTheme,
  wrapLines,
  wrapTitleBlock,
} from "svgdiagram-ai/kit";

// Radial geometry constants for the central hub and orbiting swirl medallions.
const SWIRL = Object.freeze({
  hubBevel: 12,
  hubContentMargin: 10,
  hubMinRadius: 72,
  hubGap: 8,
  hubIconGap: 6,
  nodeBezel: 6,
  nodeContentMargin: 8,
  nodeMinRadius: 54,
  nodeMinGap: 26,
  nodeIconGap: 4,
  nodeNumberGap: 2,
  tailSweepRatio: 0.8,
  tailOuterRadiusRatio: 2.9,
});

// Measured dimensions for the paired numbered stage ledger on the right.
const LEDGER = Object.freeze({
  swirlGap: 36,
  paddingX: 24,
  paddingY: 20,
  badgeGap: 14,
  dividerGap: 12,
  textMaxWidth: 296,
});

function toRadians(angle) {
  return ((angle - 90) * Math.PI) / 180;
}

function unitRadial(angle) {
  const rad = toRadians(angle);
  return [Math.cos(rad), Math.sin(rad)];
}

// Minimum circle radius that contains a vertically stacked list of centered boxes with margin around the inner edge.
function enclosingCircleRadius(boxes, margin) {
  const totalHeight = boxes.reduce((sum, box) => sum + box.height, 0);
  let y = -totalHeight / 2;
  let radius = 0;
  for (const box of boxes) {
    const halfWidth = box.width / 2;
    const topCorner = Math.hypot(halfWidth, y);
    const bottomCorner = Math.hypot(halfWidth, y + box.height);
    radius = Math.max(radius, topCorner, bottomCorner);
    y += box.height;
  }
  return Math.ceil(radius + margin);
}

// Closed-form clockwise intersection of the medallion circle (C, rNode) with the outer swirl arc circle (O, rOuter)
// that is externally tangent to the hub collar at thetaTip.
function swirlMedallionPath({ cx, cy, rCollar, rNode, rOrbit, theta, step }) {
  const [ux, uy] = unitRadial(theta);
  const nx = cx + rOrbit * ux;
  const ny = cy + rOrbit * uy;
  const [tx, ty] = pointOnCircle({ cx, cy, radius: rCollar, angle: theta });

  const thetaTip = theta + step * SWIRL.tailSweepRatio;
  const [tux, tuy] = unitRadial(thetaTip);
  const [tipX, tipY] = pointOnCircle({ cx, cy, radius: rCollar, angle: thetaTip });

  const rOuter = roundCoordinate(rCollar * SWIRL.tailOuterRadiusRatio);
  const ox = cx - (rOuter - rCollar) * tux;
  const oy = cy - (rOuter - rCollar) * tuy;

  const dx = nx - ox;
  const dy = ny - oy;
  const dist = Math.hypot(dx, dy);
  const a = (rOuter * rOuter - rNode * rNode + dist * dist) / (2 * dist);
  const h = Math.sqrt(Math.max(0, rOuter * rOuter - a * a));
  const vx = dx / dist;
  const vy = dy / dist;

  // Clockwise perpendicular to (O -> C) selects the outer clockwise flank of the medallion.
  const px = roundCoordinate(ox + a * vx - h * vy);
  const py = roundCoordinate(oy + a * vy + h * vx);

  const d = [
    `M${tx} ${ty}`,
    `A${rNode} ${rNode} 0 1 1 ${px} ${py}`,
    `A${rOuter} ${rOuter} 0 0 1 ${tipX} ${tipY}`,
    `A${rCollar} ${rCollar} 0 0 0 ${tx} ${ty}Z`,
  ].join("");

  return { d, nx: roundCoordinate(nx), ny: roundCoordinate(ny), tipX, tipY };
}

export function layout(parameters, measureText, options = {}) {
  const geometry = styleGeometry(options);
  const textStyle = styleText(options);
  const scale = geometry.textScale;

  const hubBadgeSize = badgeDimensions("md").badgeSize;
  const nodeBadgeSize = badgeDimensions("sm").badgeSize;
  const ledgerBadgeSize = badgeDimensions("md").badgeSize;

  const hubText = wrapTitleBlock(
    { title: parameters.hub.title, description: parameters.hub.description },
    {
      maxWidth: Math.round(132 * scale),
      wordCap: Infinity,
      measureText,
      style: {
        title: textStyle.title,
        description: TYPE_SCALE.small,
        gap: 3,
      },
    },
  );

  const hubInnerRadius = enclosingCircleRadius(
    [
      { width: hubBadgeSize, height: hubBadgeSize },
      { width: 0, height: SWIRL.hubIconGap },
      { width: hubText.width, height: hubText.height },
    ],
    SWIRL.hubContentMargin,
  );
  const rHub = evenCeil(Math.max(SWIRL.hubMinRadius, hubInnerRadius + SWIRL.hubBevel));

  const stages = parameters.stages.map((stage, index) => {
    const code = String(index + 1).padStart(2, "0");
    const numberLines = wrapLines(code, {
      style: TYPE_SCALE.eyebrow,
      maxWidth: 48,
      measureText,
    });
    const nodeTitle = wrapLines(stage.title, {
      style: { ...TYPE_SCALE.bodyStrong, size: Math.round(13 * Math.min(1.2, scale)), lineSpacing: Math.round(17 * Math.min(1.2, scale)) },
      maxWidth: Math.round(86 * scale),
      wordCap: Infinity,
      measureText,
    });
    const ledgerBadge = measureBadgeLabel(code, { size: "md", measureText });
    const ledgerText = wrapTitleBlock(
      { title: stage.title, description: stage.description },
      {
        maxWidth: Math.round(LEDGER.textMaxWidth * scale),
        wordCap: Infinity,
        measureText,
        style: {
          title: textStyle.title,
          description: TYPE_SCALE.small,
          gap: 3,
        },
      },
    );
    const neededNodeRadius =
      enclosingCircleRadius(
        [
          { width: nodeBadgeSize, height: nodeBadgeSize },
          { width: 0, height: SWIRL.nodeIconGap },
          { width: numberLines.width, height: numberLines.height },
          { width: 0, height: SWIRL.nodeNumberGap },
          { width: nodeTitle.width, height: nodeTitle.height },
        ],
        SWIRL.nodeContentMargin,
      ) + SWIRL.nodeBezel;

    return {
      ...stage,
      code,
      numberLines,
      nodeTitle,
      ledgerBadge,
      ledgerText,
      neededNodeRadius,
      rowHeight: Math.max(ledgerBadgeSize, ledgerText.height),
    };
  });

  const count = stages.length;
  const rNode = evenCeil(Math.max(SWIRL.nodeMinRadius, ...stages.map((stage) => stage.neededNodeRadius)));
  const minOrbitForGap = Math.ceil((rNode + SWIRL.nodeMinGap / 2) / Math.sin(Math.PI / count));
  const rCollar = evenCeil(Math.max(rHub + SWIRL.hubGap, minOrbitForGap - rNode));
  const rOrbit = rCollar + rNode;

  const angles = evenAngles(count, { start: 0 });
  const step = 360 / count;

  // Measure the true bounding box of all orbiting medallions so the canvas stays compact and exact.
  const rawNodes = angles.map((angle) => {
    const [ux, uy] = unitRadial(angle);
    return { angle, x: rOrbit * ux, y: rOrbit * uy };
  });
  const minX = Math.min(...rawNodes.map((n) => n.x - rNode), -rCollar);
  const maxX = Math.max(...rawNodes.map((n) => n.x + rNode), rCollar);
  const minY = Math.min(...rawNodes.map((n) => n.y - rNode), -rCollar);
  const maxY = Math.max(...rawNodes.map((n) => n.y + rNode), rCollar);

  const swirlWidth = evenCeil(maxX - minX);
  const swirlHeight = evenCeil(maxY - minY);

  const dividerGap = LEDGER.dividerGap + geometry.spacing * 2;
  const textColumnWidth = evenCeil(Math.max(...stages.map((stage) => stage.ledgerText.width)));
  const ledgerWidth = evenCeil(LEDGER.paddingX * 2 + ledgerBadgeSize + LEDGER.badgeGap + textColumnWidth);
  const ledgerContentHeight =
    stages.reduce((sum, stage) => sum + stage.rowHeight, 0) + (count - 1) * (dividerGap * 2 + 1);
  const ledgerHeight = evenCeil(LEDGER.paddingY * 2 + ledgerContentHeight);

  const bodyHeight = Math.max(swirlHeight, ledgerHeight);
  const swirlTop = roundCoordinate((bodyHeight - swirlHeight) / 2);
  const cx = roundCoordinate(-minX);
  const cy = roundCoordinate(swirlTop - minY);

  const positionedStages = stages.map((stage, index) => {
    const angle = angles[index];
    const swirl = swirlMedallionPath({ cx, cy, rCollar, rNode, rOrbit, theta: angle, step });
    return { ...stage, angle, ...swirl };
  });

  const ledgerX = roundCoordinate(swirlWidth + LEDGER.swirlGap + geometry.spacing * 6);
  const ledgerY = roundCoordinate((bodyHeight - ledgerHeight) / 2);

  let cursorY = ledgerY + LEDGER.paddingY;
  const ledgerRows = positionedStages.map((stage, index) => {
    const rowY = roundCoordinate(cursorY);
    const badgeX = roundCoordinate(ledgerX + LEDGER.paddingX);
    const badgeY = roundCoordinate(rowY + (stage.rowHeight - ledgerBadgeSize) / 2);
    const textX = roundCoordinate(badgeX + ledgerBadgeSize + LEDGER.badgeGap);
    const textY = roundCoordinate(rowY + (stage.rowHeight - stage.ledgerText.height) / 2);
    const dividerY = index < count - 1 ? roundCoordinate(rowY + stage.rowHeight + dividerGap) : null;
    cursorY += stage.rowHeight + dividerGap * 2 + 1;
    return { ...stage, rowY, badgeX, badgeY, textX, textY, dividerY };
  });

  const width = evenCeil(ledgerX + ledgerWidth);
  const height = evenCeil(bodyHeight);

  return {
    cx,
    cy,
    rHub,
    rCollar,
    rNode,
    hubBadgeSize,
    nodeBadgeSize,
    ledgerBadgeSize,
    hubText,
    ledger: {
      x: ledgerX,
      y: ledgerY,
      width: ledgerWidth,
      height: ledgerHeight,
      textColumnWidth,
    },
    stages: ledgerRows,
    width,
    height,
  };
}

export function Body({ layout: measured, parameters, options = {} }) {
  const theme = useTheme();
  const count = measured.stages.length;
  const accent = options.accent ?? theme.colors.accent;
  const usePalette = (options.colors ?? "palette") === "palette";
  const stageColors = usePalette
    ? seriesColors(count, { palette: options.palette || theme.colors.palette, theme })
    : rampColors(accent, count, { faintest: 0.42, deepest: 0, theme });

  const hubStackHeight = measured.hubBadgeSize + SWIRL.hubIconGap + measured.hubText.height;
  const hubStackTop = roundCoordinate(measured.cy - hubStackHeight / 2);
  const hubBadgeX = roundCoordinate(measured.cx - measured.hubBadgeSize / 2);
  const hubTextY = roundCoordinate(hubStackTop + measured.hubBadgeSize + SWIRL.hubIconGap);

  return (
    <g>
      <g className="diagram-swirl-nodes">
        {measured.stages.map((stage, index) => {
          const fill = stageColors[index];
          const ink = textOn(fill);
          const innerRingColor = mixHex(fill, ink, 0.24);
          const stackHeight =
            measured.nodeBadgeSize +
            SWIRL.nodeIconGap +
            stage.numberLines.height +
            SWIRL.nodeNumberGap +
            stage.nodeTitle.height;
          const stackTop = roundCoordinate(stage.ny - stackHeight / 2);
          const badgeX = roundCoordinate(stage.nx - measured.nodeBadgeSize / 2);
          const numberY = roundCoordinate(stackTop + measured.nodeBadgeSize + SWIRL.nodeIconGap);
          const titleY = roundCoordinate(numberY + stage.numberLines.height + SWIRL.nodeNumberGap);

          return (
            <g key={stage.code}>
              <path d={stage.d} fill={fill} />
              <circle
                cx={stage.nx}
                cy={stage.ny}
                r={measured.rNode - SWIRL.nodeBezel}
                fill="none"
                stroke={innerRingColor}
                strokeWidth={1.5}
              />
              <Badge
                icon={stage.icon}
                size="sm"
                radius="full"
                shell
                variant="tint"
                borderStyle="none"
                color={fill}
                x={badgeX}
                y={stackTop}
              />
              <TextLines
                textLines={stage.numberLines}
                x={stage.nx}
                y={numberY}
                anchor="middle"
                textColor={ink}
              />
              <TextLines
                textLines={stage.nodeTitle}
                x={stage.nx}
                y={titleY}
                anchor="middle"
                textColor={ink}
              />
            </g>
          );
        })}
      </g>

      <g className="diagram-swirl-hub">
        <Surface
          x={roundCoordinate(measured.cx - measured.rHub)}
          y={roundCoordinate(measured.cy - measured.rHub)}
          width={measured.rHub * 2}
          height={measured.rHub * 2}
          radius="full"
          fill={theme.colors.surface}
          border={theme.colors.edge}
          borderWidth={1.5}
        />
        <circle
          cx={measured.cx}
          cy={measured.cy}
          r={measured.rHub - 6}
          fill="none"
          stroke={theme.colors.soft}
          strokeWidth={6}
        />
        <circle
          cx={measured.cx}
          cy={measured.cy}
          r={measured.rHub - 10}
          fill="none"
          stroke={theme.colors.edge}
          strokeWidth={1.5}
        />
        <Badge
          icon={parameters.hub.icon}
          size="md"
          radius="full"
          shell
          variant="tint"
          color={accent}
          x={hubBadgeX}
          y={hubStackTop}
        />
        <TitleBlock
          titleBlock={measured.hubText}
          x={measured.cx}
          y={hubTextY}
          anchor="middle"
        />
      </g>

      <g className="diagram-swirl-ledger">
        <Surface
          x={measured.ledger.x}
          y={measured.ledger.y}
          width={measured.ledger.width}
          height={measured.ledger.height}
          fill={theme.colors.surface}
          border={theme.colors.edge}
        />
        {measured.stages.map((stage, index) => (
          <g key={stage.code}>
            <Badge
              label={stage.ledgerBadge}
              size="md"
              radius="full"
              shell={false}
              variant="solid"
              borderStyle="none"
              color={stageColors[index]}
              x={stage.badgeX}
              y={stage.badgeY}
            />
            <TitleBlock
              titleBlock={stage.ledgerText}
              x={stage.textX}
              y={stage.textY}
              anchor="start"
            />
            {stage.dividerY !== null ? (
              <Divider
                x={stage.textX}
                y={stage.dividerY}
                length={measured.ledger.textColumnWidth}
                color={theme.colors.edge}
              />
            ) : null}
          </g>
        ))}
      </g>
    </g>
  );
}

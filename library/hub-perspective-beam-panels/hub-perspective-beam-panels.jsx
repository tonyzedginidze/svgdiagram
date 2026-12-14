import React from "react";
import {
  Badge,
  FONT_WEIGHTS,
  StableIcon,
  LINE_WIDTHS,
  TYPE_SCALE,
  TextLines,
  accentTint,
  badgeDimensions,
  evenCeil,
  itemColors,
  mixHex,
  rampColors,
  roundCoordinate,
  roundedPolygonPath,
  scopedId,
  textOn,
  useTheme,
  wrapLines,
} from "svgdiagram-ai/kit";

// Geometry of the central octagonal hub, perspective trapezoid beams, and stacked horizontal panels.
const HUB = Object.freeze({
  outerR: 66,
  innerR: 58,
  cornerRadius: 6,
  iconSize: 22,
  iconGap: 6,
  attachSpanRatio: 0.82,
  shadowDy: 5,
});

const PANEL = Object.freeze({
  beamWidth: 96,
  minTextWidth: 196,
  maxTextWidth: 232,
  padOuter: 14,
  padInner: 14,
  padY: 11,
  descGap: 3,
  rowGap: 4,
  badgeSize: "lg",
  outerRadius: 8,
  padCanvasY: 12,
});

const HUB_LABEL_STYLE = Object.freeze({
  ...TYPE_SCALE.title,
  size: 14,
  weight: FONT_WEIGHTS.bold,
  lineSpacing: 18,
});

// Regular octagon vertices with flat top, bottom, left, and right faces (angles offset by 22.5°).
function octagonPoints(cx, cy, radius) {
  const pts = [];
  for (let i = 0; i < 8; i++) {
    const angle = ((i * 45 + 22.5) * Math.PI) / 180;
    pts.push([roundCoordinate(cx + radius * Math.cos(angle)), roundCoordinate(cy + radius * Math.sin(angle))]);
  }
  return pts;
}

function polyPath(points) {
  return `M${points.map(([x, y]) => `${x} ${y}`).join("L")}Z`;
}

// Horizontal panel with rounded outer corners and sharp inner crease corners where the 3D beam folds away.
function panelPath({ x, y, width, height, radius, side }) {
  const r = Math.min(radius, width / 2, height / 2);
  const [l, t, ri, b] = [x, y, x + width, y + height].map(roundCoordinate);
  if (side === "left") {
    return `M${roundCoordinate(x + r)} ${t}H${ri}V${b}H${roundCoordinate(x + r)}A${r} ${r} 0 0 1 ${l} ${roundCoordinate(y + height - r)}V${roundCoordinate(y + r)}A${r} ${r} 0 0 1 ${roundCoordinate(x + r)} ${t}Z`;
  }
  return `M${l} ${t}H${roundCoordinate(x + width - r)}A${r} ${r} 0 0 1 ${ri} ${roundCoordinate(y + r)}V${roundCoordinate(y + height - r)}A${r} ${r} 0 0 1 ${roundCoordinate(x + width - r)} ${b}H${l}Z`;
}

export function layoutPerspectiveBeamPanels({ hub, branches }, measureText) {
  const rows = branches.length / 2;
  const badgeDim = badgeDimensions(PANEL.badgeSize).badgeSize;
  const badgeHalf = badgeDim / 2;

  // 1. Measure hub label and branch typography to determine one uniform panel width and row height.
  const hubLabelBlock = wrapLines(hub.label, { style: HUB_LABEL_STYLE, maxWidth: 88, wordCap: Infinity, measureText });
  const hubInnerRadius = Math.max(HUB.innerR, Math.ceil((Math.hypot(
    Math.max(HUB.iconSize, hubLabelBlock.width) / 2,
    (HUB.iconSize + HUB.iconGap + hubLabelBlock.height) / 2,
  ) + 5) / Math.cos(Math.PI / 8)));
  const hubOuterRadius = hubInnerRadius + HUB.outerR - HUB.innerR;

  const preMeasured = branches.map((branch, index) => {
    const side = index < rows ? "left" : "right";
    const row = index < rows ? index : index - rows;
    const labelW = measureText(branch.label, TYPE_SCALE.title);
    const descW = measureText(branch.description, TYPE_SCALE.small);
    const idealTextW = Math.ceil(Math.max(labelW, Math.min(descW, PANEL.maxTextWidth)));
    return { index, side, row, branch, idealTextW };
  });

  const textWidth = evenCeil(Math.min(PANEL.maxTextWidth, Math.max(PANEL.minTextWidth, ...preMeasured.map((i) => i.idealTextW))));

  const measured = preMeasured.map((item) => {
    const labelBlock = wrapLines(item.branch.label, { style: TYPE_SCALE.title, maxWidth: textWidth, wordCap: textWidth, measureText });
    const descBlock = wrapLines(item.branch.description, { style: TYPE_SCALE.small, maxWidth: textWidth, wordCap: textWidth, measureText });
    const contentH = labelBlock.height + PANEL.descGap + descBlock.height;
    const rowH = evenCeil(Math.max(badgeDim + 12, contentH + PANEL.padY * 2));
    return { ...item, labelBlock, descBlock, contentH, rowH };
  });

  const rowHeight = Math.max(...measured.map((item) => item.rowH));
  const panelWidth = evenCeil(badgeHalf + PANEL.padOuter + textWidth + PANEL.padInner);

  // 2. Horizontal coordinates: badge overhang | left panel | left beam | central hub | right beam | right panel | badge overhang.
  const leftPanelX = roundCoordinate(badgeHalf);
  const leftCreaseX = roundCoordinate(leftPanelX + panelWidth);
  const hubCx = roundCoordinate(leftCreaseX + PANEL.beamWidth + hubOuterRadius * 0.72);
  const rightCreaseX = roundCoordinate(hubCx + hubOuterRadius * 0.72 + PANEL.beamWidth);
  const rightPanelX = rightCreaseX;
  const totalWidth = Math.ceil(rightPanelX + panelWidth + badgeHalf);

  // 3. Vertical coordinates: stacked panels centered around the octagonal hub.
  const stackHeight = rows * rowHeight + (rows - 1) * PANEL.rowGap;
  const stackTopY = PANEL.padCanvasY;
  const hubCy = roundCoordinate(stackTopY + stackHeight / 2);
  const totalHeight = Math.ceil(stackTopY + stackHeight + PANEL.padCanvasY + HUB.shadowDy);

  // Inner hub attachment span where the converging beams tuck cleanly behind the octagonal hub collar.
  const attachTotalH = hubOuterRadius * 2 * HUB.attachSpanRatio;
  const attachTopY = hubCy - attachTotalH / 2;
  const attachStepH = attachTotalH / rows;

  // 4. Build each panel + perspective beam geometry.
  const items = measured.map((item) => {
    const left = item.side === "left";
    const panelX = left ? leftPanelX : rightPanelX;
    const panelY = roundCoordinate(stackTopY + item.row * (rowHeight + PANEL.rowGap));
    const creaseX = left ? leftCreaseX : rightCreaseX;

    // Perspective trapezoid beam connecting the panel's inner crease to the hub's center-side band.
    const hubEdgeX = roundCoordinate(left ? hubCx - HUB.innerR * 0.45 : hubCx + HUB.innerR * 0.45);
    const hubBandTop = roundCoordinate(attachTopY + item.row * attachStepH);
    const hubBandBot = roundCoordinate(hubBandTop + attachStepH);

    const beamPoly = left
      ? [
          [creaseX, panelY],
          [hubEdgeX, hubBandTop],
          [hubEdgeX, hubBandBot],
          [creaseX, roundCoordinate(panelY + rowHeight)],
        ]
      : [
          [creaseX, panelY],
          [creaseX, roundCoordinate(panelY + rowHeight)],
          [hubEdgeX, hubBandBot],
          [hubEdgeX, hubBandTop],
        ];

    // Slope steepness drives perspective shading: outer rows (steepest fold) shade deeper than center rows.
    const distFromCenter = Math.abs(item.row - (rows - 1) / 2) / Math.max(1, (rows - 1) / 2);

    // Hexagonal badge straddles the outer vertical edge of the panel.
    const badgeX = roundCoordinate(left ? panelX - badgeHalf : panelX + panelWidth - badgeHalf);
    const badgeY = roundCoordinate(panelY + (rowHeight - badgeDim) / 2);

    const textX = roundCoordinate(left ? panelX + badgeHalf + PANEL.padOuter : panelX + PANEL.padInner);
    const textY = roundCoordinate(panelY + (rowHeight - item.contentH) / 2);

    return {
      ...item,
      panelX,
      panelY,
      panelWidth,
      rowHeight,
      creaseX,
      beamPoly,
      distFromCenter,
      badgeX,
      badgeY,
      textX,
      textY,
    };
  });

  return {
    hub,
    hubLabelBlock,
    hubInnerRadius,
    hubOuterRadius,
    hubCx,
    hubCy,
    rows,
    items,
    width: totalWidth,
    height: totalHeight,
  };
}

function BeamPanelRow({ item, color, theme }) {
  const { side, panelX, panelY, panelWidth, rowHeight, creaseX, beamPoly, distFromCenter, badgeX, badgeY, textX, textY, labelBlock, descBlock, branch, index } = item;
  const left = side === "left";
  const dark = theme.mode === "dark";
  const [lightMix, shadeMix] = dark
    ? [theme.colors.strong, theme.colors.surface]
    : [theme.colors.surface, theme.colors.strong];

  // Calm tinted horizontal panel for effortless readability + rich perspective-shaded trapezoid beam.
  const panelFill = mixHex(accentTint(color, theme), theme.colors.surface, dark ? 0.45 : 0.32);
  const beamNear = mixHex(color, shadeMix, (dark ? 0.14 : 0.10) + distFromCenter * 0.12);
  const beamFar = mixHex(color, shadeMix, (dark ? 0.34 : 0.30) + distFromCenter * 0.14);

  const beamGradId = scopedId("beam-grad", [index, side, beamNear, beamFar]);
  const panelD = panelPath({ x: panelX, y: panelY, width: panelWidth, height: rowHeight, radius: PANEL.outerRadius, side });
  const descY = roundCoordinate(textY + labelBlock.height + PANEL.descGap);

  return (
    <g className={`hub-beam-row hub-beam-row-${side}`}>
      <defs>
        <linearGradient id={beamGradId} x1={left ? "0%" : "100%"} y1="0%" x2={left ? "100%" : "0%"} y2="0%">
          <stop offset="0%" stopColor={beamNear} />
          <stop offset="100%" stopColor={beamFar} />
        </linearGradient>
      </defs>

      {/* Shaded 3D perspective trapezoid beam converging into the central hub */}
      <path d={polyPath(beamPoly)} fill={`url(#${beamGradId})`} />

      {/* Horizontal folded panel */}
      <path d={panelD} fill={panelFill} stroke={theme.colors.edge} strokeWidth={LINE_WIDTHS.hairline} />

      {/* Crisp vertical crease highlight where the panel folds into the perspective beam */}
      <line
        x1={creaseX}
        y1={roundCoordinate(panelY + 1)}
        x2={creaseX}
        y2={roundCoordinate(panelY + rowHeight - 1)}
        stroke={lightMix}
        strokeOpacity={dark ? 0.22 : 0.65}
        strokeWidth={LINE_WIDTHS.hairline}
      />

      {/* Panel typography */}
      <TextLines textLines={labelBlock} x={textX} y={textY} textColor={theme.colors.strong} />
      <TextLines textLines={descBlock} x={textX} y={descY} textColor={theme.colors.muted} />

      {/* White-shelled hexagonal icon badge straddling the outer panel edge */}
      <Badge
        icon={branch.icon}
        x={badgeX}
        y={badgeY}
        size={PANEL.badgeSize}
        shape="hexagon"
        color={color}
        variant="solid"
        shell
        borderStyle="neutral"
      />
    </g>
  );
}

export function PerspectiveBeamPanelsBody({ layout, options = {} }) {
  const theme = useTheme();
  const dark = theme.mode === "dark";
  const baseAccent = options.accent ?? theme.colors.accent;
  const palette = options.palette || theme.colors.palette;

  // Symmetric tonal ramp across left and right rows in default single-accent mode; distinct colors in palette mode.
  const rowColors = options.colors === "palette"
    ? itemColors(layout.items.length, { accent: baseAccent, colors: "palette", palette })
    : (() => {
        const ramp = rampColors(baseAccent, layout.rows, { faintest: 0.34, deepest: 0, theme });
        return [...ramp, ...ramp];
      })();

  // Central dark octagonal hub tones derived purely from theme roles.
  const hubTop = mixHex(theme.colors.strong, baseAccent, dark ? 0.26 : 0.20);
  const hubBot = dark ? mixHex(theme.colors.surface, theme.colors.strong, 0.72) : theme.colors.strong;
  const hubInk = textOn(hubBot);
  const hubGradId = scopedId("hub-oct-grad", [hubTop, hubBot]);

  const outerOctD = roundedPolygonPath(octagonPoints(layout.hubCx, layout.hubCy, layout.hubOuterRadius), HUB.cornerRadius + 2);
  const innerOctD = roundedPolygonPath(octagonPoints(layout.hubCx, layout.hubCy, layout.hubInnerRadius), HUB.cornerRadius);
  const shadowOctD = roundedPolygonPath(octagonPoints(layout.hubCx, roundCoordinate(layout.hubCy + HUB.shadowDy), layout.hubOuterRadius), HUB.cornerRadius + 2);

  const hubContentH = HUB.iconSize + HUB.iconGap + layout.hubLabelBlock.height;
  const hubIconX = roundCoordinate(layout.hubCx - HUB.iconSize / 2);
  const hubIconY = roundCoordinate(layout.hubCy - hubContentH / 2);
  const hubTextY = roundCoordinate(hubIconY + HUB.iconSize + HUB.iconGap);

  return (
    <g className="hub-perspective-beam-panels">
      <defs>
        <linearGradient id={hubGradId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={hubTop} />
          <stop offset="100%" stopColor={hubBot} />
        </linearGradient>
      </defs>

      {/* Beams and panels painted first so the central octagonal hub cleanly caps their convergence */}
      <g className="hub-beam-panel-rows">
        {layout.items.map((item, index) => (
          <BeamPanelRow key={`${item.side}-${item.row}`} item={item} color={rowColors[index]} theme={theme} />
        ))}
      </g>

      {/* Central octagonal hub with white collar bezel and grounded elevation shadow */}
      <g className="hub-central-octagon">
        {!dark ? (
          <path d={shadowOctD} fill={theme.colors.strong} fillOpacity={0.14} />
        ) : null}
        <path d={outerOctD} fill={theme.colors.surface} stroke={theme.colors.edge} strokeWidth={LINE_WIDTHS.hairline} />
        <path d={innerOctD} fill={`url(#${hubGradId})`} />
        <StableIcon icon={layout.hub.icon} x={hubIconX} y={hubIconY} size={HUB.iconSize} color={hubInk} />
        <TextLines textLines={layout.hubLabelBlock} x={layout.hubCx} y={hubTextY} anchor="middle" textColor={hubInk} />
      </g>
    </g>
  );
}

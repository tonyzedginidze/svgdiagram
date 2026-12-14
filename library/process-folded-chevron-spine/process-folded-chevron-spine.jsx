import React from "react";
import {
  Badge,
  Connector,
  Divider,
  LINE_WIDTHS,
  TYPE_SCALE,
  TitleBlock,
  accentTint,
  badgeDimensions,
  itemColors,
  measureLines,
  mixHex,
  rampColors,
  roundCoordinate,
  scopedId,
  textOn,
  useTheme,
  wrapTitleBlock,
} from "svgdiagram-ai/kit";

// Geometry of each folded chevron wing: horizontal panel, angled rising fold, central spine cleft, and shadow.
const WING = Object.freeze({
  panelRadius: 10,
  padOuter: 18,
  padInner: 18,
  padY: 16,
  badgeSize: "lg",
  badgeGap: 14,
  dividerGap: 16,
  dividerInsetY: 16,
  textWidth: 218,
  textWordCap: 248,
  foldWidth: 64,
  foldRise: 34,
  spineGap: 12,
  rowGap: 16,
  shadowDx: 0,
  shadowDy: 4,
  shadowOpacity: 0.06,
});

// Typography for step content and the bold step numerals centered on each folded chevron face.
const STEP_TEXT_STYLE = Object.freeze({
  title: TYPE_SCALE.title,
  description: TYPE_SCALE.small,
  gap: 4,
});

const NUMERAL_STYLE = Object.freeze({
  size: 16,
  weight: 700,
  lineSpacing: 20,
});

// Builds a closed SVG path for one horizontal panel with rounded outer corners and sharp inner crease corners.
function panelOutlinePath({ x, y, width, height, radius, side }) {
  const r = Math.min(radius, width / 2, height / 2);
  const [l, t, ri, b] = [x, y, x + width, y + height].map(roundCoordinate);
  if (side === "left") {
    return `M${roundCoordinate(x + r)} ${t}H${ri}V${b}H${roundCoordinate(x + r)}A${r} ${r} 0 0 1 ${l} ${roundCoordinate(y + height - r)}V${roundCoordinate(y + r)}A${r} ${r} 0 0 1 ${roundCoordinate(x + r)} ${t}Z`;
  }
  return `M${l} ${t}H${roundCoordinate(x + width - r)}A${r} ${r} 0 0 1 ${ri} ${roundCoordinate(y + r)}V${roundCoordinate(y + height - r)}A${r} ${r} 0 0 1 ${roundCoordinate(x + width - r)} ${b}H${l}Z`;
}

// Builds a combined silhouette path (horizontal panel + rising chevron wing) for a unified cast contact shadow.
function wingShadowPath({ panelX, panelY, panelW, panelH, creaseX, spineX, foldRise, side, dx, dy }) {
  const r = Math.min(WING.panelRadius, panelW / 2, panelH / 2);
  const [px, py, cx, sx] = [panelX + dx, panelY + dy, creaseX + dx, spineX + dx].map(roundCoordinate);
  const pb = roundCoordinate(py + panelH);
  const st = roundCoordinate(py - foldRise);
  const sb = roundCoordinate(py + panelH - foldRise);
  if (side === "left") {
    return `M${roundCoordinate(px + r)} ${py}H${cx}L${sx} ${st}V${sb}L${cx} ${pb}H${roundCoordinate(px + r)}A${r} ${r} 0 0 1 ${px} ${roundCoordinate(pb - r)}V${roundCoordinate(py + r)}A${r} ${r} 0 0 1 ${roundCoordinate(px + r)} ${py}Z`;
  }
  const pr = roundCoordinate(px + panelW);
  return `M${sx} ${st}L${cx} ${py}H${roundCoordinate(pr - r)}A${r} ${r} 0 0 1 ${pr} ${roundCoordinate(py + r)}V${roundCoordinate(pb - r)}A${r} ${r} 0 0 1 ${roundCoordinate(pr - r)} ${pb}H${cx}L${sx} ${sb}Z`;
}

export function layoutFoldedSpine({ steps }, measureText) {
  const rows = steps.length / 2;
  const badgeDim = badgeDimensions(WING.badgeSize).badgeSize;

  const measured = steps.map((step, index) => {
    const code = String(index + 1).padStart(2, "0");
    const side = index < rows ? "left" : "right";
    const row = index < rows ? index : index - rows;
    const titleBlock = wrapTitleBlock(
      { title: step.title, description: step.description },
      { maxWidth: WING.textWidth, wordCap: WING.textWordCap, measureText, style: STEP_TEXT_STYLE },
    );
    const numeral = measureLines([code], { style: NUMERAL_STYLE, measureText });
    return { index, code, side, row, step, titleBlock, numeral };
  });

  const textColWidth = Math.ceil(Math.max(WING.textWidth, ...measured.map((item) => item.titleBlock.width)));
  const maxTextHeight = Math.max(...measured.map((item) => item.titleBlock.height));
  const rowHeight = Math.ceil(Math.max(badgeDim + WING.padY * 2, maxTextHeight + WING.padY * 2));
  const panelWidth = Math.ceil(WING.padOuter + badgeDim + WING.badgeGap + 1 + WING.dividerGap + textColWidth + WING.padInner);

  const leftPanelX = 0;
  const leftCreaseX = panelWidth;
  const leftSpineX = leftCreaseX + WING.foldWidth;
  const spineCenterX = roundCoordinate(leftSpineX + WING.spineGap / 2);
  const rightSpineX = leftSpineX + WING.spineGap;
  const rightCreaseX = rightSpineX + WING.foldWidth;
  const rightPanelX = rightCreaseX;
  const totalWidth = rightPanelX + panelWidth;
  const totalHeight = Math.ceil(WING.foldRise + rows * rowHeight + Math.max(0, rows - 1) * WING.rowGap + WING.shadowDy);

  const placed = measured.map((item) => {
    const left = item.side === "left";
    const panelX = left ? leftPanelX : rightPanelX;
    const panelY = roundCoordinate(WING.foldRise + item.row * (rowHeight + WING.rowGap));
    const creaseX = left ? leftCreaseX : rightCreaseX;
    const spineX = left ? leftSpineX : rightSpineX;

    const badgeX = roundCoordinate(left ? panelX + WING.padOuter : panelX + panelWidth - WING.padOuter - badgeDim);
    const badgeY = roundCoordinate(panelY + (rowHeight - badgeDim) / 2);
    const dividerX = roundCoordinate(left ? badgeX + badgeDim + WING.badgeGap : badgeX - WING.badgeGap);
    const textX = roundCoordinate(left ? dividerX + 1 + WING.dividerGap : dividerX - WING.dividerGap);
    const textY = roundCoordinate(panelY + (rowHeight - item.titleBlock.height) / 2);

    // Center the step numeral inside the angled chevron parallelogram.
    const foldCenterX = roundCoordinate((creaseX + spineX) / 2);
    const foldCenterY = roundCoordinate(panelY + rowHeight / 2 - WING.foldRise / 2);

    return {
      ...item,
      panelX,
      panelY,
      panelW: panelWidth,
      panelH: rowHeight,
      creaseX,
      spineX,
      badgeX,
      badgeY,
      dividerX,
      textX,
      textY,
      foldCenterX,
      foldCenterY,
    };
  });

  return {
    width: totalWidth,
    height: totalHeight,
    rows,
    rowHeight,
    spineCenterX,
    spineTopY: 4,
    spineBottomY: roundCoordinate(totalHeight - WING.shadowDy - 4),
    items: placed,
  };
}

// One folded step wing: shadow, calm front panel with icon badge + divider + text, and shaded rising chevron fold.
function FoldedWing({ item, color, theme }) {
  const {
    side, panelX, panelY, panelW, panelH, creaseX, spineX, badgeX, badgeY, dividerX, textX, textY,
    foldCenterX, foldCenterY, step, titleBlock, code,
  } = item;
  const left = side === "left";

  const [lightRole, shadeRole] = theme.mode === "dark"
    ? [theme.colors.strong, theme.colors.surface]
    : [theme.colors.surface, theme.colors.strong];

  // Calm front panel wash + rich solid shaded rising chevron fold with directional crease gradient.
  const panelFill = mixHex(accentTint(color, theme), theme.colors.surface, theme.mode === "dark" ? 0.5 : 0.45);
  const foldDeep = mixHex(color, shadeRole, theme.mode === "dark" ? 0.14 : 0.24);
  const foldLit = mixHex(color, lightRole, theme.mode === "dark" ? 0.08 : 0.06);
  const foldInk = textOn(color);

  const gradId = scopedId("chevron-fold", [side, foldDeep, foldLit]);
  const panelPath = panelOutlinePath({ x: panelX, y: panelY, width: panelW, height: panelH, radius: WING.panelRadius, side });
  const shadowPath = wingShadowPath({
    panelX, panelY, panelW, panelH, creaseX, spineX, foldRise: WING.foldRise, side,
    dx: WING.shadowDx, dy: WING.shadowDy,
  });

  const foldPoints = [
    [creaseX, panelY],
    [spineX, roundCoordinate(panelY - WING.foldRise)],
    [spineX, roundCoordinate(panelY + panelH - WING.foldRise)],
    [creaseX, roundCoordinate(panelY + panelH)],
  ].map(([x, y]) => `${x},${y}`).join(" ");

  const topCreaseEdge = `M${creaseX} ${panelY}L${spineX} ${roundCoordinate(panelY - WING.foldRise)}`;
  const dividerLen = Math.max(24, panelH - WING.dividerInsetY * 2);

  return (
    <g className={`folded-spine-wing folded-spine-wing-${side}`}>
      <defs>
        <linearGradient id={gradId} x1={left ? "0" : "1"} y1="0" x2={left ? "1" : "0"} y2="0">
          <stop offset="0%" stopColor={foldDeep} />
          <stop offset="100%" stopColor={foldLit} />
        </linearGradient>
      </defs>

      {theme.mode !== "dark" ? (
        <path d={shadowPath} fill={theme.colors.strong} fillOpacity={WING.shadowOpacity} />
      ) : null}

      <path d={panelPath} fill={panelFill} stroke={theme.colors.edge} strokeWidth={LINE_WIDTHS.hairline} />

      <polygon points={foldPoints} fill={`url(#${gradId})`} />
      <path d={topCreaseEdge} fill="none" stroke={lightRole} strokeOpacity={theme.mode === "dark" ? 0.16 : 0.35} strokeWidth={LINE_WIDTHS.hairline} />
      <line
        x1={creaseX}
        y1={roundCoordinate(panelY + 1)}
        x2={creaseX}
        y2={roundCoordinate(panelY + panelH - 1)}
        stroke={lightRole}
        strokeOpacity={theme.mode === "dark" ? 0.18 : 0.5}
        strokeWidth={LINE_WIDTHS.hairline}
      />

      <text
        className="folded-spine-numeral"
        x={foldCenterX}
        y={roundCoordinate(foldCenterY + NUMERAL_STYLE.size * 0.36)}
        textAnchor="middle"
        fontSize={NUMERAL_STYLE.size}
        fontWeight={NUMERAL_STYLE.weight}
        fill={foldInk}
      >
        {code}
      </text>

      <Badge
        icon={step.icon}
        size={WING.badgeSize}
        shape="square"
        x={badgeX}
        y={badgeY}
        color={color}
        shell={true}
        borderStyle="subtle"
      />
      <Divider
        x={dividerX}
        y={roundCoordinate(panelY + WING.dividerInsetY)}
        length={dividerLen}
        orientation="vertical"
        color={theme.colors.edge}
        lineWidth={LINE_WIDTHS.hairline}
      />
      <TitleBlock
        titleBlock={titleBlock}
        x={textX}
        y={textY}
        anchor={left ? "start" : "end"}
      />
    </g>
  );
}

export function FoldedSpineBody({ layout, options = {} }) {
  const theme = useTheme();
  const baseAccent = options.accent ?? theme.colors.accent;
  const palette = options.palette || theme.colors.palette;
  const stepColors = options.colors === "palette"
    ? itemColors(layout.items.length, { accent: baseAccent, colors: "palette", palette })
    : rampColors(baseAccent, layout.items.length, { faintest: 0.36, deepest: 0, theme });

  return (
    <g className="process-folded-chevron-spine">
      <Connector
        x1={layout.spineCenterX}
        y1={layout.spineTopY}
        x2={layout.spineCenterX}
        y2={layout.spineBottomY}
        lineWidth={LINE_WIDTHS.hairline}
        dash="dotted"
      />
      {layout.items.map((item, index) => (
        <FoldedWing key={item.code} item={item} color={stepColors[index]} theme={theme} />
      ))}
    </g>
  );
}

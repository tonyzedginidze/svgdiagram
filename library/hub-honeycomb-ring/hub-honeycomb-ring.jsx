import React from "react";
import {
  Badge,
  Connector,
  Icon,
  LINE_WIDTHS,
  Marker,
  Pill,
  TYPE_SCALE,
  TextLines,
  TitleBlock,
  accentTint,
  evenAngles,
  itemColors,
  markerExtent,
  measurePill,
  mixHex,
  pointOnCircle,
  roundCoordinate,
  roundedPolygonPath,
  scopedId,
  textOn,
  useTheme,
  wrapLines,
  wrapTitleBlock,
} from "svgdiagram-ai/kit";

const APOTHEM = Math.sqrt(3) / 2;

// Geometry of each beveled pointy-top hexagonal tile and the 2-3-2 lattice pitch.
const HEX = Object.freeze({
  outerRadius: 68,
  innerRadius: 53,
  outerCorner: 10,
  innerCorner: 6,
  seamGap: 10,
  hubIconSize: 24,
  hubIconGap: 5,
  hubTextPad: 8,
  badgeSize: "lg",
  badgeDim: 48,
  shadowDx: 2,
  shadowDy: 3,
  shadowOpacity: 0.055,
  bridgeWidth: 16,
  bridgeOverlap: 3,
  bridgeCorner: 3,
});

// Bilateral callout column widths, vertical spacing, and leader geometry.
const CALLOUT = Object.freeze({
  inkClearance: 16,
  width: 224,
  wordCap: 260,
  pillGap: 5,
  rowGap: 14,
  markerSize: "sm",
  hexStandoff: 10,
  minLeaderRun: 42,
  textGap: 12,
});

// Typography for the central hub label and the bilateral callout title blocks.
const HUB_LABEL_STYLE = TYPE_SCALE.smallStrong;
const CALLOUT_TEXT_STYLE = Object.freeze({
  title: TYPE_SCALE.title,
  description: TYPE_SCALE.small,
  gap: 3,
});

// Directional top-left studio light vector for the 6 beveled chamfer facets.
const LIGHT_DIR = Object.freeze([-0.62, -0.78]);

// Reading order of the 6 surrounding cells: 01–03 down the left, 04–06 down the right.
const SATELLITE_SLOTS = Object.freeze([
  Object.freeze({ index: 0, code: "01", side: "left", angle: 330 }),
  Object.freeze({ index: 1, code: "02", side: "left", angle: 270 }),
  Object.freeze({ index: 2, code: "03", side: "left", angle: 210 }),
  Object.freeze({ index: 3, code: "04", side: "right", angle: 30 }),
  Object.freeze({ index: 4, code: "05", side: "right", angle: 90 }),
  Object.freeze({ index: 5, code: "06", side: "right", angle: 150 }),
]);

// Spreads three callouts on one side vertically if any callout is taller than the natural hex row pitch.
function placeSideCallouts(items) {
  const positioned = items.map((item) => ({
    ...item,
    top: item.targetY - item.leaderOffsetY,
    markerY: item.targetY,
  }));

  // Keep middle item anchored at its natural hex center, push top up and bottom down only if needed.
  const [topItem, midItem, botItem] = positioned;
  const topOverlap = topItem.top + topItem.height + CALLOUT.rowGap - midItem.top;
  if (topOverlap > 0) {
    topItem.top -= topOverlap;
    topItem.markerY = topItem.top + topItem.leaderOffsetY;
  }
  const botOverlap = midItem.top + midItem.height + CALLOUT.rowGap - botItem.top;
  if (botOverlap > 0) {
    botItem.top += botOverlap;
    botItem.markerY = botItem.top + botItem.leaderOffsetY;
  }
  return positioned;
}

export function layoutHoneycombHub({ hub, satellites }, measureText) {
  const markerReach = markerExtent(CALLOUT.markerSize);

  // Measure central hub label and check it fits inside the inner hexagonal plateau below the hub icon.
  const hubMaxWidth = Math.floor(HEX.innerRadius * APOTHEM * 2 - HEX.hubTextPad * 2);
  const hubLabel = wrapLines(hub.label, {
    style: HUB_LABEL_STYLE,
    maxWidth: hubMaxWidth,
    wordCap: Infinity,
    wordCap: Infinity,
    wordCap: Infinity,
    measureText,
  });
  const hubContentHeight = HEX.hubIconSize + HEX.hubIconGap + hubLabel.height;
  const hubContentTopOffset = -hubContentHeight / 2;
  const hubLabelBottomOffset = hubContentTopOffset + hubContentHeight;
  const labelHalfWidth = hubLabel.width / 2 + HEX.hubTextPad;
  const innerRadius = Math.ceil(Math.max(HEX.innerRadius, labelHalfWidth / APOTHEM, Math.abs(hubLabelBottomOffset) + labelHalfWidth / Math.sqrt(3)));
  const outerRadius = HEX.outerRadius + innerRadius - HEX.innerRadius;
  const outerApothem = outerRadius * APOTHEM;
  const pitch = outerApothem * 2 + HEX.seamGap;

  // Measure each satellite's numbered pill and title/description block.
  const measured = SATELLITE_SLOTS.map((slot, index) => {
    const satellite = satellites[index];
    const pill = measurePill(slot.code, { size: "sm", measureText });
    const titleBlock = wrapTitleBlock(
      { title: satellite.title, description: satellite.description },
      { maxWidth: CALLOUT.width, wordCap: CALLOUT.wordCap, measureText, style: CALLOUT_TEXT_STYLE },
    );
    const height = pill.height + CALLOUT.pillGap + titleBlock.height;
    const width = Math.max(pill.width, titleBlock.width);
    const leaderOffsetY = pill.height + CALLOUT.pillGap + titleBlock.title.style.lineSpacing / 2;
    const [dx, dy] = pointOnCircle({ cx: 0, cy: 0, radius: pitch, angle: slot.angle });
    return {
      ...slot,
      satellite,
      pill,
      titleBlock,
      width,
      height,
      leaderOffsetY,
      dx,
      dy,
      targetY: dy,
    };
  });

  const leftItems = placeSideCallouts(measured.filter((item) => item.side === "left"));
  const rightItems = placeSideCallouts(measured.filter((item) => item.side === "right"));
  const placed = [...leftItems, ...rightItems];

  const leftColumnWidth = Math.ceil(Math.max(...leftItems.map((item) => item.width)));
  const rightColumnWidth = Math.ceil(Math.max(...rightItems.map((item) => item.width)));

  // Horizontal coordinates relative to x = 0 at the left edge of the left callout column.
  const leftTextX = leftColumnWidth + CALLOUT.inkClearance;
  const leftCalloutMarkerX = roundCoordinate(leftTextX + CALLOUT.textGap + markerReach);
  const hubCx = roundCoordinate(leftCalloutMarkerX + CALLOUT.minLeaderRun + CALLOUT.hexStandoff + pitch + outerApothem);
  const rightCalloutMarkerX = roundCoordinate(hubCx + pitch + outerApothem + CALLOUT.hexStandoff + CALLOUT.minLeaderRun);
  const rightTextX = roundCoordinate(rightCalloutMarkerX + markerReach + CALLOUT.textGap);

  // Vertical bounds across both the 2-3-2 honeycomb (including shadow) and both callout columns.
  const hexTopRel = Math.min(...placed.map((item) => item.dy - outerRadius));
  const hexBottomRel = Math.max(...placed.map((item) => item.dy + outerRadius + HEX.shadowDy));
  const calloutTopRel = Math.min(...placed.map((item) => item.top));
  const calloutBottomRel = Math.max(...placed.map((item) => item.top + item.height));
  const minYRel = Math.min(hexTopRel, calloutTopRel);
  const maxYRel = Math.max(hexBottomRel, calloutBottomRel);
  const hubCy = roundCoordinate(-minYRel);

  const cells = placed.map((item) => {
    const cx = roundCoordinate(hubCx + item.dx);
    const cy = roundCoordinate(hubCy + item.dy);
    const left = item.side === "left";
    const hexMarkerX = roundCoordinate(left ? cx - outerApothem - CALLOUT.hexStandoff : cx + outerApothem + CALLOUT.hexStandoff);
    const calloutMarkerX = left ? leftCalloutMarkerX : rightCalloutMarkerX;
    const textX = left ? leftTextX : rightTextX;
    const calloutTop = roundCoordinate(hubCy + item.top);
    const calloutMarkerY = roundCoordinate(hubCy + item.markerY);
    const connectorStartX = roundCoordinate(left ? hexMarkerX - markerReach : hexMarkerX + markerReach);
    const connectorEndX = roundCoordinate(left ? calloutMarkerX + markerReach : calloutMarkerX - markerReach);
    const straight = Math.abs(calloutMarkerY - cy) < 0.5;
    return {
      ...item,
      cx,
      cy,
      hexMarkerX,
      calloutMarkerX,
      calloutMarkerY,
      calloutTop,
      textX,
      pillX: roundCoordinate(left ? textX - item.pill.width : textX),
      titleY: roundCoordinate(calloutTop + item.pill.height + CALLOUT.pillGap),
      connectorStartX,
      connectorEndX,
      straight,
    };
  });

  const width = Math.ceil(rightTextX + rightColumnWidth + CALLOUT.inkClearance);
  const height = Math.ceil(maxYRel - minYRel);

  return {
    width,
    height,
    outerRadius,
    innerRadius,
    hub: {
      cx: hubCx,
      cy: hubCy,
      icon: hub.icon,
      label: hubLabel,
      iconY: roundCoordinate(hubCy + hubContentTopOffset),
      labelY: roundCoordinate(hubCy + hubContentTopOffset + HEX.hubIconSize + HEX.hubIconGap),
    },
    cells,
    outerApothem,
  };
}

// Six directional bevel facet fills under the shared top-left studio light.
function bevelFacetFills(baseColor, { solid, theme }) {
  const [lightRole, shadeRole] = theme.mode === "dark"
    ? [theme.colors.strong, theme.colors.surface]
    : [theme.colors.surface, theme.colors.strong];
  const bevelBase = solid ? baseColor : mixHex(baseColor, theme.colors.surface, theme.mode === "dark" ? 0.55 : 0.56);

  return Array.from({ length: 6 }, (_, index) => {
    const normalAngle = ((30 + index * 60) * Math.PI) / 180;
    const nx = Math.sin(normalAngle);
    const ny = -Math.cos(normalAngle);
    const dot = nx * LIGHT_DIR[0] + ny * LIGHT_DIR[1];
    if (solid) {
      return dot >= 0
        ? mixHex(bevelBase, lightRole, 0.08 + dot * 0.24)
        : mixHex(bevelBase, shadeRole, 0.08 + -dot * 0.24);
    }
    return dot >= 0
      ? mixHex(bevelBase, lightRole, 0.06 + dot * 0.36)
      : mixHex(bevelBase, shadeRole, 0.04 + -dot * 0.16);
  });
}

// Precision bridge spline locking each outer cell across the seam to the central hub.
function SeamBridge({ hubCx, hubCy, angle, color, theme, radius }) {
  const midRadius = radius * APOTHEM + HEX.seamGap / 2;
  const [mx, my] = pointOnCircle({ cx: hubCx, cy: hubCy, radius: midRadius, angle });
  const span = HEX.seamGap + HEX.bridgeOverlap * 2;
  const fill = mixHex(color, theme.colors.surface, theme.mode === "dark" ? 0.72 : 0.78);
  const stroke = theme.colors.line;
  return (
    <g transform={`translate(${roundCoordinate(mx)} ${roundCoordinate(my)}) rotate(${angle})`}>
      <rect
        x={roundCoordinate(-HEX.bridgeWidth / 2)}
        y={roundCoordinate(-span / 2)}
        width={HEX.bridgeWidth}
        height={span}
        rx={HEX.bridgeCorner}
        fill={fill}
        stroke={stroke}
        strokeWidth={LINE_WIDTHS.hairline}
      />
    </g>
  );
}

// One machined 6-facet beveled pointy-top hexagonal tile.
function BeveledHex({ cx, cy, outerRadius, innerRadius, color, solid, children }) {
  const theme = useTheme();
  const angles = evenAngles(6);
  const outer = angles.map((angle) => pointOnCircle({ cx, cy, radius: outerRadius, angle }));
  const inner = angles.map((angle) => pointOnCircle({ cx, cy, radius: innerRadius, angle }));
  const outerPath = roundedPolygonPath(outer, HEX.outerCorner);
  const innerPath = roundedPolygonPath(inner, HEX.innerCorner);
  const shadowPoints = outer.map(([x, y]) => [roundCoordinate(x + HEX.shadowDx), roundCoordinate(y + HEX.shadowDy)]);
  const clipId = scopedId("honeycomb-hex", [cx, cy, outerRadius, solid ? "hub" : "cell"]);
  const facetFills = bevelFacetFills(color, { solid, theme });
  const plateauFill = solid ? color : accentTint(color, theme);
  const [lightRole, shadeRole] = theme.mode === "dark"
    ? [theme.colors.strong, theme.colors.surface]
    : [theme.colors.surface, theme.colors.strong];
  const innerRimOpacity = solid ? (theme.mode === "dark" ? 0.18 : 0.32) : (theme.mode === "dark" ? 0.14 : 0.8);
  const outerStroke = solid ? shadeRole : mixHex(color, theme.colors.edge, 0.55);
  const outerStrokeOpacity = solid ? (theme.mode === "dark" ? 0.25 : 0.12) : 0.9;

  return (
    <g className={solid ? "honeycomb-hub" : "honeycomb-cell"}>
      {theme.mode !== "dark" ? (
        <path d={roundedPolygonPath(shadowPoints, HEX.outerCorner)} fill={theme.colors.strong} fillOpacity={HEX.shadowOpacity} />
      ) : null}
      <defs>
        <clipPath id={clipId}>
          <path d={outerPath} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clipId})`}>
        <path d={outerPath} fill={facetFills[0]} />
        {facetFills.map((fill, index) => {
          const next = (index + 1) % 6;
          const quad = [outer[index], outer[next], inner[next], inner[index]]
            .map(([x, y]) => `${roundCoordinate(x)},${roundCoordinate(y)}`)
            .join(" ");
          return <polygon key={index} points={quad} fill={fill} />;
        })}
        <path d={innerPath} fill={plateauFill} stroke={lightRole} strokeOpacity={innerRimOpacity} strokeWidth={LINE_WIDTHS.hairline} />
      </g>
      <path d={outerPath} fill="none" stroke={outerStroke} strokeOpacity={outerStrokeOpacity} strokeWidth={LINE_WIDTHS.hairline} />
      {children}
    </g>
  );
}

export function HoneycombHubBody({ layout, options = {} }) {
  const theme = useTheme();
  const baseAccent = options.accent ?? theme.colors.accent;
  const palette = options.palette || theme.colors.palette;
  const cellColors = itemColors(layout.cells.length, { accent: baseAccent, colors: options.colors, palette });
  const hubColor = options.colors === "palette" ? theme.colors.strong : baseAccent;
  const hubInk = textOn(hubColor);
  const { hub, cells } = layout;

  return (
    <g className="hub-honeycomb-ring">
      {cells.map((cell, index) => (
        <SeamBridge key={`bridge-${cell.code}`} hubCx={hub.cx} hubCy={hub.cy} angle={cell.angle} radius={layout.outerRadius} color={cellColors[index]} theme={theme} />
      ))}

      {cells.map((cell, index) => {
        const color = cellColors[index];
        return (
          <BeveledHex key={`hex-${cell.code}`} cx={cell.cx} cy={cell.cy} outerRadius={layout.outerRadius} innerRadius={layout.innerRadius} color={color} solid={false}>
            <Badge
              icon={cell.satellite.icon}
              size={HEX.badgeSize}
              shape="square"
              radius="full"
              x={roundCoordinate(cell.cx - HEX.badgeDim / 2)}
              y={roundCoordinate(cell.cy - HEX.badgeDim / 2)}
              color={color}
              shell={true}
              borderStyle="subtle"
            />
          </BeveledHex>
        );
      })}

      <BeveledHex cx={hub.cx} cy={hub.cy} outerRadius={layout.outerRadius} innerRadius={layout.innerRadius} color={hubColor} solid={true}>
        {hub.icon.startsWith("thesvg-color:") ? (
          <Badge
            icon={hub.icon}
            size="sm"
            shape="square"
            radius="full"
            x={roundCoordinate(hub.cx - 14)}
            y={roundCoordinate(hub.iconY - 2)}
            color={hubColor}
            shell={false}
          />
        ) : (
          <Icon
            icon={hub.icon}
            x={roundCoordinate(hub.cx - HEX.hubIconSize / 2)}
            y={hub.iconY}
            size={HEX.hubIconSize}
            color={hubInk}
          />
        )}
        <TextLines textLines={hub.label} x={hub.cx} y={hub.labelY} anchor="middle" textColor={hubInk} />
      </BeveledHex>

      {cells.map((cell, index) => {
        const color = cellColors[index];
        const anchor = cell.side === "left" ? "end" : "start";
        return (
          <g key={`callout-${cell.code}`} className={`honeycomb-callout honeycomb-callout-${cell.side}`}>
            <Connector
              x1={cell.connectorStartX}
              y1={cell.cy}
              x2={cell.connectorEndX}
              y2={cell.calloutMarkerY}
              route={cell.straight ? "straight" : "elbow"}
              orientation={cell.straight ? undefined : "horizontal"}
              lineWidth={LINE_WIDTHS.light}
            />
            <Marker x={cell.hexMarkerX} y={cell.cy} size={CALLOUT.markerSize} kind="solid" color={color} />
            <Marker x={cell.calloutMarkerX} y={cell.calloutMarkerY} size={CALLOUT.markerSize} kind="ring" color={color} />
            <Pill pill={cell.pill} x={cell.pillX} y={cell.calloutTop} color={color} />
            <TitleBlock titleBlock={cell.titleBlock} x={cell.textX} y={cell.titleY} anchor={anchor} />
          </g>
        );
      })}
    </g>
  );
}

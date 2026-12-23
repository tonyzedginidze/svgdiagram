import React from "react";
import {
  Badge,
  Connector,
  FONT_WEIGHTS,
  LINE_WIDTHS,
  Marker,
  StableIcon,
  TYPE_SCALE,
  TextLines,
  accentShade,
  badgeDimensions,
  centeredBaseline,
  evenCeil,
  itemColors,
  measureBadgeLabel,
  mixHex,
  roundCoordinate,
  scopedId,
  styleGeometry,
  styleText,
  textOn,
  useTheme,
  wordFitWidth,
  wrapLines,
} from "svgdiagram-ai/kit";

// Pointy-top hexagon lattice and concentric circular-bulb jigsaw tab/socket geometry.
const HEX = Object.freeze({
  radius: 66,
  gap: 5.5,
  cornerTrim: 11,
  tabRadius: 8.5,
  tabCenterPastMid: 10.5,
  neckHalf: 5.0,
  iconSize: 30,
  numberSize: 11,
  noteGap: 16,
});

// Flanking 3-left / 3-right callout layout and margins.
const CALLOUT = Object.freeze({
  baseWidth: 214,
  minWidth: 192,
  pyramidGap: 44,
  badgeGap: 10,
  titleGap: 5,
  minRowGap: 22,
  padX: 20,
  padY: 18,
});

// Nine interlocking shared edges in the 1-2-3 pyramid:
// Edges clockwise from top vertex v0: 0=UR, 1=R, 2=LR, 3=LL, 4=L, 5=UL.
// Value +1 = protruding tab, -1 = concentric recessed socket, 0 = smooth outer edge.
const TILE_EDGES = Object.freeze([
  [0, 0, 1, -1, 0, 0], // Tile 0 (Apex): tab LR into 2, socket LL from 1
  [1, -1, 1, 1, 0, 0], // Tile 1 (Mid-L): tab UR into 0, socket R from 2, tab LR into 4, tab LL into 3
  [0, 0, -1, -1, 1, -1], // Tile 2 (Mid-R): socket LR from 5, socket LL from 4, tab L into 1, socket UL from 0
  [-1, -1, 0, 0, 0, 0], // Tile 3 (Base-L): socket UR from 1, socket R from 4
  [1, -1, 0, 0, 1, -1], // Tile 4 (Base-C): tab UR into 2, socket R from 5, tab L into 3, socket UL from 1
  [0, 0, 0, 0, 1, 1], // Tile 5 (Base-R): tab L into 4, tab UL into 2
]);

function hexVertices(cx, cy, R) {
  const a = (R * Math.sqrt(3)) / 2;
  return [
    [cx, cy - R],
    [cx + a, cy - R / 2],
    [cx + a, cy + R / 2],
    [cx, cy + R],
    [cx - a, cy + R / 2],
    [cx - a, cy - R / 2],
  ];
}

// Build one pointy-top hexagon SVG path with rounded vertices and exact concentric jigsaw tabs/sockets.
function buildPuzzleHexPath(cx, cy, edgeKinds) {
  const R = HEX.radius;
  const verts = hexVertices(cx, cy, R);
  const pt = (x, y) => `${roundCoordinate(x)} ${roundCoordinate(y)}`;

  // For each edge e (from verts[e] to verts[(e+1)%6]), compute trimmed corner start/end and unit tangent/normal.
  const edges = verts.map((vA, e) => {
    const vB = verts[(e + 1) % 6];
    const dx = vB[0] - vA[0];
    const dy = vB[1] - vA[1];
    const len = Math.hypot(dx, dy);
    const tx = dx / len;
    const ty = dy / len;
    // Clockwise polygon in SVG y-down: outward normal is (ty, -tx).
    const nx = ty;
    const ny = -tx;
    const start = [vA[0] + tx * HEX.cornerTrim, vA[1] + ty * HEX.cornerTrim];
    const end = [vB[0] - tx * HEX.cornerTrim, vB[1] - ty * HEX.cornerTrim];
    const mid = [(vA[0] + vB[0]) / 2, (vA[1] + vB[1]) / 2];
    return { vA, vB, start, end, mid, tx, ty, nx, ny, kind: edgeKinds[e] };
  });

  const parts = [];
  parts.push(`M ${pt(edges[0].start[0], edges[0].start[1])}`);

  for (let e = 0; e < 6; e += 1) {
    const edge = edges[e];
    const nextEdge = edges[(e + 1) % 6];
    const { mid, tx, ty, nx, ny, kind } = edge;
    const toWorld = (u, v) => [mid[0] + tx * u + nx * v, mid[1] + ty * u + ny * v];

    if (kind === 1) {
      // Protruding circular-bulb tab centered at v = gap/2 + tabCenterPastMid outside this edge.
      const vCenter = HEX.gap / 2 + HEX.tabCenterPastMid;
      const rTab = HEX.tabRadius;
      // Attach neck to lower-flank of circular bulb at angle +-58 deg from inward axis.
      const neckAngle = (54 * Math.PI) / 180;
      const uBulb = rTab * Math.sin(neckAngle);
      const vBulb = vCenter - rTab * Math.cos(neckAngle);
      const pNeckIn = toWorld(-HEX.neckHalf - 3.5, 0);
      const pCtrlIn1 = toWorld(-HEX.neckHalf, 0);
      const pCtrlIn2 = toWorld(-uBulb * 0.62, vBulb * 0.72);
      const pBulbStart = toWorld(-uBulb, vBulb);
      const pBulbEnd = toWorld(uBulb, vBulb);
      const pCtrlOut1 = toWorld(uBulb * 0.62, vBulb * 0.72);
      const pCtrlOut2 = toWorld(HEX.neckHalf, 0);
      const pNeckOut = toWorld(HEX.neckHalf + 3.5, 0);

      parts.push(`L ${pt(pNeckIn[0], pNeckIn[1])}`);
      parts.push(`C ${pt(pCtrlIn1[0], pCtrlIn1[1])} ${pt(pCtrlIn2[0], pCtrlIn2[1])} ${pt(pBulbStart[0], pBulbStart[1])}`);
      // Large circular arc sweeping outward clockwise (sweep=1 in y-down for outward bulge).
      parts.push(`A ${rTab} ${rTab} 0 1 1 ${pt(pBulbEnd[0], pBulbEnd[1])}`);
      parts.push(`C ${pt(pCtrlOut1[0], pCtrlOut1[1])} ${pt(pCtrlOut2[0], pCtrlOut2[1])} ${pt(pNeckOut[0], pNeckOut[1])}`);
    } else if (kind === -1) {
      // Concentric recessed socket centered at v = -(tabCenterPastMid - gap/2) inside this edge.
      // Same world center as the neighbor's tab, with radius = tabRadius + gap for uniform gutter!
      const vCenter = -(HEX.tabCenterPastMid - HEX.gap / 2);
      const rSoc = HEX.tabRadius + HEX.gap;
      const uMouth = Math.sqrt(Math.max(1, rSoc * rSoc - vCenter * vCenter));
      const pMouthStart = toWorld(-uMouth - 2.5, 0);
      const pArcStart = toWorld(-uMouth, 0);
      const pArcEnd = toWorld(uMouth, 0);
      const pMouthEnd = toWorld(uMouth + 2.5, 0);

      parts.push(`L ${pt(pMouthStart[0], pMouthStart[1])}`);
      parts.push(`L ${pt(pArcStart[0], pArcStart[1])}`);
      // Recessed circular arc sweeping inward counterclockwise (sweep=0 in y-down).
      parts.push(`A ${rSoc} ${rSoc} 0 1 0 ${pt(pArcEnd[0], pArcEnd[1])}`);
      parts.push(`L ${pt(pMouthEnd[0], pMouthEnd[1])}`);
    }

    parts.push(`L ${pt(edge.end[0], edge.end[1])}`);
    parts.push(`Q ${pt(edge.vB[0], edge.vB[1])} ${pt(nextEdge.start[0], nextEdge.start[1])}`);
  }

  parts.push("Z");
  return parts.join(" ");
}

export function layoutHexagonPuzzlePyramid(parameters, measureText, options = {}, label) {
  const { levels } = parameters;
  const geom = styleGeometry(options);
  const typography = styleText(options);

  const titleStyle = {
    ...TYPE_SCALE.title,
    size: Math.min(14.5, typography.title.size),
    lineSpacing: Math.min(19, typography.title.lineSpacing),
  };
  const descStyle = TYPE_SCALE.small;
  const noteStyle = TYPE_SCALE.small;
  const { badgeSize } = badgeDimensions("sm");

  // Measure uniform callout width.
  let colWidth = CALLOUT.baseWidth;
  for (const level of levels) {
    colWidth = Math.max(
      colWidth,
      badgeSize + CALLOUT.badgeGap + wordFitWidth(level.label, titleStyle, {
        maxWidth: CALLOUT.baseWidth - badgeSize - CALLOUT.badgeGap,
        wordCap: Infinity,
        measureText,
      }),
      wordFitWidth(level.description, descStyle, { maxWidth: CALLOUT.baseWidth, wordCap: Infinity, measureText }),
    );
  }
  colWidth = evenCeil(Math.max(CALLOUT.minWidth, colWidth));
  const titleMaxW = colWidth - badgeSize - CALLOUT.badgeGap;

  const measuredLevels = levels.map((level, index) => {
    const numberText = String(index + 1);
    const badgeLabel = measureBadgeLabel(numberText, { size: "sm", measureText });
    const titleBlock = wrapLines(level.label, { style: titleStyle, maxWidth: titleMaxW, wordCap: titleMaxW, measureText });
    const descBlock = wrapLines(level.description, { style: descStyle, maxWidth: colWidth, wordCap: colWidth, measureText });
    const headerHeight = Math.max(badgeSize, titleBlock.height);
    const blockHeight = evenCeil(headerHeight + CALLOUT.titleGap + descBlock.height);
    return {
      index,
      numberText,
      level,
      badgeLabel,
      titleBlock,
      descBlock,
      headerHeight,
      blockHeight,
    };
  });

  const noteBlock = wrapLines(label("Schematic shape"), { style: noteStyle, maxWidth: 200, wordCap: 200, measureText });

  // Hexagon lattice geometry.
  const R = HEX.radius;
  const a = (R * Math.sqrt(3)) / 2;
  const dx = 2 * a + HEX.gap;
  const dy = (dx * Math.sqrt(3)) / 2;
  const pyramidHalfW = dx + a;
  const pyramidH = 2 * dy + 2 * R;

  // Assign left column [0 (Apex), 1 (Mid-L), 3 (Base-L)] and right column [2 (Mid-R), 5 (Base-R), 4 (Base-C)].
  const leftOrder = [0, 1, 3];
  const rightOrder = [2, 5, 4];

  const rowGap = evenCeil(CALLOUT.minRowGap + geom.spacing);
  const leftTotalH = leftOrder.reduce((sum, idx) => sum + measuredLevels[idx].blockHeight, 0) + rowGap * 2;
  const rightTotalH = rightOrder.reduce((sum, idx) => sum + measuredLevels[idx].blockHeight, 0) + rowGap * 2;
  const maxColH = Math.max(leftTotalH, rightTotalH);

  // Horizontal coordinates.
  const pyramidGap = evenCeil(CALLOUT.pyramidGap + geom.spacing * 2);
  const leftColX = CALLOUT.padX;
  const leftColRightX = leftColX + colWidth;
  const cx = roundCoordinate(leftColRightX + pyramidGap + pyramidHalfW);
  const rightColX = roundCoordinate(cx + pyramidHalfW + pyramidGap);
  const width = evenCeil(rightColX + colWidth + CALLOUT.padX);

  // Vertical coordinates: center the pyramid and flanking columns harmoniously.
  const contentH = Math.max(pyramidH + 18, maxColH);
  const pyramidTopY = roundCoordinate(CALLOUT.padY + (contentH - pyramidH) / 2);
  const y0 = roundCoordinate(pyramidTopY + R);
  const y1 = roundCoordinate(y0 + dy);
  const y2 = roundCoordinate(y0 + 2 * dy);

  const tileCenters = [
    [cx, y0], // 0: Apex
    [roundCoordinate(cx - dx / 2), y1], // 1: Mid-L
    [roundCoordinate(cx + dx / 2), y1], // 2: Mid-R
    [roundCoordinate(cx - dx), y2], // 3: Base-L
    [cx, y2], // 4: Base-C
    [roundCoordinate(cx + dx), y2], // 5: Base-R
  ];

  const tiles = measuredLevels.map((item, idx) => {
    const [tx, ty] = tileCenters[idx];
    const path = buildPuzzleHexPath(tx, ty, TILE_EDGES[idx]);
    const shadowPath = buildPuzzleHexPath(tx + 1.5, ty + 2.5, TILE_EDGES[idx]);
    return {
      ...item,
      cx: tx,
      cy: ty,
      path,
      shadowPath,
      iconX: roundCoordinate(tx - HEX.iconSize / 2),
      iconY: roundCoordinate(ty - HEX.iconSize / 2 - 5),
      numberY: roundCoordinate(ty + HEX.iconSize / 2 + 7),
    };
  });

  // Place left and right callout blocks vertically.
  const placeColumn = (order, side) => {
    const totalH = order.reduce((sum, idx) => sum + measuredLevels[idx].blockHeight, 0) + rowGap * 2;
    let cursorY = roundCoordinate(CALLOUT.padY + (contentH - totalH) / 2);
    return order.map((idx) => {
      const item = measuredLevels[idx];
      const topY = cursorY;
      const headerMidY = roundCoordinate(topY + item.headerHeight / 2);
      cursorY = roundCoordinate(cursorY + item.blockHeight + rowGap);
      return { ...item, side, topY, headerMidY };
    });
  };

  const leftCallouts = placeColumn(leftOrder, "left");
  const rightCallouts = placeColumn(rightOrder, "right");

  // Route clean non-crossing leaders from each callout header to its owning hexagon's outer boundary.
  // Give each right-side leader its own parallel gutter track so no two leaders share a vertical segment.
  const leftEndX = roundCoordinate(leftColRightX + 10);
  const rightStartX = roundCoordinate(rightColX - 10);
  const rightLaneInner = roundCoordinate(cx + pyramidHalfW + 10);
  const rightLaneMid = roundCoordinate(cx + pyramidHalfW + 19);
  const rightLaneOuter = roundCoordinate(cx + pyramidHalfW + 28);
  const leftGutterX = roundCoordinate(cx - pyramidHalfW - 16);
  const bottomBusY = roundCoordinate(y2 + R + 18);

  const buildCalloutLeader = (item) => {
    const tile = tiles[item.index];
    if (item.side === "left") {
      const anchorX = roundCoordinate(tile.cx - a);
      const anchorY = tile.cy;
      const aligned = Math.abs(item.headerMidY - anchorY) <= 1;
      const turnX = Math.min(leftGutterX, roundCoordinate(anchorX - 14));
      return {
        ...item,
        x: leftColX,
        anchor: { x: anchorX, y: anchorY },
        route: aligned ? "straight" : "orthogonal",
        points: aligned
          ? [[leftEndX, anchorY], [anchorX, anchorY]]
          : [[leftEndX, item.headerMidY], [turnX, item.headerMidY], [turnX, anchorY], [anchorX, anchorY]],
      };
    }

    // Tile 4 (Base-Center): route along the outermost right track and bottom bus to Tile 4's bottom vertex.
    if (item.index === 4) {
      const anchorX = tile.cx;
      const anchorY = roundCoordinate(tile.cy + R);
      return {
        ...item,
        x: rightColX,
        anchor: { x: anchorX, y: anchorY },
        route: "orthogonal",
        points: [
          [rightStartX, item.headerMidY],
          [rightLaneOuter, item.headerMidY],
          [rightLaneOuter, bottomBusY],
          [anchorX, bottomBusY],
          [anchorX, anchorY],
        ],
      };
    }

    const anchorX = roundCoordinate(tile.cx + a);
    const anchorY = tile.cy;
    const aligned = Math.abs(item.headerMidY - anchorY) <= 1;
    const turnX = item.index === 2 ? rightLaneInner : rightLaneMid;
    return {
      ...item,
      x: rightColX,
      anchor: { x: anchorX, y: anchorY },
      route: aligned ? "straight" : "orthogonal",
      points: aligned
        ? [[rightStartX, anchorY], [anchorX, anchorY]]
        : [[rightStartX, item.headerMidY], [turnX, item.headerMidY], [turnX, anchorY], [anchorX, anchorY]],
    };
  };

  const callouts = [...leftCallouts, ...rightCallouts].map(buildCalloutLeader);
  const noteY = roundCoordinate(Math.max(y2 + R + HEX.noteGap, bottomBusY + 12));
  const maxBottomY = Math.max(
    noteY + noteBlock.height,
    ...callouts.map((c) => c.topY + c.blockHeight),
  );
  const height = evenCeil(maxBottomY + CALLOUT.padY);

  return {
    width,
    height,
    cx,
    colWidth,
    badgeSize,
    tiles,
    callouts,
    noteBlock,
    noteY,
  };
}

export function HexagonPuzzlePyramidBody({ layout, options = {} }) {
  const theme = useTheme();
  const { colors, appearance } = theme;
  const isDark = appearance === "dark";
  const isPalette = options.colors === "palette";
  const primaryAccent = options.accent ?? colors.accent;

  const paletteColors = itemColors(6, {
    ...options,
    accent: primaryAccent,
    palette: options.palette || colors.palette,
  });

  // In single-accent mode, step cleanly across tiers (deepest apex -> rich mid -> lighter-mid base)
  // with subtle left-to-right variation so every interlocking jigsaw tab pops clearly against its neighbor.
  const tileColor = (index) => {
    if (isPalette) return paletteColors[index];
    const lightRamp = [
      mixHex(primaryAccent, colors.strong, 0.44),
      mixHex(primaryAccent, colors.strong, 0.16),
      mixHex(primaryAccent, colors.surface, 0.14),
      mixHex(primaryAccent, colors.strong, 0.28),
      mixHex(primaryAccent, colors.surface, 0.34),
      primaryAccent,
    ];
    const darkRamp = [
      mixHex(primaryAccent, colors.strong, 0.26),
      mixHex(primaryAccent, colors.surface, 0.14),
      primaryAccent,
      mixHex(primaryAccent, colors.surface, 0.28),
      mixHex(primaryAccent, colors.strong, 0.16),
      mixHex(primaryAccent, colors.surface, 0.08),
    ];
    return isDark ? darkRamp[index] : lightRamp[index];
  };

  const idScope = `${layout.cx}-${primaryAccent}-${isPalette ? "p" : "a"}-${appearance}`;

  return (
    <g className="hexagon-puzzle-pyramid">
      <defs>
        {layout.tiles.map((tile) => {
          const base = tileColor(tile.index);
          const lit = mixHex(base, colors.surface, isDark ? 0.14 : 0.2);
          const deep = mixHex(base, colors.strong, isDark ? 0.24 : 0.14);
          const gradId = scopedId("hpp-tile", [idScope, tile.index, base]);
          return (
            <linearGradient key={gradId} id={gradId} x1="15%" y1="5%" x2="85%" y2="95%">
              <stop offset="0%" stopColor={lit} />
              <stop offset="55%" stopColor={base} />
              <stop offset="100%" stopColor={deep} />
            </linearGradient>
          );
        })}
      </defs>

      {/* Layer 1: Six interlocking hexagon puzzle tiles */}
      <g className="pyramid-tiles">
        {layout.tiles.map((tile) => {
          const base = tileColor(tile.index);
          const gradId = scopedId("hpp-tile", [idScope, tile.index, base]);
          const ink = textOn(base);
          return (
            <g key={`tile-${tile.index}`} className="puzzle-hex-tile">
              {!isDark ? (
                <path d={tile.shadowPath} fill={colors.strong} fillOpacity={0.07} aria-hidden="true" />
              ) : null}
              <path d={tile.path} fill={`url(#${gradId})`} />
              <path
                d={tile.path}
                fill="none"
                stroke={colors.surface}
                strokeOpacity={isDark ? 0.16 : 0.3}
                strokeWidth={LINE_WIDTHS.hairline}
              />
              <StableIcon
                icon={tile.level.icon}
                x={tile.iconX}
                y={tile.iconY}
                size={HEX.iconSize}
                color={ink}
              />
              <text
                x={tile.cx}
                y={centeredBaseline(tile.numberY - 7, { size: HEX.numberSize, lineSpacing: 14 })}
                textAnchor="middle"
                fontSize={HEX.numberSize}
                fontWeight={FONT_WEIGHTS.bold}
                fill={ink}
                fillOpacity={0.78}
              >
                {tile.numberText}
              </text>
            </g>
          );
        })}
      </g>

      {/* Layer 2: Quiet leaders and boundary markers linking callouts to their puzzle hexagons */}
      <g className="pyramid-leaders">
        {layout.callouts.map((item) => {
          const accent = tileColor(item.index);
          const lineColor = mixHex(accent, colors.line, 0.42);
          return (
            <g key={`leader-${item.index}`}>
              {item.route === "straight" ? (
                <Connector
                  x1={item.points[0][0]}
                  y1={item.points[0][1]}
                  x2={item.points[1][0]}
                  y2={item.points[1][1]}
                  color={lineColor}
                  lineWidth={LINE_WIDTHS.hairline}
                  dash="dashed"
                />
              ) : (
                <Connector
                  route="orthogonal"
                  points={item.points}
                  radius={10}
                  color={lineColor}
                  lineWidth={LINE_WIDTHS.hairline}
                  dash="dashed"
                />
              )}
              <Marker
                x={item.anchor.x}
                y={item.anchor.y}
                size="sm"
                kind="ring"
                color={accent}
                backdrop={colors.surface}
              />
            </g>
          );
        })}
      </g>

      {/* Layer 3: Six paired flanking callout blocks (3 left, 3 right) */}
      <g className="pyramid-callouts">
        {layout.callouts.map((item) => {
          const accent = tileColor(item.index);
          const headingColor = accentShade(accent, theme);
          const isLeft = item.side === "left";
          const anchor = isLeft ? "end" : "start";
          const badgeX = isLeft
            ? roundCoordinate(item.x + layout.colWidth - layout.badgeSize)
            : item.x;
          const badgeY = roundCoordinate(item.topY + (item.headerHeight - layout.badgeSize) / 2);
          const titleX = isLeft
            ? roundCoordinate(badgeX - CALLOUT.badgeGap)
            : roundCoordinate(item.x + layout.badgeSize + CALLOUT.badgeGap);
          const titleY = roundCoordinate(item.topY + (item.headerHeight - item.titleBlock.height) / 2);
          const descX = isLeft ? roundCoordinate(item.x + layout.colWidth) : item.x;
          const descY = roundCoordinate(item.topY + item.headerHeight + CALLOUT.titleGap);

          return (
            <g key={`callout-${item.index}`} className="puzzle-callout">
              <Badge
                x={badgeX}
                y={badgeY}
                size="sm"
                radius="full"
                variant="solid"
                shell={false}
                borderStyle="none"
                color={accent}
                label={item.badgeLabel}
              />
              <TextLines
                textLines={item.titleBlock}
                x={titleX}
                y={titleY}
                anchor={anchor}
                textColor={headingColor}
              />
              <TextLines
                textLines={item.descBlock}
                x={descX}
                y={descY}
                anchor={anchor}
                textColor={colors.body}
              />
            </g>
          );
        })}
      </g>

      {/* Quiet schematic note per design-family-rules.md */}
      <TextLines
        textLines={layout.noteBlock}
        x={layout.cx}
        y={layout.noteY}
        anchor="middle"
        textColor={colors.muted}
      />
    </g>
  );
}

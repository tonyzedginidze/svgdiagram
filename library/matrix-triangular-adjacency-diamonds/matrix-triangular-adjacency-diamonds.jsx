import React from "react";
import {
  Divider, LegendItem, STATUS_TONES, StyleShape, Surface, TYPE_SCALE, TextLines, accentTint, evenCeil, legendColumns, measureLegendItem,
  mixHex, roundCoordinate, roundedPolygonPath, scopedId, seriesColors, styleGeometry, styleText, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// The diamond lattice: one row pitch sets every cell, since a cell spans half a pitch each way from the point exactly
// between its two rows; gap is the clear channel between neighbouring tiles and tabs.
// margin keeps the focus ribbon's outline inside the body where it runs along the outer edges.
export const GRID = Object.freeze({ minPitch: 48, gap: 5, tileRadius: 4, margin: 2 });
// A related cell is a shallow four-faceted stud: its flat top is this share of the tile's half-diagonal, and each facet
// shades the tile's own fill toward the theme's light or shade, lit from the upper left.
const STUD = Object.freeze({ top: 0.6, facets: Object.freeze({ upperLeft: -0.5, upperRight: 0.04, lowerRight: 0.14, lowerLeft: 0.08 }), edge: 1 });
// The label tabs: text padding inside the rectangular body (the pointed end is the row's first half-cell), the label
// column's width range, and the corner rounding of the tab.
const TAB = Object.freeze({ padY: 10, minText: 96, maxText: 184, wordCap: 240, radius: 6 });
// Relation dots: the largest radius as a share of the half-pitch, the three ordinal strength radii as shares of it, the
// one radius used when no strengths are supplied, and the light carrier ring that keeps a dot apart from its tile.
const DOT = Object.freeze({ largest: 0.42, levels: Object.freeze([0.5, 0.75, 1]), plain: 0.8, carrier: 1.5 });
// The focus ribbon: its outline weight along the focused item's tab and both diagonals.
const FOCUS = Object.freeze({ outline: 1.25, ribbonMix: 0.62 });
// The key beside the lattice's apex: distance from the apex, inner padding, row gaps, and the text column's width.
const KEY = Object.freeze({ gap: 32, padX: 16, padY: 14, rowGap: 10, sectionGap: 14, maxText: 168 });

const point = (x, y) => [roundCoordinate(x), roundCoordinate(y)];

// A convex polygon moved inward by distance along every edge, corners re-met where the moved edges cross, so channels
// between neighbouring shapes keep one width along straight and diagonal sides alike.
function insetConvex(points, distance) {
  const area = points.reduce((sum, [x, y], index) => {
    const [nx, ny] = points[(index + 1) % points.length];
    return sum + x * ny - nx * y;
  }, 0);
  const inward = area > 0 ? 1 : -1;
  const lines = points.map(([x, y], index) => {
    const [nx, ny] = points[(index + 1) % points.length];
    const length = Math.hypot(nx - x, ny - y);
    const [ux, uy] = [(nx - x) / length, (ny - y) / length];
    const [ox, oy] = [-uy * inward * distance, ux * inward * distance];
    return { x: x + ox, y: y + oy, ux, uy };
  });
  return lines.map((line, index) => {
    const previous = lines[(index + lines.length - 1) % lines.length];
    const cross = previous.ux * line.uy - previous.uy * line.ux;
    const t = ((line.x - previous.x) * line.uy - (line.y - previous.y) * line.ux) / cross;
    return point(previous.x + previous.ux * t, previous.y + previous.uy * t);
  });
}

function withoutRepeats(points) {
  return points.filter(([x, y], index) => {
    const [px, py] = points[(index + points.length - 1) % points.length];
    return x !== px || y !== py;
  });
}

const diamond = ([cx, cy], half) => [point(cx - half, cy), point(cx, cy - half), point(cx + half, cy), point(cx, cy + half)];

// The four facets and flat top of a stud on a diamond tile centered at center with half-diagonal half.
function studFacets(center, half) {
  const [left, top, right, bottom] = diamond(center, half);
  const [innerLeft, innerTop, innerRight, innerBottom] = diamond(center, half * STUD.top);
  return {
    upperLeft: [left, top, innerTop, innerLeft],
    upperRight: [top, right, innerRight, innerTop],
    lowerRight: [right, bottom, innerBottom, innerRight],
    lowerLeft: [bottom, left, innerLeft, innerBottom],
    top: [innerLeft, innerTop, innerRight, innerBottom],
  };
}

// The outline of one item's whole row: its tab, then the cells it shares with every earlier item running up-right and
// with every later item running down-right, meeting at the tab's point.
function ribbonOutline({ index, count, left, x0, half, rowY }) {
  const y = rowY, up = index, down = count - 1 - index;
  return withoutRepeats([
    point(left, y - half), point(x0, y - half),
    point(x0 + up * half, y - (up + 1) * half), point(x0 + (up + 1) * half, y - up * half),
    point(x0 + half, y),
    point(x0 + (down + 1) * half, y + down * half), point(x0 + down * half, y + (down + 1) * half),
    point(x0, y + half), point(left, y + half),
  ]);
}

function measureKey({ relationKinds, strengthLevels }, measureText, dotRadii) {
  const kinds = relationKinds.map((kind) => measureLegendItem({ label: kind.label }, { shape: "circle", maxWidth: KEY.maxText, wordCap: KEY.maxText * 1.4, measureText }));
  const columns = legendColumns(kinds);
  const dotColumn = evenCeil(dotRadii[dotRadii.length - 1] * 2);
  const levels = strengthLevels?.map((label) => wrapLines(label, { style: TYPE_SCALE.body, maxWidth: KEY.maxText, wordCap: KEY.maxText * 1.4, measureText })) ?? [];
  const levelPitch = Math.max(dotColumn, TYPE_SCALE.body.lineSpacing);
  const levelWidth = levels.length ? dotColumn + KEY.rowGap + Math.max(...levels.map((block) => block.width)) : 0;
  const innerWidth = Math.max(columns.width, levelWidth);
  let cursor = KEY.padY;
  const kindRows = kinds.map((item) => {
    const row = { item, y: cursor };
    cursor += item.height + KEY.rowGap;
    return row;
  });
  cursor -= KEY.rowGap;
  let divider = null;
  const levelRows = [];
  if (levels.length) {
    divider = cursor + KEY.sectionGap;
    cursor = divider + KEY.sectionGap;
    levels.forEach((block, level) => {
      const rowHeight = Math.max(levelPitch, block.height);
      levelRows.push({ block, level, y: cursor, height: rowHeight });
      cursor += rowHeight + KEY.rowGap;
    });
    cursor -= KEY.rowGap;
  }
  return {
    columns, kindRows, levelRows, divider, dotColumn,
    width: evenCeil(KEY.padX * 2 + innerWidth),
    height: evenCeil(cursor + KEY.padY),
  };
}

export function layoutTriangularAdjacency(parameters, measureText, options) {
  const { nodes, relationKinds, edges, strengthLevels, focus } = parameters;
  const count = nodes.length;
  const geometry = styleGeometry(options);
  const labelStyle = styleText(options).title;

  const labels = nodes.map((node) => wrapLines(node.label, { style: labelStyle, maxWidth: TAB.maxText * geometry.textScale, wordCap: TAB.wordCap * geometry.textScale, measureText }));
  const textWidth = Math.max(TAB.minText, ...labels.map((block) => block.width));
  const pitch = evenCeil(Math.max(GRID.minPitch, ...labels.map((block) => block.height + TAB.padY * 2)));
  const half = pitch / 2;
  const left = GRID.margin;
  const x0 = left + evenCeil(geometry.padding * 2 + textWidth);
  const inset = GRID.gap / 2;
  const tileHalf = half - inset * Math.SQRT2;
  const largestDot = roundCoordinate(half * DOT.largest);
  const dotRadii = DOT.levels.map((share) => roundCoordinate(largestDot * share));
  const plainDot = roundCoordinate(largestDot * DOT.plain);

  const key = measureKey({ relationKinds, strengthLevels }, measureText, dotRadii);
  const gridHeight = count * pitch + GRID.margin * 2;
  const height = Math.max(gridHeight, key.height);
  const top = roundCoordinate((height - gridHeight) / 2);
  const rowY = (index) => top + GRID.margin + half + index * pitch;
  const apexX = x0 + count * half;

  const tabs = nodes.map((node, index) => {
    const y = rowY(index);
    const outline = [point(left, y - half), point(x0, y - half), point(x0 + half, y), point(x0, y + half), point(left, y + half)];
    return {
      index,
      label: labels[index],
      points: insetConvex(outline, inset),
      textX: left + geometry.padding,
      textY: roundCoordinate(y - labels[index].height / 2),
      focused: node.label === focus,
    };
  });

  const position = new Map(nodes.map((node, index) => [node.label, index]));
  const kindIndex = new Map(relationKinds.map((kind, index) => [kind.label, index]));
  const relationAt = new Map(edges.map((edge) => {
    const [a, b] = [position.get(edge.from), position.get(edge.to)].sort((p, q) => p - q);
    return [JSON.stringify([a, b]), edge];
  }));
  const focusIndex = focus === undefined ? -1 : position.get(focus);

  const cells = [];
  for (let first = 0; first < count; first += 1) {
    for (let second = first + 1; second < count; second += 1) {
      const center = point(x0 + (second - first) * half, (rowY(first) + rowY(second)) / 2);
      const edge = relationAt.get(JSON.stringify([first, second]));
      cells.push({
        key: `${first}-${second}`,
        center,
        tile: diamond(center, tileHalf),
        focused: first === focusIndex || second === focusIndex,
        ...(edge && {
          kind: kindIndex.get(edge.kind),
          radius: edge.strength === undefined ? plainDot : dotRadii[edge.strength - 1],
          facets: studFacets(center, tileHalf),
        }),
      });
    }
  }

  const ribbon = focusIndex < 0 ? null : ribbonOutline({ index: focusIndex, count, left, x0, half, rowY: rowY(focusIndex) });
  const keyX = evenCeil(apexX + KEY.gap);
  const keyY = roundCoordinate((height - key.height) / 2);

  return {
    tabs, cells, ribbon, geometry, dotRadii,
    key: { ...key, x: keyX, y: keyY },
    width: keyX + key.width,
    height,
  };
}

// A tab's label reads its ink inside the tab's own contrast context.
function TabLabel({ tab }) {
  const { colors } = useTheme();
  return <TextLines textLines={tab.label} x={tab.textX} y={tab.textY} textColor={colors.strong} />;
}

function Stud({ cell, fill, light, shade }) {
  const clipId = scopedId("adjacency-stud", [cell.key, ...cell.tile.flat()]);
  const facet = (name) => {
    const amount = STUD.facets[name];
    return amount < 0 ? mixHex(fill, light, -amount) : mixHex(fill, shade, amount);
  };
  const outline = roundedPolygonPath(cell.tile, GRID.tileRadius);
  return <g>
    <defs><clipPath id={clipId}><path d={outline} /></clipPath></defs>
    <g clipPath={`url(#${clipId})`}>
      {["upperLeft", "upperRight", "lowerRight", "lowerLeft"].map((name) => (
        <polygon key={name} points={cell.facets[name].map((corner) => corner.join(",")).join(" ")} fill={facet(name)} stroke={facet(name)} strokeWidth={0.5} strokeLinejoin="round" />
      ))}
      <polygon points={cell.facets.top.map((corner) => corner.join(",")).join(" ")} fill={fill} />
    </g>
    <path d={outline} fill="none" stroke={shade} strokeOpacity={0.14} strokeWidth={STUD.edge} />
  </g>;
}

function Dot({ x, y, radius, color, carrier }) {
  return <circle cx={x} cy={y} r={radius} fill={color} stroke={carrier} strokeWidth={DOT.carrier} />;
}

export function TriangularAdjacencyBody({ layout, parameters, options }) {
  const theme = useTheme(), { colors } = theme;
  const dark = theme.mode === "dark";
  const [light, shade] = dark ? [colors.strong, colors.surface] : [colors.surface, colors.strong];
  const accent = options.accent ?? colors.accent;
  const toned = parameters.relationKinds[0].tone !== undefined;
  const kindColors = toned
    ? parameters.relationKinds.map((kind) => STATUS_TONES[kind.tone])
    : seriesColors(parameters.relationKinds.length, { palette: options.palette || colors.palette, theme });
  const focusTint = accentTint(accent, theme);
  const ribbonFill = mixHex(accent, colors.surface, FOCUS.ribbonMix);
  const tabPaint = { ...layout.geometry, options: { ...options, cardFill: "solid", borderWeight: "fine", shadow: "none" } };
  const { key } = layout;

  return <g className="matrix-triangular-adjacency-diamonds">
    {layout.ribbon && (
      <path className="adjacency-focus-ribbon" d={roundedPolygonPath(layout.ribbon, GRID.tileRadius)} fill={ribbonFill} stroke={accent} strokeWidth={FOCUS.outline} strokeLinejoin="round" />
    )}
    {layout.tabs.map((tab) => (
      <StyleShape key={tab.index} points={tab.points} color={tab.focused ? focusTint : colors.surface} treatment={tabPaint} radius={TAB.radius}>
        <TabLabel tab={tab} />
      </StyleShape>
    ))}
    {layout.cells.map((cell) => {
      if (cell.kind === undefined) {
        return <path key={cell.key} d={roundedPolygonPath(cell.tile, GRID.tileRadius)} fill={cell.focused ? focusTint : colors.soft} stroke={cell.focused ? ribbonFill : colors.edge} strokeWidth={1} />;
      }
      const color = kindColors[cell.kind];
      return <g key={cell.key}>
        <Stud cell={cell} fill={cell.focused ? focusTint : accentTint(color, theme)} light={light} shade={shade} />
        <Dot x={cell.center[0]} y={cell.center[1]} radius={cell.radius} color={color} carrier={colors.surface} />
      </g>;
    })}
    <g className="adjacency-key">
      <Surface x={key.x} y={key.y} width={key.width} height={key.height} />
      {key.kindRows.map((row, index) => (
        <LegendItem key={index} legendItem={row.item} x={key.x + KEY.padX} y={key.y + row.y} color={kindColors[index]} columns={key.columns} />
      ))}
      {key.divider !== null && <Divider x={key.x + KEY.padX} y={key.y + key.divider} length={key.width - KEY.padX * 2} />}
      {key.levelRows.map((row) => {
        const middle = roundCoordinate(key.y + row.y + row.height / 2);
        return <g key={row.level}>
          <Dot x={roundCoordinate(key.x + KEY.padX + key.dotColumn / 2)} y={middle} radius={layout.dotRadii[row.level]} color={colors.muted} carrier={colors.surface} />
          <TextLines textLines={row.block} x={key.x + KEY.padX + key.dotColumn + KEY.rowGap} y={roundCoordinate(middle - row.block.height / 2)} textColor={colors.body} />
        </g>;
      })}
    </g>
  </g>;
}

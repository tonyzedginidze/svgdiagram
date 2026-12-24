import React from "react";
import {
  englishLabels,
  Connector, SolidShadow, StyleSolid, Surface, TYPE_SCALE, TextLines, amountFormatter, boxFaces, contactShadow, decimalIntegerGrid, evenCeil, flowRows,
  isometricPaintOrder, measureLines, mixHex, paletteColor, roundCoordinate, roundedPolygonPath, scopedId, seriesColors, styleGeometry, sumAmounts, textOn,
  useTheme, visibleParts, wrapLines,
} from "svgdiagram-ai/kit";

// The most bricks one column may stack, and the least the tallest column needs for the wall to read as a wall.
export const BRICK_LIMITS = Object.freeze({ bricks: 18, tallest: 4 });

// A front-on oblique view: length runs straight across, height straight up, and depth recedes up and right by these
// shares of itself, so every brick's front face stays square on and its top and right end show their thickness.
const VIEW = Object.freeze({ depthX: 0.45, depthY: 0.32 });
// One course of the wall: a brick height plus its bed joint, the wall's depth, the mortar joint between bricks and how
// far the mortar is raked back from the brick faces, and the least column pitch.
const BRICK = Object.freeze({ course: 18, depth: 40, joint: 3, rake: 3, minPitch: 68 });
// The concrete plinth under the wall: how far it reaches past the wall's ends, in front and behind, the padding and
// line gap of the period and total labels on its front face, the inset that keeps them inside their column, and the
// widest a single word may push a column.
const PLINTH = Object.freeze({ side: 30, front: 24, back: 16, padY: 6, lineGap: 2, inset: 8, wordCap: 140 });
// The pool around the wall's foot: how far it reaches past the wall's ends, in front and behind, and how strongly its
// front face, end face and surface tint what lies behind them, with the stroke of its surface edges and water lines.
const WATER = Object.freeze({ side: 16, front: 12, back: 10, frontOpacity: 0.12, endOpacity: 0.2, surfaceOpacity: 0.3, line: 1.5, edgeShade: 0.3 });
// The flag on the tallest column: the least pole above the column's top, the clear gap under the flag, the label
// padding, the swallowtail notch depth and the pole width.
const FLAG = Object.freeze({ pole: 26, gap: 8, padX: 8, padY: 3, notch: 8, poleWidth: 1.5 });
// The water level's label beside the pool.
const LEVEL = Object.freeze({ gap: 12, lineGap: 2 });
// The key under the plinth: its gap below the plinth, the gap between entries and rows, the scale of its sample bricks
// and the gaps beside them.
const KEY = Object.freeze({ gap: 18, itemGap: 24, rowGap: 8, scale: 0.55, swatchGap: 8, valueGap: 6 });
// The contact shadows under the wall and under the plinth.
const SHADOW = Object.freeze({ wall: 3, plinth: 6 });

// Each value and the reference level on one exact decimal grid with the unit: whole bricks per series per period, and
// the reference level in bricks.
export function brickCounts(unitValue, series, referenceValue) {
  const values = series.flatMap((entry) => entry.values);
  const [unit, reference, ...amounts] = decimalIntegerGrid([unitValue, referenceValue, ...values]).values;
  const counts = series.map((entry, seriesIndex) => entry.values.map((_, period) => {
    const amount = amounts[seriesIndex * entry.values.length + period];
    if (amount % unit !== 0n) throw new TypeError(`series[${seriesIndex}].values[${period}] is not a whole number of bricks; choose a unitValue that divides every value`);
    return Number(amount / unit);
  }));
  const totals = series[0].values.map((_, period) => counts.reduce((sum, row) => sum + row[period], 0));
  const tallest = Math.max(...totals);
  if (tallest > BRICK_LIMITS.bricks) throw new TypeError(`A column needs ${tallest} bricks, more than ${BRICK_LIMITS.bricks}; choose a larger unitValue`);
  if (tallest < BRICK_LIMITS.tallest) throw new TypeError(`The tallest column needs at least ${BRICK_LIMITS.tallest} bricks; choose a smaller unitValue`);
  const level = Number(reference) / Number(unit);
  if (level > BRICK_LIMITS.bricks) throw new TypeError(`referenceLine.value must be at most ${BRICK_LIMITS.bricks} bricks of unitValue`);
  return { counts, totals, level };
}

const obliqueProjection = ([u, v, z]) => [roundCoordinate(u + (BRICK.depth - v) * VIEW.depthX), roundCoordinate((v - BRICK.depth) * VIEW.depthY - z)];
const quad = (corners) => corners.map(obliqueProjection);
const box = (at, size) => ({ at, size });

// The silhouette of a box as its three visible faces, for covering what lies behind it.
const silhouette = ({ at, size }) => Object.values(boxFaces(obliqueProjection, at, size));

function measureKey(sample, series, unitText, formatAmount, totals, measureText, maxWidth) {
  const xs = Object.values(sample).flat().map(([x]) => x), ys = Object.values(sample).flat().map(([, y]) => y);
  const swatch = { width: (Math.max(...xs) - Math.min(...xs)) * KEY.scale, height: (Math.max(...ys) - Math.min(...ys)) * KEY.scale, top: Math.min(...ys) };
  const entry = (label, value) => {
    const text = measureLines([label], { style: TYPE_SCALE.small, measureText });
    const amount = value === undefined ? undefined : measureLines([value], { style: TYPE_SCALE.smallStrong, measureText });
    const width = Math.ceil(swatch.width + KEY.swatchGap + text.width + (amount ? KEY.valueGap + amount.width : 0));
    return { text, amount, width };
  };
  const items = [
    ...series.map((entry_, index) => ({ ...entry(entry_.name, formatAmount(totals[index])), series: index })),
    { ...entry(unitText), series: null },
  ];
  const rowHeight = Math.max(swatch.height, ...items.map((item) => Math.max(item.text.height, item.amount?.height ?? 0)));
  return { swatch, items, rowHeight, rows: flowRows(items, { maxWidth, gap: KEY.itemGap, rowGap: KEY.rowGap, rowHeight }) };
}

export function layoutMaturityWall({ prefix, suffix, unitValue, categories, series, referenceLine }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options);
  const { counts, totals: brickTotals, level } = brickCounts(unitValue, series, referenceLine.value);
  const periodTotals = categories.map((_, period) => sumAmounts(series.map((entry) => entry.values[period])));
  const seriesTotals = series.map((entry) => sumAmounts(entry.values));
  const formatAmount = amountFormatter([unitValue, referenceLine.value, ...periodTotals, ...seriesTotals], { prefix, suffix }, localize.language);

  const totalText = periodTotals.map((total) => measureLines([formatAmount(total)], { style: TYPE_SCALE.smallStrong, measureText }));
  const firstPitch = Math.max(BRICK.minPitch, ...totalText.map((text) => Math.ceil(text.width) + PLINTH.inset * 2));
  const periodText = categories.map((label) => wrapLines(label, { style: TYPE_SCALE.small, maxWidth: firstPitch - PLINTH.inset * 2, wordCap: PLINTH.wordCap, measureText }));
  const pitch = evenCeil(Math.max(firstPitch, ...periodText.map((text) => text.width + PLINTH.inset * 2)));
  const periodHeight = Math.max(...periodText.map((text) => text.height)), totalHeight = Math.max(...totalText.map((text) => text.height));
  const plinthHeight = evenCeil(PLINTH.padY * 2 + periodHeight + PLINTH.lineGap + totalHeight);

  const { course, depth, joint, rake } = BRICK;
  const length = pitch - joint, wallLength = categories.length * pitch;
  const heights = brickTotals.map((count) => count * course);
  const waterZ = roundCoordinate(level * course);

  // The masonry: per column, a raked bed joint under each brick and the brick on it, colored by the series it belongs
  // to; between neighboring columns, a raked head joint as tall as the shorter of the two.
  const solids = [];
  categories.forEach((_, period) => {
    let course_ = 0;
    series.forEach((_, seriesIndex) => {
      for (let brick = 0; brick < counts[seriesIndex][period]; brick++) {
        const u = period * pitch + joint / 2, z = course_ * course;
        solids.push({ kind: "bed", ...box([u, 0, z], [length, depth - rake, joint]) });
        solids.push({ kind: "brick", series: seriesIndex, ...box([u, 0, z + joint], [length, depth, course - joint]) });
        course_ += 1;
      }
    });
    if (period < categories.length - 1) {
      const shared = Math.min(heights[period], heights[period + 1]);
      if (shared > 0) solids.push({ kind: "head", ...box([(period + 1) * pitch - joint / 2, 0, 0], [joint, depth - rake, shared]) });
    }
  });
  const ordered = isometricPaintOrder(solids).map((solid) => ({
    ...solid,
    offset: [solid.at[0], -solid.at[2]],
    ...(solid.kind === "head" && { faces: boxFaces(obliqueProjection, solid.at, solid.size) }),
  }));
  const prototypes = {
    brick: boxFaces(obliqueProjection, [0, 0, 0], [length, depth, course - joint]),
    bed: boxFaces(obliqueProjection, [0, 0, 0], [length, depth - rake, joint]),
  };

  // The pool: a translucent box from the plinth's top to the reference level around the wall's foot. Its surface is
  // left out wherever the masonry above the level stands in front of it.
  const water = { u0: -WATER.side, u1: wallLength + WATER.side, v0: -WATER.back, v1: depth + WATER.front };
  const above = heights.map((height, period) => (height > waterZ ? box([period * pitch + joint / 2, 0, waterZ], [length, depth, height - waterZ]) : null)).filter(Boolean);
  const headsAbove = solids.filter((solid) => solid.kind === "head" && solid.size[2] > waterZ).map((solid) => box([solid.at[0], 0, waterZ], [joint, depth - rake, solid.size[2] - waterZ]));
  const pool = waterZ > 0 && {
    front: quad([[water.u0, water.v1, 0], [water.u1, water.v1, 0], [water.u1, water.v1, waterZ], [water.u0, water.v1, waterZ]]),
    end: quad([[water.u1, water.v1, 0], [water.u1, water.v0, 0], [water.u1, water.v0, waterZ], [water.u1, water.v1, waterZ]]),
    surface: visibleParts(quad([[water.u0, water.v0, waterZ], [water.u1, water.v0, waterZ], [water.u1, water.v1, waterZ], [water.u0, water.v1, waterZ]]), [...above, ...headsAbove].flatMap(silhouette)),
    edges: [quad([[water.u0, water.v1, waterZ], [water.u1, water.v1, waterZ], [water.u1, water.v0, waterZ]])],
    marks: heights.flatMap((height, period) => {
      if (height <= waterZ) return [];
      const left = period * pitch + joint / 2, right = left + length;
      const exposed = period === categories.length - 1 || heights[period + 1] <= waterZ;
      return [quad([[left, depth, waterZ], [right, depth, waterZ], ...(exposed ? [[right, 0, waterZ]] : [])])];
    }),
  };

  const plinthAt = [-PLINTH.side, -PLINTH.back, -plinthHeight], plinthSize = [wallLength + PLINTH.side * 2, depth + PLINTH.back + PLINTH.front, plinthHeight];
  const plinthFootprint = [[plinthAt[0], plinthAt[1]], [plinthAt[0] + plinthSize[0], plinthAt[1]], [plinthAt[0] + plinthSize[0], plinthAt[1] + plinthSize[1]], [plinthAt[0], plinthAt[1] + plinthSize[1]]];
  const plinth = {
    faces: boxFaces(obliqueProjection, plinthAt, plinthSize),
    shadow: contactShadow(obliqueProjection, plinthFootprint, -plinthHeight, SHADOW.plinth),
  };
  const wallShadows = heights.map((height, period) => {
    if (!height) return null;
    const left = period * pitch + joint / 2;
    return contactShadow(obliqueProjection, [[left, 0], [left + length, 0], [left + length, depth], [left, depth]], 0, SHADOW.wall);
  }).filter(Boolean);

  // Period and total labels on the plinth's front face, each centered straight in front of its column.
  const [, faceTop] = obliqueProjection([0, plinthAt[1] + plinthSize[1], 0]);
  const plinthLabels = categories.map((_, period) => {
    const [x] = obliqueProjection([period * pitch + pitch / 2, plinthAt[1] + plinthSize[1], 0]);
    const periodY = roundCoordinate(faceTop + PLINTH.padY);
    return { x, periodY, totalY: roundCoordinate(periodY + periodHeight + PLINTH.lineGap), period: periodText[period], total: totalText[period] };
  });

  // A flag on every column of the greatest total, hung high enough to clear every column top under it.
  const tallest = Math.max(...heights);
  const flags = heights.map((height, period) => {
    if (height !== tallest) return null;
    const text = measureLines([formatAmount(periodTotals[period])], { style: TYPE_SCALE.smallStrong, measureText });
    const width = Math.ceil(text.width) + FLAG.padX * 2 + FLAG.notch, flagHeight = Math.ceil(text.height) + FLAG.padY * 2;
    const [x, baseY] = obliqueProjection([period * pitch + pitch / 2, depth / 2, height]);
    const covered = heights.map((other, index) => {
      const [left] = obliqueProjection([index * pitch, depth, other]), [right, top] = obliqueProjection([(index + 1) * pitch, 0, other]);
      return right >= x && left <= x + width ? top : Infinity;
    });
    const top = roundCoordinate(Math.min(baseY - FLAG.pole, Math.min(...covered) - FLAG.gap - flagHeight));
    return { period, x, baseY, top, width, height: flagHeight, text };
  }).filter(Boolean);

  // The level's label beside the pool's end, centered on its surface edge, clear of any flag.
  const levelLabel = measureLines([referenceLine.label], { style: TYPE_SCALE.smallStrong, measureText });
  const levelValue = measureLines([formatAmount(referenceLine.value)], { style: TYPE_SCALE.small, measureText });
  const levelHeight = levelLabel.height + LEVEL.lineGap + levelValue.height;
  const [poolRight] = obliqueProjection([water.u1, water.v0, 0]), [, levelMiddle] = obliqueProjection([water.u1, (water.v0 + water.v1) / 2, waterZ]);
  const levelTop = roundCoordinate(levelMiddle - levelHeight / 2);
  const levelWidth = Math.max(levelLabel.width, levelValue.width);
  const flagRight = Math.max(-Infinity, ...flags.filter((flag) => flag.top < levelTop + levelHeight && flag.top + flag.height > levelTop).map((flag) => flag.x + flag.width));
  const levelX = roundCoordinate(Math.max(poolRight, flagRight) + LEVEL.gap);
  const level_ = { x: levelX, y: levelTop, label: levelLabel, value: levelValue, valueY: roundCoordinate(levelTop + levelLabel.height + LEVEL.lineGap), width: levelWidth, height: levelHeight };

  // The key under the plinth: a sample brick per series with its name and total, then what one brick stands for.
  const [plinthLeft] = obliqueProjection([plinthAt[0], plinthAt[1] + plinthSize[1], 0]);
  const [plinthRight] = obliqueProjection([plinthAt[0] + plinthSize[0], plinthAt[1], 0]);
  const plinthBottom = Math.max(...plinth.shadow.map(([, y]) => y), faceTop + plinthHeight);
  const key = measureKey(prototypes.brick, series, localize("One brick = {0}", [formatAmount(unitValue)]), formatAmount, seriesTotals, measureText, plinthRight - plinthLeft);
  const keyTop = roundCoordinate(plinthBottom + KEY.gap);

  const points = [
    ...Object.values(plinth.faces).flat(), ...plinth.shadow,
    ...heights.flatMap((height, period) => (height ? silhouette(box([period * pitch, 0, 0], [pitch, depth, height])).flat() : [])),
    ...(pool ? [...pool.front, ...pool.end] : []),
    ...flags.flatMap((flag) => [[flag.x, flag.top], [flag.x + flag.width, flag.top + flag.height]]),
    [level_.x, level_.y], [level_.x + level_.width, level_.y + level_.height],
    [plinthLeft, keyTop], [plinthLeft + key.rows.width, keyTop + key.rows.height],
  ];
  const minX = Math.min(...points.map(([x]) => x)), minY = Math.min(...points.map(([, y]) => y));
  const maxX = Math.max(...points.map(([x]) => x)), maxY = Math.max(...points.map(([, y]) => y));
  return {
    width: evenCeil(maxX - minX + padding * 2), height: evenCeil(maxY - minY + padding * 2),
    shift: [roundCoordinate(padding - minX), roundCoordinate(padding - minY)],
    seriesCount: series.length, prototypes, ordered, pool, plinth, wallShadows, plinthLabels, flags, level: level_,
    key: { ...key, x: plinthLeft, y: keyTop },
  };
}

const polygonPoints = (points) => points.map((point) => point.join(",")).join(" ");
const ringsPath = (parts) => parts.flatMap((rings) => rings.map((ring) => `M${ring.map((point) => point.join(" ")).join("L")}Z`)).join("");

function Pool({ pool, colors }) {
  const water = paletteColor("cyan"), edge = mixHex(water, colors.strong, WATER.edgeShade);
  return <g>
    <polygon points={polygonPoints(pool.front)} fill={water} fillOpacity={WATER.frontOpacity} />
    <polygon points={polygonPoints(pool.end)} fill={water} fillOpacity={WATER.endOpacity} />
    <path d={ringsPath(pool.surface)} fill={water} fillOpacity={WATER.surfaceOpacity} fillRule="evenodd" />
    {[...pool.edges, ...pool.marks].map((line, index) => <polyline key={index} points={polygonPoints(line)} fill="none" stroke={edge} strokeWidth={WATER.line} strokeLinecap="round" strokeLinejoin="round" />)}
  </g>;
}

function Flag({ flag, colors }) {
  const { x, top, width, height } = flag;
  const fill = colors.strong;
  const outline = [[x, top], [x + width, top], [x + width - FLAG.notch, top + height / 2], [x + width, top + height], [x, top + height]];
  return <g>
    <Connector x1={x} y1={flag.baseY} x2={x} y2={top} color={colors.body} lineWidth={FLAG.poleWidth} cap="round" />
    <path d={roundedPolygonPath(outline, 2)} fill={fill} />
    <TextLines textLines={flag.text} x={x + FLAG.padX} y={top + FLAG.padY} textColor={textOn(fill)} />
  </g>;
}

export function MaturityWallBody({ layout, options }) {
  const theme = useTheme();
  const { colors } = theme;
  const fills = seriesColors(layout.seriesCount, { palette: options.palette || colors.palette, theme });
  const mortar = mixHex(colors.edge, colors.surface, 0.35);
  const treatment = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const brickId = (series) => scopedId("maturity-wall-brick", [fills[series], ...layout.prototypes.brick.left.flat()]);
  const bedId = scopedId("maturity-wall-bed", [mortar, ...layout.prototypes.bed.left.flat()]);
  const { key } = layout;
  const swatchFaces = layout.prototypes.brick;
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} />
    <g transform={`translate(${layout.shift[0]} ${layout.shift[1]})`}>
      <defs>
        {fills.map((fill, series) => <g key={series} id={brickId(series)}><StyleSolid faces={layout.prototypes.brick} color={fill} treatment={treatment} /></g>)}
        <g id={bedId}><StyleSolid faces={layout.prototypes.bed} color={mortar} treatment={treatment} /></g>
      </defs>
      <SolidShadow kind="contact" points={layout.plinth.shadow} />
      <StyleSolid faces={layout.plinth.faces} color={colors.edge} treatment={treatment} />
      {layout.wallShadows.map((points, index) => <SolidShadow key={index} kind="contact" points={points} />)}
      {layout.ordered.map((solid, index) => {
        if (solid.kind === "head") return <StyleSolid key={index} faces={solid.faces} color={mortar} treatment={treatment} />;
        const href = solid.kind === "brick" ? brickId(solid.series) : bedId;
        return <use key={index} href={`#${href}`} x={solid.offset[0]} y={solid.offset[1]} />;
      })}
      {layout.pool && <Pool pool={layout.pool} colors={colors} />}
      {layout.plinthLabels.map((label, index) => <g key={index}>
        <TextLines textLines={label.period} x={label.x} y={label.periodY} anchor="middle" textColor={colors.body} />
        <TextLines textLines={label.total} x={label.x} y={label.totalY} anchor="middle" textColor={colors.strong} />
      </g>)}
      {layout.flags.map((flag) => <Flag key={flag.period} flag={flag} colors={colors} />)}
      <TextLines textLines={layout.level.label} x={layout.level.x} y={layout.level.y} textColor={colors.strong} />
      <TextLines textLines={layout.level.value} x={layout.level.x} y={layout.level.valueY} textColor={colors.body} />
      {key.rows.lines.map((line, row) => line.items.map(({ item, x }, index) => {
        const left = key.x + x, top = key.y + line.y;
        const textX = roundCoordinate(left + key.swatch.width + KEY.swatchGap);
        return <g key={`${row}-${index}`}>
          <g transform={`translate(${left} ${roundCoordinate(top + (key.rowHeight - key.swatch.height) / 2 - key.swatch.top * KEY.scale)}) scale(${KEY.scale})`}>
            <StyleSolid faces={swatchFaces} color={item.series === null ? colors.muted : fills[item.series]} treatment={treatment} />
          </g>
          <TextLines textLines={item.text} x={textX} y={roundCoordinate(top + (key.rowHeight - item.text.height) / 2)} textColor={colors.body} />
          {item.amount && <TextLines textLines={item.amount} x={roundCoordinate(textX + item.text.width + KEY.valueGap)} y={roundCoordinate(top + (key.rowHeight - item.amount.height) / 2)} textColor={colors.strong} />}
        </g>;
      }))}
    </g>
  </g>;
}

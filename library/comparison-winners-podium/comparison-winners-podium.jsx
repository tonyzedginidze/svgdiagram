import React from "react";
import {
  englishLabels,
  Badge, BADGE_SIZES, SolidShadow, StyleSolid, Surface, TYPE_SCALE, TextFitError, TextLines, accentShade, amountFormatter, boxFaces, contactShadow, evenCeil, measureBadgeLabel, measureLines,
  mixHex, roundCoordinate, seriesColors, styleGeometry, styleText, uprightFaceTransform, useTheme, wordFitWidth, wrapLines,
} from "svgdiagram-ai/kit";

// A front-on oblique view: length runs straight across, height straight up, and depth recedes up and right by these
// shares of itself, so every front face stays square on and the right faces show where a block rises above its
// right-hand neighbor.
const VIEW = Object.freeze({ depthX: 0.42, depthY: 0.34 });
// Blocks are depth deep; first place stands maxHeight tall and every other block is its value on that same scale. A
// block is as long as its text column plus pad on each side, so a column centered over the top face clears the face of
// a taller neighbor on either side; blocks touch, and slight pastel keeps faces calm.
const BLOCK = Object.freeze({ depth: 76, maxHeight: 280, pad: 24, pastel: 0.06, shadowSpread: 8 });
// The rank medallion sits inset below a front face's top edge.
const FACE = Object.freeze({ badge: "lg", inset: 16 });
// Text columns stand gap above a block's top, at least minWidth wide; lineGap separates value, name and
// description, and unitGap the number from its unit.
const COLUMN = Object.freeze({ minWidth: 148, wordCap: 360, gap: 16, lineGap: 4, unitGap: 7 });
// The blocks stand on a neutral stage whose top is the zero line: it reaches side px past the end blocks, front px before
// and back px behind them, is height tall, and carries the scale note on its front face.
const STAGE = Object.freeze({ side: 22, front: 26, back: 6, height: 30, shadowSpread: 10 });

// The shortest block that still holds its medallion, as a share of first place's height.
export const PODIUM_MIN_SHARE = 0.3;
if (BLOCK.pad < BLOCK.depth * VIEW.depthX / 2) throw new Error("Podium text columns would reach over a taller neighbor's face");
if (PODIUM_MIN_SHARE * BLOCK.maxHeight < BADGE_SIZES[FACE.badge].badgeSize + FACE.inset * 2) throw new Error("The shortest podium block cannot hold its rank medallion");

const obliqueProjection = (x, y) => ([u, v, z]) => [roundCoordinate(x + u + (BLOCK.depth - v) * VIEW.depthX), roundCoordinate(y + (v - BLOCK.depth) * VIEW.depthY - z)];

// Left to right, the even places (second, fourth) stand outward to the left of first place, the odd ones to its right.
const podiumOrder = (count) => {
  const indices = Array.from({ length: count }, (_, index) => index);
  return [...indices.filter((index) => index % 2).reverse(), 0, ...indices.filter((index) => index && !(index % 2))];
};

export function layoutWinnersPodium({ entries, unit }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const format = amountFormatter(entries.map((entry) => entry.value), undefined, localize.language);
  const unitText = unit === undefined ? undefined : measureLines([unit], { style: TYPE_SCALE.smallStrong, measureText });
  const numbers = entries.map((entry) => measureLines([format(entry.value)], { style: TYPE_SCALE.display, measureText }));
  const valueWidths = numbers.map((number) => number.width + (unitText ? COLUMN.unitGap + unitText.width : 0));
  const fitWidth = (text, textStyle) => wordFitWidth(text, textStyle, { maxWidth: COLUMN.minWidth, wordCap: COLUMN.wordCap, measureText });
  const columnWidth = Math.ceil(Math.max(...valueWidths, ...entries.flatMap((entry) => [fitWidth(entry.name, style.title), fitWidth(entry.description, TYPE_SCALE.small)])));
  const length = columnWidth + BLOCK.pad * 2, scale = BLOCK.maxHeight / entries[0].value;

  const draft = obliqueProjection(0, 0);
  const blocks = podiumOrder(entries.length).map((index, slot) => {
    const entry = entries[index], height = entry.value * scale, u0 = slot * length;
    const number = numbers[index];
    const name = wrapLines(entry.name, { style: style.title, maxWidth: columnWidth, measureText });
    const description = wrapLines(entry.description, { style: TYPE_SCALE.small, maxWidth: columnWidth, measureText });
    const stackHeight = number.height + COLUMN.lineGap + name.height + COLUMN.lineGap + description.height;
    const [centerX] = draft([u0 + length / 2, BLOCK.depth / 2, height]), [, backY] = draft([u0, 0, height]);
    const top = backY - COLUMN.gap - stackHeight;
    return {
      index, u0, height, rank: 1 + entries.filter((other) => other.value > entry.value).length,
      number, name, description, centerX, top, valueX: centerX - valueWidths[index] / 2,
      corners: [0, length].flatMap((u) => [0, BLOCK.depth].flatMap((v) => [0, height].map((z) => draft([u0 + u, v, z])))),
    };
  });

  const span = blocks.length * length;
  const footprint = [[0, 0], [span, 0], [span, BLOCK.depth], [0, BLOCK.depth]];
  const stageAt = [-STAGE.side, -STAGE.back, -STAGE.height], stageSize = [span + STAGE.side * 2, BLOCK.depth + STAGE.back + STAGE.front, STAGE.height];
  const stageFootprint = [[stageAt[0], stageAt[1]], [stageAt[0] + stageSize[0], stageAt[1]], [stageAt[0] + stageSize[0], stageAt[1] + stageSize[1]], [stageAt[0], stageAt[1] + stageSize[1]]];
  const draftFloorShadow = contactShadow(draft, stageFootprint, -STAGE.height, STAGE.shadowSpread);
  const stageCorners = stageFootprint.flatMap(([u, v]) => [0, -STAGE.height].map((z) => draft([u, v, z])));
  const note = measureLines([localize("Block heights show the values to scale, from zero at the stage")], { style: TYPE_SCALE.small, measureText });
  if (note.width > stageSize[0]) throw new TextFitError("The podium stage is too short for its scale note");
  const points = [...blocks.flatMap((block) => block.corners), ...stageCorners, ...draftFloorShadow];
  const minX = Math.min(...points.map(([x]) => x), ...blocks.map((block) => block.centerX - columnWidth / 2));
  const minY = Math.min(...points.map(([, y]) => y), ...blocks.map((block) => block.top));
  const maxX = Math.max(...points.map(([x]) => x), ...blocks.map((block) => block.centerX + columnWidth / 2));
  const maxY = Math.max(...points.map(([, y]) => y));
  const dx = padding - minX, dy = padding - minY;
  const project = obliqueProjection(dx, dy);

  const medal = BADGE_SIZES[FACE.badge].badgeSize;
  return {
    width: evenCeil(maxX + dx + padding), height: evenCeil(maxY + dy + padding),
    floorShadow: contactShadow(project, stageFootprint, -STAGE.height, STAGE.shadowSpread), shadow: contactShadow(project, footprint, 0, BLOCK.shadowSpread),
    stage: boxFaces(project, stageAt, stageSize), stageTransform: uprightFaceTransform(project, [stageAt[0], stageAt[1] + stageSize[1], 0], [1, 0]),
    noteX: roundCoordinate(stageSize[0] / 2), noteY: roundCoordinate((STAGE.height - note.height) / 2),
    blocks: blocks.map((block) => ({
      index: block.index, rank: block.rank, rankLabel: measureBadgeLabel(String(block.rank), { size: FACE.badge, measureText }),
      faces: boxFaces(project, [block.u0, 0, 0], [length, BLOCK.depth, block.height]),
      faceTransform: uprightFaceTransform(project, [block.u0, BLOCK.depth, block.height], [1, 0]),
      medalX: roundCoordinate((length - medal) / 2), medalY: FACE.inset,
      number: block.number, name: block.name, description: block.description,
      centerX: roundCoordinate(block.centerX + dx), valueX: roundCoordinate(block.valueX + dx),
      valueY: roundCoordinate(block.top + dy), unitX: roundCoordinate(block.valueX + dx + block.number.width + COLUMN.unitGap),
      unitY: roundCoordinate(block.top + dy + block.number.height - (unitText ? unitText.height : 0) - (TYPE_SCALE.display.lineSpacing - TYPE_SCALE.display.size) / 2),
      nameY: roundCoordinate(block.top + dy + block.number.height + COLUMN.lineGap),
      descriptionY: roundCoordinate(block.top + dy + block.number.height + COLUMN.lineGap + block.name.height + COLUMN.lineGap),
    })),
    unit: unitText, count: entries.length, note,
  };
}

export function WinnersPodiumBody({ layout, options }) {
  const theme = useTheme();
  const { colors } = theme;
  const fills = seriesColors(layout.count, { palette: options.palette || colors.palette, theme });
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} />
    <SolidShadow kind="contact" points={layout.floorShadow} />
    <StyleSolid faces={layout.stage} color={colors.edge} treatment={paint} />
    <g transform={layout.stageTransform}>
      <TextLines textLines={layout.note} x={layout.noteX} y={layout.noteY} anchor="middle" textColor={colors.body} />
    </g>
    <SolidShadow kind="contact" points={layout.shadow} />
    {layout.blocks.map((block) => {
      const tone = fills[block.rank - 1];
      const fill = mixHex(tone, colors.surface, BLOCK.pastel);
      return <g key={block.index}>
        <StyleSolid faces={block.faces} color={fill} treatment={paint} />
        <g transform={block.faceTransform}>
          <Badge label={block.rankLabel} size={FACE.badge} x={block.medalX} y={block.medalY} radius="full" color={tone} variant="tint" />
        </g>
        <TextLines textLines={block.number} x={block.valueX} y={block.valueY} textColor={accentShade(tone, theme)} />
        {layout.unit && <TextLines textLines={layout.unit} x={block.unitX} y={block.unitY} textColor={colors.muted} />}
        <TextLines textLines={block.name} x={block.centerX} y={block.nameY} anchor="middle" textColor={colors.strong} />
        <TextLines textLines={block.description} x={block.centerX} y={block.descriptionY} anchor="middle" textColor={colors.muted} />
      </g>;
    })}
  </g>;
}

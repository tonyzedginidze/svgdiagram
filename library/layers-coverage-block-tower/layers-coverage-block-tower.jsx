import React from "react";
import {
  englishLabels,
  Connector, SolidShadow, StyleSolid, TextFitError, TextLines, TitleBlock, TYPE_SCALE, boxFaces, contactShadow, evenCeil,
  isometricProjection, measureLines, mixHex, roundCoordinate, styleGeometry, styleText, uprightFaceTransform, useTheme,
  wrapLines, wrapTitleBlock,
} from "svgdiagram-ai/kit";

// One block: how many page pixels a grid unit spans across and down the page, how far a layer rises, and how many blocks
// lie side by side. The slope is flatter than true isometric so the top of the tower stays a narrow diamond.
const BLOCK = Object.freeze({ unit: 78, slope: 33, rise: 48, slots: 3, inset: 6, holderWordCap: 120, tint: 0.74 });
// Which of a layer's three slots its blocks take: one block sits in the middle, two leave the middle open.
const SLOTS = Object.freeze({ 1: [1], 2: [0, 2], 3: [0, 1, 2] });
// A layer's caption beside the ends of its blocks: the widest line, the leader that reaches the block, and its gaps.
const CAPTION = Object.freeze({ leader: 26, gap: 7, lineGap: 1, dot: 2.5 });
// The summary over the tower's shoulder and the two-entry key under its other side.
const SUMMARY = Object.freeze({ width: 170, cap: 220 });
const KEY = Object.freeze({ swatch: 11, gap: 7, row: 6 });
const PADDING = 8;

const boxOf = (x, y, width, height) => ({ left: x, top: y, right: x + width, bottom: y + height });

export function layoutCoverageTower({ layers }, measureText, options = {}, localize = englishLabels) {
  const count = layers.length;
  const span = BLOCK.slots;
  // The first supplied layer is the top of the tower, so the base is the last.
  const levels = layers.map((layer, index) => {
    const level = count - 1 - index, crosswise = level % 2 === 1, slots = SLOTS[layer.holders.length];
    const name = measureLines([layer.label], { measureText, style: TYPE_SCALE.bodyStrong });
    const held = measureLines([localize("Held by {0}", [layer.holders.length])], { measureText, style: TYPE_SCALE.small });
    const holders = layer.holders.map((holder) => {
      const text = wrapLines(holder, {
        measureText, style: TYPE_SCALE.small, maxWidth: BLOCK.unit - BLOCK.inset * 2, wordCap: BLOCK.holderWordCap,
      });
      if (text.height > BLOCK.rise - BLOCK.inset) throw new TextFitError(`Holder "${holder}" must fit on the ${BLOCK.unit}px end of its block in two lines`);
      return text;
    });
    return { level, crosswise, slots, name, held, holders, sole: layer.holders.length === 1 };
  }).sort((first, second) => first.level - second.level);
  const unit = evenCeil(Math.max(BLOCK.unit, ...levels.flatMap(({ holders }) => holders.map(({ width }) => width + BLOCK.inset * 2))));
  const projection = { unitX: unit, unitY: BLOCK.slope, unitZ: BLOCK.rise };
  const flat = isometricProjection({ ...projection, x: 0, y: 0 });
  const reach = span * unit;

  // Captions sit beside the ends of their layer's blocks: lengthwise layers end on the right, crosswise ones on the left.
  const placed = levels.map((layer) => {
    const nearest = Math.min(...layer.slots);
    const [x, y] = layer.crosswise ? flat([nearest, span, layer.level + 0.5]) : flat([span, nearest, layer.level + 0.5]);
    const side = layer.crosswise ? -1 : 1;
    const textX = side * (reach + CAPTION.leader + CAPTION.gap);
    const height = layer.name.height + CAPTION.lineGap + layer.held.height;
    const width = Math.max(layer.name.width, layer.held.width);
    return {
      ...layer, side, anchor: [x + side * 3, y], elbow: side * (reach + CAPTION.leader), textX, textY: roundCoordinate(y - height / 2),
      box: boxOf(side < 0 ? textX - width : textX, y - height / 2, width, height),
    };
  });
  for (const side of [-1, 1]) {
    const column = placed.filter((layer) => layer.side === side).sort((first, second) => first.box.top - second.box.top);
    column.slice(1).forEach((layer, index) => {
      if (layer.box.top < column[index].box.bottom + 2) throw new TextFitError("Layer captions overlap beside the tower; shorten the labels");
    });
  }

  const soleCount = levels.filter(({ sole }) => sole).length;
  const summary = wrapTitleBlock({
    eyebrow: localize("Held by one"),
    title: localize("{0} of {1} layers", [soleCount, count]),
    description: soleCount ? localize("rest on a single block") : localize("every layer has a second block"),
  }, { measureText, style: styleText(options), maxWidth: SUMMARY.width, wordCap: SUMMARY.cap });
  const key = [localize("Sole holder"), localize("Shared with others")].map((text) => measureLines([text], { measureText, style: TYPE_SCALE.small }));
  const keyWidth = KEY.swatch + KEY.gap + Math.max(...key.map(({ width }) => width));
  const keyHeight = key.reduce((sum, line) => sum + line.height, 0) + KEY.row;

  const top = -count * BLOCK.rise, bottom = flat([span, span, 0])[1] + 8;
  const leftEdge = Math.min(-reach - 6, ...placed.map(({ box }) => box.left));
  const rightEdge = Math.max(reach + 6, ...placed.map(({ box }) => box.right));
  // The summary and the key take the two corners the tower's diamond leaves free on the left.
  const left = Math.min(leftEdge, -reach - 6 - Math.max(summary.width, keyWidth) + reach * 0.42);
  const shiftX = roundCoordinate(-left), shiftY = roundCoordinate(-top + 2);
  const project = isometricProjection({ ...projection, x: shiftX, y: shiftY });

  const blocks = levels.flatMap((layer) => layer.slots.map((slot, position) => {
    const at = layer.crosswise ? [slot, 0, layer.level] : [0, slot, layer.level];
    const size = layer.crosswise ? [1, span, 1] : [span, 1, 1];
    const end = layer.crosswise
      ? uprightFaceTransform(project, [slot, span, layer.level + 1], [1, 0])
      : uprightFaceTransform(project, [span, slot + 1, layer.level + 1], [0, -1]);
    const text = layer.holders[position];
    return {
      faces: boxFaces(project, at, size), sole: layer.sole, facing: layer.crosswise ? "left" : "right", end, text,
      textX: unit / 2, textY: roundCoordinate((BLOCK.rise - text.height) / 2),
    };
  }));
  const footprint = [[0, 0], [span, 0], [span, span], [0, span]];
  const width = evenCeil(rightEdge - left + 2), height = evenCeil(bottom - top + 4);
  const captions = placed.map((layer) => ({
    name: layer.name, held: layer.held, side: layer.side, sole: layer.sole,
    anchor: [roundCoordinate(layer.anchor[0] + shiftX), roundCoordinate(layer.anchor[1] + shiftY)],
    elbow: roundCoordinate(layer.elbow + shiftX), textX: roundCoordinate(layer.textX + shiftX), textY: roundCoordinate(layer.textY + shiftY),
  }));
  const summaryBottom = summary.height + 4, highestLeft = Math.min(...placed.filter(({ side }) => side < 0).map(({ box }) => box.top + shiftY), Infinity);
  if (highestLeft < summaryBottom + 6 && placed.some(({ side, box }) => side < 0 && box.left + shiftX < summary.width + 8 && box.top + shiftY < summaryBottom + 6)) {
    throw new TextFitError("The layer captions reach the summary; shorten the labels");
  }
  return {
    blocks, captions, summary, key, width: width + PADDING * 2, height: height + PADDING * 2,
    shadow: contactShadow(project, footprint, 0, 0.07),
    keyY: roundCoordinate(height - keyHeight - 2),
    accent: options.accent,
  };
}

export function CoverageTowerBody({ layout }) {
  const theme = useTheme(), { colors } = theme;
  const accent = layout.accent ?? colors.accent;
  const shared = mixHex(accent, colors.surface, BLOCK.tint);
  const paint = styleGeometry({ ...theme.options, cardFill: "solid", borderWeight: "none", shadow: "none" });
  let keyY = layout.keyY;
  return <g transform={`translate(${PADDING} ${PADDING})`}>
    <SolidShadow kind="contact" points={layout.shadow} />
    {layout.blocks.map((block, index) => (
      <StyleSolid key={index} faces={block.faces} color={block.sole ? accent : shared} treatment={paint} labels={{
        [block.facing]: <g transform={block.end}><TextLines textLines={block.text} x={block.textX} y={block.textY} anchor="middle" /></g>,
      }} />
    ))}
    {layout.captions.map((caption, index) => {
      const [x, y] = caption.anchor, end = caption.side < 0 ? "end" : "start";
      return <g key={index}>
        <Connector x1={x} y1={y} x2={caption.elbow} y2={y} lineWidth={1} color={colors.muted} />
        <circle cx={x} cy={y} r={CAPTION.dot} fill={colors.muted} />
        <TextLines textLines={caption.name} x={caption.textX} y={caption.textY} anchor={end} textColor={colors.strong} />
        <TextLines textLines={caption.held} x={caption.textX} y={caption.textY + caption.name.height + CAPTION.lineGap} anchor={end}
          textColor={colors.muted} />
      </g>;
    })}
    <TitleBlock titleBlock={layout.summary} x={0} y={2} />
    {layout.key.map((line, index) => {
      const y = keyY;
      keyY += line.height + KEY.row;
      return <g key={index}>
        <rect x={0} y={y + (line.height - KEY.swatch) / 2} width={KEY.swatch} height={KEY.swatch} rx={2} fill={index ? shared : accent}
          stroke={index ? colors.rule : undefined} />
        <TextLines textLines={line} x={KEY.swatch + KEY.gap} y={y} textColor={colors.muted} />
      </g>;
    })}
  </g>;
}

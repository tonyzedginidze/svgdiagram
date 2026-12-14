import React from "react";
import {
  SolidShadow, StyleSolid, TYPE_SCALE, TextLines, boxFaces, contactShadow, evenCeil, flatFaceTransform, isometricPaintOrder, measureLines, mixHex, roundCoordinate,
  seriesColors, styleGeometry, styleText, uprightFaceTransform, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// A parallel view from above and in front: across (u, block to block) runs right and gently down, along (v, toward the
// viewer down each runway) runs left and down, height straight up. Shallow enough that text laid along a runway reads.
const VIEW = Object.freeze({ across: [1, 0.3], along: [0.8, 0.36] });
// Blocks are as wide as their runway, depth deep and height tall; slight pastel keeps faces calm.
const BLOCK = Object.freeze({ depth: 64, height: 84, pastel: 0.06 });
// Runways are thickness thick with gap between neighbours; text sits padY px from a runway's long edges and inset grid
// units from its front end and from its block, and stays clearance px left of the next block; tint lightens the runway.
const RUNWAY = Object.freeze({ thickness: 8, gap: 22, padY: 12, inset: 18, clearance: 14, tint: 0.72, shadowSpread: 3 });
// Runway text wraps at width px, title above description by titleGap px.
const TEXT = Object.freeze({ width: 220, titleGap: 3 });

const obliqueProjection = (x, y) => ([u, v, z]) => [
  roundCoordinate(x + u * VIEW.across[0] - v * VIEW.along[0]),
  roundCoordinate(y + u * VIEW.across[1] + v * VIEW.along[1] - z),
];

// Runway text lies flat on the runway's top: local x runs back along the runway one page pixel across at a time, local
// y straight down the page, one pixel at a time.
const RISE = VIEW.along[0] * VIEW.across[1] / VIEW.across[0] + VIEW.along[1];
const TEXT_X = Object.freeze([0, -1 / VIEW.along[0]]);
const TEXT_Y = Object.freeze([VIEW.along[0] / VIEW.across[0] / RISE, 1 / RISE]);

const facePoints = (faces) => [faces.top, faces.left, faces.right].flat();

export function layoutFloorRunways({ steps }, measureText, options) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const texts = steps.map((step, index) => {
    const title = wrapLines(step.title, { style: style.title, maxWidth: TEXT.width, wordCap: Infinity, measureText });
    const description = wrapLines(step.description, { style: TYPE_SCALE.small, maxWidth: TEXT.width, wordCap: Infinity, measureText });
    return { title, description, number: measureLines([String(index + 1).padStart(2, "0")], { style: TYPE_SCALE.display, measureText }) };
  });
  const textWidth = Math.ceil(Math.max(...texts.flatMap((text) => [text.title.width, text.description.width])));
  const textHeight = Math.max(...texts.map((text) => text.title.height + TEXT.titleGap + text.description.height));

  // The runway is as wide as its text band needs, which the view turns into width * VIEW.across share of page height.
  const width = evenCeil((textHeight + RUNWAY.padY * 2) * TEXT_Y[0]);
  const band = width / TEXT_Y[0], textTop = (band - textHeight) / 2;
  const textRight = Math.min(VIEW.along[0] * (textTop / RISE - RUNWAY.inset), (width + RUNWAY.gap) * VIEW.across[0] - RUNWAY.clearance);
  const textLeft = textRight - textWidth;
  const length = RUNWAY.inset + (textTop + textHeight) / RISE - textLeft / VIEW.along[0];
  if (texts.some((text) => text.number.width > width * VIEW.across[0] - RUNWAY.padY * 2)) throw new Error("A block's front face cannot hold its number");

  const itemsAt = (project) => steps.map((_, index) => {
    const u = index * (width + RUNWAY.gap);
    const runway = { at: [u, -BLOCK.depth, 0], size: [width, BLOCK.depth + length, RUNWAY.thickness] };
    const block = { at: [u, -BLOCK.depth, RUNWAY.thickness], size: [width, BLOCK.depth, BLOCK.height] };
    const footprint = [[u, -BLOCK.depth], [u + width, -BLOCK.depth], [u + width, length], [u, length]];
    return {
      index,
      runway: { ...runway, faces: boxFaces(project, runway.at, runway.size), shadow: contactShadow(project, footprint, 0, RUNWAY.shadowSpread) },
      block: { ...block, faces: boxFaces(project, block.at, block.size) },
      textTransform: flatFaceTransform(project, [u, 0, RUNWAY.thickness], TEXT_X, TEXT_Y),
      numberTransform: uprightFaceTransform(project, [u, 0, RUNWAY.thickness + BLOCK.height], [1, 0]),
    };
  });
  const draft = itemsAt(obliqueProjection(0, 0)).flatMap((item) => [...facePoints(item.runway.faces), ...facePoints(item.block.faces), ...item.runway.shadow]);
  const minX = Math.min(...draft.map(([x]) => x)), maxX = Math.max(...draft.map(([x]) => x));
  const minY = Math.min(...draft.map(([, y]) => y)), maxY = Math.max(...draft.map(([, y]) => y));
  const items = itemsAt(obliqueProjection(padding - minX, padding - minY));
  const solids = isometricPaintOrder(items.flatMap((item) => [{ ...item.runway, item, kind: "runway" }, { ...item.block, item, kind: "block" }]));
  return {
    width: evenCeil(maxX - minX + padding * 2), height: evenCeil(maxY - minY + padding * 2),
    items, solids, texts,
    text: { left: roundCoordinate(textLeft), top: roundCoordinate(textTop), gap: TEXT.titleGap },
    number: { x: roundCoordinate((width * VIEW.across[0]) / 2), y: roundCoordinate((BLOCK.height - TYPE_SCALE.display.lineSpacing) / 2) },
  };
}

function RunwayText({ text, at }) {
  const { colors } = useTheme();
  return <g>
    <TextLines textLines={text.title} x={at.left} y={at.top} textColor={colors.strong} />
    <TextLines textLines={text.description} x={at.left} y={roundCoordinate(at.top + text.title.height + at.gap)} textColor={colors.body} />
  </g>;
}

function BlockNumber({ number, at }) {
  const { colors } = useTheme();
  return <TextLines textLines={number} x={at.x} y={at.y} anchor="middle" textColor={colors.strong} />;
}

export function FloorRunwaysBody({ layout, options }) {
  const theme = useTheme();
  const tones = seriesColors(layout.items.length, { palette: options.palette || theme.colors.palette, theme });
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  return <g>
    {layout.items.map((item) => <SolidShadow key={item.index} points={item.runway.shadow} kind="contact" />)}
    {layout.solids.map((solid) => {
      const { index } = solid.item, tone = tones[index], text = layout.texts[index];
      return solid.kind === "runway"
        ? <StyleSolid key={`runway-${index}`} faces={solid.faces} color={mixHex(tone, theme.colors.surface, RUNWAY.tint)} treatment={paint}
          labels={{ top: <g transform={solid.item.textTransform}><RunwayText text={text} at={layout.text} /></g> }} />
        : <StyleSolid key={`block-${index}`} faces={solid.faces} color={mixHex(tone, theme.colors.surface, BLOCK.pastel)} treatment={paint}
          labels={{ left: <g transform={solid.item.numberTransform}><BlockNumber number={text.number} at={layout.number} /></g> }} />;
    })}
  </g>;
}

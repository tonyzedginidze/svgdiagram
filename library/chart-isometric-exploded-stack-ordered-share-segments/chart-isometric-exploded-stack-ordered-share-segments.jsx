import React from "react";
import {
  englishLabels,
  CALLOUT_MARKER,
  Callout,
  SolidShadow,
  StyleSolid,
  Surface,
  TITLE_BLOCK_STYLE,
  TextLines,
  TitleBlock,
  amountFormatter,
  boxFaces,
  contactShadow,
  evenCeil,
  isometricProjection,
  markerExtent,
  measureCallout,
  mixHex,
  prismFaces,
  roundCoordinate,
  seriesColors,
  shareTexts,
  sharesOf,
  spreadLabels,
  styleGeometry,
  styleText,
  sumAmounts,
  useTheme,
  wrapEyebrow,
  wrapTitleBlock,
  wordFitWidth,
} from "svgdiagram-ai/kit";

// True isometric floor, one page pixel across per grid unit, so the tower's sizes read as page sizes.
const UNIT = Object.freeze({ unitX: 1, unitY: 1 / Math.sqrt(3), unitZ: 1 });
// The tower: its square footprint (carries no data), the shortest height its parts share (only each segment's height
// encodes its part), the even gap between segments (carries no data; as wide as a leader marker, so the markers of
// neighbouring tiny parts never overlap), and how far each part's color moves toward the theme's surface for the shared
// pastel material.
const TOWER = Object.freeze({ side: 76, minHeight: 240, gap: evenCeil(2 * markerExtent(CALLOUT_MARKER.size)), pastel: 0.4 });
// The low square plinth under the tower: its height and the floor kept clear around the tower's foot. A tall tower's cast
// shadow would need a plinth several footprints deep, so the tower stands in its contact shadow alone.
const PLINTH = Object.freeze({ height: 12, margin: 14 });
// How far the contact shadow spreads past the tower's foot, in grid units.
const CONTACT_SPREAD = 2;
// Part labels: their wrap width, how far one long word may widen it, the gap between stacked labels, and how far the
// label column stands left of the solids.
const LABEL = Object.freeze({ maxWidth: 160, captionWidth: 640, rowGap: 10, leaderRun: 28 });
// The derived total above the tower: its wrap width and how far one long word may widen it.
const TOTAL = Object.freeze({ maxWidth: 160 });

// Each segment's base and height: the parts stack in order from the floor, each exactly its share of the shared height,
// with one even gap below every segment but the first.
function segmentLevels(shares, plotHeight) {
  let passed = 0;
  return shares.map((share, index) => {
    const base = roundCoordinate(passed * plotHeight + index * TOWER.gap);
    passed += share;
    return { base, height: roundCoordinate(passed * plotHeight + index * TOWER.gap - base) };
  });
}

export function layoutExplodedStack({ segments, prefix, suffix, totalLabel }, measureText, options, localize = englishLabels) {
  const geometry = styleGeometry(options), style = styleText(options), scale = geometry.textScale;
  const titleStyle = { ...TITLE_BLOCK_STYLE, title: style.title, description: style.description };
  const values = segments.map((segment) => segment.value);
  const total = sumAmounts(values), shares = sharesOf(values);
  const format = amountFormatter([...values, total], { prefix, suffix }, localize.language);
  const roundedShares = suffix === "%" ? null : shareTexts(values, localize.language);
  const callouts = segments.map((segment, index) => {
    const content = { title: segment.label, description: roundedShares ? `${format(segment.value)} · ${roundedShares[index]}` : format(segment.value) };
    const maxWidth = LABEL.maxWidth * scale;
    const wordCap = Math.max(...Object.entries(content).map(([part, value]) => wordFitWidth(value, titleStyle[part], { maxWidth, wordCap: Infinity, measureText })));
    return measureCallout(content, { maxWidth, wordCap, measureText, style: titleStyle });
  });
  const totalBlock = totalLabel === undefined ? null : wrapTitleBlock(
    { title: format(total), description: totalLabel },
    { maxWidth: TOTAL.maxWidth * scale, wordCap: Infinity, measureText, style: titleStyle },
  );
  const caption = wrapEyebrow(roundedShares ? localize("Heights to scale · gaps carry no data · shares rounded") : localize("Heights to scale · gaps carry no data"), { maxWidth: LABEL.captionWidth * scale, measureText });
  // Every label stacked with its gap fits beside the tower's data height, so labels stay level with their segments.
  const stacked = callouts.reduce((sum, callout) => sum + callout.height + LABEL.rowGap, -LABEL.rowGap) - (segments.length - 1) * TOWER.gap;
  const plotHeight = evenCeil(Math.max(TOWER.minHeight, stacked));
  const levels = segmentLevels(shares, plotHeight);
  const side = TOWER.side;
  const footprint = [[0, 0], [side, 0], [side, side], [0, side]];
  const draft = isometricProjection({ x: 0, y: 0, ...UNIT });
  const plinthOutline = [[-PLINTH.margin, -PLINTH.margin], [side + PLINTH.margin, -PLINTH.margin], [side + PLINTH.margin, side + PLINTH.margin], [-PLINTH.margin, side + PLINTH.margin]];

  const place = (project) => {
    const plinth = prismFaces(project, plinthOutline, -PLINTH.height, PLINTH.height);
    const parts = levels.map((level, index) => {
      const [anchorX, anchorY] = project([side / 2, side, level.base + level.height / 2]);
      return { index, faces: boxFaces(project, [0, 0, level.base], [side, side, level.height]), anchorX: roundCoordinate(anchorX), anchorY: roundCoordinate(anchorY) };
    });
    const solids = [plinth.top, ...plinth.sides.map((face) => face.points), ...parts.flatMap((part) => [part.faces.top, part.faces.left, part.faces.right])];
    const columnX = roundCoordinate(Math.min(...solids.flat().map(([x]) => x)) - LABEL.leaderRun);
    const tops = spreadLabels(parts.map((part) => ({
      center: part.anchorY - callouts[part.index].lineY + callouts[part.index].height / 2,
      height: callouts[part.index].height,
    })), { top: -Infinity, gap: LABEL.rowGap });
    const labels = parts.map((part) => ({ index: part.index, callout: callouts[part.index], x: columnX, y: tops[part.index], anchorX: part.anchorX, anchorY: part.anchorY }));
    const towerTop = Math.min(...parts.at(-1).faces.top.map(([, y]) => y));
    const [towerX] = project([side / 2, side / 2, 0]);
    const bottom = Math.max(...solids.flat().map(([, y]) => y), ...labels.map((label) => label.y + label.callout.height));
    return {
      plinth,
      contact: contactShadow(project, footprint, 0, CONTACT_SPREAD),
      parts,
      labels,
      total: totalBlock && { block: totalBlock, x: roundCoordinate(towerX), y: roundCoordinate(towerTop - geometry.gap - totalBlock.height) },
      caption: { lines: caption, x: roundCoordinate((columnX - Math.max(...callouts.map((callout) => callout.width)) + Math.max(...solids.flat().map(([x]) => x))) / 2), y: roundCoordinate(bottom + geometry.gap) },
      solids,
    };
  };

  const sketch = place(draft);
  const points = [
    ...sketch.solids.flat(),
    ...sketch.labels.flatMap((label) => [[label.x - label.callout.width, label.y], [label.x, label.y + label.callout.height]]),
    ...(sketch.total ? [[sketch.total.x - totalBlock.width / 2, sketch.total.y], [sketch.total.x + totalBlock.width / 2, sketch.total.y + totalBlock.height]] : []),
    [sketch.caption.x - caption.width / 2, sketch.caption.y], [sketch.caption.x + caption.width / 2, sketch.caption.y + caption.height],
  ];
  const [minX, minY] = [0, 1].map((axis) => Math.min(...points.map((point) => point[axis])));
  const [maxX, maxY] = [0, 1].map((axis) => Math.max(...points.map((point) => point[axis])));
  const pad = geometry.padding;
  const width = evenCeil(maxX - minX + pad * 2), height = evenCeil(maxY - minY + pad * 2);
  const { solids, ...placed } = place(isometricProjection({ x: roundCoordinate(pad - minX), y: roundCoordinate(pad - minY), ...UNIT }));
  return { width, height, count: segments.length, geometry, ...placed };
}

export function ExplodedStackBody({ layout, options }) {
  const theme = useTheme();
  const colors = seriesColors(layout.count, { palette: options.palette || theme.colors.palette, theme });
  const paint = { ...layout.geometry, options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={theme.colors.soft} border={false} finish="flat" />
    <StyleSolid faces={layout.plinth} color={theme.colors.edge} treatment={paint} />
    <SolidShadow kind="contact" points={layout.contact} />
    {layout.parts.map((part) => <StyleSolid key={part.index} faces={part.faces} color={mixHex(colors[part.index], theme.colors.surface, TOWER.pastel)} treatment={paint} />)}
    {layout.total && <TitleBlock titleBlock={layout.total.block} x={layout.total.x} y={layout.total.y} anchor="middle" />}
    {layout.labels.map((label) => <Callout key={label.index} callout={label.callout} x={label.x} y={label.y} side="left" anchorX={label.anchorX} anchorY={label.anchorY} marker color={colors[label.index]} />)}
    <TextLines textLines={layout.caption.lines} x={layout.caption.x} y={layout.caption.y} anchor="middle" textColor={theme.colors.muted} />
  </g>;
}

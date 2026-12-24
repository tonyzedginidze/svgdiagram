import React from "react";
import {
  englishLabels,
  LegendItem,
  SolidShadow,
  StyleSolid,
  Surface,
  TYPE_SCALE,
  TextFitError,
  TextLines,
  amountFormatter,
  boxFaces,
  contactShadow,
  evenCeil,
  isometricPaintOrder,
  itemColors,
  legendColumns,
  measureLegendItem,
  measureLines,
  mixHex,
  roundCoordinate,
  sharesOf,
  shareTexts,
  styleGeometry,
  styleText,
  sumAmounts,
  useTheme,
  wrapEyebrow,
  wrapLines,
} from "svgdiagram-ai/kit";

// The whole's length along u and each row's depth along v, in grid units (one page pixel along u) at balanced type.
// Rows stand back to front: the whole, its groups, their parts.
const PLOT = Object.freeze({ length: 760, depth: 40 });
// The oblique view: one grid unit of depth moves this far right and up the page, so front faces stay true rectangles
// whose widths are the amounts and the tops and right ends show the stair.
const OBLIQUE = Object.freeze({ across: 0.55, rise: 0.42 });
// The seam between neighbouring blocks: each block is inset half of it from its exact span on both sides, so a group's
// outer parts stay flush with the group's own edges.
const SEAM = 3;
// Text on a front face, inset from its edges: the label over its amount and share, else the compact label over the
// amount, else (parts only) the label and amount turned to read upward, else a key number.
const FACE = Object.freeze({ pad: 8, compactPad: 5, valueGap: 2, lineGap: 6 });
// The tallest exposed front a row may take for its text, before its widest-needing block falls back to a key number.
const RISER = Object.freeze({ whole: 64, group: 72, part: 136 });
// Group blocks in the group's palette color moved this far toward the surface; parts step from the largest part's mix to
// the smallest's, lighter than their group.
const TINT = Object.freeze({ group: 0.28, deepest: 0.46, faintest: 0.72 });
// The neutral plinth under the stair, and the contact band where the stair meets it.
const BASE = Object.freeze({ height: 8, margin: 10, contactSpread: 2 });
// The key of blocks too narrow to label and of zero amounts, and the note on what width encodes.
const KEY = Object.freeze({ labelWidth: 240, rowGap: 6, columnGap: 28 });
const NOTE = Object.freeze({ maxWidth: 300 });

const ROWS = ["whole", "group", "part"];

function fitting(measure) {
  try {
    return measure();
  } catch (error) {
    if (error instanceof TextFitError) return null;
    throw error;
  }
}

const withShare = (amount, share) => (share ? `${amount} · ${share}` : amount);

// Parts stacked in a box `width` wide, the first wrapped when `wrap`, a small gap under it: its blocks and height, or
// null when a part is wider than the box.
function stackParts(parts, width, measureText) {
  if (width <= 0) return null;
  const blocks = fitting(() => parts.map(({ text, style, wrap }) => (wrap
    ? wrapLines(text, { style, maxWidth: width, measureText })
    : measureLines([text], { style, measureText }))));
  if (!blocks || blocks.some((block) => block.width > width)) return null;
  let y = 0;
  const stacked = blocks.map((lines, index) => {
    const block = { lines, x: 0, y };
    y += lines.height + (index < blocks.length - 1 ? FACE.valueGap : 0);
    return block;
  });
  return { blocks: stacked, width: Math.max(...blocks.map((block) => block.width)), height: y };
}

// Parts side by side on one line: its blocks, width and height.
function lineParts(parts, measureText) {
  const measured = parts.map(({ text, style }) => measureLines([text], { style, measureText }));
  const height = Math.max(...measured.map((lines) => lines.height));
  let x = 0;
  const blocks = measured.map((lines) => {
    const block = { lines, x, y: roundCoordinate((height - lines.height) / 2) };
    x += lines.width + FACE.lineGap;
    return block;
  });
  return { blocks, width: x - FACE.lineGap, height };
}

// Every way a block's front can hold its text, in order of preference, each with the exposed height it needs; a way
// that cannot fit the block's width is left out. Upright text runs across the face; turned text reads upward.
function faceFits(node, width, styles, measureText, { turn }) {
  const fits = [];
  const upright = (pad, parts) => {
    const text = stackParts(parts, width - 2 * pad, measureText);
    if (text) fits.push({ pad, text, turned: false, need: text.height + 2 * pad });
  };
  const turned = (pad, text) => {
    if (text && text.height <= width - 2 * pad) fits.push({ pad, text, turned: true, need: text.width + 2 * pad });
  };
  const label = { text: node.label, style: styles.label, wrap: true };
  const compactLabel = { text: node.label, style: TYPE_SCALE.smallStrong, wrap: true };
  upright(FACE.pad, [label, { text: withShare(node.amount, node.share), style: TYPE_SCALE.small }]);
  upright(FACE.compactPad, [compactLabel, { text: node.amount, style: TYPE_SCALE.small }]);
  if (turn) {
    const parts = [{ text: node.label, style: TYPE_SCALE.smallStrong }, { text: node.amount, style: TYPE_SCALE.small }];
    turned(FACE.compactPad, stackParts(parts, Infinity, measureText));
    turned(FACE.compactPad, lineParts(parts, measureText));
  }
  return fits;
}

// One row's exposed height: the most any block needs for its preferred fit within the row's cap, so every block that
// can be labelled is, and the rest take key numbers.
function rowRiser(nodes, cap, least) {
  const needs = nodes.map((node) => node.fits.find((fit) => fit.need <= cap)?.need ?? least);
  return Math.max(least, ...needs);
}

export function layoutSteppedIcicle({ nodes, prefix, suffix }, measureText, options, localize = englishLabels) {
  const geometry = styleGeometry(options), { padding, gap, textScale } = geometry;
  const styles = { label: styleText(options).title };
  const root = nodes.find((node) => node.parent === undefined);
  const groupNodes = nodes.filter((node) => node.parent === root.id);
  const partNodes = groupNodes.flatMap((group, groupIndex) => nodes.filter((node) => node.parent === group.id).map((part) => ({ ...part, groupIndex })));
  const values = partNodes.map((part) => part.value);
  const groupTotals = groupNodes.map((group) => sumAmounts(partNodes.filter((part) => part.parent === group.id).map((part) => part.value)));
  const total = sumAmounts(values);
  const format = amountFormatter([...values, ...groupTotals, total], { prefix, suffix }, localize.language);
  const percentages = suffix === "%";
  const partShareTexts = percentages ? [] : shareTexts(values, localize.language);
  const groupShareTexts = percentages ? [] : shareTexts(groupTotals, localize.language);

  const length = PLOT.length * textScale, depth = PLOT.depth * textScale;
  const shares = sharesOf(values);
  let cursor = 0;
  const parts = partNodes.map((part, index) => {
    const start = cursor;
    cursor += shares[index] * length;
    return { ...part, row: 2, index, start, end: cursor, amount: format(part.value), share: partShareTexts[index] };
  });
  const groups = groupNodes.map((group, index) => {
    const members = parts.filter((part) => part.groupIndex === index);
    return { ...group, row: 1, index, start: members[0].start, end: members.at(-1).end, amount: format(groupTotals[index]), share: groupShareTexts[index], value: groupTotals[index], members };
  });
  const whole = { ...root, row: 0, start: 0, end: length, amount: format(total), share: undefined, value: total };
  const rows = [[whole], groups, parts];

  // A block is drawn when its span is wider than the seam; zero and narrower amounts are only keyed.
  for (const node of rows.flat()) {
    node.width = node.end - node.start - SEAM;
    node.drawn = node.value > 0 && node.width > 0;
    node.fits = node.drawn ? faceFits(node, node.width, styles, measureText, { turn: node.row === 2 }) : [];
  }
  const caps = ROWS.map((row) => RISER[row] * textScale);
  const least = measureLines(["0"], { style: TYPE_SCALE.smallStrong, measureText }).height + 2 * FACE.compactPad;
  const risers = rows.map((row, index) => rowRiser(row.filter((node) => node.drawn), caps[index], least));
  // Each block stands on the floor up to its row's top: the front row its own riser, each row behind one riser higher.
  const heights = [risers[0] + risers[1] + risers[2], risers[1] + risers[2], risers[2]];

  const keyed = [];
  let number = 0;
  for (const node of rows.flat()) {
    if (!node.drawn) {
      keyed.push(node);
      continue;
    }
    node.fit = node.fits.find((fit) => fit.need <= risers[node.row]) ?? null;
    if (node.fit) continue;
    const numberText = measureLines([String(number + 1)], { style: TYPE_SCALE.smallStrong, measureText });
    if (numberText.width + 2 * FACE.compactPad <= node.width && numberText.height + 2 * FACE.compactPad <= risers[node.row]) {
      node.number = ++number;
      node.numberText = numberText;
    }
    keyed.push(node);
  }

  const at = (node) => [node.start + SEAM / 2, node.row * depth, 0];
  const size = (node) => [node.width, depth, heights[node.row]];
  const drawn = isometricPaintOrder(rows.flat().filter((node) => node.drawn).map((node) => ({ node, at: at(node), size: size(node) })));
  const footprint = [[0, 0], [length, 0], [length, 3 * depth], [0, 3 * depth]];
  const base = { at: [-BASE.margin, -BASE.margin, -BASE.height], size: [length + 2 * BASE.margin, 3 * depth + 2 * BASE.margin, BASE.height] };

  const place = (project) => ({
    base: boxFaces(project, base.at, base.size),
    contact: contactShadow(project, footprint, 0, BASE.contactSpread),
    blocks: drawn.map(({ node, at: corner, size: extent }) => {
      const faces = boxFaces(project, corner, extent);
      const [left, top] = project([corner[0], corner[1] + extent[1], extent[2]]);
      return { node, faces, front: { x: left, y: top, width: node.width, height: risers[node.row] } };
    }),
  });

  const oblique = (x, y) => ([u, v, z]) => [roundCoordinate(x + u + (3 * depth - v) * OBLIQUE.across), roundCoordinate(y - (3 * depth - v) * OBLIQUE.rise - z)];
  const sketch = place(oblique(0, 0));
  const points = [...Object.values(sketch.base).flat(), ...sketch.blocks.flatMap((block) => Object.values(block.faces).flat())];
  const left = Math.min(...points.map(([x]) => x)), right = Math.max(...points.map(([x]) => x));
  const top = Math.min(...points.map(([, y]) => y)), bottom = Math.max(...points.map(([, y]) => y));

  const note = wrapLines(percentages
    ? localize("Block width is exactly each percentage of the whole; height only steps the levels")
    : localize("Block width is exactly proportional to amount and height only steps the levels; shares are rounded, total {0}", [format(total)]), {
    style: TYPE_SCALE.small, maxWidth: NOTE.maxWidth * textScale, measureText,
  });
  const entries = keyed.map((node) => {
    const share = node.row === 0 ? undefined : node.share;
    const legend = node.value === 0
      ? { label: node.label, value: format(0), secondary: localize("Not drawn") }
      : { label: node.number ? `${node.number}. ${node.label}` : node.label, value: node.amount, ...(share && { secondary: share }) };
    return { node, item: measureLegendItem(legend, { size: "sm", maxWidth: KEY.labelWidth * textScale, wordCap: Infinity, measureText }) };
  });
  const keyCaption = entries.length ? wrapEyebrow(localize("Keyed amounts"), { maxWidth: KEY.labelWidth * textScale, measureText }) : null;
  const columns = entries.length ? legendColumns(entries.map((entry) => entry.item)) : null;
  const below = bottom + gap;
  let keyY = below + (keyCaption ? keyCaption.height + gap / 2 : 0);
  for (const entry of entries) {
    entry.y = keyY;
    keyY += entry.item.height + KEY.rowGap;
  }
  const keyWidth = entries.length ? Math.max(columns.width, keyCaption.width) : 0;
  const keyBottom = entries.length ? keyY - KEY.rowGap : below;
  // The note sits under the stair's right end, beside the key when both fit across, else under it.
  const noteWidth = Math.ceil(note.width * 1.06);
  const besideKey = !entries.length || left + keyWidth + KEY.columnGap * textScale <= right - noteWidth;
  const noteX = entries.length && besideKey ? right - noteWidth : left;
  const noteY = besideKey ? below : keyBottom + gap;
  const maxX = Math.max(right, noteX + noteWidth, left + keyWidth);
  const maxY = Math.max(keyBottom, noteY + note.height);
  const x0 = roundCoordinate(padding - left), y0 = roundCoordinate(padding - top);
  return {
    width: evenCeil(maxX - left + padding * 2),
    height: evenCeil(maxY - top + padding * 2),
    groupCount: groups.length,
    siblings: groups.map((group) => group.members.map(({ index, value }) => ({ index, value }))),
    geometry,
    ...place(oblique(x0, y0)),
    entries: entries.map((entry) => ({ ...entry, y: roundCoordinate(entry.y + y0) })),
    columns, keyCaption,
    key: [roundCoordinate(left + x0), roundCoordinate(below + y0)],
    note, noteAt: [roundCoordinate(noteX + x0), roundCoordinate(noteY + y0)],
  };
}

function FaceText({ front, node }) {
  const { colors } = useTheme();
  if (node.numberText) return <TextLines textLines={node.numberText} x={roundCoordinate(front.x + FACE.compactPad)} y={roundCoordinate(front.y + FACE.compactPad)} />;
  if (!node.fit) return null;
  const { pad, text, turned } = node.fit;
  const blocks = text.blocks.map((block, index) => (
    <TextLines key={index} textLines={block.lines} x={block.x} y={block.y} {...(index > 0 && { textColor: colors.body })} />
  ));
  if (!turned) return <g transform={`translate(${roundCoordinate(front.x + pad)} ${roundCoordinate(front.y + pad)})`}>{blocks}</g>;
  return <g transform={`translate(${roundCoordinate(front.x + pad)} ${roundCoordinate(front.y + front.height - pad)}) rotate(-90)`}>{blocks}</g>;
}

// Each part's shade from its value rank among its group's parts: the largest deepest, the smallest faintest.
function partShade(color, part, siblings, theme) {
  const ranked = [...siblings].sort((a, b) => b.value - a.value || a.index - b.index);
  const rank = ranked.findIndex((sibling) => sibling.index === part.index), count = ranked.length;
  const mix = count === 1 ? TINT.deepest : TINT.deepest + (TINT.faintest - TINT.deepest) * (rank / (count - 1));
  return mixHex(color, theme.colors.surface, mix);
}

export function SteppedIcicleBody({ layout, options }) {
  const theme = useTheme();
  const colors = itemColors(layout.groupCount, { colors: "palette", palette: options.palette || theme.colors.palette });
  const paint = { ...layout.geometry, options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const colorOf = (node) => {
    if (node.row === 0) return theme.colors.edge;
    if (node.row === 1) return mixHex(colors[node.index], theme.colors.surface, TINT.group);
    return partShade(colors[node.groupIndex], node, layout.siblings[node.groupIndex], theme);
  };
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={theme.colors.soft} border={false} finish="flat" />
    <StyleSolid faces={layout.base} color={theme.colors.edge} treatment={paint} />
    <SolidShadow kind="contact" points={layout.contact} />
    {layout.blocks.map((block) => <StyleSolid
      key={`${block.node.row}-${block.node.id}`}
      faces={block.faces}
      color={colorOf(block.node)}
      treatment={paint}
      labels={{ left: <FaceText front={block.front} node={block.node} /> }}
    />)}
    {layout.keyCaption && <TextLines textLines={layout.keyCaption} x={layout.key[0]} y={layout.key[1]} textColor={theme.colors.muted} />}
    {layout.entries.map((entry) => <LegendItem key={entry.node.id} legendItem={entry.item} x={layout.key[0]} y={entry.y} color={colorOf(entry.node)} swatchBorder columns={layout.columns} />)}
    <TextLines textLines={layout.note} x={layout.noteAt[0]} y={layout.noteAt[1]} textColor={theme.colors.muted} />
  </g>;
}

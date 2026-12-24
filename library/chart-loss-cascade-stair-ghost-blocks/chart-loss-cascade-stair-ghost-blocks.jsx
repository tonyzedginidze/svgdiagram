import React from "react";
import {
  englishLabels,
  Connector,
  StyleSolid,
  Surface,
  TYPE_SCALE,
  TextLines,
  amountFormatter,
  boxFaces,
  countShareText,
  decimalIntegerGrid,
  evenCeil,
  flowRows,
  mixHex,
  roundCoordinate,
  seriesColors,
  styleGeometry,
  styleText,
  sumAmounts,
  useTheme,
  wrapLines,
} from "svgdiagram-ai/kit";

// The slabs: the starting total spans plotWidth pixels unless a level's front-face text needs a wider scale; every
// slab recedes depth pixels up and to the right (a front-on oblique view, so front faces stay upright rectangles); a
// level's name and amount sit facePadding inside its front face.
const SLAB = Object.freeze({ plotWidth: 520, depth: 28, facePadding: 10, faceTextGap: 2, pastel: 0.42 });
// Ghost blocks: how far toward the panel their pale faces move, and the dashed outline that marks them as cut away.
const GHOST = Object.freeze({ pale: 0.78, lineWidth: 1 });
// A loss's tag stands over the void beside the stair: no wider than maxWidth before wrapping, gap apart from its
// neighbours and from the slab above, its leader rising leaderGap pixels from the block's top-face centre and meeting the
// tag at least leaderInset inside its ends, with clearance below the next stage's tags.
const TAG = Object.freeze({ maxWidth: 120, gap: 8, leaderGap: 12, leaderInset: 8, clearance: 6, lineGap: 1 });
// The rate column left of the stair: its distance from the front faces, the stage glyph's half-width and its gap to
// the text, and the gap between the overall share and the top slab.
const RATE = Object.freeze({ gap: 16, glyph: 7, glyphGap: 8, lineGap: 1, overallGap: 10 });
// The key under the stair.
const KEY = Object.freeze({ gap: 14, glyph: 7, glyphGap: 6, entryGap: 18, rowGap: 6, textWidth: 260 });

// Every level's amount, from the original supplied starting total and losses: a later level keeps what the level below
// kept minus its own stage's losses, which stay in supplied order.
export function cascadeLevels(stages, losses) {
  return stages.reduce((levels, stage, index) => {
    if (!index) return [{ amount: stage.value, losses: [] }];
    const own = losses.filter((loss) => loss.stage === stage.label);
    return [...levels, { amount: sumAmounts([levels[index - 1].amount, ...own.map((loss) => -loss.value)]), losses: own }];
  }, []);
}

// A kept share of a whole as rounded text that never reads complete or empty when it is not (countShareText), worked
// on the two amounts' exact common decimal grid.
function shareText(part, whole, localize) {
  const { values } = decimalIntegerGrid([part, whole]);
  return countShareText(values[0], values[1], localize.language);
}

// A front-on oblique view: u runs right along the shared scale (scale pixels per unit), v from the back (0) to the front
// face (1), z straight up in pixels. The front face shows as an upright rectangle; depth recedes up and to the right.
function obliqueProjection({ x, y, scale, depth }) {
  return ([u, v, z]) => [roundCoordinate(x + u * scale + (1 - v) * depth), roundCoordinate(y - (1 - v) * depth - z)];
}

// The visible edges of a row of ghost blocks standing side by side, each drawn once: every block's front, top and
// left edges, and the last block's right side.
function ghostEdges(project, spans, z, height) {
  const front = (u, level) => project([u, 1, level]), back = (u, level) => project([u, 0, level]), top = z + height;
  return spans.flatMap(([from, to], index) => [
    [front(from, z), front(from, top)],
    [front(from, top), front(to, top)],
    [front(from, z), front(to, z)],
    [back(from, top), back(to, top)],
    [front(from, top), back(from, top)],
    ...(index === spans.length - 1 ? [[front(to, z), front(to, top)], [front(to, top), back(to, top)], [back(to, top), back(to, z)], [front(to, z), back(to, z)]] : []),
  ]);
}

// A small key or rate glyph: a box glyph wide, receding half as far.
function glyphFaces(x, y, size) {
  const project = obliqueProjection({ x, y, scale: 2 * size, depth: size });
  return { faces: boxFaces(project, [0, 0, 0], [1, 1, 2 * size]), edges: ghostEdges(project, [[0, 1]], 0, 2 * size) };
}

export function layoutLossCascade({ stages, losses, overallLabel, suffix }, measureText, options, localize = englishLabels) {
  const text = styleText(options), geometry = styleGeometry(options);
  const levels = cascadeLevels(stages, losses);
  const total = levels[0].amount, top = levels.at(-1).amount;
  const format = amountFormatter([...levels.map((level) => level.amount), ...losses.map((loss) => loss.value)], { suffix }, localize.language);
  const wrap = (content, style, maxWidth) => wrapLines(content, { style, maxWidth, wordCap: Infinity, measureText });
  const scaled = (width) => width * geometry.textScale;

  const faces = levels.map((level, index) => ({ name: wrap(stages[index].label, text.description, scaled(220)), value: wrap(format(level.amount), text.title, scaled(220)) }));
  const faceWidth = (face) => Math.max(face.name.width, face.value.width) + 2 * SLAB.facePadding;
  const faceHeight = (face) => face.name.height + SLAB.faceTextGap + face.value.height;
  const tags = levels.map((level) => level.losses.map((loss) => {
    const name = wrap(loss.label, text.description, scaled(TAG.maxWidth)), value = wrap(format(loss.value), text.title, scaled(TAG.maxWidth));
    return { loss, name, value, width: Math.max(name.width, value.width), height: name.height + TAG.lineGap + value.height };
  }));
  const rates = levels.map((level, index) => index ? { name: wrap(stages[index].rateLabel, text.description, scaled(160)), value: wrap(shareText(level.amount, levels[index - 1].amount, localize), text.title, scaled(160)) } : null);
  const overall = { name: wrap(overallLabel, text.description, scaled(160)), value: wrap(shareText(top, total, localize), TYPE_SCALE.display, scaled(160)) };

  // One scale for every length: wide enough for the starting total's plot width and for each level's name and amount
  // on its own kept front face.
  const scale = Math.max(SLAB.plotWidth / total, ...levels.map((level, index) => faceWidth(faces[index]) / level.amount));
  const tagHeight = Math.max(...tags.flat().map((tag) => tag.height));
  const rateHeight = Math.max(...rates.filter(Boolean).map((rate) => rate.name.height + RATE.lineGap + rate.value.height));
  // A slab is tall enough for its front-face text, for the rate beside it, and for the tags of the stage below, which
  // stand in the band of one slab height above their blocks.
  const height = evenCeil(Math.max(...faces.map((face) => faceHeight(face) + 2 * SLAB.facePadding), tagHeight + TAG.leaderGap + TAG.clearance, rateHeight + 2 * RATE.lineGap));
  const D = SLAB.depth;
  const rateTextWidth = Math.max(overall.name.width, overall.value.width, ...rates.filter(Boolean).map((rate) => Math.max(rate.name.width, rate.value.width)));
  const keyTexts = [localize("Solid layer: amount kept"), localize("Dashed block: one loss, cut away"), localize("Every length on one scale")].map((entry) => wrap(entry, text.description, scaled(KEY.textWidth)));
  const colorOf = (index) => index - 1;

  const place = (x, y) => {
    const project = obliqueProjection({ x, y, scale, depth: D });
    const slabs = levels.map((level, index) => {
      const z = index * height, ownTop = y - z - height;
      const face = faces[index], textHeight = faceHeight(face);
      const nameY = roundCoordinate(ownTop + (height - textHeight) / 2);
      const spans = level.losses.reduce((list, loss) => {
        const from = list.length ? list.at(-1)[1] : level.amount;
        return [...list, [from, sumAmounts([from, loss.value])]];
      }, []);
      return {
        z,
        kept: boxFaces(project, [0, 0, z], [level.amount, 1, height]),
        name: { textLines: face.name, x: roundCoordinate(x + SLAB.facePadding), y: nameY },
        value: { textLines: face.value, x: roundCoordinate(x + SLAB.facePadding), y: roundCoordinate(nameY + face.name.height + SLAB.faceTextGap) },
        ghosts: spans.map(([from, to]) => boxFaces(project, [from, 0, z], [to - from, 1, height])),
        edges: ghostEdges(project, spans, z, height),
        color: colorOf(index),
        spans,
      };
    });
    // Each stage's tags stand in the band above its ghost blocks, clear of the next slab's right side, in supplied
    // order; a leader runs from each block's top-face centre up to its tag. Leaders fan out monotonically, so they never
    // cross each other or another tag.
    const tagRows = slabs.flatMap((slab, index) => {
      if (!index) return [];
      const backTop = y - D - slab.z - height;
      const bottom = roundCoordinate(backTop - TAG.leaderGap);
      const minLeft = x + levels[index].amount * scale + D + TAG.gap;
      let right = -Infinity;
      return tags[index].map((tag, at) => {
        const [from, to] = slab.spans[at];
        const [cx, cy] = project([(from + to) / 2, 0.5, slab.z + height]);
        const left = roundCoordinate(Math.max(cx - tag.width / 2, minLeft, right + TAG.gap));
        right = left + tag.width;
        const center = roundCoordinate(left + tag.width / 2);
        const nameY = roundCoordinate(bottom - tag.height);
        return {
          name: { textLines: tag.name, x: center, y: nameY },
          value: { textLines: tag.value, x: center, y: roundCoordinate(nameY + tag.name.height + TAG.lineGap) },
          box: { left, top: nameY, right, bottom },
          leader: { x1: cx, y1: cy, x2: roundCoordinate(Math.min(Math.max(cx, left + TAG.leaderInset), right - TAG.leaderInset)), y2: bottom + 2 },
          color: slab.color,
        };
      });
    });
    // The rate column: each later level's kept share beside its own front face, and the overall share above the top.
    const textX = roundCoordinate(x - RATE.gap - rateTextWidth);
    const glyphX = roundCoordinate(textX - RATE.glyphGap - 3 * RATE.glyph);
    const rateRows = slabs.flatMap((slab, index) => {
      if (!index) return [];
      const rate = rates[index], blockHeight = rate.name.height + RATE.lineGap + rate.value.height;
      const centerY = y - slab.z - height / 2, nameY = roundCoordinate(centerY - blockHeight / 2);
      return [{
        glyph: glyphFaces(glyphX, roundCoordinate(centerY + RATE.glyph), RATE.glyph),
        name: { textLines: rate.name, x: textX, y: nameY },
        value: { textLines: rate.value, x: textX, y: roundCoordinate(nameY + rate.name.height + RATE.lineGap) },
        color: slab.color,
      }];
    });
    const overallBottom = y - levels.length * height - RATE.overallGap;
    const overallValueY = roundCoordinate(overallBottom - overall.value.height);
    const overallRow = {
      name: { textLines: overall.name, x: textX, y: roundCoordinate(overallValueY - RATE.lineGap - overall.name.height) },
      value: { textLines: overall.value, x: textX, y: overallValueY },
    };
    // The key: flowing entries under the stair, as wide as the starting slab.
    const keyHeight = Math.max(...keyTexts.map((entry) => entry.height), 2 * KEY.glyph + 4);
    const keyY = roundCoordinate(y + KEY.gap);
    const keyRows = flowRows(keyTexts.map((textLines, kind) => ({ kind, textLines, width: (kind < 2 ? 3 * KEY.glyph + KEY.glyphGap : 0) + textLines.width })), { maxWidth: Math.max(total * scale, scaled(KEY.textWidth)), gap: KEY.entryGap, rowGap: KEY.rowGap, rowHeight: keyHeight });
    const key = keyRows.lines.flatMap((line) => line.items.map(({ item, x: offset }) => {
      const start = x + offset, center = keyY + line.y + keyHeight / 2;
      const glyph = item.kind < 2 ? glyphFaces(roundCoordinate(start), roundCoordinate(center + KEY.glyph), KEY.glyph) : null;
      return { kind: item.kind, glyph, textLines: item.textLines, x: roundCoordinate(start + (glyph ? 3 * KEY.glyph + KEY.glyphGap : 0)), y: roundCoordinate(center - item.textLines.height / 2) };
    }));
    return { slabs, tags: tagRows, rates: rateRows, overall: overallRow, key };
  };

  const draft = place(0, 0);
  const textCorners = ({ textLines, x, y }, anchor = "start") => {
    const left = anchor === "middle" ? x - textLines.width / 2 : x;
    return [[left, y], [left + textLines.width, y + textLines.height]];
  };
  const points = [
    ...draft.slabs.flatMap((slab) => [...Object.values(slab.kept).flat(), ...slab.ghosts.flatMap((ghost) => Object.values(ghost).flat())]),
    ...draft.tags.flatMap((tag) => [[tag.box.left, tag.box.top], [tag.box.right, tag.box.bottom]]),
    ...draft.rates.flatMap((rate) => [...Object.values(rate.glyph.faces).flat(), ...textCorners(rate.name), ...textCorners(rate.value)]),
    ...textCorners(draft.overall.name), ...textCorners(draft.overall.value),
    ...draft.key.flatMap((entry) => [...(entry.glyph ? Object.values(entry.glyph.faces).flat() : []), ...textCorners(entry)]),
  ];
  const minX = Math.min(...points.map(([px]) => px)), minY = Math.min(...points.map(([, py]) => py));
  const maxX = Math.max(...points.map(([px]) => px)), maxY = Math.max(...points.map(([, py]) => py));
  const pad = geometry.padding;
  return {
    width: evenCeil(maxX - minX + pad * 2),
    height: evenCeil(maxY - minY + pad * 2),
    stageCount: levels.length - 1,
    ...place(roundCoordinate(pad - minX), roundCoordinate(pad - minY)),
  };
}

function GhostOutline({ edges, color }) {
  return <g>{edges.map(([[x1, y1], [x2, y2]], index) => <Connector key={index} x1={x1} y1={y1} x2={x2} y2={y2} color={color} dash="dashed" lineWidth={GHOST.lineWidth} />)}</g>;
}

export function LossCascadeBody({ layout, options }) {
  const theme = useTheme();
  const palette = seriesColors(layout.stageCount + 1, { palette: options.palette || theme.colors.palette, theme });
  const kept = mixHex(palette[0], theme.colors.surface, SLAB.pastel);
  const stageColors = palette.slice(1);
  const ghostFill = (index) => mixHex(stageColors[index], theme.colors.surface, GHOST.pale);
  const lineOf = (index) => mixHex(stageColors[index], theme.colors.contrast, 0.15);
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={theme.colors.soft} border={false} finish="flat" />
    {layout.slabs.map((slab, index) => <g key={index}>
      <StyleSolid faces={slab.kept} color={kept} treatment={paint} labels={{ left: <g>
        <TextLines textLines={slab.name.textLines} x={slab.name.x} y={slab.name.y} />
        <TextLines textLines={slab.value.textLines} x={slab.value.x} y={slab.value.y} />
      </g> }} />
      {slab.ghosts.map((ghost, at) => <StyleSolid key={at} faces={ghost} color={ghostFill(slab.color)} treatment={paint} />)}
      {slab.ghosts.length > 0 && <GhostOutline edges={slab.edges} color={lineOf(slab.color)} />}
    </g>)}
    {layout.tags.map((tag, index) => <g key={index}>
      <Connector x1={tag.leader.x1} y1={tag.leader.y1} x2={tag.leader.x2} y2={tag.leader.y2} lineWidth={1} />
      <TextLines textLines={tag.name.textLines} x={tag.name.x} y={tag.name.y} anchor="middle" textColor={theme.colors.muted} />
      <TextLines textLines={tag.value.textLines} x={tag.value.x} y={tag.value.y} anchor="middle" textColor={theme.colors.strong} />
    </g>)}
    {layout.rates.map((rate, index) => <g key={index}>
      <StyleSolid faces={rate.glyph.faces} color={ghostFill(rate.color)} treatment={paint} />
      <GhostOutline edges={rate.glyph.edges} color={lineOf(rate.color)} />
      <TextLines textLines={rate.name.textLines} x={rate.name.x} y={rate.name.y} textColor={theme.colors.muted} />
      <TextLines textLines={rate.value.textLines} x={rate.value.x} y={rate.value.y} textColor={theme.colors.strong} />
    </g>)}
    <TextLines textLines={layout.overall.name.textLines} x={layout.overall.name.x} y={layout.overall.name.y} textColor={theme.colors.muted} />
    <TextLines textLines={layout.overall.value.textLines} x={layout.overall.value.x} y={layout.overall.value.y} textColor={theme.colors.strong} />
    {layout.key.map((entry, index) => <g key={index}>
      {entry.glyph && <StyleSolid faces={entry.glyph.faces} color={entry.kind ? ghostFill(0) : kept} treatment={paint} />}
      {entry.glyph && entry.kind === 1 && <GhostOutline edges={entry.glyph.edges} color={lineOf(0)} />}
      <TextLines textLines={entry.textLines} x={entry.x} y={entry.y} textColor={theme.colors.muted} />
    </g>)}
  </g>;
}

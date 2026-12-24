import React from "react";
import {
  englishLabels,
  KEY_VALUE,
  KEY_VALUE_STYLE,
  KeyValue,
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
  flowRows,
  isometricPaintOrder,
  measureKeyValue,
  measureLines,
  mixHex,
  roundCoordinate,
  scopedId,
  seriesColors,
  shareTexts,
  styleGeometry,
  styleText,
  sumAmounts,
  useTheme,
  wordFitWidth,
  wrapLines,
} from "svgdiagram-ai/kit";

// The strip is drawn in an oblique view: time runs straight across the page, so every front face sits on one shared
// time axis, and depth recedes up and to the right by dx and dy page pixels per depth unit, showing tops and right sides.
const OBLIQUE = Object.freeze({ dx: 0.5, dy: 0.34 });
// The ladder: depth of the strip, height of a low (processing) step, padding of the wait text on a raised step's front
// face, the preferred strip length and the longest strip one slide holds.
const LADDER = Object.freeze({ depth: 56, low: 12, padX: 8, padY: 6, preferredLength: 640, maxLength: 1360, contactSpread: 3 });
// A process block stands on its low step exactly as long as the step, inset in depth so the step shows in front of it,
// and rises clearance pixels above the tallest crate pile.
const BLOCK = Object.freeze({ inset: 9, clearance: 14, contactSpread: 2 });
// One crate per queued item: a cube size pixels on a side, columns gap apart, stacked at most levels high, kept inset
// pixels from either end of its raised step.
const CRATE = Object.freeze({ size: 14, gap: 2, levels: 3, inset: 8, contactSpread: 1.5 });
// Stage names wrap at nameWidth and stand nameGap above their block; processing times hang timeGap below the strip;
// neighbouring labels keep gap apart.
const LABEL = Object.freeze({ nameWidth: 104, nameGap: 8, timeGap: 7, gap: 14 });
// The totals panel at the strip's right end.
const PANEL = Object.freeze({ width: 210, gap: 22, padding: 12, rowGap: 7 });
// The key under the strip: glyph size in pixels, the gaps around it and between entries.
const KEY = Object.freeze({ gap: 16, glyph: 12, glyphDepth: 10, glyphGap: 7, entryGap: 22, rowGap: 6 });
// How far each tone is mixed toward the card surface: steps lightest, blocks and crates stronger.
const TONE = Object.freeze({ step: 0.55, block: 0.3, crate: 0.25 });

// Waiting, processing and lead time, each summed from the supplied times, never from a rounded subtotal.
export function streamTotals(stages) {
  const waiting = sumAmounts(stages.map((stage) => stage.wait)), processing = sumAmounts(stages.map((stage) => stage.duration));
  return { waiting, processing, lead: sumAmounts([waiting, processing]) };
}

// A page projection whose front faces (v = depth) stand on the time axis at y.
const obliqueProjection = (x, y) => ([u, v, z]) => [
  roundCoordinate(x + u + (LADDER.depth - v) * OBLIQUE.dx),
  roundCoordinate(y - (LADDER.depth - v) * OBLIQUE.dy - z),
];

const crateColumns = (queue) => Math.ceil(queue / CRATE.levels);
const pileWidth = (queue) => (queue ? crateColumns(queue) * CRATE.size + (crateColumns(queue) - 1) * CRATE.gap : 0);

export function layoutValueStreamLadder({ stages, suffix }, measureText, options, localize = englishLabels) {
  const text = styleText(options), geometry = styleGeometry(options);
  const totals = streamTotals(stages);
  const format = amountFormatter([...stages.flatMap((stage) => [stage.wait, stage.duration]), ...Object.values(totals)], { suffix }, localize.language);
  const measure = (content, style) => measureLines([content], { style, measureText });
  const names = stages.map((stage) => wrapLines(stage.label, { style: text.title, maxWidth: LABEL.nameWidth * geometry.textScale, wordCap: Infinity, measureText }));
  const times = stages.map((stage) => measure(format(stage.duration), text.description));
  const waits = stages.map((stage) => ({ value: measure(format(stage.wait), text.title), queue: measure(localize("{0} in queue", [stage.queue]), TYPE_SCALE.small) }));

  // Time positions: each stage's wait, then its processing, end to end from zero.
  const spans = stages.reduce((list, stage) => {
    const start = list.length ? list.at(-1).processEnd : 0;
    const waitEnd = sumAmounts([start, stage.wait]);
    return [...list, { start, waitEnd, processEnd: sumAmounts([waitEnd, stage.duration]) }];
  }, []);

  // One scale for the whole strip: long enough to read, and long enough that every wait holds its text and crate pile
  // and neighbouring names and processing times clear each other.
  const needs = [LADDER.preferredLength / totals.lead];
  stages.forEach((stage, index) => {
    needs.push((Math.max(waits[index].value.width, waits[index].queue.width) + 2 * LADDER.padX) / stage.wait);
    needs.push((pileWidth(stage.queue) + 2 * CRATE.inset) / stage.wait);
    if (!index) return;
    const previous = stages[index - 1];
    const apart = sumAmounts([previous.duration / 2, stage.wait, stage.duration / 2]);
    needs.push(((names[index - 1].width + names[index].width) / 2 + LABEL.gap) / apart);
    needs.push(((times[index - 1].width + times[index].width) / 2 + LABEL.gap) / apart);
  });
  const scale = Math.max(...needs);
  if (scale * totals.lead > LADDER.maxLength) {
    throw new TextFitError(`The stages' times are too uneven to label at one time scale within ${LADDER.maxLength}px; shorten the labels or combine fewer stages`);
  }
  // Whole pixels, so touching steps share their exact boundary.
  const at = (time) => Math.round(time * scale);

  const raised = evenCeil(Math.max(...waits.map((wait) => wait.value.height + wait.queue.height)) + 2 * LADDER.padY);
  const pileHeight = Math.max(...stages.map((stage) => Math.min(CRATE.levels, stage.queue))) * CRATE.size;
  const blockHeight = evenCeil(raised + pileHeight + BLOCK.clearance - LADDER.low);

  const boxes = stages.flatMap((stage, index) => {
    const { start, waitEnd, processEnd } = spans[index];
    const waitStep = { kind: "wait", index, at: [at(start), 0, 0], size: [at(waitEnd) - at(start), LADDER.depth, raised] };
    const processStep = { kind: "process", index, at: [at(waitEnd), 0, 0], size: [at(processEnd) - at(waitEnd), LADDER.depth, LADDER.low] };
    const block = { kind: "block", index, at: [at(waitEnd), BLOCK.inset, LADDER.low], size: [at(processEnd) - at(waitEnd), LADDER.depth - 2 * BLOCK.inset, blockHeight] };
    const pileStart = (at(start) + at(waitEnd) - pileWidth(stage.queue)) / 2;
    const crates = Array.from({ length: stage.queue }, (_, item) => ({
      kind: "crate",
      index,
      at: [pileStart + Math.floor(item / CRATE.levels) * (CRATE.size + CRATE.gap), (LADDER.depth - CRATE.size) / 2, raised + (item % CRATE.levels) * CRATE.size],
      size: [CRATE.size, CRATE.size, CRATE.size],
    }));
    return [waitStep, processStep, block, ...crates];
  });
  const ordered = isometricPaintOrder(boxes);
  const footprint = ({ at: [u, v], size: [du, dv] }) => [[u, v], [u + du, v], [u + du, v + dv], [u, v + dv]];

  const entries = [
    [localize("Lead time"), format(totals.lead)],
    [localize("Waiting"), format(totals.waiting)],
    [localize("Processing"), format(totals.processing)],
    [localize("Flow efficiency"), shareTexts([totals.processing, totals.waiting], localize.language)[0]],
  ];
  const rowWidth = evenCeil(Math.max(PANEL.width - 2 * PANEL.padding, ...entries.map(([label, value]) => {
    const labelWidth = wordFitWidth(label, KEY_VALUE_STYLE.label, { maxWidth: KEY_VALUE.minLabel, wordCap: Infinity, measureText });
    return labelWidth + KEY_VALUE.gap + measureText(value, KEY_VALUE_STYLE.value);
  })));
  const rows = entries.map(([label, value]) => measureKeyValue({ label, value }, { width: rowWidth, measureText }));
  const panelHeight = evenCeil(rows.reduce((sum, row) => sum + row.height, 0) + (rows.length - 1) * PANEL.rowGap + 2 * PANEL.padding);

  const keyTexts = [localize("Raised step: wait before a stage"), localize("Low step and block: processing"), localize("Crate: one item in queue"), localize("Step lengths share one time scale")]
    .map((entry) => measure(entry, text.description));

  const place = (x, y) => {
    const project = obliqueProjection(x, y);
    const solids = ordered.map((box) => ({ kind: box.kind, index: box.index, origin: project(box.at), faces: boxFaces(project, box.at, box.size) }));
    const front = (u) => project([u, LADDER.depth, 0])[0];
    const labels = stages.map((stage, index) => {
      const { start, waitEnd, processEnd } = spans[index];
      const middle = (at(waitEnd) + at(processEnd)) / 2;
      const [nameX] = project([middle, LADDER.depth / 2, LADDER.low + blockHeight]);
      const [, topY] = project([middle, 0, LADDER.low + blockHeight]);
      const faceX = roundCoordinate((front(at(start)) + front(at(waitEnd))) / 2);
      const faceTop = roundCoordinate(y - raised + (raised - waits[index].value.height - waits[index].queue.height) / 2);
      return {
        name: { textLines: names[index], x: nameX, y: roundCoordinate(topY - LABEL.nameGap - names[index].height) },
        time: { textLines: times[index], x: front(middle), y: roundCoordinate(y + LABEL.timeGap) },
        wait: { textLines: waits[index].value, x: faceX, y: faceTop },
        queue: { textLines: waits[index].queue, x: faceX, y: faceTop + waits[index].value.height },
      };
    });
    const stripRight = project([at(spans.at(-1).processEnd), 0, 0])[0];
    const panel = { x: roundCoordinate(stripRight + PANEL.gap), y: roundCoordinate(y - panelHeight), width: rowWidth + 2 * PANEL.padding, height: panelHeight };
    const panelRows = rows.reduce((list, row) => {
      const top = list.length ? list.at(-1).y + list.at(-1).keyValue.height + PANEL.rowGap : panel.y + PANEL.padding;
      return [...list, { keyValue: row, x: panel.x + PANEL.padding, y: roundCoordinate(top) }];
    }, []);
    const keyTop = roundCoordinate(y + LABEL.timeGap + Math.max(...times.map((time) => time.height)) + KEY.gap);
    const glyphWidth = KEY.glyph + KEY.glyphDepth * OBLIQUE.dx;
    const keyRowHeight = Math.max(...keyTexts.map((entry) => entry.height));
    const keyRows = flowRows(keyTexts.map((textLines, kind) => ({ kind, textLines, width: (kind < 3 ? glyphWidth + KEY.glyphGap : 0) + textLines.width })), { maxWidth: panel.x + panel.width - x, gap: KEY.entryGap, rowGap: KEY.rowGap, rowHeight: keyRowHeight });
    const key = keyRows.lines.flatMap((line) => line.items.map(({ item, x: offset }) => {
      const left = x + offset, middle = keyTop + line.y + keyRowHeight / 2;
      const glyphHeight = [KEY.glyph * 0.8, KEY.glyph * 0.4, KEY.glyph * 0.8][item.kind];
      const base = middle + (glyphHeight + KEY.glyphDepth * OBLIQUE.dy) / 2;
      const glyphProject = ([u, v, z]) => [roundCoordinate(left + u + (KEY.glyphDepth - v) * OBLIQUE.dx), roundCoordinate(base - (KEY.glyphDepth - v) * OBLIQUE.dy - z)];
      const glyph = item.kind < 3 ? boxFaces(glyphProject, [0, 0, 0], [KEY.glyph, KEY.glyphDepth, glyphHeight]) : null;
      return { kind: item.kind, glyph, textLines: item.textLines, x: roundCoordinate(left + (glyph ? glyphWidth + KEY.glyphGap : 0)), y: roundCoordinate(middle - item.textLines.height / 2) };
    }));
    const strip = [[0, 0], [at(totals.lead), 0], [at(totals.lead), LADDER.depth], [0, LADDER.depth]];
    return {
      solids,
      shadows: [
        contactShadow(project, strip, 0, LADDER.contactSpread),
        ...ordered.filter((box) => box.kind === "block").map((box) => contactShadow(project, footprint(box), LADDER.low, BLOCK.contactSpread)),
        ...ordered.filter((box) => box.kind === "crate" && box.at[2] === raised).map((box) => contactShadow(project, footprint(box), raised, CRATE.contactSpread)),
      ],
      labels,
      panel,
      panelRows,
      key,
    };
  };

  const bounds = (layout) => [
    ...layout.solids.flatMap((solid) => Object.values(solid.faces).flat()),
    ...layout.labels.flatMap(({ name, time }) => [
      [name.x - name.textLines.width / 2, name.y], [name.x + name.textLines.width / 2, name.y + name.textLines.height],
      [time.x - time.textLines.width / 2, time.y], [time.x + time.textLines.width / 2, time.y + time.textLines.height],
    ]),
    [layout.panel.x, layout.panel.y], [layout.panel.x + layout.panel.width, layout.panel.y + layout.panel.height],
    ...layout.key.flatMap((entry) => [[entry.x + entry.textLines.width, entry.y + entry.textLines.height], ...(entry.glyph ? Object.values(entry.glyph).flat() : [])]),
  ];
  const draft = bounds(place(0, 0));
  const minX = Math.min(...draft.map(([px]) => px)), minY = Math.min(...draft.map(([, py]) => py));
  const maxX = Math.max(...draft.map(([px]) => px)), maxY = Math.max(...draft.map(([, py]) => py));
  const pad = geometry.padding;
  return {
    width: evenCeil(maxX - minX + 2 * pad),
    height: evenCeil(maxY - minY + 2 * pad),
    ...place(roundCoordinate(pad - minX), roundCoordinate(pad - minY)),
  };
}

export function ValueStreamLadderBody({ layout, options }) {
  const theme = useTheme();
  const [processHue, , waitHue] = seriesColors(3, { palette: options.palette || theme.colors.palette, theme });
  const tones = {
    wait: mixHex(waitHue, theme.colors.surface, TONE.step),
    process: mixHex(processHue, theme.colors.surface, TONE.step),
    block: mixHex(processHue, theme.colors.surface, TONE.block),
    crate: mixHex(waitHue, theme.colors.surface, TONE.crate),
  };
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const crateId = scopedId("value-stream-crate", [tones.crate, CRATE.size, options]);
  const crate = boxFaces(obliqueProjection(0, 0), [0, 0, 0], [CRATE.size, CRATE.size, CRATE.size]);
  const glyphTones = [tones.wait, tones.block, tones.crate];
  return <g>
    <defs><g id={crateId}><StyleSolid faces={crate} color={tones.crate} treatment={paint} /></g></defs>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={theme.colors.soft} border={false} finish="flat" />
    {layout.shadows.map((points, index) => <SolidShadow key={index} kind="contact" points={points} />)}
    {layout.solids.map((solid, index) => {
      if (solid.kind === "crate") return <use key={index} href={`#${crateId}`} x={solid.origin[0]} y={solid.origin[1]} />;
      const label = solid.kind === "wait" ? layout.labels[solid.index] : null;
      const faceText = label && <g>
        <TextLines textLines={label.wait.textLines} x={label.wait.x} y={label.wait.y} anchor="middle" />
        <TextLines textLines={label.queue.textLines} x={label.queue.x} y={label.queue.y} anchor="middle" />
      </g>;
      return <StyleSolid key={index} faces={solid.faces} color={tones[solid.kind]} treatment={paint} labels={faceText ? { left: faceText } : {}} />;
    })}
    {layout.labels.map((label, index) => <g key={index}>
      <TextLines textLines={label.name.textLines} x={label.name.x} y={label.name.y} anchor="middle" textColor={theme.colors.strong} />
      <TextLines textLines={label.time.textLines} x={label.time.x} y={label.time.y} anchor="middle" />
    </g>)}
    <Surface x={layout.panel.x} y={layout.panel.y} width={layout.panel.width} height={layout.panel.height} />
    {layout.panelRows.map((row, index) => <KeyValue key={index} keyValue={row.keyValue} x={row.x} y={row.y} />)}
    {layout.key.map((entry, index) => <g key={index}>
      {entry.glyph && <StyleSolid faces={entry.glyph} color={glyphTones[entry.kind]} treatment={paint} />}
      <TextLines textLines={entry.textLines} x={entry.x} y={entry.y} textColor={theme.colors.muted} />
    </g>)}
  </g>;
}

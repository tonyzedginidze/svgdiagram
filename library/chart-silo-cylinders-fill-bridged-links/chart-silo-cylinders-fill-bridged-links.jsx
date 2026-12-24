import React from "react";
import {
  englishLabels,
  Connector,
  SolidShadow,
  StyleSolid,
  Surface,
  TextLines,
  TYPE_SCALE,
  amountFormatter,
  castShadow,
  contactShadow,
  cylinderFaces,
  diagonalFloorPoint,
  evenCeil,
  isometricProjection,
  measureLines,
  mixHex,
  prismFaces,
  roundCoordinate,
  scopedId,
  styleGeometry,
  styleText,
  useTheme,
  valuePosition,
  wrapLines,
} from "svgdiagram-ai/kit";

// A silo is halfWidth pixels from its axis to its side, its body bodyHeight tall under a conical roof roofHeight tall
// that overhangs the body by roofOverhang and narrows to a vent (ventRadius floor units, ventHeight tall); corrugation
// seams run every bandPitch pixels up the body.
const SILO = Object.freeze({ halfWidth: 40, bodyHeight: 150, roofHeight: 28, roofOverhang: 1.08, ventRadius: 5, ventHeight: 6, bandPitch: 25, footprintSides: 24, frontSteps: 24 });
// The concrete pad under each silo: its reach past the body, its height, and its contact shadow's spread (floor units).
const PAD = Object.freeze({ overhang: 1.24, height: 8, contactSpread: 2 });
// The sight window on each silo's front: half its arc in degrees, its inset from the body's foot and eave, the scale's
// tick shares and their arc in degrees, the level line's width, and how finely its curved edges are sampled.
const WINDOW = Object.freeze({ halfAngle: 24, inset: 14, ticks: [0.25, 0.5, 0.75], tickArc: 9, levelWidth: 1.5, arcSteps: 8 });
// A catwalk: its width (floor units), deck thickness, railing height, most spacing between posts, its landing past the
// end vents (floor units), the least open span between two linked pads, its railings' inset from the deck edge and line width.
const BRIDGE = Object.freeze({ width: 20, thickness: 4, railHeight: 13, postPitch: 20, landing: 10, minSpan: 30, railInset: 1.5, railWidth: 1 });
// Extra distance between unlinked neighbours, and the least gap between two label columns.
const ROW = Object.freeze({ apart: 64, columnGap: 18 });
// Labels under each silo: their widest line, the gap below the pads, and the gap between their parts.
const LABEL = Object.freeze({ maxWidth: 124, gap: 14, lineGap: 2 });
// The key row: its gap below the labels, between entries and between glyph and text; the catwalk glyph's length and the
// window swatch's size.
const KEY = Object.freeze({ gap: 20, entryGap: 28, glyphGap: 8, bridgeLength: 40, swatch: Object.freeze({ width: 12, height: 22, radius: 3 }) });
// Each silo's sight window faces the viewer, who looks from above the +u, +v corner.
const FRONT = 45;
const PROJECTION = Object.freeze({ unitX: 1, unitZ: 1 });

const radians = (degrees) => (degrees * Math.PI) / 180;

function arc(project, [u, v], radius, z, from, to, steps) {
  return Array.from({ length: steps + 1 }, (_, index) => {
    const angle = radians(from + ((to - from) * index) / steps);
    return project([u + radius * Math.cos(angle), v + radius * Math.sin(angle), z]);
  });
}

function circleFootprint([u, v], radius) {
  return Array.from({ length: SILO.footprintSides }, (_, index) => {
    const angle = (index * 2 * Math.PI) / SILO.footprintSides;
    return [u + radius * Math.cos(angle), v + radius * Math.sin(angle)];
  });
}

// A railed catwalk from startAlong to endAlong across the row, its deck standing at z: the deck solid, and the back and
// front railings as posts and two rails.
function catwalk(project, startAlong, endAlong, z) {
  const half = BRIDGE.width / 2;
  const floor = (along, depth) => diagonalFloorPoint([along, depth]);
  const deck = prismFaces(project, [floor(startAlong, -half), floor(endAlong, -half), floor(endAlong, half), floor(startAlong, half)], z, BRIDGE.thickness);
  const walk = z + BRIDGE.thickness;
  const spans = Math.max(1, Math.ceil((endAlong - startAlong) / BRIDGE.postPitch));
  const postAlongs = Array.from({ length: spans + 1 }, (_, index) => startAlong + ((endAlong - startAlong) * index) / spans);
  const railing = (depth) => {
    const at = (along, height) => project([...floor(along, depth), walk + height]);
    return [
      ...postAlongs.map((along) => [at(along, 0), at(along, BRIDGE.railHeight)]),
      ...[BRIDGE.railHeight, BRIDGE.railHeight / 2].map((height) => [at(startAlong, height), at(endAlong, height)]),
    ];
  };
  return { deck, back: railing(-half + BRIDGE.railInset), front: railing(half - BRIDGE.railInset) };
}

const catwalkPoints = (walk) => [...walk.deck.top, ...walk.deck.sides.flatMap((side) => side.points), ...walk.back.flat(), ...walk.front.flat()];

// Which neighbours are linked (gap i joins nodes i and i + 1), and the linked runs, each as its first and last node.
function linkedRuns(nodes, edges) {
  const names = nodes.map((node) => node.name);
  const linked = nodes.slice(1).map((_, gap) => edges.some((edge) => Math.min(names.indexOf(edge.from), names.indexOf(edge.to)) === gap));
  const runs = linked.reduce((list, isLinked, gap) => {
    if (!isLinked) return list;
    const last = list.at(-1);
    if (last && last.end === gap) last.end = gap + 1;
    else list.push({ start: gap, end: gap + 1 });
    return list;
  }, []);
  return { linked, runs };
}

export function layoutSiloBridges({ valueLabel, maximum, prefix, suffix, edgeLabel, nodes, edges }, measureText, options, localize = englishLabels) {
  const geometry = styleGeometry(options), style = styleText(options);
  const format = amountFormatter([maximum, ...nodes.map((node) => node.value)], { prefix, suffix }, localize.language);
  const maxWidth = LABEL.maxWidth * geometry.textScale;
  const columns = nodes.map((node) => ({
    name: wrapLines(node.name, { style: TYPE_SCALE.bodyStrong, maxWidth, wordCap: Infinity, measureText }),
    value: measureLines([format(node.value)], { style: style.title, measureText }),
    description: wrapLines(node.description, { style: TYPE_SCALE.small, maxWidth, wordCap: Infinity, measureText }),
    share: valuePosition(node.value, 0, maximum),
  }));
  const widest = Math.max(...columns.flatMap((column) => [column.name.width, column.value.width, column.description.width]));
  const linkedPitch = evenCeil(Math.max(2 * SILO.halfWidth * PAD.overhang + BRIDGE.minSpan, widest + ROW.columnGap));
  const { linked, runs } = linkedRuns(nodes, edges);
  const alongs = linked.reduce((list, isLinked) => [...list, list.at(-1) + linkedPitch + (isLinked ? 0 : ROW.apart)], [0]);

  const radius = SILO.halfWidth / Math.SQRT2;
  const zBody = PAD.height, zEave = zBody + SILO.bodyHeight, zPeak = zEave + SILO.roofHeight, zVent = zPeak + SILO.ventHeight;
  const zLow = zBody + WINDOW.inset, zHigh = zEave - WINDOW.inset;
  const seams = Array.from({ length: Math.floor((SILO.bodyHeight - 1) / SILO.bandPitch) }, (_, index) => zBody + (index + 1) * SILO.bandPitch);
  const keyTexts = [edgeLabel, localize("{0}, full window = {1}", [valueLabel, format(maximum)])].map((text) => measureLines([text], { style: TYPE_SCALE.small, measureText }));
  const glyphBounds = bounds(catwalkPoints(catwalk(isometricProjection({ x: 0, y: 0, ...PROJECTION }), 0, KEY.bridgeLength, 0)));

  const place = (x, y) => {
    const project = isometricProjection({ x, y, ...PROJECTION });
    const windowBand = (center, from, to) => [
      ...arc(project, center, radius, from, FRONT - WINDOW.halfAngle, FRONT + WINDOW.halfAngle, WINDOW.arcSteps),
      ...arc(project, center, radius, to, FRONT + WINDOW.halfAngle, FRONT - WINDOW.halfAngle, WINDOW.arcSteps),
    ];
    const silos = nodes.map((_, index) => {
      const center = diagonalFloorPoint([alongs[index], 0]), [u, v] = center;
      const share = columns[index].share, level = roundCoordinate(zLow + share * (zHigh - zLow));
      return {
        x: project([u, v, 0])[0],
        shift: alongs[index],
        shadows: {
          cast: castShadow(project, circleFootprint(center, radius), 0, zEave),
          contact: contactShadow(project, circleFootprint(center, radius * PAD.overhang), 0, PAD.contactSpread),
        },
        window: windowBand(center, zLow, zHigh),
        fill: share > 0 ? windowBand(center, zLow, level) : null,
        level: share > 0 ? arc(project, center, radius, level, FRONT - WINDOW.halfAngle, FRONT + WINDOW.halfAngle, WINDOW.arcSteps) : null,
        ticks: WINDOW.ticks.map((tick) => arc(project, center, radius, zLow + tick * (zHigh - zLow), FRONT - WINDOW.halfAngle, FRONT - WINDOW.halfAngle + WINDOW.tickArc, 2)),
      };
    });
    // Every silo is the same solid moved along the row, which runs straight across the page: one prototype at the row's
    // start, shifted by each silo's distance along it.
    const [u, v] = diagonalFloorPoint([0, 0]);
    const prototype = {
      x,
      y,
      pad: cylinderFaces(project, [u, v, 0], radius * PAD.overhang, PAD.height),
      body: cylinderFaces(project, [u, v, zBody], radius, SILO.bodyHeight),
      seams: seams.map((z) => arc(project, [u, v], radius, z, 135, -45, SILO.frontSteps)),
      roof: cylinderFaces(project, [u, v, zEave], radius * SILO.roofOverhang, SILO.roofHeight, SILO.ventRadius),
      vent: cylinderFaces(project, [u, v, zPeak], SILO.ventRadius, SILO.ventHeight),
    };
    const padBottom = Math.max(...prototype.pad.sides[0].points.map(([, pointY]) => pointY));
    const walks = runs.map((run) => catwalk(project, alongs[run.start] - BRIDGE.landing, alongs[run.end] + BRIDGE.landing, zVent));

    const labelTop = roundCoordinate(padBottom + LABEL.gap);
    const labels = columns.map((column, index) => {
      const valueY = labelTop + column.name.height + LABEL.lineGap;
      const descriptionY = valueY + column.value.height + LABEL.lineGap;
      return { ...column, x: silos[index].x, nameY: labelTop, valueY, descriptionY, bottom: descriptionY + column.description.height };
    });

    const keyY = Math.max(...labels.map((label) => label.bottom)) + KEY.gap;
    const glyphWidth = glyphBounds.maxX - glyphBounds.minX, glyphHeight = glyphBounds.maxY - glyphBounds.minY;
    const rowHeight = Math.max(glyphHeight, KEY.swatch.height, ...keyTexts.map((text) => text.height));
    const rowWidth = glyphWidth + KEY.glyphGap + keyTexts[0].width + KEY.entryGap + KEY.swatch.width + KEY.glyphGap + keyTexts[1].width;
    const keyX = roundCoordinate((silos[0].x + silos.at(-1).x - rowWidth) / 2);
    const glyph = catwalk(isometricProjection({ x: keyX - glyphBounds.minX, y: roundCoordinate(keyY + (rowHeight - glyphHeight) / 2 - glyphBounds.minY), ...PROJECTION }), 0, KEY.bridgeLength, 0);
    const swatchX = keyX + glyphWidth + KEY.glyphGap + keyTexts[0].width + KEY.entryGap;
    const swatchY = roundCoordinate(keyY + (rowHeight - KEY.swatch.height) / 2);
    const key = {
      glyph,
      bridgeText: { textLines: keyTexts[0], x: keyX + glyphWidth + KEY.glyphGap, y: roundCoordinate(keyY + (rowHeight - keyTexts[0].height) / 2) },
      swatch: { x: swatchX, y: swatchY, ...KEY.swatch },
      scaleText: { textLines: keyTexts[1], x: swatchX + KEY.swatch.width + KEY.glyphGap, y: roundCoordinate(keyY + (rowHeight - keyTexts[1].height) / 2) },
      bottom: keyY + rowHeight,
      right: keyX + rowWidth,
      left: keyX,
    };
    return { prototype, silos, walks, labels, key };
  };

  const draft = place(0, 0);
  const points = [
    ...[draft.silos[0], draft.silos.at(-1)].flatMap((silo) => [draft.prototype.pad.sides[0].points, draft.prototype.roof.sides[0].points, draft.prototype.vent.top].flat().map(([x, y]) => [x + silo.shift, y])),
    ...draft.silos.flatMap((silo) => [...silo.shadows.cast, ...silo.shadows.contact]),
    ...draft.walks.flatMap(catwalkPoints),
    ...draft.labels.flatMap((label) => [label.name, label.value, label.description].map((text) => [label.x - text.width / 2, label.bottom]).concat([[label.x + Math.max(label.name.width, label.value.width, label.description.width) / 2, label.nameY], [label.x - Math.max(label.name.width, label.value.width, label.description.width) / 2, label.nameY]])),
    [draft.key.left, draft.key.bottom], [draft.key.right, draft.key.bottom],
  ];
  const box = bounds(points), pad = geometry.padding;
  return {
    width: evenCeil(box.maxX - box.minX + pad * 2),
    height: evenCeil(box.maxY - box.minY + pad * 2),
    ...place(roundCoordinate(pad - box.minX), roundCoordinate(pad - box.minY)),
  };
}

function bounds(points) {
  return {
    minX: Math.min(...points.map(([x]) => x)), minY: Math.min(...points.map(([, y]) => y)),
    maxX: Math.max(...points.map(([x]) => x)), maxY: Math.max(...points.map(([, y]) => y)),
  };
}

const pointList = (points) => points.map((point) => point.join(",")).join(" ");

function Railing({ lines }) {
  const { colors } = useTheme();
  return <g>{lines.map(([[x1, y1], [x2, y2]], index) => <Connector key={index} x1={x1} y1={y1} x2={x2} y2={y2} color={colors.muted} lineWidth={BRIDGE.railWidth} cap="round" />)}</g>;
}

function Catwalk({ walk, color, treatment }) {
  return <g>
    <Railing lines={walk.back} />
    <StyleSolid faces={walk.deck} color={color} treatment={treatment} />
    <Railing lines={walk.front} />
  </g>;
}

// The parts every silo shares, drawn once and placed per silo: its pad and corrugated body, then its roof and vent.
function SiloPrototypes({ prototype, ids, tones, treatment }) {
  const { colors } = useTheme();
  return <defs>
    <g id={ids.base}>
      <StyleSolid faces={prototype.pad} color={tones.pad} treatment={treatment} />
      <StyleSolid faces={prototype.body} color={tones.body} treatment={treatment} />
      {prototype.seams.map((seam, index) => <polyline key={index} points={pointList(seam)} fill="none" stroke={colors.rule} strokeWidth={1} />)}
    </g>
    <g id={ids.cap}>
      <StyleSolid faces={prototype.roof} color={tones.roof} treatment={treatment} />
      <StyleSolid faces={prototype.vent} color={tones.vent} treatment={treatment} />
    </g>
  </defs>;
}

function SiloWindow({ silo, tones }) {
  const { colors } = useTheme();
  return <g>
    <polygon points={pointList(silo.window)} fill={tones.window} stroke={colors.rule} strokeWidth={1} strokeLinejoin="round" />
    {silo.fill && <polygon points={pointList(silo.fill)} fill={tones.grain} />}
    {silo.ticks.map((tick, index) => <polyline key={index} points={pointList(tick)} fill="none" stroke={colors.muted} strokeWidth={1} />)}
    {silo.level && <polyline points={pointList(silo.level)} fill="none" stroke={tones.accent} strokeWidth={WINDOW.levelWidth} strokeLinecap="round" />}
  </g>;
}

export function SiloBridgesBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const accent = options.accent ?? colors.accent;
  const tones = {
    accent,
    pad: colors.edge,
    body: mixHex(colors.rule, colors.surface, 0.4),
    roof: mixHex(colors.rule, colors.surface, 0.15),
    vent: colors.rule,
    window: colors.surface,
    grain: mixHex(accent, colors.surface, 0.4),
  };
  const treatment = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const { key } = layout;
  const ids = Object.fromEntries(["base", "cap"].map((part) => [part, scopedId(`silo-${part}`, [layout.prototype.x, layout.prototype.y, tones.pad, tones.body, tones.roof, tones.vent])]));
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" />
    {layout.silos.map((silo, index) => <SolidShadow key={index} kind="cast" points={silo.shadows.cast} />)}
    {layout.silos.map((silo, index) => <SolidShadow key={index} kind="contact" points={silo.shadows.contact} />)}
    <SiloPrototypes prototype={layout.prototype} ids={ids} tones={tones} treatment={treatment} />
    {layout.silos.map((silo, index) => <g key={index}>
      <use href={`#${ids.base}`} x={silo.shift} y={0} />
      <SiloWindow silo={silo} tones={tones} />
      <use href={`#${ids.cap}`} x={silo.shift} y={0} />
    </g>)}
    {layout.walks.map((walk, index) => <Catwalk key={index} walk={walk} color={accent} treatment={treatment} />)}
    {layout.labels.map((label, index) => <g key={index}>
      <TextLines textLines={label.name} x={label.x} y={label.nameY} anchor="middle" textColor={colors.strong} />
      <TextLines textLines={label.value} x={label.x} y={label.valueY} anchor="middle" textColor={colors.strong} />
      <TextLines textLines={label.description} x={label.x} y={label.descriptionY} anchor="middle" textColor={colors.muted} />
    </g>)}
    <Catwalk walk={key.glyph} color={accent} treatment={treatment} />
    <TextLines {...key.bridgeText} />
    <rect x={key.swatch.x} y={key.swatch.y} width={key.swatch.width} height={key.swatch.height} rx={key.swatch.radius} fill={tones.window} stroke={colors.rule} strokeWidth={1} />
    <rect x={key.swatch.x + 0.5} y={key.swatch.y + key.swatch.height / 2} width={key.swatch.width - 1} height={key.swatch.height / 2 - 0.5} rx={key.swatch.radius - 0.5} fill={tones.grain} />
    <Connector x1={key.swatch.x + 1} y1={key.swatch.y + key.swatch.height / 2} x2={key.swatch.x + key.swatch.width - 1} y2={key.swatch.y + key.swatch.height / 2} color={accent} lineWidth={WINDOW.levelWidth} />
    <TextLines {...key.scaleText} />
  </g>;
}

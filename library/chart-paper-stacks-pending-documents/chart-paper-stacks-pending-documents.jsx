import React from "react";
import {
  englishLabels,
  Connector, Pill, STATUS_TONES, SolidShadow, StableIcon, StyleSolid, TYPE_SCALE, TextLines, accentShade, accentTint, amountFormatter, boxFaces, castShadow,
  contactShadow, evenCeil, extrusionFaces, measureLines, measurePill, mixHex, prismFaceFills, roundCoordinate, scopedId, seededRandom, shadowFootprint,
  styleGeometry, styleText, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// The desk is seen from its front, above: depth (v, toward the viewer) squashes by squash and each unit of depth toward
// the back moves shear px right, so the desk's front edge runs straight across the page and its right end shows.
const VIEW = Object.freeze({ squash: 0.5, shear: 0.3 });
// A paper bundle: its sheet size in floor units, its thickness in px per full bundle, the sheet edges drawn on its
// sides, its band's width and position from the sheet centre, and how far the band's accent is mixed toward the card.
const PAPER = Object.freeze({ width: 66, depth: 46, bundle: 10, sheets: 3, sheetLine: 0.75, band: 7, bandAt: 14, bandTint: 0.62 });
// Each bundle turns by one of these angles (degrees) and drifts from the one below by up to step floor units, never past
// reach, so a stack leans like a hand-made pile; turns and drift never change a bundle's height.
const JITTER = Object.freeze({ angles: [-5, -2.5, 0, 2.5, 5], step: 1.6, reach: 3, seed: 7919 });
// Stacks stand gap floor units apart; a stack's contact shadow spreads contact units past its footprint.
const STACK = Object.freeze({ gap: 22, contact: 2 });
// The desk keeps pad units beside the outer stacks, back units behind the longest shadow and front units in front of the
// stacks; its front edge holds each stack's name, wrapped at name px, padY px from top and bottom.
const DESK = Object.freeze({ pad: 22, back: 10, front: 20, name: 112, padY: 9, contact: 3 });
// A count note: its height, side padding, how far its lower edge overlaps the stack's front face, its tilt range in
// degrees, its curled corner, and the warning icon's size and gap.
const NOTE = Object.freeze({ height: 24, padX: 8, overlap: 9, tilt: 4, curl: 5, icon: 13, iconGap: 3, minWidth: 32 });
// The limit line's dash style and width, and the gap from its right end to its label.
const LIMIT = Object.freeze({ dash: "dashed", width: 1.5, labelGap: 8 });
// The key row stands rowGap px above the tallest note: each swatch note is swatch px, chipGap px before its text,
// itemGap px between entries.
const KEY = Object.freeze({ rowGap: 20, swatch: [18, 13], chipGap: 7, itemGap: 20, label: 140 });

const viewAt = (x, y) => ([u, v, z]) => [roundCoordinate(x + u - v * VIEW.shear), roundCoordinate(y + v * VIEW.squash - z)];
const PROTOTYPE_VIEW = viewAt(0, 0);
const turn = ([x, y], degrees) => {
  const angle = (degrees * Math.PI) / 180;
  return [x * Math.cos(angle) - y * Math.sin(angle), x * Math.sin(angle) + y * Math.cos(angle)];
};
const W2 = PAPER.width / 2, D2 = PAPER.depth / 2;
const local = (degrees, [x, y], z) => {
  const [u, v] = turn([x, y], degrees);
  return [u, v, z];
};
// Half the floor reach of a turned, drifted sheet: the square every bundle of a stack stays inside.
const HALF = Math.ceil(Math.max(...JITTER.angles.map((degrees) => [[W2, D2], [W2, -D2]].map((corner) => Math.abs(turn(corner, degrees)[0]))).flat()) + JITTER.reach);
const HALF_DEPTH = Math.ceil(Math.max(...JITTER.angles.map((degrees) => [[W2, D2], [-W2, D2]].map((corner) => Math.abs(turn(corner, degrees)[1]))).flat()) + JITTER.reach);

// One bundle at the floor origin: the sheet block's faces, the sheet edges along its front and right sides, and, for a
// full bundle, the band across its top and down its front.
function bundleShape(project, degrees, thickness, banded) {
  const ring = [[-W2, -D2], [W2, -D2], [W2, D2], [-W2, D2]].map((corner) => turn(corner, degrees));
  const at = (point, z) => project(local(degrees, point, z));
  const sheets = banded ? PAPER.sheets : Math.round((PAPER.sheets * thickness) / PAPER.bundle);
  const bx = PAPER.bandAt, bw = PAPER.band / 2;
  return {
    faces: extrusionFaces(project, [ring], 0, thickness),
    sheetEdges: Array.from({ length: sheets }, (_, index) => {
      const z = (thickness * (index + 1)) / (sheets + 1);
      return [at([-W2, D2], z), at([W2, D2], z), at([W2, -D2], z)];
    }),
    band: banded ? {
      top: [[bx - bw, -D2], [bx + bw, -D2], [bx + bw, D2], [bx - bw, D2]].map((point) => at(point, thickness)),
      front: [at([bx - bw, D2], 0), at([bx + bw, D2], 0), at([bx + bw, D2], thickness), at([bx - bw, D2], thickness)],
    } : null,
  };
}

const shapePoints = (shape) => [shape.faces.top, ...shape.faces.sides.map((side) => side.points)].flat();
const PROTOTYPES = Object.freeze(JITTER.angles.map((degrees) => bundleShape(PROTOTYPE_VIEW, degrees, PAPER.bundle, true)));

// The bundles of one stack, bottom first: full bundles of unitValue items, then a loose bundle for the remainder, each
// turned and drifted by the stack's own seeded sequence.
function stackBundles(index, value, unitValue) {
  const random = seededRandom(JITTER.seed + index), full = Math.floor(value / unitValue), rest = value % unitValue;
  const clamp = (amount) => Math.max(-JITTER.reach, Math.min(JITTER.reach, amount));
  let du = 0, dv = 0;
  return Array.from({ length: full + (rest ? 1 : 0) }, (_, level) => {
    du = clamp(du + (random() * 2 - 1) * JITTER.step);
    dv = clamp(dv + (random() * 2 - 1) * JITTER.step);
    const variant = Math.floor(random() * JITTER.angles.length);
    return { variant, degrees: JITTER.angles[variant], du, dv, z: level * PAPER.bundle, thickness: level < full ? PAPER.bundle : (rest / unitValue) * PAPER.bundle, banded: level < full };
  });
}

export function layoutPaperStacks({ unit, unitValue, referenceLine, bars }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const format = amountFormatter([unitValue, referenceLine.value, ...bars.map((bar) => bar.value)], undefined, localize.language);
  const iconRun = NOTE.icon + NOTE.iconGap;

  const items = bars.map((bar, index) => {
    const over = bar.value > referenceLine.value;
    const count = measureLines([format(bar.value)], { style: TYPE_SCALE.bodyStrong, measureText });
    const noteWidth = evenCeil(Math.max(NOTE.minWidth, 2 * NOTE.padX + count.width + (over ? iconRun : 0)));
    const name = wrapLines(bar.label, { style: style.title, maxWidth: DESK.name, wordCap: Infinity, measureText });
    const height = (bar.value / unitValue) * PAPER.bundle;
    const random = seededRandom(JITTER.seed * 3 + index);
    return { index, bar, over, count, noteWidth, name, height, tilt: (random() * 2 - 1) * NOTE.tilt, bundles: stackBundles(index, bar.value, unitValue) };
  });

  const apronHeight = evenCeil(Math.max(...items.map((item) => item.name.height)) + 2 * DESK.padY);
  const tallest = Math.max(...items.map((item) => item.height));
  const square = [[-HALF, -HALF_DEPTH], [HALF, -HALF_DEPTH], [HALF, HALF_DEPTH], [-HALF, HALF_DEPTH]];
  const shadowBack = -Math.min(...shadowFootprint(PROTOTYPE_VIEW, square, tallest).map(([, v]) => v));
  const stackV = DESK.back + shadowBack;
  const depth = evenCeil(stackV + HALF_DEPTH + STACK.contact + DESK.front);

  let cursor = DESK.pad;
  const stacks = items.map((item) => {
    const width = Math.max(2 * HALF, item.name.width, item.noteWidth);
    const u = cursor + width / 2;
    cursor += width + STACK.gap;
    return { ...item, u };
  });
  const deskWidth = evenCeil(cursor - STACK.gap + DESK.pad);
  const limitZ = (referenceLine.value / unitValue) * PAPER.bundle;
  const limitPill = measurePill(`${referenceLine.label} · ${format(referenceLine.value)}`, { size: "sm", measureText });

  const build = (project) => {
    const desk = boxFaces(project, [0, 0, -apronHeight], [deskWidth, depth, apronHeight]);
    const deskShadow = contactShadow(project, [[0, 0], [deskWidth, 0], [deskWidth, depth], [0, depth]], -apronHeight, DESK.contact);
    const placed = stacks.map((stack) => {
      const footprint = square.map(([u, v]) => [stack.u + u, stackV + v]);
      const bundles = stack.bundles.map((bundle) => {
        const origin = [stack.u + bundle.du, stackV + bundle.dv];
        const at = project([...origin, bundle.z]);
        const loose = bundle.banded ? null : bundleShape(([u, v, z]) => project([origin[0] + u, origin[1] + v, bundle.z + z]), bundle.degrees, bundle.thickness, false);
        return { ...bundle, at, loose };
      });
      const top = stack.bundles.at(-1);
      const [frontX, frontY] = project([stack.u + top.du + turn([0, D2], top.degrees)[0], stackV + top.dv + turn([0, D2], top.degrees)[1], stack.height]);
      const overlap = Math.min(NOTE.overlap, stack.height);
      const note = { x: roundCoordinate(frontX - stack.noteWidth / 2), y: roundCoordinate(frontY - NOTE.height + overlap), width: stack.noteWidth, height: NOTE.height };
      const [nameX, nameY] = project([stack.u, depth, 0]);
      return {
        ...stack, bundles, note,
        nameAt: { x: nameX, y: roundCoordinate(nameY + (apronHeight - stack.name.height) / 2) },
        cast: castShadow(project, footprint, 0, stack.height),
        contact: contactShadow(project, footprint, 0, STACK.contact),
      };
    });
    const limitFrom = project([0, stackV, limitZ]), limitTo = project([deskWidth, stackV, limitZ]);
    const limit = { from: limitFrom, to: limitTo, pill: { x: limitTo[0] + LIMIT.labelGap, y: roundCoordinate(limitTo[1] - limitPill.height / 2) } };
    return { desk, deskShadow, stacks: placed, limit };
  };

  const draft = build(PROTOTYPE_VIEW);
  const points = [
    draft.desk.top, draft.desk.left, draft.desk.right, draft.deskShadow,
    ...draft.stacks.flatMap((stack) => stack.bundles.map((bundle) => (bundle.loose ? shapePoints(bundle.loose) : shapePoints(PROTOTYPES[bundle.variant]).map(([x, y]) => [x + bundle.at[0], y + bundle.at[1]])))),
    ...draft.stacks.map((stack) => [[stack.note.x, stack.note.y], [stack.note.x + stack.note.width, stack.note.y + stack.note.height]]),
    [[draft.limit.pill.x + limitPill.width, draft.limit.pill.y], [draft.limit.pill.x, draft.limit.pill.y + limitPill.height]],
  ].flat();
  // A tilted note swings its corners this far past its upright box.
  const tiltReach = Math.ceil((Math.max(...stacks.map((stack) => stack.noteWidth)) / 2) * Math.sin((NOTE.tilt * Math.PI) / 180)) + 1;
  const minX = Math.min(...points.map(([x]) => x)) - tiltReach, maxX = Math.max(...points.map(([x]) => x)) + tiltReach;
  const minY = Math.min(...points.map(([, y]) => y)) - tiltReach, maxY = Math.max(...points.map(([, y]) => y));

  const [swatchW, swatchH] = KEY.swatch;
  const entries = [referenceLine.belowLabel, referenceLine.aboveLabel].map((label) => wrapLines(label, { style: TYPE_SCALE.small, maxWidth: KEY.label, wordCap: Infinity, measureText }));
  const unitText = measureLines([localize("1 bundle = {0} {1}", [format(unitValue), unit])], { style: TYPE_SCALE.smallStrong, measureText });
  const keyHeight = Math.max(swatchH, unitText.height, ...entries.map((entry) => entry.height));
  const keyMiddle = padding + keyHeight / 2;
  let keyX = padding;
  const keyEntries = entries.map((text, index) => {
    const entry = { over: index === 1, swatch: { x: keyX, y: roundCoordinate(keyMiddle - swatchH / 2), width: swatchW, height: swatchH }, text, x: keyX + swatchW + KEY.chipGap, y: roundCoordinate(keyMiddle - text.height / 2) };
    keyX = entry.x + text.width + KEY.itemGap;
    return entry;
  });
  const keyUnit = { text: unitText, x: keyX, y: roundCoordinate(keyMiddle - unitText.height / 2) };

  const originX = padding - minX, originY = padding + keyHeight + KEY.rowGap - minY;
  const placed = build(viewAt(originX, originY));
  return {
    width: evenCeil(Math.max(originX + maxX, keyX + unitText.width) + padding), height: evenCeil(originY + maxY + padding),
    ...placed, limitPill, key: { entries: keyEntries, unit: keyUnit },
  };
}

const pointList = (points) => points.map((point) => point.join(",")).join(" ");

function BundleShape({ shape, paper, band, treatment }) {
  const theme = useTheme(), bandFills = prismFaceFills(band, theme), edge = mixHex(paper, theme.colors.muted, 0.4);
  return <g>
    <StyleSolid faces={shape.faces} color={paper} treatment={treatment} />
    {shape.sheetEdges.map((points, index) => <polyline key={index} points={pointList(points)} fill="none" stroke={edge} strokeWidth={PAPER.sheetLine} strokeLinejoin="round" />)}
    {shape.band && <g>
      <polygon points={pointList(shape.band.top)} fill={bandFills.top} />
      <polygon points={pointList(shape.band.front)} fill={bandFills.left} />
    </g>}
  </g>;
}

// A sticky note with its lower right corner curled up, turned by tilt about its centre.
function CountNote({ note, tilt, color, children }) {
  const theme = useTheme(), { x, y, width, height } = note, curl = NOTE.curl;
  const cx = roundCoordinate(x + width / 2), cy = roundCoordinate(y + height / 2);
  return <g transform={`rotate(${roundCoordinate(tilt)} ${cx} ${cy})`}>
    <polygon points={pointList([[x, y], [x + width, y], [x + width, y + height - curl], [x + width - curl, y + height], [x, y + height]])} fill={accentTint(color, theme)} />
    <polygon points={pointList([[x + width, y + height - curl], [x + width - curl, y + height - curl], [x + width - curl, y + height]])} fill={mixHex(accentTint(color, theme), color, 0.3)} />
    {children}
  </g>;
}

export function PaperStacksBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const accent = options.accent ?? colors.accent, warning = STATUS_TONES.negative;
  const paper = mixHex(colors.surface, colors.edge, 0.3), desk = mixHex(colors.muted, colors.surface, 0.55);
  const treatment = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const band = mixHex(accent, colors.surface, PAPER.bandTint);
  const bundleId = (variant) => scopedId("paper-bundle", [paper, band, JITTER.angles[variant], PAPER.width, PAPER.depth, PAPER.bundle]);
  const noteColor = (over) => (over ? warning : accent);
  return <g>
    <defs>
      {PROTOTYPES.map((shape, variant) => <g key={variant} id={bundleId(variant)}><BundleShape shape={shape} paper={paper} band={band} treatment={treatment} /></g>)}
    </defs>
    <SolidShadow kind="contact" points={layout.deskShadow} />
    <StyleSolid faces={layout.desk} color={desk} treatment={treatment} labels={{
      left: <g>{layout.stacks.map((stack) => <TextLines key={stack.index} textLines={stack.name} x={stack.nameAt.x} y={stack.nameAt.y} anchor="middle" textColor={colors.strong} />)}</g>,
    }} />
    {layout.stacks.map((stack) => <SolidShadow key={`c${stack.index}`} kind="cast" points={stack.cast} />)}
    {layout.stacks.map((stack) => <SolidShadow key={`k${stack.index}`} kind="contact" points={stack.contact} />)}
    <Connector x1={layout.limit.from[0]} y1={layout.limit.from[1]} x2={layout.limit.to[0]} y2={layout.limit.to[1]} lineWidth={LIMIT.width} dash={LIMIT.dash} color={warning} />
    {layout.stacks.map((stack) => <g key={stack.index}>
      {stack.bundles.map((bundle, level) => (bundle.loose
        ? <BundleShape key={level} shape={bundle.loose} paper={paper} band={band} treatment={treatment} />
        : <use key={level} href={`#${bundleId(bundle.variant)}`} x={bundle.at[0]} y={bundle.at[1]} />))}
    </g>)}
    {layout.stacks.map((stack) => {
      const ink = accentShade(noteColor(stack.over), theme), textX = stack.note.x + stack.note.width / 2 + (stack.over ? (NOTE.icon + NOTE.iconGap) / 2 : 0);
      return <CountNote key={stack.index} note={stack.note} tilt={stack.tilt} color={noteColor(stack.over)}>
        {stack.over && <StableIcon icon="tabler:alert-triangle" x={roundCoordinate(textX - stack.count.width / 2 - NOTE.iconGap - NOTE.icon)} y={roundCoordinate(stack.note.y + (NOTE.height - NOTE.icon) / 2)} size={NOTE.icon} color={ink} />}
        <TextLines textLines={stack.count} x={roundCoordinate(textX)} y={roundCoordinate(stack.note.y + (NOTE.height - stack.count.height) / 2)} anchor="middle" textColor={ink} />
      </CountNote>;
    })}
    <Pill pill={layout.limitPill} x={layout.limit.pill.x} y={layout.limit.pill.y} color={warning} />
    {layout.key.entries.map((entry, index) => <g key={index}>
      <CountNote note={entry.swatch} tilt={0} color={noteColor(entry.over)} />
      <TextLines textLines={entry.text} x={entry.x} y={entry.y} textColor={colors.body} />
    </g>)}
    <TextLines textLines={layout.key.unit.text} x={layout.key.unit.x} y={layout.key.unit.y} textColor={colors.strong} />
  </g>;
}

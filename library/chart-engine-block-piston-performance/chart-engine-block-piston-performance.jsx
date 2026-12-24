import React from "react";
import {
  englishLabels,
  Connector,
  STATUS_TONES,
  SolidShadow,
  StyleShape,
  StyleSolid,
  Surface,
  TYPE_SCALE,
  TextLines,
  accentShade,
  amountFormatter,
  contactShadow,
  cylinderFaces,
  diagonalFloorPoint,
  evenCeil,
  extrusionFaces,
  isometricProjection,
  measureLines,
  mixHex,
  prismFaceFills,
  prismFaces,
  roundCoordinate,
  scopedId,
  spreadLabels,
  styleGeometry,
  styleText,
  unionParts,
  useTheme,
  valuePosition,
  wrapLines,
} from "svgdiagram-ai/kit";

// The crown's travel up the bore: STROKE.height pixels from 0% to STROKE.maximum % of target.
export const STROKE = Object.freeze({ height: 150, maximum: 120 });
// A bore is halfWidth pixels from its axis to its wall; webs between bores are at least web wide and end walls at least
// endWall wide; the block runs back pixels behind each bore's deepest point. The block is cut on the plane through every
// bore's axis, so its front is a section and the back half of each bore shows, sampled in arcSteps.
const BORE = Object.freeze({ halfWidth: 30, web: 16, endWall: 20, back: 18, arcSteps: 24 });
// Heights: the oil pan floor, the cylinder head and the combustion chamber recessed into it, the least gap between a
// bottomed-out big end and the floor, and the spread of the block's contact shadow (floor units).
const BLOCK = Object.freeze({ floor: 12, head: 28, chamber: 14, clearance: 8, shadowSpread: 3 });
// A piston: its gap to the bore wall, its skirt height, and its ring grooves' depths below the crown.
const PISTON = Object.freeze({ clearance: 2, skirt: 36, rings: [5, 9, 13] });
// A connecting rod: its pin's height up the skirt as a share of it, its length from pin to big end, its thickness, its
// small-end radius, the shank's half widths at top and bottom, the big end's radius and its bore, and circle sampling.
const ROD = Object.freeze({ pinShare: 0.45, length: 58, depth: 12, smallEnd: 7, shank: Object.freeze([4, 7]), bigEnd: 11, bigEndBore: 4.5, sides: 24 });
// A spark plug standing on the head depth pixels behind the cut: hex nut, ceramic insulator and terminal as [half width, height].
const PLUG = Object.freeze({ depth: 13, hex: Object.freeze([8, 7]), insulator: Object.freeze([5, 16]), terminal: Object.freeze([3, 5]) });
// Head bolts: their distance in from the head's back edge, and the hex head as [half width, height].
const BOLT = Object.freeze({ inset: 12, hex: Object.freeze([5.5, 4]) });
// The spark under each firing plug: the star's vertical and horizontal reach, its waist, and the electrode stub above it.
const SPARK = Object.freeze({ tall: 5.5, wide: 4, waist: 1.6, electrode: 3, electrodeWidth: 2 });
// Etched lines: their width, the dash of the misfire line, and the tick length at the scale's ends.
const ETCH = Object.freeze({ width: 1.5, dash: "5 3", tick: 8 });
// Scale labels left of the block: the gap to it, the least gap between stacked labels, and the leader's gap to its label.
const SCALE = Object.freeze({ gap: 16, stack: 3, leaderGap: 4 });
// Labels under each bore: widest line, gap below the block, gap between their parts, least gap between columns.
const LABEL = Object.freeze({ maxWidth: 92, gap: 14, lineGap: 2, columnGap: 12 });
// The key row: its gap below the labels, between entries, between glyph and text; the key piston as [half width, height].
const KEY = Object.freeze({ gap: 18, entryGap: 22, glyphGap: 7, piston: Object.freeze([7, 10]) });
const PROJECTION = Object.freeze({ unitX: 1, unitZ: 1 });

const radians = (degrees) => (degrees * Math.PI) / 180;
const uv = (a, d) => diagonalFloorPoint([a, d]);

function bounds(points) {
  return {
    minX: Math.min(...points.map(([x]) => x)), minY: Math.min(...points.map(([, y]) => y)),
    maxX: Math.max(...points.map(([x]) => x)), maxY: Math.max(...points.map(([, y]) => y)),
  };
}

// A regular hexagon on the floor around [a, d] with its front edge straight across, as [u, v] points.
const hexagon = (a, d, half) => Array.from({ length: 6 }, (_, index) => uv(a + half * Math.cos(radians(index * 60)), d + half * Math.sin(radians(index * 60))));
const circle = ([cx, cy], radius, sides) => Array.from({ length: sides }, (_, index) => [cx + radius * Math.cos((index * 2 * Math.PI) / sides), cy + radius * Math.sin((index * 2 * Math.PI) / sides)]);
// A cylinder of the given page half width standing at z on [a, d].
const cylinder = (project, a, d, z, [half, height]) => cylinderFaces(project, [...uv(a, d), z], half / Math.SQRT2, height);

// A four-pointed spark centred on [x, y]: tall tips up and down, wide tips to the sides, waist between them.
function sparkStar([x, y]) {
  return Array.from({ length: 8 }, (_, index) => {
    const angle = radians(index * 45), reach = index % 2 ? SPARK.waist : index % 4 ? SPARK.wide : SPARK.tall;
    return [roundCoordinate(x + Math.sin(angle) * reach), roundCoordinate(y - Math.cos(angle) * reach)];
  });
}

// The rod's outline in its own plane ([a, z]): small end, tapered shank and big end as one ring, and the big end's bore.
function rodRings(a, pin) {
  const bigEnd = pin - ROD.length;
  const [top, bottom] = ROD.shank;
  const outline = unionParts([
    circle([a, pin], ROD.smallEnd, ROD.sides),
    [[a - top, pin], [a + top, pin], [a + bottom, bigEnd], [a - bottom, bigEnd]],
    circle([a, bigEnd], ROD.bigEnd, ROD.sides),
  ]);
  return [outline[0][0], circle([a, bigEnd], ROD.bigEndBore, ROD.sides)];
}

export function layoutEngineBlock({ valueLabel, targetLabel, referenceLine, bars }, measureText, options, localize = englishLabels) {
  const geometry = styleGeometry(options), style = styleText(options);
  const format = amountFormatter([0, 100, STROKE.maximum, referenceLine.value, ...bars.map((bar) => bar.value)], { suffix: "%" }, localize.language);
  const maxWidth = LABEL.maxWidth * geometry.textScale;
  const columns = bars.map((bar) => ({
    name: wrapLines(bar.label, { style: TYPE_SCALE.bodyStrong, maxWidth, wordCap: Infinity, measureText }),
    value: measureLines([format(bar.value)], { style: style.title, measureText }),
    description: wrapLines(bar.description, { style: TYPE_SCALE.small, maxWidth, wordCap: Infinity, measureText }),
    misfire: bar.value <= referenceLine.value,
  }));
  const widest = Math.max(...columns.flatMap((column) => [column.name.width, column.value.width, column.description.width]));
  const rho = BORE.halfWidth;
  const pitch = evenCeil(Math.max(2 * rho + BORE.web, widest + LABEL.columnGap));
  const endWall = Math.max(BORE.endWall, (pitch - 2 * rho) / 2);
  const centers = bars.map((_, index) => index * pitch);
  const aLeft = -rho - endWall, aRight = centers.at(-1) + rho + endWall, back = -(rho + BORE.back);

  const zCrank = evenCeil(BLOCK.floor + BLOCK.clearance + ROD.bigEnd + ROD.length - PISTON.skirt * ROD.pinShare);
  const zZero = zCrank + PISTON.skirt, zDeck = zZero + STROKE.height, zChamber = zDeck + BLOCK.chamber, zHead = zDeck + BLOCK.head;
  const zAt = (percent) => roundCoordinate(zZero + valuePosition(percent, 0, STROKE.maximum) * STROKE.height);

  const scaleTexts = [
    { percent: STROKE.maximum, text: measureLines([format(STROKE.maximum)], { style: TYPE_SCALE.small, measureText }), tone: "muted", tick: true },
    { percent: 100, text: measureLines([`${targetLabel} ${format(100)}`], { style: TYPE_SCALE.smallStrong, measureText }), tone: "strong" },
    { percent: referenceLine.value, text: measureLines([`${referenceLine.label} ${format(referenceLine.value)}`], { style: TYPE_SCALE.small, measureText }), tone: "body" },
    { percent: 0, text: measureLines([format(0)], { style: TYPE_SCALE.small, measureText }), tone: "muted", tick: true },
  ];
  const scaleWidth = Math.max(...scaleTexts.map((entry) => entry.text.width));
  const keyTexts = {
    value: measureLines([valueLabel], { style: TYPE_SCALE.smallStrong, measureText }),
    above: measureLines([referenceLine.aboveLabel], { style: TYPE_SCALE.small, measureText }),
    below: measureLines([referenceLine.belowLabel], { style: TYPE_SCALE.small, measureText }),
  };

  const place = (x, y) => {
    const project = isometricProjection({ x, y, ...PROJECTION });
    const at = ([a, d, z]) => project([...uv(a, d), z]);
    const front = (a, z) => at([a, 0, z]);
    const backArc = (a, z) => Array.from({ length: BORE.arcSteps + 1 }, (_, step) => {
      const angle = Math.PI * (1 - step / BORE.arcSteps);
      return at([a + rho * Math.cos(angle), -rho * Math.sin(angle), z]);
    });
    const frontArc = (a, radius, z) => Array.from({ length: BORE.arcSteps + 1 }, (_, step) => {
      const angle = radians(135 - (180 * step) / BORE.arcSteps), [u, v] = uv(a, 0);
      return project([u + radius * Math.cos(angle), v + radius * Math.sin(angle), z]);
    });
    const rodView = ([a, z, d]) => at([a, d, z]);
    const left = front(aLeft, 0)[0];

    const comb = centers.flatMap((a, index) => [
      [a - rho, index ? zCrank : BLOCK.floor], [a - rho, zChamber], [a + rho, zChamber], [a + rho, index < centers.length - 1 ? zCrank : BLOCK.floor],
    ]).map(([a, z]) => front(a, z));
    const block = {
      section: { outer: [[aLeft, 0], [aRight, 0], [aRight, zHead], [aLeft, zHead]].map(([a, z]) => front(a, z)), hole: comb },
      headTop: [[aLeft, back], [aRight, back], [aRight, 0], [aLeft, 0]].map(([a, d]) => at([a, d, zHead])),
      crankBack: [[centers[0] - rho, BLOCK.floor], [centers.at(-1) + rho, BLOCK.floor], [centers.at(-1) + rho, zCrank], [centers[0] - rho, zCrank]].map(([a, z]) => at([a, back, z])),
      crankFloor: [[centers[0] - rho, back], [centers.at(-1) + rho, back], [centers.at(-1) + rho, 0], [centers[0] - rho, 0]].map(([a, d]) => at([a, d, BLOCK.floor])),
      shadow: contactShadow(project, [[aLeft, back], [aRight, back], [aRight, 0], [aLeft, 0]].map(([a, d]) => uv(a, d)), 0, BLOCK.shadowSpread),
      gasket: [[aLeft, centers[0] - rho], ...centers.slice(1).map((a, index) => [centers[index] + rho, a - rho]), [centers.at(-1) + rho, aRight]].map(([from, to]) => [front(from, zDeck), front(to, zDeck)]),
      bolts: [aLeft + endWall / 2, ...centers.slice(1).map((a, index) => (a + centers[index]) / 2), aRight - endWall / 2],
    };
    const etch = (percent) => {
      const z = zAt(percent);
      return [front(aLeft, z), ...centers.flatMap((a) => backArc(a, z)), front(aRight, z)];
    };
    const lines = { target: etch(100), threshold: etch(referenceLine.value) };

    // Every piston, rod, plug and bolt is one solid moved across the row (and a piston and rod also up the bore): one
    // prototype each at the first bore with its crown at 0%, placed by its offset on the page.
    const pistonRadius = (rho - PISTON.clearance) / Math.SQRT2, plugBase = zHead + PLUG.hex[1];
    const prototype = {
      x, y,
      piston: cylinderFaces(project, [...uv(0, 0), zZero - PISTON.skirt], pistonRadius, PISTON.skirt),
      rings: PISTON.rings.map((depth) => frontArc(0, pistonRadius, zZero - depth)),
      rod: extrusionFaces(rodView, rodRings(0, zZero - PISTON.skirt * (1 - ROD.pinShare)), -ROD.depth / 2, ROD.depth),
      plug: {
        hex: prismFaces(project, hexagon(0, -PLUG.depth, PLUG.hex[0]), zHead, PLUG.hex[1]),
        insulator: cylinder(project, 0, -PLUG.depth, plugBase, PLUG.insulator),
        terminal: cylinder(project, 0, -PLUG.depth, plugBase + PLUG.insulator[1], PLUG.terminal),
      },
      bolt: prismFaces(project, hexagon(block.bolts[0], back + BOLT.inset, BOLT.hex[0]), zHead, BOLT.hex[1]),
    };
    const cylinders = centers.map((a, index) => {
      const [, chamberTop] = front(a, zChamber);
      return {
        misfire: columns[index].misfire,
        shift: a,
        lift: zZero - zAt(bars[index].value),
        wall: [...backArc(a, zChamber), ...backArc(a, zCrank).reverse()],
        electrode: { x: front(a, 0)[0], y1: chamberTop, y2: chamberTop + SPARK.electrode },
        spark: sparkStar([front(a, 0)[0], chamberTop + SPARK.electrode + SPARK.tall]),
      };
    });
    const boltShifts = block.bolts.map((a) => a - block.bolts[0]);

    const blockBottom = Math.max(...block.shadow.map(([, pointY]) => pointY), block.section.outer[0][1]);
    const scaleRight = left - SCALE.gap;
    const tops = spreadLabels(scaleTexts.map((entry) => ({ center: front(aLeft, zAt(entry.percent))[1], height: entry.text.height })), { top: -Infinity, gap: SCALE.stack });
    const scale = scaleTexts.map((entry, index) => {
      const lineY = front(aLeft, zAt(entry.percent))[1];
      return {
        ...entry,
        x: scaleRight,
        y: tops[index],
        leader: { x1: scaleRight + SCALE.leaderGap, y1: roundCoordinate(tops[index] + entry.text.height / 2), x2: left + (entry.tick ? ETCH.tick : 0), y2: lineY },
      };
    });

    const labelTop = roundCoordinate(blockBottom + LABEL.gap);
    const labels = columns.map((column, index) => {
      const valueY = labelTop + column.name.height + LABEL.lineGap;
      const descriptionY = valueY + column.value.height + LABEL.lineGap;
      const width = Math.max(column.name.width, column.value.width, column.description.width);
      return { ...column, x: front(centers[index], 0)[0], width, nameY: labelTop, valueY, descriptionY, bottom: descriptionY + column.description.height };
    });

    const keyPiston = (project0) => cylinderFaces(project0, [...uv(0, 0), 0], KEY.piston[0] / Math.SQRT2, KEY.piston[1]);
    const origin = keyPiston(isometricProjection({ x: 0, y: 0, ...PROJECTION }));
    const pistonBox = bounds([...origin.top, ...origin.sides[0].points]);
    const pistonWidth = pistonBox.maxX - pistonBox.minX, pistonHeight = pistonBox.maxY - pistonBox.minY;
    const firingWidth = pistonWidth + 2 + SPARK.wide * 2;
    const rowHeight = Math.max(pistonHeight, ...Object.values(keyTexts).map((text) => text.height));
    const rowWidth = keyTexts.value.width + KEY.entryGap + firingWidth + KEY.glyphGap + keyTexts.above.width + KEY.entryGap + pistonWidth + KEY.glyphGap + keyTexts.below.width;
    const keyY = roundCoordinate(Math.max(...labels.map((label) => label.bottom)) + KEY.gap);
    const keyX = roundCoordinate((front(aLeft, 0)[0] + front(aRight, 0)[0] - rowWidth) / 2);
    const textY = (text) => roundCoordinate(keyY + (rowHeight - text.height) / 2);
    const glyphProject = (glyphX) => isometricProjection({ x: roundCoordinate(glyphX - pistonBox.minX), y: roundCoordinate(keyY + (rowHeight - pistonHeight) / 2 - pistonBox.minY), ...PROJECTION });
    const firingX = keyX + keyTexts.value.width + KEY.entryGap;
    const aboveX = firingX + firingWidth + KEY.glyphGap;
    const misfireX = aboveX + keyTexts.above.width + KEY.entryGap;
    const key = {
      value: { textLines: keyTexts.value, x: keyX, y: textY(keyTexts.value) },
      firing: keyPiston(glyphProject(firingX)),
      spark: sparkStar([roundCoordinate(firingX + pistonWidth + 2 + SPARK.wide), roundCoordinate(keyY + (rowHeight - pistonHeight) / 2 + SPARK.tall)]),
      above: { textLines: keyTexts.above, x: aboveX, y: textY(keyTexts.above) },
      misfire: keyPiston(glyphProject(misfireX)),
      below: { textLines: keyTexts.below, x: misfireX + pistonWidth + KEY.glyphGap, y: textY(keyTexts.below) },
      left: keyX, right: keyX + rowWidth, bottom: keyY + rowHeight,
    };

    const extent = [
      ...block.section.outer, ...block.headTop, ...block.shadow,
      ...[0, centers.at(-1)].flatMap((shift) => prototype.plug.terminal.top.map(([px, py]) => [px + shift, py])),
      ...scale.flatMap((entry) => [[entry.x - entry.text.width, entry.y], [entry.x, entry.y + entry.text.height]]),
      ...labels.flatMap((label) => [[label.x - label.width / 2, label.nameY], [label.x + label.width / 2, label.bottom]]),
      [key.left, keyY], [key.right, key.bottom],
    ];
    return { block, lines, prototype, cylinders, boltShifts, scale, labels, key, extent };
  };

  const draft = place(0, 0);
  const box = bounds(draft.extent), pad = geometry.padding;
  return {
    width: evenCeil(box.maxX - box.minX + pad * 2),
    height: evenCeil(box.maxY - box.minY + pad * 2),
    ...place(roundCoordinate(pad - box.minX), roundCoordinate(pad - box.minY)),
  };
}

const pointList = (points) => points.map((point) => point.join(",")).join(" ");

// The parts every bore shares, drawn once and placed per bore: rod, piston in either state, spark plug and head bolt.
function Prototypes({ prototype, ids, tones, treatment }) {
  const { colors } = useTheme();
  const piston = (color) => <>
    <StyleSolid faces={prototype.piston} color={color} treatment={treatment} />
    {prototype.rings.map((ring, index) => <polyline key={index} points={pointList(ring)} fill="none" stroke={mixHex(color, tones.ink, 0.35)} strokeWidth={1} />)}
  </>;
  return <defs>
    <g id={ids.rod}><StyleSolid faces={prototype.rod} color={tones.steel} treatment={treatment} /></g>
    <g id={ids.firing}>{piston(tones.firing)}</g>
    <g id={ids.misfire}>{piston(tones.misfire)}</g>
    <g id={ids.plug}>
      <StyleSolid faces={prototype.plug.hex} color={tones.steel} treatment={treatment} />
      <StyleSolid faces={prototype.plug.insulator} color={colors.surface} treatment={treatment} />
      <StyleSolid faces={prototype.plug.terminal} color={tones.steel} treatment={treatment} />
    </g>
    <g id={ids.bolt}><StyleSolid faces={prototype.bolt} color={tones.steel} treatment={treatment} /></g>
  </defs>;
}

function Spark({ points, color }) {
  const { colors } = useTheme();
  return <polygon points={pointList(points)} fill={color} stroke={colors.surface} strokeWidth={1} strokeLinejoin="round" />;
}

export function EngineBlockBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const accent = options.accent ?? colors.accent;
  const blockTone = mixHex(colors.rule, colors.surface, 0.3);
  const tones = {
    firing: accent,
    misfire: STATUS_TONES.warning,
    steel: mixHex(colors.muted, colors.surface, 0.45),
    ink: colors.strong,
  };
  const treatment = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const { block, lines, prototype, cylinders, scale, labels, key } = layout;
  const ids = Object.fromEntries(["rod", "firing", "misfire", "plug", "bolt"].map((part) => [part, scopedId(`engine-${part}`, [prototype.x, prototype.y, tones.firing, tones.steel, colors.surface])]));
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" />
    <SolidShadow kind="contact" points={block.shadow} />
    <StyleShape points={block.crankBack} color={mixHex(colors.rule, colors.strong, 0.32)} treatment={treatment} radius={0} />
    <StyleShape points={block.crankFloor} color={mixHex(colors.rule, colors.strong, 0.12)} treatment={treatment} radius={0} />
    {cylinders.map((cylinder, index) => <StyleShape key={index} points={cylinder.wall} color={mixHex(colors.rule, colors.strong, 0.14)} treatment={treatment} radius={0} light="round" />)}
    <StyleShape points={block.section.outer} holes={[block.section.hole]} color={blockTone} treatment={treatment} radius={0} light="upright" />
    <StyleShape points={block.headTop} color={prismFaceFills(blockTone, theme).top} treatment={treatment} radius={0} />
    {block.gasket.map(([[x1, y1], [x2, y2]], index) => <Connector key={index} x1={x1} y1={y1} x2={x2} y2={y2} color={colors.muted} lineWidth={1} cap="butt" />)}
    <polyline points={pointList(lines.threshold)} fill="none" stroke={accentShade(tones.misfire, theme)} strokeWidth={ETCH.width} strokeDasharray={ETCH.dash} strokeLinejoin="round" />
    <polyline points={pointList(lines.target)} fill="none" stroke={tones.ink} strokeWidth={ETCH.width} strokeLinejoin="round" />
    <Prototypes prototype={prototype} ids={ids} tones={tones} treatment={treatment} />
    {layout.boltShifts.map((shift, index) => <use key={index} href={`#${ids.bolt}`} x={shift} y={0} />)}
    {cylinders.map((cylinder, index) => <use key={index} href={`#${ids.plug}`} x={cylinder.shift} y={0} />)}
    {cylinders.map((cylinder, index) => <g key={index}>
      <use href={`#${ids.rod}`} x={cylinder.shift} y={cylinder.lift} />
      <use href={`#${cylinder.misfire ? ids.misfire : ids.firing}`} x={cylinder.shift} y={cylinder.lift} />
    </g>)}
    {cylinders.map((cylinder, index) => <g key={index}>
      <Connector x1={cylinder.electrode.x} y1={cylinder.electrode.y1} x2={cylinder.electrode.x} y2={cylinder.electrode.y2} color={colors.muted} lineWidth={SPARK.electrodeWidth} cap="butt" />
      {!cylinder.misfire && <Spark points={cylinder.spark} color={tones.firing} />}
    </g>)}
    {scale.map((entry, index) => <g key={index}>
      <Connector {...entry.leader} color={entry.tone === "strong" ? tones.ink : colors.muted} lineWidth={1} cap="butt" />
      <TextLines textLines={entry.text} x={entry.x} y={entry.y} anchor="end" textColor={colors[entry.tone]} />
    </g>)}
    {labels.map((label, index) => <g key={index}>
      <TextLines textLines={label.name} x={label.x} y={label.nameY} anchor="middle" textColor={colors.strong} />
      <TextLines textLines={label.value} x={label.x} y={label.valueY} anchor="middle" textColor={colors.strong} />
      <TextLines textLines={label.description} x={label.x} y={label.descriptionY} anchor="middle" textColor={colors.muted} />
    </g>)}
    <TextLines {...key.value} textColor={colors.strong} />
    <StyleSolid faces={key.firing} color={tones.firing} treatment={treatment} />
    <Spark points={key.spark} color={tones.firing} />
    <TextLines {...key.above} textColor={colors.body} />
    <StyleSolid faces={key.misfire} color={tones.misfire} treatment={treatment} />
    <TextLines {...key.below} textColor={colors.body} />
  </g>;
}

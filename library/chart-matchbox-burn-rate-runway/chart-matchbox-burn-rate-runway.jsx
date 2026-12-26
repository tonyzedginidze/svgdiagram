import React from "react";
import {
  englishLabels, localeNumberFormat,
  Bracket, Connector, STATUS_TONES, SolidShadow, StyleSolid, TYPE_SCALE, TextLines, amountFormatter, boxFaces, contactShadow, decimalIntegerGrid, evenCeil, extrudedWalls,
  extrusionFaces, measureBracket, mixHex, offsetBand, roundCoordinate, scopedId, styleGeometry, styleText, sumAmounts, useTheme, wrapEyebrow, wrapLines,
} from "svgdiagram-ai/kit";

// Page shift of one unit of depth (away from the viewer): right and up, so the view looks from the front, the right and above.
const VIEW = Object.freeze({ dx: 0.42, dy: 0.56 });
// One match: slot pitch along the tray, overall length, square stick section, head footprint, height and outline samples.
const MATCH = Object.freeze({ pitch: 10, length: 62, stick: 3, headWidth: 5.6, headLength: 8, headHeight: 5, headSamples: 12 });
// How many matches the starting amount may hold: fewer reads as a handful, more turns the tray into a wall.
export const MATCH_COUNT = Object.freeze({ min: 6, max: 48 });
// Tray: wall and floor thickness, wall height, clear room behind the heads, before the tails, after the last slot and
// between the sleeve's mouth and the first slot.
const TRAY = Object.freeze({ wall: 3, base: 2, height: 15, back: 5, front: 6, end: 6, mouth: 8 });
// Sleeve: length over the tray, wall thickness, clearance above the tray, striker band (shares of its height) and end inset.
const SLEEVE = Object.freeze({ length: 92, wall: 2, clearance: 1, striker: [0.3, 0.75], inset: 6 });
// Burnt matches on the table: gap in front of the tray, share of a match left after burning, share of the stick still
// wood, sideways curl and lift of the charred end per variant, centerline samples, drawn half width and head size.
const BURNT = Object.freeze({ gap: 14, length: 0.9, wood: 0.5, curl: [3.4, -3, 1.8], lift: [4, 6, 2.5], samples: 12, half: 1.4, headRadius: 2.6, headHeight: 3.5 });
// Labels: gap to the marks, text width cap, gap between neighbours (and between period bundles), line gap, key gap.
const LABEL = Object.freeze({ gap: 10, text: 200, apart: 14, lineGap: 2, keyGap: 6 });
const BRACKET_DEPTH = measureBracket({}, { length: 100, shape: "square", side: "bottom" }).reach;

export const TIME_UNITS = Object.freeze(["day", "week", "month"]);

// Whole matches: the starting amount and each period's spend as counts of unitValue, exactly on one decimal grid.
export function checkMatchCounts({ capacity, unitValue, values }) {
  const [total, unit, ...spent] = decimalIntegerGrid([capacity, unitValue, ...values]).values;
  if (total % unit !== 0n) throw new TypeError("capacity must be a whole multiple of unitValue, so every match stands for the same amount");
  spent.forEach((amount, index) => {
    if (amount % unit !== 0n) throw new TypeError(`values[${index}] must be a whole multiple of unitValue, so it burns whole matches`);
  });
  const count = total / unit;
  if (count < BigInt(MATCH_COUNT.min) || count > BigInt(MATCH_COUNT.max)) {
    throw new TypeError(`capacity must hold ${MATCH_COUNT.min}–${MATCH_COUNT.max} matches of unitValue; it holds ${count}`);
  }
  const counts = spent.map((amount) => amount / unit), burned = counts.reduce((sum, value) => sum + value, 0n);
  if (burned > count) throw new TypeError("values together must not exceed capacity");
  if (counts.at(-1) === 0n) throw new TypeError("The latest period's value must be above zero to derive a runway from it");
  return { total: Number(count), counts: counts.map(Number), remaining: Number(count - burned) };
}

// Periods the remaining matches last at the latest period's burn, in tenths, marked ~ when rounded.
function runwayText(remaining, latest, timeUnit, localize) {
  const tenths = Math.round((remaining * 10) / latest), exact = (remaining * 10) % latest === 0;
  // The rounded value determines the unit form, including fractional and paucal forms in Polish.
  const period = localeNumberFormat(localize.language, { style: "unit", unit: timeUnit, unitDisplay: "long" });
  return `${exact ? "" : "~"}${period.format(tenths / 10)}`;
}

const textBlock = (lines) => ({
  lines,
  width: Math.ceil(Math.max(...lines.map((line) => line.width))),
  height: lines.reduce((sum, line) => sum + line.height, 0) + LABEL.lineGap * (lines.length - 1),
});

const ellipse = ([u, v], radiusU, radiusV) => Array.from({ length: MATCH.headSamples }, (_, index) => {
  const angle = (index * 2 * Math.PI) / MATCH.headSamples;
  return [u + radiusU * Math.cos(angle), v + radiusV * Math.sin(angle)];
});

const boundsOf = (points) => ({
  minX: Math.min(...points.map(([x]) => x)), maxX: Math.max(...points.map(([x]) => x)),
  minY: Math.min(...points.map(([, y]) => y)), maxY: Math.max(...points.map(([, y]) => y)),
});
const facePoints = (faces) => [...faces.top, ...(faces.sides ?? [faces.left, faces.right]).flatMap((side) => side.points ?? side)];

export function layoutMatchbox(parameters, measureText, options, localize = englishLabels) {
  const { capacity, unitValue, periods, values, timeUnit, prefix = "", suffix = "" } = parameters;
  const { padding } = styleGeometry(options), style = styleText(options);
  const { total, counts, remaining } = checkMatchCounts(parameters);
  const burnedCount = total - remaining;
  const spentAmount = sumAmounts(values), leftAmount = sumAmounts([capacity, ...values.map((value) => -value)]);
  const amount = amountFormatter([capacity, unitValue, ...values, spentAmount, leftAmount], { prefix, suffix }, localize.language);
  const wrap = (text, type) => wrapLines(text, { style: type, maxWidth: LABEL.text, wordCap: Infinity, measureText });
  const eyebrow = (text) => wrapEyebrow(text, { maxWidth: LABEL.text, wordCap: Infinity, measureText });

  const capacityText = textBlock([wrap(parameters.capacityLabel, style.title), wrap(amount(capacity), TYPE_SCALE.bodyStrong)]);
  const keyText = textBlock([wrap(`= ${amount(unitValue)}`, TYPE_SCALE.smallStrong)]);
  const leftText = textBlock([eyebrow(parameters.remainingLabel), wrap(amount(leftAmount), TYPE_SCALE.bodyStrong)]);
  const runway = textBlock([
    eyebrow(parameters.depletionLabel), wrap(runwayText(remaining, counts.at(-1), timeUnit, localize), style.title),
    wrap(`${amount(leftAmount)} / ${amount(values.at(-1))} (${periods.at(-1)})`, TYPE_SCALE.small),
  ]);
  const periodTexts = periods.map((period, index) => textBlock([wrap(period, TYPE_SCALE.smallStrong), wrap(amount(values[index]), TYPE_SCALE.small)]));
  const burnedText = textBlock([eyebrow(parameters.valueLabel), wrap(amount(spentAmount), TYPE_SCALE.bodyStrong)]);

  const { wall, base, height: H } = TRAY, s = MATCH.stick, pitch = MATCH.pitch;
  const depth = TRAY.back + MATCH.length + TRAY.front + wall * 2;
  const S = SLEEVE.length, firstSlot = S + TRAY.mouth, T = firstSlot + pitch * total + TRAY.end + wall;
  const sleeveTop = H + SLEEVE.clearance + SLEEVE.wall;
  const slotU = (index) => firstSlot + pitch * index;
  const freshTail = -wall - TRAY.front, freshHead = freshTail - MATCH.length + MATCH.headLength / 2;
  const burntHead = BURNT.gap + BURNT.headRadius, burntTail = burntHead + MATCH.length * BURNT.length;

  const scene = (x0, y0) => {
    const floor = ([u, v, z]) => [roundCoordinate(x0 + u - v * VIEW.dx), roundCoordinate(y0 - z + v * VIEW.dy)];
    const plane = (corners) => corners.map(floor);
    const u0 = slotU(0) + pitch / 2;

    const sleeve = {
      top: plane([[0, -depth - SLEEVE.wall, sleeveTop], [S, -depth - SLEEVE.wall, sleeveTop], [S, SLEEVE.wall, sleeveTop], [0, SLEEVE.wall, sleeveTop]]),
      sides: [
        { facing: "left", points: plane([[0, SLEEVE.wall, 0], [S, SLEEVE.wall, 0], [S, SLEEVE.wall, sleeveTop], [0, SLEEVE.wall, sleeveTop]]) },
        {
          facing: "right",
          points: plane([[S, -depth - SLEEVE.wall, 0], [S, -depth - SLEEVE.wall, sleeveTop], [S, SLEEVE.wall, sleeveTop], [S, SLEEVE.wall, 0], [S, 0, 0],
            [S, 0, H + SLEEVE.clearance], [S, -depth, H + SLEEVE.clearance], [S, -depth, 0]]),
        },
      ],
    };
    const mouth = plane([[S, -depth, 0], [S, 0, 0], [S, 0, H + SLEEVE.clearance], [S, -depth, H + SLEEVE.clearance]]);
    const [low, high] = SLEEVE.striker.map((share) => sleeveTop * share);
    const striker = plane([[SLEEVE.inset, SLEEVE.wall, low], [S - SLEEVE.inset, SLEEVE.wall, low], [S - SLEEVE.inset, SLEEVE.wall, high], [SLEEVE.inset, SLEEVE.wall, high]]);

    const tray = {
      back: boxFaces(floor, [S, -depth, 0], [T - S, wall, H]),
      base: boxFaces(floor, [S, -depth + wall, 0], [T - S - wall, depth - wall * 2, base]),
      front: boxFaces(floor, [S, -wall, 0], [T - S - wall, wall, H]),
      end: boxFaces(floor, [T - wall, -depth, 0], [wall, depth, H]),
    };
    const footprint = [[0, -depth - SLEEVE.wall], [T, -depth - SLEEVE.wall], [T, SLEEVE.wall], [0, SLEEVE.wall]];

    const fresh = {
      head: extrusionFaces(floor, [ellipse([u0, freshHead], MATCH.headWidth / 2, MATCH.headLength / 2)], base, MATCH.headHeight),
      stick: boxFaces(floor, [u0 - s / 2, freshHead + MATCH.headLength / 2 - 0.5, base], [s, freshTail - freshHead - MATCH.headLength / 2 + 0.5, s]),
    };

    const burnt = BURNT.curl.map((curl, variant) => {
      const bend = (t) => Math.max(0, (t - BURNT.wood) / (1 - BURNT.wood)) ** 2;
      const line = Array.from({ length: BURNT.samples + 1 }, (_, index) => {
        const t = index / BURNT.samples;
        return floor([u0 + curl * bend(t), burntTail - t * (burntTail - burntHead), s + BURNT.lift[variant] * bend(t)]);
      });
      const split = Math.round(BURNT.samples * BURNT.wood);
      const part = (points) => {
        const band = offsetBand(points, BURNT.half);
        return { top: band.points, walls: extrudedWalls(band.points, [0, s]).map((item) => item.points) };
      };
      const lift = BURNT.lift[variant];
      return {
        wood: part(line.slice(0, split + 1)),
        char: part(line.slice(split)),
        head: extrusionFaces(floor, [ellipse([u0 + curl, burntHead], BURNT.headRadius, BURNT.headRadius)], lift, BURNT.headHeight),
      };
    });
    const burntVariant = (index) => (index * 2 + Math.floor(index / 3)) % BURNT.curl.length;

    const tailY = y0 + burntTail * VIEW.dy + s + BURNT.half;
    const tableX = (u) => roundCoordinate(x0 + u - burntTail * VIEW.dx);
    let cursor = firstSlot, slot = 0;
    const burntSlots = [];
    const groups = counts.map((count, index) => {
      const text = periodTexts[index], width = Math.max(count * pitch, text.width);
      const from = cursor + (width - count * pitch) / 2;
      for (let at = 0; at < count; at++) burntSlots.push({ shift: roundCoordinate(from + pitch * at - firstSlot), variant: burntVariant(slot++) });
      cursor += width + LABEL.apart;
      const span = [tableX(from), tableX(from + count * pitch)];
      return { span, middle: roundCoordinate((span[0] + span[1]) / 2), text };
    });
    const bracketY = roundCoordinate(tailY + LABEL.gap);
    const labelY = bracketY + BRACKET_DEPTH + 4;
    const periodLabels = groups.map((group) => {
      const length = group.span[1] - group.span[0];
      return {
        bracket: length > BRACKET_DEPTH * 2 + 1 ? measureBracket({}, { length, shape: "square", side: "bottom" }) : null,
        x: group.span[0], y: bracketY, middle: group.middle,
        label: { block: group.text, x: roundCoordinate(group.middle - group.text.width / 2), y: labelY },
      };
    });
    const burnedY = labelY + Math.max(...periodTexts.map((text) => text.height)) + LABEL.gap;
    const burnedSpan = [groups[0].span[0], groups.at(-1).span[1]];
    const burned = {
      bracket: measureBracket({}, { length: burnedSpan[1] - burnedSpan[0], shape: "square", side: "bottom" }), x: burnedSpan[0], y: burnedY,
      label: { block: burnedText, x: roundCoordinate((burnedSpan[0] + burnedSpan[1]) / 2 - burnedText.width / 2), y: burnedY + BRACKET_DEPTH + 4 },
    };

    const backX = (u) => roundCoordinate(x0 + u + depth * VIEW.dx);
    const backTop = roundCoordinate(y0 - H - depth * VIEW.dy);
    const topBracketY = backTop - LABEL.gap;
    const rowBottom = topBracketY - BRACKET_DEPTH - 4;
    const capacityLabel = { block: capacityText, x: backX(0) - roundCoordinate(SLEEVE.wall * VIEW.dx), y: rowBottom - capacityText.height };
    const freshBounds = boundsOf([...facePoints(fresh.head), ...facePoints(fresh.stick)]);
    const glyphX = capacityLabel.x + capacityText.width + LABEL.apart * 2;
    const key = {
      glyph: [roundCoordinate(glyphX - freshBounds.minX), roundCoordinate(rowBottom - freshBounds.maxY)],
      label: { block: keyText, x: roundCoordinate(glyphX + freshBounds.maxX - freshBounds.minX + LABEL.keyGap), y: roundCoordinate(rowBottom - (freshBounds.maxY - freshBounds.minY) / 2 - keyText.height / 2) },
    };
    const keyRight = key.label.x + keyText.width;
    const leftSpan = [backX(slotU(burnedCount)), backX(slotU(total))];
    const leftBlock = {
      bracket: remaining ? measureBracket({}, { length: leftSpan[1] - leftSpan[0], shape: "square", side: "top" }) : null, x: leftSpan[0], y: topBracketY,
      label: {
        block: leftText,
        x: roundCoordinate(Math.max(keyRight + LABEL.apart * 2, (leftSpan[0] + leftSpan[1]) / 2 - leftText.width / 2)),
        y: rowBottom - leftText.height,
      },
    };
    const runwayLabel = {
      block: runway,
      x: roundCoordinate(Math.max(x0 + T + depth * VIEW.dx + LABEL.apart * 2, leftBlock.label.x + leftText.width + LABEL.apart * 2)),
      y: roundCoordinate(y0 - (H + depth * VIEW.dy) / 2 - runway.height / 2),
    };

    const burntPoints = burnt.flatMap((variant) => [...variant.wood.top, ...variant.char.top, ...variant.wood.walls.flat(), ...variant.char.walls.flat(), ...facePoints(variant.head)]);
    const burntBounds = boundsOf(burntPoints);
    const labels = [capacityLabel, key.label, leftBlock.label, runwayLabel, burned.label, ...periodLabels.map((item) => item.label)];
    const all = [
      ...facePoints(sleeve), ...Object.values(tray).flatMap(facePoints),
      [freshBounds.minX, freshBounds.minY], [freshBounds.maxX + pitch * (total - 1), freshBounds.maxY],
      [burntBounds.minX, burntBounds.minY], [burntBounds.maxX + Math.max(0, ...burntSlots.map((item) => item.shift)), burntBounds.maxY],
      [key.glyph[0] + freshBounds.minX, key.glyph[1] + freshBounds.minY], [key.glyph[0] + freshBounds.maxX, key.glyph[1] + freshBounds.maxY],
      [burned.x, burned.y + BRACKET_DEPTH], [burned.x + burned.bracket.length, burned.y],
      ...labels.flatMap(({ block, x, y }) => [[x, y], [x + block.width, y + block.height]]),
    ];
    return {
      extent: boundsOf(all),
      sleeve, mouth, striker, tray, shadow: contactShadow(floor, footprint, 0, 2),
      fresh, burnt, burntSlots,
      freshSlots: Array.from({ length: remaining }, (_, index) => pitch * (burnedCount + index)),
      periodLabels, burned, capacityLabel, key, leftBlock, runwayLabel,
    };
  };

  const draft = scene(0, 0).extent;
  const layout = scene(padding - draft.minX, padding - draft.minY);
  return { ...layout, width: evenCeil(layout.extent.maxX - layout.extent.minX + padding * 2), height: evenCeil(layout.extent.maxY - layout.extent.minY + padding * 2) };
}

const pointsAttribute = (points) => points.map((point) => point.join(",")).join(" ");

function Block({ label, anchor = "start", colors }) {
  const { block } = label;
  let y = label.y;
  const x = anchor === "middle" ? label.x + block.width / 2 : label.x;
  return block.lines.map((line, index) => {
    const top = y;
    y += line.height + LABEL.lineGap;
    return <TextLines key={index} textLines={line} x={roundCoordinate(x)} y={roundCoordinate(top)} anchor={anchor} textColor={colors[index]} />;
  });
}

export function MatchboxBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const sleeveTone = mixHex(options.accent ?? colors.accent, colors.surface, 0.5);
  const trayTone = mixHex(colors.edge, colors.surface, 0.35);
  const wood = mixHex(STATUS_TONES.warning, colors.surface, 0.6), woodSide = mixHex(wood, STATUS_TONES.warning, 0.45);
  const char = theme.mode === "dark" ? mixHex(STATUS_TONES.neutral, colors.surface, 0.55) : mixHex(STATUS_TONES.neutral, colors.strong, 0.7);
  const charSide = mixHex(char, theme.mode === "dark" ? colors.surface : colors.strong, 0.5);
  const striker = mixHex(STATUS_TONES.warning, colors.strong, 0.6);
  const ids = {
    fresh: scopedId("matchbox-fresh", [STATUS_TONES.negative, wood, MATCH.pitch, layout.freshSlots.length]),
    burnt: (variant) => scopedId("matchbox-burnt", [variant, char, wood, layout.burntSlots.length]),
  };
  const Part = ({ part, top, side }) => <g>
    {part.walls.map((points, index) => <polygon key={index} points={pointsAttribute(points)} fill={side} />)}
    <polygon points={pointsAttribute(part.top)} fill={top} />
  </g>;
  return <g>
    <defs>
      <g id={ids.fresh}>
        <StyleSolid faces={layout.fresh.head} color={STATUS_TONES.negative} treatment={paint} />
        <StyleSolid faces={layout.fresh.stick} color={wood} treatment={paint} />
      </g>
      {layout.burnt.map((variant, index) => <g key={index} id={ids.burnt(index)}>
        <Part part={variant.wood} top={wood} side={woodSide} />
        <Part part={variant.char} top={char} side={charSide} />
        <StyleSolid faces={variant.head} color={char} treatment={paint} />
      </g>)}
    </defs>
    <SolidShadow points={layout.shadow} kind="contact" />
    <StyleSolid faces={layout.sleeve} color={sleeveTone} treatment={paint} />
    <polygon points={pointsAttribute(layout.striker)} fill={striker} />
    <polygon points={pointsAttribute(layout.mouth)} fill={mixHex(sleeveTone, colors.strong, 0.55)} />
    <StyleSolid faces={layout.tray.back} color={trayTone} treatment={paint} />
    <StyleSolid faces={layout.tray.base} color={trayTone} treatment={paint} />
    {layout.freshSlots.map((shift) => <use key={shift} href={`#${ids.fresh}`} x={shift} y={0} />)}
    <StyleSolid faces={layout.tray.front} color={trayTone} treatment={paint} />
    <StyleSolid faces={layout.tray.end} color={trayTone} treatment={paint} />
    {layout.burntSlots.map(({ shift, variant }) => <use key={shift} href={`#${ids.burnt(variant)}`} x={shift} y={0} />)}

    {layout.periodLabels.map((item, index) => <g key={index}>
      {item.bracket
        ? <Bracket bracket={item.bracket} x={item.x} y={item.y} />
        : <Connector x1={item.middle} y1={item.y} x2={item.middle} y2={item.y + BRACKET_DEPTH} color={colors.line} lineWidth={1.5} />}
      <Block label={item.label} anchor="middle" colors={[colors.strong, colors.muted]} />
    </g>)}
    <Bracket bracket={layout.burned.bracket} x={layout.burned.x} y={layout.burned.y} />
    <Block label={layout.burned.label} anchor="middle" colors={[colors.muted, colors.strong]} />

    <Block label={layout.capacityLabel} colors={[colors.strong, colors.body]} />
    <use href={`#${ids.fresh}`} x={layout.key.glyph[0]} y={layout.key.glyph[1]} />
    <Block label={layout.key.label} colors={[colors.body]} />
    {layout.leftBlock.bracket && <Bracket bracket={layout.leftBlock.bracket} x={layout.leftBlock.x} y={layout.leftBlock.y} />}
    <Block label={layout.leftBlock.label} colors={[colors.muted, colors.strong]} />
    <Block label={layout.runwayLabel} colors={[colors.muted, colors.strong, colors.muted]} />
  </g>;
}

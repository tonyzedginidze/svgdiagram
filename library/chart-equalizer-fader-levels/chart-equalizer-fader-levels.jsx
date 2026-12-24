import React from "react";
import {
  englishLabels,
  CONNECTOR_HEAD,
  Connector,
  LINE_WIDTHS,
  SolidShadow,
  StyleSolid,
  TYPE_SCALE,
  TextLines,
  amountFormatter,
  boxFaces,
  contactShadow,
  evenCeil,
  itemColors,
  measureLines,
  mixHex,
  roundCoordinate,
  scopedId,
  styleGeometry,
  sumAmounts,
  textOn,
  useTheme,
  valueScale,
  wrapLines,
} from "svgdiagram-ai/kit";

// A front-on oblique view: width runs straight across, height straight up, and depth recedes up and right by these
// shares of itself, so the faceplate stays square on and every level reads against one horizontal scale.
const VIEW = Object.freeze({ depthX: 0.4, depthY: 0.3 });
// The console box the faceplate is the front of: its depth back from the faceplate, and the faceplate's inner padding,
// the gaps between the value row, the travel, the label row and the key.
const CONSOLE = Object.freeze({ depth: 46, padX: 20, padTop: 16, padBottom: 18, valueGap: 6, labelGap: 12, keyGap: 16 });
// The plinth the console stands on: its height, how far it reaches in front of and beside the faceplate, and the
// contact shadow's spread around its footprint.
const PLINTH = Object.freeze({ height: 14, lip: 26, side: 14, shadowSpread: 6 });
// A slot track: its opening width, how deep it is recessed into the faceplate, the default travel from zero to the
// scale's top, and how far the opening runs past both ends of the travel.
const SLOT = Object.freeze({ width: 14, depth: 18, travel: 216, overrun: 9 });
// Tick marks left of each slot: major and minor lengths, the clear gap to the slot, and their stroke.
const TICK = Object.freeze({ major: 11, minor: 6, gap: 4, majorWidth: LINE_WIDTHS.light, minorWidth: LINE_WIDTHS.hairline });
// The shared scale: how many major ticks valueScale aims for, the gap between tick labels, and the gap from the labels
// to the first strip.
const SCALE = Object.freeze({ ticks: 6, labelGap: 6, gap: 10 });
// The fader cap: width across, height of its back, how far its ridge reaches toward the viewer, its standoff from the
// faceplate, the index line along the ridge, and its shadow on the faceplate.
const CAP = Object.freeze({ width: 46, height: 32, crest: 16, standoff: 6, indexInset: 5, indexWidth: 2, shadowDrop: 6, shadowSide: 3 });
// The previous-level lane right of each cap: gap from the cap, the pointer's length and half height, and the arrow's
// clearance from the pointer.
const LANE = Object.freeze({ gap: 7, length: 9, half: 5, arrowClear: 2 });
// Strips: the minimum clear space between neighbours, and the label wrap width and long-word cap.
const STRIP = Object.freeze({ gap: 22, labelWidth: 112, wordCap: 168, changeGap: 1 });
// The key: the cap glyph's scale, the gap from glyph to text, and between entries.
const KEY = Object.freeze({ capScale: 0.55, textGap: 8, entryGap: 22 });
// How far the slot's floor, walls and ledge are shaded from the faceplate, and how far the lit level mixes toward the
// slot floor.
const WELL = Object.freeze({ floor: 0.62, wall: 0.44, ledge: 0.24, darkFloor: 0.75, darkWall: 0.52, darkLedge: 0.3, level: 0.3, lipOpacity: 0.85 });

const VALUE_STYLE = TYPE_SCALE.title;
const CHANGE_STYLE = TYPE_SCALE.small;
const LABEL_STYLE = TYPE_SCALE.bodyStrong;
const TICK_STYLE = TYPE_SCALE.small;
const KEY_STYLE = TYPE_SCALE.small;

const project = ([u, v, z]) => [roundCoordinate(u - v * VIEW.depthX), roundCoordinate(v * VIEW.depthY - z)];
const pointsAttr = (points) => points.map((point) => point.join(",")).join(" ");

// A ridged fader cap standing off the faceplate over a slot centered at cx, its ridge drawn exactly at page height y: the
// upper face catches the light, the lower face takes the base color, the right end shows the ridge's profile.
function capGeometry(cx, y) {
  const left = cx - CAP.width / 2, right = cx + CAP.width / 2;
  const back = CAP.standoff, front = CAP.standoff + CAP.crest;
  const ridgeZ = front * VIEW.depthY - y;
  const backTop = (u) => project([u, back, ridgeZ + CAP.height / 2]);
  const ridge = (u) => project([u, front, ridgeZ]);
  const backBottom = (u) => project([u, back, ridgeZ - CAP.height / 2]);
  const faces = {
    top: [backTop(left), backTop(right), ridge(right), ridge(left)],
    sides: [
      { facing: "left", points: [ridge(left), ridge(right), backBottom(right), backBottom(left)] },
      { facing: "right", points: [backTop(right), backBottom(right), ridge(right)] },
    ],
  };
  const [, shadowTop] = project([0, 0, ridgeZ + CAP.height / 2]);
  const [, shadowBottom] = project([0, 0, ridgeZ - CAP.height / 2]);
  const shadow = [
    [left + 1, shadowTop + CAP.shadowDrop], [right + CAP.shadowSide, shadowTop + CAP.shadowDrop],
    [right + CAP.shadowSide, shadowBottom + CAP.shadowDrop], [left + 1, shadowBottom + CAP.shadowDrop],
  ].map((point) => point.map(roundCoordinate));
  return { faces, shadow, index: [ridge(left + CAP.indexInset), ridge(right - CAP.indexInset)] };
}

function pointBounds(points) {
  return {
    left: Math.min(...points.map(([x]) => x)), right: Math.max(...points.map(([x]) => x)),
    top: Math.min(...points.map(([, y]) => y)), bottom: Math.max(...points.map(([, y]) => y)),
  };
}

const capPoints = (cap) => [...cap.faces.top, ...cap.faces.sides.flatMap((side) => side.points)];

// The left-pointing pointer at a previous level, its tip at x.
function pointerPoints(x, y) {
  return [[x, y], [x + LANE.length, y - LANE.half], [x + LANE.length, y + LANE.half]].map((point) => point.map(roundCoordinate));
}

export function layoutFaderLevels({ bars, unit, valueLabel, beforeLabel }, measureText, localize = englishLabels) {
  const hasBefore = bars[0].before !== undefined;
  const levels = bars.flatMap((bar) => (hasBefore ? [bar.value, bar.before] : [bar.value]));
  const scale = valueScale([0, ...levels], { ticks: SCALE.ticks });
  const tickFormat = amountFormatter(scale.ticks, undefined, localize.language);
  const tickTexts = scale.ticks.map((value) => measureLines([tickFormat(value)], { style: TICK_STYLE, measureText }));
  const travel = evenCeil(Math.max(SLOT.travel, scale.minimumLength(tickTexts.map((text) => text.height), SCALE.labelGap)));
  const changes = hasBefore ? bars.map((bar) => sumAmounts([bar.value, -bar.before])) : [];
  const format = amountFormatter([...levels, ...changes], { suffix: unit ?? "" }, localize.language);

  const strips = bars.map((bar, index) => {
    const change = hasBefore ? changes[index] : undefined;
    return {
      index,
      bar,
      valueText: measureLines([format(bar.value)], { style: VALUE_STYLE, measureText }),
      changeText: hasBefore ? measureLines([change > 0 ? `+${format(change)}` : format(change)], { style: CHANGE_STYLE, measureText }) : null,
      label: wrapLines(bar.label, { style: LABEL_STYLE, maxWidth: STRIP.labelWidth, wordCap: STRIP.wordCap, measureText }),
    };
  });

  const origin = capGeometry(0, 0);
  const capReach = pointBounds([...capPoints(origin), ...origin.shadow]);
  const halfLeft = Math.max(SLOT.width / 2 + TICK.gap + TICK.major, -capReach.left);
  const halfRight = hasBefore ? CAP.width / 2 + LANE.gap + LANE.length : capReach.right;
  const textWidth = Math.max(...strips.map(({ label, valueText, changeText }) => Math.max(label.width, valueText.width, changeText?.width ?? 0)));
  const pitch = evenCeil(Math.max(halfLeft + halfRight + STRIP.gap, textWidth + STRIP.gap));

  const valueBlock = Math.max(...strips.map(({ valueText, changeText }) => valueText.height + (changeText ? STRIP.changeGap + changeText.height : 0)));
  const trackTop = evenCeil(CONSOLE.padTop + valueBlock + CONSOLE.valueGap + Math.max(-capReach.top, SLOT.overrun, LANE.half));
  const trackBottom = trackTop + travel;
  const levelY = (value) => roundCoordinate(trackBottom - scale.position(value) * travel);
  const labelTop = evenCeil(trackBottom + Math.max(capReach.bottom, SLOT.overrun, LANE.half) + CONSOLE.labelGap);
  const labelHeight = Math.max(...strips.map(({ label }) => label.height));

  const scaleWidth = Math.max(...tickTexts.map((text) => text.width));
  const scaleRight = CONSOLE.padX + scaleWidth;
  const firstCenter = Math.ceil(Math.max(scaleRight + SCALE.gap + halfLeft, CONSOLE.padX + textWidth / 2));
  const placed = strips.map((strip) => {
    const cx = firstCenter + strip.index * pitch;
    const y = levelY(strip.bar.value);
    const beforeY = hasBefore ? levelY(strip.bar.before) : undefined;
    const laneX = roundCoordinate(cx + CAP.width / 2 + LANE.gap);
    const arrowStart = hasBefore ? beforeY + Math.sign(y - beforeY) * (LANE.half + LANE.arrowClear) : undefined;
    return {
      ...strip,
      cx,
      y,
      cap: capGeometry(cx, y),
      slot: { x: cx - SLOT.width / 2, top: trackTop - SLOT.overrun, bottom: trackBottom + SLOT.overrun },
      valueY: CONSOLE.padTop,
      changeY: CONSOLE.padTop + strip.valueText.height + STRIP.changeGap,
      labelY: labelTop,
      before: hasBefore ? {
        pointer: pointerPoints(laneX, beforeY),
        arrow: Math.abs(y - beforeY) >= LANE.half + LANE.arrowClear + CONNECTOR_HEAD.length
          ? { x: roundCoordinate(laneX + LANE.length / 2), y1: roundCoordinate(arrowStart), y2: y }
          : null,
      } : null,
      right: cx + Math.max(halfRight, strip.label.width / 2, strip.valueText.width / 2),
    };
  });

  const ticks = scale.ticks.flatMap((value, index) => {
    const major = { y: levelY(value), major: true, text: tickTexts[index] };
    if (index === 0) return [major];
    const minorY = roundCoordinate((levelY(scale.ticks[index - 1]) + major.y) / 2);
    return [{ y: minorY, major: false }, major];
  });

  let key = null, keyRight = 0;
  let plateHeight = labelTop + labelHeight + CONSOLE.padBottom;
  if (hasBefore) {
    const glyph = pointBounds(capPoints(origin));
    const glyphWidth = (glyph.right - glyph.left) * KEY.capScale, glyphHeight = (glyph.bottom - glyph.top) * KEY.capScale;
    const valueKey = measureLines([valueLabel], { style: KEY_STYLE, measureText });
    const beforeKey = measureLines([beforeLabel], { style: KEY_STYLE, measureText });
    const rowHeight = Math.max(glyphHeight, valueKey.height, beforeKey.height, LANE.half * 2);
    const top = labelTop + labelHeight + CONSOLE.keyGap;
    const middle = top + rowHeight / 2;
    const glyphX = CONSOLE.padX - glyph.left * KEY.capScale;
    const valueX = CONSOLE.padX + glyphWidth + KEY.textGap;
    const pointerX = valueX + valueKey.width + KEY.entryGap;
    const beforeX = pointerX + LANE.length + KEY.textGap;
    key = {
      glyphTransform: `translate(${roundCoordinate(glyphX)} ${roundCoordinate(middle - (glyph.top + glyph.bottom) / 2 * KEY.capScale)}) scale(${KEY.capScale})`,
      valueKey, valueX: roundCoordinate(valueX), valueY: roundCoordinate(middle - valueKey.height / 2),
      pointer: pointerPoints(pointerX, roundCoordinate(middle)),
      beforeKey, beforeX: roundCoordinate(beforeX), beforeY: roundCoordinate(middle - beforeKey.height / 2),
    };
    keyRight = beforeX + beforeKey.width;
    plateHeight = top + rowHeight + CONSOLE.padBottom;
  }

  const plateWidth = evenCeil(Math.max(...placed.map((strip) => strip.right), keyRight) + CONSOLE.padX);
  plateHeight = evenCeil(plateHeight);

  const consoleFaces = boxFaces(project, [0, -CONSOLE.depth, -plateHeight], [plateWidth, CONSOLE.depth, plateHeight]);
  const plinthFaces = boxFaces(project, [-PLINTH.side, -CONSOLE.depth, -plateHeight - PLINTH.height], [plateWidth + PLINTH.side * 2, CONSOLE.depth + PLINTH.lip, PLINTH.height]);
  const footprint = [[-PLINTH.side, -CONSOLE.depth], [plateWidth + PLINTH.side, -CONSOLE.depth], [plateWidth + PLINTH.side, PLINTH.lip], [-PLINTH.side, PLINTH.lip]];
  const floorShadow = contactShadow(project, footprint, -plateHeight - PLINTH.height, PLINTH.shadowSpread);
  const solidPoints = [...Object.values(consoleFaces).flat(), ...Object.values(plinthFaces).flat(), ...floorShadow];
  const bounds = pointBounds(solidPoints);

  return {
    width: evenCeil(bounds.right - bounds.left),
    height: evenCeil(bounds.bottom - bounds.top),
    offset: [roundCoordinate(-bounds.left), roundCoordinate(-bounds.top)],
    consoleFaces, plinthFaces, floorShadow,
    strips: placed,
    ticks,
    scaleRight,
    trackBottom,
    key,
    origin,
    hasBefore,
  };
}

// One recessed slot: the opening in the faceplate, its floor lit from zero up to the level, the inner left wall and the
// bottom ledge the viewer sees through the opening, and the lit lip along the opening's lower and right edges.
function Slot({ strip, well, color, trackBottom }) {
  const { slot } = strip;
  const theme = useTheme();
  const right = slot.x + SLOT.width;
  const shiftX = roundCoordinate(SLOT.depth * VIEW.depthX), shiftY = roundCoordinate(SLOT.depth * VIEW.depthY);
  const clipId = scopedId("fader-slot", [slot.x, slot.top, slot.bottom]);
  const floorBottom = roundCoordinate(slot.bottom - shiftY);
  return <g>
    <defs><clipPath id={clipId}><rect x={slot.x} y={slot.top} width={SLOT.width} height={slot.bottom - slot.top} /></clipPath></defs>
    <g clipPath={`url(#${clipId})`}>
      <rect x={slot.x} y={slot.top} width={SLOT.width} height={slot.bottom - slot.top} fill={well.floor} />
      {trackBottom > strip.y && <rect x={slot.x + shiftX} y={strip.y} width={SLOT.width} height={roundCoordinate(trackBottom - strip.y)} fill={mixHex(color, well.floor, WELL.level)} />}
      <polygon points={pointsAttr([[slot.x, slot.top], [slot.x + shiftX, slot.top - shiftY], [slot.x + shiftX, floorBottom], [slot.x, slot.bottom]])} fill={well.wall} />
      <polygon points={pointsAttr([[slot.x, slot.bottom], [slot.x + shiftX, floorBottom], [right + shiftX, floorBottom], [right, slot.bottom]])} fill={well.ledge} />
    </g>
    {theme.mode !== "dark" && <polyline points={pointsAttr([[slot.x, slot.bottom], [right, slot.bottom], [right, slot.top]])} fill="none" stroke={theme.colors.surface} strokeOpacity={WELL.lipOpacity} strokeWidth={LINE_WIDTHS.hairline} />}
  </g>;
}

function FaderCap({ cap, color, treatment }) {
  return <g>
    <StyleSolid faces={cap.faces} color={color} treatment={treatment} />
    <line x1={cap.index[0][0]} y1={cap.index[0][1]} x2={cap.index[1][0]} y2={cap.index[1][1]} stroke={textOn(color)} strokeWidth={CAP.indexWidth} strokeLinecap="round" />
  </g>;
}

// Everything printed on and mounted in the faceplate, drawn in the faceplate's own text context.
function Faceplate({ layout, colors, well, treatment }) {
  const theme = useTheme();
  const ink = theme.colors;
  return <g>
    {layout.ticks.filter((tick) => tick.major).map((tick, index) => (
      <TextLines key={index} textLines={tick.text} x={layout.scaleRight} y={roundCoordinate(tick.y - tick.text.height / 2)} anchor="end" textColor={ink.muted} />
    ))}
    {layout.strips.map((strip) => {
      const tickRight = strip.slot.x - TICK.gap;
      return <g key={strip.index}>
        {layout.ticks.map((tick, index) => (
          <line key={index} x1={tickRight - (tick.major ? TICK.major : TICK.minor)} y1={tick.y} x2={tickRight} y2={tick.y} stroke={tick.major ? ink.body : ink.muted} strokeWidth={tick.major ? TICK.majorWidth : TICK.minorWidth} />
        ))}
        <Slot strip={strip} well={well} color={colors[strip.index]} trackBottom={layout.trackBottom} />
        <TextLines textLines={strip.valueText} x={strip.cx} y={strip.valueY} anchor="middle" textColor={ink.strong} />
        {strip.changeText && <TextLines textLines={strip.changeText} x={strip.cx} y={strip.changeY} anchor="middle" textColor={ink.body} />}
        <TextLines textLines={strip.label} x={strip.cx} y={strip.labelY} anchor="middle" textColor={ink.strong} />
      </g>;
    })}
    {layout.strips.map((strip) => (
      <g key={strip.index}>
        <SolidShadow points={strip.cap.shadow} kind="contact" />
        {strip.before && <polygon points={pointsAttr(strip.before.pointer)} fill={ink.strong} />}
        {strip.before?.arrow && <Connector x1={strip.before.arrow.x} y1={strip.before.arrow.y1} x2={strip.before.arrow.x} y2={strip.before.arrow.y2} head color={ink.body} lineWidth={LINE_WIDTHS.light} />}
        <FaderCap cap={strip.cap} color={colors[strip.index]} treatment={treatment} />
      </g>
    ))}
    {layout.key && <g>
      <g transform={layout.key.glyphTransform}><FaderCap cap={layout.origin} color={colors[0]} treatment={treatment} /></g>
      <TextLines textLines={layout.key.valueKey} x={layout.key.valueX} y={layout.key.valueY} textColor={ink.body} />
      <polygon points={pointsAttr(layout.key.pointer)} fill={ink.strong} />
      <TextLines textLines={layout.key.beforeKey} x={layout.key.beforeX} y={layout.key.beforeY} textColor={ink.body} />
    </g>}
  </g>;
}

export function FaderLevelsBody({ layout, options = {} }) {
  const theme = useTheme();
  const dark = theme.mode === "dark";
  const plate = theme.colors.edge;
  const deep = dark ? theme.colors.soft : theme.colors.strong;
  const well = {
    floor: mixHex(plate, deep, dark ? WELL.darkFloor : WELL.floor),
    wall: mixHex(plate, deep, dark ? WELL.darkWall : WELL.wall),
    ledge: mixHex(plate, deep, dark ? WELL.darkLedge : WELL.ledge),
  };
  const colors = itemColors(layout.strips.length, { accent: options.accent ?? theme.colors.accent, colors: options.colors, palette: options.palette || theme.colors.palette });
  const treatment = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  return <g transform={`translate(${layout.offset[0]} ${layout.offset[1]})`}>
    <SolidShadow points={layout.floorShadow} kind="contact" />
    <StyleSolid faces={layout.plinthFaces} color={theme.colors.rule} treatment={treatment} />
    <StyleSolid faces={layout.consoleFaces} color={plate} treatment={treatment} labels={{ left: <Faceplate layout={layout} colors={colors} well={well} treatment={treatment} /> }} />
  </g>;
}

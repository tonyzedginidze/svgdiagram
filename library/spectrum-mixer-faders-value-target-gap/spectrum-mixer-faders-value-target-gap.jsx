import React from "react";
import {
  englishLabels,
  Surface, TextLines, TYPE_SCALE, evenCeil, mixHex, roundCoordinate, roundedPolygonPath, scopedId, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

export const SCALE = Object.freeze({ min: 0, max: 10, majorEvery: 5 });

const CAP = Object.freeze({ width: 48, height: 28, radius: 4, grip: 5, ridges: [8, 11] });
const FLAG = Object.freeze({ tip: 27, shoulder: 35, end: 49, half: 8, radius: 2 });
const SLOT = Object.freeze({ travel: 200, overrun: 18, width: 10, lip: 2, gap: 4 });
const TICK = Object.freeze({ near: 29, minor: 6, major: 12, numberGap: 6 });
const CHANNEL = Object.freeze({ minWidth: 114, plateInset: 6, platePad: 7, textWidth: 92, poleGap: 10, readoutGap: 12 });
const READOUT = Object.freeze({ height: 28, width: 96, radius: 5, iconGap: 5, pairGap: 12, capScale: 0.36, flagScale: 0.62 });
const PANEL = Object.freeze({ margin: 14, pad: 18, radius: 14, thickness: 5, screw: 4.5, screwInset: 13 });
const KEY = Object.freeze({ top: 16, gap: 22, iconGap: 8, capScale: 0.5, flagScale: 0.8, stripLength: 22, maxWidth: 200, noteWidth: 330 });

const FLAG_OUTLINE = roundedPolygonPath([
  [FLAG.tip, 0], [FLAG.shoulder, -FLAG.half], [FLAG.end, -FLAG.half], [FLAG.end, FLAG.half], [FLAG.shoulder, FLAG.half],
], FLAG.radius);
const FLAG_ICON_WIDTH = FLAG.end - FLAG.tip;

const scoreText = (score) => String(score);

export function layoutMixer({ rows, valueLabel, targetLabel }, measureText, localize = englishLabels) {
  const wrap = (text, style, maxWidth = CHANNEL.textWidth, wordCap = Infinity) => wrapLines(text, { style, maxWidth, wordCap, measureText });
  const names = rows.map((row) => wrap(row.label, TYPE_SCALE.title));
  const highs = rows.map((row) => wrap(row.high, TYPE_SCALE.small));
  const lows = rows.map((row) => wrap(row.low, TYPE_SCALE.small));
  const channelWidth = evenCeil(Math.max(CHANNEL.minWidth, ...[...names, ...highs, ...lows].map(({ width }) => width + 2 * (CHANNEL.plateInset + CHANNEL.platePad))));
  const tallest = (blocks) => Math.max(...blocks.map((block) => block.height));

  const steps = Array.from({ length: SCALE.max - SCALE.min + 1 }, (_, index) => SCALE.min + index);
  const numbers = steps.filter((step) => step % SCALE.majorEvery === 0).map((step) => ({ step, textLines: wrap(String(step), TYPE_SCALE.small) }));
  const gutter = evenCeil(Math.max(...numbers.map(({ textLines }) => textLines.width)) + TICK.numberGap);

  const panel = { x: PANEL.margin, y: PANEL.margin };
  const plate = { y: panel.y + PANEL.pad, height: tallest(names) + 2 * CHANNEL.platePad };
  const highTop = plate.y + plate.height + CHANNEL.poleGap;
  const highHeight = tallest(highs);
  const travelTop = highTop + highHeight + CHANNEL.poleGap + SLOT.overrun;
  const travelBottom = travelTop + SLOT.travel;
  const lowTop = travelBottom + SLOT.overrun + CHANNEL.poleGap;
  const readoutTop = lowTop + tallest(lows) + CHANNEL.readoutGap;
  const stripBottom = readoutTop + READOUT.height;
  const positionOf = (score) => roundCoordinate(travelBottom - ((score - SCALE.min) / (SCALE.max - SCALE.min)) * SLOT.travel);

  const firstLeft = panel.x + PANEL.pad + gutter;
  const channels = rows.map((row, index) => {
    const left = firstLeft + index * channelWidth;
    const value = wrap(scoreText(row.value), TYPE_SCALE.bodyStrong);
    const target = wrap(scoreText(row.target), TYPE_SCALE.bodyStrong);
    const capWidth = CAP.width * READOUT.capScale, flagWidth = FLAG_ICON_WIDTH * READOUT.flagScale;
    const readoutWidth = capWidth + READOUT.iconGap + value.width + READOUT.pairGap + flagWidth + READOUT.iconGap + target.width;
    const center = left + channelWidth / 2;
    const start = roundCoordinate(center - readoutWidth / 2);
    const flagX = start + capWidth + READOUT.iconGap + value.width + READOUT.pairGap;
    return {
      left, center, width: channelWidth,
      name: names[index], high: highs[index], low: lows[index],
      highY: highTop + highHeight - highs[index].height,
      valueY: positionOf(row.value), targetY: positionOf(row.target),
      readout: {
        capX: roundCoordinate(start + capWidth / 2), value, valueX: roundCoordinate(start + capWidth + READOUT.iconGap),
        flagX: roundCoordinate(flagX), target, targetX: roundCoordinate(flagX + flagWidth + READOUT.iconGap),
      },
    };
  });

  const stripRight = firstLeft + rows.length * channelWidth;
  const keyTop = stripBottom + KEY.top;
  const valueKey = wrap(valueLabel, TYPE_SCALE.small, KEY.maxWidth, KEY.maxWidth);
  const targetKey = wrap(targetLabel, TYPE_SCALE.small, KEY.maxWidth, KEY.maxWidth);
  const note = wrap(localize("Every channel runs {0} to {1}. The lit slot is the gap.", [SCALE.min, SCALE.max]), TYPE_SCALE.small, KEY.noteWidth, KEY.noteWidth);
  const keyHeight = Math.max(valueKey.height, targetKey.height, note.height, CAP.height * KEY.capScale);
  const keyCenter = keyTop + KEY.top + keyHeight / 2;
  const capKeyWidth = CAP.width * KEY.capScale, flagKeyWidth = FLAG_ICON_WIDTH * KEY.flagScale;
  const capKeyX = firstLeft + CHANNEL.plateInset;
  const valueKeyX = capKeyX + capKeyWidth + KEY.iconGap;
  const flagKeyX = valueKeyX + valueKey.width + KEY.gap;
  const targetKeyX = flagKeyX + flagKeyWidth + KEY.iconGap;
  const stripKeyX = targetKeyX + targetKey.width + KEY.gap;
  const noteX = stripKeyX + KEY.stripLength + KEY.iconGap;
  const keyRight = noteX + note.width + CHANNEL.plateInset;

  panel.width = evenCeil(Math.max(stripRight, keyRight) + PANEL.pad - panel.x);
  panel.height = evenCeil(keyTop + KEY.top + keyHeight + PANEL.pad - panel.y);
  const textTop = (block) => roundCoordinate(keyCenter - block.height / 2);

  return {
    width: panel.x + panel.width + PANEL.margin,
    height: panel.y + panel.height + PANEL.thickness + PANEL.margin,
    panel, plate, lowTop, readoutTop, travelTop, travelBottom, firstLeft, stripRight, stripBottom, keyTop,
    channels,
    ticks: steps.map((step) => ({ y: positionOf(step), major: step % SCALE.majorEvery === 0 })),
    numbers: numbers.map(({ step, textLines }) => ({ textLines, y: roundCoordinate(positionOf(step) - textLines.height / 2) })),
    key: {
      center: roundCoordinate(keyCenter),
      capX: roundCoordinate(capKeyX + capKeyWidth / 2), value: { textLines: valueKey, x: valueKeyX, y: textTop(valueKey) },
      flagX: flagKeyX, target: { textLines: targetKey, x: targetKeyX, y: textTop(targetKey) },
      stripX: stripKeyX, note: { textLines: note, x: noteX, y: textTop(note) },
    },
  };
}

const gradientId = ({ stops, from, to, axis }) => scopedId("mixer-shade", [axis, from, to, ...stops.flat()]);

function Gradient({ shade }) {
  const { stops, from, to, axis } = shade;
  const ends = axis === "x" ? { x1: from, y1: 0, x2: to, y2: 0 } : { x1: 0, y1: from, x2: 0, y2: to };
  return <linearGradient id={gradientId(shade)} gradientUnits="userSpaceOnUse" {...ends}>
    {stops.map(([offset, color]) => <stop key={offset} offset={offset} stopColor={color} />)}
  </linearGradient>;
}

const paint = (shade) => `url(#${gradientId(shade)})`;

// A fader cap seen from above: two sloped shoulders either side of a concave finger grip, lit from the top edge.
function capShade(base, light, dark) {
  const half = CAP.height / 2, gripStart = 0.5 - CAP.grip / CAP.height, gripEnd = 0.5 + CAP.grip / CAP.height;
  return {
    axis: "y", from: -half, to: half,
    stops: [
      [0, mixHex(base, light, 0.5)], [gripStart - 0.02, mixHex(base, light, 0.14)],
      [gripStart, mixHex(base, dark, 0.3)], [0.5, mixHex(base, dark, 0.06)], [gripEnd, mixHex(base, light, 0.26)],
      [gripEnd + 0.02, mixHex(base, dark, 0.1)], [1, mixHex(base, dark, 0.4)],
    ],
  };
}

function flagShade(base, light, dark) {
  return { axis: "y", from: -FLAG.half, to: FLAG.half, stops: [[0, mixHex(base, light, 0.42)], [0.5, base], [1, mixHex(base, dark, 0.3)]] };
}

function Cap({ x, y, scale = 1, shade, clipId, tones, shadow = true }) {
  const halfWidth = CAP.width / 2, halfHeight = CAP.height / 2;
  return <g transform={`translate(${roundCoordinate(x)} ${roundCoordinate(y)})${scale === 1 ? "" : ` scale(${scale})`}`}>
    {shadow ? <>
      <rect x={-halfWidth + 3} y={-halfHeight + 7} width={CAP.width - 6} height={CAP.height} rx={CAP.radius} fill={tones.dark} opacity={0.1} />
      <rect x={-halfWidth + 1} y={-halfHeight + 3} width={CAP.width - 2} height={CAP.height} rx={CAP.radius} fill={tones.dark} opacity={0.16} />
    </> : null}
    <g clipPath={`url(#${clipId})`}>
      <rect x={-halfWidth} y={-halfHeight} width={CAP.width} height={CAP.height} fill={paint(shade)} />
      {CAP.ridges.flatMap((offset) => [-offset, offset]).map((offset) => <rect key={offset} x={-halfWidth + 5} y={offset - 0.5} width={CAP.width - 10} height={1} fill={tones.dark} opacity={0.2} />)}
      <rect x={-halfWidth + 4} y={-1} width={CAP.width - 8} height={2} fill={tones.light} opacity={0.92} />
      <rect x={-halfWidth} y={-halfHeight} width={CAP.width} height={1.5} fill={tones.light} opacity={0.55} />
      <rect x={-halfWidth} y={-halfHeight} width={2} height={CAP.height} fill={tones.light} opacity={0.3} />
      <rect x={halfWidth - 2} y={-halfHeight} width={2} height={CAP.height} fill={tones.dark} opacity={0.22} />
      <rect x={-halfWidth} y={halfHeight - 2} width={CAP.width} height={2} fill={tones.dark} opacity={0.28} />
    </g>
  </g>;
}

function Flag({ x, y, scale = 1, shade, tones, needleFrom }) {
  return <g transform={`translate(${roundCoordinate(x)} ${roundCoordinate(y)})${scale === 1 ? "" : ` scale(${scale})`}`}>
    {needleFrom === undefined ? null : <>
      <rect x={needleFrom} y={-0.75} width={FLAG.tip + 3 - needleFrom} height={1.5} fill={tones.needle} />
      <path d={FLAG_OUTLINE} transform="translate(1 3)" fill={tones.dark} opacity={0.14} />
    </>}
    <path d={FLAG_OUTLINE} fill={paint(shade)} />
    <rect x={FLAG.shoulder + 1} y={-FLAG.half + 1} width={FLAG.end - FLAG.shoulder - 3} height={1} fill={tones.light} opacity={0.5} />
    <rect x={FLAG.shoulder + 3} y={-0.75} width={FLAG.end - FLAG.shoulder - 7} height={1.5} fill={tones.light} opacity={0.75} />
  </g>;
}

function Slot({ x, top, bottom, tones, shade }) {
  const half = SLOT.width / 2, y = top - SLOT.overrun + 4, height = bottom - top + 2 * SLOT.overrun - 8;
  return <g>
    <rect x={x - half - SLOT.lip + 1} y={y - SLOT.lip + 1.5} width={SLOT.width + 2 * SLOT.lip} height={height + 2 * SLOT.lip} rx={half + SLOT.lip} fill={tones.light} opacity={0.85} />
    <rect x={x - half - SLOT.lip} y={y - SLOT.lip} width={SLOT.width + 2 * SLOT.lip} height={height + 2 * SLOT.lip} rx={half + SLOT.lip} fill={tones.lip} />
    <rect x={-half} y={y} width={SLOT.width} height={height} rx={half} transform={`translate(${x} 0)`} fill={paint(shade)} />
  </g>;
}

function Screw({ x, y, tones }) {
  return <g transform={`translate(${x} ${y})`}>
    <circle cx={0.5} cy={1} r={PANEL.screw} fill={tones.light} opacity={0.8} />
    <circle r={PANEL.screw} fill={tones.screw} />
    <circle r={PANEL.screw - 1.25} fill={tones.screwFace} />
    <rect x={-PANEL.screw + 1.5} y={-0.75} width={2 * PANEL.screw - 3} height={1.5} transform="rotate(-35)" fill={tones.screw} />
  </g>;
}

export function MixerBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const accent = options.accent ?? colors.accent;
  const [light, dark] = theme.mode === "dark" ? [colors.strong, colors.soft] : [colors.surface, colors.strong];
  const { panel, plate, channels, travelTop, travelBottom, key } = layout;

  const panelBase = mixHex(colors.edge, colors.surface, 0.42);
  const neutral = mixHex(colors.muted, colors.strong, 0.3);
  const tones = {
    light, dark,
    lip: mixHex(panelBase, dark, 0.2),
    needle: mixHex(neutral, panelBase, 0.25),
    engraved: mixHex(colors.muted, panelBase, 0.25),
    groove: mixHex(panelBase, dark, 0.16),
    screw: mixHex(panelBase, dark, 0.34),
    screwFace: mixHex(panelBase, light, 0.35),
    lit: mixHex(accent, light, 0.3),
  };
  const shades = {
    panel: { axis: "y", from: panel.y, to: panel.y + panel.height, stops: [[0, mixHex(panelBase, light, 0.3)], [1, mixHex(panelBase, dark, 0.05)]] },
    slot: { axis: "x", from: -SLOT.width / 2, to: SLOT.width / 2, stops: [[0, mixHex(neutral, dark, 0.45)], [0.45, mixHex(neutral, dark, 0.2)], [1, mixHex(neutral, light, 0.12)]] },
    cap: capShade(accent, light, dark),
    flag: flagShade(neutral, light, dark),
    readout: { axis: "y", from: layout.readoutTop, to: layout.readoutTop + READOUT.height, stops: [[0, mixHex(colors.surface, dark, 0.07)], [0.3, colors.surface], [1, colors.surface]] },
  };
  const capClip = scopedId("mixer-cap", [CAP.width, CAP.height]);
  const panelRight = panel.x + panel.width, panelBottom = panel.y + panel.height;
  const screws = [PANEL.screwInset, panel.width - PANEL.screwInset].flatMap((dx) => [PANEL.screwInset, panel.height - PANEL.screwInset].map((dy) => [panel.x + dx, panel.y + dy]));

  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} border={false} />
    <defs>
      <clipPath id={capClip}><rect x={-CAP.width / 2} y={-CAP.height / 2} width={CAP.width} height={CAP.height} rx={CAP.radius} /></clipPath>
      {Object.values(shades).map((shade) => <Gradient key={gradientId(shade)} shade={shade} />)}
    </defs>

    <rect x={panel.x} y={panel.y + PANEL.thickness} width={panel.width} height={panel.height} rx={PANEL.radius} fill={mixHex(panelBase, dark, 0.3)} />
    <rect x={panel.x} y={panel.y} width={panel.width} height={panel.height} rx={PANEL.radius} fill={paint(shades.panel)} stroke={mixHex(panelBase, dark, 0.14)} strokeWidth={1} />
    <rect x={panel.x + PANEL.radius} y={panel.y + 1} width={panel.width - 2 * PANEL.radius} height={1.5} fill={light} opacity={0.8} />
    {screws.map(([x, y]) => <Screw key={`${x}-${y}`} x={x} y={y} tones={tones} />)}

    {channels.slice(1).map(({ left }) => <g key={left}>
      <rect x={left - 1} y={plate.y} width={1} height={layout.stripBottom - plate.y} fill={tones.groove} />
      <rect x={left} y={plate.y} width={1} height={layout.stripBottom - plate.y} fill={light} opacity={0.7} />
    </g>)}
    <rect x={layout.firstLeft} y={layout.keyTop - 1} width={layout.stripRight - layout.firstLeft} height={1} fill={tones.groove} />
    <rect x={layout.firstLeft} y={layout.keyTop} width={layout.stripRight - layout.firstLeft} height={1} fill={light} opacity={0.7} />

    {layout.numbers.map(({ textLines, y }) => <TextLines key={y} textLines={textLines} x={channels[0].center - TICK.near - TICK.major - TICK.numberGap} y={y} anchor="end" textColor={colors.muted} />)}

    {channels.map((channel) => {
      const { center, left, readout } = channel;
      const plateWidth = channel.width - 2 * CHANNEL.plateInset;

      const readoutCenter = layout.readoutTop + READOUT.height / 2;
      const gapTop = Math.min(channel.valueY, channel.targetY), gapLength = Math.abs(channel.valueY - channel.targetY);
      return <g key={left}>
        <rect x={left + CHANNEL.plateInset} y={plate.y + 1} width={plateWidth} height={plate.height} rx={4} fill={light} opacity={0.8} />
        <rect x={left + CHANNEL.plateInset} y={plate.y} width={plateWidth} height={plate.height} rx={4} fill={colors.surface} stroke={tones.groove} strokeWidth={1} />
        <TextLines textLines={channel.name} x={center} y={roundCoordinate(plate.y + (plate.height - channel.name.height) / 2)} anchor="middle" textColor={colors.strong} />
        <TextLines textLines={channel.high} x={center} y={channel.highY} anchor="middle" />
        <TextLines textLines={channel.low} x={center} y={layout.lowTop} anchor="middle" />

        {layout.ticks.map(({ y, major }) => {
          const length = major ? TICK.major : TICK.minor, x = center - TICK.near - length, thickness = major ? 1.5 : 1;
          return <g key={y}>
            <rect x={x} y={y - thickness / 2 + 1} width={length} height={thickness} fill={light} opacity={0.8} />
            <rect x={x} y={y - thickness / 2} width={length} height={thickness} fill={tones.engraved} />
          </g>;
        })}

        <Slot x={center} top={travelTop} bottom={travelBottom} tones={tones} shade={shades.slot} />
        {gapLength > 0 ? <rect x={center - SLOT.gap / 2} y={gapTop} width={SLOT.gap} height={gapLength} rx={SLOT.gap / 2} fill={tones.lit} /> : null}
        <Flag x={center} y={channel.targetY} shade={shades.flag} tones={tones} needleFrom={SLOT.width / 2 - 1} />
        <Cap x={center} y={channel.valueY} shade={shades.cap} clipId={capClip} tones={tones} />

        <rect x={center - READOUT.width / 2} y={layout.readoutTop} width={READOUT.width} height={READOUT.height} rx={READOUT.radius} fill={paint(shades.readout)} stroke={tones.lip} strokeWidth={1} />
        <Cap x={readout.capX} y={readoutCenter} scale={READOUT.capScale} shade={shades.cap} clipId={capClip} tones={tones} shadow={false} />
        <TextLines textLines={readout.value} x={readout.valueX} y={roundCoordinate(readoutCenter - readout.value.height / 2)} textColor={colors.strong} />
        <Flag x={readout.flagX - FLAG.tip * READOUT.flagScale} y={readoutCenter} scale={READOUT.flagScale} shade={shades.flag} tones={tones} />
        <TextLines textLines={readout.target} x={readout.targetX} y={roundCoordinate(readoutCenter - readout.target.height / 2)} textColor={colors.muted} />
      </g>;
    })}

    <Cap x={key.capX} y={key.center} scale={KEY.capScale} shade={shades.cap} clipId={capClip} tones={tones} shadow={false} />
    <TextLines textLines={key.value.textLines} x={key.value.x} y={key.value.y} />
    <Flag x={key.flagX - FLAG.tip * KEY.flagScale} y={key.center} scale={KEY.flagScale} shade={shades.flag} tones={tones} />
    <TextLines textLines={key.target.textLines} x={key.target.x} y={key.target.y} />
    <rect x={key.stripX} y={key.center - SLOT.width / 2} width={KEY.stripLength} height={SLOT.width} rx={SLOT.width / 2} fill={mixHex(neutral, dark, 0.2)} />
    <rect x={key.stripX + 3} y={key.center - SLOT.gap / 2} width={KEY.stripLength - 6} height={SLOT.gap} rx={SLOT.gap / 2} fill={tones.lit} />
    <TextLines textLines={key.note.textLines} x={key.note.x} y={key.note.y} textColor={colors.muted} />
  </g>;
}

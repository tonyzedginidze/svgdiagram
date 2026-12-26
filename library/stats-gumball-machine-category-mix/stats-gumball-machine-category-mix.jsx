import React from "react";
import {
  englishLabels,
  Connector, Surface, TYPE_SCALE, TextLines, amountFormatter, centeredBaseline, evenCeil, measureLines, mixHex, paletteColor, roundCoordinate, scopedId, seededRandom,
  seriesColors, shareTexts, styleGeometry, styleText, sumAmounts, useTheme, wrapEyebrow, wrapLines,
} from "svgdiagram-ai/kit";

// The glass globe: its outer radius, glass thickness, the floor the balls rest on as a share of the radius below the
// center, and how high the packing aims to reach as a share of the inner radius above the center.
const GLOBE = Object.freeze({ radius: 128, wall: 4, floor: 0.8, fill: 0.5 });
// Ball diameters tried from largest to smallest in steps, so the fewest balls are the largest that still fill the globe.
const BALL = Object.freeze({ min: 16, max: 34, step: 0.5, row: Math.sqrt(3) / 2 });
// The lid on top of the globe: band height and half-width as a share of the globe radius, dome height, knob radius.
const CAP = Object.freeze({ band: 12, half: 0.36, dome: 22, knob: 8 });
// The chrome collar the globe sits in: height, flare from top to bottom, ellipse depth as a share of the half-width.
const COLLAR = Object.freeze({ height: 18, clearance: 6, flare: 4, tilt: 0.12 });
// The painted base: height, flare from top to bottom half-width, ellipse depth as a share of the half-width.
const BASE = Object.freeze({ height: 168, flare: 18, tilt: 0.1 });
// The plinth under the base: overhang past the base, side height.
const PLINTH = Object.freeze({ overhang: 14, height: 14, tilt: 0.1 });
// The coin plate: radius, center below the base top, crank size, hub radius, coin slot size.
const PLATE = Object.freeze({ radius: 30, drop: 46, handle: [50, 10], hub: 9, slot: [4, 13] });
// The chute opening under the plate: gap below the plate, room around the ball, flap height, lip height.
const CHUTE = Object.freeze({ gap: 14, side: 12, top: 14, flap: 9, lip: 8 });
const SHADOW = Object.freeze({ spread: 16, depth: 9, opacity: 0.12 });
// The key beside the machine: gap from the machine, ball swatch diameter and its gap, the widest category label,
// column and row gaps, gaps under the total and above the note.
const KEY = Object.freeze({ gap: 44, swatch: 14, swatchGap: 8, labelMax: 170, columnGap: 16, rowGap: 6, headerGap: 8, noteGap: 10, minWidth: 220 });
// The newest unit's label: gap above it, gap between eyebrow and its row, gap between the leader and the key column.
const NEWEST = Object.freeze({ gap: 20, eyebrowGap: 4, labelGap: 2, lead: 10 });
// Glass highlights: the crescent's angles and the reflection arc's angles, in degrees.
const GLINT = Object.freeze({ crescent: [196, 258], crescentInset: 8, crescentBulge: 1.4, reflection: [18, 62], reflectionInset: 10 });

const point = (x, y) => `${roundCoordinate(x)} ${roundCoordinate(y)}`;
const onCircle = (cx, cy, radius, degrees) => [cx + radius * Math.cos((degrees * Math.PI) / 180), cy + radius * Math.sin((degrees * Math.PI) / 180)];

// Hexagonal stack centers resting on the globe floor inside the inner circle, relative to the globe center.
function stackCenters(diameter, inner, floor) {
  const radius = diameter / 2, reach = inner - radius - 0.5, centers = [];
  for (let row = 0; ; row += 1) {
    const y = floor - radius - row * diameter * BALL.row;
    if (y < -reach) break;
    const offset = row % 2 ? radius : 0, columns = Math.ceil(inner / diameter) + 1;
    for (let column = -columns; column <= columns; column += 1) {
      const x = column * diameter + offset;
      if (x * x + y * y <= reach * reach) centers.push({ x, y });
    }
  }
  return centers.sort((a, b) => b.y - a.y || Math.abs(a.x) - Math.abs(b.x) || a.x - b.x);
}

// The largest diameter whose stack holds every ball below the fill line, bottom row first and each row from the middle.
function packGlobe(count, inner, floor) {
  const fillLine = -inner * GLOBE.fill;
  for (let diameter = BALL.max; diameter >= BALL.min; diameter -= BALL.step) {
    const centers = stackCenters(diameter, inner, floor);
    if (centers.filter((center) => center.y >= fillLine).length >= count) return { diameter, centers: centers.slice(0, count) };
  }
  const centers = stackCenters(BALL.min, inner, floor);
  if (centers.length < count) throw new Error(`The globe holds ${centers.length} balls, fewer than ${count}`);
  return { diameter: BALL.min, centers: centers.slice(0, count) };
}

// Each ball's category in a fixed shuffle seeded by the counts, so the same mix always lands the same way.
function mixedKinds(counts) {
  const kinds = counts.flatMap((count, index) => Array.from({ length: count }, () => index));
  const random = seededRandom(counts.reduce((seed, count, index) => (seed * 31 + count * (index + 7)) >>> 0, 17));
  for (let index = kinds.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(random() * (index + 1));
    [kinds[index], kinds[swap]] = [kinds[swap], kinds[index]];
  }
  return kinds;
}

// A tapered round band seen from the front: its top edge's front arc, straight flaring sides, its bottom edge's front arc.
function bandPath(cx, top, bottom, topHalf, bottomHalf, tilt) {
  return `M${point(cx - topHalf, top)}L${point(cx - bottomHalf, bottom)}A${bottomHalf} ${roundCoordinate(bottomHalf * tilt)} 0 0 0 ${point(cx + bottomHalf, bottom)}`
    + `L${point(cx + topHalf, top)}A${topHalf} ${roundCoordinate(topHalf * tilt)} 0 0 1 ${point(cx - topHalf, top)}Z`;
}

function machineGeometry(cx, diameter) {
  const radius = GLOBE.radius, inner = radius - GLOBE.wall, floor = radius * GLOBE.floor;
  const chord = Math.sqrt(radius * radius - floor * floor);
  const collarTop = floor - 2, collarHalf = chord + COLLAR.clearance, collarBottom = collarTop + COLLAR.height, collarBottomHalf = collarHalf + COLLAR.flare;
  const baseTop = collarBottom - 2, baseHalf = collarBottomHalf - 4, baseBottom = baseTop + BASE.height, baseBottomHalf = baseHalf + BASE.flare;
  const plinthTop = baseBottom - 2, plinthHalf = baseBottomHalf + PLINTH.overhang, plinthBottom = plinthTop + PLINTH.height;
  const capHalf = radius * CAP.half, bandBottom = -radius + 6, bandTop = bandBottom - CAP.band, knobY = bandTop - CAP.dome - CAP.knob * 0.4;
  const plateY = baseTop + PLATE.drop;
  const chuteWidth = diameter + 2 * CHUTE.side, chuteTop = plateY + PLATE.radius + CHUTE.gap, chuteHeight = diameter + CHUTE.top + CHUTE.lip;
  const ballY = chuteTop + chuteHeight - CHUTE.lip / 2 - diameter / 2;
  if (chuteTop + chuteHeight > baseBottom - 10) throw new Error("The chute does not fit in the base");
  return {
    cx, radius, inner, floor,
    collar: bandPath(cx, collarTop, collarBottom, collarHalf, collarBottomHalf, COLLAR.tilt), collarTop, collarHalf,
    base: bandPath(cx, baseTop, baseBottom, baseHalf, baseBottomHalf, BASE.tilt),
    plinth: bandPath(cx, plinthTop, plinthBottom, plinthHalf, plinthHalf, PLINTH.tilt), plinthTop, plinthHalf, plinthBottom,
    capHalf, bandTop, knobY,
    dome: `M${point(cx - capHalf * 0.86, bandTop)}A${roundCoordinate(capHalf * 0.86)} ${CAP.dome} 0 0 1 ${point(cx + capHalf * 0.86, bandTop)}Z`,
    plateY, chute: { x: cx - chuteWidth / 2, y: chuteTop, width: chuteWidth, height: chuteHeight }, ballY,
    top: knobY - CAP.knob, bottom: plinthBottom + roundCoordinate(plinthHalf * PLINTH.tilt) + SHADOW.depth,
    half: Math.max(radius + 1, plinthHalf + SHADOW.spread),
  };
}

export function layoutGumballMachine({ unit, segments, newest }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const values = segments.map((segment) => segment.value);
  const total = sumAmounts(values);
  const format = amountFormatter([total, ...values], undefined, localize.language);
  const newestIndex = newest ? segments.findIndex((segment) => segment.label === newest.group) : -1;
  const globeCounts = values.map((value, index) => (index === newestIndex ? value - 1 : value));
  const pack = packGlobe(sumAmounts(globeCounts), GLOBE.radius - GLOBE.wall, GLOBE.radius * GLOBE.floor);
  const kinds = mixedKinds(globeCounts);

  const machine = machineGeometry(0, pack.diameter);
  const line = (text, textStyle) => measureLines([text], { style: textStyle, measureText });

  const totalText = line(localize.countedUnit(unit).format(format(total)), style.title);
  const labels = segments.map((segment) => wrapLines(segment.label, { style: TYPE_SCALE.body, maxWidth: KEY.labelMax, measureText }));
  const counts = values.map((value) => line(format(value), TYPE_SCALE.bodyStrong));
  const shares = shareTexts(values, localize.language).map((share) => line(share, TYPE_SCALE.small));
  const labelWidth = Math.max(...labels.map((label) => label.width));
  const countWidth = Math.max(...counts.map((count) => count.width)), shareWidth = Math.max(...shares.map((share) => share.width));
  const rowsWidth = KEY.swatch + KEY.swatchGap + labelWidth + KEY.columnGap + countWidth + KEY.columnGap + shareWidth;
  const keyWidth = evenCeil(Math.max(KEY.minWidth, rowsWidth, totalText.width));
  const note = wrapLines(localize("Each ball is one of the {0} {1}{2}. Shares are rounded.", [format(total), unit, newest ? localize(", the newest waiting in the chute") : ""]), {
    style: TYPE_SCALE.small, maxWidth: keyWidth, measureText,
  });

  let cursor = totalText.height + KEY.headerGap;
  const rows = segments.map((segment, index) => {
    const height = Math.max(labels[index].height, TYPE_SCALE.body.lineSpacing);
    const row = { index, top: cursor, height, label: labels[index], count: counts[index], share: shares[index] };
    cursor += height + KEY.rowGap;
    return row;
  });
  const noteTop = cursor - KEY.rowGap + KEY.noteGap;
  const keyHeight = noteTop + note.height;

  const newestBlock = newest && (() => {
    const eyebrow = wrapEyebrow(localize("Newest"), { maxWidth: keyWidth, measureText });
    const group = wrapLines(newest.group, { style: TYPE_SCALE.smallStrong, maxWidth: keyWidth - KEY.swatch - KEY.swatchGap, measureText });
    const label = wrapLines(newest.label, { style: TYPE_SCALE.body, maxWidth: keyWidth, measureText });
    const rowTop = eyebrow.height + NEWEST.eyebrowGap, labelTop = rowTop + group.height + NEWEST.labelGap;
    return { eyebrow, group, label, rowTop, labelTop, height: labelTop + label.height };
  })();

  // The newest unit's group row lines up with its ball in the chute; the key sits above it. Without one, the key
  // centers on the globe.
  const rowCenter = newestBlock ? newestBlock.rowTop + newestBlock.group.style.lineSpacing / 2 : 0;
  const newestTop = newestBlock ? machine.ballY - rowCenter : 0;
  const keyTop = newestBlock ? newestTop - NEWEST.gap - keyHeight : -keyHeight / 2;
  const top = Math.min(machine.top, keyTop), bottom = Math.max(machine.bottom, newestBlock ? newestTop + newestBlock.height : keyTop + keyHeight);
  const shiftY = padding - top, cx = padding + machine.half, keyX = roundCoordinate(cx + machine.half + KEY.gap);
  const at = (y) => roundCoordinate(y + shiftY);

  const placed = machineGeometry(cx, pack.diameter);
  const balls = pack.centers.map((center, index) => ({ x: roundCoordinate(cx + center.x), y: at(center.y), kind: kinds[index] }));

  return {
    width: evenCeil(keyX + keyWidth + padding),
    height: evenCeil(bottom - top + 2 * padding),
    shiftY: roundCoordinate(shiftY), machine: placed, radius: roundCoordinate(pack.diameter / 2), balls, segmentCount: segments.length,
    newestKind: newestIndex,
    key: {
      x: keyX, width: keyWidth, top: at(keyTop), totalText, note, noteTop: at(keyTop + noteTop),
      rows: rows.map((row) => ({ ...row, top: at(keyTop + row.top) })),
      countRight: keyX + KEY.swatch + KEY.swatchGap + labelWidth + KEY.columnGap + countWidth, shareRight: keyX + rowsWidth,
    },
    newest: newestBlock && { ...newestBlock, top: at(newestTop), leader: { x1: roundCoordinate(cx + pack.diameter / 2 + 4), x2: keyX - NEWEST.lead, y: at(machine.ballY) } },
  };
}

// Light from the upper left: a lit crown falling off to a shaded rim, so each ball reads as a glossy sphere.
function BallGradient({ id, stops }) {
  return <radialGradient id={id} cx="0.4" cy="0.36" r="0.68" fx="0.32" fy="0.26">
    {stops.map(([offset, color]) => <stop key={offset} offset={offset} stopColor={color} />)}
  </radialGradient>;
}

function Ball({ x, y, r, gradient, outline, shine }) {
  return <g>
    <circle cx={x} cy={y} r={roundCoordinate(r - 0.5)} fill={`url(#${gradient})`} stroke={outline} strokeWidth={0.8} />
    <ellipse cx={roundCoordinate(x - r * 0.34)} cy={roundCoordinate(y - r * 0.42)} rx={roundCoordinate(r * 0.3)} ry={roundCoordinate(r * 0.17)}
      transform={`rotate(-30 ${roundCoordinate(x - r * 0.34)} ${roundCoordinate(y - r * 0.42)})`} fill={shine} fillOpacity={0.7} />
  </g>;
}

// A horizontal sweep across a round part: a lit band left of center, the base color, a shaded right flank.
function SweepGradient({ id, stops }) {
  return <linearGradient id={id} x1="0" y1="0" x2="1" y2="0">
    {stops.map(([offset, color]) => <stop key={offset} offset={offset} stopColor={color} />)}
  </linearGradient>;
}

function Globe({ machine, gy, layout, ballPaint, glassEdge, ids, dark }) {
  const { colors } = useTheme();
  const { cx, radius, inner } = machine;
  const [c1, c2] = GLINT.crescent.map((degrees) => onCircle(cx, gy, inner - GLINT.crescentInset, degrees));
  const crescentRadius = inner - GLINT.crescentInset;
  const [r1, r2] = GLINT.reflection.map((degrees) => onCircle(cx, gy, inner - GLINT.reflectionInset, degrees));
  return <g>
    <circle cx={cx} cy={gy} r={radius} fill={colors.surface} fillOpacity={0.55} />
    <circle cx={cx} cy={gy} r={inner} fill={`url(#${ids.globe})`} />
    <g clipPath={`url(#${ids.clip})`}>
      {layout.balls.map((ball, index) => <Ball key={index} x={ball.x} y={ball.y} r={layout.radius} {...ballPaint[ball.kind]} />)}
    </g>
    <path d={`M${point(...c1)}A${roundCoordinate(crescentRadius)} ${roundCoordinate(crescentRadius)} 0 0 1 ${point(...c2)}`
      + `A${roundCoordinate(crescentRadius * GLINT.crescentBulge)} ${roundCoordinate(crescentRadius * GLINT.crescentBulge)} 0 0 0 ${point(...c1)}Z`}
      fill={colors.surface} fillOpacity={dark ? 0.25 : 0.6} />
    <path d={`M${point(...r1)}A${roundCoordinate(inner - GLINT.reflectionInset)} ${roundCoordinate(inner - GLINT.reflectionInset)} 0 0 1 ${point(...r2)}`}
      fill="none" stroke={colors.surface} strokeOpacity={dark ? 0.2 : 0.5} strokeWidth={4} strokeLinecap="round" />
    <circle cx={cx} cy={gy} r={roundCoordinate(radius - 1.5)} fill="none" stroke={colors.surface} strokeOpacity={0.6} strokeWidth={1} />
    <circle cx={cx} cy={gy} r={radius} fill="none" stroke={glassEdge} strokeWidth={1.6} />
  </g>;
}

export function GumballMachineBody({ layout, options }) {
  const theme = useTheme();
  const { colors } = theme;
  const dark = theme.mode === "dark";
  const ink = dark ? colors.soft : colors.strong;
  const { machine, shiftY, key, newest } = layout;
  const gy = shiftY, cx = machine.cx, y = (value) => roundCoordinate(value + shiftY);

  const tones = seriesColors(layout.segmentCount, { palette: options.palette || colors.palette, theme });
  const ballStops = tones.map((tone) => [[0, mixHex(tone, colors.surface, 0.62)], [0.45, tone], [0.85, mixHex(tone, ink, 0.22)], [1, mixHex(tone, ink, 0.38)]]);
  const ballIds = ballStops.map((stops) => scopedId("gumball", stops.flat()));
  const ballPaint = tones.map((tone, index) => ({ gradient: ballIds[index], outline: mixHex(tone, ink, 0.45), shine: colors.surface }));

  const paint = paletteColor("slate");
  const paintStops = [[0, mixHex(paint, ink, 0.2)], [0.2, mixHex(paint, colors.surface, 0.28)], [0.5, paint], [1, mixHex(paint, ink, 0.5)]];
  const chromeStops = [[0, mixHex(colors.edge, colors.muted, 0.5)], [0.22, colors.surface], [0.55, mixHex(colors.soft, colors.edge, 0.6)], [1, mixHex(colors.muted, ink, 0.2)]];
  const glassStops = [[0, colors.surface], [0.7, colors.soft], [1, mixHex(colors.soft, colors.edge, 0.7)]];
  const ids = {
    paint: scopedId("gumball-paint", paintStops.flat()), chrome: scopedId("gumball-chrome", chromeStops.flat()),
    globe: scopedId("gumball-glass", glassStops.flat()), clip: scopedId("gumball-globe", [cx, gy, machine.inner]),
  };
  const glassEdge = mixHex(colors.edge, colors.muted, 0.4);
  const metalEdge = mixHex(paint, ink, 0.55);
  const opening = mixHex(paint, ink, 0.7);
  const chute = machine.chute;
  const plateY = y(machine.plateY), [handleWidth, handleHeight] = PLATE.handle, [slotWidth, slotHeight] = PLATE.slot;
  const swatchRadius = KEY.swatch / 2;

  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} />
    <defs>
      {ballStops.map((stops, index) => <BallGradient key={index} id={ballIds[index]} stops={stops} />)}
      <SweepGradient id={ids.paint} stops={paintStops} />
      <SweepGradient id={ids.chrome} stops={chromeStops} />
      <radialGradient id={ids.globe} cx="0.42" cy="0.38" r="0.62">
        {glassStops.map(([offset, color]) => <stop key={offset} offset={offset} stopColor={color} />)}
      </radialGradient>
      <clipPath id={ids.clip}><circle cx={cx} cy={gy} r={machine.inner} /></clipPath>
    </defs>

    {!dark && <ellipse cx={cx} cy={y(machine.plinthBottom + 2)} rx={machine.plinthHalf + SHADOW.spread} ry={roundCoordinate(machine.plinthHalf * PLINTH.tilt + SHADOW.depth)}
      fill={colors.strong} fillOpacity={SHADOW.opacity} />}
    <g transform={`translate(0 ${roundCoordinate(shiftY)})`}>
      <path d={machine.plinth} fill={`url(#${ids.paint})`} stroke={metalEdge} strokeWidth={1} />
      <ellipse cx={cx} cy={machine.plinthTop} rx={machine.plinthHalf} ry={roundCoordinate(machine.plinthHalf * PLINTH.tilt)} fill={mixHex(paint, colors.surface, 0.35)} stroke={metalEdge} strokeWidth={1} />
      <path d={machine.base} fill={`url(#${ids.paint})`} stroke={metalEdge} strokeWidth={1} />
    </g>

    <Globe machine={machine} gy={gy} layout={layout} ballPaint={ballPaint} glassEdge={glassEdge} ids={ids} dark={dark} />

    <g transform={`translate(0 ${roundCoordinate(shiftY)})`}>
      <path d={machine.collar} fill={`url(#${ids.chrome})`} stroke={glassEdge} strokeWidth={1.2} />
      <path d={`M${point(cx - machine.collarHalf, machine.collarTop)}A${roundCoordinate(machine.collarHalf)} ${roundCoordinate(machine.collarHalf * COLLAR.tilt)} 0 0 0 ${point(cx + machine.collarHalf, machine.collarTop)}`}
        fill="none" stroke={colors.surface} strokeOpacity={0.8} strokeWidth={1.4} />
      <rect x={roundCoordinate(cx - machine.capHalf)} y={machine.bandTop} width={roundCoordinate(2 * machine.capHalf)} height={CAP.band} rx={3} fill={`url(#${ids.paint})`} stroke={metalEdge} strokeWidth={1} />
      <path d={machine.dome} fill={`url(#${ids.paint})`} stroke={metalEdge} strokeWidth={1} />
      <circle cx={cx} cy={roundCoordinate(machine.knobY)} r={CAP.knob} fill={`url(#${ids.chrome})`} stroke={glassEdge} strokeWidth={1.2} />
    </g>

    <circle cx={cx} cy={plateY} r={PLATE.radius} fill={`url(#${ids.chrome})`} stroke={metalEdge} strokeWidth={1.2} />
    <circle cx={cx} cy={plateY} r={PLATE.radius - 6} fill="none" stroke={glassEdge} strokeWidth={1} />
    <rect x={cx - slotWidth / 2} y={plateY - PLATE.radius + 6} width={slotWidth} height={slotHeight} rx={slotWidth / 2} fill={opening} />
    <rect x={cx - handleWidth / 2} y={plateY - handleHeight / 2 + 6} width={handleWidth} height={handleHeight} rx={handleHeight / 2} fill={`url(#${ids.chrome})`} stroke={metalEdge} strokeWidth={1} />
    <circle cx={cx} cy={plateY + 6} r={PLATE.hub} fill={`url(#${ids.chrome})`} stroke={metalEdge} strokeWidth={1} />

    <rect x={roundCoordinate(chute.x)} y={y(chute.y)} width={roundCoordinate(chute.width)} height={roundCoordinate(chute.height)} rx={8} fill={opening} stroke={metalEdge} strokeWidth={1} />
    <rect x={roundCoordinate(chute.x - 3)} y={y(chute.y - 3)} width={roundCoordinate(chute.width + 6)} height={CHUTE.flap} rx={4} fill={`url(#${ids.chrome})`} stroke={metalEdge} strokeWidth={1} />
    {layout.newestKind >= 0 && <Ball x={cx} y={y(machine.ballY)} r={layout.radius} {...ballPaint[layout.newestKind]} />}
    <rect x={roundCoordinate(chute.x - 4)} y={y(chute.y + chute.height - CHUTE.lip)} width={roundCoordinate(chute.width + 8)} height={CHUTE.lip} rx={4} fill={`url(#${ids.chrome})`} stroke={metalEdge} strokeWidth={1} />

    <TextLines textLines={key.totalText} x={key.x} y={key.top} textColor={colors.strong} />
    {key.rows.map((row) => {
      const center = centeredBaseline(row.top, TYPE_SCALE.body) - TYPE_SCALE.body.size * 0.36;
      return <g key={row.index}>
        <Ball x={key.x + swatchRadius} y={roundCoordinate(center)} r={swatchRadius} {...ballPaint[row.index]} />
        <TextLines textLines={row.label} x={key.x + KEY.swatch + KEY.swatchGap} y={row.top} textColor={colors.body} />
        <TextLines textLines={row.count} x={key.countRight} y={row.top} anchor="end" textColor={colors.strong} />
        <TextLines textLines={row.share} x={key.shareRight} y={roundCoordinate(row.top + (TYPE_SCALE.body.lineSpacing - TYPE_SCALE.small.lineSpacing) / 2)} anchor="end" textColor={colors.muted} />
      </g>;
    })}
    <TextLines textLines={key.note} x={key.x} y={key.noteTop} textColor={colors.muted} />

    {newest && <g>
      <Connector x1={newest.leader.x1} y1={newest.leader.y} x2={newest.leader.x2} y2={newest.leader.y} lineWidth={1.5} dash="dotted" />
      <TextLines textLines={newest.eyebrow} x={key.x} y={newest.top} textColor={colors.muted} />
      <Ball x={key.x + swatchRadius} y={newest.leader.y} r={swatchRadius} {...ballPaint[layout.newestKind]} />
      <TextLines textLines={newest.group} x={key.x + KEY.swatch + KEY.swatchGap} y={newest.top + newest.rowTop} textColor={colors.strong} />
      <TextLines textLines={newest.label} x={key.x} y={newest.top + newest.labelTop} textColor={colors.body} />
    </g>}
  </g>;
}

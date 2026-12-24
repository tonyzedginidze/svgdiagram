import React from "react";
import {
  englishLabels,
  Connector, Surface, TextLines, TYPE_SCALE, evenCeil, mixHex, roundCoordinate, scopedId, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// A carton: its front square, the gap to its neighbor, how far it recedes, and how many stand in one row.
const BOX = Object.freeze({ size: 24, gap: 4, depthX: 15, depthY: -10, perRow: 6, rows: 3, tape: 5 });
// The belt: how far its top recedes, where cartons stand on it, its edge, and the loop with its drums and rollers.
const BELT = Object.freeze({ depthX: 30, depthY: -20, setbackX: 7, setbackY: -5, edge: 7, loop: 30, roller: 8, rollerPitch: 34, drum: 15 });
const ZONE = Object.freeze({ inset: 16, divider: 3 });
// The frame carrying the belt: its legs and the floor they stand on.
const FRAME = Object.freeze({ leg: 7, height: 36, foot: 18, floor: 5, apron: 22 });
// A stage sign on its post, and the clearance kept above the tallest stack.
const SIGN = Object.freeze({ paddingX: 14, paddingY: 9, gap: 1, maxWidth: 150, clearance: 26, post: 3 });
const FLOW = Object.freeze({ gap: 14, length: 40 });
const NOTE = Object.freeze({ top: 16, maxWidth: 520 });
const PADDING = 24;

export function layoutConveyor({ stages, unit }, measureText, localize = englishLabels) {
  const signs = stages.map((stage) => {
    const name = wrapLines(stage.name, { style: TYPE_SCALE.title, maxWidth: SIGN.maxWidth, wordCap: SIGN.maxWidth + 30, measureText });
    const detail = wrapLines(unit ? `${unit}: ${stage.count}` : String(stage.count), { style: TYPE_SCALE.small, maxWidth: SIGN.maxWidth, wordCap: SIGN.maxWidth + 30, measureText });
    return { name, detail, width: Math.max(name.width, detail.width) + 2 * SIGN.paddingX, height: name.height + SIGN.gap + detail.height + 2 * SIGN.paddingY };
  });
  const rowWidth = BOX.perRow * BOX.size + (BOX.perRow - 1) * BOX.gap;
  const zoneWidth = evenCeil(Math.max(rowWidth + 2 * ZONE.inset + BOX.depthX, ...signs.map((sign) => sign.width + 12)));
  const signHeight = evenCeil(Math.max(...signs.map((sign) => sign.height)));

  const beltLeft = PADDING + BELT.drum;
  const signTop = PADDING;
  const beltY = signTop + signHeight + SIGN.clearance + BOX.rows * BOX.size - BOX.depthY - BELT.setbackY;
  const beltRight = beltLeft + stages.length * zoneWidth;

  const zones = stages.map((stage, index) => {
    const left = beltLeft + index * zoneWidth, right = left + zoneWidth;
    const sign = signs[index];
    const centerX = roundCoordinate(left + zoneWidth / 2 + BELT.depthX / 2);
    // Cartons queue against the end of their zone, bottom row first, and are painted back to front.
    const boxes = Array.from({ length: stage.count }, (_, unitIndex) => {
      const row = Math.floor(unitIndex / BOX.perRow), column = unitIndex % BOX.perRow;
      return {
        row,
        x: right - ZONE.inset - BOX.depthX - (column + 1) * BOX.size - column * BOX.gap + BELT.setbackX,
        y: beltY + BELT.setbackY - (row + 1) * BOX.size,
      };
    }).sort((a, b) => a.row - b.row || a.x - b.x);
    return {
      index, left, right, centerX, boxes,
      sign: { ...sign, x: roundCoordinate(centerX - sign.width / 2), y: signTop, height: signHeight },
    };
  });

  const loopBottom = beltY + BELT.edge + BELT.loop;
  const floorY = loopBottom + FRAME.height;
  const total = stages.reduce((sum, stage) => sum + stage.count, 0);
  const note = wrapLines(localize("{0}. {1} in progress in total.", [unit ? localize("One carton per unit, counted in {0}", [unit]) : localize("One carton per unit"), total]), { style: TYPE_SCALE.small, maxWidth: NOTE.maxWidth, measureText });
  const noteY = floorY + FRAME.floor + NOTE.top;
  const flowX = beltRight + BELT.depthX + FLOW.gap;

  return {
    width: evenCeil(flowX + FLOW.length + PADDING),
    height: evenCeil(noteY + note.height + PADDING),
    beltLeft, beltRight, beltY, loopBottom, floorY, zoneWidth, zones,
    flow: { x: flowX, y: roundCoordinate(beltY + BELT.depthY / 2) },
    note: { textLines: note, x: beltLeft - BELT.drum, y: noteY },
  };
}

const polygon = (points) => points.map(([x, y]) => `${roundCoordinate(x)},${roundCoordinate(y)}`).join(" ");

function Carton({ x, y, tones }) {
  const right = x + BOX.size, bottom = y + BOX.size, back = ([px, py]) => [px + BOX.depthX, py + BOX.depthY];
  const tapeX = x + (BOX.size - BOX.tape) / 2;
  return <g>
    <polygon points={polygon([[right, y], back([right, y]), back([right, bottom]), [right, bottom]])} fill={tones.side} />
    <polygon points={polygon([[x, y], [right, y], back([right, y]), back([x, y])])} fill={tones.top} />
    <polygon points={polygon([[tapeX, y], [tapeX + BOX.tape, y], back([tapeX + BOX.tape, y]), back([tapeX, y])])} fill={tones.tape} />
    <rect x={x} y={y} width={BOX.size} height={BOX.size} fill={tones.front} />
    <rect x={tapeX} y={y} width={BOX.tape} height={9} fill={tones.tape} />
    <rect x={x} y={y} width={BOX.size} height={1} fill={tones.glint} opacity={0.5} />
    <rect x={x} y={bottom - 1} width={BOX.size} height={1} fill={tones.side} opacity={0.6} />
  </g>;
}

export function ConveyorBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const accent = options.accent ?? colors.accent;
  const [light, dark] = theme.mode === "dark" ? [colors.strong, colors.surface] : [colors.surface, colors.strong];
  const { beltLeft, beltRight, beltY, loopBottom, floorY, zones } = layout;

  const rubber = mixHex(colors.muted, colors.strong, 0.35);
  const rubberTop = mixHex(rubber, light, 0.3);
  const steel = mixHex(colors.line, colors.muted, 0.35);
  const cartonTones = { front: accent, top: mixHex(accent, light, 0.38), side: mixHex(accent, dark, 0.3), tape: mixHex(accent, light, 0.62), glint: light };
  const back = ([x, y]) => [x + BELT.depthX, y + BELT.depthY];
  const loopTop = beltY + BELT.edge, loopMiddle = loopTop + BELT.loop / 2;
  const rollerCount = Math.max(1, Math.floor((beltRight - beltLeft) / BELT.rollerPitch));
  const rollerGradient = scopedId("conveyor-roller", [steel, light]);
  const legs = [...zones.map((zone) => zone.left + 10), beltRight - 10 - FRAME.leg];

  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} border={false} />
    <defs>
      <radialGradient id={rollerGradient} cx={0.38} cy={0.34} r={0.8}>
        <stop offset={0} stopColor={mixHex(steel, light, 0.6)} /><stop offset={1} stopColor={mixHex(steel, dark, 0.2)} />
      </radialGradient>
    </defs>

    <rect x={beltLeft - BELT.drum - FRAME.apron} y={floorY} width={beltRight - beltLeft + 2 * BELT.drum + 2 * FRAME.apron + BELT.depthX} height={FRAME.floor} rx={2} fill={mixHex(colors.edge, colors.line, 0.5)} />
    {legs.map((x) => <g key={x}>
      <rect x={x} y={loopMiddle} width={FRAME.leg} height={floorY - loopMiddle} fill={steel} />
      <rect x={x - (FRAME.foot - FRAME.leg) / 2} y={floorY - 4} width={FRAME.foot} height={4} rx={1.5} fill={mixHex(steel, dark, 0.2)} />
    </g>)}

    {zones.map((zone) => <rect key={zone.index} x={zone.centerX - SIGN.post / 2} y={zone.sign.y + zone.sign.height} width={SIGN.post} height={beltY + BELT.depthY - zone.sign.y - zone.sign.height} fill={steel} />)}

    <polygon points={polygon([[beltLeft, beltY], [beltRight, beltY], back([beltRight, beltY]), back([beltLeft, beltY])])} fill={rubberTop} />
    {zones.slice(1).map((zone) => <polygon key={zone.index} points={polygon([[zone.left, beltY], [zone.left + ZONE.divider, beltY], back([zone.left + ZONE.divider, beltY]), back([zone.left, beltY])])} fill={light} opacity={0.55} />)}
    <polygon points={polygon([[beltRight, beltY], back([beltRight, beltY]), back([beltRight, beltY + BELT.edge]), [beltRight, beltY + BELT.edge]])} fill={mixHex(rubber, dark, 0.3)} />
    <rect x={beltLeft} y={beltY} width={beltRight - beltLeft} height={BELT.edge} fill={rubber} />
    <rect x={beltLeft} y={beltY} width={beltRight - beltLeft} height={1} fill={light} opacity={0.35} />

    <rect x={beltLeft - BELT.drum} y={loopTop} width={beltRight - beltLeft + 2 * BELT.drum} height={BELT.loop} rx={BELT.loop / 2} fill={mixHex(colors.soft, colors.edge, 0.6)} stroke={rubber} strokeWidth={4} />
    {Array.from({ length: rollerCount + 1 }, (_, roller) => {
      const x = roundCoordinate(beltLeft + ((beltRight - beltLeft) * roller) / rollerCount);
      const radius = roller === 0 || roller === rollerCount ? BELT.drum - 4 : BELT.roller;
      return <g key={roller}>
        <circle cx={x} cy={loopMiddle} r={radius} fill={`url(#${rollerGradient})`} />
        <circle cx={x} cy={loopMiddle} r={2} fill={mixHex(steel, dark, 0.35)} />
      </g>;
    })}

    {zones.map((zone) => <g key={zone.index}>
      {zone.boxes.map((box, index) => <Carton key={index} x={box.x} y={box.y} tones={cartonTones} />)}
    </g>)}

    {zones.map((zone) => <g key={zone.index}>
      <Surface x={zone.sign.x} y={zone.sign.y} width={zone.sign.width} height={zone.sign.height} />
      <TextLines textLines={zone.sign.name} x={zone.centerX} y={zone.sign.y + SIGN.paddingY} anchor="middle" textColor={colors.strong} />
      <TextLines textLines={zone.sign.detail} x={zone.centerX} y={zone.sign.y + SIGN.paddingY + zone.sign.name.height + SIGN.gap} anchor="middle" textColor={colors.muted} />
    </g>)}

    <Connector x1={layout.flow.x} y1={layout.flow.y} x2={layout.flow.x + FLOW.length} y2={layout.flow.y} lineWidth={2} head />
    <TextLines textLines={layout.note.textLines} x={layout.note.x} y={layout.note.y} textColor={colors.muted} />
  </g>;
}

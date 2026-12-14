import React from "react";
import {
  Connector, Surface, TextLines, TYPE_SCALE, accentTint, evenCeil, mixHex, roundCoordinate, scopedId, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// One storey: its clear height and the slab under it.
const FLOOR = Object.freeze({ height: 62, slab: 6 });
// The building shell: its outer walls, the roof and its overhang, the ground slab, and the machine housings on the roof.
const SHELL = Object.freeze({ wall: 10, roof: 12, eave: 12, ground: 10, apron: 26, machine: { width: 34, height: 14, wheel: 5 } });
// The wall panel naming each floor: its number column and text insets.
const LEVELS = Object.freeze({ number: 22, paddingX: 14, maxWidth: 130 });
// A shaft and the pier between two shafts, with its guide rails.
const SHAFT = Object.freeze({ width: 96, pier: 12, rail: 6 });
// A car: its inset in the shaft, height, header and the gap between its doors.
const CAR = Object.freeze({ inset: 12, height: 46, header: 9, radius: 4, door: 5, halo: 4 });
const NAME = Object.freeze({ top: 12, maxWidth: SHAFT.width + SHAFT.pier - 10, wordCap: 220 });
const KEY = Object.freeze({ top: 18, swatch: { width: 16, height: 18 }, gap: 8, between: 26, maxWidth: 200 });
const PADDING = 24;

export function layoutElevators({ levels, rows, currentLabel, targetLabel }, measureText) {
  const levelNames = levels.map((level) => wrapLines(level.name, { style: TYPE_SCALE.title, maxWidth: LEVELS.maxWidth, wordCap: LEVELS.maxWidth + 40, measureText }));
  const levelNumbers = levels.map((_, index) => wrapLines(String(index + 1), { style: TYPE_SCALE.smallStrong, maxWidth: 30, measureText }));
  const names = rows.map((row) => wrapLines(row.name, { style: TYPE_SCALE.smallStrong, maxWidth: NAME.maxWidth, wordCap: NAME.wordCap, measureText }));
  const shaftWidth = evenCeil(Math.max(SHAFT.width, ...names.map((name) => name.width + 10 - SHAFT.pier)));
  const panelWidth = evenCeil(LEVELS.paddingX + LEVELS.number + Math.max(...levelNames.map((name) => name.width)) + LEVELS.paddingX);
  const storey = FLOOR.height + FLOOR.slab;

  const shell = { x: PADDING + SHELL.eave, y: PADDING + SHELL.machine.height + SHELL.roof };
  shell.width = SHELL.wall + panelWidth + SHAFT.pier + rows.length * (shaftWidth + SHAFT.pier) - SHAFT.pier + SHELL.wall;
  shell.height = levels.length * storey - FLOOR.slab;
  shell.bottom = shell.y + shell.height;
  const panel = { x: shell.x + SHELL.wall, width: panelWidth };
  // Floors count up from the ground: the first level is the lowest storey.
  const floorTop = (index) => shell.bottom - index * storey - FLOOR.height;
  const floors = levels.map((_, index) => ({
    index, top: floorTop(index), name: levelNames[index], number: levelNumbers[index],
  }));

  const levelIndex = Object.fromEntries(levels.map((level, index) => [level.name, index]));
  const carTop = (index) => floorTop(index) + FLOOR.height - CAR.height;
  const shafts = rows.map((row, index) => {
    const x = panel.x + panel.width + SHAFT.pier + index * (shaftWidth + SHAFT.pier);
    const current = levelIndex[row.currentLevel], target = row.targetLevel === undefined ? undefined : levelIndex[row.targetLevel];
    return {
      index, x, centerX: x + shaftWidth / 2, name: names[index],
      car: { x: x + CAR.inset, y: carTop(current), width: shaftWidth - 2 * CAR.inset },
      target: target === undefined ? null : { y: carTop(target), reached: target === current },
    };
  });

  const groundY = shell.bottom;
  const namesTop = groundY + SHELL.ground + NAME.top;
  const namesBottom = namesTop + Math.max(...shafts.map((shaft) => shaft.name.height));
  const keyText = (label) => wrapLines(label, { style: TYPE_SCALE.small, maxWidth: KEY.maxWidth, measureText });
  const keyTop = namesBottom + KEY.top;
  const entries = [{ kind: "current", text: keyText(currentLabel) }, ...(targetLabel === undefined ? [] : [{ kind: "target", text: keyText(targetLabel) }])];
  let cursor = shell.x;
  const key = entries.map((entry) => {
    const x = cursor;
    cursor += KEY.swatch.width + KEY.gap + entry.text.width + KEY.between;
    return { ...entry, x, y: keyTop };
  });
  const keyHeight = Math.max(KEY.swatch.height, ...entries.map((entry) => entry.text.height));

  return {
    width: evenCeil(Math.max(shell.x + shell.width + SHELL.eave, cursor - KEY.between) + PADDING),
    height: evenCeil(keyTop + keyHeight + PADDING),
    shell, panel, floors, shafts, shaftWidth, groundY, namesTop, key, keyHeight, storey,
  };
}

function Car({ x, y, width, tones, gradient }) {
  const doorTop = y + CAR.header + 2, doorHeight = CAR.height - CAR.header - 4;
  const doorWidth = (width - 3 * CAR.door) / 2;
  return <g>
    <rect x={x} y={y} width={width} height={CAR.height} rx={CAR.radius} fill={`url(#${gradient})`} />
    <rect x={x} y={y} width={width} height={CAR.header} rx={CAR.radius} fill={tones.header} />
    <rect x={x} y={y + CAR.header - 3} width={width} height={3} fill={tones.header} />
    <rect x={x + 1} y={y + 1} width={width - 2} height={1.5} rx={0.75} fill={tones.glint} opacity={0.5} />
    <circle cx={roundCoordinate(x + width / 2)} cy={y + CAR.header / 2} r={1.8} fill={tones.glint} />
    {[0, 1].map((door) => <rect key={door} x={roundCoordinate(x + CAR.door + door * (doorWidth + CAR.door))} y={doorTop} width={roundCoordinate(doorWidth)} height={doorHeight} rx={1.5} fill={tones.door} />)}
  </g>;
}

function TargetOutline({ x, y, width, color, fill }) {
  return <rect x={x} y={y} width={width} height={CAR.height} rx={CAR.radius} fill={fill} stroke={color} strokeWidth={1.5} strokeDasharray="5 3" />;
}

export function ElevatorBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const accent = options.accent ?? colors.accent;
  const [light, dark] = theme.mode === "dark" ? [colors.strong, colors.surface] : [colors.surface, colors.strong];
  const { shell, panel, floors, shafts, shaftWidth, groundY } = layout;

  const concrete = mixHex(colors.line, colors.muted, 0.3);
  const slab = mixHex(concrete, light, 0.2);
  const shaftBack = mixHex(colors.soft, colors.edge, 0.7);
  const carTones = { header: mixHex(accent, dark, 0.28), door: mixHex(accent, light, 0.32), glint: light };
  const carGradient = scopedId("elevator-car", [accent, light]);
  const targetFill = accentTint(accent, theme);
  const shaftTop = shell.y, shaftHeight = shell.height;

  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} border={false} />
    <defs>
      <linearGradient id={carGradient} x1={0} y1={0} x2={0} y2={1}>
        <stop offset={0} stopColor={mixHex(accent, light, 0.16)} /><stop offset={1} stopColor={accent} />
      </linearGradient>
    </defs>

    <rect x={shell.x} y={shell.y} width={shell.width} height={shell.height} fill={colors.surface} />
    {shafts.map((shaft) => <g key={shaft.index}>
      <rect x={shaft.x} y={shaftTop} width={shaftWidth} height={shaftHeight} fill={shaftBack} />
      <rect x={shaft.x} y={shaftTop} width={shaftWidth} height={5} fill={dark} opacity={0.06} />
      {[SHAFT.rail, shaftWidth - SHAFT.rail - 1.5].map((offset) => <rect key={offset} x={shaft.x + offset} y={shaftTop} width={1.5} height={shaftHeight} fill={colors.line} />)}
      {floors.slice(1).map((floor) => <rect key={floor.index} x={shaft.x} y={floor.top + FLOOR.height} width={shaftWidth} height={1} fill={colors.line} opacity={0.6} />)}
      <rect x={shaft.centerX - 0.75} y={shaftTop} width={1.5} height={shaft.car.y - shaftTop} fill={colors.muted} />
    </g>)}

    {floors.slice(1).map((floor) => <rect key={floor.index} x={panel.x} y={floor.top + FLOOR.height} width={panel.width + SHAFT.pier} height={FLOOR.slab} fill={slab} />)}
    {floors.map((floor) => <g key={floor.index}>
      <TextLines textLines={floor.number} x={panel.x + LEVELS.paddingX} y={roundCoordinate(floor.top + (FLOOR.height - floor.number.height) / 2)} textColor={colors.muted} />
      <TextLines textLines={floor.name} x={panel.x + LEVELS.paddingX + LEVELS.number} y={roundCoordinate(floor.top + (FLOOR.height - floor.name.height) / 2)} textColor={colors.strong} />
    </g>)}

    <rect x={shell.x} y={shell.y} width={SHELL.wall} height={shell.height} fill={concrete} />
    <rect x={shell.x + shell.width - SHELL.wall} y={shell.y} width={SHELL.wall} height={shell.height} fill={concrete} />
    {shafts.map((shaft) => <rect key={shaft.index} x={shaft.x - SHAFT.pier} y={shell.y} width={SHAFT.pier} height={shell.height} fill={concrete} />)}
    {shafts.map((shaft) => <rect key={shaft.index} x={shaft.x - SHAFT.pier} y={shell.y} width={2} height={shell.height} fill={light} opacity={0.3} />)}

    {shafts.map((shaft) => <g key={shaft.index}>
      {shaft.target && !shaft.target.reached ? <TargetOutline x={shaft.car.x} y={shaft.target.y} width={shaft.car.width} color={accent} fill={targetFill} /> : null}
      {shaft.target && !shaft.target.reached ? <Connector x1={shaft.centerX} y1={shaft.car.y - 5} x2={shaft.centerX} y2={shaft.target.y + CAR.height + 4} color={accent} lineWidth={2} head /> : null}
      {shaft.target?.reached ? <rect x={shaft.car.x - CAR.halo} y={shaft.car.y - CAR.halo} width={shaft.car.width + 2 * CAR.halo} height={CAR.height + CAR.halo} rx={CAR.radius + 2} fill="none" stroke={accent} strokeWidth={1.5} strokeDasharray="5 3" /> : null}
      <Car x={shaft.car.x} y={shaft.car.y} width={shaft.car.width} tones={carTones} gradient={carGradient} />
      <rect x={shaft.centerX - SHELL.machine.width / 2} y={shell.y - SHELL.roof - SHELL.machine.height} width={SHELL.machine.width} height={SHELL.machine.height} rx={3} fill={mixHex(concrete, dark, 0.18)} />
      <circle cx={shaft.centerX} cy={shell.y - SHELL.roof - SHELL.machine.height / 2} r={SHELL.machine.wheel} fill={mixHex(concrete, light, 0.45)} />
      <TextLines textLines={shaft.name} x={shaft.centerX} y={layout.namesTop} anchor="middle" textColor={colors.strong} />
    </g>)}

    <rect x={shell.x - SHELL.eave} y={shell.y - SHELL.roof} width={shell.width + 2 * SHELL.eave} height={SHELL.roof} rx={2} fill={mixHex(concrete, dark, 0.12)} />
    <rect x={shell.x - SHELL.eave} y={shell.y - SHELL.roof} width={shell.width + 2 * SHELL.eave} height={1.5} fill={light} opacity={0.4} />
    <rect x={shell.x - SHELL.apron} y={groundY} width={shell.width + 2 * SHELL.apron} height={SHELL.ground} rx={2} fill={mixHex(colors.edge, colors.line, 0.6)} />

    {layout.key.map((entry) => <g key={entry.kind}>
      {entry.kind === "current"
        ? <rect x={entry.x} y={entry.y} width={KEY.swatch.width} height={KEY.swatch.height} rx={3} fill={accent} />
        : <rect x={entry.x + 0.75} y={entry.y + 0.75} width={KEY.swatch.width - 1.5} height={KEY.swatch.height - 1.5} rx={3} fill={targetFill} stroke={accent} strokeWidth={1.5} strokeDasharray="4 2.5" />}
      <TextLines textLines={entry.text} x={entry.x + KEY.swatch.width + KEY.gap} y={roundCoordinate(entry.y + (KEY.swatch.height - entry.text.height) / 2)} textColor={colors.body} />
    </g>)}
  </g>;
}

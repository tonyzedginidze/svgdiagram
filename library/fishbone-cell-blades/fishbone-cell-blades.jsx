import React from "react";
import {
  englishLabels,
  Connector, Surface, TYPE_SCALE, TextLines, TitleBlock, accentShade, accentTint, amountFormatter, evenCeil, layoutVoronoiTreemap, measureLines, mixHex, offsetBand,
  roundCoordinate, roundedPolygonPath, spreadLabels, styleGeometry, styleText, sumAmounts, useTheme, wrapLines, wrapTitleBlock,
} from "svgdiagram-ai/kit";

// Wrap widths of cause labels, category names and the effect, and the widest a long word may push one.
const TEXT = Object.freeze({ label: 140, name: 140, effect: 150, wordCap: 375 });
// A blade stands gap px off the spine, leans back by slope of its height and tapers to taper of its base. The largest
// category's base is maxBase wide; every blade's area is its total on that one scale. Labels stack labelGap apart in a
// column clearance from the previous blade, and the blade is at least minHeight tall.
const BLADE = Object.freeze({ gap: 8, slope: 0.45, taper: 0.5, maxBase: 150, minHeight: 150, labelGap: 6, clearance: 22, nameGap: 8, seed: 1, cellLine: 1.5, faintest: 0.8, deepest: 0.15 });
// A cause's label column ends run px left of its blade; a leader runs from textGap past the label to a dot in the cell.
const LEADER = Object.freeze({ run: 18, textGap: 4, countGap: 6, dot: 2.5 });
const SPINE = Object.freeze({ half: 4 });
const HEAD = Object.freeze({ neck: 26, padX: 16, padY: 12, nose: 0.55, radius: 8, rim: 10, lineGap: 4 });
const NOTE = Object.freeze({ gap: 10 });

const polygonPath = (points) => `M${points.map((point) => point.join(" ")).join("L")}Z`;

// One category's blade, cells and label stack in coordinates from where its base meets the spine at its right end.
function bladeLayout(group, { height, slope, base, direction }) {
  const top = BLADE.gap, end = BLADE.gap + height, tip = base * BLADE.taper, lean = height * slope;
  const away = [[0, top], [-lean, end], [-lean - tip, end], [-base, top]];
  const outline = away.map(([x, a]) => [x, direction * a]);
  const cells = layoutVoronoiTreemap({ items: group.members.map((cause, index) => ({ id: String(index), value: cause.count })), outline, seed: BLADE.seed });
  const cellOf = (index) => cells.find((cell) => cell.id === String(index));
  const tops = spreadLabels(group.members.map((cause, index) => ({ center: Math.abs(cellOf(index).labelPoint[1]), height: cause.rowHeight })), { top, bottom: end, gap: BLADE.labelGap });
  const labelRight = Math.min(-base, -lean - tip) - LEADER.run;
  return {
    outline, lean, tip, end,
    labels: group.members.map((cause, index) => ({
      cause, cell: cellOf(index), top: tops[index], left: labelRight - cause.rowWidth, right: labelRight,
    })),
  };
}

export function layoutCellBlades({ effect, unit, categories, causes }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const total = sumAmounts(causes.map((cause) => cause.count));
  const format = amountFormatter(causes.map((cause) => cause.count), undefined, localize.language);
  const counted = localize.countedUnit(unit);
  const groups = categories.map((name) => {
    const members = causes.filter((cause) => cause.category === name).map((cause) => {
      const label = wrapLines(cause.label, { style: TYPE_SCALE.body, maxWidth: TEXT.label, wordCap: TEXT.wordCap, measureText });
      const countBlock = measureLines([format(cause.count)], { style: TYPE_SCALE.bodyStrong, measureText });
      return { ...cause, label, countBlock, rowHeight: Math.max(label.height, countBlock.height), rowWidth: label.width + LEADER.countGap + countBlock.width };
    });
    const sum = sumAmounts(members.map((cause) => cause.count));
    return {
      members, sum,
      name: wrapLines(name, { style: style.title, maxWidth: TEXT.name, wordCap: TEXT.wordCap, measureText }),
      sumBlock: measureLines([counted.format(format(sum))], { style: TYPE_SCALE.small, measureText }),
    };
  });
  const largest = Math.max(...groups.map((group) => group.sum));
  const height = Math.max(BLADE.minHeight, ...groups.map((group) => sumAmounts(group.members.map((cause) => cause.rowHeight)) + BLADE.labelGap * (group.members.length + 1)));
  const blades = groups.map((group, index) => ({
    group, direction: index % 2 === 0 ? -1 : 1,
    ...bladeLayout(group, { height, slope: BLADE.slope, base: BLADE.maxBase * group.sum / largest, direction: index % 2 === 0 ? -1 : 1 }),
  }));
  const nameHeight = Math.max(...groups.map((group) => group.name.height + group.sumBlock.height));
  const nameCenter = (blade) => -blade.lean - blade.tip / 2;
  const nameHalf = (blade) => Math.max(blade.group.name.width, blade.group.sumBlock.width) / 2;

  const columns = Array.from({ length: Math.ceil(blades.length / 2) }, (_, column) => [column * 2, column * 2 + 1].filter((index) => index < blades.length).map((index) => blades[index]));
  const rootXs = [];
  columns.forEach((members, column) => {
    const previous = columns[column - 1], previousRoot = rootXs[column - 1];
    const needs = members.flatMap((blade) => [
      ...blade.labels.map((label) => (previous
        ? previousRoot - Math.max(0, label.top - BLADE.gap) * BLADE.slope + BLADE.clearance - label.left
        : padding - label.left)),
      previous
        ? previousRoot + Math.max(...previous.map((other) => nameCenter(other) + nameHalf(other))) + nameHalf(blade) + BLADE.clearance - nameCenter(blade)
        : padding + nameHalf(blade) - nameCenter(blade),
    ]);
    rootXs.push(Math.ceil(Math.max(...needs)));
  });

  const effectBlock = wrapTitleBlock({ title: effect.label, description: effect.description }, { maxWidth: TEXT.effect, wordCap: TEXT.wordCap, measureText, style });
  const totalBlock = measureLines([counted.format(format(total))], { style: TYPE_SCALE.bodyStrong, measureText });
  const headHalf = Math.ceil(Math.max(SPINE.half + HEAD.rim, (totalBlock.height + HEAD.lineGap + effectBlock.height) / 2 + HEAD.padY));
  const headBackX = rootXs.at(-1) + HEAD.neck;
  const headLength = Math.ceil(HEAD.padX * 2 + Math.max(effectBlock.width, totalBlock.width) + headHalf * HEAD.nose);
  const spineY = Math.round(padding + Math.max(nameHeight + BLADE.nameGap + BLADE.gap + height, headHalf));
  const width = evenCeil(headBackX + headLength + padding);
  const note = measureLines([localize("Areas to scale · {0}", [unit])], { style: TYPE_SCALE.small, measureText });

  const placed = blades.map((blade, index) => {
    const rootX = rootXs[Math.floor(index / 2)], { direction } = blade;
    const page = ([x, y]) => [roundCoordinate(rootX + x), roundCoordinate(spineY + y)];
    const nameEdge = spineY + direction * (blade.end + BLADE.nameGap);
    return {
      outline: polygonPath(blade.outline.map(page)), shades: blade.labels.map((_, row) => (blade.labels.length > 1 ? row / (blade.labels.length - 1) : 0.5)),
      cells: blade.labels.map((label) => polygonPath(label.cell.polygon.map(page))),
      labels: blade.labels.map((label) => {
        const centerAway = label.top + label.cause.rowHeight / 2, y = roundCoordinate(spineY + direction * centerAway);
        const right = roundCoordinate(rootX + label.right);
        return {
          cause: label.cause, countX: right, labelX: roundCoordinate(right - label.cause.countBlock.width - LEADER.countGap),
          labelY: roundCoordinate(y - label.cause.label.height / 2), countY: roundCoordinate(y - label.cause.countBlock.height / 2),
          leader: { from: [roundCoordinate(right + LEADER.textGap), y], to: page(label.cell.labelPoint) },
        };
      }),
      name: blade.group.name, sumBlock: blade.group.sumBlock, nameX: roundCoordinate(rootX + nameCenter(blade)),
      nameY: direction < 0 ? nameEdge - blade.group.name.height - blade.group.sumBlock.height : nameEdge,
    };
  });

  return {
    width, height: evenCeil(Math.max(spineY * 2, spineY + headHalf + NOTE.gap + note.height + padding)),
    spineY, blades: placed, effectBlock, totalBlock, note, headBackX, headHalf,
    noteX: width - padding, noteY: spineY + headHalf + NOTE.gap,
    spine: polygonPath(offsetBand([[padding, spineY], [headBackX + HEAD.rim, spineY]], SPINE.half).points),
    head: roundedPolygonPath([
      [headBackX, spineY - headHalf], [headBackX + headLength - headHalf * HEAD.nose, spineY - headHalf], [headBackX + headLength, spineY],
      [headBackX + headLength - headHalf * HEAD.nose, spineY + headHalf], [headBackX, spineY + headHalf],
    ], HEAD.radius),
  };
}

export function CellBladesBody({ layout, options }) {
  const theme = useTheme();
  const { colors } = theme;
  const accent = options.accent ?? colors.accent;
  const shade = (position) => mixHex(accent, colors.surface, BLADE.faintest - (BLADE.faintest - BLADE.deepest) * position);
  const { spineY, headBackX, effectBlock, totalBlock } = layout;
  const textX = headBackX + HEAD.padX;
  const textTop = roundCoordinate(spineY - (totalBlock.height + HEAD.lineGap + effectBlock.height) / 2);
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} />
    <path d={layout.spine} fill={mixHex(colors.line, colors.muted, 0.45)} />
    {layout.blades.map((blade, index) => <g key={index}>
      {blade.cells.map((cell, row) => <path key={row} d={cell} fill={shade(blade.shades[row])} stroke={colors.surface} strokeWidth={BLADE.cellLine} strokeLinejoin="round" />)}
      <path d={blade.outline} fill="none" stroke={accentShade(accent, theme)} strokeWidth={1} strokeLinejoin="round" />
    </g>)}
    {layout.blades.map((blade, index) => <g key={index}>
      {blade.labels.map((label, row) => <g key={row}>
        <Connector x1={label.leader.from[0]} y1={label.leader.from[1]} x2={label.leader.to[0]} y2={label.leader.to[1]} color={colors.muted} lineWidth={1} />
        <circle cx={label.leader.to[0]} cy={label.leader.to[1]} r={LEADER.dot} fill={colors.surface} stroke={colors.strong} strokeWidth={1} />
        <TextLines textLines={label.cause.label} x={label.labelX} y={label.labelY} anchor="end" />
        <TextLines textLines={label.cause.countBlock} x={label.countX} y={label.countY} anchor="end" textColor={colors.strong} />
      </g>)}
      <TextLines textLines={blade.name} x={blade.nameX} y={blade.nameY} anchor="middle" textColor={colors.strong} />
      <TextLines textLines={blade.sumBlock} x={blade.nameX} y={blade.nameY + blade.name.height} anchor="middle" textColor={colors.muted} />
    </g>)}
    <path d={layout.head} fill={accentTint(accent, theme)} stroke={accent} strokeWidth={1.5} strokeLinejoin="round" />
    <TextLines textLines={totalBlock} x={textX} y={textTop} textColor={accentShade(accent, theme)} />
    <TitleBlock titleBlock={effectBlock} x={textX} y={textTop + totalBlock.height + HEAD.lineGap} />
    <TextLines textLines={layout.note} x={layout.noteX} y={layout.noteY} anchor="end" textColor={colors.muted} />
  </g>;
}

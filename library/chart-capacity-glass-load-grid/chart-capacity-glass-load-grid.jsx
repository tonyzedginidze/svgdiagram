import React from "react";
import {
  englishLabels,
  LegendItem,
  STATUS_TONES,
  SolidShadow,
  StyleSolid,
  Surface,
  TYPE_SCALE,
  TextLines,
  accentShade,
  accentTint,
  amountFormatter,
  boxFaces,
  contactShadow,
  evenCeil,
  measureLegendItem,
  measureLines,
  roundCoordinate,
  scopedId,
  styleGeometry,
  sumAmounts,
  useTheme,
  wrapLines,
} from "svgdiagram-ai/kit";

// One capacity box per crossing: its width across the page, its shallow depth, and how far the booked column inside
// stands in from the glass on every side, so it reads as held inside the box.
const CELL = Object.freeze({ width: 32, depth: 16, inset: 4, contactSpread: 0.6 });
// Page pixels one unit of depth moves right and up: a front-on oblique view, so every front face stays a rectangle and
// each period's boxes line up straight down the page.
const OBLIQUE = Object.freeze({ x: 0.5, y: 0.5 });
// The page height of the largest booked or available amount; every box and column shares this one scale from zero.
const PLOT = Object.freeze({ height: 64 });
// The minimum gap between neighbouring boxes past their depth, and the clearance kept between labels in one column.
const COLUMN = Object.freeze({ gap: 12, textGap: 8 });
// Each resource's shelf: its front face (holding the booked amounts), its overhang past the outer boxes, and its margin
// behind and in front of them.
const SHELF = Object.freeze({ thickness: 18, side: 8, back: 2, front: 4 });
// The plinth holding each period's totals: its padding around the two text lines, and the inset of an over-capacity
// tint around a total.
const PLINTH = Object.freeze({ pad: 6, chipX: 5, chipY: 2, chipRadius: 4 });
// Gaps between rows, under the header, above an excess column for its label, and before the key.
const GAP = Object.freeze({ row: 14, header: 8, excess: 3, key: 16, keyItem: 20 });
// The resource names and totals on the left.
const LABEL = Object.freeze({ maxWidth: 132, gap: 14, lineGap: 2 });
const KEY = Object.freeze({ maxWidth: 160 });

const lines = (text, style, measureText) => measureLines([text], { style, measureText });

function obliqueProjection(originX, baseY) {
  return ([u, v, z]) => [roundCoordinate(originX + u + (CELL.depth - v) * OBLIQUE.x), roundCoordinate(baseY - (CELL.depth - v) * OBLIQUE.y - z)];
}

// A booked column stands inside its box on the inset footprint. Every column is one shared full-height prototype
// (columnPrototype) placed with its top at the column's top and clipped to the column's own silhouette, so dozens of
// columns stay within the markup budget.
const columnFootprint = (u) => [[u + CELL.inset, CELL.inset], [u + CELL.width - CELL.inset, CELL.inset], [u + CELL.width - CELL.inset, CELL.depth - CELL.inset], [u + CELL.inset, CELL.depth - CELL.inset]];

function bookedColumn(project, u, bottom, top) {
  const [[u0, v0], [u1], , [, v1]] = columnFootprint(u);
  const [x, y] = project([u, CELL.depth, top]);
  return {
    x, y,
    clip: [[u0, v1, bottom], [u1, v1, bottom], [u1, v0, bottom], [u1, v0, top], [u0, v0, top], [u0, v1, top]].map(project),
  };
}

const columnPrototype = () => boxFaces(obliqueProjection(0, 0), [CELL.inset, CELL.inset, -PLOT.height], [CELL.width - CELL.inset * 2, CELL.depth - CELL.inset * 2, PLOT.height]);

const slabFaces = (project, span, thickness) => boxFaces(project, [span.start, -SHELF.back, -thickness], [span.end - span.start, CELL.depth + SHELF.back + SHELF.front, thickness]);

export function layoutLoadGrid({ rows, columns, cells, unit, valueLabel, capacityLabel, excessLabel, totalLabel }, measureText, options, localize = englishLabels) {
  const pad = styleGeometry(options).padding;
  const byPlace = new Map(cells.map((cell) => [`${cell.row}:${cell.column}`, cell]));
  const cellAt = (row, column) => byPlace.get(`${row}:${column}`);
  const totals = columns.map((_, column) => {
    const columnCells = rows.map((__, row) => cellAt(row, column));
    return { value: sumAmounts(columnCells.map((cell) => cell.value)), capacity: sumAmounts(columnCells.map((cell) => cell.capacity)) };
  });
  const rowTotals = rows.map((_, row) => {
    const rowCells = columns.map((__, column) => cellAt(row, column));
    return { value: sumAmounts(rowCells.map((cell) => cell.value)), capacity: sumAmounts(rowCells.map((cell) => cell.capacity)) };
  });
  const format = amountFormatter([...cells.flatMap((cell) => [cell.value, cell.capacity]), ...[...totals, ...rowTotals].flatMap((total) => [total.value, total.capacity])], undefined, localize.language);
  const top = Math.max(...cells.flatMap((cell) => [cell.value, cell.capacity]));
  const scaled = (amount) => Math.round((amount / top) * PLOT.height);

  const measured = cells.map((cell) => {
    const excess = cell.value > cell.capacity ? sumAmounts([cell.value, -cell.capacity]) : null;
    return {
      ...cell,
      valueText: lines(format(cell.value), TYPE_SCALE.small, measureText),
      excessText: excess === null ? null : lines(`+${format(excess)}`, TYPE_SCALE.smallStrong, measureText),
    };
  });
  const headers = columns.map((name) => lines(name, TYPE_SCALE.smallStrong, measureText));
  const totalTexts = totals.map((total) => ({
    over: total.value > total.capacity,
    value: lines(format(total.value), TYPE_SCALE.bodyStrong, measureText),
    capacity: lines(`/ ${format(total.capacity)}`, TYPE_SCALE.small, measureText),
  }));
  const textWidths = [
    ...headers.map((block) => block.width),
    ...measured.flatMap((cell) => [cell.valueText.width, cell.excessText?.width ?? 0]),
    ...totalTexts.map((total) => Math.max(total.value.width, total.capacity.width) + PLINTH.chipX * 2),
  ];
  const depthX = CELL.depth * OBLIQUE.x, depthY = CELL.depth * OBLIQUE.y;
  const pitch = evenCeil(Math.max(CELL.width + depthX + COLUMN.gap, ...textWidths.map((width) => width + COLUMN.textGap)));
  const span = { start: -SHELF.side, end: (columns.length - 1) * pitch + CELL.width + SHELF.side };

  const name = (text, style) => wrapLines(text, { style, maxWidth: LABEL.maxWidth, wordCap: LABEL.maxWidth, measureText });
  const rowLabels = rows.map((row, index) => ({
    name: name(row, TYPE_SCALE.smallStrong),
    summary: name(`${format(rowTotals[index].value)} / ${format(rowTotals[index].capacity)} ${unit}`, TYPE_SCALE.small),
  }));
  const totalLabels = { name: name(totalLabel, TYPE_SCALE.smallStrong), summary: name(unit, TYPE_SCALE.small) };
  const labelWidth = Math.max(...[...rowLabels, totalLabels].flatMap((label) => [label.name.width, label.summary.width]));
  const labelHeight = (label) => label.name.height + LABEL.lineGap + label.summary.height;
  const originX = roundCoordinate(pad + labelWidth + LABEL.gap + SHELF.side + SHELF.front * OBLIQUE.x);
  const center = (column) => roundCoordinate(originX + column * pitch + CELL.width / 2);

  const headerHeight = Math.max(...headers.map((block) => block.height));
  const excessHeight = TYPE_SCALE.smallStrong.lineSpacing;
  let cursor = pad + headerHeight + GAP.header;
  const rowLayouts = rows.map((_, row) => {
    const rowTop = cursor;
    const baseY = rowTop + excessHeight + GAP.excess + PLOT.height + depthY;
    const project = obliqueProjection(originX, baseY);
    const shelfFront = baseY + SHELF.front * OBLIQUE.y;
    const bottom = shelfFront + SHELF.thickness;
    const label = rowLabels[row];
    const labelTop = roundCoordinate(Math.max(rowTop, (baseY - PLOT.height / 2 + bottom) / 2 - labelHeight(label) / 2));
    cursor = Math.max(bottom, labelTop + labelHeight(label)) + GAP.row;
    const boxes = columns.map((__, column) => {
      const cell = measured.find((item) => item.row === row && item.column === column);
      const u = column * pitch, inner = CELL.inset, D = CELL.depth, W = CELL.width;
      const capacityHeight = scaled(cell.capacity), valueHeight = scaled(cell.value), fillHeight = Math.min(valueHeight, capacityHeight);
      const at = (point) => project(point);
      return {
        glass: boxFaces(project, [u, 0, 0], [W, D, capacityHeight]),
        silhouette: [[u, D, 0], [u + W, D, 0], [u + W, 0, 0], [u + W, 0, capacityHeight], [u, 0, capacityHeight], [u, D, capacityHeight]].map(at),
        hidden: [[u + W, 0, 0], [u, D, 0], [u, 0, capacityHeight]].map((end) => [at([u, 0, 0]), at(end)]),
        contact: contactShadow(project, [[u, 0], [u + W, 0], [u + W, D], [u, D]], 0, CELL.contactSpread),
        fill: fillHeight > 0 ? bookedColumn(project, u, 0, fillHeight) : null,
        over: valueHeight > capacityHeight ? bookedColumn(project, u, capacityHeight, valueHeight) : null,
        excess: cell.excessText && {
          textLines: cell.excessText,
          x: at([u + W / 2, D / 2, valueHeight])[0],
          y: roundCoordinate(at([u, inner, Math.max(valueHeight, capacityHeight)])[1] - GAP.excess - cell.excessText.height),
        },
        value: { textLines: cell.valueText, x: center(column), y: roundCoordinate(shelfFront + (SHELF.thickness - cell.valueText.height) / 2) },
      };
    });
    return {
      shelf: slabFaces(project, span, SHELF.thickness),
      boxes,
      label: { ...label, x: pad, y: labelTop },
    };
  });

  const plinthThickness = PLINTH.pad * 2 + TYPE_SCALE.bodyStrong.lineSpacing + TYPE_SCALE.small.lineSpacing;
  const plinthBase = roundCoordinate(cursor + (SHELF.back + CELL.depth) * OBLIQUE.y);
  const plinthProject = obliqueProjection(originX, plinthBase);
  const plinthFront = plinthBase + SHELF.front * OBLIQUE.y;
  const plinthBottom = plinthFront + plinthThickness;
  const plinth = {
    faces: slabFaces(plinthProject, span, plinthThickness),
    totals: totalTexts.map((total, column) => {
      const x = center(column), valueY = plinthFront + PLINTH.pad, capacityY = valueY + total.value.height;
      const chipWidth = Math.max(total.value.width, total.capacity.width) + PLINTH.chipX * 2;
      return {
        over: total.over,
        value: { textLines: total.value, x, y: valueY },
        capacity: { textLines: total.capacity, x, y: capacityY },
        chip: total.over && { x: roundCoordinate(x - chipWidth / 2), y: valueY - PLINTH.chipY, width: chipWidth, height: total.value.height + total.capacity.height + PLINTH.chipY * 2 },
      };
    }),
    label: { ...totalLabels, x: pad, y: roundCoordinate(plinthFront + (plinthThickness - labelHeight(totalLabels)) / 2) },
  };

  const keyStyle = { title: TYPE_SCALE.small, description: TYPE_SCALE.small };
  const keyItems = [capacityLabel, valueLabel, excessLabel].map((label) => measureLegendItem({ label }, { size: "sm", shape: "square", maxWidth: KEY.maxWidth, measureText, style: keyStyle }));
  const keyTop = plinthBottom + GAP.key;
  let keyX = originX - SHELF.side - SHELF.front * OBLIQUE.x;
  const key = keyItems.map((item) => {
    const placed = { legendItem: item, x: keyX, y: keyTop };
    keyX += item.width + GAP.keyItem;
    return placed;
  });
  const keyRight = keyX - GAP.keyItem;
  const gridRight = originX + span.end + (CELL.depth + SHELF.back) * OBLIQUE.x;
  const headerRight = center(columns.length - 1) + headers[headers.length - 1].width / 2;
  return {
    width: evenCeil(Math.max(gridRight, keyRight, headerRight) + pad),
    height: evenCeil(keyTop + Math.max(...keyItems.map((item) => item.height)) + pad),
    headers: headers.map((textLines, column) => ({ textLines, x: center(column), y: pad })),
    prototype: columnPrototype(),
    rows: rowLayouts,
    plinth,
    key,
  };
}

function RowLabel({ label }) {
  const { colors } = useTheme();
  return <g>
    <TextLines textLines={label.name} x={label.x} y={label.y} textColor={colors.strong} />
    <TextLines textLines={label.summary} x={label.x} y={label.y + label.name.height + LABEL.lineGap} textColor={colors.muted} />
  </g>;
}

function PlacedColumn({ column, href }) {
  const clipId = scopedId("load-column", column.clip.flat());
  return <g clipPath={`url(#${clipId})`}>
    <defs><clipPath id={clipId}><polygon points={column.clip.map((point) => point.join(",")).join(" ")} /></clipPath></defs>
    <use href={`#${href}`} x={column.x} y={column.y} />
  </g>;
}

function CapacityBox({ box, accent, ids }) {
  const theme = useTheme();
  const polygon = (points) => points.map((point) => point.join(",")).join(" ");
  return <g>
    <polygon points={polygon(box.silhouette)} fill={accentTint(accent, theme)} fillOpacity={0.55} />
    {box.hidden.map(([[x1, y1], [x2, y2]], index) => <line key={index} x1={x1} y1={y1} x2={x2} y2={y2} stroke={theme.colors.line} strokeWidth={1} />)}
    {box.fill && <PlacedColumn column={box.fill} href={ids.fill} />}
    {["left", "right"].map((face) => <polygon key={face} points={polygon(box.glass[face])} fill={theme.colors.surface} fillOpacity={0.24} stroke={theme.colors.line} strokeWidth={1} strokeLinejoin="round" />)}
    <polygon points={polygon(box.glass.top)} fill={theme.colors.surface} fillOpacity={0.4} stroke={theme.colors.muted} strokeWidth={1.25} strokeLinejoin="round" />
    {box.over && <PlacedColumn column={box.over} href={ids.over} />}
  </g>;
}

export function LoadGridBody({ layout, options }) {
  const theme = useTheme();
  const accent = options.accent ?? theme.colors.accent;
  const warning = STATUS_TONES.warning;
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const { plinth } = layout;
  const ids = Object.fromEntries([["fill", accent], ["over", warning]].map(([kind, color]) => [kind, scopedId("load-column-prototype", [kind, color, CELL.width, CELL.depth, PLOT.height])]));
  return <g>
    <defs>
      <g id={ids.fill}><StyleSolid faces={layout.prototype} color={accent} treatment={paint} /></g>
      <g id={ids.over}><StyleSolid faces={layout.prototype} color={warning} treatment={paint} /></g>
    </defs>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={theme.colors.soft} border={false} finish="flat" lift={false} />
    {layout.headers.map((header, index) => <TextLines key={index} textLines={header.textLines} x={header.x} y={header.y} anchor="middle" textColor={theme.colors.strong} />)}
    {layout.rows.map((row, rowIndex) => <g key={rowIndex}>
      <RowLabel label={row.label} />
      <StyleSolid faces={row.shelf} color={theme.colors.edge} treatment={paint} labels={{
        left: <g>{row.boxes.map((box, index) => <TextLines key={index} textLines={box.value.textLines} x={box.value.x} y={box.value.y} anchor="middle" />)}</g>,
      }} />
      {row.boxes.map((box, index) => <SolidShadow key={index} kind="contact" points={box.contact} />)}
      {row.boxes.map((box, index) => <CapacityBox key={index} box={box} accent={accent} ids={ids} />)}
      {row.boxes.map((box, index) => box.excess && <TextLines key={index} textLines={box.excess.textLines} x={box.excess.x} y={box.excess.y} anchor="middle" textColor={accentShade(warning, theme)} />)}
    </g>)}
    <RowLabel label={plinth.label} />
    <StyleSolid faces={plinth.faces} color={theme.colors.surface} treatment={paint} labels={{
      left: <g>{plinth.totals.map((total, index) => <g key={index}>
        {total.chip && <rect x={total.chip.x} y={total.chip.y} width={total.chip.width} height={total.chip.height} rx={PLINTH.chipRadius} fill={accentTint(warning, theme)} />}
        <TextLines textLines={total.value.textLines} x={total.value.x} y={total.value.y} anchor="middle" textColor={total.over ? accentShade(warning, theme) : undefined} />
        <TextLines textLines={total.capacity.textLines} x={total.capacity.x} y={total.capacity.y} anchor="middle" textColor={total.over ? accentShade(warning, theme) : undefined} />
      </g>)}</g>,
    }} />
    {layout.key.map((item, index) => <LegendItem key={index} legendItem={item.legendItem} x={item.x} y={item.y} color={[accentTint(accent, theme), accent, warning][index]} swatchBorder={index === 0} />)}
  </g>;
}

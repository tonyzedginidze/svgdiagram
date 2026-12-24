import React from "react";
import {
  englishLabels,
  Connector, Marker, TYPE_SCALE, TextLines, accentTint, descendantTree, evenCeil, flattenTree, foundingUnion, itemColors, lifespanText, markerDimensions, measureLines,
  roundCoordinate, scopedId, styleGeometry, useTheme, valueScale, wrapLines,
} from "svgdiagram-ai/kit";

// One row per person: the lifespan bar's thickness and the pitch between rows; households are set apart by gap.
const ROW = Object.freeze({ bar: 14, pitch: 30, householdGap: 8 });
// The name column: each generation indents by step, and the lifespan sits right-aligned after the widest name by gap.
const NAMES = Object.freeze({ step: 16, gap: 18 });
// The gutter between the name column and the plot, holding the partnership line that joins a couple's rows.
const GUTTER = Object.freeze({ width: 28, knot: "sm" });
// The year scale: its length, tick count, and the room for its labels above the rows.
const YEARS = Object.freeze({ length: 560, ticks: 7, labelGap: 10 });
// A confirmed-alive bar fades at its supplied last observed year, so no death year is implied.
const OPEN_END = Object.freeze({ fade: 40 });
// The birth link: how far it stops short of its bars.
const BIRTH = Object.freeze({ clearance: 2, knot: "sm" });

export function layoutLifespanTree(family, measureText, options, localize = englishLabels) {
  const treatment = styleGeometry(options);
  const root = descendantTree(family, foundingUnion(family));
  const households = flattenTree(root);
  const rows = [];
  let cursor = 0;
  for (const household of households) {
    if (rows.length) cursor += ROW.householdGap;
    household.rows = household.people.map((person, at) => {
      const row = {
        person, household, depth: household.depth, partner: household.depth > 0 && at > 0,
        name: measureLines([person.name], { style: household.depth > 0 && at > 0 ? TYPE_SCALE.body : TYPE_SCALE.bodyStrong, measureText }),
        lifespan: measureLines([person.aliveThrough !== undefined ? [`${person.start}–${person.aliveThrough}*`, lifespanText({ vitalStatus: person.vitalStatus }, undefined, localize)].filter(Boolean).join(" · ") : lifespanText(person, undefined, localize)], { style: TYPE_SCALE.small, measureText }),
        top: cursor,
      };
      cursor += ROW.pitch;
      rows.push(row);
      return row;
    });
  }
  const nameWidth = evenCeil(Math.max(...rows.map((row) => row.depth * NAMES.step + row.name.width)));
  const lifespanWidth = evenCeil(Math.max(...rows.map((row) => row.lifespan.width)));
  const plotLeft = nameWidth + NAMES.gap + lifespanWidth + GUTTER.width;
  const years = family.people.flatMap((person) => [person.start, person.end, person.aliveThrough].filter((year) => year !== undefined));
  const scale = valueScale(years, { ticks: YEARS.ticks });
  const xOf = (year) => roundCoordinate(plotLeft + scale.position(year) * YEARS.length);
  const tickLabels = scale.ticks.map((year) => ({ year, x: xOf(year), text: measureLines([String(year)], { style: TYPE_SCALE.small, measureText }) }));
  const header = Math.max(...tickLabels.map((tick) => tick.text.height)) + YEARS.labelGap;
  for (const row of rows) {
    row.top += header;
    row.barY = row.top + (ROW.pitch - ROW.bar) / 2;
    row.x1 = xOf(row.person.start);
    row.x2 = xOf(row.person.end ?? row.person.aliveThrough ?? row.person.start);
    row.open = row.person.end === undefined && row.person.aliveThrough !== undefined;
    row.point = row.x1 === row.x2;
  }
  const knot = markerDimensions(BIRTH.knot).discRadius;
  const births = households.flatMap((household) => household.children.map((child) => {
    const childRow = child.rows[0];
    const parentRow = household.rows.findLast((row) => (row.person.end ?? row.person.aliveThrough ?? row.person.start) >= childRow.person.start);
    const x = xOf(childRow.person.start);
    return { key: `${household.people[0].id}-${childRow.person.id}`, x, y1: parentRow.barY + ROW.bar / 2, y2: childRow.barY + ROW.bar / 2, knot };
  }));
  const couples = households.filter((household) => household.rows.length === 2).map((household) => ({
    key: household.people[0].id, x: plotLeft - GUTTER.width / 2, y1: household.rows[0].barY + ROW.bar / 2, y2: household.rows[1].barY + ROW.bar / 2,
  }));
  const note = wrapLines(localize("A dot marks a birth with no later year supplied. A faded bar and * mark the last confirmed year alive."), { style: TYPE_SCALE.small, maxWidth: YEARS.length, measureText });
  const noteY = rows.at(-1).top + ROW.pitch + 12;
  const height = noteY + note.height;
  return {
    width: evenCeil(Math.max(plotLeft + YEARS.length + tickLabels.at(-1).text.width / 2, note.width)), height, header, rows, births, couples, tickLabels, plotLeft, nameWidth, lifespanWidth, treatment, note: { textLines: note, x: 0, y: noteY },
    branches: root.children.map((child) => new Set(flattenTree(child))),
  };
}

export function LifespanTreeBody({ layout, options }) {
  const theme = useTheme();
  const { treatment } = layout;
  const branchColors = itemColors(layout.branches.length, { ...options, accent: options.accent ?? theme.colors.accent, palette: options.palette || theme.colors.palette });
  const colorOf = (household) => {
    const branch = layout.branches.findIndex((members) => members.has(household));
    return branch < 0 ? options.accent ?? theme.colors.accent : branchColors[branch];
  };
  const gridTop = layout.header - YEARS.labelGap / 2;
  return <g>
    {layout.tickLabels.map((tick) => <g key={tick.year}>
      <TextLines textLines={tick.text} x={tick.x} y={0} anchor="middle" textColor={theme.colors.muted} />
      <Connector x1={tick.x} y1={gridTop} x2={tick.x} y2={layout.note.y - 12} color={theme.colors.rule} lineWidth={1} dash="dotted" />
    </g>)}
    {layout.births.map((birth) => <Connector key={birth.key} x1={birth.x} y1={birth.y1} x2={birth.x} y2={birth.y2 - birth.knot} lineWidth={treatment.lineWidth} dash={treatment.dash} color={theme.colors.muted} />)}
    {layout.rows.map((row) => {
      const color = colorOf(row.household);
      const fill = row.partner ? accentTint(color, theme) : color;
      const fadeId = scopedId("lifespan-fade", [fill, row.x1, row.x2]);
      const radius = ROW.bar / 2;
      return <g key={row.person.id}>
        <TextLines textLines={row.name} x={row.depth * NAMES.step} y={row.top + (ROW.pitch - row.name.height) / 2} textColor={row.partner ? theme.colors.body : theme.colors.strong} />
        <TextLines textLines={row.lifespan} x={layout.nameWidth + NAMES.gap + layout.lifespanWidth} y={row.top + (ROW.pitch - row.lifespan.height) / 2} anchor="end" textColor={theme.colors.muted} />
        {row.open && !row.point && <defs>
          <linearGradient id={fadeId} gradientUnits="userSpaceOnUse" x1={row.x1} y1={0} x2={row.x2} y2={0}>
            <stop offset={Math.max(0, 1 - OPEN_END.fade / (row.x2 - row.x1))} stopColor={fill} stopOpacity={1} />
            <stop offset={1} stopColor={fill} stopOpacity={0} />
          </linearGradient>
        </defs>}
        {row.point ? <Marker x={row.x1} y={row.barY + ROW.bar / 2} size="sm" color={fill} /> : <path d={barPath(row.x1, row.barY, row.x2 - row.x1, ROW.bar, radius, row.open)} fill={row.open ? `url(#${fadeId})` : fill} />}
      </g>;
    })}
    {layout.births.map((birth) => <g key={`${birth.key}-knots`}>
      <Marker x={birth.x} y={birth.y1} size={BIRTH.knot} color={theme.colors.muted} />
      <Marker x={birth.x} y={birth.y2} size={BIRTH.knot} color={theme.colors.strong} />
    </g>)}
    {layout.couples.map((couple) => <g key={couple.key}>
      <Connector x1={couple.x} y1={couple.y1} x2={couple.x} y2={couple.y2} lineWidth={treatment.lineWidth} color={theme.colors.muted} />
      <Marker x={couple.x} y={couple.y1} size={GUTTER.knot} color={theme.colors.muted} />
      <Marker x={couple.x} y={couple.y2} size={GUTTER.knot} color={theme.colors.muted} />
    </g>)}
    <TextLines textLines={layout.note.textLines} x={layout.note.x} y={layout.note.y} textColor={theme.colors.muted} />
  </g>;
}

// A lifespan bar: rounded at both ends, or, for a living person, rounded at birth and square where it fades out.
function barPath(x, y, width, height, radius, open) {
  const r = Math.min(radius, width / 2), right = x + width, bottom = y + height;
  const end = open ? `L${right} ${y}L${right} ${bottom}` : `L${right - r} ${y}A${r} ${r} 0 0 1 ${right - r} ${bottom}`;
  return `M${x + r} ${y}${end}L${x + r} ${bottom}A${r} ${r} 0 0 1 ${x + r} ${y}Z`;
}

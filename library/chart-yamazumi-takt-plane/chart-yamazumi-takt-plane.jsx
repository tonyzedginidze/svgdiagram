import React from "react";
import {
  englishLabels,
  amountFormatter,
  Connector,
  contactShadow,
  evenCeil,
  flowRows,
  isometricProjection,
  LegendItem,
  LINE_WIDTHS,
  measureLegendItem,
  measureLines,
  measurePill,
  mixHex,
  Pill,
  SolidShadow,
  PlotAnnotation,
  plotAnnotationCorners,
  prismFaces,
  roundCoordinate,
  STATUS_TONES,
  styleGeometry,
  StyleSolid,
  styleText,
  sumAmounts,
  Surface,
  TextLines,
  TYPE_SCALE,
  useTheme,
  valuePosition,
  wrapLines,
} from "svgdiagram-ai/kit";

// The three classes a task element takes in an operator balance chart, bottom of the key first, each in the fixed status
// tone its meaning carries, mixed pastel toward the surface so face text stays readable.
export const TASK_KINDS = Object.freeze({
  value: Object.freeze({ label: "Value-adding", tone: "positive" }),
  required: Object.freeze({ label: "Necessary, non-value-adding", tone: "warning" }),
  waste: Object.freeze({ label: "Waste or waiting", tone: "negative" }),
});
const KIND_PASTEL = 0.4;

// Each station is a square-fronted block column standing face-on, receding depth page pixels up and to the right; the
// tallest of the longest station and the target rises plotHeight, every element on that one scale. Columns are as wide as
// their widest one-line element label, between minWidth and maxWidth, and gap apart past the side face.
const COLUMN = Object.freeze({ depth: 28, minWidth: 104, maxWidth: 132, plotHeight: 320, gap: 22, contactSpread: 3 });
// An element's name and exact duration share one line inside its front face, padded so, when the element is tall enough;
// otherwise the label stands left of the column on a leader, stacked downward gap apart.
const FACE = Object.freeze({ padX: 8, padY: 3, valueGap: 8 });
const SIDE = Object.freeze({ leader: 12, leaderGap: 3, gap: 3, maxWidth: 132 });
// The target plane: a thin translucent slab at the target's exact height, reaching front and back past the columns and
// side past the outer ones, with its front edge drawn as the target line.
const PLANE = Object.freeze({ front: 16, back: 14, side: 14, thickness: 4, topOpacity: 0.16, sideOpacity: 0.34, lineWidth: 1.5 });
// The floor plinth: room in front of, behind and beside the columns, and the padding of the station names and totals on
// its front face.
const FLOOR = Object.freeze({ front: 22, back: 12, side: 22, labelPadding: 8, labelGap: 2 });
// Status pills: their gap above what they mark, and the room an under-target gap needs to hold one inside.
const FLAG = Object.freeze({ gap: 7, inset: 6, targetGap: 8 });
// The kind key under the plinth.
const KEY = Object.freeze({ gap: 12, itemGap: 20, maxWidth: 220 });
const VALUE_STYLE = TYPE_SCALE.smallStrong;
const NAME_STYLE = TYPE_SCALE.small;
const RECEDE = 1 / Math.sqrt(3);

// A floor point `along` page pixels across the front and `depth` grid units back from the columns' front faces.
const floorPoint = (along, depth) => [along / 2, -along / 2 - depth];
const footprint = (left, right, front, back) => [[left, front], [right, front], [right, back], [left, back]].map(([along, depth]) => floorPoint(along, depth));

function measureStations(stages, tasks, target, suffix, localize) {
  const amounts = [target, ...tasks.map((task) => task.duration)];
  const stations = stages.map((label) => {
    const own = tasks.filter((task) => task.stage === label);
    return { label, tasks: own, total: sumAmounts(own.map((task) => task.duration)) };
  });
  const format = amountFormatter([...amounts, ...stations.map((station) => station.total)], { suffix }, localize.language);
  const differences = stations.map((station) => sumAmounts([station.total, -target]));
  return { stations, format, differences };
}

export function layoutYamazumi({ stages, tasks, target, targetLabel, suffix }, measureText, options, localize = englishLabels) {
  const geometry = styleGeometry(options), style = styleText(options);
  const { stations, format, differences } = measureStations(stages, tasks, target, suffix, localize);
  const top = Math.max(target, ...stations.map((station) => station.total));
  const level = (amount) => roundCoordinate(valuePosition(amount, 0, top) * COLUMN.plotHeight);
  const targetZ = level(target);
  // The plane's front strip and edge cover the top of a front face just under the target, so a label there sits below it.
  const labelCeiling = (from, to) => (to === targetZ ? to - Math.ceil(PLANE.front * RECEDE + PLANE.thickness) : to);

  const labelled = stations.map((station) => station.tasks.map((task) => {
    const value = measureLines([format(task.duration)], { style: VALUE_STYLE, measureText });
    return { task, value, oneLine: measureText(task.label, NAME_STYLE) + FACE.valueGap + value.width + FACE.padX * 2 };
  }));
  const width = evenCeil(Math.min(COLUMN.maxWidth, Math.max(COLUMN.minWidth, ...labelled.flat().map((entry) => entry.oneLine))));

  const columns = stations.map((station, index) => {
    let running = [];
    const elements = labelled[index].map(({ task, value }) => {
      const bottom = running.length ? level(sumAmounts(running)) : 0;
      running = [...running, task.duration];
      const topZ = level(sumAmounts(running));
      const nameRoom = width - FACE.padX * 2 - FACE.valueGap - value.width;
      const name = wrapLines(task.label, { style: NAME_STYLE, maxWidth: Math.max(1, nameRoom), wordCap: Infinity, measureText });
      const parts = [[bottom, Math.min(topZ, targetZ)], [Math.max(bottom, targetZ), topZ]].filter(([from, to]) => to > from);
      const room = Math.max(...parts.map(([from, to]) => labelCeiling(from, to) - from));
      const blockHeight = Math.max(name.height, value.height);
      const onFace = name.width <= nameRoom && room >= blockHeight + FACE.padY * 2;
      return {
        kind: task.kind,
        bottom,
        top: topZ,
        parts,
        face: onFace && { name, value, part: parts.findIndex(([from, to]) => labelCeiling(from, to) - from === room), blockHeight },
        side: !onFace && measureLegendItem({ label: task.label, value: value.lines[0] }, { size: "sm", maxWidth: SIDE.maxWidth, wordCap: Infinity, measureText, style: { title: NAME_STYLE } }),
      };
    });
    return { station, elements, height: level(station.total), difference: differences[index] };
  });

  const sideRoom = columns.map((column) => {
    const widest = Math.max(0, ...column.elements.filter((element) => element.side).map((element) => element.side.width));
    return widest ? SIDE.leader + widest : 0;
  });
  const lefts = sideRoom.reduce((placed, room, index) => [...placed, index ? placed.at(-1) + width + COLUMN.depth + COLUMN.gap + room : 0], []);
  const right = lefts.at(-1) + width;

  const longest = Math.max(...stations.map((station) => station.total));
  const flags = columns.map((column) => {
    if (column.difference === 0) return null;
    const over = column.difference > 0;
    const amount = format(Math.abs(column.difference));
    const text = over && column.station.total === longest ? localize("Bottleneck +{0}", [amount]) : over ? localize("+{0} over", [amount]) : localize("{0} under", [amount]);
    return { tone: over ? "negative" : "neutral", solid: over && column.station.total === longest, pill: measurePill(text, { size: "sm", measureText }) };
  });

  const names = columns.map((column) => wrapLines(column.station.label, { style: style.description, maxWidth: width + COLUMN.depth + COLUMN.gap - FLOOR.labelPadding, wordCap: Infinity, measureText }));
  const totals = columns.map((column) => measureLines([format(column.station.total)], { style: style.title, measureText }));
  const labelHeight = Math.max(...names.map((name) => name.height)) + FLOOR.labelGap + Math.max(...totals.map((total) => total.height));
  const band = evenCeil(labelHeight + FLOOR.labelPadding * 2);
  const targetPill = measurePill(`${targetLabel} ${format(target)}`, { size: "md", measureText });
  const keyItems = Object.values(TASK_KINDS).map((kind) => measureLegendItem({ label: localize(kind.label) }, { size: "sm", maxWidth: KEY.maxWidth, measureText, style: { title: style.description } }));
  const keyRowHeight = Math.max(...keyItems.map((item) => item.height));

  const floorLeft = -FLOOR.side - sideRoom[0], floorRight = right + FLOOR.side;
  const place = (project) => {
    const at = (along, depth, z) => project([...floorPoint(along, depth), z]);
    const floor = prismFaces(project, footprint(floorLeft, floorRight, -FLOOR.front, COLUMN.depth + FLOOR.back), -band, band);
    const [, frontY] = at(0, -FLOOR.front, 0);
    const plane = prismFaces(project, footprint(-PLANE.side, right + PLANE.side, -PLANE.front, COLUMN.depth + PLANE.back), targetZ - PLANE.thickness, PLANE.thickness);
    const [targetLineStartX, targetY] = at(-PLANE.side, -PLANE.front, targetZ);
    const [targetLineEndX] = at(right + PLANE.side, -PLANE.front, targetZ);
    const planeBackY = at(0, COLUMN.depth + PLANE.back, targetZ)[1];
    const [frontLeftX] = at(floorLeft, -FLOOR.front, 0);
    const [frontRightX] = at(floorRight, -FLOOR.front, 0);
    const keyRows = flowRows(keyItems, { maxWidth: frontRightX - frontLeftX, gap: KEY.itemGap, rowHeight: keyRowHeight });
    const keyY = roundCoordinate(frontY + band + KEY.gap);
    const layout = {
      floor,
      plane,
      targetLine: [targetLineStartX, targetY, targetLineEndX, targetY],
      targetPill: { pill: targetPill, x: roundCoordinate(targetLineStartX - FLAG.targetGap - targetPill.width), y: roundCoordinate(targetY - targetPill.height / 2) },
      columns: columns.map((column, index) => {
        const left = lefts[index], base = footprint(left, left + width, 0, COLUMN.depth);
        const faceTop = (z) => at(left, 0, z)[1];
        let ceiling = Infinity;
        const elements = column.elements.map((element) => ({
          kind: element.kind,
          parts: element.parts.map(([from, to], part) => {
            const faces = prismFaces(project, base, from, to - from);
            const face = element.face && element.face.part === part && (() => {
              const ceilingZ = labelCeiling(from, to);
              const y = roundCoordinate(faceTop(ceilingZ) + (ceilingZ - from - element.face.blockHeight) / 2);
              return { name: element.face.name, value: element.face.value, nameX: at(left + FACE.padX, 0, 0)[0], valueX: at(left + width - FACE.padX, 0, 0)[0], y };
            })();
            return { above: from >= targetZ, faces, face };
          }),
          side: element.side && (() => {
            const [edgeX, anchorY] = at(left, 0, (element.bottom + element.top) / 2);
            const middle = Math.min(anchorY, ceiling - element.side.height / 2);
            ceiling = middle - element.side.height / 2 - SIDE.gap;
            const x = roundCoordinate(edgeX - SIDE.leader - element.side.width);
            return {
              legendItem: element.side,
              leader: [edgeX, anchorY, roundCoordinate(edgeX - SIDE.leader + SIDE.leaderGap), roundCoordinate(middle)],
              annotation: { x, y: roundCoordinate(middle - element.side.height / 2), width: element.side.width, height: element.side.height },
            };
          })(),
        }));
        const flag = flags[index] && (() => {
          const { pill } = flags[index];
          const centerX = at(left + width / 2, COLUMN.depth / 2, 0)[0];
          if (column.difference > 0) {
            const y = at(left, COLUMN.depth, column.height)[1] - FLAG.gap - pill.height;
            return { ...flags[index], x: roundCoordinate(centerX - pill.width / 2), y: roundCoordinate(y) };
          }
          const gapHeight = targetZ - column.height;
          if (gapHeight >= pill.height + FLAG.inset * 2 + PLANE.front * RECEDE) {
            const middle = faceTop(column.height) - (gapHeight - PLANE.front * RECEDE) / 2;
            return { ...flags[index], x: roundCoordinate(at(left + width / 2, 0, 0)[0] - pill.width / 2), y: roundCoordinate(middle - pill.height / 2) };
          }
          return { ...flags[index], x: roundCoordinate(centerX - pill.width / 2), y: roundCoordinate(planeBackY - FLAG.gap - pill.height) };
        })();
        const name = names[index], total = totals[index];
        const [labelX] = at(left + width / 2, -FLOOR.front, 0);
        return {
          elements,
          gap: column.height < targetZ && prismFaces(project, base, column.height, targetZ - column.height),
          contact: contactShadow(project, base, 0, COLUMN.contactSpread),
          flag,
          label: { name, total, x: labelX, nameY: roundCoordinate(frontY + FLOOR.labelPadding), totalY: roundCoordinate(frontY + FLOOR.labelPadding + name.height + FLOOR.labelGap) },
        };
      }),
      key: keyRows.lines.flatMap((line) => line.items.map(({ item, x }) => ({
        kind: Object.keys(TASK_KINDS)[keyItems.indexOf(item)],
        legendItem: item,
        x: roundCoordinate(frontLeftX + x),
        y: roundCoordinate(keyY + line.y),
      }))),
    };
    layout.annotations = layout.columns.flatMap((column) => column.elements.filter((element) => element.side).map((element) => element.side.annotation));
    return layout;
  };

  const draft = place(isometricProjection({ x: 0, y: 0, unitX: 1, unitZ: 1 }));
  const pillCorners = ({ pill, x, y }) => [[x, y], [x + pill.width, y + pill.height]];
  const points = [
    ...draft.annotations.flatMap(plotAnnotationCorners),
    ...draft.floor.top,
    ...draft.floor.sides.flatMap((side) => side.points),
    ...draft.plane.top,
    ...draft.plane.sides.flatMap((side) => side.points),
    ...pillCorners(draft.targetPill),
    ...draft.columns.flatMap((column) => [
      ...column.elements.flatMap((element) => element.parts.flatMap((part) => [...part.faces.top, ...part.faces.sides.flatMap((side) => side.points)])),
      ...(column.flag ? pillCorners(column.flag) : []),
    ]),
    ...draft.key.flatMap((entry) => [[entry.x, entry.y], [entry.x + entry.legendItem.width, entry.y + entry.legendItem.height]]),
  ];
  const minX = Math.min(...points.map(([x]) => x)), minY = Math.min(...points.map(([, y]) => y));
  const maxX = Math.max(...points.map(([x]) => x)), maxY = Math.max(...points.map(([, y]) => y));
  const pad = geometry.padding;
  return {
    width: evenCeil(maxX - minX + pad * 2),
    height: evenCeil(maxY - minY + pad * 2),
    ...place(isometricProjection({ x: roundCoordinate(pad - minX), y: roundCoordinate(pad - minY), unitX: 1, unitZ: 1 })),
  };
}

function ElementPart({ part, color, paint }) {
  const label = part.face && <g>
    <TextLines textLines={part.face.name} x={part.face.nameX} y={part.face.y} />
    <TextLines textLines={part.face.value} x={part.face.valueX} y={part.face.y} anchor="end" />
  </g>;
  return <StyleSolid faces={part.faces} color={color} treatment={paint} labels={label ? { left: label } : {}} />;
}

function TargetGap({ faces }) {
  const theme = useTheme();
  const outline = (points) => points.map((point) => point.join(",")).join(" ");
  return <g>
    {[...faces.sides.map((side) => side.points), faces.top].map((points, index) => (
      <polygon key={index} points={outline(points)} fill={theme.colors.surface} fillOpacity={0.45} stroke={theme.colors.line} strokeWidth={LINE_WIDTHS.light} strokeDasharray="4 3" strokeLinejoin="round" />
    ))}
  </g>;
}

function TargetPlane({ plane, line }) {
  const theme = useTheme();
  const accent = theme.colors.accent;
  const outline = (points) => points.map((point) => point.join(",")).join(" ");
  return <g>
    {plane.sides.map((side, index) => <polygon key={index} points={outline(side.points)} fill={accent} fillOpacity={PLANE.sideOpacity} />)}
    <polygon points={outline(plane.top)} fill={accent} fillOpacity={PLANE.topOpacity} stroke={accent} strokeOpacity={0.5} strokeWidth={LINE_WIDTHS.hairline} strokeLinejoin="round" />
    <line x1={line[0]} y1={line[1]} x2={line[2]} y2={line[3]} stroke={accent} strokeWidth={PLANE.lineWidth} strokeLinecap="round" />
  </g>;
}

export function YamazumiBody({ layout, options }) {
  const theme = useTheme();
  const colors = Object.fromEntries(Object.entries(TASK_KINDS).map(([kind, { tone }]) => [kind, mixHex(STATUS_TONES[tone], theme.colors.surface, KIND_PASTEL)]));
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const stationLabels = <g>{layout.columns.map((column, index) => <g key={index}>
    <TextLines textLines={column.label.name} x={column.label.x} y={column.label.nameY} anchor="middle" />
    <TextLines textLines={column.label.total} x={column.label.x} y={column.label.totalY} anchor="middle" />
  </g>)}</g>;
  const parts = (above) => layout.columns.map((column, index) => <g key={index}>
    {column.elements.map((element, rank) => element.parts.filter((part) => part.above === above).map((part, at) => (
      <ElementPart key={`${rank}-${at}`} part={part} color={colors[element.kind]} paint={paint} />
    )))}
    {!above && column.gap && <TargetGap faces={column.gap} />}
  </g>);
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={theme.colors.soft} border={false} finish="flat" />
    <StyleSolid faces={layout.floor} color={theme.colors.edge} treatment={paint} labels={{ left: stationLabels }} />
    {layout.columns.map((column, index) => <SolidShadow key={index} kind="contact" points={column.contact} />)}
    {parts(false)}
    <TargetPlane plane={layout.plane} line={layout.targetLine} />
    {parts(true)}
    <Pill pill={layout.targetPill.pill} x={layout.targetPill.x} y={layout.targetPill.y} variant="solid" />
    {layout.columns.map((column, index) => <g key={index}>
      {column.elements.filter((element) => element.side).map((element, rank) => <g key={rank}>
        <Connector x1={element.side.leader[0]} y1={element.side.leader[1]} x2={element.side.leader[2]} y2={element.side.leader[3]} lineWidth={LINE_WIDTHS.light} />
        <PlotAnnotation {...element.side.annotation}>
          <LegendItem legendItem={element.side.legendItem} x={element.side.annotation.x} y={element.side.annotation.y} color={colors[element.kind]} swatchBorder />
        </PlotAnnotation>
      </g>)}
      {column.flag && <Pill pill={column.flag.pill} x={column.flag.x} y={column.flag.y} color={STATUS_TONES[column.flag.tone]} variant={column.flag.solid ? "solid" : "tint"} />}
    </g>)}
    {layout.key.map((entry, index) => <LegendItem key={index} legendItem={entry.legendItem} x={entry.x} y={entry.y} color={colors[entry.kind]} swatchBorder />)}
  </g>;
}

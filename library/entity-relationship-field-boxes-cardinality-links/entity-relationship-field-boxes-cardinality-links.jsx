import React from "react";
import {
  Connector, Marker, Pill, StyleCard, Surface, TextLines, cardShadowReach, evenCeil, itemColors, layoutLinkedGraph, measureLines, measurePill, styleGeometry, styleText,
  useTheme, wrapLines,
} from "svgdiagram-ai/kit";

export const CARDINALITIES = Object.freeze(["one", "zero-or-one", "one-or-many", "zero-or-many"]);
export const FIELD_KINDS = Object.freeze(["primary", "foreign"]);
const KEY_LABELS = Object.freeze({ primary: "PK", foreign: "FK" });

// minWidth/nameWidth/wordCap: the entity card's text column; rowGap: between field rows; columnGap: between a field's name and its type;
// keyGap: after the key tag; ruleGap: above and below the rule under the name.
const ENTITY = Object.freeze({ minWidth: 112, nameWidth: 180, wordCap: 360, rowGap: 6, columnGap: 20, keyGap: 8, ruleGap: 8 });
// Distances from an entity's edge along its link: where each bar, the crow's foot apex, and the circle's center sit; a
// bar is barHalf either side of the link and a foot's prongs spread footHalf. reach is the longest of them plus the circle's radius.
const MARKS = Object.freeze({
  one: Object.freeze({ bars: [6, 11] }),
  "zero-or-one": Object.freeze({ bars: [6], circle: 14 }),
  "one-or-many": Object.freeze({ foot: 12, bars: [16] }),
  "zero-or-many": Object.freeze({ foot: 12, circle: 20 }),
});
const MARK = Object.freeze({ barHalf: 6, footHalf: 6, circleSize: "sm", reach: 26 });

function measureEntity(entity, fields, { style, treatment, keyColumn, measureText }) {
  const header = wrapLines(entity.name, { style: style.title, maxWidth: ENTITY.nameWidth * treatment.textScale, wordCap: ENTITY.wordCap * treatment.textScale, measureText });
  const rows = fields.map((field) => ({
    name: measureLines([field.name], { style: style.description, measureText }),
    type: field.dataType && measureLines([field.dataType], { style: style.description, measureText }),
    key: field.kind && measurePill(KEY_LABELS[field.kind], { size: "sm", measureText }),
  }));
  const nameWidth = Math.max(...rows.map((row) => row.name.width));
  const typeWidth = Math.max(0, ...rows.map((row) => row.type?.width ?? 0));
  const rowsWidth = (keyColumn ? keyColumn + ENTITY.keyGap : 0) + nameWidth + (typeWidth ? ENTITY.columnGap + typeWidth : 0);
  const inner = Math.max(ENTITY.minWidth, header.width, rowsWidth);
  const rowHeights = rows.map((row) => Math.max(row.name.height, row.key?.height ?? 0));
  const rowsHeight = rowHeights.reduce((sum, height) => sum + height, 0) + ENTITY.rowGap * (rows.length - 1);
  return { header, rows, rowHeights, nameWidth, typeWidth, inner, width: evenCeil(inner + treatment.padding * 2), height: evenCeil(treatment.padding * 2 + header.height + ENTITY.ruleGap * 2 + rowsHeight) };
}

export async function layoutEntityRelationship({ entities, fields, edges }, measureText, options) {
  const treatment = styleGeometry(options), style = styleText(options), shadow = cardShadowReach(options);
  const keyColumn = Math.max(0, ...fields.filter((field) => field.kind).map((field) => measurePill(KEY_LABELS[field.kind], { size: "sm", measureText }).width));
  const boxes = new Map(entities.map((entity) => [entity.id, measureEntity(entity, fields.filter((field) => field.entity === entity.id), { style, treatment, keyColumn, measureText })]));
  const graph = await layoutLinkedGraph({
    nodes: entities.map(({ id }) => ({ id, width: boxes.get(id).width, height: boxes.get(id).height })),
    edges, measureText, shadow, clearance: 0, endReach: MARK.reach, direction: "DOWN", cycleBreaking: "GREEDY", padding: treatment.padding,
  });
  return { ...graph, boxes, keyColumn, shadow, treatment };
}

// The end of a link at (x, y) on an entity's edge, running toward (nextX, nextY): the bars, foot, and circle of its cardinality.
function CardinalityMark({ end: [x, y], next: [nextX, nextY], cardinality, color, lineWidth }) {
  const length = Math.hypot(nextX - x, nextY - y);
  const direction = [(nextX - x) / length, (nextY - y) / length], normal = [-direction[1], direction[0]];
  const at = (along, across) => [x + direction[0] * along + normal[0] * across, y + direction[1] * along + normal[1] * across];
  const { bars = [], foot, circle } = MARKS[cardinality];
  const stroke = (from, to, key) => <Connector key={key} x1={from[0]} y1={from[1]} x2={to[0]} y2={to[1]} color={color} lineWidth={lineWidth} head={false} />;
  return <g>
    {bars.map((along) => stroke(at(along, -MARK.barHalf), at(along, MARK.barHalf), `bar${along}`))}
    {foot !== undefined && [-1, 1].map((side) => stroke(at(foot, 0), at(0, side * MARK.footHalf), `foot${side}`))}
    {circle !== undefined && <Marker x={at(circle, 0)[0]} y={at(circle, 0)[1]} size={MARK.circleSize} kind="hollow" color={color} />}
  </g>;
}

// Drawn inside the entity's StyleCard, so its text roles hold on the card's fill.
function EntityContent({ box, x, y, keyColumn, color, treatment }) {
  const theme = useTheme();
  const left = x + treatment.padding, rule = y + treatment.padding + box.header.height + ENTITY.ruleGap;
  let rowTop = rule + ENTITY.ruleGap;
  return <g>
    <TextLines textLines={box.header} x={treatment.centered ? x + box.width / 2 : left} y={y + treatment.padding} anchor={treatment.centered ? "middle" : "start"} textColor={theme.colors.strong} />
    <Connector x1={left} y1={rule} x2={x + box.width - treatment.padding} y2={rule} lineWidth={1} head={false} />
    {box.rows.map((row, at) => {
      const middle = rowTop + box.rowHeights[at] / 2;
      rowTop += box.rowHeights[at] + ENTITY.rowGap;
      return <g key={at}>
        {row.key && <Pill pill={row.key} x={left} y={middle - row.key.height / 2} color={color} variant="tint" />}
        <TextLines textLines={row.name} x={left + (keyColumn ? keyColumn + ENTITY.keyGap : 0)} y={middle - row.name.height / 2} />
        {row.type && <TextLines textLines={row.type} x={x + box.width - treatment.padding} y={middle - row.type.height / 2} anchor="end" textColor={theme.colors.muted} />}
      </g>;
    })}
  </g>;
}

export function EntityRelationshipBody({ entities, edges, layout, options }) {
  const theme = useTheme(), { boxes, keyColumn, shadow, treatment } = layout;
  const colors = itemColors(entities.length, { ...options, palette: options.palette || theme.colors.palette });
  const color = theme.colors.muted;
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={theme.colors.soft} border={false} finish="flat" />
    {layout.links.map((link, at) => {
      const first = link.routes[0], last = link.routes.at(-1);
      return <g key={at}>
        {link.routes.map((points, piece) => <Connector key={piece} route="orthogonal" points={points} color={color} lineWidth={treatment.lineWidth} dash={treatment.dash} head={false} />)}
        {link.label && <Pill pill={link.label.pill} x={link.label.x} y={link.label.y} color={color} />}
        <CardinalityMark end={first[0]} next={first[1]} cardinality={edges[at].fromCardinality} color={color} lineWidth={treatment.lineWidth} />
        <CardinalityMark end={last.at(-1)} next={last.at(-2)} cardinality={edges[at].toCardinality} color={color} lineWidth={treatment.lineWidth} />
      </g>;
    })}
    {entities.map((entity, at) => {
      const box = boxes.get(entity.id), { x, y } = layout.place.get(entity.id);
      return <StyleCard key={entity.id} x={x} y={y} width={box.width + shadow} height={box.height + shadow} color={colors[at]} treatment={treatment}>
        <EntityContent box={box} x={x} y={y} keyColumn={keyColumn} color={colors[at]} treatment={treatment} />
      </StyleCard>;
    })}
  </g>;
}

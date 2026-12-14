import React from "react";
import {
  Connector,
  LegendItem,
  TextLines,
  TYPE_SCALE,
  arcPath,
  measureLegendItem,
  measureLines,
  placeRadialLabel,
  pointOnCircle,
  radialBounds,
  roundCoordinate,
  seriesColors,
  styleGeometry,
  styleText,
  textOn,
  useTheme,
} from "svgdiagram-ai/kit";

// The circle the nodes sit on, before the typography scale, and the least arc length between neighbouring node centers.
const RING = Object.freeze({ radius: 150, pitch: 62 });
// A node disc, and the empty slot of the circle left between two groups, as a share of one node's slot.
const NODE = Object.freeze({ radius: 13, groupGap: 0.8 });
// The arc that marks a group: its distance outside the node circle, its width, and how far it runs past its end nodes.
const GROUP_ARC = Object.freeze({ offset: 22, width: 5, overrun: 7 });
// Where node names start outside the group arcs.
const NAME = Object.freeze({ offset: 36 });
// A link: its width per unit of value, how far its curve is pulled toward the center, and its opacity.
const LINK = Object.freeze({ unit: 1.6, pull: 0.35, opacity: 0.6 });
// The key under the circle: the length of a sample link and the gaps inside and between entries.
const KEY = Object.freeze({ sample: 28, gap: 6, entryGap: 20 });

export function layoutNetwork({ nodes, edges, valueLabel }, measureText, options) {
  const { padding, gap, textScale } = styleGeometry(options);
  const style = styleText(options);
  const groups = [...new Set(nodes.map((node) => node.group))];
  const slots = nodes.length + groups.length * NODE.groupGap;
  const radius = Math.max(RING.radius * textScale, (slots * RING.pitch) / (2 * Math.PI));
  const slot = 360 / slots;
  let turn = (NODE.groupGap * slot) / 2;
  const placed = nodes.map((node, i) => {
    if (i && nodes[i - 1].group !== node.group) turn += NODE.groupGap * slot;
    const angle = turn + slot / 2;
    turn += slot;
    const [x, y] = pointOnCircle({ cx: 0, cy: 0, radius, angle });
    const degree = edges.filter((edge) => edge.from === node.id || edge.to === node.id).length;
    return { ...node, angle, x, y, group: groups.indexOf(node.group), count: measureLines([String(degree)], { style: TYPE_SCALE.smallStrong, measureText }) };
  });
  const ringDisc = { x: 0, y: 0, radius: radius + GROUP_ARC.offset + GROUP_ARC.width };
  const names = placed.map((node) => {
    const text = measureLines([node.name], { style: style.title, measureText });
    return { text, box: placeRadialLabel({ x: node.x, y: node.y, angle: node.angle, offset: NAME.offset, width: text.width, height: text.height, discs: [ringDisc] }) };
  });
  const bounds = radialBounds(names.map((name) => name.box), [ringDisc]);
  const overrun = (GROUP_ARC.overrun / radius) * (180 / Math.PI);
  const arcs = groups.map((_, g) => {
    const members = placed.filter((node) => node.group === g);
    return { start: members[0].angle - overrun, end: members.at(-1).angle + overrun };
  });
  const inner = radius - NODE.radius;
  const links = edges.map((edge) => {
    const from = placed.find((node) => node.id === edge.from);
    const to = placed.find((node) => node.id === edge.to);
    const [x1, y1] = pointOnCircle({ cx: 0, cy: 0, radius: inner, angle: from.angle });
    const [x2, y2] = pointOnCircle({ cx: 0, cy: 0, radius: inner, angle: to.angle });
    const cx = roundCoordinate(((x1 + x2) / 2) * LINK.pull);
    const cy = roundCoordinate(((y1 + y2) / 2) * LINK.pull);
    return { d: `M${x1} ${y1}Q${cx} ${cy} ${x2} ${y2}`, width: edge.value * LINK.unit, group: from.group === to.group ? from.group : -1 };
  });

  const keyGroups = groups.map((name) => measureLegendItem({ label: name }, { size: "sm", maxWidth: 200 * textScale, measureText, style: { title: TYPE_SCALE.body } }));
  const largest = Math.max(...edges.map((edge) => edge.value));
  const keyLabel = measureLines([valueLabel], { style: TYPE_SCALE.body, measureText });
  const keyValues = [...new Set([1, largest])].map((value) => ({ value, text: measureLines([String(value)], { style: TYPE_SCALE.bodyStrong, measureText }) }));
  const groupsWidth = keyGroups.reduce((sum, item) => sum + item.width + KEY.entryGap, -KEY.entryGap);
  const valuesWidth = keyLabel.width + keyValues.reduce((sum, entry) => sum + KEY.entryGap / 2 + KEY.sample + KEY.gap + entry.text.width, 0);
  const rowHeight = Math.max(keyLabel.height, ...keyGroups.map((item) => item.height));
  const contentWidth = Math.max(bounds.right - bounds.left, groupsWidth, valuesWidth);
  const width = contentWidth + padding * 2;
  const originX = roundCoordinate(padding + (contentWidth - (bounds.right - bounds.left)) / 2 - bounds.left);
  const originY = roundCoordinate(padding - bounds.top);
  const keyTop = roundCoordinate(padding + bounds.bottom - bounds.top + gap);

  return {
    originX, originY, radius, placed, names, arcs, links,
    key: { groups: keyGroups, groupsX: roundCoordinate((width - groupsWidth) / 2), top: keyTop, label: keyLabel, values: keyValues, valuesX: roundCoordinate((width - valuesWidth) / 2), valuesTop: roundCoordinate(keyTop + rowHeight + KEY.gap), rowHeight },
    groupCount: groups.length,
    palette: options.palette,
    width: roundCoordinate(width),
    height: roundCoordinate(keyTop + rowHeight * 2 + KEY.gap + padding),
  };
}

export function NetworkBody({ layout: l }) {
  const theme = useTheme();
  const paints = seriesColors(l.groupCount, { palette: l.palette || theme.colors.palette, theme });
  const { key } = l;
  let groupX = key.groupsX;
  let valueX = key.valuesX + key.label.width;
  const middle = roundCoordinate(key.valuesTop + key.rowHeight / 2);
  return (
    <g>
      <g transform={`translate(${l.originX} ${l.originY})`}>
        {l.links.map((link, i) => (
          <path key={i} d={link.d} fill="none" stroke={link.group < 0 ? theme.colors.muted : paints[link.group]} strokeWidth={roundCoordinate(link.width)} strokeOpacity={LINK.opacity} strokeLinecap="round" />
        ))}
        {l.arcs.map((arc, g) => (
          <path key={g} d={arcPath({ cx: 0, cy: 0, radius: l.radius + GROUP_ARC.offset, start: arc.start, end: arc.end })} fill="none" stroke={paints[g]} strokeWidth={GROUP_ARC.width} strokeLinecap="round" />
        ))}
        {l.placed.map((node, i) => (
          <g key={i}>
            <circle cx={node.x} cy={node.y} r={NODE.radius} fill={paints[node.group]} stroke={theme.colors.surface} strokeWidth={2} />
            <TextLines textLines={node.count} x={node.x} y={roundCoordinate(node.y - node.count.height / 2)} anchor="middle" textColor={textOn(paints[node.group])} />
            <TextLines textLines={l.names[i].text} x={l.names[i].box.textX} y={l.names[i].box.top} anchor={l.names[i].box.anchor} textColor={theme.colors.strong} />
          </g>
        ))}
      </g>
      {key.groups.map((item, g) => {
        const x = groupX;
        groupX += item.width + KEY.entryGap;
        return <LegendItem key={g} legendItem={item} x={roundCoordinate(x)} y={key.top} color={paints[g]} textColor={theme.colors.body} />;
      })}
      <TextLines textLines={key.label} x={key.valuesX} y={key.valuesTop} textColor={theme.colors.muted} />
      {key.values.map((entry, i) => {
        const x = valueX + KEY.entryGap / 2;
        valueX = x + KEY.sample + KEY.gap + entry.text.width;
        return (
          <g key={i}>
            <Connector x1={roundCoordinate(x)} y1={middle} x2={roundCoordinate(x + KEY.sample)} y2={middle} lineWidth={roundCoordinate(entry.value * LINK.unit)} color={theme.colors.muted} />
            <TextLines textLines={entry.text} x={roundCoordinate(x + KEY.sample + KEY.gap)} y={key.valuesTop} textColor={theme.colors.body} />
          </g>
        );
      })}
    </g>
  );
}

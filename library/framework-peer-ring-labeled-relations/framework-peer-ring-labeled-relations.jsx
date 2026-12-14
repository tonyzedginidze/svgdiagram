import React from "react";
import {
  TextLines,
  TitleBlock,
  Marker,
  Connector,
  wrapLines,
  wrapTitleBlock,
  TYPE_SCALE,
  pointOnCircle,
  measureMarkerLabel,
  segmentBoxRange,
  useTheme,
  itemColors,
} from "svgdiagram-ai/kit";
const PEER = Object.freeze({
  margin: 18,
  ring: 170,
  nodeRadius: 52,
  gap: 28,
  keyRadius: 12,
});
export function layoutDiagram(p, measureText) {
  const labels = p.nodes.map((node) => wrapLines(node.name, {
    maxWidth: 82,
    wordCap: 20 * TYPE_SCALE.smallStrong.size,
    style: TYPE_SCALE.smallStrong,
    measureText,
  }));
  const nodeRadius = Math.max(PEER.nodeRadius, ...labels.map((text) => Math.hypot(text.width, text.height) / 2 + 10));
  const ring = Math.max(PEER.ring, (nodeRadius * 2 + PEER.gap) / (2 * Math.sin(Math.PI / p.nodes.length)));
  const nodes = p.nodes.map((node, index) => {
      const [x, y] = pointOnCircle({ cx: 0, cy: 0, radius: ring, angle: index * 360 / p.nodes.length });
      return { ...node, index, x, y, text: labels[index] };
    }),
    edges = p.edges.map((e, i) => {
      const from = nodes.find((n) => n.id === e.from),
        to = nodes.find((n) => n.id === e.to),
        dx = to.x - from.x,
        dy = to.y - from.y,
        length = Math.hypot(dx, dy),
        reach = nodeRadius + 4,
        first = [
          from.x + (dx / length) * reach,
          from.y + (dy / length) * reach,
        ],
        last = [to.x - (dx / length) * reach, to.y - (dy / length) * reach];
      return {
        ...e,
        index: i,
        fromNode: from,
        toNode: to,
        first,
        last,
        key: measureMarkerLabel(String(i + 1), { size: "lg", measureText }),
        text: wrapTitleBlock(
          { title: from.name + " / " + to.name, description: e.label },
          {
            maxWidth: 238,
            wordCap: 40 * TYPE_SCALE.smallStrong.size,
            measureText,
            style: {
              title: TYPE_SCALE.smallStrong,
              description: TYPE_SCALE.small,
              gap: 6,
            },
          },
        ),
      };
    });
  const chosen = [];
  for (const e of edges) {
    const point = [0.26, 0.36, 0.64, 0.74, 0.44, 0.56]
      .map((t) => [
        e.first[0] + (e.last[0] - e.first[0]) * t,
        e.first[1] + (e.last[1] - e.first[1]) * t,
      ])
      .find(
        ([x, y]) =>
          !chosen.some((p) => Math.hypot(p[0] - x, p[1] - y) < 30) &&
          !edges.some(
            (other) =>
              other !== e &&
              segmentBoxRange(other.first, other.last, {
                x: x - 12,
                y: y - 12,
                width: 24,
                height: 24,
              }) !== null,
          ),
      );
    if (!point)
      throw new RangeError(
        "Relationship keys have no clear position on their actual links; reduce the supplied relationship density",
      );
    e.keyX = point[0];
    e.keyY = point[1];
    chosen.push(point);
  }
  const radius = ring + nodeRadius,
    cx = PEER.margin + radius,
    cy = PEER.margin + radius,
    ledgerX = cx + radius + PEER.gap,
    width =
      ledgerX + 28 + Math.max(...edges.map((e) => e.text.width)) + PEER.margin;
  const ledgerHeight =
      edges.reduce((n, e) => n + Math.max(26, e.text.height) + 16, 0) - 16,
    top = Math.max(PEER.margin, cy - ledgerHeight / 2);
  let y = top;
  for (const e of edges) {
    e.ledgerY = y;
    y += Math.max(26, e.text.height) + 16;
  }
  const bottom = Math.max(cy + radius, y),
    note = wrapLines(p.footnote, {
      maxWidth: width - 36,
      wordCap: width - 36,
      style: TYPE_SCALE.small,
      measureText,
    });
  return {
    nodes,
    edges,
    ring,
    nodeRadius,
    cx,
    cy,
    ledgerX,
    note,
    noteY: bottom + 22,
    width,
    height: bottom + 22 + note.height + 18,
  };
}
export function DiagramBody({ layout: l }) {
  const theme = useTheme(),
    colors = itemColors(l.nodes.length, {
      colors: "palette",
      palette: theme.colors.palette,
    });
  return (
    <g>
      <circle
        cx={l.cx}
        cy={l.cy}
        r={l.ring}
        fill="none"
        stroke={theme.colors.edge}
        strokeDasharray="3 7"
      />
      {l.edges.map((e) => (
        <Connector
          key={e.index}
          x1={l.cx + e.first[0]}
          y1={l.cy + e.first[1]}
          x2={l.cx + e.last[0]}
          y2={l.cy + e.last[1]}
          color={colors[e.fromNode.index]}
          head={{ length: 8, halfWidth: 4 }}
        />
      ))}
      {l.nodes.map((n) => (
        <g key={n.id}>
          <circle
            cx={l.cx + n.x}
            cy={l.cy + n.y}
            r={l.nodeRadius}
            fill={theme.colors.surface}
            stroke={colors[n.index]}
            strokeWidth={1.5}
          />
          <TextLines
            textLines={n.text}
            x={l.cx + n.x}
            y={l.cy + n.y - n.text.height / 2}
            anchor="middle"
          />
        </g>
      ))}
      {l.edges.map((e) => (
        <g key={e.index}>
          <Marker
            x={l.cx + e.keyX}
            y={l.cy + e.keyY}
            size="lg"
            label={e.key}
            color={colors[e.fromNode.index]}
          />
          <Marker
            x={l.ledgerX}
            y={e.ledgerY + 12}
            size="lg"
            label={e.key}
            color={colors[e.fromNode.index]}
          />
          <TitleBlock titleBlock={e.text} x={l.ledgerX + 24} y={e.ledgerY} />
        </g>
      ))}
      <TextLines
        textLines={l.note}
        x={PEER.margin}
        y={l.noteY}
        textColor={theme.colors.muted}
      />
    </g>
  );
}

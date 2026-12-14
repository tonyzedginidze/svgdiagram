import React from "react";
import {
  Surface,
  StyleShape,
  TextLines,
  Pill,
  measurePill,
  wrapLines,
  styleText,
  styleGeometry,
  itemColors,
  cardShadowReach,
} from "svgdiagram-ai/kit";
const TRIANGLE = Object.freeze({ minWidth: 480, minHeight: 360 });

function contentScale(points, [x, y], { width, height }, padding) {
  const winding = Math.sign(points.reduce((area, [ax, ay], index) => {
    const [bx, by] = points[(index + 1) % points.length];
    return area + ax * by - ay * bx;
  }, 0));
  return Math.max(...points.map(([ax, ay], index) => {
    const [bx, by] = points[(index + 1) % points.length],
      dx = bx - ax,
      dy = by - ay,
      distance = winding * (dx * (y - ay) - dy * (x - ax));
    if (distance <= 0) throw new Error("Contribution text must be anchored inside its face");
    return (Math.abs(dy) * width / 2 + Math.abs(dx) * height / 2 + padding * Math.hypot(dx, dy)) / distance;
  }));
}

export function layoutDiagram(p, measureText, options) {
  const s = styleText(options),
    g = styleGeometry(options),
    groups = p.groups.map((v) => ({
      name: wrapLines(v.name, {
        style: s.title,
        maxWidth: 146,
        wordCap: 24 * s.title.size,
        measureText,
      }),
      description: wrapLines(v.description, {
        style: s.description,
        maxWidth: 146,
        wordCap: 40 * s.description.size,
        measureText,
      }),
    })),
    center = measurePill(p.center, { measureText });
  const w = Math.max(
      TRIANGLE.minWidth,
      ...groups.map((v) => Math.max(v.name.width, v.description.width) * 3.5),
    ),
    h = Math.max(
      TRIANGLE.minHeight,
      ...groups.map((v) => (v.name.height + v.description.height + 8) * 4.4),
    );
  const vertices = [
      [w / 2, 12],
      [12, h],
      [w - 12, h],
    ],
    midTL = [(w / 2 + 12) / 2, (h + 12) / 2],
    midTR = [(w * 1.5 - 12) / 2, (h + 12) / 2],
    focus = [w / 2, (h * 2) / 3],
    base = [w / 2, h];
  const faces = [
    [vertices[0], midTL, focus, midTR],
    [vertices[2], midTR, focus, base],
    [vertices[1], base, focus, midTL],
  ].map((points) => {
    const cx = points.reduce((a, p) => a + p[0], 0) / points.length,
      cy = points.reduce((a, p) => a + p[1], 0) / points.length;
    return points.map(([x, y]) => {
      const d = Math.hypot(cx - x, cy - y),
        inset = g.gap / 5;
      return [x + ((cx - x) * inset) / d, y + ((cy - y) * inset) / d];
    });
  });
  const anchors = [[w / 2, h * 0.4], [w * 0.72, h * 0.86], [w * 0.28, h * 0.86]],
    blocks = groups.map(({ name, description }) => ({ width: Math.max(name.width, description.width), height: name.height + description.height + 8 })),
    scale = Math.max(
      1,
      ...blocks.map((block, index) => contentScale(faces[index], anchors[index], block, g.padding)),
      contentScale(vertices, focus, center, g.padding),
      ...blocks.map((block, index) => (block.height / 2 + center.height / 2 + g.gap) / Math.abs(anchors[index][1] - focus[1])),
    ),
    scaled = ([x, y]) => [x * scale, y * scale];
  return {
    width: w * scale + cardShadowReach(options),
    height: h * scale + 16 + cardShadowReach(options),
    groups,
    faces: faces.map((points) => points.map(scaled)),
    anchors: anchors.map(scaled),
    focus: scaled(focus),
    center,
    g,
  };
}
export function Body({ layout: l, options }) {
  const colors = itemColors(3, options);
  return (
    <g>
      <Surface x={0} y={0} width={l.width} height={l.height} border={false} />
      {l.groups.map((v, i) => {
        const [x, y] = l.anchors[i],
          top = y - (v.name.height + v.description.height + 8) / 2;
        return (
          <StyleShape
            key={i}
            points={l.faces[i]}
            color={colors[i]}
            treatment={l.g}
          >
            <TextLines textLines={v.name} x={x} y={top} anchor="middle" />
            <TextLines
              textLines={v.description}
              x={x}
              y={top + v.name.height + 8}
              anchor="middle"
            />
          </StyleShape>
        );
      })}
      <Pill
        pill={l.center}
        x={l.focus[0] - l.center.width / 2}
        y={l.focus[1] - l.center.height / 2}
      />
    </g>
  );
}

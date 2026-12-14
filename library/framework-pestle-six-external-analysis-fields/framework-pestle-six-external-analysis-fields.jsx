import React from "react";
import {
  pointOnCircle,
  Connector,
  StyleShape,
  TextLines,
  TitleBlock,
  wrapLines,
  wrapTitleBlock,
  styleText,
  styleGeometry,
  useTheme,
  itemColors,
} from "svgdiagram-ai/kit";

// Text envelopes determine radial clearances inside six fitted frame fields.
const ROLES = Object.freeze([
  "political",
  "economic",
  "social",
  "technological",
  "legal",
  "environmental",
]);
export function layout(p, measureText, options) {
  const style = styleText(options),
    groups = ROLES.map((kind, i) => {
      const g = p.groups.find((g) => g.kind === kind),
        text = wrapTitleBlock(
          { title: g.title },
          { maxWidth: 146, wordCap: 24 * style.title.size, measureText, style },
        ),
        points = (g.points.length ? g.points : [p.unknownLabel]).map((s) =>
          wrapLines(s, {
            maxWidth: 146,
            wordCap: 64 * style.description.size,
            measureText,
            style: style.description,
          }),
        );
      return {
        ...g,
        text,
        points,
        angle: i * 60,
        width: Math.max(text.width, ...points.map((s) => s.width)),
        height:
          text.height + 10 + points.reduce((n, s) => n + s.height + 6, 0) - 6,
      };
    }),
    subject = wrapTitleBlock(p.subject, {
      maxWidth: 128,
      wordCap: 64 * style.title.size,
      measureText,
      style,
    }),
    inner = Math.max(
      82,
      (Math.hypot(subject.width, subject.height) / 2 + 16) /
        Math.cos(Math.PI / 6),
    ),
    projection = (g, a) =>
      (Math.abs(Math.sin((a * Math.PI) / 180)) * g.width) / 2 +
      (Math.abs(Math.cos((a * Math.PI) / 180)) * g.height) / 2,
    mid = Math.max(
      ...groups.map((g) =>
        Math.max(
          inner * Math.cos(Math.PI / 6) + projection(g, g.angle) + 16,
          2 *
            (Math.max(
              projection(g, g.angle - 60),
              projection(g, g.angle + 60),
            ) +
              16),
        ),
      ),
    ),
    outer = Math.max(
      ...groups.map(
        (g) => (mid + projection(g, g.angle) + 16) / Math.cos(Math.PI / 6),
      ),
    ),
    width = 48 + outer * 2;
  return {
    groups,
    subject,
    inner,
    mid,
    outer,
    width,
    height: width,
    cx: width / 2,
    cy: width / 2,
  };
}
export function Body({ layout: l, options }) {
  const t = useTheme(),
    colors = itemColors(6, {
      colors: "palette",
      palette: options.palette || t.colors.palette,
    }),
    treatment = styleGeometry(options),
    point = (r, a) =>
      pointOnCircle({ cx: l.cx, cy: l.cy, radius: r, angle: a });
  return (
    <g>
      {l.groups.map((g, i) => {
        const a = g.angle - 30,
          b = g.angle + 30,
          [x, y] = point(l.mid, g.angle);
        return (
          <g key={g.kind}>
            <StyleShape
              points={[
                point(l.outer, a),
                point(l.outer, b),
                point(l.inner, b),
                point(l.inner, a),
              ]}
              color={colors[i]}
              treatment={treatment}
            >
              <FieldText group={g} x={x} y={y - g.height / 2} />
            </StyleShape>
            <Connector
              x1={point(l.inner, a)[0]}
              y1={point(l.inner, a)[1]}
              x2={point(l.outer, a)[0]}
              y2={point(l.outer, a)[1]}
              lineWidth={4}
              color={t.colors.surface}
            />

          </g>
        );
      })}
      <TitleBlock
        titleBlock={l.subject}
        x={l.cx}
        y={l.cy - l.subject.height / 2}
        anchor="middle"
      />
    </g>
  );
}

function FieldText({ group, x, y }) {
  const { colors } = useTheme();
  let pointY = y + group.text.height + 10;
  return <g>
    <TitleBlock titleBlock={group.text} x={x} y={y} anchor="middle" />
    {group.points.map((point, index) => {
      const top = pointY;
      pointY += point.height + 6;
      return <TextLines key={index} textLines={point} x={x} y={top} anchor="middle" textColor={colors.muted} />;
    })}
  </g>;
}

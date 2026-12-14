import React from "react";
import {
  TYPE_SCALE,
  Connector,
  Marker,
  TitleBlock,
  wrapTitleBlock,
  styleText,
  useTheme,
  itemColors,
} from "svgdiagram-ai/kit";

// Measured dimensions for this composition.
const BRAID = Object.freeze({ padding: 24, spine: 128, copy: 160, gap: 26 });
export function layout(p, measureText, options) {
  const style = styleText(options),
    head = p.participants.map((x) =>
      wrapTitleBlock(
        { title: x.title },
        { maxWidth: 160, wordCap: 300 * Math.max(1, style.title.size / TYPE_SCALE.title.size), measureText, style },
      ),
    ),
    steps = p.steps.map((s) => ({
      ...s,
      text: wrapTitleBlock(
        { title: s.title, description: s.label },
        { maxWidth: BRAID.copy, wordCap: 320 * Math.max(1, style.title.size / TYPE_SCALE.title.size), measureText, style },
      ),
    }));
  const copy = Math.max(160, ...head.map((b) => b.width), ...steps.map((s) => s.text.width)),
    pitch = Math.max(86, ...steps.map((s) => s.text.height + 30)),
    top = Math.max(...head.map((b) => b.height)) + 24 + Math.max(32, steps[0].text.height / 2 + 12);
  return {
    head,
    steps,
    copy,
    pitch,
    top,
    width: 48 + 2 * copy + BRAID.spine + 2 * BRAID.gap,
    height: top + pitch * steps.length + 20,
  };
}
export function Body({ layout: l, parameters: p, options }) {
  const t = useTheme(),
    colors = itemColors(2, {
      colors: "palette",
      palette: options.palette || t.colors.palette,
    }),
    cx = l.width / 2,
    xs = [cx - BRAID.spine / 2, cx + BRAID.spine / 2];
  return (
    <g>
      {l.head.map((b, i) => (
        <TitleBlock
          key={i}
          titleBlock={b}
          x={i ? l.width - 24 : 24}
          y={24}
          anchor={i ? "end" : "start"}
        />
      ))}
      {l.steps.map((s, i) => {
        const owner = p.participants.findIndex((a) => a.id === s.owner),
          y = l.top + i * l.pitch,
          end = y + l.pitch,
          x = xs[owner],
          other = xs[1 - owner];
        return (
          <g key={i}>
            <Connector
              x1={x}
              y1={y}
              x2={other}
              y2={end}
              route="curve"
              orientation="vertical"
              color={colors[owner]}
              lineWidth={6}
              cap="round"
            />
            <Connector
              x1={other}
              y1={y}
              x2={x}
              y2={end}
              route="curve"
              orientation="vertical"
              color={colors[1 - owner]}
              lineWidth={2}
              cap="round"
            />
            <Marker x={x} y={y} color={colors[owner]} size="md" />
            <Connector
              x1={owner ? x + 12 : x - 12}
              y1={y}
              x2={owner ? x + BRAID.gap : x - BRAID.gap}
              y2={y}
            />
            <TitleBlock
              titleBlock={s.text}
              x={owner ? x + BRAID.gap + 8 : x - BRAID.gap - 8}
              y={y - s.text.height / 2}
              anchor={owner ? "start" : "end"}
            />
          </g>
        );
      })}
    </g>
  );
}

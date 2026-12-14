import React from "react";
import {
  TYPE_SCALE,
  Connector,
  Marker,
  StyleCard,
  TitleBlock,
  wrapTitleBlock,
  styleText,
  styleGeometry,
  useTheme,
  itemColors,
} from "svgdiagram-ai/kit";

// Measured dimensions for this composition.
const HELIX = Object.freeze({
  padding: 24,
  copy: 160,
  spine: 190,
  gap: 28,
  pitch: 120,
});
export function layout(p, measureText, options) {
  const style = styleText(options),
    tracks = p.tracks.map((t) => ({
      ...t,
      text: wrapTitleBlock(t, {
        maxWidth: 180,
        wordCap: 300 * Math.max(1, style.title.size / TYPE_SCALE.title.size),
        measureText,
        style,
      }),
    })),
    stages = p.stages.map((s) => ({
      ...s,
      text: wrapTitleBlock(s, {
        maxWidth: 120,
        wordCap: 260 * Math.max(1, style.title.size / TYPE_SCALE.title.size),
        measureText,
        style,
      }),
      tasks: p.tracks.map((t) => {
        const task = p.tasks.find((w) => w.group === t.id && w.stage === s.id);
        return {
          ...task,
          text: wrapTitleBlock(task, {
            maxWidth: 160,
            wordCap: 320 * Math.max(1, style.title.size / TYPE_SCALE.title.size),
            measureText,
            style,
          }),
        };
      }),
    })),
    copy = Math.max(
      160,
      ...tracks.map((t) => t.text.width + 24),
      ...stages.flatMap((s) => s.tasks).map((t) => t.text.width),
    ),
    spine = Math.max(190, ...stages.map((s) => s.text.width + 72)),
    pitch = Math.max(
      120,
      ...stages
        .flatMap((s) => [s.text, ...s.tasks.map((t) => t.text)])
        .map((b) => b.height + 68),
    ),
    top = 24 + Math.max(...tracks.map((t) => t.text.height)) + Math.max(
      48,
      stages[0].text.height / 2 + 22,
      ...stages[0].tasks.map((task) => task.text.height / 2 + 12),
    );
  return {
    tracks,
    stages,
    copy,
    spine,
    pitch,
    top,
    width: 48 + 2 * copy + spine + 2 * HELIX.gap,
    height:
      top +
      (stages.length - 1) * pitch +
      Math.max(...stages.at(-1).tasks.map((t) => t.text.height)) / 2 +
      40,
  };
}
export function Body({ layout: l, options }) {
  const t = useTheme(),
    colors = itemColors(2, {
      colors: "palette",
      palette: options.palette || t.colors.palette,
    }),
    cx = l.width / 2,
    xs = [cx - l.spine / 2, cx + l.spine / 2];
  return (
    <g>
      {l.tracks.map((s, i) => (
        <g key={s.id}>
          <Marker
            x={i ? l.width - 24 - s.text.width - 18 : 32}
            y={24 + s.text.height / 2}
            size="sm"
            color={colors[i]}
          />
          <TitleBlock
            titleBlock={s.text}
            x={i ? l.width - 24 : 48}
            y={24}
            anchor={i ? "end" : "start"}
          />
        </g>
      ))}
      {l.stages.slice(1).map((s, i) => (
        <g key={i}>
          {[0, 1].map((stream) => {
            const x1 = xs[(i + stream) % 2],
              x2 = xs[(i + 1 + stream) % 2],
              y1 = l.top + i * l.pitch,
              y2 = l.top + (i + 1) * l.pitch;
            return (
              <Connector
                key={stream}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                route="curve"
                orientation="vertical"
                lineWidth={7}
                color={colors[stream]}
                cap="round"
              />
            );
          })}
        </g>
      ))}
      {l.stages.map((s, i) => {
        const y = l.top + i * l.pitch;
        return (
          <g key={s.id}>
            <StyleCard
              x={cx - s.text.width / 2 - 12}
              y={y - s.text.height / 2 - 10}
              width={s.text.width + 24}
              height={s.text.height + 20}
              treatment={styleGeometry(options)}
            >
              <TitleBlock
                titleBlock={s.text}
                x={cx}
                y={y - s.text.height / 2}
                anchor="middle"
              />
            </StyleCard>
            {s.tasks.map((w, stream) => {
              const side = (i + stream) % 2,
                x = xs[side];
              return (
                <g key={w.group}>
                  <Marker x={x} y={y} size="md" color={colors[stream]} />
                  <Connector
                    x1={x + (side ? 12 : -12)}
                    y1={y}
                    x2={x + (side ? HELIX.gap : -HELIX.gap)}
                    y2={y}
                  />
                  <TitleBlock
                    titleBlock={w.text}
                    x={x + (side ? HELIX.gap + 8 : -HELIX.gap - 8)}
                    y={y - w.text.height / 2}
                    anchor={side ? "start" : "end"}
                  />
                </g>
              );
            })}
          </g>
        );
      })}
    </g>
  );
}

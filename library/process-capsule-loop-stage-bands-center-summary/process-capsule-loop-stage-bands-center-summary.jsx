import React from "react";
import {
  TYPE_SCALE,
  Connector,
  StyleShape,
  TitleBlock,
  wrapTitleBlock,
  styleText,
  styleGeometry,
  useTheme,
  itemColors,
  accentTint,
} from "svgdiagram-ai/kit";

// Measured dimensions for this composition.
const LOOP = Object.freeze({
  padding: 24,
  radius: 76,
  cell: 148,
  band: 60,
  gap: 24,
});
export function layout(p, measureText, options) {
  const style = styleText(options),
    groups = p.tracks.map((g) => ({
      ...g,
      heading: wrapTitleBlock(
        { title: g.title },
        { maxWidth: 180, wordCap: 280 * Math.max(1, style.title.size / TYPE_SCALE.title.size), measureText, style },
      ),
      steps: p.steps
        .filter((s) => s.group === g.id)
        .map((s) =>
          wrapTitleBlock(s, {
            maxWidth: 120,
            wordCap: 280 * Math.max(1, style.title.size / TYPE_SCALE.title.size),
            measureText,
            style,
          }),
        ),
    })),
    subject = wrapTitleBlock(p.subject, {
      maxWidth: 280,
      wordCap: 400 * Math.max(1, style.title.size / TYPE_SCALE.title.size),
      measureText,
      style,
    });
  const cell = Math.max(
      148,
      ...groups.flatMap((g) => g.steps).map((b) => b.width + 34),
    ),
    band = Math.max(
      60,
      ...groups.flatMap((g) => g.steps).map((b) => b.height + 24),
    ),
    radius = Math.max(76, (subject.height + band + 48) / 2),
    span = Math.max(...groups.map((g) => g.steps.length)) * cell,
    top = 24 + Math.max(...groups.map((g) => g.heading.height)) + 24;
  return {
    groups,
    subject,
    cell,
    band,
    radius,
    span,
    top,
    left: 24 + radius + band / 2,
    width: 48 + 2 * radius + band + span,
    height: top + 2 * radius + band + Math.max(60, groups[1].heading.height + 40),
  };
}
export function Body({ layout: l, options }) {
  const t = useTheme(),
    colors = itemColors(2, {
      colors: "palette",
      palette: options.palette || t.colors.palette,
    }),
    cy = l.top + l.band / 2 + l.radius,
    right = l.left + l.span,
    treatment = {
      ...styleGeometry(options),
      options: {
        ...options,
        cardFill: "tinted",
        shadow: "none",
        borderWeight: "none",
      },
    };
  return (
    <g>
      <Connector
        route="arc"
        arc={{ cx: right, cy, radius: l.radius, start: 0, end: 180 }}
        lineWidth={l.band}
        color={accentTint(colors[0], t)}
      />
      <Connector
        route="arc"
        arc={{ cx: l.left, cy, radius: l.radius, start: 180, end: 360 }}
        lineWidth={l.band}
        color={accentTint(colors[1], t)}
      />
      {l.groups.map((g, i) => {
        const y = cy + (i ? 1 : -1) * l.radius - l.band / 2,
          w = l.span / g.steps.length;
        return (
          <g key={g.id}>
            <TitleBlock
              titleBlock={g.heading}
              x={l.width / 2}
              y={i ? cy + l.radius + l.band / 2 + 20 : 24}
              anchor="middle"
            />
            {g.steps.map((b, j) => {
              const x = l.left + (i ? g.steps.length - 1 - j : j) * w;
              return (
                <g key={j}>
                  <StyleShape
                    points={
                      i
                        ? [
                            [x + 12, y],
                            [x + w, y],
                            [x + w - 12, y + l.band],
                            [x, y + l.band],
                            [x + 12, y + l.band / 2],
                          ]
                        : [
                            [x, y],
                            [x + w - 12, y],
                            [x + w, y + l.band / 2],
                            [x + w - 12, y + l.band],
                            [x, y + l.band],
                            [x + 12, y + l.band / 2],
                          ]
                    }
                    color={colors[i]}
                    treatment={treatment}
                  />
                  <TitleBlock
                    titleBlock={b}
                    x={x + w / 2}
                    y={y + (l.band - b.height) / 2}
                    anchor="middle"
                  />
                </g>
              );
            })}
          </g>
        );
      })}
      <TitleBlock
        titleBlock={l.subject}
        x={l.width / 2}
        y={cy - l.subject.height / 2}
        anchor="middle"
      />
    </g>
  );
}

import React from "react";
import {
  StyleShape,
  StyleCard,
  TitleBlock,
  wrapTitleBlock,
  styleText,
  styleGeometry,
  useTheme,
  itemColors,
} from "svgdiagram-ai/kit";

// Measured dimensions for this composition.
const FRAME = Object.freeze({
  padding: 24,
  sideCopy: 150,
  wideCopy: 250,
  gap: 32,
});
export function layout(p, measureText, options) {
  const style = styleText(options),
    groups = p.groups.map((g, i) => ({
      ...g,
      text: wrapTitleBlock(g, {
        maxWidth: i % 2 ? 150 : 250,
        wordCap: 64 * style.title.size,
        measureText,
        style,
      }),
    })),
    subject = wrapTitleBlock(p.subject, {
      maxWidth: 210,
      wordCap: 64 * style.title.size,
      measureText,
      style,
    }),
    side = Math.max(
      190,
      ...groups.filter((g, i) => i % 2).map((g) => g.text.width + 48),
    ),
    cap = Math.max(
      128,
      ...groups.filter((g, i) => !(i % 2)).map((g) => g.text.height + 40),
    ),
    innerW = Math.max(
      240, subject.width + 40,
      ...groups.filter((g, i) => !(i % 2)).map((g) => g.text.width - side * (1 - g.text.height / cap) + 40),
    ),
    innerH = Math.max(
      140, subject.height + 40,
      ...groups.filter((g, i) => i % 2).map((g) => g.text.height - cap * (1 - g.text.width / side) + 40),
    );
  return {
    groups,
    subject,
    side,
    cap,
    innerW,
    innerH,
    width: 48 + 2 * side + innerW,
    height: 48 + 2 * cap + innerH,
  };
}
export function Body({ layout: l, options }) {
  const t = useTheme(),
    colors = itemColors(4, {
      colors: "palette",
      palette: options.palette || t.colors.palette,
    }),
    x = 24,
    y = 24,
    r = l.width - 24,
    b = l.height - 24,
    il = x + l.side,
    ir = il + l.innerW,
    it = y + l.cap,
    ib = it + l.innerH,
    cx = l.width / 2,
    cy = l.height / 2,
    treatment = {
      ...styleGeometry(options),
      options: {
        ...options,
        cardFill: "tinted",
        shadow: "none",
        borderWeight: "fine",
      },
    },
    polygons = [
      [
        [x, y],
        [r, y],
        [ir, it],
        [il, it],
      ],
      [
        [r, y],
        [r, b],
        [ir, ib],
        [ir, it],
      ],
      [
        [x, b],
        [r, b],
        [ir, ib],
        [il, ib],
      ],
      [
        [x, y],
        [il, it],
        [il, ib],
        [x, b],
      ],
    ],
    centers = [
      [cx, y + l.cap / 2],
      [r - l.side / 2, cy],
      [cx, b - l.cap / 2],
      [x + l.side / 2, cy],
    ];
  return (
    <g>
      {l.groups.map((g, i) => (
        <g key={i}>
          <StyleShape
            points={polygons[i]}
            color={colors[i]}
            treatment={treatment}
          >
            <TitleBlock
              titleBlock={g.text}
              x={centers[i][0]}
              y={centers[i][1] - g.text.height / 2}
              anchor="middle"
            />
          </StyleShape>
        </g>
      ))}
      <StyleCard
        x={il}
        y={it}
        width={l.innerW}
        height={l.innerH}
        treatment={styleGeometry(options)}
      >
        <TitleBlock
          titleBlock={l.subject}
          x={cx}
          y={cy - l.subject.height / 2}
          anchor="middle"
        />
      </StyleCard>
    </g>
  );
}

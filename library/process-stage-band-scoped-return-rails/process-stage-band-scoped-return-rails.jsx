import React from "react";
import {
  Connector,
  StyleShape,
  StyleCard,
  TitleBlock,
  wrapTitleBlock,
  styleText,
  styleGeometry,
  useTheme,
  itemColors,
  cardShadowReach,
} from "svgdiagram-ai/kit";

const RETURN_CLEARANCE = 16;
const ATTACHMENT_INSET = 10;
const ATTACHMENT_STEP = 9;
const LABEL_PADDING_X = 8;
const LABEL_PADDING_Y = 6;

export function layout(p, measureText, options) {
  const style = styleText(options),
    shadow = cardShadowReach(options),
    stages = p.stages.map((s) => ({
      ...s,
      text: wrapTitleBlock(s, {
        maxWidth: 160,
        wordCap: Infinity,
        measureText,
        style,
      }),
    })),
    edges = p.edges.map((e) => ({
      ...e,
      from: p.stages.findIndex((s) => s.id === e.from),
      to: p.stages.findIndex((s) => s.id === e.to),
      text: wrapTitleBlock(
        { title: e.label },
        { maxWidth: 160, wordCap: Infinity, measureText, style },
      ),
    })),
    attachmentReach = ATTACHMENT_INSET + (edges.length - 1) * ATTACHMENT_STEP,
    cell = Math.max(184, ...stages.map((s) => s.text.width + 40), ...edges.map((edge) => edge.text.width + LABEL_PADDING_X * 2 + shadow + (attachmentReach + RETURN_CLEARANCE) * 2)),
    bandH = Math.max(110, ...stages.map((s) => s.text.height + 40)),
    labelHeight = Math.max(...edges.map((edge) => edge.text.height + LABEL_PADDING_Y * 2 + shadow)),
    railPitch = Math.max(72, labelHeight + RETURN_CLEARANCE * 2),
    rails = edges.map((edge, i) => {
      const y = 24 + bandH + RETURN_CLEARANCE + labelHeight / 2 + i * railPitch,
        textX = 24 + edge.from * cell - shadow / 2,
        textY = y - edge.text.height / 2;
      return {
        ...edge,
        y,
        fromX: 24 + (edge.from + 0.5) * cell + ATTACHMENT_INSET + i * ATTACHMENT_STEP,
        toX: 24 + (edge.to + 0.5) * cell - ATTACHMENT_INSET - i * ATTACHMENT_STEP,
        textX,
        textY,
        card: {
          x: textX - edge.text.width / 2 - LABEL_PADDING_X,
          y: textY - LABEL_PADDING_Y,
          width: edge.text.width + LABEL_PADDING_X * 2 + shadow,
          height: edge.text.height + LABEL_PADDING_Y * 2 + shadow,
        },
      };
    });
  return {
    stages,
    cell,
    bandH,
    edges: rails,
    startX: 24,
    width: 56 + stages.length * cell,
    height: rails.at(-1).y + labelHeight / 2 + 24,
  };
}
export function Body({ layout: l, options }) {
  const t = useTheme(),
    colors = itemColors(l.stages.length, {
      colors: "palette",
      palette: options.palette || t.colors.palette,
    }),
    treatment = styleGeometry(options),
    base = 24 + l.bandH;
  return (
    <g>
      {l.edges.map((e, i) => {
        return (
            <Connector
              key={i}
              route="orthogonal"
              points={[
                [e.fromX, base + 6],
                [e.fromX, e.y],
                [e.toX, e.y],
                [e.toX, base + 8],
              ]}
              head
              lineWidth={2}
              color={colors[e.from]}
            />
        );
      })}
      {l.edges.map((e, i) => {
        return (
            <StyleCard
              key={i}
              {...e.card}
              color={colors[e.from]}
              treatment={treatment}
            >
              <TitleBlock
                titleBlock={e.text}
                x={e.textX}
                y={e.textY}
                anchor="middle"
              />
            </StyleCard>
        );
      })}
      {l.stages.map((s, i) => {
        const x = l.startX + i * l.cell;
        return (
          <g key={s.id}>
            <StyleShape
              points={[
                [x, 24],
                [x + l.cell - 8, 24],
                [x + l.cell + 8, 24 + l.bandH / 2],
                [x + l.cell - 8, base],
                [x, base],
                [x + 16, 24 + l.bandH / 2],
              ]}
              color={colors[i]}
              treatment={treatment}
            >
              <TitleBlock
                titleBlock={s.text}
                x={x + l.cell / 2 + 5}
                y={24 + (l.bandH - s.text.height) / 2}
                anchor="middle"
              />
            </StyleShape>
          </g>
        );
      })}
    </g>
  );
}

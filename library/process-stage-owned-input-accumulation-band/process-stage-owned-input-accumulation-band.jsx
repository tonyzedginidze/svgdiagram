import React from "react";
import {
  TitleBlock,
  Connector,
  wrapTitleBlock,
  TYPE_SCALE,
  roundedPolygonPath,
  useTheme,
  itemColors,
  accentTint,
  readableInk,
  textOn,
} from "svgdiagram-ai/kit";
const JOIN = Object.freeze({
  margin: 18,
  padding: 20,
  gap: 4,
  neck: 24,
  drop: 38,
  head: 28,
});
export function layoutDiagram(p, measureText) {
  const stages = p.stages.map((s) => {
      const input = p.inputs.find((n) => n.stage === s.id);
      return {
        ...s,
        text: wrapTitleBlock(s, {
          maxWidth: 148,
          wordCap: 240,
          measureText,
          style: {
            title: TYPE_SCALE.title,
            description: TYPE_SCALE.small,
            gap: 8,
          },
        }),
        input: wrapTitleBlock(
          { title: input.label, description: input.description },
          {
            maxWidth: 140,
            wordCap: 240,
            measureText,
            style: {
              title: TYPE_SCALE.smallStrong,
              description: TYPE_SCALE.small,
              gap: 6,
            },
          },
        ),
      };
    }),
    column = Math.max(
      184,
      ...stages.flatMap((s) => [s.text.width + 40, s.input.width + 48]),
    ),
    inputHeight = Math.max(...stages.map((s) => s.input.height)) + 32,
    bandHeight = Math.max(...stages.map((s) => s.text.height)) + 40,
    bandY = JOIN.margin + inputHeight + JOIN.drop;
  return {
    stages,
    column,
    inputHeight,
    bandHeight,
    bandY,
    width: JOIN.margin * 2 + column * stages.length + JOIN.head,
    height: bandY + bandHeight + JOIN.margin,
  };
}
export function DiagramBody({ layout: l }) {
  const theme = useTheme(),
    colors = itemColors(l.stages.length, {
      colors: "palette",
      palette: theme.colors.palette,
    });
  return (
    <g>
      {l.stages.map((s, i) => {
        const fill = accentTint(colors[i], theme),
          x = JOIN.margin + i * l.column,
          c = x + l.column / 2,
          inputTop = JOIN.margin,
          top = l.bandY,
          far = x + l.column - (i === l.stages.length - 1 ? 0 : JOIN.gap),
          points = [
            [x + 16, inputTop],
            [x + l.column - 16, inputTop],
            [x + l.column - 16, inputTop + l.inputHeight],
            [c + JOIN.neck / 2, inputTop + l.inputHeight],
            [c + JOIN.neck / 2, top],
            [far, top],
            ...(i === l.stages.length - 1
              ? [[far + JOIN.head, top + l.bandHeight / 2]]
              : []),
            [far, top + l.bandHeight],
            [x, top + l.bandHeight],
            [x, top],
            [c - JOIN.neck / 2, top],
            [c - JOIN.neck / 2, inputTop + l.inputHeight],
            [x + 16, inputTop + l.inputHeight],
          ];
        return (
          <g key={s.id}>
            <path
              d={roundedPolygonPath(points, 4)}
              fill={fill}
            />
            <TitleBlock
              titleBlock={s.input}
              mutedColor={readableInk(theme.colors.muted, textOn(fill), fill)}
              x={c}
              y={inputTop + 16}
              anchor="middle"
            />
            <Connector
              x1={c}
              y1={inputTop + l.inputHeight + 8}
              x2={c}
              y2={top - 8}
              color={colors[i]}
              head={{ length: 7, halfWidth: 4 }}
            />
            <TitleBlock
              titleBlock={s.text}
              mutedColor={readableInk(theme.colors.muted, textOn(fill), fill)}
              x={c}
              y={top + 20}
              anchor="middle"
            />
          </g>
        );
      })}
    </g>
  );
}

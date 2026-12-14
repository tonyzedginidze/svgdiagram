import React from "react";
import {
  SolidShadow,
  StyleSolid,
  Surface,
  TextLines,
  Pill,
  measurePill,
  wrapLines,
  styleText,
  styleGeometry,
  itemColors,
  useTheme,
  styleCardFill,
  evenCeil,
  boxFaces,
  contactShadow,
  isometricProjection,
} from "svgdiagram-ai/kit";
const CUBE = Object.freeze({ minHalf: 30, ledgerGap: 48 });
// How far the contact band under a bottom cube reaches past its footprint, in cube widths.
const CONTACT_SPREAD = 0.06;
const unitSquare = (u, v) => [[u, v], [u + 1, v], [u + 1, v + 1], [u, v + 1]];
export function layoutDiagram(p, measureText, options) {
  const s = styleText(options),
    g = styleGeometry(options);
  let code = 0;
  const levels = p.levels.map((v) => ({
    pill: measurePill(v.label, { measureText }),
    components: v.components.map((label) => {
      code++;
      return {
        code,
        block: wrapLines(label, {
          style: s.description,
          maxWidth: 168,
          wordCap: 240,
          measureText,
        }),
        number: wrapLines(String(code), {
          style: s.title,
          maxWidth: 28,
          wordCap: 60,
          measureText,
        }),
        pill: measurePill(String(code), { measureText }),
      };
    }),
  }));
  const a = evenCeil(
      Math.max(
        CUBE.minHalf,
        ...levels.flatMap((v) =>
          v.components.map((c) => c.number.width * 2 + g.padding / 2),
        ),
      ),
    ),
    b = evenCeil(a / Math.sqrt(3)),
    h = evenCeil(a * 1.15),
    clusterWidth = a * 2 * levels.length,
    clusterHeight = levels.length * (b + h) + b;
  const groupHeights = levels.map(
      (v) =>
        v.pill.height +
        12 +
        v.components.reduce(
          (sum, c) => sum + Math.max(c.block.height, c.pill.height) + 8,
          0,
        ),
    ),
    ledgerWidth =
      Math.max(
        ...levels.map((v) => v.pill.width),
        ...levels.flatMap((v) =>
          v.components.map((c) => c.pill.width + 12 + c.block.width),
        ),
      ) +
      g.padding * 2,
    ledgerHeight =
      groupHeights.reduce((a, b) => a + b, 0) + g.gap * (levels.length - 1),
    height = Math.max(clusterHeight, ledgerHeight) + 24;
  return {
    width: clusterWidth + CUBE.ledgerGap + ledgerWidth + 24,
    height,
    project: isometricProjection({
      x: clusterWidth / 2 + 12,
      y: 12 + (height - 24 - clusterHeight) / 2 + levels.length * h,
      unitX: a,
      unitY: b,
      unitZ: h,
    }),
    b,
    h,
    levels,
    groupHeights,
    ledgerX: clusterWidth + CUBE.ledgerGap,
    ledgerWidth,
    g,
  };
}
// A cube's number in the strongest ink its face's card theme gives.
function CubeNumber(props) {
  return <TextLines {...props} anchor="middle" textColor={useTheme().colors.strong} />;
}
export function Body({ layout: l, options }) {
  const theme = useTheme(),
    colors = itemColors(l.levels.length, options),
    bottomRow = l.levels.length - 1,
    paint = {
      ...l.g,
      options: {
        ...options,
        cardFill: "solid",
        borderWeight: "none",
        shadow: "none",
      },
    };
  let cursor = 12;
  return (
    <g>
      {l.levels[bottomRow].components.map((component, j) => (
        <SolidShadow
          key={component.code}
          kind="contact"
          points={contactShadow(l.project, unitSquare(j, bottomRow - j), 0, CONTACT_SPREAD)}
        />
      ))}
      {l.levels
        .slice()
        .reverse()
        .map((level, reverse) => {
          const row = bottomRow - reverse,
            base =
              options.cardFill === "neutral"
                ? theme.colors.edge
                : styleCardFill(colors[row], theme, options);
          return (
            <g key={row}>
              {level.components.map((component, j) => {
                const faces = boxFaces(l.project, [j, row - j, bottomRow - row], [1, 1, 1]),
                  [labelX] = l.project([j + 0.5, row - j + 1, 0]);
                return (
                  <StyleSolid
                    key={component.code}
                    faces={faces}
                    color={base}
                    treatment={paint}
                    labels={{
                      left: (
                        <CubeNumber
                          textLines={component.number}
                          x={labelX}
                          y={faces.left[3][1] + (l.b + l.h - component.number.height) / 2}
                        />
                      ),
                    }}
                  />
                );
              })}
            </g>
          );
        })}
      <Surface x={l.ledgerX} y={0} width={l.ledgerWidth} height={l.height} />
      {l.levels.map((level, i) => {
        const top = cursor;
        cursor += l.groupHeights[i] + l.g.gap;
        let y = top + level.pill.height + 12;
        return (
          <g key={i}>
            <Pill
              pill={level.pill}
              x={l.ledgerX + l.g.padding}
              y={top}
              color={colors[i]}
            />
            {level.components.map((component) => {
              const at = y;
              y += Math.max(component.block.height, component.pill.height) + 8;
              return (
                <g key={component.code}>
                  <Pill
                    pill={component.pill}
                    x={l.ledgerX + l.g.padding}
                    y={at}
                    color={colors[i]}
                  />
                  <TextLines
                    textLines={component.block}
                    x={l.ledgerX + l.g.padding + component.pill.width + 12}
                    y={at}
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

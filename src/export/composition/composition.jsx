import React from "react";
import { Background } from "./composition-background.jsx";

// Draws a computed composition layout around serialized body markup, with the embedded font CSS its text needs.
export function Composition({ layout, font, fontCss, bodyMarkup, label = "Diagram", description, hiddenText = [], language }) {
  const { width, height, background, textX, textAnchor, lines, body: placement } = layout;
  const transform = placement.scale !== 1 || placement.x !== 0 || placement.y !== 0
    ? `translate(${placement.x} ${placement.y}) scale(${placement.scale})`
    : undefined;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      lang={language}
      aria-label={label}
      style={{ fontFamily: font.cssName }}
    >
      <defs><style>{fontCss + hiddenText.map(part => `g[data-diagram-text="${part}"]{display:none}`).join("")}</style></defs>
      <title>{label}</title>
      {description ? <desc>{description}</desc> : null}
      <Background background={background} width={width} height={height} />
      {lines.length ? (
        <g className="composition-text" textAnchor={textAnchor}>
          {lines.map((line) => (
            <text key={line.id} x={textX} y={line.baseline} fontSize={line.fontSize} fontWeight={line.fontWeight} fill={line.color}>
              {line.text}
            </text>
          ))}
        </g>
      ) : null}
      <g className="composition-body" transform={transform} dangerouslySetInnerHTML={{ __html: bodyMarkup }} />
    </svg>
  );
}

import React from "react";
import { centeredBaseline } from "../text/text-blocks.js";
import { useTheme } from "../themes/theme-context.js";
import { requireColor, requireMeasured, requireOneOf, requirePosition } from "./prop-checks.js";
import { primitiveClass } from "./svg-ids.js";

export const TEXT_ANCHORS = Object.freeze(["start", "middle", "end"]);
// Props a caller chooses for TextLines (position and the measured block excluded), as an option schema for generated
// controls and the source of TextLines' and TitleBlock's anchor. An unset textColor is the theme's body text color.
export const TEXT_LINES_PROPS = Object.freeze({
  anchor: { type: "choice", choices: TEXT_ANCHORS, label: "Anchor", default: "start" },
  textColor: { type: "color", label: "Text color", optional: true },
});

// Draws textLines (from wrapLines or measureLines) with its top edge at y; x is the start, middle, or end of every line per
// anchor. textColor is the theme's body text color unless given.
export function TextLines({ textLines, x, y, anchor = TEXT_LINES_PROPS.anchor.default, textColor }) {
  const { colors } = useTheme();
  textColor ??= colors.body;
  ({ x, y } = requirePosition({ x, y }, "TextLines"));
  requireMeasured(textLines, ["lines", "style"], "TextLines textLines", "wrapLines or measureLines");
  requireOneOf(anchor, TEXT_ANCHORS, "TextLines anchor");
  requireColor(textColor, "TextLines textColor");
  const { size, weight, lineSpacing, letterSpacing } = textLines.style;
  return (
    <g className={primitiveClass("text-lines", [anchor !== TEXT_LINES_PROPS.anchor.default && anchor])} textAnchor={anchor} fontSize={size} fontWeight={weight} letterSpacing={letterSpacing} fill={textColor}>
      {textLines.lines.map((line, index) => (
        <text key={index} className="diagram-text-lines-line" x={x} y={centeredBaseline(y + index * lineSpacing, textLines.style)} style={/ {2}|^ | $/.test(line) ? { whiteSpace: "pre" } : undefined}>{line}</text>
      ))}
    </g>
  );
}

// Draws titleBlock (from wrapTitleBlock) with its top edge at y, every part on the same anchor: the title in textColor and the
// eyebrow and description in eyebrowColor and mutedColor, by default the theme's strong and muted text colors.
export function TitleBlock({ titleBlock, x, y, anchor = TEXT_LINES_PROPS.anchor.default, eyebrowColor, textColor, mutedColor }) {
  const { colors } = useTheme();
  textColor ??= colors.strong;
  mutedColor ??= colors.muted;
  eyebrowColor ??= colors.muted;
  ({ x, y } = requirePosition({ x, y }, "TitleBlock"));
  requireMeasured(titleBlock, ["title", "gap", "eyebrowGap", "width", "height"], "TitleBlock titleBlock", "wrapTitleBlock");
  requireOneOf(anchor, TEXT_ANCHORS, "TitleBlock anchor");
  requireColor(eyebrowColor, "TitleBlock eyebrowColor");
  requireColor(textColor, "TitleBlock textColor");
  requireColor(mutedColor, "TitleBlock mutedColor");
  const titleTop = titleBlock.eyebrow ? y + titleBlock.eyebrow.height + titleBlock.eyebrowGap : y;
  return (
    <g className={primitiveClass("title-block", [anchor !== TEXT_LINES_PROPS.anchor.default && anchor])}>
      {titleBlock.eyebrow ? <TextLines textLines={titleBlock.eyebrow} x={x} y={y} anchor={anchor} textColor={eyebrowColor} /> : null}
      <TextLines textLines={titleBlock.title} x={x} y={titleTop} anchor={anchor} textColor={textColor} />
      {titleBlock.description ? (
        <TextLines textLines={titleBlock.description} x={x} y={titleTop + titleBlock.title.height + titleBlock.gap} anchor={anchor} textColor={mutedColor} />
      ) : null}
    </g>
  );
}

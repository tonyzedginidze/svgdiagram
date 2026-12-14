import React from "react";
import { Badge, BADGE_SIZES } from "../primitives/badge.jsx";
import { TitleBlock } from "../primitives/text-lines.jsx";
import { evenCeil } from "../layout/coordinates.js";
import { wrapTitleBlock } from "../text/text-blocks.js";
import { StyleCard } from "./style-card.jsx";
import { cardShadowReach, styleGeometry, styleText } from "./design-styles.js";

// The card of a component in an architecture diagram: an icon or logo badge beside, or over, its label and description.

// Wraps every node's label and description into a text block no wider than text.maxWidth (wider for one long word, up to
// text.wordCap scaled by the type size), and sizes the one card all of them share: as wide as the widest text, at least
// text.minWidth, and as tall as the tallest, with the treatment's padding and the room its shadow needs. nodes carry
// id, label, and description.
export function measureNodeCards(nodes, { measureText, options, text }) {
  const treatment = styleGeometry(options);
  const style = styleText(options);
  const iconSize = BADGE_SIZES[treatment.icon].badgeSize;
  const blocks = new Map(nodes.map((node) => [node.id, wrapTitleBlock({ title: node.label, description: node.description }, { maxWidth: text.maxWidth, wordCap: text.wordCap * treatment.textScale, measureText, style })]));
  const textWidth = Math.max(text.minWidth, ...[...blocks.values()].map((block) => block.width));
  const textHeight = Math.max(...[...blocks.values()].map((block) => block.height));
  const shadow = cardShadowReach(options);
  const width = evenCeil((treatment.centered ? Math.max(iconSize, textWidth) : iconSize + treatment.gap + textWidth) + treatment.padding * 2 + shadow);
  const height = evenCeil((treatment.centered ? iconSize + treatment.gap + textHeight : Math.max(iconSize, textHeight)) + treatment.padding * 2 + shadow);
  return { blocks, width, height };
}

// A card at (x, y), width by height including the room its shadow needs, its content centered in the rest.
export function StyleNodeCard({ icon, titleBlock, x, y, width, height, color, treatment }) {
  const shadow = cardShadowReach(treatment.options);
  const iconSize = BADGE_SIZES[treatment.icon].badgeSize;
  const cx = x + (width - shadow) / 2;
  const cy = y + (height - shadow) / 2;
  const contentTop = cy - (iconSize + treatment.gap + titleBlock.height) / 2;
  return <StyleCard x={x} y={y} width={width} height={height} color={color} treatment={treatment}>
    <Badge icon={icon} size={treatment.icon} x={treatment.centered ? cx - iconSize / 2 : x + treatment.padding} y={treatment.centered ? contentTop : cy - iconSize / 2} radius={treatment.iconRadius} shape={treatment.iconShape} shell={treatment.shell} color={color} />
    <TitleBlock titleBlock={titleBlock} x={treatment.centered ? cx : x + treatment.padding + iconSize + treatment.gap} y={treatment.centered ? contentTop + iconSize + treatment.gap : cy - titleBlock.height / 2} anchor={treatment.centered ? "middle" : "start"} />
  </StyleCard>;
}

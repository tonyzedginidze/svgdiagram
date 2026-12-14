import React from "react";
import { Avatar } from "../primitives/avatar.jsx";
import { BADGE_SIZES } from "../primitives/badge.jsx";
import { TitleBlock } from "../primitives/text-lines.jsx";
import { StyleCard } from "./style-card.jsx";
import { cardShadowReach } from "./design-styles.js";

export function StylePersonCard({ avatar, titleBlock, x, y, width, height, color, treatment, avatarShape }) {
  const shadow = cardShadowReach(treatment.options);
  const avatarSize = BADGE_SIZES[treatment.icon].badgeSize;
  const cx = x + (width - shadow) / 2, cy = y + (height - shadow) / 2;
  return <StyleCard x={x} y={y} width={width} height={height} color={color} treatment={treatment}>
    <Avatar avatar={avatar} x={treatment.centered ? cx - avatarSize / 2 : x + treatment.padding} y={treatment.centered ? y + treatment.padding : cy - avatarSize / 2} shape={avatarShape} shell={treatment.shell} color={color} />
    <TitleBlock titleBlock={titleBlock} x={treatment.centered ? cx : x + treatment.padding + avatarSize + treatment.gap} y={treatment.centered ? y + treatment.padding + avatarSize + treatment.gap : cy - titleBlock.height / 2} anchor={treatment.centered ? "middle" : "start"} />
  </StyleCard>;
}

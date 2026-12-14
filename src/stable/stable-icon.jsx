import React from "react";
import { resolveIcon } from "../icons/icon-sets.js";
import { Icon } from "../primitives/icon.jsx";

export function StableIcon({ icon, color, ...props }) {
  const tint = color !== undefined && !resolveIcon(icon).palette ? color : undefined;
  return <Icon {...props} icon={icon} color={tint} />;
}

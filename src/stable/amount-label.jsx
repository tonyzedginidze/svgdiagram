import React from "react";
import { sameHex } from "../color/hex-color.js";
import { accentPaint } from "../color/palette.js";
import { PILL, PILL_SIZES, Pill, measurePill } from "../primitives/pill.jsx";
import { Surface } from "../primitives/surface.jsx";
import { TextLines } from "../primitives/text-lines.jsx";
import { measureLines } from "../text/text-blocks.js";
import { TYPE_SCALE } from "../text/type-scale.js";
import { useTheme } from "../themes/theme-context.js";

const { paddingX, height } = PILL_SIZES.sm;

export function measureAmountLabel(amount, measureText) {
  const label = amount.trim();
  if (label.length <= PILL.maxLength) {
    const pill = measurePill(label, { size: "sm", measureText });
    return { pill, width: pill.width, height: pill.height };
  }
  const textLines = measureLines([label], { style: TYPE_SCALE.smallStrong, measureText });
  return { textLines, width: Math.ceil(textLines.width) + paddingX * 2, height };
}

export function AmountLabel({ label, x, y, color, variant, backdrop }) {
  const theme = useTheme();
  if (label.pill) return <Pill pill={label.pill} x={x} y={y} color={color} variant={variant} backdrop={backdrop} />;
  color ??= theme.colors.accent;
  variant ??= theme.variant;
  const ground = backdrop ?? theme.colors.backdrop;
  const style = ground && sameHex(accentPaint(color, variant, theme).fill, ground) ? "outline" : variant;
  const { fill, border, text } = accentPaint(color, style, theme);
  return (
    <>
      <Surface x={x} y={y} width={label.width} height={label.height} radius="full" fill={fill} border={style === "outline" ? border : false} lift={false} finish="flat" />
      <TextLines textLines={label.textLines} x={x + paddingX} y={y + (label.height - label.textLines.height) / 2} textColor={text} />
    </>
  );
}

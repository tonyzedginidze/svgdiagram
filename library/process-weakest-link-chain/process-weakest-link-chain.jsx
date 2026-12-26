import React from "react";
import {
  englishLabels,
  TextLines, TitleBlock, TYPE_SCALE, amountFormatter, evenCeil, measureLines, mixHex, readableInk, roundCoordinate, roundedRectPath,
  scopedId, styleText, useTheme, wrapTitleBlock,
} from "svgdiagram-ai/kit";

// The smallest value a link may have as a share of the largest: below it the wire is too thin to read to scale.
export const THINNEST_SHARE = 0.125;
// One link: its outer length and height, the thickness of the thickest wire, the clear ground left between two
// interlocked wires, the ground-coloured casing that separates a wire from the one it passes over, and its sheen.
const LINK = Object.freeze({ length: 156, height: 72, wire: 24, clear: 14, casing: 2.5, sheen: 0.16 });
const CAPTION = Object.freeze({ stem: 14, gap: 5, columnGap: 18 });
const SUMMARY = Object.freeze({ width: 240, gap: 22 });
const KEY = Object.freeze({ gap: 14, sample: 30 });

// The centerline of a link's wire: the link's outer stadium drawn in by half the wire's thickness.
const wirePath = (left, top, length, thickness) => roundedRectPath({
  x: roundCoordinate(left + thickness / 2), y: roundCoordinate(top + thickness / 2),
  width: roundCoordinate(length - thickness), height: roundCoordinate(LINK.height - thickness), radius: roundCoordinate((LINK.height - thickness) / 2),
});

export function layoutWeakestLink({ stages, valueLabel, unit = "" }, measureText, options = {}, localize = englishLabels) {
  const values = stages.map(({ value }) => value), peak = Math.max(...values), least = Math.min(...values);
  const format = amountFormatter(values, { suffix: unit }, localize.language);
  // Each link overlaps the next by two full wires and the clear ground between them, so every pair interlocks alike.
  const overlap = LINK.wire * 2 + LINK.clear, minPitch = LINK.length - overlap;
  const style = styleText(options);
  const captions = stages.map(({ label, value }) => wrapTitleBlock({ title: label, description: format(value) },
    { measureText, style, maxWidth: minPitch * 2 - CAPTION.columnGap, wordCap: Infinity }));
  const sameSideReach = Math.max(...captions.slice(2).map((caption, index) => (caption.width + captions[index].width) / 2 + CAPTION.columnGap));
  const pitch = Math.max(minPitch, Math.ceil(sameSideReach / 2)), length = pitch + overlap;
  const weakest = stages.filter(({ value }) => value === least);
  const summary = wrapTitleBlock({
    eyebrow: weakest.length > 1 ? localize("Weakest links") : localize("Weakest link"),
    title: weakest.map(({ label }) => label).join(", "),
    description: localize("{0} of {1} is the least along the chain", [valueLabel, format(least)]),
  }, { measureText, style, maxWidth: SUMMARY.width, wordCap: Infinity });
  const key = measureLines([localize("Link thickness shows {0}{1}", [valueLabel.charAt(0).toLocaleLowerCase(localize.language ?? "en"), valueLabel.slice(1)])], { measureText, style: TYPE_SCALE.small });

  const above = Math.max(0, ...captions.filter((_, index) => index % 2 === 0).map(({ height }) => height));
  const below = Math.max(0, ...captions.filter((_, index) => index % 2 === 1).map(({ height }) => height));
  const chainWidth = length + pitch * (stages.length - 1);
  const chainLeft = roundCoordinate(Math.max(LINK.casing, ...captions.map((caption, index) => caption.width / 2 - length / 2 - index * pitch)));
  const headerHeight = Math.max(summary.height, key.height);
  const top = roundCoordinate(headerHeight + SUMMARY.gap + above + CAPTION.gap + CAPTION.stem);
  const middle = top + LINK.height / 2;
  const links = stages.map(({ value }, index) => {
    const left = roundCoordinate(chainLeft + index * pitch), thickness = roundCoordinate((value / peak) * LINK.wire);
    const up = index % 2 === 0, center = roundCoordinate(left + length / 2), caption = captions[index];
    return {
      left, thickness, path: wirePath(left, top, length, thickness), weakest: value === least, center, caption, up,
      stem: up ? [top - 2, top - CAPTION.stem] : [top + LINK.height + 2, top + LINK.height + CAPTION.stem],
      captionY: roundCoordinate(up ? top - CAPTION.stem - CAPTION.gap - caption.height : top + LINK.height + CAPTION.stem + CAPTION.gap),
      // Where this link passes over the next one: the lower half of the stretch the two share.
      under: index < stages.length - 1 ? { x: roundCoordinate(left + length - overlap - 3), y: middle, width: overlap + 6, height: LINK.height / 2 + 4 } : null,
    };
  });
  const right = Math.max(chainLeft + chainWidth + LINK.casing, ...links.map(({ center, caption }) => center + caption.width / 2));
  const width = evenCeil(Math.max(right, summary.width + 40 + KEY.sample + KEY.gap + key.width) + 2);
  return {
    links, summary, key, top, width,
    height: evenCeil(top + LINK.height + (below ? CAPTION.stem + CAPTION.gap + below : 0) + 4), accent: options.accent,
  };
}

function Wire({ link, body, sheen, ground }) {
  return <g fill="none">
    <path d={link.path} stroke={ground} strokeWidth={link.thickness + LINK.casing * 2} />
    <path d={link.path} stroke={body} strokeWidth={link.thickness} />
    <path d={link.path} stroke={sheen} strokeWidth={roundCoordinate(link.thickness * LINK.sheen)} strokeOpacity={0.7} strokeLinecap="round" strokeDasharray="46 400" />
  </g>;
}

export function WeakestLinkBody({ layout }) {
  const theme = useTheme(), { colors } = theme;
  const accent = layout.accent ?? colors.accent, ground = theme.grounds[0].background;
  const steel = readableInk(mixHex(colors.muted, colors.surface, 0.42), colors.contrast, ground, 1.9);
  const paint = (link) => (link.weakest
    ? { body: accent, sheen: mixHex(accent, colors.surface, 0.5) }
    : { body: steel, sheen: mixHex(steel, colors.surface, 0.55) });
  const { links, summary, key } = layout;
  return <g>
    <TitleBlock titleBlock={summary} x={0} y={0} />
    <path d={`M${layout.width - key.width - KEY.gap - KEY.sample} ${key.height / 2}h${KEY.sample}`} stroke={steel} strokeWidth={LINK.wire / 2} strokeLinecap="round" />
    <TextLines textLines={key} x={layout.width} y={0} anchor="end" textColor={colors.muted} />
    {links.map((link, index) => <Wire key={index} link={link} ground={ground} {...paint(link)} />)}
    {links.filter(({ under }) => under).map((link, index) => {
      const clip = scopedId("link-over", [link.under.x, link.under.y, link.thickness]);
      return <g key={index}>
        <defs><clipPath id={clip}><rect x={link.under.x} y={link.under.y} width={link.under.width} height={link.under.height} /></clipPath></defs>
        <g clipPath={`url(#${clip})`}><Wire link={link} ground={ground} {...paint(link)} /></g>
      </g>;
    })}
    {links.map((link, index) => <g key={index}>
      <path d={`M${link.center} ${link.stem[0]}V${link.stem[1]}`} stroke={colors.line} strokeWidth={1.5} strokeLinecap="round" />
      <TitleBlock titleBlock={link.caption} x={link.center} y={link.captionY} anchor="middle" textColor={link.weakest ? readableInk(accent, colors.contrast, ground) : undefined} />
    </g>)}
  </g>;
}

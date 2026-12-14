import React from "react";
import {
  BADGE_SIZES, Badge, Connector, Marker, Surface, TYPE_SCALE, TextLines, accentShade, evenCeil, markerExtent,
  measureBadgeLabel, mixHex, rampColors, roundCoordinate, scopedId, seriesColors, styleGeometry, styleText, useTheme,
  wordFitWidth, wrapLines,
} from "svgdiagram-ai/kit";

// Taut horizontal interlocking chain geometry around y = 0. Odd steps (index 0, 2, 4, 6) are compact horizontal
// stadium links; even steps (index 1, 3, 5) are tall open-face stadium links holding centered numbered badges inside
// their apertures. Adjacent links overlap by 44px so their top and bottom bars weave over and under cleanly.
const CHAIN = Object.freeze({
  pitch: 118,
  narrowW: 140,
  narrowH: 48,
  tallW: 146,
  tallH: 88,
  tubeW: 18,
  haloPad: 5,
  extrudeY: 3.5,
  specularOffset: 4.5,
  specularWidth: 2.2,
  specularOpacity: 0.44,
  outlineWidth: 1,
});

// Staggered above-and-below numbered callouts aligned on each link's horizontal center.
const CALLOUT = Object.freeze({
  badge: "sm",
  maxTextWidth: 184,
  colGap: 18,
  titleGap: 4,
  topBadgeGap: 14,
  topTextGap: 10,
  bottomStemGap: 20,
  bottomTextGap: 10,
  marker: "sm",
});

// Directional tubular shading for the sculpted 3D chain links.
const SHADE = Object.freeze({
  litMix: 0.26,
  darkMix: 0.22,
  rimDarkMix: 0.36,
  rampFaintest: 0.62,
  shadowGap: 14,
  shadowRy: 6,
  shadowOpacity: 0.05,
});

export function layoutInterlockedChain({ steps }, measureText, options = {}) {
  const { padding, spacing } = styleGeometry(options);
  const style = styleText(options);
  const count = steps.length;
  const badgeSize = BADGE_SIZES[CALLOUT.badge].badgeSize;
  const markerReach = markerExtent(CALLOUT.marker);

  // Ensure adjacent callouts in the same row (which sit 2 * pitch apart) always have clean horizontal separation.
  const words = steps.flatMap(({ title, description }) => [
    wordFitWidth(title, style.title, { maxWidth: 0, wordCap: Infinity, measureText }),
    wordFitWidth(description, TYPE_SCALE.small, { maxWidth: 0, wordCap: Infinity, measureText }),
  ]);
  const basePitch = CHAIN.pitch + spacing * 6;
  const pitch = Math.max(basePitch, Math.ceil((Math.max(...words) + CALLOUT.colGap) / 2));
  const linkExtension = pitch - basePitch;
  const maxColW = Math.min(CALLOUT.maxTextWidth, pitch * 2 - CALLOUT.colGap);
  const wordCap = pitch * 2 - CALLOUT.colGap;

  const tallHalfOuter = CHAIN.tallH / 2 + CHAIN.tubeW / 2;
  const narrowHalfOuter = CHAIN.narrowH / 2 + CHAIN.tubeW / 2;

  const links = steps.map((step, index) => {
    const isTall = index % 2 === 1;
    const cx = roundCoordinate(index * pitch);
    const w = (isTall ? CHAIN.tallW : CHAIN.narrowW) + linkExtension;
    const h = isTall ? CHAIN.tallH : CHAIN.narrowH;
    const numLabel = measureBadgeLabel(String(index + 1), { size: CALLOUT.badge, measureText });
    const title = wrapLines(step.title, { style: style.title, maxWidth: maxColW, wordCap, measureText });
    const description = wrapLines(step.description, { style: TYPE_SCALE.small, maxWidth: maxColW, wordCap, measureText });
    const textW = Math.ceil(Math.max(title.width, description.width));
    const textH = title.height + CALLOUT.titleGap + description.height;

    let badge, stem, marker, titleY, descriptionY, topBound, bottomBound;
    if (!isTall) {
      // Narrow link: numbered badge sits cleanly above the tall-link envelope, with stem down to the narrow link's top rim.
      const badgeBottom = roundCoordinate(-tallHalfOuter - CALLOUT.topBadgeGap);
      const badgeTop = roundCoordinate(badgeBottom - badgeSize);
      badge = { x: roundCoordinate(cx - badgeSize / 2), y: badgeTop };
      const linkTopY = roundCoordinate(-narrowHalfOuter);
      marker = { x: cx, y: linkTopY };
      stem = { x1: cx, y1: badgeBottom, x2: cx, y2: roundCoordinate(linkTopY - markerReach) };
      descriptionY = roundCoordinate(badgeTop - CALLOUT.topTextGap - description.height);
      titleY = roundCoordinate(descriptionY - CALLOUT.titleGap - title.height);
      topBound = titleY;
      bottomBound = narrowHalfOuter + CHAIN.extrudeY;
    } else {
      // Tall link: numbered badge sits centered inside the open link aperture; stem drops from bottom rim to callout below.
      badge = { x: roundCoordinate(cx - badgeSize / 2), y: roundCoordinate(-badgeSize / 2) };
      const linkBottomY = roundCoordinate(tallHalfOuter);
      marker = { x: cx, y: linkBottomY };
      const stemEndY = roundCoordinate(linkBottomY + CALLOUT.bottomStemGap);
      stem = { x1: cx, y1: roundCoordinate(linkBottomY + markerReach), x2: cx, y2: stemEndY };
      titleY = roundCoordinate(stemEndY + CALLOUT.bottomTextGap);
      descriptionY = roundCoordinate(titleY + title.height + CALLOUT.titleGap);
      topBound = -tallHalfOuter;
      bottomBound = descriptionY + description.height;
    }

    const halfLinkOuterW = w / 2 + CHAIN.tubeW / 2;
    return {
      index,
      isTall,
      cx,
      rect: { x: roundCoordinate(cx - w / 2), y: roundCoordinate(-h / 2), width: w, height: h, rx: h / 2 },
      numLabel,
      title,
      description,
      badge,
      marker,
      stem,
      titleY,
      descriptionY,
      bounds: {
        left: Math.min(cx - halfLinkOuterW, cx - textW / 2),
        right: Math.max(cx + halfLinkOuterW, cx + textW / 2),
        top: topBound,
        bottom: bottomBound,
      },
    };
  });

  const left = Math.min(...links.map((l) => l.bounds.left));
  const right = Math.max(...links.map((l) => l.bounds.right));
  const top = Math.min(...links.map((l) => l.bounds.top));
  const bottom = Math.max(...links.map((l) => l.bounds.bottom));
  const chainLeft = links[0].rect.x - CHAIN.tubeW / 2;
  const lastLink = links.at(-1);
  const chainRight = lastLink.rect.x + lastLink.rect.width + CHAIN.tubeW / 2;

  return {
    width: evenCeil(right - left + 4 + padding * 2),
    height: evenCeil(bottom - top + 4 + padding * 2),
    shiftX: roundCoordinate(padding - (left - 2)),
    shiftY: roundCoordinate(padding - (top - 2)),
    links,
    clipBox: { x: roundCoordinate(chainLeft - 24), y: 0, width: roundCoordinate(chainRight - chainLeft + 48), height: roundCoordinate(tallHalfOuter + 24) },
    shadow: {
      cx: roundCoordinate((chainLeft + chainRight) / 2),
      cy: roundCoordinate(tallHalfOuter + SHADE.shadowGap),
      rx: roundCoordinate((chainRight - chainLeft) * 0.44),
      ry: SHADE.shadowRy,
    },
  };
}

function ChainLinkShape({ link, paint, ground, dark, withHalo }) {
  const { x, y, width, height, rx } = link.rect;
  return <g>
    {withHalo && <rect x={x} y={y} width={width} height={height} rx={rx} fill="none" stroke={ground} strokeWidth={CHAIN.tubeW + CHAIN.haloPad * 2} />}
    {!dark && <rect x={x} y={y + CHAIN.extrudeY} width={width} height={height} rx={rx} fill="none" stroke={paint.rimDark} strokeWidth={CHAIN.tubeW} />}
    <rect x={x} y={y} width={width} height={height} rx={rx} fill="none" stroke={dark ? paint.tone : `url(#${paint.grad.id})`} strokeWidth={CHAIN.tubeW} />
    {!dark && <rect x={x} y={y - CHAIN.specularOffset} width={width} height={height} rx={rx} fill="none" stroke={paint.light} strokeOpacity={CHAIN.specularOpacity} strokeWidth={CHAIN.specularWidth} />}
  </g>;
}

export function InterlockedChainBody({ layout, options = {} }) {
  const theme = useTheme();
  const { colors } = theme;
  const dark = theme.mode === "dark";
  const ink = dark ? colors.surface : colors.strong;
  const light = dark ? colors.strong : colors.surface;
  const accent = options.accent || colors.accent;
  const ground = colors.soft;

  const tones = options.colors === "palette"
    ? seriesColors(layout.links.length, { palette: options.palette || colors.palette, theme })
    : rampColors(accent, layout.links.length, { faintest: SHADE.rampFaintest, deepest: 0, theme });

  const paints = layout.links.map((link) => {
    const tone = tones[link.index];
    const stops = [
      [0, mixHex(tone, light, SHADE.litMix)],
      [0.52, tone],
      [1, mixHex(tone, ink, SHADE.darkMix)],
    ];
    return {
      tone,
      light,
      rimDark: mixHex(tone, ink, SHADE.rimDarkMix),
      grad: { id: scopedId("chain-tube", stops.map(([, c]) => c)), stops },
    };
  });

  const uniqueGrads = [...new Map(paints.map((p) => [p.grad.id, p.grad])).values()];
  const lowerClipId = scopedId("chain-lower-weave", [layout.clipBox.x, layout.clipBox.y, layout.clipBox.width, layout.clipBox.height]);

  const tallLinks = layout.links.filter((l) => l.isTall);
  const narrowLinks = layout.links.filter((l) => !l.isTall);

  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={ground} border={false} finish="flat" lift={false} radius={0} />
    <g transform={`translate(${layout.shiftX} ${layout.shiftY})`}>
      <defs>
        {!dark && uniqueGrads.map((grad) => (
          <linearGradient key={grad.id} id={grad.id} x1="0" y1="0" x2="0" y2="1">
            {grad.stops.map(([offset, color]) => <stop key={offset} offset={offset} stopColor={color} />)}
          </linearGradient>
        ))}
        <clipPath id={lowerClipId}>
          <rect x={layout.clipBox.x} y={layout.clipBox.y} width={layout.clipBox.width} height={layout.clipBox.height} />
        </clipPath>
      </defs>

      {!dark && <ellipse cx={layout.shadow.cx} cy={layout.shadow.cy} rx={layout.shadow.rx} ry={layout.shadow.ry} fill={colors.strong} fillOpacity={SHADE.shadowOpacity} />}

      {/* Pass 1: tall open-face links in full (underneath narrow links on the top half). */}
      {tallLinks.map((link) => (
        <ChainLinkShape key={`tall-base-${link.index}`} link={link} paint={paints[link.index]} ground={ground} dark={dark} withHalo={false} />
      ))}

      {/* Pass 2: narrow horizontal links with halo cutout so their top bars weave cleanly OVER the tall links. */}
      {narrowLinks.map((link) => (
        <ChainLinkShape key={`narrow-${link.index}`} link={link} paint={paints[link.index]} ground={ground} dark={dark} withHalo={true} />
      ))}

      {/* Pass 3: lower half (y >= 0) of tall links with halo cutout so their bottom arcs weave cleanly OVER the narrow links. */}
      <g clipPath={`url(#${lowerClipId})`}>
        {tallLinks.map((link) => (
          <ChainLinkShape key={`tall-over-${link.index}`} link={link} paint={paints[link.index]} ground={ground} dark={dark} withHalo={true} />
        ))}
      </g>

      {/* Stems, markers, numbered badges, and alternating above/below callouts. */}
      {layout.links.map((link) => {
        const tone = tones[link.index];
        const badgeColor = options.colors === "palette" ? tone : accent;
        return <g key={`callout-${link.index}`}>
          <Connector {...link.stem} cap="round" />
          <Marker x={link.marker.x} y={link.marker.y} size={CALLOUT.marker} color={badgeColor} backdrop={tone} />
          <Badge label={link.numLabel} size={CALLOUT.badge} x={link.badge.x} y={link.badge.y} radius="full" variant="solid" shell={false} color={badgeColor} />
          <TextLines textLines={link.title} x={link.cx} y={link.titleY} anchor="middle" textColor={accentShade(badgeColor, theme)} />
          <TextLines textLines={link.description} x={link.cx} y={link.descriptionY} anchor="middle" textColor={colors.muted} />
        </g>;
      })}
    </g>
  </g>;
}

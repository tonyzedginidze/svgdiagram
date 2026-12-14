import React from "react";
import {
  Icon, LINE_WIDTHS, TYPE_SCALE, TextLines, TitleBlock, evenCeil, itemColors,
  mixHex, rampColors, roundCoordinate, scopedId, styleText, textOn, useTheme,
  wrapEyebrow, wrapLines, wrapTitleBlock,
} from "svgdiagram-ai/kit";

// Fish silhouette proportions, accordion panel widths, recessed return pleat spacing, and tail/head anchors.
const FISH = Object.freeze({
  tailWidth: 108,
  tailHalfHeight: 112,
  tailGap: 20,
  panelWidth: 122,
  foldGap: 32,
  headGap: 22,
  headWidth: 106,
  maxHalfHeight: 158,
  tailPeduncleRatio: 0.48,
  pleatDrop: 66,
  iconSize: 26,
  padX: 12,
  padY: 16,
  samples: 14,
});

const pt = (x, y) => `${roundCoordinate(x)} ${roundCoordinate(y)}`;

// Smooth C1-continuous fish-body half-height envelope for u in [0, 1] from body start (u = 0) to nose tip (u = 1).
function fishHalfHeight(u, maxHalf) {
  const peak = 0.54;
  if (u <= 0) return maxHalf * FISH.tailPeduncleRatio;
  if (u >= 1) return 0;
  if (u < peak) {
    const t = (peak - u) / peak;
    return maxHalf * (FISH.tailPeduncleRatio + (1 - FISH.tailPeduncleRatio) * Math.cos(t * (Math.PI / 2)));
  }
  const t = (u - peak) / (1 - peak);
  return maxHalf * Math.sqrt(Math.max(0, 1 - t * t));
}

// Curved panel slice of the fish envelope between xL and xR (sampled smoothly along top and bottom contours).
function panelSlicePath(xL, xR, xBodyStart, bodySpan, yMid, maxHalf) {
  const topPts = [];
  const botPts = [];
  for (let s = 0; s <= FISH.samples; s += 1) {
    const x = xL + (xR - xL) * (s / FISH.samples);
    const u = (x - xBodyStart) / bodySpan;
    const hh = fishHalfHeight(u, maxHalf);
    topPts.push([x, yMid - hh]);
    botPts.push([x, yMid + hh]);
  }
  const all = [...topPts, ...botPts.reverse()];
  return {
    path: `M${all.map(([x, y]) => pt(x, y)).join("L")}Z`,
    topL: topPts[0],
    topR: topPts.at(-1),
    botL: botPts.at(-1),
    botR: botPts[0],
  };
}

// Curved fish head D-cap from xHeadL to xHeadR (nose tip at u = 1).
function headCapPath(xHeadL, xBodyStart, bodySpan, yMid, maxHalf) {
  const xHeadR = xBodyStart + bodySpan;
  const topPts = [];
  const botPts = [];
  for (let s = 0; s <= 18; s += 1) {
    // Cluster samples near the rounded nose tip (u -> 1) so the elliptic nose is silky-smooth.
    const t = s / 18;
    const eased = Math.sin(t * (Math.PI / 2));
    const x = xHeadL + (xHeadR - xHeadL) * eased;
    const u = (x - xBodyStart) / bodySpan;
    const hh = fishHalfHeight(u, maxHalf);
    topPts.push([x, yMid - hh]);
    botPts.push([x, yMid + hh]);
  }
  const all = [...topPts, ...botPts.slice(0, -1).reverse()];
  return `M${all.map(([x, y]) => pt(x, y)).join("L")}Z`;
}

// Smooth crescent / kidney tail fin on the left of the fish body.
function tailFinPath(xLeft, width, yMid, halfH) {
  const xRight = xLeft + width;
  const xTopLobe = xLeft + width * 0.28;
  const xIndent = xLeft + width * 0.14;
  return [
    `M${pt(xRight, yMid)}`,
    `C${pt(xRight, yMid - halfH * 0.56)} ${pt(xLeft + width * 0.62, yMid - halfH)} ${pt(xTopLobe, yMid - halfH)}`,
    `C${pt(xLeft - width * 0.04, yMid - halfH)} ${pt(xLeft - width * 0.04, yMid - halfH * 0.58)} ${pt(xIndent, yMid - halfH * 0.28)}`,
    `Q${pt(xIndent + width * 0.08, yMid)} ${pt(xIndent, yMid + halfH * 0.28)}`,
    `C${pt(xLeft - width * 0.04, yMid + halfH * 0.58)} ${pt(xLeft - width * 0.04, yMid + halfH)} ${pt(xTopLobe, yMid + halfH)}`,
    `C${pt(xLeft + width * 0.62, yMid + halfH)} ${pt(xRight, yMid + halfH * 0.56)} ${pt(xRight, yMid)}Z`,
  ].join("");
}

export function layoutFoldedFish({ subject, outcome, stages }, measureText, options = {}) {
  const textStyle = styleText(options);
  const blockStyle = { title: textStyle.title, description: TYPE_SCALE.small, gap: 4 };

  const count = stages.length;
  const textMaxW = FISH.panelWidth - FISH.padX * 2;

  const subjectLabel = wrapLines(subject.label, {
    style: textStyle.title,
    maxWidth: FISH.tailWidth - 30,
    wordCap: Infinity,
    measureText,
  });
  const outcomeLabel = wrapLines(outcome.label, {
    style: textStyle.title,
    maxWidth: FISH.headWidth - 28,
    wordCap: Infinity,
    measureText,
  });

  const measured = stages.map((stage, index) => {
    const number = wrapEyebrow(String(index + 1).padStart(2, "0"), { maxWidth: 28, measureText });
    const textBlock = wrapTitleBlock(
      { title: stage.title, description: stage.description },
      { maxWidth: textMaxW, wordCap: Infinity, measureText, style: blockStyle },
    );
    const stackHeight = number.height + 6 + textBlock.height + 12 + FISH.iconSize;
    return { ...stage, index, number, textBlock, stackHeight };
  });

  const panelW = evenCeil(Math.max(FISH.panelWidth, ...measured.map(({ textBlock }) => textBlock.width + FISH.padX * 2)));
  const tailWidth = evenCeil(Math.max(FISH.tailWidth, subjectLabel.width + 30));
  const headWidth = evenCeil(Math.max(FISH.headWidth, outcomeLabel.width + 28));
  const xTailLeft = 8;
  const xBodyStart = xTailLeft + tailWidth + FISH.tailGap;
  const bodyPanelsWidth = count * panelW + (count - 1) * FISH.foldGap;
  const xHeadLeft = xBodyStart + bodyPanelsWidth + FISH.headGap;
  const bodySpan = bodyPanelsWidth + FISH.headGap + headWidth;

  const requiredHeights = measured.map(({ textBlock, stackHeight }, index) => {
    const panelMidX = index * (panelW + FISH.foldGap) + panelW / 2;
    const contentHalfW = Math.max(textBlock.width, FISH.iconSize) / 2;
    const narrowest = Math.min(
      fishHalfHeight((panelMidX - contentHalfW) / bodySpan, 1),
      fishHalfHeight((panelMidX + contentHalfW) / bodySpan, 1),
    );
    return (stackHeight / 2 + FISH.padY) / narrowest;
  });
  const maxHalf = evenCeil(Math.max(FISH.maxHalfHeight, ...requiredHeights));
  const yMid = evenCeil(maxHalf + 8);

  const panels = measured.map((item, index) => {
    const xL = xBodyStart + index * (panelW + FISH.foldGap);
    const xR = xL + panelW;
    const slice = panelSlicePath(xL, xR, xBodyStart, bodySpan, yMid, maxHalf);
    const centerX = roundCoordinate((xL + xR) / 2);

    const stackTop = roundCoordinate(yMid - item.stackHeight / 2);
    const titleY = roundCoordinate(stackTop + item.number.height + 6);
    const iconY = roundCoordinate(titleY + item.textBlock.height + 12);

    return {
      ...item,
      xL,
      xR,
      centerX,
      slice,
      numY: stackTop,
      titleY,
      iconX: roundCoordinate(centerX - FISH.iconSize / 2),
      iconY,
    };
  });

  // Recessed dark accordion return pleats linking each panel k to panel k + 1.
  const pleats = panels.slice(0, -1).map((curr, index) => {
    const next = panels[index + 1];
    const drop = Math.min(FISH.pleatDrop, (next.slice.botL[1] - next.slice.topL[1]) * 0.34);
    const points = [
      curr.slice.topR,
      [next.slice.topL[0], next.slice.topL[1] + drop],
      next.slice.botL,
      curr.slice.botR,
    ];
    return {
      index,
      path: `M${points.map(([x, y]) => pt(x, y)).join("L")}Z`,
      x1: curr.xR,
      x2: next.xL,
    };
  });

  const tailPath = tailFinPath(xTailLeft, tailWidth, yMid, Math.min(FISH.tailHalfHeight, maxHalf * 0.72));
  const headPath = headCapPath(xHeadLeft, xBodyStart, bodySpan, yMid, maxHalf);

  const tailCenterX = roundCoordinate(xTailLeft + tailWidth * 0.56);
  const headCenterX = roundCoordinate(xHeadLeft + headWidth * 0.42);
  const width = evenCeil(xBodyStart + bodySpan + 8);
  const height = evenCeil(yMid * 2);

  return {
    width,
    height,
    yMid,
    tailPath,
    headPath,
    tailCenterX,
    headCenterX,
    subjectLabel,
    outcomeLabel,
    panels,
    pleats,
  };
}

export function FoldedFishBody({ layout, options = {} }) {
  const theme = useTheme();
  const dark = theme.mode === "dark";
  const [light, shade] = dark
    ? [theme.colors.strong, theme.colors.surface]
    : [theme.colors.surface, theme.colors.strong];
  const baseAccent = options.accent ?? theme.colors.accent;
  const panelColors = options.colors === "palette"
    ? itemColors(layout.panels.length, { ...options, accent: baseAccent, palette: options.palette || theme.colors.palette })
    : rampColors(baseAccent, layout.panels.length, { faintest: 0.62, deepest: 0.08, theme });
  const anchorFill = mixHex(baseAccent, shade, dark ? 0.52 : 0.44);
  const anchorInk = textOn(anchorFill);

  return (
    <g>
      <defs>
        {layout.panels.map((panel, index) => {
          const color = panelColors[index];
          const id = scopedId("fish-panel-grad", [index, color, light, shade]);
          return (
            <linearGradient key={id} id={id} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor={mixHex(color, light, dark ? 0.10 : 0.16)} />
              <stop offset="0.55" stopColor={color} />
              <stop offset="1" stopColor={mixHex(color, shade, dark ? 0.14 : 0.08)} />
            </linearGradient>
          );
        })}
        {layout.pleats.map((pleat, index) => {
          const color = panelColors[index];
          const id = scopedId("fish-pleat-grad", [index, color, shade]);
          return (
            <linearGradient key={id} id={id} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor={mixHex(color, shade, dark ? 0.44 : 0.34)} />
              <stop offset="1" stopColor={mixHex(color, shade, dark ? 0.66 : 0.58)} />
            </linearGradient>
          );
        })}
      </defs>

      {/* Tail fin (opening subject / trigger) */}
      <path d={layout.tailPath} fill={anchorFill} />
      <TextLines
        textLines={layout.subjectLabel}
        x={layout.tailCenterX}
        y={roundCoordinate(layout.yMid - layout.subjectLabel.height / 2)}
        anchor="middle"
        textColor={anchorInk}
      />

      {/* Recessed accordion return pleats behind the front panels */}
      {layout.pleats.map((pleat, index) => {
        const gradId = scopedId("fish-pleat-grad", [index, panelColors[index], shade]);
        return <path key={`pleat-${index}`} d={pleat.path} fill={`url(#${gradId})`} />;
      })}

      {/* Accordion-folded front stage panels */}
      {layout.panels.map((panel, index) => {
        const color = panelColors[index];
        const gradId = scopedId("fish-panel-grad", [index, color, light, shade]);
        const ink = textOn(color);
        const mutedInk = mixHex(ink, color, 0.22);
        const rimHighlight = mixHex(color, light, 0.34);
        const isLast = index === layout.panels.length - 1;
        return (
          <g key={index}>
            <path d={panel.slice.path} fill={`url(#${gradId})`} />
            {!isLast && (
              <line
                x1={roundCoordinate(panel.xR - 0.5)}
                y1={roundCoordinate(panel.slice.topR[1] + 2)}
                x2={roundCoordinate(panel.xR - 0.5)}
                y2={roundCoordinate(panel.slice.botR[1] - 2)}
                stroke={rimHighlight}
                strokeWidth={LINE_WIDTHS.hairline}
                opacity={dark ? 0.24 : 0.46}
              />
            )}
            <TextLines
              textLines={panel.number}
              x={panel.centerX}
              y={panel.numY}
              anchor="middle"
              textColor={mutedInk}
            />
            <TitleBlock
              titleBlock={panel.textBlock}
              x={panel.centerX}
              y={panel.titleY}
              anchor="middle"
              textColor={ink}
              mutedColor={mutedInk}
            />
            <Icon icon={panel.icon} x={panel.iconX} y={panel.iconY} size={FISH.iconSize} color={ink} />
          </g>
        );
      })}

      {/* Rounded fish head (culminating outcome) */}
      <path d={layout.headPath} fill={anchorFill} />
      <TextLines
        textLines={layout.outcomeLabel}
        x={layout.headCenterX}
        y={roundCoordinate(layout.yMid - layout.outcomeLabel.height / 2)}
        anchor="middle"
        textColor={anchorInk}
      />
    </g>
  );
}

import React from "react";
import {
  Connector, LINE_WIDTHS, TYPE_SCALE, TextLines, TitleBlock, evenCeil, itemColors, mixHex,
  rampColors, roundCoordinate, scopedId, styleGeometry, styleText, textOn, useTheme, wrapLines,
  wrapTitleBlock,
} from "svgdiagram-ai/kit";

// Bar height, switchback bend radius (= bar height), fold pocket depth, and diagonal step shift.
const RIBBON = Object.freeze({
  minHeight: 60,
  padY: 11,
  padX: 22,
  minBarSpan: 248,
  pocket: 22,
  stepRight: 44,
  baseTail: 110,
});
// Stage title + description sizing inside each horizontal ribbon bar.
const TEXT = Object.freeze({ maxWidth: 240, wordCap: 280, titleGap: 2 });
// Curved directional arc arrows hugging each outer switchback bend.
const ARC = Object.freeze({ offset: 14, headLength: 9, headHalfWidth: 5.5 });

const pt = (x, y) => `${roundCoordinate(x)} ${roundCoordinate(y)}`;

// Left-turn U-bend ribbon: top horizontal bar runs right from xBend to xEnd (rounded cap of radius r = H/2),
// outer left semicircle of radius H wraps down around (xBend, barBot) to form the lower fold return.
function leftTurnPath(xBend, xEnd, barTop, H, pocketWidth, openBottom) {
  const r = H / 2;
  const barBot = barTop + H;
  const footBot = barBot + H;
  if (openBottom) {
    const xNotch = xBend + pocketWidth;
    return [
      `M${pt(xBend, barTop)}`,
      `H${roundCoordinate(xEnd)}`,
      `A${r} ${r} 0 0 1 ${pt(xEnd, barBot)}`,
      `H${roundCoordinate(xNotch)}`,
      `A${r} ${r} 0 0 0 ${pt(xNotch, footBot)}`,
      `H${roundCoordinate(xBend)}`,
      `A${H} ${H} 0 0 1 ${pt(xBend, barTop)}Z`,
    ].join("");
  }
  const xFoot = xBend + pocketWidth + r;
  return [
    `M${pt(xBend, barTop)}`,
    `H${roundCoordinate(xEnd)}`,
    `A${r} ${r} 0 0 1 ${pt(xEnd, barBot)}`,
    `H${roundCoordinate(xFoot)}`,
    `V${roundCoordinate(footBot)}`,
    `H${roundCoordinate(xBend)}`,
    `A${H} ${H} 0 0 1 ${pt(xBend, barTop)}Z`,
  ].join("");
}

// Right-turn U-bend ribbon: top horizontal bar runs left from xBend to xEnd (rounded cap of radius r = H/2),
// outer right semicircle of radius H wraps down around (xBend, barBot) to form the lower fold return.
function rightTurnPath(xBend, xEnd, barTop, H, pocketWidth) {
  const r = H / 2;
  const barBot = barTop + H;
  const footBot = barBot + H;
  const xFoot = xBend - pocketWidth - r;
  return [
    `M${pt(xBend, barTop)}`,
    `A${H} ${H} 0 0 1 ${pt(xBend, footBot)}`,
    `H${roundCoordinate(xFoot)}`,
    `V${roundCoordinate(barBot)}`,
    `H${roundCoordinate(xEnd)}`,
    `A${r} ${r} 0 0 1 ${pt(xEnd, barTop)}`,
    `H${roundCoordinate(xBend)}Z`,
  ].join("");
}

// Shaded inner fold crescent sitting in the lower leg of step i's U-bend, just past step i-1's rounded cap.
function pocketPath(isLeftTurn, xBend, barBot, H, pocketWidth, openBottom) {
  const r = H / 2;
  const footBot = barBot + H;
  if (isLeftTurn) {
    const xCap = xBend;
    if (openBottom) {
      const xNotch = xBend + pocketWidth;
      return [
        `M${pt(xCap, barBot)}`,
        `H${roundCoordinate(xNotch)}`,
        `A${r} ${r} 0 0 0 ${pt(xNotch, footBot)}`,
        `H${roundCoordinate(xCap)}`,
        `A${r} ${r} 0 0 1 ${pt(xCap, barBot)}Z`,
      ].join("");
    }
    const xRight = xBend + pocketWidth + r;
    return [
      `M${pt(xCap, barBot)}`,
      `H${roundCoordinate(xRight)}`,
      `V${roundCoordinate(footBot)}`,
      `H${roundCoordinate(xCap)}`,
      `A${r} ${r} 0 0 1 ${pt(xCap, barBot)}Z`,
    ].join("");
  }
  const xCap = xBend;
  const xLeft = xBend - pocketWidth - r;
  return [
    `M${pt(xLeft, barBot)}`,
    `H${roundCoordinate(xCap)}`,
    `A${r} ${r} 0 0 1 ${pt(xCap, footBot)}`,
    `H${roundCoordinate(xLeft)}Z`,
  ].join("");
}

export function layoutStaircaseRibbon(steps, measureText, options = {}) {
  const treatment = styleGeometry({
    cardFill: "solid",
    borderWeight: "none",
    shadow: "none",
    spacing: "balanced",
    typography: options.typography || "balanced",
  });
  const textStyle = styleText(options);
  const blockStyle = { title: textStyle.title, description: TYPE_SCALE.small, gap: TEXT.titleGap };
  const numStyle = styleText({ typography: "poster" }).title;

  const measured = steps.map((step, index) => {
    const textBlock = wrapTitleBlock(
      { title: step.title, description: step.description },
      { maxWidth: TEXT.maxWidth, wordCap: Math.ceil(TEXT.wordCap * treatment.textScale), measureText, style: blockStyle },
    );
    const number = wrapLines(String(index + 1).padStart(2, "0"), { style: numStyle, maxWidth: 48, measureText });
    return { ...step, textBlock, number };
  });

  const H = evenCeil(Math.max(
    RIBBON.minHeight,
    ...measured.map((item) => item.textBlock.height + RIBBON.padY * 2),
  ));
  const r = H / 2;
  const maxTextWidth = Math.max(...measured.map((item) => item.textBlock.width));
  const barSpan = evenCeil(Math.max(RIBBON.minBarSpan, maxTextWidth + RIBBON.padX * 2));
  const count = measured.length;
  const arcRadius = H + ARC.offset;
  const arrowPad = ARC.offset + ARC.headHalfWidth + 6;

  // Compute each step's xBend and xEnd so every switchback wraps its lower neighbor's cap by RIBBON.pocket,
  // while climbing diagonally right by RIBBON.stepRight every two steps.
  const x0 = evenCeil(H + arrowPad);
  const topMargin = evenCeil(arrowPad + 4);
  const rows = [];

  for (let i = 0; i < count; i += 1) {
    const isLeftTurn = i % 2 === 0;
    const pair = Math.floor(i / 2);
    const barTop = topMargin + (count - 1 - i) * H;
    const barBot = barTop + H;
    let xBend;
    let xEnd;
    if (isLeftTurn) {
      xBend = x0 + pair * RIBBON.stepRight;
      // If there is a right-turn step above, extend right by stepRight so the next right-turn's left end steps right.
      xEnd = xBend + barSpan + (i < count - 1 ? RIBBON.stepRight : 0);
    } else {
      const below = rows[i - 1];
      xBend = below.xEnd + RIBBON.pocket;
      xEnd = below.xBend + RIBBON.stepRight + RIBBON.pocket;
    }

    const barLeft = isLeftTurn ? xBend : xEnd;
    const barRight = isLeftTurn ? xEnd : xBend;
    const textCenterX = roundCoordinate((barLeft + barRight) / 2);
    const textY = roundCoordinate(barTop + (H - measured[i].textBlock.height) / 2);
    const numX = roundCoordinate(isLeftTurn ? xBend - H * 0.54 : xBend + H * 0.54);
    const numY = roundCoordinate(barBot - measured[i].number.height / 2);

    const openBottom = i === 0;
    const path = isLeftTurn
      ? leftTurnPath(xBend, xEnd, barTop, H, RIBBON.pocket, openBottom)
      : rightTurnPath(xBend, xEnd, barTop, H, RIBBON.pocket);
    const pocket = pocketPath(isLeftTurn, xBend, barBot, H, RIBBON.pocket, openBottom);

    // Outer curved turn arrow hugging the semicircular bend: lower right-turn bends hug the lower-right quadrant so
    // they never cross the wider step climbing above them.
    const arc = isLeftTurn
      ? { cx: xBend, cy: barBot, radius: arcRadius, start: 266, end: 344, head: true, startHead: false }
      : i < count - 2
        ? { cx: xBend, cy: barBot, radius: arcRadius, start: 94, end: 168, head: false, startHead: true }
        : { cx: xBend, cy: barBot, radius: arcRadius, start: 16, end: 94, head: false, startHead: true };

    rows.push({
      ...measured[i],
      index: i,
      isLeftTurn,
      barTop,
      barBot,
      xBend,
      xEnd,
      textCenterX,
      textY,
      numX,
      numY,
      path,
      pocket,
      arc,
    });
  }

  const first = rows[0];
  const maxRight = Math.max(
    ...rows.map((row) => (row.isLeftTurn ? row.xEnd + r + 8 : row.xBend + H + arrowPad)),
  );
  const width = evenCeil(maxRight);
  const height = evenCeil(first.barBot + H + 10);

  return { width, height, H, r, rows };
}

export function StaircaseRibbonBody({ layout, options = {} }) {
  const theme = useTheme();
  const dark = theme.mode === "dark";
  const [light, shade] = dark
    ? [theme.colors.strong, theme.colors.surface]
    : [theme.colors.surface, theme.colors.strong];
  const baseAccent = options.accent ?? theme.colors.accent;
  const colors = options.colors === "palette"
    ? itemColors(layout.rows.length, { ...options, accent: baseAccent, palette: options.palette || theme.colors.palette })
    : rampColors(baseAccent, layout.rows.length, { faintest: 0.64, deepest: 0.04, theme });

  // Paint top-to-bottom so each lower step's bright rounded end cap sits cleanly in front of the step above's
  // shaded inner fold pocket, creating the interlocked switchback weave.
  const ordered = [...layout.rows].reverse();

  return (
    <g>
      <defs>
        {layout.rows.map((row, index) => {
          const color = colors[index];
          const id = scopedId("staircase-grad", [index, color, light, shade]);
          return (
            <linearGradient key={id} id={id} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor={mixHex(color, light, dark ? 0.12 : 0.18)} />
              <stop offset="0.5" stopColor={color} />
              <stop offset="1" stopColor={mixHex(color, shade, dark ? 0.12 : 0.08)} />
            </linearGradient>
          );
        })}
      </defs>

      {ordered.map((row) => {
        const color = colors[row.index];
        const gradId = scopedId("staircase-grad", [row.index, color, light, shade]);
        const pocketFill = mixHex(color, shade, dark ? 0.42 : 0.28);
        const ink = textOn(color);
        const mutedInk = mixHex(ink, color, 0.22);
        const arcColor = mixHex(color, theme.colors.line, 0.45);
        return (
          <g key={row.index}>
            <path d={row.path} fill={`url(#${gradId})`} />
            <path d={row.pocket} fill={pocketFill} />
            <TextLines
              textLines={row.number}
              x={row.numX}
              y={row.numY}
              anchor="middle"
              textColor={ink}
            />
            <TitleBlock
              titleBlock={row.textBlock}
              x={row.textCenterX}
              y={row.textY}
              anchor="middle"
              textColor={ink}
              mutedColor={mutedInk}
            />
            <Connector
              route="arc"
              arc={{ cx: row.arc.cx, cy: row.arc.cy, radius: row.arc.radius, start: row.arc.start, end: row.arc.end }}
              color={arcColor}
              lineWidth={LINE_WIDTHS.regular}
              cap="round"
              head={row.arc.head ? { length: ARC.headLength, halfWidth: ARC.headHalfWidth } : false}
              startHead={row.arc.startHead ? { length: ARC.headLength, halfWidth: ARC.headHalfWidth } : false}
            />
          </g>
        );
      })}
    </g>
  );
}

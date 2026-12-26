import React from "react";
import {
  englishLabels,
  Connector, Marker, Pill, STATUS_TONES, SolidShadow, StyleSolid, TYPE_SCALE, TextLines, amountFormatter, contactShadow, cylinderFaces, evenCeil, measurePill, mixHex,
  paletteColor, roundCoordinate, spreadLabels, styleGeometry, styleText, unionParts, useTheme, wrapEyebrow, wrapLines,
} from "svgdiagram-ai/kit";

// Every footprint is an ellipse depth times as tall on the page as it is wide; the heaviest stone reaches maxHalfWidth
// px from its centre to its side, and every stone is thickness px thick, its rim built from slices bands that round in by
// bulge of its half-width toward its top and bottom faces; contact grows the footprint of the shadow it presses into
// the stone beneath, sampled at footprint points.
const STONE = Object.freeze({ maxHalfWidth: 130, depth: 0.3, thickness: 30, slices: 6, bulge: 0.14, contact: 0.05, footprint: 24 });
// The rock reaches widen times the base stone's half-width plus extra px, stands thickness px tall, rounds in by bulge
// and takes slices bands, as its taller rim needs.
const ROCK = Object.freeze({ widen: 1.2, extra: 28, thickness: 50, bulge: 0.2, slices: 10 });
// The plumb line starts above px over the top stone; its bob is radius px wide and height px tall, its tip on the gauge,
// which runs gap px below the rock with edge ticks tick px each way. Side names sit sideGap px beyond the farther of the
// base edge and the bob, after an arrow px long and arrowGap px; the readout sits readoutGap px under the gauge, its
// status pill pillGap px under the readout.
const PLUMB = Object.freeze({ above: 20, radius: 8, height: 16, gap: 16, tick: 6, sideGap: 12, arrow: 16, arrowGap: 6, sideWidth: 140, readoutGap: 14, readoutWidth: 240, pillGap: 6, line: 1.5 });
// Labels stand gap px right of the widest stone, wrapped to width px and kept spread px apart, their leaders leaving
// each stone edge px from its side, under the value eyebrow headerGap px above the highest label.
const LABEL = Object.freeze({ gap: 34, width: 190, spread: 8, lineGap: 2, headerGap: 8, dot: 2.5, edge: 4 });
// Stones alternate between two mixes of the fixed slate hue toward the surface, so touching stones keep a seam; the
// rock mixes less and reads darker.
const TONE = Object.freeze({ stones: [0.5, 0.64], rock: 0.3 });

const bounds = (points) => ({
  left: Math.min(...points.map(([x]) => x)), right: Math.max(...points.map(([x]) => x)),
  top: Math.min(...points.map(([, y]) => y)), bottom: Math.max(...points.map(([, y]) => y)),
});

// A rounded flat stone standing on the page point [center, baseY]: a footprint circle of radius 1 projected to an
// ellipse halfWidth wide, its rim the union of frustum bands whose radius swells to 1 at mid-height.
function pebble(center, baseY, halfWidth, height, bulge, slices) {
  const across = halfWidth / Math.SQRT2, down = (halfWidth * STONE.depth) / Math.SQRT2;
  const project = ([u, v, z]) => [roundCoordinate(center + (u - v) * across), roundCoordinate(baseY + (u + v) * down - z)];
  const radius = (step) => 1 - bulge * ((2 * step) / slices - 1) ** 2;
  const level = (step) => (height * step) / slices;
  const bands = Array.from({ length: slices }, (_, step) => cylinderFaces(project, [0, 0, level(step)], radius(step), level(step + 1) - level(step), radius(step + 1)));
  const [[outline]] = unionParts(bands.map((band) => band.sides[0].points));
  const top = bands.at(-1).top;
  const footprint = Array.from({ length: STONE.footprint }, (_, index) => {
    const angle = (index * 2 * Math.PI) / STONE.footprint;
    return [radius(0) * Math.cos(angle), radius(0) * Math.sin(angle)];
  });
  return {
    faces: { top, sides: [{ facing: "round", points: outline }] },
    contact: contactShadow(project, footprint, 0, STONE.contact),
    middleY: roundCoordinate(baseY - height / 2),
    ...bounds([...outline, ...top]),
  };
}

function readoutText(share, localize) {
  const percent = Math.abs(share) * 100, side = share > 0 ? localize("right") : localize("left");
  if (share === 0) return { detail: localize("Over the centre of the base"), status: "within" };
  if (percent === 100) return { detail: localize("On the {0} edge of the base", [side]), status: "edge" };
  const shown = percent > 100 ? percent - 100 : percent, rounded = Math.round(shown);
  const amount = rounded === shown ? localize.percent(rounded) : localize("about {0}%", [rounded]);
  return percent > 100
    ? { detail: localize("{0} of a half-width past the {1} edge", [amount, side]), status: "tips" }
    : { detail: localize("{0} of the way to the {1} edge", [amount, side]), status: "within" };
}

const STATUS = Object.freeze({
  within: { label: "Holds over the base", tone: "neutral" },
  edge: { label: "On the tipping edge", tone: "warning" },
  tips: { label: "Tips past the base edge", tone: "negative" },
});

export function layoutStoneCairn({ layers, valueLabel, prefix, suffix, leftLabel, rightLabel }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const heaviest = Math.max(...layers.map((layer) => layer.value));
  const halfWidths = layers.map((layer) => STONE.maxHalfWidth * Math.sqrt(layer.value / heaviest));
  const centers = layers.reduce((list, layer, index) => [...list, index ? list[index - 1] + (layer.leanPercentage / 100) * halfWidths[index - 1] : 0], []);
  const above = layers.slice(1), aboveTotal = above.reduce((sum, layer) => sum + layer.value, 0);
  const share = above.reduce((sum, layer, index) => sum + layer.value * centers[index + 1], 0) / aboveTotal / halfWidths[0];
  const loadX = roundCoordinate(share * halfWidths[0]);

  const rock = pebble(0, 0, halfWidths[0] * ROCK.widen + ROCK.extra, ROCK.thickness, ROCK.bulge, ROCK.slices);
  const stones = layers.map((layer, index) => ({ index, ...pebble(centers[index], -(ROCK.thickness + index * STONE.thickness), halfWidths[index], STONE.thickness, STONE.bulge, STONE.slices) }));
  const stackTop = Math.min(...stones.map((stone) => stone.top));

  const gaugeY = roundCoordinate(rock.bottom + PLUMB.gap + PLUMB.height);
  const bobAcross = PLUMB.radius / Math.SQRT2, bobDown = (PLUMB.radius * STONE.depth) / Math.SQRT2;
  const bob = cylinderFaces(([u, v, z]) => [roundCoordinate(loadX + (u - v) * bobAcross), roundCoordinate(gaugeY + (u + v) * bobDown - z)], [0, 0, 0], 0.04, PLUMB.height, 1);
  const plumb = { x: loadX, top: roundCoordinate(stackTop - PLUMB.above), bottom: roundCoordinate(gaugeY - PLUMB.height) };
  const base = roundCoordinate(halfWidths[0]);

  const reach = Math.max(base, Math.abs(loadX) + PLUMB.radius) + PLUMB.sideGap;
  const sides = [[-1, leftLabel], [1, rightLabel]].map(([sign, text]) => {
    const lines = wrapLines(text, { style: TYPE_SCALE.smallStrong, maxWidth: PLUMB.sideWidth, wordCap: Infinity, measureText });
    const textX = roundCoordinate(sign * (reach + PLUMB.arrow + PLUMB.arrowGap));
    return {
      sign, lines, textX, anchor: sign < 0 ? "end" : "start", y: roundCoordinate(gaugeY - lines.height / 2),
      arrow: [roundCoordinate(sign * reach), roundCoordinate(sign * (reach + PLUMB.arrow))],
      left: sign < 0 ? textX - lines.width : textX, right: sign < 0 ? textX : textX + lines.width,
    };
  });

  const reading = readoutText(share, localize);
  const heading = wrapLines(localize("Load centre"), { style: TYPE_SCALE.smallStrong, maxWidth: PLUMB.readoutWidth, measureText });
  const detail = wrapLines(reading.detail, { style: TYPE_SCALE.small, maxWidth: PLUMB.readoutWidth, measureText });
  const pill = measurePill(localize(STATUS[reading.status].label), { size: "sm", measureText });
  const readoutWidth = Math.max(heading.width, detail.width, pill.width);
  const readoutTop = roundCoordinate(gaugeY + Math.max(PLUMB.tick, ...sides.map((side) => side.lines.height / 2)) + PLUMB.readoutGap);
  const readout = { x: loadX, top: readoutTop, heading, detail, pill, pillY: roundCoordinate(readoutTop + heading.height + detail.height + PLUMB.pillGap), status: reading.status };
  readout.bottom = readout.pillY + pill.height;

  const format = amountFormatter(layers.map((layer) => layer.value), { prefix, suffix }, localize.language);
  const colX = roundCoordinate(Math.max(rock.right, ...stones.map((stone) => stone.right)) + LABEL.gap);
  const texts = layers.map((layer, index) => {
    const title = wrapLines(layer.label, { style: style.title, maxWidth: LABEL.width, wordCap: Infinity, measureText });
    const lean = layer.leanPercentage;
    const where = index === 0 ? localize("base") : lean === 0 ? localize("centred on the layer below") : localize(lean > 0 ? "{0}% right" : "{0}% left", [localize.decimal(Math.abs(lean))]);
    const info = wrapLines(`${format(layer.value)} · ${where}`, { style: TYPE_SCALE.small, maxWidth: LABEL.width, wordCap: Infinity, measureText });
    return { title, info, height: title.height + LABEL.lineGap + info.height, width: Math.max(title.width, info.width) };
  });
  const tops = spreadLabels(stones.map((stone) => ({ center: stone.middleY, height: texts[stone.index].height })), { top: -Infinity, gap: LABEL.spread });
  const labels = stones.map((stone) => {
    const text = texts[stone.index], top = tops[stone.index];
    return {
      index: stone.index, text, top,
      leader: { from: [roundCoordinate(stone.right + LABEL.edge), stone.middleY], to: [colX - LABEL.edge, roundCoordinate(top + text.height / 2)] },
    };
  });
  const eyebrow = wrapEyebrow(valueLabel, { maxWidth: LABEL.width, wordCap: Infinity, measureText });
  const eyebrowY = roundCoordinate(Math.min(...tops) - LABEL.headerGap - eyebrow.height);

  const minX = Math.min(rock.left, ...stones.map((stone) => stone.left), ...sides.map((side) => side.left), loadX - readoutWidth / 2);
  const maxX = Math.max(colX + Math.max(eyebrow.width, ...texts.map((text) => text.width)), ...sides.map((side) => side.right), loadX + readoutWidth / 2);
  const minY = Math.min(plumb.top - PLUMB.radius, eyebrowY);
  const maxY = Math.max(readout.bottom, ...labels.map((label) => label.top + label.text.height), ...sides.map((side) => side.y + side.lines.height));
  return {
    width: evenCeil(maxX - minX + 2 * padding), height: evenCeil(maxY - minY + 2 * padding),
    shift: [roundCoordinate(padding - minX), roundCoordinate(padding - minY)],
    rock, stones, bob, plumb, base, gaugeY, sides, readout, labels, colX, eyebrow, eyebrowY,
  };
}

export function StoneCairnBody({ layout, options }) {
  const theme = useTheme();
  const slate = paletteColor("slate"), accent = options.accent ?? theme.colors.accent;
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const { plumb, gaugeY, base, readout } = layout;
  const status = STATUS[readout.status];
  return <g transform={`translate(${layout.shift[0]} ${layout.shift[1]})`}>
    <StyleSolid faces={layout.rock.faces} color={mixHex(slate, theme.colors.surface, TONE.rock)} treatment={paint} />
    {layout.stones.map((stone) => <g key={stone.index}>
      <SolidShadow points={stone.contact} kind="contact" />
      <StyleSolid faces={stone.faces} color={mixHex(slate, theme.colors.surface, TONE.stones[stone.index % 2])} treatment={paint} />
    </g>)}

    <Connector x1={-base} y1={gaugeY} x2={base} y2={gaugeY} lineWidth={PLUMB.line} />
    {[-base, base].map((x) => <Connector key={x} x1={x} y1={gaugeY - PLUMB.tick} x2={x} y2={gaugeY + PLUMB.tick} lineWidth={PLUMB.line} />)}
    <Connector x1={0} y1={gaugeY - PLUMB.tick / 2} x2={0} y2={gaugeY + PLUMB.tick / 2} lineWidth={PLUMB.line} />
    {layout.sides.map((side) => <g key={side.sign}>
      <Connector x1={side.arrow[0]} y1={gaugeY} x2={side.arrow[1]} y2={gaugeY} head color={theme.colors.muted} lineWidth={PLUMB.line} />
      <TextLines textLines={side.lines} x={side.textX} y={side.y} anchor={side.anchor} textColor={theme.colors.muted} />
    </g>)}

    <Connector x1={plumb.x} y1={plumb.top} x2={plumb.x} y2={plumb.bottom} color={accent} lineWidth={PLUMB.line} />
    <Marker x={plumb.x} y={plumb.top} size="sm" color={accent} />
    <StyleSolid faces={layout.bob} color={accent} treatment={paint} />

    <TextLines textLines={readout.heading} x={readout.x} y={readout.top} anchor="middle" textColor={theme.colors.strong} />
    <TextLines textLines={readout.detail} x={readout.x} y={readout.top + readout.heading.height} anchor="middle" textColor={theme.colors.muted} />
    <Pill pill={readout.pill} x={roundCoordinate(readout.x - readout.pill.width / 2)} y={readout.pillY} color={STATUS_TONES[status.tone]} />

    {layout.labels.map((label) => <g key={label.index}>
      <Connector x1={label.leader.from[0]} y1={label.leader.from[1]} x2={label.leader.to[0]} y2={label.leader.to[1]} color={theme.colors.muted} lineWidth={1} />
      <circle cx={label.leader.from[0]} cy={label.leader.from[1]} r={LABEL.dot} fill={theme.colors.muted} />
      <TextLines textLines={label.text.title} x={layout.colX} y={label.top} textColor={theme.colors.strong} />
      <TextLines textLines={label.text.info} x={layout.colX} y={label.top + label.text.title.height + LABEL.lineGap} textColor={theme.colors.muted} />
    </g>)}
    <TextLines textLines={layout.eyebrow} x={layout.colX} y={layout.eyebrowY} textColor={theme.colors.muted} />
  </g>;
}

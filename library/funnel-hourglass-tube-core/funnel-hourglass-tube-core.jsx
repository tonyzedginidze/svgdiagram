import React from "react";
import { Connector, StyleShape, Surface, TextFitError, TextLines, TitleBlock, evenCeil, mixHex, rampColors, roundCoordinate, scopedId, styleGeometry, styleText, useTheme, wrapEyebrow, wrapTitleBlock } from "svgdiagram-ai/kit";

// The tube lies along the page's horizontal axis, turned toward the viewer's left so the inputs' mouth opens to view.
const VIEW = Object.freeze({ turn: (18 * Math.PI) / 180, samples: 32, arcSamples: 40 });
// Each item owns one lane of the mouth: a mouth is exactly as tall as its lanes, the throat exactly one lane.
const LANE = Object.freeze({ minPitch: 48, gap: 14 });
// Cone length along the axis and how its radius flares from the throat to the mouth (1 is a straight cone).
const CONE = Object.freeze({ length: 170, flare: 1.6 });
// The core collar clamps the throat: at least this much proud of it, with this padding around its caption.
const COLLAR = Object.freeze({ proud: 12, padding: 16, textWidth: 150 });
// Label columns: their measured text width, the run of each lead line, and the gap between text and line.
const LABEL = Object.freeze({ width: 180, run: 40, textGap: 8, headingGap: 12 });
// A lit rim where the open lips meet the outer wall, quiet as a projected solid's.
const RIM = Object.freeze({ width: 1.2, opacity: 0.75 });

const sin = Math.sin(VIEW.turn), cos = Math.cos(VIEW.turn), tan = Math.tan(VIEW.turn);
const point = ([x, y]) => [roundCoordinate(x), roundCoordinate(y)];
// A point on the ring of radius r at axis position x, angle phi from the top toward the viewer.
const ringPoint = (x, r, phi) => [x * cos + r * Math.sin(phi) * sin, -r * Math.cos(phi)];
const arc = (x, r, from, to) => Array.from({ length: VIEW.arcSamples + 1 }, (_, i) => ringPoint(x, r, from + ((to - from) * i) / VIEW.arcSamples));

// One cone from the throat (t = 0) to the mouth (t = 1), on the side given by direction (-1 left, 1 right). Its visible
// outer wall is bounded by the silhouette where the wall turns edge-on to the viewer, the throat ring and the mouth ring.
function coneWall(direction, throatX, throatRadius, mouthRadius) {
  const steps = Array.from({ length: VIEW.samples + 1 }, (_, i) => i / VIEW.samples);
  const radius = (t) => throatRadius + (mouthRadius - throatRadius) * t ** CONE.flare;
  const edgeOn = (t) => -(direction * (mouthRadius - throatRadius) * CONE.flare * t ** (CONE.flare - 1) / CONE.length) * tan;
  const silhouette = (t, side) => {
    const x = throatX + direction * CONE.length * t, r = radius(t), s = edgeOn(t);
    return [x * cos + r * s * sin, side * r * Math.sqrt(1 - s * s)];
  };
  const mouthX = throatX + direction * CONE.length, mouthEdge = Math.asin(edgeOn(1));
  const throat = arc(throatX, throatRadius, 0, Math.PI);
  const mouth = arc(mouthX, mouthRadius, mouthEdge, Math.PI - mouthEdge);
  const top = steps.map((t) => silhouette(t, -1)), bottom = steps.map((t) => silhouette(t, 1));
  const outline = direction < 0
    ? [...[...top].reverse(), ...throat, ...bottom, ...[...mouth].reverse()]
    : [...top, ...mouth, ...[...bottom].reverse(), ...[...throat].reverse()];
  return { outline, mouth, mouthX, mouthRadius };
}

export function layoutHourglass({ inputs, outputs, process, inputsLabel, outputsLabel }, measureText, options = {}) {
  const style = styleText(options);
  const wrapItem = (item) => wrapTitleBlock(item, { maxWidth: LABEL.width, wordCap: Infinity, measureText, style });
  const inputBlocks = inputs.map(wrapItem), outputBlocks = outputs.map(wrapItem);
  const pitch = evenCeil(Math.max(LANE.minPitch, ...[...inputBlocks, ...outputBlocks].map((block) => block.height + LANE.gap)));
  const caption = wrapTitleBlock(process, { maxWidth: COLLAR.textWidth, wordCap: Infinity, measureText, style });

  const throatRadius = pitch / 2;
  const halfCaption = caption.height / 2;
  const collarRadius = Math.max(throatRadius + COLLAR.proud, halfCaption + COLLAR.padding);
  const captionReach = Math.sqrt(collarRadius ** 2 - halfCaption ** 2);
  const halfCollar = (caption.width + COLLAR.padding * 2 - sin * (captionReach - collarRadius)) / (2 * cos);
  const captionLeft = -halfCollar * cos + collarRadius * sin + COLLAR.padding;
  const captionRight = halfCollar * cos + sin * captionReach - COLLAR.padding;
  if (captionRight - captionLeft < caption.width - 0.5) throw new TextFitError("The core caption must fit the collar's front wall");

  const left = coneWall(-1, -halfCollar, throatRadius, (inputs.length * pitch) / 2);
  const right = coneWall(1, halfCollar, throatRadius, (outputs.length * pitch) / 2);
  const lanes = (count) => Array.from({ length: count }, (_, i) => -(count * pitch) / 2 + pitch * (i + 0.5));
  const leftMouthCenter = left.mouthX * cos, rightMouthCenter = right.mouthX * cos;
  const labelRight = leftMouthCenter - left.mouthRadius * sin - LABEL.run;
  const labelLeft = rightMouthCenter + right.mouthRadius * sin + LABEL.run;

  const inputRows = lanes(inputs.length).map((y, i) => ({ block: inputBlocks[i], y, textY: y - inputBlocks[i].height / 2, lineEnd: leftMouthCenter }));
  const outputRows = lanes(outputs.length).map((y, i) => ({ block: outputBlocks[i], y, textY: y - outputBlocks[i].height / 2, lineStart: rightMouthCenter + sin * Math.sqrt(right.mouthRadius ** 2 - y * y) }));
  const headings = [[inputsLabel, inputs.length, left.mouthRadius], [outputsLabel, outputs.length, right.mouthRadius]].map(([label, count, radius]) => {
    const block = wrapEyebrow(`${label} · ${count}`, { maxWidth: LABEL.width + LABEL.run, wordCap: Infinity, measureText });
    return { block, y: -radius - LABEL.headingGap - block.height };
  });

  const minX = Math.min(...inputRows.map((row) => labelRight - row.block.width), labelRight - headings[0].block.width) - 4;
  const maxX = Math.max(...outputRows.map((row) => labelLeft + row.block.width), labelLeft + headings[1].block.width) + 4;
  const minY = Math.min(...headings.map((heading) => heading.y), -collarRadius) - 2;
  const maxY = Math.max(left.mouthRadius, right.mouthRadius, collarRadius, ...[...inputRows, ...outputRows].map((row) => row.textY + row.block.height)) + 2;
  const shift = ([x, y]) => point([x - minX, y - minY]);
  const dx = (x) => roundCoordinate(x - minX), dy = (y) => roundCoordinate(y - minY);

  const collarFaceX = -halfCollar * cos;
  return {
    width: evenCeil(maxX - minX), height: evenCeil(maxY - minY),
    leftWall: left.outline.map(shift), rightWall: right.outline.map(shift),
    leftLip: left.mouth.map(shift), rightLip: right.mouth.map(shift),
    mouth: { cx: dx(leftMouthCenter), cy: dy(0), rx: roundCoordinate(left.mouthRadius * sin), ry: roundCoordinate(left.mouthRadius) },
    collarFace: { cx: dx(collarFaceX), cy: dy(0), rx: roundCoordinate(collarRadius * sin), ry: roundCoordinate(collarRadius) },
    collarBody: [[collarFaceX, -collarRadius], [halfCollar * cos, -collarRadius], ...arc(halfCollar, collarRadius, 0, Math.PI), [collarFaceX, collarRadius], ...arc(-halfCollar, collarRadius, Math.PI, 0)].map(shift),
    collarRim: arc(-halfCollar, collarRadius, 0, Math.PI).map(shift),
    caption, captionX: dx((captionLeft + captionRight) / 2), captionY: dy(-halfCaption),
    inputRows: inputRows.map((row) => ({ ...row, y: dy(row.y), textY: dy(row.textY), lineEnd: dx(row.lineEnd) })),
    outputRows: outputRows.map((row) => ({ ...row, y: dy(row.y), textY: dy(row.textY), lineStart: dx(row.lineStart) })),
    labelRight: dx(labelRight), labelLeft: dx(labelLeft),
    headings: headings.map((heading) => ({ ...heading, y: dy(heading.y) })),
    treatment: styleGeometry({ ...options, cardFill: "solid", borderWeight: "none", shadow: "none", spacing: "compact" }),
  };
}

// The shared light from above, across a round wall whose axis lies along the page: brightest along its top, turning
// away toward its foot. StyleShape's round light runs across a standing axis only, so the lying tube shades itself.
function LyingLight({ points, stops }) {
  const theme = useTheme();
  if (theme.mode === "dark") return null;
  const id = scopedId("tube-light", [stops.map((stop) => stop.join(":")).join("/"), theme.colors.surface, theme.colors.strong]);
  const xs = points.map(([x]) => x), ys = points.map(([, y]) => y);
  return <g>
    <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1">{stops.map(([offset, role, opacity]) => <stop key={offset} offset={offset} stopColor={theme.colors[role]} stopOpacity={opacity} />)}</linearGradient></defs>
    <rect x={Math.min(...xs)} y={Math.min(...ys)} width={Math.max(...xs) - Math.min(...xs)} height={Math.max(...ys) - Math.min(...ys)} fill={`url(#${id})`} />
  </g>;
}
const OUTER_LIGHT = [[0, "surface", 0.3], [0.38, "surface", 0], [1, "strong", 0.14]];
const INNER_LIGHT = [[0, "strong", 0.18], [0.55, "strong", 0], [1, "surface", 0.12]];

function Rim({ points }) {
  const theme = useTheme();
  if (theme.mode === "dark") return null;
  return <polyline points={points.map((p) => p.join(",")).join(" ")} fill="none" stroke={theme.colors.surface} strokeOpacity={RIM.opacity} strokeWidth={RIM.width} strokeLinecap="round" />;
}

const ellipsePoints = ({ cx, cy, rx, ry }) => Array.from({ length: 64 }, (_, i) => point([cx + rx * Math.cos((i * Math.PI) / 32), cy + ry * Math.sin((i * Math.PI) / 32)]));

export function HourglassBody({ layout, options = {} }) {
  const theme = useTheme(), { treatment } = layout;
  const accent = options.accent ?? theme.colors.accent;
  const [wall, core] = rampColors(accent, 2, { faintest: 0.55, deepest: 0, theme });
  const shade = theme.mode === "dark" ? theme.colors.surface : theme.colors.strong;
  const inner = mixHex(wall, shade, 0.32), coreFace = mixHex(core, shade, 0.14);
  const mouth = ellipsePoints(layout.mouth), collarFace = ellipsePoints(layout.collarFace);
  const backing = (x, y, block) => <Surface x={x - 4} y={y - 2} width={block.width + 8} height={block.height + 4} border={false} />;
  return <g>
    <StyleShape points={layout.rightWall} color={wall} treatment={treatment} radius={0}><LyingLight points={layout.rightWall} stops={OUTER_LIGHT} /></StyleShape>
    <Rim points={layout.rightLip} />
    <StyleShape points={collarFace} color={coreFace} treatment={treatment} radius={0} />
    <StyleShape points={layout.collarBody} color={core} treatment={treatment} radius={0}>
      <LyingLight points={layout.collarBody} stops={OUTER_LIGHT} />
      <TitleBlock titleBlock={layout.caption} x={layout.captionX} y={layout.captionY} anchor="middle" />
    </StyleShape>
    <Rim points={layout.collarRim} />
    <StyleShape points={mouth} color={inner} treatment={treatment} radius={0}><LyingLight points={mouth} stops={INNER_LIGHT} /></StyleShape>
    <StyleShape points={layout.leftWall} color={wall} treatment={treatment} radius={0}><LyingLight points={layout.leftWall} stops={OUTER_LIGHT} /></StyleShape>
    <Rim points={layout.leftLip} />
    {layout.headings.map((heading, index) => {
      const x = index === 0 ? layout.labelRight - heading.block.width : layout.labelLeft;
      return <g key={index}>{backing(x, heading.y, heading.block)}<TextLines textLines={heading.block} x={x} y={heading.y} textColor={theme.colors.muted} /></g>;
    })}
    {layout.inputRows.map((row, index) => <g key={`in-${index}`}>
      {backing(layout.labelRight - row.block.width, row.textY, row.block)}
      <TitleBlock titleBlock={row.block} x={layout.labelRight} y={row.textY} anchor="end" />
      <Connector x1={layout.labelRight + LABEL.textGap} y1={row.y} x2={row.lineEnd} y2={row.y} head />
    </g>)}
    {layout.outputRows.map((row, index) => <g key={`out-${index}`}>
      {backing(layout.labelLeft, row.textY, row.block)}
      <TitleBlock titleBlock={row.block} x={layout.labelLeft} y={row.textY} />
      <Connector x1={row.lineStart} y1={row.y} x2={layout.labelLeft - LABEL.textGap} y2={row.y} head />
    </g>)}
  </g>;
}

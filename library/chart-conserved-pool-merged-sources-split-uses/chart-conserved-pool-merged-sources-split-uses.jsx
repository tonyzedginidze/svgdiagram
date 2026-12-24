import React from "react";
import {
  englishLabels,
  Connector,
  DESIGN_STYLE_OPTIONS,
  SOLID_FACE_RADIUS,
  StyleShape,
  TYPE_SCALE,
  TextFitError,
  TextLines,
  TitleBlock,
  amountFormatter,
  anyBoxesOverlap,
  evenCeil,
  intersectParts,
  isometricProjection,
  prismFaceFills,
  roundCoordinate,
  styleGeometry,
  sumAmounts,
  useTheme,
  valuePosition,
  visibleParts,
  wrapLines,
  wrapTitleBlock,
  styleText,
  PlotAnnotation,
} from "svgdiagram-ai/kit";

// Vertical front thickness alone encodes amount; the common depth is material, never an extra quantity.
const BODY = Object.freeze({ height: 264, mouth: 136, bend: 126, center: 168, depth: 18,
  gap: 36, samples: 24, margin: 16, minimumThickness: 0.02 });
const LABEL = Object.freeze({ width: 112, inset: 8, outsideGap: 20, headingGap: 18, clearance: 4 });
const ARROW = Object.freeze({ length: 44, head: 8, halfWidth: 4, gap: 22 });
const FIXED = Object.freeze(Object.fromEntries(Object.entries(DESIGN_STYLE_OPTIONS)
  .map(([name, specification]) => [name, specification.default])));
const rectangle = ({ x, y, width, height }, inset = 0) => [[x - inset, y - inset],
  [x + width + inset, y - inset], [x + width + inset, y + height + inset], [x - inset, y + height + inset]];
const distinctPoints = points => points.filter((point, index) => {
  const previous = points[(index + points.length - 1) % points.length];
  return point[0] !== previous[0] || point[1] !== previous[1];
});
const smooth = t => t * t * (3 - 2 * t);

export function layoutConservedPool({ inputsLabel, outputsLabel, subject, inputs, outputs, prefix, suffix }, measureText, options, localize = englishLabels) {
  const textStyle = styleText(options);
  const total = sumAmounts(inputs.map(part => part.value));
  const numericParts = [inputs, outputs].map(parts => {
    const values = parts.map(part => part.value);
    return parts.map((part, index) => {
      const before = index ? sumAmounts(values.slice(0, index)) : 0;
      const after = sumAmounts(values.slice(0, index + 1));
      const start = valuePosition(before, 0, total) * BODY.height;
      const stop = valuePosition(after, 0, total) * BODY.height;
      const height = stop - start;
      if (part.value > 0 && (height < BODY.minimumThickness || roundCoordinate(start) === roundCoordinate(stop))) {
        throw new TextFitError(`${part.label} is positive but its exact front thickness is below drawable coordinate resolution`);
      }
      return { ...part, before, after, start, stop, height };
    });
  });
  const format = amountFormatter([...inputs.map(part => part.value), ...outputs.map(part => part.value), total], { prefix, suffix }, localize.language);
  const wrapPart = part => wrapTitleBlock({ title: part.label, description: format(part.value) }, {
    style: { title: TYPE_SCALE.bodyStrong, description: textStyle.title, gap: 3 },
    maxWidth: LABEL.width, wordCap: 280, measureText,
  });
  const text = [...inputs, ...outputs].map(wrapPart);
  const title = wrapLines(subject.title, { style: textStyle.title, maxWidth: 144, wordCap: 280, measureText });
  const amount = wrapLines(format(total), { style: TYPE_SCALE.display, maxWidth: 230, wordCap: 280, measureText });
  const headings = [inputsLabel, outputsLabel].map(label => wrapLines(label, {
    style: TYPE_SCALE.smallStrong, maxWidth: 180, wordCap: 280, measureText,
  }));
  const mouth = evenCeil(Math.max(BODY.mouth, ...text.map(block => block.width + LABEL.inset * 2)));
  const centerWidth = evenCeil(Math.max(BODY.center, title.width + 32, amount.width + 32));
  const outsideText = [...inputs, ...outputs].flatMap((part, index) =>
    valuePosition(part.value, 0, total) * BODY.height < text[index].height + LABEL.inset * 2 ? [text[index]] : []);
  const gap = evenCeil(Math.max(BODY.gap, ...outsideText.map(block => block.height + LABEL.clearance * 2)));
  const bend = evenCeil(Math.max(BODY.bend, gap * 3.2));
  const left = mouth + bend, right = left + centerWidth, end = right + bend + mouth;
  const centerBlockHeight = title.height + 8 + amount.height + ARROW.gap + ARROW.halfWidth * 2;
  if (centerBlockHeight + LABEL.inset * 2 > BODY.height) {
    throw new TextFitError("The complete common-total caption and direction do not fit the measured total body");
  }
  const makeParts = (parts, side) => parts.map((part, index) => {
    const { start, stop } = part;
    const outsideOffset = (index - (parts.length - 1) / 2) * gap;
    const boundary = level => {
      if (side === "input") return [[0, level + outsideOffset], [mouth, level + outsideOffset],
        ...Array.from({ length: BODY.samples }, (_, step) => {
          const t = (step + 1) / BODY.samples;
          return [mouth + t * bend, level + outsideOffset * (1 - smooth(t))];
        })];
      return [...Array.from({ length: BODY.samples + 1 }, (_, step) => {
        const t = step / BODY.samples;
        return [right + t * bend, level + outsideOffset * smooth(t)];
      }), [end, level + outsideOffset]];
    };
    const upper = boundary(start), lower = boundary(stop);
    return { ...part, side, index, outsideOffset,
      text: text[index + (side === "output" ? inputs.length : 0)], upper, lower,
      points: part.value ? distinctPoints([...upper, ...[...lower].reverse()]) : [],
      datum: { x: side === "input" ? mouth / 2 : end - mouth / 2,
        y: (start + stop) / 2 + outsideOffset },
    };
  });
  const incoming = makeParts(numericParts[0], "input"), outgoing = makeParts(numericParts[1], "output");
  const center = rectangle({ x: left, y: 0, width: centerWidth, height: BODY.height });
  const outline = distinctPoints([
    [left, 0], [right, 0],
    ...outgoing.filter(part => part.value).flatMap(part => [...part.upper, ...[...part.lower].reverse()]),
    [left, BODY.height],
    ...incoming.filter(part => part.value).reverse().flatMap(part => [...[...part.lower].reverse(), ...part.upper]),
  ]);

  function place(offsetX = 0, offsetY = 0) {
    const project = isometricProjection({ x: offsetX, y: offsetY, unitX: 1, unitY: 1 / Math.sqrt(3), unitZ: 1 });
    const at = ([x, y], back = 0) => project([x / 2, -x / 2 - back, -y]);
    const front = distinctPoints(outline.map(point => at(point)));
    const sections = [...incoming, ...outgoing].map(part => ({ ...part,
      points: part.points.map(point => at(point)),
      upper: part.upper.map(point => at(point)), lower: part.lower.map(point => at(point)),
      datum: at([part.datum.x, part.datum.y]),
    }));
    const walls = [];
    outline.forEach((point, index) => {
      const next = outline[(index + 1) % outline.length];
      const [dx, dy] = [next[0] - point[0], next[1] - point[1]];
      if (-dx * BODY.depth / Math.sqrt(3) - dy * BODY.depth >= -0.000001) return;
      const kind = Math.abs(dx) < 0.000001 ? "end" : "roof";
      const previous = walls.at(-1);
      if (previous?.kind === kind && previous.lastIndex === index - 1) {
        previous.front.push(at(next)); previous.back.push(at(next, BODY.depth)); previous.lastIndex = index;
      } else walls.push({ kind, firstIndex: index, lastIndex: index,
        front: [at(point), at(next)], back: [at(point, BODY.depth), at(next, BODY.depth)] });
    });
    if (walls.length > 1 && walls[0].firstIndex === 0 && walls.at(-1).lastIndex === outline.length - 1
      && walls[0].kind === walls.at(-1).kind) {
      const last = walls.pop();
      walls[0].front = [...last.front.slice(0, -1), ...walls[0].front];
      walls[0].back = [...last.back.slice(0, -1), ...walls[0].back];
    }
    const faces = walls.map(wall => ({ kind: wall.kind,
      points: distinctPoints([...wall.front, ...[...wall.back].reverse()]) }));
    const silhouettes = [front, ...faces.map(face => face.points)];
    const labels = sections.map(part => {
      const inside = part.value > 0 && part.height >= part.text.height + LABEL.inset * 2;
      const x = inside ? part.datum[0] - part.text.width / 2
        : part.side === "input" ? offsetX - LABEL.outsideGap - part.text.width
          : offsetX + end + BODY.depth + LABEL.outsideGap;
      const y = part.datum[1] - part.text.height / 2;
      const caption = { part, text: part.text, x: roundCoordinate(x), y: roundCoordinate(y),
        width: part.text.width, height: part.text.height, inside };
      if (inside) {
        if (visibleParts(rectangle(caption, LABEL.clearance), [part.points]).length) {
          throw new TextFitError(`The complete ${part.label} caption leaves its own amount arm`);
        }
      } else if (silhouettes.some(face => intersectParts(rectangle(caption, LABEL.clearance), face).length)) {
        throw new TextFitError(`The complete ${part.label} caption has no clear outside ownership space`);
      }
      return caption;
    });
    if (anyBoxesOverlap(labels.map(label => ({ left: label.x, top: label.y,
      right: label.x + label.width, bottom: label.y + label.height })), LABEL.clearance)) {
      throw new TextFitError("The marginal part captions are too close; shorten them rather than hiding or shifting amounts");
    }
    const centralY = offsetY + (BODY.height - centerBlockHeight) / 2;
    const middle = offsetX + (left + right) / 2;
    const totalTitle = { text: title, x: middle - title.width / 2, y: centralY, width: title.width, height: title.height };
    const totalAmount = { text: amount, x: middle - amount.width / 2,
      y: centralY + title.height + 8, width: amount.width, height: amount.height };
    const arrowY = totalAmount.y + totalAmount.height + ARROW.gap;
    const arrow = { from: [middle - ARROW.length / 2, arrowY], tip: [middle + ARROW.length / 2, arrowY],
      head: [[middle + ARROW.length / 2, arrowY], [middle + ARROW.length / 2 - ARROW.head, arrowY - ARROW.halfWidth],
        [middle + ARROW.length / 2 - ARROW.head, arrowY + ARROW.halfWidth]] };
    const centerFront = center.map(point => at(point));
    for (const mark of [rectangle(totalTitle, LABEL.clearance), rectangle(totalAmount, LABEL.clearance), arrow.head]) {
      if (visibleParts(mark, [centerFront]).length) throw new TextFitError("The shared total or direction leaves its common front face");
    }
    const headingY = Math.min(...silhouettes.flat().map(point => point[1])) - LABEL.headingGap - Math.max(...headings.map(block => block.height));
    const sideHeadings = headings.map((block, index) => ({ text: block,
      x: offsetX + (index ? end - mouth / 2 : mouth / 2) - block.width / 2,
      y: headingY, width: block.width, height: block.height }));
    return { offsetX, offsetY, front, sections, centerFront, faces, silhouettes, labels,
      totalTitle, totalAmount, arrow, headings: sideHeadings };
  }
  const initial = place();
  const points = [...initial.silhouettes.flat(), ...initial.labels.flatMap(label => rectangle(label)),
    ...initial.headings.flatMap(heading => rectangle(heading))];
  const minX = Math.min(...points.map(point => point[0])), maxX = Math.max(...points.map(point => point[0]));
  const minY = Math.min(...points.map(point => point[1])), maxY = Math.max(...points.map(point => point[1]));
  return { ...place(roundCoordinate(BODY.margin - minX), roundCoordinate(BODY.margin - minY)),
    width: evenCeil(maxX - minX + BODY.margin * 2), height: evenCeil(maxY - minY + BODY.margin * 2),
    total, amountHeight: BODY.height, mouth, bend, gap, centerWidth, left, right, end, depth: BODY.depth };
}

export function ConservedPoolBody({ layout, options }) {
  const theme = useTheme();
  const fills = prismFaceFills(options.accent ?? theme.colors.accent, theme);
  const treatment = styleGeometry({ ...FIXED, cardFill: "solid", borderWeight: "none", shadow: "none" });
  return <g>
    {layout.faces.map((face, index) => <StyleShape key={index} points={face.points}
      color={face.kind === "end" ? fills.right : fills.top} treatment={treatment}
      radius={SOLID_FACE_RADIUS} light={face.kind === "end" ? "upright" : undefined} />)}
    <StyleShape points={layout.front} color={fills.left} treatment={treatment} radius={SOLID_FACE_RADIUS} light="upright">
      {layout.labels.filter(label => label.inside).map(label => <TitleBlock key={`${label.part.side}-${label.part.index}`}
        titleBlock={label.text} x={label.x + label.width / 2} y={label.y} anchor="middle" />)}
      <TextLines textLines={layout.totalTitle.text} x={layout.totalTitle.x} y={layout.totalTitle.y} />
      <TextLines textLines={layout.totalAmount.text} x={layout.totalAmount.x} y={layout.totalAmount.y} />
      <Connector x1={layout.arrow.from[0]} y1={layout.arrow.from[1]} x2={layout.arrow.tip[0]} y2={layout.arrow.tip[1]}
        color={theme.colors.surface} lineWidth={1.5} head={{ length: ARROW.head, halfWidth: ARROW.halfWidth }} />
    </StyleShape>
    {layout.labels.filter(label => !label.inside).map(label => <g key={`${label.part.side}-${label.part.index}`}>
      <Connector x1={label.part.side === "input" ? label.x + label.width + 4 : label.x - 4}
        y1={label.part.datum[1]} x2={label.part.side === "input" ? layout.offsetX - 3 : layout.offsetX + layout.end + layout.depth + 3}
        y2={label.part.datum[1]} head={false} lineWidth={1} />
      <PlotAnnotation x={label.x} y={label.y} width={label.text.width} height={label.text.height}><TitleBlock titleBlock={label.text} x={label.x} y={label.y} /></PlotAnnotation>
    </g>)}
    {layout.headings.map((heading, index) => <PlotAnnotation key={index} x={heading.x} y={heading.y} width={heading.text.width} height={heading.text.height}><TextLines textLines={heading.text}
      x={heading.x} y={heading.y} textColor={theme.colors.muted} /></PlotAnnotation>)}
  </g>;
}

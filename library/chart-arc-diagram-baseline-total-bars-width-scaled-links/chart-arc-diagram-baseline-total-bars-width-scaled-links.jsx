import React from "react";
import {
  englishLabels,
  BADGE_SIZES,
  Badge,
  PlotAnnotation,
  Surface,
  TextFitError,
  TextLines,
  TitleBlock,
  amountFormatter,
  boxesOverlap,
  evenCeil,
  itemColors,
  measureLines,
  plotAnnotationCorners,
  rampColors,
  roundCoordinate,
  styleGeometry,
  styleText,
  sumAmounts,
  useTheme,
  valuePosition,
  wrapTitleBlock,
} from "svgdiagram-ai/kit";

// Geometry before text scaling.
const ARC = Object.freeze({
  maxBar: 76, // width of the bar of the node with the largest total
  barHeight: 8, // thickness of each node's total bar on the baseline
  minPitch: 112, // closest two node centres may sit
  labelWidth: 118, // widest node label before wrapping
  labelWordCap: 200,
  captionWidth: 420,
  badge: "md",
  seamWidth: 1.5, // panel-coloured outline separating crossing bands
  faintest: 0.78, // band fill mix toward the surface for the smallest amount
  deepest: 0.3, // band fill mix toward the surface for the largest amount
  shades: 101,
  // Positions along a band's centreline tried for its amount, in degrees from the right end: apex first.
  pillAngles: [90, 72, 108, 56, 124, 40, 140, 28, 152],
  pillClearance: 4, // gap kept between amount labels and above the baseline
});

const NOTE = "Band width shows each amount; bar width shows each total";

// Slots along each node's bar, left to right: links to nodes on the left (nearest first, so longer arcs enclose shorter
// ones), then links to nodes on the right (farthest first).
function nodeSlots(edges, index) {
  const own = edges.map((edge, edgeIndex) => ({ edgeIndex, other: edge.a === index ? edge.b : edge.b === index ? edge.a : null })).filter(({ other }) => other !== null);
  const left = own.filter(({ other }) => other < index).sort((first, second) => second.other - first.other);
  const right = own.filter(({ other }) => other > index).sort((first, second) => second.other - first.other);
  return [...left, ...right].map(({ edgeIndex }) => edgeIndex);
}

function pillBox({ cx, radius }, angle, text, baseY) {
  const radians = (angle * Math.PI) / 180;
  const x = cx + radius * Math.cos(radians) - text.width / 2;
  const y = baseY - radius * Math.sin(radians) - text.height / 2;
  const [[left, top], [right, bottom]] = plotAnnotationCorners({ x, y, width: text.width, height: text.height });
  return { x, y, left, top, right, bottom };
}

export function layoutArcDiagram({ nodes, edges, valueLabel, prefix, suffix }, measureText, options, localize = englishLabels) {
  const { padding, gap, textScale } = styleGeometry(options), style = styleText(options);
  const position = new Map(nodes.map((node, index) => [node.id, index]));
  const links = edges.map((edge) => {
    const [a, b] = [position.get(edge.from), position.get(edge.to)].sort((first, second) => first - second);
    return { ...edge, a, b };
  });
  const totals = nodes.map((_, index) => {
    const own = links.filter((link) => link.a === index || link.b === index).map((link) => link.value);
    return own.length ? sumAmounts(own) : 0;
  });
  const formatValue = amountFormatter([...links.map((link) => link.value), ...totals], { prefix, suffix }, localize.language);
  const maxTotal = Math.max(...totals), maxValue = Math.max(...links.map((link) => link.value));
  const widthFor = amount => valuePosition(amount, 0, maxTotal) * ARC.maxBar * textScale;
  const badgeSize = BADGE_SIZES[ARC.badge].badgeSize;

  const blocks = nodes.map((node, index) => wrapTitleBlock({ title: node.label, description: formatValue(totals[index]) }, {
    maxWidth: ARC.labelWidth * textScale, wordCap: ARC.labelWordCap * textScale, measureText, style,
  }));
  const columns = nodes.map((_, index) => Math.max(widthFor(totals[index]), blocks[index].width, badgeSize));
  const centers = columns.reduce((list, column, index) => {
    if (!index) return [column / 2];
    const previous = list[index - 1];
    return [...list, previous + Math.max((columns[index - 1] + column) / 2 + gap * 2, ARC.minPitch * textScale)];
  }, []);

  // Each link takes a slot of its own width on both nodes' bars; the slots fill each bar exactly.
  const ends = links.map(() => ({}));
  nodes.forEach((_, index) => {
    let cursor = centers[index] - (widthFor(totals[index])) / 2;
    for (const edgeIndex of nodeSlots(links, index)) {
      const width = widthFor(links[edgeIndex].value);
      ends[edgeIndex][links[edgeIndex].a === index ? "left" : "right"] = [cursor, cursor + width];
      cursor += width;
    }
  });
  const bands = links.map((link, index) => {
    const [a1, a2] = ends[index].left, [b1, b2] = ends[index].right;
    return {
      ...link,
      outer: { cx: (a1 + b2) / 2, radius: (b2 - a1) / 2 },
      inner: { cx: (a2 + b1) / 2, radius: (b1 - a2) / 2 },
      centre: { cx: (a1 + a2 + b1 + b2) / 4, radius: (b1 + b2 - a1 - a2) / 4 },
      a1, a2, b1, b2,
      depth: link.value / maxValue,
      span: b2 - a1,
    };
  });

  // Amount labels on each band's centreline, apex first, clear of each other and of the baseline; shorter arcs choose
  // first, since their centrelines offer fewer free positions.
  const placed = [];
  for (const band of [...bands].sort((first, second) => first.span - second.span)) {
    band.text = measureLines([formatValue(band.value)], { style: style.description, measureText });
    const box = ARC.pillAngles.map((angle) => pillBox(band.centre, angle, band.text, 0)).find((candidate) => candidate.bottom <= -ARC.pillClearance
      && placed.every((other) => !boxesOverlap(candidate, other, ARC.pillClearance)));
    if (!box) throw new TextFitError(`The amount of the link between ${nodes[band.a].label} and ${nodes[band.b].label} has no clear place on its arc`);
    band.pill = box;
    placed.push(box);
  }

  const badgeTop = ARC.barHeight + gap;
  const blockTop = badgeTop + badgeSize + gap / 2;
  const blocksBottom = blockTop + Math.max(...blocks.map((block) => block.height));
  const left = Math.min(...centers.map((center, index) => center - columns[index] / 2), ...placed.map((box) => box.left));
  const right = Math.max(...centers.map((center, index) => center + columns[index] / 2), ...placed.map((box) => box.right));
  const top = Math.min(...bands.map((band) => -band.outer.radius), ...placed.map((box) => box.top));
  const caption = wrapTitleBlock({ title: valueLabel, description: localize(NOTE) }, { maxWidth: ARC.captionWidth * textScale, wordCap: ARC.captionWidth * textScale, measureText, style });
  const dx = padding - left, dy = padding - top;
  const captionTop = roundCoordinate(dy + blocksBottom + gap * 1.5);
  const at = (x) => roundCoordinate(x + dx);
  for (const band of bands) {
    if (!(at(band.a2) > at(band.a1)) || !(at(band.b2) > at(band.b1))) {
      throw new TextFitError(`The amount of the link between ${nodes[band.a].label} and ${nodes[band.b].label} is too small to retain its proportional band width on the shared scale`);
    }
  }

  return {
    baseY: roundCoordinate(dy),
    barHeight: ARC.barHeight,
    nodes: nodes.map((node, index) => ({
      ...node,
      total: totals[index],
      center: at(centers[index]),
      barLeft: at(centers[index] - (widthFor(totals[index])) / 2),
      barWidth: roundCoordinate(widthFor(totals[index])),
      badgeTop: roundCoordinate(dy + badgeTop),
      blockTop: roundCoordinate(dy + blockTop),
      block: blocks[index],
    })),
    bands: [...bands].sort((first, second) => second.span - first.span).map((band) => ({
      a: band.a,
      depth: band.depth,
      a1: at(band.a1), a2: at(band.a2), b1: at(band.b1), b2: at(band.b2),
      outerRadius: roundCoordinate(band.outer.radius),
      innerRadius: roundCoordinate(band.inner.radius),
      text: band.text,
      pill: { x: at(band.pill.x), y: roundCoordinate(band.pill.y + dy) },
    })),
    caption,
    captionLeft: roundCoordinate(padding),
    captionTop,
    width: evenCeil(Math.max(right - left, caption.width) + padding * 2),
    height: evenCeil(captionTop + caption.height + padding),
  };
}

function bandPath({ a1, a2, b1, b2, outerRadius, innerRadius }, baseY) {
  return `M ${a1} ${baseY} A ${outerRadius} ${outerRadius} 0 0 1 ${b2} ${baseY} L ${b1} ${baseY} A ${innerRadius} ${innerRadius} 0 0 0 ${a2} ${baseY} Z`;
}

export function ArcDiagramBody({ layout: l, options }) {
  const theme = useTheme();
  const colors = itemColors(l.nodes.length, { ...options, accent: options.accent ?? theme.colors.accent, palette: options.palette || theme.colors.palette });
  const ramps = colors.map((color) => rampColors(color, ARC.shades, { faintest: ARC.faintest, deepest: ARC.deepest, theme }));
  return (
    <g>
      <Surface x={0} y={0} width={l.width} height={l.height} fill={theme.colors.soft} border={false} finish="flat" />
      {l.bands.map((band, index) => (
        <path key={`band-${index}`} d={bandPath(band, l.baseY)} fill={ramps[band.a][Math.round(band.depth * (ARC.shades - 1))]} stroke={theme.colors.soft} strokeWidth={ARC.seamWidth} strokeLinejoin="round" />
      ))}
      {l.bands.map((band, index) => (
        <PlotAnnotation key={`amount-${index}`} x={band.pill.x} y={band.pill.y} width={band.text.width} height={band.text.height}>
          <TextLines textLines={band.text} x={band.pill.x} y={band.pill.y} textColor={theme.colors.strong} />
        </PlotAnnotation>
      ))}
      {l.nodes.map((node, index) => (
        <g key={`node-${index}`}>
          {node.barWidth > 0
            ? <rect x={node.barLeft} y={l.baseY} width={node.barWidth} height={l.barHeight} fill={colors[index]} />
            : <circle cx={node.center} cy={l.baseY + l.barHeight / 2} r={l.barHeight / 2} fill="none" stroke={theme.colors.line} strokeWidth={1.5} />}
          <Badge icon={node.icon} size={ARC.badge} x={node.center - BADGE_SIZES[ARC.badge].badgeSize / 2} y={node.badgeTop} color={colors[index]} />
          <TitleBlock titleBlock={node.block} x={node.center} y={node.blockTop} anchor="middle" />
        </g>
      ))}
      <TitleBlock titleBlock={l.caption} x={l.captionLeft} y={l.captionTop} />
    </g>
  );
}

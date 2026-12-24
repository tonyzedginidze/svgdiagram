import React from "react";
import {
  englishLabels,
  Connector, Marker, Pill, STATUS_TONES, StyleCard, Surface, TYPE_SCALE, TextLines, accentTint, anyBoxesOverlap, cardShadowReach,
  evenCeil, markerDimensions, measurePill, pointOnCircle, roundCoordinate, segmentBoxRange, styleGeometry, styleText, textOn, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// The seven fixed elements in their fixed places: Shared values at the center, the hard elements on the upper arc and
// the soft elements on the lower arc, clockwise from the upper left (clock degrees, 0 at the top).
export const BLOCKS = Object.freeze([
  { id: "shared-values", label: "Shared values", group: "core" },
  { id: "strategy", label: "Strategy", group: "hard", angle: 300 },
  { id: "structure", label: "Structure", group: "hard", angle: 0 },
  { id: "systems", label: "Systems", group: "hard", angle: 60 },
  { id: "style", label: "Style", group: "soft", angle: 120 },
  { id: "staff", label: "Staff", group: "soft", angle: 180 },
  { id: "skills", label: "Skills", group: "soft", angle: 240 },
].map(Object.freeze));
export const BLOCK_IDS = Object.freeze(BLOCKS.map((block) => block.id));

// Supplied alignment of an element: its semantic tone, the icon that keeps it readable without color, and the field
// naming it in the key.
export const ALIGNMENT_KINDS = Object.freeze({
  aligned: Object.freeze({ tone: "positive", icon: "tabler:check", field: "alignedLabel" }),
  partial: Object.freeze({ tone: "warning", icon: "tabler:minus", field: "partialLabel" }),
  unaligned: Object.freeze({ tone: "negative", icon: "tabler:x", field: "unalignedLabel" }),
});
export const ALIGNMENT_KIND_IDS = Object.freeze(Object.keys(ALIGNMENT_KINDS));
// The fields naming the hard and soft groups' headings.
export const GROUP_FIELDS = Object.freeze({ hard: "hardLabel", soft: "softLabel" });

// Outer element discs: the widest label line at balanced typography (scaled with the heading size) and the space between the label and the disc's edge.
const NODE = Object.freeze({ text: 84, wordCap: 180, inset: 10, minRadius: 34 });
// The center disc: its text column, the space around it and between its marker, label and finding.
const CORE = Object.freeze({ text: 132, wordCap: 240, inset: 12, gap: 6 });
// Caption cards beside the side discs, above the top disc and below the bottom one: text column limits and the gap to
// their disc and between their marker and text.
const CARD = Object.freeze({ text: 164, minText: 120, wordCap: 240, gap: 12, markerGap: 8 });
// The ring: the shortest spoke between discs, the clearance links and group headings keep from discs and cards, and the
// search step for its radius.
const RING = Object.freeze({ spoke: 28, clearance: 10, step: 2 });
// The hard and soft panels behind the two arcs and the gap that separates them across the center disc.
const ZONE = Object.freeze({ gap: 12 });
// The alignment key in its own strip under the panels: space around it, between its marker and label, and between
// entries.
const KEY = Object.freeze({ inset: 10, labelGap: 8, entryGap: 20, maxText: 200 });
// Status markers draw their icon, which only the large marker holds.
const MARK = markerDimensions("lg").discRadius * 2;

const box = (left, top, width, height) => ({ left, top, right: left + width, bottom: top + height });
const shiftBox = (b, dx, dy) => ({ left: b.left + dx, right: b.right + dx, top: b.top + dy, bottom: b.bottom + dy });
const unionBox = (boxes) => ({
  left: Math.min(...boxes.map((b) => b.left)), right: Math.max(...boxes.map((b) => b.right)),
  top: Math.min(...boxes.map((b) => b.top)), bottom: Math.max(...boxes.map((b) => b.bottom)),
});

// A link between two discs, stopping half the ring clearance short of each edge.
function linkBetween(a, b, ra, rb) {
  const dx = b.x - a.x, dy = b.y - a.y, length = Math.hypot(dx, dy), ux = dx / length, uy = dy / length;
  const start = ra + RING.clearance / 2, end = rb + RING.clearance / 2;
  return { x1: roundCoordinate(a.x + ux * start), y1: roundCoordinate(a.y + uy * start), x2: roundCoordinate(b.x - ux * end), y2: roundCoordinate(b.y - uy * end) };
}

// Where a caption card sits for a disc at x, y on the clock angle: beside the side discs, centered above the top disc
// and below the bottom one, where no link leaves the disc.
function captionBox(angle, x, y, radius, width, height) {
  const sine = Math.round(Math.sin((angle * Math.PI) / 180) * 1000);
  if (sine > 0) return box(x + radius + CARD.gap, y - height / 2, width, height);
  if (sine < 0) return box(x - radius - CARD.gap - width, y - height / 2, width, height);
  return box(x - width / 2, y < 0 ? y - radius - CARD.gap - height : y + radius + CARD.gap, width, height);
}

export function layoutSevenS(model, measureText, options, localize = englishLabels) {
  const { blocks } = model;
  const treatment = styleGeometry(options), style = styleText(options), shadow = cardShadowReach(options);
  const { padding } = treatment;
  const marked = blocks.some((block) => block.kind);
  const byId = Object.fromEntries(blocks.map((block) => [block.block, block]));
  const labelOf = (spec) => byId[spec.id].label ?? localize(spec.label);

  const core = BLOCKS[0], coreBlock = byId[core.id];
  const coreLabel = wrapLines(labelOf(core), { style: style.title, maxWidth: CORE.text * treatment.textScale, wordCap: CORE.wordCap * treatment.textScale, measureText });
  const coreText = wrapLines(coreBlock.description, { style: style.description, maxWidth: CORE.text, wordCap: CORE.wordCap, measureText });
  const coreContent = {
    width: Math.max(coreLabel.width, coreText.width, marked ? MARK : 0),
    height: (marked ? MARK + CORE.gap : 0) + coreLabel.height + CORE.gap + coreText.height,
  };
  const coreRadius = Math.ceil(Math.hypot(coreContent.width / 2, coreContent.height / 2)) + CORE.inset;

  const outer = BLOCKS.slice(1).map((spec) => ({
    spec,
    block: byId[spec.id],
    label: wrapLines(labelOf(spec), { style: style.title, maxWidth: NODE.text * treatment.textScale, wordCap: NODE.wordCap * treatment.textScale, measureText }),
    text: wrapLines(byId[spec.id].description, { style: style.description, maxWidth: CARD.text, wordCap: CARD.wordCap, measureText }),
  }));
  const radius = Math.max(NODE.minRadius, ...outer.map((node) => Math.ceil(Math.hypot(node.label.width / 2, node.label.height / 2)) + NODE.inset));
  const textWidth = Math.max(CARD.minText, ...outer.map((node) => node.text.width));
  const textHeight = Math.max(...outer.map((node) => node.text.height));
  const markWidth = marked ? MARK + CARD.markerGap : 0;
  const cardWidth = evenCeil(padding * 2 + markWidth + textWidth + shadow);
  const cardHeight = evenCeil(padding * 2 + Math.max(textHeight, marked ? MARK : 0) + shadow);

  const groups = Object.fromEntries(Object.entries(GROUP_FIELDS).map(([group, field]) => [group, measurePill(model[field], { measureText })]));

  const place = (ring) => {
    const nodes = outer.map((node) => {
      const [x, y] = pointOnCircle({ cx: 0, cy: 0, radius: ring, angle: node.spec.angle }).map(roundCoordinate);
      return { ...node, x, y, disc: box(x - radius, y - radius, radius * 2, radius * 2), card: captionBox(node.spec.angle, x, y, radius, cardWidth, cardHeight) };
    });
    const links = [
      ...nodes.map((node) => linkBetween({ x: 0, y: 0 }, node, coreRadius, radius)),
      ...nodes.flatMap((node, index) => [1, 2].map((step) => linkBetween(node, nodes[(index + step) % nodes.length], radius, radius))),
    ];
    // Each group heading sits in its panel's outer left corner: the hard one at the top, the soft one at the bottom.
    const bounds = unionBox(nodes.flatMap((node) => [node.disc, node.card]));
    const headings = {
      hard: box(bounds.left, bounds.top, groups.hard.width, groups.hard.height),
      soft: box(bounds.left, bounds.bottom - groups.soft.height, groups.soft.width, groups.soft.height),
    };
    return { nodes, links, bounds, headings };
  };
  const crossesCard = ({ nodes, links }) => nodes.some(({ card }) => links.some((link) => segmentBoxRange([link.x1, link.y1], [link.x2, link.y2], {
    x: card.left - RING.clearance, y: card.top - RING.clearance, width: card.right - card.left + RING.clearance * 2, height: card.bottom - card.top + RING.clearance * 2,
  })));
  const crowded = ({ nodes, headings }) => anyBoxesOverlap([...nodes.flatMap((node) => [node.card, node.disc]), headings.hard, headings.soft], RING.clearance);
  // The side discs and their cards sit at half the ring above and below the center, clear of the gap between the panels.
  const sideReach = Math.max(radius, cardHeight / 2) + ZONE.gap / 2 + padding;
  let ring = evenCeil(Math.max(coreRadius + radius + RING.spoke, 2 * (coreRadius + RING.clearance), radius * 2 + RING.clearance, sideReach * 2));
  let placement = place(ring);
  while (crowded(placement) || crossesCard(placement)) {
    ring += RING.step;
    placement = place(ring);
  }

  const { bounds } = placement;
  const keyEntries = marked ? ALIGNMENT_KIND_IDS.map((kind) => ({
    kind, label: wrapLines(model[ALIGNMENT_KINDS[kind].field], { style: TYPE_SCALE.small, maxWidth: KEY.maxText, measureText }),
  })) : [];
  const keyOffsets = keyEntries.reduce((offsets, entry) => [...offsets, offsets.at(-1) + MARK + KEY.labelGap + entry.label.width + KEY.entryGap], [0]);
  const keyWidth = marked ? keyOffsets.at(-1) - KEY.entryGap : 0;
  const keyHeight = marked ? Math.max(MARK, ...keyEntries.map((entry) => entry.label.height)) : 0;

  const width = evenCeil(Math.max(bounds.right - bounds.left, keyWidth + KEY.inset * 2 - padding * 2) + padding * 2);
  const cx = roundCoordinate(width / 2), cy = roundCoordinate(padding - bounds.top);
  const zones = {
    hard: { y: 0, height: roundCoordinate(cy - ZONE.gap / 2) },
    soft: { y: roundCoordinate(cy + ZONE.gap / 2), height: roundCoordinate(bounds.bottom + padding - ZONE.gap / 2) },
  };
  const keyStrip = marked ? { y: zones.soft.y + zones.soft.height + ZONE.gap, height: keyHeight + KEY.inset * 2 } : null;
  const height = evenCeil(keyStrip ? keyStrip.y + keyStrip.height : zones.soft.y + zones.soft.height);
  const at = (b) => shiftBox(b, cx, cy);

  return {
    width, height, cx, cy, radius, coreRadius, coreLabel, coreText, coreContent, coreBlock, marked, treatment,
    nodes: placement.nodes.map((node) => ({ ...node, x: node.x + cx, y: node.y + cy, card: at(node.card) })),
    links: placement.links.map((link) => ({ x1: link.x1 + cx, y1: link.y1 + cy, x2: link.x2 + cx, y2: link.y2 + cy })),
    cardWidth, cardHeight, markWidth, zones, groups,
    headings: { hard: at(placement.headings.hard), soft: at(placement.headings.soft) },
    key: keyStrip && {
      ...keyStrip,
      markY: keyStrip.y + KEY.inset + keyHeight / 2,
      entries: keyEntries.map((entry, index) => ({ ...entry, x: roundCoordinate(cx - keyWidth / 2 + keyOffsets[index]) })),
    },
  };
}

function AlignmentMark({ kind, x, y, backdrop }) {
  const spec = ALIGNMENT_KINDS[kind];
  return <Marker x={x} y={y} size="lg" kind="solid" color={STATUS_TONES[spec.tone]} icon={spec.icon} backdrop={backdrop} />;
}

function OuterNode({ node, layout, accent }) {
  const theme = useTheme();
  const { radius } = layout;
  const fill = node.spec.group === "hard" ? accentTint(accent, theme) : theme.colors.surface;
  return <g>
    <Surface x={node.x - radius} y={node.y - radius} width={radius * 2} height={radius * 2} radius="full" fill={fill} />
    <TextLines textLines={node.label} x={node.x} y={roundCoordinate(node.y - node.label.height / 2)} anchor="middle" textColor={theme.colors.strong} />
  </g>;
}

function CaptionCard({ node, layout }) {
  const { treatment, cardWidth, cardHeight, markWidth } = layout;
  const middle = node.card.top + (cardHeight - cardShadowReach(treatment.options)) / 2;
  const textX = node.card.left + treatment.padding + markWidth;
  return <StyleCard x={node.card.left} y={node.card.top} width={cardWidth} height={cardHeight} treatment={treatment}>
    {node.block.kind && <AlignmentMark kind={node.block.kind} x={node.card.left + treatment.padding + MARK / 2} y={roundCoordinate(middle)} />}
    <TextLines textLines={node.text} x={textX} y={roundCoordinate(middle - node.text.height / 2)} />
  </StyleCard>;
}

function CoreNode({ layout, accent }) {
  const { cx, cy, coreRadius, coreLabel, coreText, coreContent, coreBlock, marked } = layout;
  const ink = textOn(accent);
  const top = roundCoordinate(cy - coreContent.height / 2);
  const labelY = top + (marked ? MARK + CORE.gap : 0);
  return <g>
    <Surface x={cx - coreRadius} y={cy - coreRadius} width={coreRadius * 2} height={coreRadius * 2} radius="full" fill={accent} border={false} />
    {coreBlock.kind && <AlignmentMark kind={coreBlock.kind} x={cx} y={top + MARK / 2} backdrop={accent} />}
    <TextLines textLines={coreLabel} x={cx} y={labelY} anchor="middle" textColor={ink} />
    <TextLines textLines={coreText} x={cx} y={labelY + coreLabel.height + CORE.gap} anchor="middle" textColor={ink} />
  </g>;
}

function Panel({ y, height, width }) {
  const theme = useTheme();
  return <Surface x={0} y={y} width={width} height={height} fill={theme.colors.soft} border={false} finish="flat" />;
}

export function SevenSBody({ layout, options }) {
  const theme = useTheme();
  const accent = options.accent || theme.colors.accent;
  const { treatment, zones, groups, headings, key, width } = layout;
  return <g>
    <Panel {...zones.hard} width={width} />
    <Panel {...zones.soft} width={width} />
    {key && <Panel y={key.y} height={key.height} width={width} />}
    {layout.links.map((link, index) => <Connector key={index} {...link} lineWidth={treatment.lineWidth} dash={treatment.dash} />)}
    {layout.nodes.map((node) => <OuterNode key={node.spec.id} node={node} layout={layout} accent={accent} />)}
    <CoreNode layout={layout} accent={accent} />
    {layout.nodes.map((node) => <CaptionCard key={node.spec.id} node={node} layout={layout} />)}
    <Pill pill={groups.hard} x={headings.hard.left} y={headings.hard.top} color={accent} variant="tint" backdrop={theme.colors.soft} />
    <Pill pill={groups.soft} x={headings.soft.left} y={headings.soft.top} color={accent} variant="outline" backdrop={theme.colors.soft} />
    {key && key.entries.map((entry) => <g key={entry.kind}>
      <AlignmentMark kind={entry.kind} x={entry.x + MARK / 2} y={key.markY} backdrop={theme.colors.soft} />
      <TextLines textLines={entry.label} x={entry.x + MARK + KEY.labelGap} y={roundCoordinate(key.markY - entry.label.height / 2)} />
    </g>)}
  </g>;
}

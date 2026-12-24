import React from "react";
import {
  englishLabels,
  Connector,
  SolidShadow,
  StyleSolid,
  Surface,
  TYPE_SCALE,
  TextLines,
  accentShade,
  castShadow,
  contactShadow,
  cylinderFaces,
  diagonalFloorPoint,
  evenCeil,
  floorCirclePoint,
  isometricProjection,
  measureLines,
  mixHex,
  prismFaceFills,
  roundCoordinate,
  scopedId,
  styleGeometry,
  styleText,
  useTheme,
  wrapLines,
} from "svgdiagram-ai/kit";

// The floor is seen from a little higher than true isometric (depth page pixels per floor unit down the page against
// one across it), so every chord of a ring stays apart from its neighbours.
const VIEW = Object.freeze({ depth: 0.62 });
// A platform's half width is scale·√count pixels, so its top area is exactly proportional to its node count; it is
// height pixels thick, its node ring sits inset pixels inside its rim, and its footprint is sampled every footprintStep
// degrees for its shadows. Neighbouring slots keep gap pixels apart.
const PLATFORM = Object.freeze({ scale: 33, height: 16, inset: 17, gap: 30, footprintStep: 15, contactSpread: 0.025, tint: 0.8 });
// A node peg's half width and height in pixels, and its contact band on the platform top.
const PEG = Object.freeze({ halfWidth: 6.5, height: 13, contactSpread: 0.5 });
// Every link is one hairline on the platform top, mixed this far from the accent toward the top's fill.
const LINK = Object.freeze({ width: 1, fade: 0.45 });
// The name and counts under each platform: their gap below its front edge, the name's wrap width, the gap between the
// name and the counts and between a count and its label.
const TEXT = Object.freeze({ gap: 14, nameWidth: 150, rowGap: 4, labelGap: 6 });
// The rule note under the row: its gap below the tallest text block.
const NOTE = Object.freeze({ gap: 14, text: "Every pair linked: n nodes have n(n-1)/2 links · platform area to scale with nodes" });

const footprintOf = (center, radius, step) => Array.from({ length: 360 / step }, (_, index) => floorCirclePoint(center, radius, index * step));

// Nodes evenly round the ring, turned so the ring is mirror-symmetric across the page: an odd ring has a node at the
// back, an even one a pair straddling it.
function ringAngles(count) {
  const start = count % 2 ? 0 : 180 / count;
  return Array.from({ length: count }, (_, index) => start + (index * 360) / count);
}

function measureStats(group, labels, style, measureText) {
  const links = (group.count * (group.count - 1)) / 2;
  const numbers = [group.count, links].map((value) => measureLines([String(value)], { style: style.title, measureText }));
  const numberWidth = Math.max(...numbers.map((number) => number.width));
  const labelWidth = Math.max(...labels.map((label) => label.width));
  const rowHeight = Math.max(...numbers.map((number) => number.height), ...labels.map((label) => label.height));
  return { links, numbers, numberWidth, rowHeight, width: numberWidth + TEXT.labelGap + labelWidth, height: rowHeight * 2 };
}

export function layoutCompleteGraphPlatforms({ countLabel, edgeLabel, groups }, measureText, options, localize = englishLabels) {
  const geometry = styleGeometry(options), style = styleText(options);
  const labels = [countLabel, edgeLabel].map((label) => measureLines([label], { style: TYPE_SCALE.small, measureText }));
  const blocks = groups.map((group) => {
    const name = wrapLines(group.name, { style: TYPE_SCALE.bodyStrong, maxWidth: TEXT.nameWidth * geometry.textScale, wordCap: Infinity, measureText });
    const stats = measureStats(group, labels, style, measureText);
    return { name, stats, width: Math.max(name.width, stats.width), height: name.height + TEXT.rowGap + stats.height };
  });
  const halfWidths = groups.map((group) => PLATFORM.scale * Math.sqrt(group.count));
  const halfSlots = halfWidths.map((half, index) => Math.max(half, blocks[index].width / 2) + PLATFORM.gap / 2);
  const along = halfSlots.map((half, index) => 2 * halfSlots.slice(0, index).reduce((sum, slot) => sum + slot, 0) + half);
  const platforms = groups.map((group, index) => {
    const radius = halfWidths[index] / Math.SQRT2;
    const center = diagonalFloorPoint([along[index], -halfWidths[index]]);
    const ring = (halfWidths[index] - PLATFORM.inset) / Math.SQRT2;
    const nodes = ringAngles(group.count).map((angle) => floorCirclePoint(center, ring, angle));
    return { center, radius, nodes, footprint: footprintOf(center, radius, PLATFORM.footprintStep) };
  });
  const pegRadius = PEG.halfWidth / Math.SQRT2;
  const blockHeight = Math.max(...blocks.map((block) => block.height));
  const note = measureLines([localize(NOTE.text)], { style: TYPE_SCALE.small, measureText });

  const place = (project) => {
    const frontY = project([...diagonalFloorPoint([0, 0]), 0])[1];
    const textY = roundCoordinate(frontY + TEXT.gap);
    const placed = platforms.map((platform, index) => {
      const [u, v] = platform.center;
      const x = project([u, v, 0])[0];
      const pegs = platform.nodes
        .map(([pu, pv]) => ({ depth: pu + pv, footprint: footprintOf([pu, pv], pegRadius, PLATFORM.footprintStep), at: project([pu, pv, PLATFORM.height]) }))
        .sort((a, b) => a.depth - b.depth)
        .map((peg) => ({
          at: peg.at,
          shadows: { cast: castShadow(project, peg.footprint, PLATFORM.height, PEG.height), contact: contactShadow(project, peg.footprint, PLATFORM.height, PEG.contactSpread) },
        }));
      const ends = platform.nodes.map(([pu, pv]) => project([pu, pv, PLATFORM.height]));
      const links = ends.flatMap((start, from) => ends.slice(from + 1).map((end) => [start, end]));
      const block = blocks[index], stats = block.stats;
      const statsX = roundCoordinate(x - stats.width / 2);
      const statsY = roundCoordinate(textY + block.name.height + TEXT.rowGap);
      return {
        x,
        faces: cylinderFaces(project, [u, v, 0], platform.radius, PLATFORM.height),
        shadows: { cast: castShadow(project, platform.footprint, 0, PLATFORM.height), contact: contactShadow(project, platform.footprint, 0, PLATFORM.contactSpread * platform.radius) },
        links,
        pegs,
        name: { textLines: block.name, x, y: textY },
        rows: stats.numbers.map((number, row) => ({
          number: { textLines: number, x: roundCoordinate(statsX + stats.numberWidth), y: roundCoordinate(statsY + row * stats.rowHeight + (stats.rowHeight - number.height) / 2) },
          label: { textLines: labels[row], x: roundCoordinate(statsX + stats.numberWidth + TEXT.labelGap), y: roundCoordinate(statsY + row * stats.rowHeight + (stats.rowHeight - labels[row].height) / 2 + 1) },
        })),
        textBox: { left: x - block.width / 2, right: x + block.width / 2 },
      };
    });
    const left = Math.min(...placed.map((platform) => Math.min(platform.textBox.left, ...platform.faces.top.map(([px]) => px))));
    const right = Math.max(...placed.map((platform) => Math.max(platform.textBox.right, ...platform.faces.top.map(([px]) => px))));
    return {
      platforms: placed,
      note: { textLines: note, x: roundCoordinate((left + right) / 2), y: roundCoordinate(textY + blockHeight + NOTE.gap) },
      textBottom: textY + blockHeight,
    };
  };

  const unit = { unitX: 1, unitY: VIEW.depth, unitZ: 1 };
  const pegFaces = cylinderFaces(isometricProjection({ x: 0, y: 0, ...unit }), [0, 0, 0], pegRadius, PEG.height);
  const draft = place(isometricProjection({ x: 0, y: 0, ...unit }));
  const points = [
    ...draft.platforms.flatMap((platform) => [
      ...platform.faces.top, ...platform.faces.sides.flatMap((side) => side.points), ...platform.shadows.cast,
      ...platform.pegs.flatMap((peg) => [...pegFaces.top.map(([px, py]) => [px + peg.at[0], py + peg.at[1]]), ...peg.shadows.cast]),
      [platform.textBox.left, draft.textBottom], [platform.textBox.right, draft.textBottom],
    ]),
    [draft.note.x - note.width / 2, draft.note.y + note.height], [draft.note.x + note.width / 2, draft.note.y],
  ];
  const minX = Math.min(...points.map(([x]) => x)), minY = Math.min(...points.map(([, y]) => y));
  const maxX = Math.max(...points.map(([x]) => x)), maxY = Math.max(...points.map(([, y]) => y));
  const pad = geometry.padding;
  return {
    width: evenCeil(maxX - minX + pad * 2),
    height: evenCeil(maxY - minY + pad * 2),
    pegFaces,
    ...place(isometricProjection({ x: roundCoordinate(pad - minX), y: roundCoordinate(pad - minY), ...unit })),
  };
}

export function CompleteGraphPlatformsBody({ layout, options }) {
  const theme = useTheme();
  const accent = options.accent ?? theme.colors.accent;
  const platformColor = mixHex(accent, theme.colors.surface, PLATFORM.tint);
  const linkColor = mixHex(accent, prismFaceFills(platformColor, theme).top, LINK.fade);
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const pegId = scopedId("complete-graph-peg", [accent, PEG.halfWidth, PEG.height, VIEW.depth]);
  return <g>
    <defs><g id={pegId}><StyleSolid faces={layout.pegFaces} color={accent} treatment={paint} /></g></defs>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={theme.colors.soft} border={false} finish="flat" />
    {layout.platforms.map((platform, index) => <SolidShadow key={index} kind="cast" points={platform.shadows.cast} />)}
    {layout.platforms.map((platform, index) => <SolidShadow key={index} kind="contact" points={platform.shadows.contact} />)}
    {layout.platforms.map((platform, index) => <g key={index}>
      <StyleSolid faces={platform.faces} color={platformColor} treatment={paint} />
      {platform.links.map(([[x1, y1], [x2, y2]], link) => <Connector key={link} x1={x1} y1={y1} x2={x2} y2={y2} lineWidth={LINK.width} color={linkColor} cap="round" />)}
      {platform.pegs.map((peg, pegIndex) => <SolidShadow key={pegIndex} kind="cast" points={peg.shadows.cast} />)}
      {platform.pegs.map((peg, pegIndex) => <SolidShadow key={pegIndex} kind="contact" points={peg.shadows.contact} />)}
      {platform.pegs.map((peg, pegIndex) => <use key={pegIndex} href={`#${pegId}`} x={peg.at[0]} y={peg.at[1]} />)}
      <TextLines {...platform.name} anchor="middle" textColor={theme.colors.strong} />
      {platform.rows.map((row, rowIndex) => <g key={rowIndex}>
        <TextLines {...row.number} anchor="end" textColor={rowIndex ? accentShade(accent, theme) : theme.colors.strong} />
        <TextLines {...row.label} textColor={theme.colors.muted} />
      </g>)}
    </g>)}
    <TextLines {...layout.note} anchor="middle" textColor={theme.colors.muted} />
  </g>;
}

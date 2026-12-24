import React from "react";
import { englishLabels, BADGE_SIZES, Badge, Connector, Marker, StyleCard, Surface, TextLines, TitleBlock, TYPE_SCALE, cardShadowReach, evenCeil, itemColors, markerExtent, measureBadgeLabel, styleGeometry, styleText, useTheme, wrapEyebrow, wrapLines, wrapTitleBlock } from "svgdiagram-ai/kit";

// One exact anchor belongs to every binary membership region; uniform circles and points encode classification only.
const CIRCLES = Object.freeze({ radius: 115, centers: [[140, 134], [300, 134], [220, 260]], width: 440, nameWidth: 164, nameWordCap: 240, captionWidth: 154, legendInner: 202, wordCap: 320, keySize: "sm", keyGap: 10, marker: "sm", captionGap: 12, nameGap: 14, nameCircleGap: 4, fillOpacity: 0.09, edge: 1.5 });
const MEMBERSHIP_ANCHORS = Object.freeze({ "000": [34, 337], "100": [92, 128], "010": [348, 128], "001": [220, 321], "110": [220, 82], "101": [140, 236], "011": [300, 236], "111": [220, 179] });

export function circleMembership(point, centers = CIRCLES.centers, radius = CIRCLES.radius) {
  return centers.map(([cx, cy]) => Math.hypot(point[0] - cx, point[1] - cy) < radius);
}

export function layoutSetMembership({ itemLabel, sets, nodes }, measureText, options, localize = englishLabels) {
  const treatment = styleGeometry(options), style = styleText(options), shadow = cardShadowReach(options);
  const { padding, gap, textScale } = treatment;
  const extent = markerExtent(CIRCLES.marker);
  const keySize = BADGE_SIZES[CIRCLES.keySize].badgeSize;
  const setNames = sets.map(set => wrapLines(set.name, { maxWidth: CIRCLES.nameWidth * textScale, wordCap: CIRCLES.nameWordCap * textScale, measureText, style: style.title }));
  const memberships = new Map();
  nodes.forEach(node => {
    const signature = sets.map(set => node.sets.includes(set.id) ? "1" : "0").join("");
    if (!memberships.has(signature)) memberships.set(signature, []);
    memberships.get(signature).push(node.id);
  });
  const marks = [...memberships].map(([signature, keys]) => {
    const caption = wrapLines(keys.join(" · "), { maxWidth: CIRCLES.captionWidth, wordCap: 200, measureText, style: TYPE_SCALE.smallStrong });
    const [anchorX, y] = MEMBERSHIP_ANCHORS[signature];
    const x = signature === "000" ? Math.max(anchorX, caption.width / 2) : anchorX;
    CIRCLES.centers.forEach(([cx, cy], index) => {
      const distance = Math.hypot(x - cx, y - cy);
      if (signature[index] === "1" ? distance + extent >= CIRCLES.radius : distance - extent <= CIRCLES.radius) throw new RangeError(`Membership ${signature} has no clear marker inside its supplied circle region`);
    });
    return { signature, keys, x, y, caption };
  });
  const entries = nodes.map(node => ({ ...node, key: measureBadgeLabel(node.id, { size: CIRCLES.keySize, measureText }), block: wrapTitleBlock(node, { maxWidth: CIRCLES.legendInner * textScale, wordCap: CIRCLES.wordCap * textScale, measureText, style: { title: TYPE_SCALE.bodyStrong, description: TYPE_SCALE.small, gap: 4 } }) }));
  const heading = wrapEyebrow(itemLabel, { maxWidth: CIRCLES.legendInner * textScale, measureText });
  const outside = wrapLines(localize("Outside all three"), { maxWidth: 130, wordCap: 200, measureText, style: TYPE_SCALE.small });
  const note = wrapLines(localize("Supplied membership only · areas are schematic"), { maxWidth: CIRCLES.width, wordCap: CIRCLES.width, measureText, style: TYPE_SCALE.small });

  const topNameHeight = Math.max(setNames[0].height, setNames[1].height);
  const nameSpacing = Math.max(CIRCLES.centers[1][0] - CIRCLES.centers[0][0], (setNames[0].width + setNames[1].width) / 2 + CIRCLES.nameGap);
  const nameCenter = (CIRCLES.centers[0][0] + CIRCLES.centers[1][0]) / 2;
  const topNameXs = [nameCenter - nameSpacing / 2, nameCenter + nameSpacing / 2];
  const contentLeft = Math.min(0, topNameXs[0] - setNames[0].width / 2, CIRCLES.centers[2][0] - setNames[2].width / 2);
  const contentRight = Math.max(CIRCLES.width, topNameXs[1] + setNames[1].width / 2, CIRCLES.centers[2][0] + setNames[2].width / 2, note.width);
  const plotX = padding - contentLeft;
  const topCircle = Math.min(...CIRCLES.centers.map(([, y]) => y - CIRCLES.radius));
  const plotY = padding + topNameHeight + CIRCLES.nameCircleGap - topCircle;
  const bottomNameY = plotY + Math.max(...CIRCLES.centers.map(([, y]) => y + CIRCLES.radius)) + CIRCLES.captionGap;
  const noteY = bottomNameY + setNames[2].height + gap;
  const panelWidth = evenCeil(contentRight - contentLeft + padding * 2);
  const panelHeight = evenCeil(noteY + note.height + padding);
  const namePositions = [...topNameXs.map(x => ({ x: x + plotX, y: padding })), { x: CIRCLES.centers[2][0] + plotX, y: bottomNameY }];

  const legendX = panelWidth + gap;
  const legendInner = evenCeil(Math.max(CIRCLES.legendInner * textScale, heading.width, ...entries.map(entry => entry.block.width + keySize + CIRCLES.keyGap)));
  let cursor = padding + heading.height + gap;
  entries.forEach(entry => { entry.y = cursor; entry.height = Math.max(entry.block.height, keySize); cursor += entry.height + gap; });
  const legendWidth = legendInner + padding * 2 + shadow;
  const legendHeight = Math.max(cursor - gap + padding + shadow, panelHeight);
  return {
    width: legendX + legendWidth, height: Math.max(panelHeight, legendHeight), treatment, keySize,
    panelWidth, panelHeight, plotX, plotY, namePositions, marks, setNames, entries, heading, outside, note, noteX: padding, noteY,
    legendX, legendWidth, legendHeight, centers: CIRCLES.centers.map(([x, y]) => [x + plotX, y + plotY]),
  };
}

export function SetMembershipBody({ layout, options }) {
  const theme = useTheme(), accent = options.accent || theme.colors.accent;
  const outlines = itemColors(3, { ...options, accent: theme.colors.line, palette: options.palette || theme.colors.palette });
  const { treatment, keySize } = layout, { padding } = treatment;
  const icon = { shape: treatment.iconShape, radius: treatment.iconRadius, shell: treatment.shell };
  return <g>
    <Surface x={0} y={0} width={layout.panelWidth} height={layout.panelHeight} fill={theme.colors.soft} border={false} finish="flat" />
    {layout.centers.map(([cx, cy], index) => <g key={index}>
      <g opacity={CIRCLES.fillOpacity}><Surface x={cx - CIRCLES.radius} y={cy - CIRCLES.radius} width={CIRCLES.radius * 2} height={CIRCLES.radius * 2} radius="full" fill={accent} border={false} finish="flat" /></g>
      <circle cx={cx} cy={cy} r={CIRCLES.radius} fill="none" stroke={outlines[index]} strokeWidth={CIRCLES.edge} />
    </g>)}
    {layout.setNames.map((name, index) => <TextLines key={index} textLines={name} x={layout.namePositions[index].x} y={layout.namePositions[index].y} anchor="middle" textColor={theme.colors.strong} />)}
    {layout.marks.map(mark => <g key={mark.signature} data-membership={mark.signature} data-item-keys={mark.keys.join(",")}>
      <Marker x={mark.x + layout.plotX} y={mark.y + layout.plotY} size={CIRCLES.marker} color={accent} />
      <Connector x1={mark.x + layout.plotX} y1={mark.y + layout.plotY + markerExtent(CIRCLES.marker)} x2={mark.x + layout.plotX} y2={mark.y + layout.plotY + CIRCLES.captionGap} lineWidth={1} />
      <TextLines textLines={mark.caption} x={mark.x + layout.plotX} y={mark.y + layout.plotY + CIRCLES.captionGap} anchor="middle" textColor={theme.colors.strong} />
      {mark.signature === "000" && <TextLines textLines={layout.outside} x={layout.plotX} y={mark.y + layout.plotY + CIRCLES.captionGap + mark.caption.height + 5} textColor={theme.colors.muted} />}
    </g>)}
    <TextLines textLines={layout.note} x={layout.noteX} y={layout.noteY} textColor={theme.colors.muted} />
    <StyleCard x={layout.legendX} y={0} width={layout.legendWidth} height={layout.legendHeight} color={accent} treatment={treatment}>
      <TextLines textLines={layout.heading} x={layout.legendX + padding} y={padding} />
      {layout.entries.map(entry => <g key={entry.id} data-item-key={entry.id}>
        <Badge label={entry.key} size={CIRCLES.keySize} {...icon} x={layout.legendX + padding} y={entry.y} color={accent} />
        <TitleBlock titleBlock={entry.block} x={layout.legendX + padding + keySize + CIRCLES.keyGap} y={entry.y} />
      </g>)}
    </StyleCard>
  </g>;
}

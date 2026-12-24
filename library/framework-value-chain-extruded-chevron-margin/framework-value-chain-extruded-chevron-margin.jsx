import React from "react";
import {
  englishLabels,
  Connector, StyleSolid, TYPE_SCALE, TextLines, accentShade, amountFormatter, evenCeil, extrusionFaces, mixHex, roundCoordinate, seriesColors,
  measureLines, spreadLabels, styleGeometry, styleText, sumAmounts, useTheme, wrapEyebrow, wrapLines,
} from "svgdiagram-ai/kit";

// The front plane holds u (right) and w (up); every solid is depth deep, receding shearX right and shearY up per unit.
const VIEW = Object.freeze({ depth: 64, shearX: 0.55, shearY: 0.42 });
// The primary row is height tall and rowLength long in total; each chevron's point and notch reach notch, seam apart.
const CHEVRON = Object.freeze({ height: 104, notch: 22, seam: 5 });
const ROW_LENGTH = 520;
// Plates stand gap above the row and above each other.
const PLATE = Object.freeze({ gap: 6 });
// The margin wedge stands gap right of the body; its label sits inset inside the front face, or outside past the tip.
const WEDGE = Object.freeze({ gap: 8, inset: 14, outside: 14 });
// The support labels sit in a lane gap left of the plates, titles wrapped at title, shareGap before their share;
// labels stay spread apart.
const LANE = Object.freeze({ gap: 30, title: 170, shareGap: 8, spread: 4, eyebrowGap: 8, leaderInset: 4 });
// Primary labels hang drop below the row, wrapped at width, at least spread apart; the scale note sits noteGap below.
const BELOW = Object.freeze({ drop: 18, width: 112, spread: 10, shareGap: 2, leaderInset: 4, noteGap: 14 });
const PASTEL = 0.06;
const SPREAD_LIMIT = -1e6;

const DEFAULT_HEADINGS = Object.freeze({ primaryLabel: "Primary activities", supportLabel: "Support activities", marginLabel: "Margin", note: "Front-face areas drawn to scale" });

const pageAt = (origin) => (u, w, d) => [roundCoordinate(origin.x + u + d * VIEW.shearX), roundCoordinate(origin.y - w - d * VIEW.shearY)];

const area = (points) => Math.abs(points.reduce((sum, [x, y], index) => {
  const [nextX, nextY] = points[(index + 1) % points.length];
  return sum + x * nextY - nextX * y;
}, 0)) / 2;

// A front-plane polygon extruded back into depth. extrusionFaces raises it toward the viewer, so its cap is the front
// face (the base color); the most upward wall takes the lit top and the rest shade by the side they face.
function frontSolid(page, ring) {
  const faces = extrusionFaces(([u, w, rise]) => page(u, w, VIEW.depth - rise), [ring], 0, VIEW.depth);
  const upward = faces.sides.filter((side) => side.facing === "left");
  const pool = upward.length ? upward : faces.sides;
  const meanY = (side) => side.points.reduce((sum, [, y]) => sum + y, 0) / side.points.length;
  const top = upward.length
    ? upward.reduce((largest, side) => (area(side.points) > area(largest.points) ? side : largest))
    : pool.reduce((highest, side) => (meanY(side) < meanY(highest) ? side : highest));
  return { top: top.points, sides: [{ facing: "left", points: faces.top }, ...faces.sides.filter((side) => side !== top)] };
}

const extentOf = (points) => ({
  minX: Math.min(...points.map(([x]) => x)), maxX: Math.max(...points.map(([x]) => x)),
  minY: Math.min(...points.map(([, y]) => y)), maxY: Math.max(...points.map(([, y]) => y)),
});

// Front-plane geometry: every front face's area is k px² per percentage point.
function chainGeometry({ primaryActivities, supportActivities, marginPercent }) {
  const height = CHEVRON.height, notch = CHEVRON.notch;
  const k = (ROW_LENGTH * height) / sumAmounts(primaryActivities.map((activity) => activity.sharePercent));
  let start = 0;
  const chevrons = primaryActivities.map((activity, index) => {
    const length = (k * activity.sharePercent) / height, from = start;
    start += length + CHEVRON.seam;
    return {
      index, from, length, center: from + (notch + length) / 2,
      ring: [[from, 0], [from + length, 0], [from + length + notch, height / 2], [from + length, height], [from, height], [from + notch, height / 2]],
    };
  });
  const end = chevrons.at(-1).from + chevrons.at(-1).length + notch;
  let floor = height + PLATE.gap;
  const plates = [...supportActivities].map((activity, index) => ({ activity, index })).reverse().map(({ activity, index }) => {
    const thickness = (k * activity.sharePercent) / end, bottom = floor;
    floor += thickness + PLATE.gap;
    return { index, bottom, thickness, center: bottom + thickness / 2, ring: [[0, bottom], [end, bottom], [end, bottom + thickness], [0, bottom + thickness]] };
  }).reverse();
  const total = floor - PLATE.gap, back = end + WEDGE.gap, reach = (2 * k * marginPercent) / total;
  return { chevrons, plates, end, total, wedge: { back, reach, ring: [[back, 0], [back + reach, total / 2], [back, total]] } };
}

export function layoutValueChain(parameters, measureText, options, localize = englishLabels) {
  const { primaryActivities, supportActivities, marginPercent } = parameters;
  const { padding } = styleGeometry(options), style = styleText(options);
  const headings = Object.fromEntries(["primaryLabel", "supportLabel", "marginLabel"].map((key) => [key, parameters[key] ?? localize(DEFAULT_HEADINGS[key])]));
  const format = amountFormatter([...primaryActivities, ...supportActivities].map((activity) => activity.sharePercent).concat(marginPercent), { suffix: "%" }, localize.language);
  const share = (value, shareStyle) => measureLines([format(value)], { style: shareStyle, measureText });

  const supportTexts = supportActivities.map((activity) => ({
    title: wrapLines(activity.title, { style: TYPE_SCALE.body, maxWidth: LANE.title, wordCap: Infinity, measureText }), share: share(activity.sharePercent, TYPE_SCALE.bodyStrong),
  }));
  const shareColumn = Math.max(...supportTexts.map((text) => text.share.width));
  const eyebrows = { primary: wrapEyebrow(headings.primaryLabel, { maxWidth: LANE.title, wordCap: Infinity, measureText }), support: wrapEyebrow(headings.supportLabel, { maxWidth: LANE.title, wordCap: Infinity, measureText }) };
  const laneWidth = Math.ceil(Math.max(eyebrows.primary.width, eyebrows.support.width, ...supportTexts.map((text) => text.title.width + LANE.shareGap + shareColumn)));
  const primaryTexts = primaryActivities.map((activity) => {
    const shareText = share(activity.sharePercent, style.title), title = wrapLines(activity.title, { style: TYPE_SCALE.small, maxWidth: BELOW.width, wordCap: Infinity, measureText });
    return { share: shareText, title, width: Math.ceil(Math.max(shareText.width, title.width)), height: shareText.height + BELOW.shareGap + title.height };
  });
  const marginText = { eyebrow: wrapEyebrow(headings.marginLabel, { maxWidth: LANE.title, wordCap: Infinity, measureText }), share: share(marginPercent, style.title) };
  marginText.width = Math.ceil(Math.max(marginText.eyebrow.width, marginText.share.width));
  marginText.height = marginText.eyebrow.height + BELOW.shareGap + marginText.share.height;
  const note = wrapLines(localize(DEFAULT_HEADINGS.note), { style: TYPE_SCALE.small, maxWidth: LANE.title, wordCap: Infinity, measureText });

  const geometry = chainGeometry(parameters);
  const { wedge } = geometry;
  const fitsInside = marginText.height / 2 + WEDGE.inset / 2 <= (geometry.total / 2) * (1 - (WEDGE.inset + marginText.width) / wedge.reach);

  const build = (origin) => {
    const page = pageAt(origin);
    const chevrons = geometry.chevrons.map((chevron) => ({ index: chevron.index, faces: frontSolid(page, chevron.ring) }));
    const plates = geometry.plates.map((plate) => ({ index: plate.index, faces: frontSolid(page, plate.ring) }));
    const margin = frontSolid(page, wedge.ring);

    const laneRight = origin.x - LANE.gap;
    const [, rowMiddle] = page(0, CHEVRON.height / 2, 0);
    const primaryEyebrowY = roundCoordinate(rowMiddle - eyebrows.primary.height / 2);
    const supportTops = spreadLabels(geometry.plates.map((plate) => ({ center: page(0, plate.center, 0)[1], height: supportTexts[plate.index].title.height })), {
      top: SPREAD_LIMIT, bottom: primaryEyebrowY - LANE.spread * 2, gap: LANE.spread,
    });
    const supportLabels = geometry.plates.map((plate, order) => {
      const text = supportTexts[plate.index], top = supportTops[order], middle = top + text.title.height / 2;
      return {
        index: plate.index, text, top: roundCoordinate(top), shareX: roundCoordinate(laneRight), titleX: roundCoordinate(laneRight - shareColumn - LANE.shareGap),
        shareY: roundCoordinate(middle - text.share.height / 2),
        leader: { from: [roundCoordinate(laneRight + LANE.leaderInset), roundCoordinate(middle)], to: [roundCoordinate(origin.x - LANE.leaderInset), page(0, plate.center, 0)[1]] },
      };
    });
    const supportEyebrowY = roundCoordinate(Math.min(...supportLabels.map((label) => label.top)) - LANE.eyebrowGap - eyebrows.support.height);

    const labelTop = origin.y + BELOW.drop, wedgeBack = page(wedge.back, 0, 0)[0];
    const lefts = spreadLabels(geometry.chevrons.map((chevron) => ({ center: page(chevron.center, 0, 0)[0], height: primaryTexts[chevron.index].width })), {
      top: padding, bottom: wedgeBack - BELOW.spread, gap: BELOW.spread,
    });
    const primaryLabels = geometry.chevrons.map((chevron, order) => {
      const text = primaryTexts[chevron.index], x = lefts[order] + text.width / 2;
      return {
        index: chevron.index, text, x: roundCoordinate(x), y: roundCoordinate(labelTop),
        leader: { from: [page(chevron.center, 0, 0)[0], roundCoordinate(origin.y + BELOW.leaderInset)], to: [roundCoordinate(x), roundCoordinate(labelTop - BELOW.leaderInset)] },
      };
    });
    const labelsBottom = labelTop + Math.max(...primaryTexts.map((text) => text.height));
    const noteLabel = { x: roundCoordinate(wedgeBack), y: roundCoordinate(labelTop) };

    const [tipX, tipY] = page(wedge.back + wedge.reach, geometry.total / 2, 0);
    const marginLabel = fitsInside
      ? { inside: true, x: roundCoordinate(wedgeBack + WEDGE.inset), y: roundCoordinate(tipY - marginText.height / 2) }
      : { inside: false, x: roundCoordinate(tipX + VIEW.depth * VIEW.shearX + WEDGE.outside), y: roundCoordinate(tipY - marginText.height / 2) };

    const solidPoints = [...chevrons, ...plates].flatMap((solid) => [solid.faces.top, ...solid.faces.sides.map((side) => side.points)].flat())
      .concat([margin.top, ...margin.sides.map((side) => side.points)].flat());
    const boxes = [
      [padding, Math.min(supportEyebrowY, ...supportLabels.map((label) => label.top))],
      [laneRight, labelsBottom],
      ...primaryLabels.flatMap((label) => [[label.x - label.text.width / 2, label.y], [label.x + label.text.width / 2, label.y + label.text.height]]),
      [noteLabel.x + note.width, noteLabel.y + note.height],
      ...(marginLabel.inside ? [] : [[marginLabel.x + marginText.width, marginLabel.y], [marginLabel.x, marginLabel.y + marginText.height]]),
    ];
    return {
      extent: extentOf([...solidPoints, ...boxes]), chevrons, plates, margin, supportLabels, primaryLabels, noteLabel, marginLabel,
      primaryEyebrow: { x: roundCoordinate(laneRight), y: primaryEyebrowY }, supportEyebrow: { x: roundCoordinate(laneRight), y: supportEyebrowY },
    };
  };

  const draft = build({ x: padding + laneWidth + LANE.gap, y: 0 });
  const placed = build({ x: padding + laneWidth + LANE.gap, y: padding - draft.extent.minY });
  return {
    width: evenCeil(placed.extent.maxX + padding), height: evenCeil(placed.extent.maxY + padding),
    ...placed, eyebrows, note, marginText,
  };
}

function MarginFaceText({ marginText, x, y }) {
  const theme = useTheme();
  return <g>
    <TextLines textLines={marginText.eyebrow} x={x} y={y} textColor={theme.colors.muted} />
    <TextLines textLines={marginText.share} x={x} y={y + marginText.eyebrow.height + BELOW.shareGap} textColor={theme.colors.strong} />
  </g>;
}

export function ValueChainBody({ layout, options }) {
  const theme = useTheme();
  const [primaryTone, supportTone, marginTone] = seriesColors(3, { palette: options.palette || theme.colors.palette, theme });
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const solidColor = (tone) => mixHex(tone, theme.colors.surface, PASTEL);
  const { marginLabel, marginText } = layout;
  const marginTextAt = <MarginFaceText marginText={marginText} x={marginLabel.x} y={marginLabel.y} />;
  return <g>
    {layout.chevrons.map((chevron) => <StyleSolid key={`p${chevron.index}`} faces={chevron.faces} color={solidColor(primaryTone)} treatment={paint} />)}
    {[...layout.plates].reverse().map((plate) => <StyleSolid key={`s${plate.index}`} faces={plate.faces} color={solidColor(supportTone)} treatment={paint} />)}
    <StyleSolid faces={layout.margin} color={solidColor(marginTone)} treatment={paint} labels={marginLabel.inside ? { left: marginTextAt } : {}} />
    {!marginLabel.inside && marginTextAt}

    {[...layout.supportLabels, ...layout.primaryLabels].map((label, index) => (
      <Connector key={`l${index}`} x1={label.leader.from[0]} y1={label.leader.from[1]} x2={label.leader.to[0]} y2={label.leader.to[1]} color={theme.colors.muted} lineWidth={1} />
    ))}
    <TextLines textLines={layout.eyebrows.support} x={layout.supportEyebrow.x} y={layout.supportEyebrow.y} anchor="end" textColor={accentShade(supportTone, theme)} />
    <TextLines textLines={layout.eyebrows.primary} x={layout.primaryEyebrow.x} y={layout.primaryEyebrow.y} anchor="end" textColor={accentShade(primaryTone, theme)} />
    {layout.supportLabels.map((label) => <g key={`st${label.index}`}>
      <TextLines textLines={label.text.title} x={label.titleX} y={label.top} anchor="end" textColor={theme.colors.body} />
      <TextLines textLines={label.text.share} x={label.shareX} y={label.shareY} anchor="end" textColor={accentShade(supportTone, theme)} />
    </g>)}
    {layout.primaryLabels.map((label) => <g key={`pt${label.index}`}>
      <TextLines textLines={label.text.share} x={label.x} y={label.y} anchor="middle" textColor={accentShade(primaryTone, theme)} />
      <TextLines textLines={label.text.title} x={label.x} y={label.y + label.text.share.height + BELOW.shareGap} anchor="middle" textColor={theme.colors.body} />
    </g>)}
    <TextLines textLines={layout.note} x={layout.noteLabel.x} y={layout.noteLabel.y} textColor={theme.colors.muted} />
  </g>;
}

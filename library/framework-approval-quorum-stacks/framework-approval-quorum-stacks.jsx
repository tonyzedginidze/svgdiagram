import React from "react";
import {
  englishLabels,
  Connector, StyleSolid, TextLines, TitleBlock, TYPE_SCALE, amountFormatter, boxFaces, evenCeil,
  mixHex, prismFaceFills, roundCoordinate, scopedId, seriesColors, styleGeometry, styleText, textOn, useTheme, wrapLines, wrapTitleBlock,
} from "svgdiagram-ai/kit";

const FRAME = Object.freeze({ height: 144, width: 52, depth: 31, pitch: 111, base: 6, inset: 18, keyGap: 22 });

function minimalCoalitions(members, threshold) {
  return Array.from({ length: 2 ** members.length - 1 }, (_, i) => i + 1)
    .map((mask) => members.filter((_, i) => mask & (1 << i)))
    .map((group) => ({ group, total: group.reduce((sum, { voteWeight }) => sum + voteWeight, 0) }))
    .filter(({ group, total }) => total >= threshold && group.every(({ voteWeight }) => total - voteWeight < threshold))
    .sort((a, b) => a.group.length - b.group.length || a.total - b.total);
}

export function layoutApprovalQuorum({ threshold, members }, measureText, options, localize = englishLabels) {
  const format = amountFormatter([threshold, ...members.map(({ voteWeight }) => voteWeight)], undefined, localize.language);
  const fit = (text, style = TYPE_SCALE.small, maxWidth = 155) => wrapLines(text, { style, measureText, maxWidth, wordCap: maxWidth + 28 });
  const entries = members.map((member, i) => ({ ...member, index: i, code: String.fromCharCode(65 + i) }));
  const coalitions = minimalCoalitions(entries, threshold);
  const summary = wrapTitleBlock({
    eyebrow: localize("Minimal approval combinations"),
    title: localize(coalitions.length === 1 ? "{0} combination" : "{0} combinations", [format(coalitions.length)]),
    description: localize(threshold === 1 ? "Approval threshold · {0} vote" : "Approval threshold · {0} votes", [format(threshold)]),
  }, { measureText, style: styleText(options), maxWidth: 221, wordCap: 270 });
  const key = entries.map(({ code, label, voteWeight }) => fit(code + "  " + label + " · " + format(voteWeight), TYPE_SCALE.smallStrong));
  const texts = coalitions.map(({ group, total }) => ({
    key: fit(group.map(({ code }) => code).join(" + "), TYPE_SCALE.bodyStrong),
    total: fit(localize(total === 1 ? "{0} vote" : "{0} votes", [format(total)]), TYPE_SCALE.small),
  }));
  const pitch = evenCeil(Math.max(FRAME.pitch, ...texts.flatMap(({ key, total }) => [key.width, total.width]).map((width) => width + 17)));
  const totalHeight = Math.max(...coalitions.map(({ total }) => total));
  const thresholdTag = fit(localize("Approval threshold"), TYPE_SCALE.smallStrong);
  const left = FRAME.depth + FRAME.inset + 11;
  const keyHeight = Math.max(...key.map(({ height }) => height));
  const originY = summary.height + 10 + keyHeight + 18 + FRAME.depth * 0.41 + FRAME.height;
  const span = coalitions.length * pitch;
  const height = (votes) => FRAME.height * votes / totalHeight;
  const project = ([u, v, z]) => [roundCoordinate(left + u - v), roundCoordinate(originY - z - (FRAME.depth - v) * 0.41)];
  const deck = boxFaces(project, [0, 0, -FRAME.base], [span, FRAME.depth, FRAME.base]);
  const blocks = coalitions.map(({ group }, i) => {
    const center = pitch * (i + 0.5);
    let used = 0;
    const faces = group.map(({ code, voteWeight, index }) => {
      const at = height(used);
      used += voteWeight;
      const blockHeight = height(voteWeight);
      const [cx, py] = project([center, FRAME.depth, at + blockHeight / 2]);
      const text = fit(code, TYPE_SCALE.smallStrong);
      return {
        index, faces: boxFaces(project, [center - FRAME.width / 2, 0, at], [FRAME.width, FRAME.depth, blockHeight]),
        cx, py, text: blockHeight > text.height + 4 ? text : null,
      };
    });
    return { x: project([center, FRAME.depth, 0])[0], ...texts[i], faces };
  });
  const keyWidth = key.reduce((sum, text) => sum + text.width + FRAME.keyGap + 15, 0);
  const ends = project([span, FRAME.depth, 0])[0];
  const caption = fit(localize("Each stack loses eligibility if any member is removed"), TYPE_SCALE.small, 390);
  const width = evenCeil(Math.max(ends + thresholdTag.width + 21, FRAME.inset + keyWidth, caption.width + FRAME.inset * 2));
  const footerY = originY + Math.max(...texts.map(({ key, total }) => key.height + total.height)) + 33;
  const thresholdY = project([0, FRAME.depth, height(threshold)])[1];
  return { summary, key, deck, blocks, originY, left, width, footerY, caption, ends, thresholdTag, thresholdY,
    height: evenCeil(footerY + caption.height + 6) };
}

export function ApprovalQuorumBody({ layout }) {
  const theme = useTheme();
  const { colors } = theme;
  const { summary, key, deck, blocks, originY, left, footerY, caption, ends, thresholdTag, thresholdY } = layout;
  const tones = seriesColors(key.length, { palette: colors.palette, theme });
  const fills = tones.map((color) => mixHex(color, colors.surface, 0.29));
  const style = styleGeometry({ ...theme.options, cardFill: "solid", borderWeight: "none", shadow: "none" });
  const guideStart = left - FRAME.depth;
  const guideEnd = ends + 6;
  const guideGaps = blocks.flatMap(({ faces }) => faces
    .filter(({ py, text }) => text && Math.abs(thresholdY - py) <= text.height / 2 + 1)
    .map(({ cx, text }) => ({ x: cx - text.width / 2 - 2, width: text.width + 4 })));
  const guideMask = scopedId("quorum-guide", [guideStart, guideEnd, thresholdY, ...guideGaps.flatMap(({ x, width }) => [x, width])]);
  const thresholdGuide = <Connector x1={guideStart} x2={guideEnd} y1={thresholdY} y2={thresholdY} dash="dotted" color={colors.strong} lineWidth={1} />;
  let keyX = FRAME.inset;
  return <g>
    <TitleBlock titleBlock={summary} x={FRAME.inset} y={0} />
    {key.map((text, i) => {
      const x = keyX;
      keyX += text.width + FRAME.keyGap + 15;
      const y = summary.height + 10;
      return <g key={i}>
        <rect x={x} y={y + 4} width={9} height={9} rx={2} fill={tones[i]} />
        <TextLines x={x + 15} y={y} textLines={text} textColor={colors.strong} />
      </g>;
    })}
    <StyleSolid faces={deck} color={colors.line} treatment={style} />
    {blocks.map(({ x, faces, key, total }, i) => <g key={i}>
      {faces.map(({ index, faces, cx, py, text }, j) => <g key={j}>
        <StyleSolid faces={faces} color={fills[index]} treatment={style} />
        {text && <TextLines x={cx} y={py - text.height / 2} textLines={text} anchor="middle" textColor={textOn(prismFaceFills(fills[index], theme).left)} />}
      </g>)}
      <TextLines x={x} y={originY + 11} textLines={key} anchor="middle" textColor={colors.strong} />
      <TextLines x={x} y={originY + 14 + key.height} textLines={total} anchor="middle" textColor={colors.muted} />
    </g>)}
    {guideGaps.length
      ? <>
        <defs>
          <mask id={guideMask} maskUnits="userSpaceOnUse" x={guideStart - 1} y={thresholdY - 2} width={guideEnd - guideStart + 2} height={4}>
            <rect x={guideStart - 1} y={thresholdY - 2} width={guideEnd - guideStart + 2} height={4} fill="#ffffff" />
            {guideGaps.map(({ x, width }) => <rect key={x} x={x} y={thresholdY - 2} width={width} height={4} fill="#000000" />)}
          </mask>
        </defs>
        <g mask={`url(#${guideMask})`}>{thresholdGuide}</g>
      </>
      : thresholdGuide}
    <TextLines x={ends + 12} y={thresholdY - thresholdTag.height / 2} textLines={thresholdTag} textColor={colors.strong} />
    <TextLines x={FRAME.inset} y={footerY} textLines={caption} textColor={colors.muted} />
  </g>;
}

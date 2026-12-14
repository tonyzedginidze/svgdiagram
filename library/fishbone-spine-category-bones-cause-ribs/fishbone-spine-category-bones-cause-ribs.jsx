import React from "react";
import {
  Connector, LINE_WIDTHS, StyleCard, Surface, TextLines, TitleBlock, cardShadowReach, evenCeil, itemColors, roundCoordinate, styleGeometry, styleText, useTheme,
  wrapLines, wrapTitleBlock,
} from "svgdiagram-ai/kit";

// A cause or a category name is as wide as its widest wrapped line, up to maxWidth; wordCap widens it for one whole long word.
const TEXT = Object.freeze({ cause: 148, category: 148, effect: 190, wordCap: 300, effectMinWidth: 132 });
// A rib is the line a cause sits on: the cause stands textLift above it on a bone above the spine and below it on one beneath, away from the spine. A bone leans toward the effect by slant of its length, and
// tail is the spine's run past the last bone before the effect.
const BONE = Object.freeze({ slant: 0.5, ribPadding: 10, textLift: 3, tail: 28, effectGap: 4 });

export function layoutFishbone({ effect, groups }, measureText, options) {
  const treatment = styleGeometry(options), style = styleText(options), shadow = cardShadowReach(options);
  const { padding, gap, textScale } = treatment;
  const wordCap = TEXT.wordCap * textScale;
  const categories = groups.map(group => wrapTitleBlock({ title: group.name }, { maxWidth: TEXT.category, wordCap, measureText, style }));
  const causes = groups.map(group => group.causes.map(cause => wrapLines(cause, { style: style.description, maxWidth: TEXT.cause, wordCap: TEXT.wordCap, measureText })));
  const effectBlock = wrapTitleBlock({ title: effect.label, description: effect.description }, { maxWidth: TEXT.effect, wordCap, measureText, style });
  const categoryWidth = evenCeil(Math.max(...categories.map(block => block.width)) + padding * 2 + shadow);
  const categoryHeight = evenCeil(Math.max(...categories.map(block => block.height)) + padding * 2 + shadow);
  const causeHeight = Math.max(style.description.lineSpacing, ...causes.flat().map(block => block.height));
  const rowPitch = causeHeight + gap;
  const rows = Math.max(1, ...causes.map(list => list.length));
  const effectWidth = evenCeil(Math.max(TEXT.effectMinWidth, effectBlock.width) + padding * 2 + shadow);
  const effectHeight = evenCeil(effectBlock.height + padding * 2 + shadow);
  const boneLength = Math.max(rows * rowPitch + gap, (effectHeight - shadow) / 2 - categoryHeight + shadow);
  const run = Math.round(boneLength * BONE.slant);
  const textClearance = Math.ceil(run / boneLength * (causeHeight + BONE.textLift));
  const ribWidth = evenCeil(Math.max(0, ...causes.flat().map(block => block.width)) + BONE.ribPadding + textClearance);
  const firstRibRun = Math.round(run * rowPitch / boneLength);
  const left = Math.max(categoryWidth / 2, ribWidth - firstRibRun), right = Math.max(run, categoryWidth / 2);
  const columnPitch = left + right + gap * 2;
  const spineY = padding + categoryHeight - shadow + boneLength;
  const columns = Math.ceil(groups.length / 2);
  const lastRight = padding + left + (columns - 1) * columnPitch + right;
  const effectX = lastRight + BONE.tail;
  const effectY = Math.round(spineY - (effectHeight - shadow) / 2);
  const bottomCardY = spineY + boneLength;
  const placed = groups.map((_, index) => {
    const top = index % 2 === 0;
    const x0 = padding + left + Math.floor(index / 2) * columnPitch;
    const cardY = top ? padding : bottomCardY;
    const startY = top ? cardY + categoryHeight - shadow : cardY;
    const direction = top ? 1 : -1;
    return {
      top, x0, cardY, startY, endX: x0 + run, category: categories[index],
      ribs: causes[index].map((block, row) => {
        const y = startY + direction * (row + 1) * rowPitch;
        const x = x0 + Math.round(run * ((row + 1) * rowPitch) / boneLength);
        return { block, y, x, textY: top ? y - BONE.textLift - block.height : y + BONE.textLift };
      }),
    };
  });
  return {
    width: evenCeil(effectX + effectWidth + padding),
    height: evenCeil(Math.max(bottomCardY + categoryHeight + padding, effectY + effectHeight + padding)),
    spineY, effectX, effectY, effectWidth, effectHeight, effectBlock, categoryWidth, categoryHeight, ribWidth, placed, shadow, treatment,
  };
}

export function FishboneBody({ layout, options }) {
  const theme = useTheme();
  const { treatment, spineY, effectX, shadow, categoryWidth, categoryHeight, ribWidth } = layout;
  const colors = itemColors(layout.placed.length, { ...options, palette: options.palette || theme.colors.palette });
  const line = { lineWidth: treatment.lineWidth, dash: treatment.dash, cap: "round" };
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={theme.colors.soft} border={false} finish="flat" lift={false} />
    <Connector x1={treatment.padding} y1={spineY} x2={effectX - BONE.effectGap} y2={spineY} head {...line} lineWidth={Math.max(treatment.lineWidth, LINE_WIDTHS.regular)} />
    {layout.placed.map((group, index) => <g key={index}>
      <Connector x1={group.x0} y1={group.startY} x2={group.endX} y2={spineY} {...line} />
      {group.ribs.map((rib, row) => <g key={row}>
        <Connector x1={rib.x - ribWidth} y1={rib.y} x2={rib.x} y2={rib.y} color={theme.colors.edge} lineWidth={LINE_WIDTHS.hairline} />
        <TextLines textLines={rib.block} x={rib.x - ribWidth + BONE.ribPadding / 2} y={rib.textY} />
      </g>)}
      <StyleCard x={roundCoordinate(group.x0 - (categoryWidth - shadow) / 2)} y={group.cardY} width={categoryWidth} height={categoryHeight} color={colors[index]} treatment={treatment}>
        <TitleBlock titleBlock={group.category} x={group.x0} y={group.cardY + treatment.padding} anchor="middle" />
      </StyleCard>
    </g>)}
    <StyleCard x={effectX} y={layout.effectY} width={layout.effectWidth} height={layout.effectHeight} color={options.accent ?? theme.colors.accent} treatment={treatment}>
      <TitleBlock titleBlock={layout.effectBlock} x={effectX + (layout.effectWidth - shadow) / 2} y={layout.effectY + treatment.padding} anchor="middle" />
    </StyleCard>
  </g>;
}

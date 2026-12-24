import React from "react";
import { englishLabels, BADGE_SIZES, Badge, CONNECTOR_HEAD, Connector, STATUS_TONES, StyleCard, Surface, TitleBlock, evenCeil, itemColors, roundCoordinate, styleGeometry, styleText, useTheme, wrapTitleBlock, cardShadowReach } from "svgdiagram-ai/kit";

export const NOTE_TONES = Object.freeze({
  info: Object.freeze({ label: "Info", icon: "tabler:info-circle", color: STATUS_TONES.neutral }),
  tip: Object.freeze({ label: "Tip", icon: "tabler:bulb", color: STATUS_TONES.positive }),
  warning: Object.freeze({ label: "Warning", icon: "tabler:alert-triangle", color: STATUS_TONES.warning }),
});
export const NOTE_TONE_IDS = Object.freeze(Object.keys(NOTE_TONES));

// Step and note columns share measured widths and a row pitch sized for the tallest content.
const CARD = Object.freeze({ minTextWidth: 168, textWidth: 224, wordCap: 360 });
const NOTE = Object.freeze({ minTextWidth: 160, textWidth: 208, wordCap: 340, icon: "md" });
// Leaders and arrow tips stay outside card paint and offset shadows.
const EDGE = Object.freeze({ clearance: 4, minGap: 32 });

export function layoutChain(steps, measureText, options, localize = englishLabels) {
  const treatment = styleGeometry(options);
  const style = styleText(options);
  const shadow = cardShadowReach(options);
  const iconSize = BADGE_SIZES[treatment.icon].badgeSize;
  const noteIconSize = BADGE_SIZES[NOTE.icon].badgeSize;
  const blocks = steps.map((step) => wrapTitleBlock(step, { maxWidth: CARD.textWidth, wordCap: CARD.wordCap * treatment.textScale, measureText, style }));
  const notes = steps.map((step) => step.note ? wrapTitleBlock({ title: localize(NOTE_TONES[step.note.tone].label), description: step.note.text }, { maxWidth: NOTE.textWidth, wordCap: NOTE.wordCap * treatment.textScale, measureText, style }) : null);
  const textWidth = evenCeil(Math.max(CARD.minTextWidth, ...blocks.map((block) => block.width)));
  const noteTextWidth = evenCeil(Math.max(NOTE.minTextWidth, ...notes.filter(Boolean).map((note) => note.width)));
  const cardWidth = evenCeil(treatment.padding * 2 + iconSize + treatment.gap + textWidth + shadow);
  const noteWidth = evenCeil(treatment.padding * 2 + noteIconSize + treatment.gap + noteTextWidth + shadow);
  const cardHeight = evenCeil(treatment.padding * 2 + Math.max(iconSize, ...blocks.map((block) => block.height)) + shadow);
  const noteHeight = evenCeil(treatment.padding * 2 + Math.max(noteIconSize, ...notes.filter(Boolean).map((note) => note.height)) + shadow);
  const rowHeight = Math.max(cardHeight, noteHeight);
  const gap = Math.max(EDGE.minGap, treatment.gap * 2, CONNECTOR_HEAD.length + EDGE.clearance * 2);
  const left = treatment.padding, noteLeft = left + cardWidth + gap;
  const rows = blocks.map((block, index) => {
    const center = treatment.padding + rowHeight / 2 + index * (rowHeight + gap);
    return { center, cardTop: center - cardHeight / 2, noteTop: center - noteHeight / 2, block, note: notes[index] };
  });
  return {
    width: noteLeft + noteWidth + treatment.padding,
    height: treatment.padding * 2 + rowHeight * steps.length + gap * (steps.length - 1),
    treatment, shadow, iconSize, noteIconSize, cardWidth, cardHeight, noteWidth, noteHeight, textWidth, noteTextWidth, rowHeight, gap, left, noteLeft, rows,
  };
}

function StepCard({ step, row, layout, color }) {
  const { treatment } = layout;
  const centerY = row.center - layout.shadow / 2;
  const textLeft = layout.left + treatment.padding + layout.iconSize + treatment.gap;
  return <StyleCard x={layout.left} y={row.cardTop} width={layout.cardWidth} height={layout.cardHeight} color={color} treatment={treatment}>
    <Badge icon={step.icon} size={treatment.icon} x={layout.left + treatment.padding} y={roundCoordinate(centerY - layout.iconSize / 2)} radius={treatment.iconRadius} shape={treatment.iconShape} shell={treatment.shell} color={color} />
    <TitleBlock titleBlock={row.block} x={treatment.centered ? textLeft + layout.textWidth / 2 : textLeft} y={roundCoordinate(centerY - row.block.height / 2)} anchor={treatment.centered ? "middle" : "start"} />
  </StyleCard>;
}

function SideNote({ note, row, layout }) {
  const { treatment } = layout;
  const tone = NOTE_TONES[note.tone];
  const centerY = row.center - layout.shadow / 2;
  const textLeft = layout.noteLeft + treatment.padding + layout.noteIconSize + treatment.gap;
  return <StyleCard x={layout.noteLeft} y={row.noteTop} width={layout.noteWidth} height={layout.noteHeight} color={tone.color} treatment={treatment}>
    <Badge icon={tone.icon} size={NOTE.icon} x={layout.noteLeft + treatment.padding} y={roundCoordinate(centerY - layout.noteIconSize / 2)} radius={treatment.iconRadius} shape={treatment.iconShape} shell={treatment.shell} color={tone.color} />
    <TitleBlock titleBlock={row.note} x={treatment.centered ? textLeft + layout.noteTextWidth / 2 : textLeft} y={roundCoordinate(centerY - row.note.height / 2)} anchor={treatment.centered ? "middle" : "start"} />
  </StyleCard>;
}

export function ChainBody({ steps, layout, options }) {
  const theme = useTheme();
  const colors = itemColors(steps.length, { ...options, palette: options.palette || theme.colors.palette });
  const { rows, treatment } = layout;
  const axis = layout.left + (layout.cardWidth - layout.shadow) / 2;
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={theme.colors.soft} border={false} finish="flat" lift={false} />
    {rows.slice(1).map((row, index) => <Connector key={index} x1={axis} y1={rows[index].cardTop + layout.cardHeight + EDGE.clearance} x2={axis} y2={row.cardTop - EDGE.clearance} lineWidth={treatment.lineWidth} dash={treatment.dash} head />)}
    {steps.map((step, index) => <StepCard key={index} step={step} row={rows[index]} layout={layout} color={colors[index]} />)}
    {steps.map((step, index) => step.note && <g key={index}>
      <Connector x1={layout.left + layout.cardWidth + EDGE.clearance} y1={rows[index].center - layout.shadow / 2} x2={layout.noteLeft - EDGE.clearance} y2={rows[index].center - layout.shadow / 2} lineWidth={treatment.lineWidth} dash={treatment.dash} />
      <SideNote note={step.note} row={rows[index]} layout={layout} />
    </g>)}
  </g>;
}

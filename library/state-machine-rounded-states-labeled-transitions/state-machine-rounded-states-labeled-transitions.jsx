import React from "react";
import { Marker, StyleCard, StyleLink, Surface, TitleBlock, cardShadowReach, evenCeil, itemColors, layoutLinkedGraph, markerExtent, styleGeometry, styleText, useTheme, wrapTitleBlock } from "svgdiagram-ai/kit";

const MARKER = Object.freeze({ size: "lg", kinds: Object.freeze({ start: "solid", end: "ring" }) });
const STATE_TEXT = Object.freeze({ minWidth: 88, maxWidth: 128, wordCap: 400 });

export async function layoutStateMachine({ states, transitions }, measureText, options) {
  const treatment = styleGeometry(options), style = styleText(options), shadow = cardShadowReach(options);
  const blocks = new Map(states.filter((state) => state.kind === "state").map((state) => [state.id, wrapTitleBlock({ title: state.name, description: state.description }, { maxWidth: STATE_TEXT.maxWidth, wordCap: STATE_TEXT.wordCap * treatment.textScale, measureText, style })]));
  const textWidth = Math.max(STATE_TEXT.minWidth, ...[...blocks.values()].map((block) => block.width));
  const textHeight = Math.max(...[...blocks.values()].map((block) => block.height));
  const card = { width: evenCeil(textWidth + treatment.padding * 2), height: evenCeil(textHeight + treatment.padding * 2) };
  const markerSize = evenCeil(markerExtent(MARKER.size) * 2);
  const sizeOf = (state) => state.kind === "state" ? card : { width: markerSize, height: markerSize };
  const nodes = states.map((state) => ({ id: state.id, ...sizeOf(state), ...(state.kind !== "state" && { layerConstraint: state.kind === "start" ? "FIRST" : "LAST" }) }));
  const graph = await layoutLinkedGraph({ nodes, edges: transitions, measureText, shadow, direction: "DOWN", padding: treatment.padding });
  return { ...graph, blocks, card, markerSize, shadow, treatment };
}

export function StateMachineBody({ states, layout, options }) {
  const theme = useTheme(), { blocks, card, markerSize, shadow, treatment } = layout;
  const colors = itemColors(states.length, { ...options, palette: options.palette || theme.colors.palette });
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={theme.colors.soft} border={false} finish="flat" />
    {layout.links.map((link, at) => <StyleLink key={at} {...link} treatment={treatment} />)}
    {states.map((state, at) => {
      const { x, y } = layout.place.get(state.id);
      if (state.kind !== "state") return <Marker key={state.id} x={x + markerSize / 2} y={y + markerSize / 2} size={MARKER.size} kind={MARKER.kinds[state.kind]} color={colors[at]} />;
      const block = blocks.get(state.id);
      const cx = x + card.width / 2, cy = y + card.height / 2;
      return <StyleCard key={state.id} x={x} y={y} width={card.width + shadow} height={card.height + shadow} color={colors[at]} treatment={treatment}>
        <TitleBlock titleBlock={block} x={treatment.centered ? cx : x + treatment.padding} y={cy - block.height / 2} anchor={treatment.centered ? "middle" : "start"} />
      </StyleCard>;
    })}
  </g>;
}

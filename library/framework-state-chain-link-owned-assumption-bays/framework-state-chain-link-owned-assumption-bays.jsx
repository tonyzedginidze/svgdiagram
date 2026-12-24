import React from "react";
import { englishLabels, Connector, StyleShape, Surface, TextLines, TitleBlock, TYPE_SCALE, accentTint, cardShadowReach, evenCeil, layoutColumns, roundCoordinate, styleGeometry, styleText, useTheme, wrapEyebrow, wrapTitleBlock } from "svgdiagram-ai/kit";

// One continuous band keeps the proposed states ordered; exact routes belong to the shared column-layout engine.
const CHAIN = Object.freeze({ inner: 168, minimumHeight: 84, minimumGap: 60, headingGap: 10, wordCap: 360 });
// Each measured bay attaches to its own transition run, with a flat raised cap preserving visible leader contact.
const ASSUMPTION = Object.freeze({ inner: 208, drop: 28, capHalf: 16, shoulder: 12 });

export async function layoutStateChain({ nodes, edges }, measureText, options, localize = englishLabels) {
  const treatment = styleGeometry(options), textStyle = styleText(options);
  const { padding, gap, textScale } = treatment;
  const shadow = cardShadowReach(options);
  const states = nodes.map(node => ({ ...node, block: wrapTitleBlock(node, { maxWidth: CHAIN.inner * textScale, wordCap: CHAIN.wordCap * textScale, measureText, style: textStyle }) }));
  const assumptions = edges.map(edge => ({ ...edge, block: wrapTitleBlock({ eyebrow: localize("Assumption"), title: edge.label }, { maxWidth: ASSUMPTION.inner, wordCap: CHAIN.wordCap, measureText, style: { title: TYPE_SCALE.body, gap: 6 } }) }));
  const heading = wrapEyebrow(localize("Proposed chain"), { maxWidth: CHAIN.inner, measureText });
  const nodeWidth = evenCeil(Math.max(CHAIN.inner, ...states.map(state => state.block.width)) + padding * 2);
  const nodeHeight = evenCeil(Math.max(CHAIN.minimumHeight, ...states.map(state => state.block.height + padding * 2)));
  const bayWidth = evenCeil(Math.max(ASSUMPTION.inner, ...assumptions.map(assumption => assumption.block.width)) + padding * 2) + shadow;
  const bayHeight = evenCeil(Math.max(...assumptions.map(assumption => assumption.block.height)) + padding * 2) + shadow;
  const layerGap = Math.max(CHAIN.minimumGap, bayWidth + gap - nodeWidth);
  const graph = await layoutColumns({ columns: states.map(state => [{ id: state.id, width: nodeWidth, height: nodeHeight }]), links: assumptions.map(edge => ({ from: edge.from, to: edge.to })), spacing: { node: gap, layer: layerGap, edgeNode: padding, link: padding } });
  const bandTop = padding + heading.height + CHAIN.headingGap;
  const bandBottom = bandTop + graph.height;
  const bayTop = bandBottom + ASSUMPTION.drop + ASSUMPTION.shoulder;
  const placedStates = states.map(state => {
    const position = graph.nodes.get(state.id);
    return { ...state, x: padding + position.x, y: bandTop + position.y };
  });
  const bays = assumptions.map((assumption, index) => {
    const points = graph.links[index].map(([x, y]) => [x + padding, y + bandTop]);
    const horizontalRuns = points.slice(1).map((end, at) => ({ start: points[at], end })).filter(run => run.start[1] === run.end[1] && run.start[0] !== run.end[0]);
    const run = horizontalRuns.reduce((longest, candidate) => !longest || Math.abs(candidate.end[0] - candidate.start[0]) > Math.abs(longest.end[0] - longest.start[0]) ? candidate : longest, null);
    if (!run) throw new Error("A left-to-right proposed transition needs a routed horizontal attachment run");
    const center = (run.start[0] + run.end[0]) / 2;
    const x = roundCoordinate(center - (bayWidth - shadow) / 2);
    return { ...assumption, points, center, x, top: bayTop, anchorY: run.start[1], contour: [[x, bayTop], [center - ASSUMPTION.capHalf - ASSUMPTION.shoulder, bayTop], [center - ASSUMPTION.capHalf, bayTop - ASSUMPTION.shoulder], [center + ASSUMPTION.capHalf, bayTop - ASSUMPTION.shoulder], [center + ASSUMPTION.capHalf + ASSUMPTION.shoulder, bayTop], [x + bayWidth - shadow, bayTop], [x + bayWidth - shadow, bayTop + bayHeight - shadow], [x, bayTop + bayHeight - shadow]] };
  });
  const left = Math.min(padding, ...bays.map(bay => bay.x));
  const right = Math.max(padding + graph.width, ...bays.map(bay => bay.x + bayWidth));
  if (left < 0) throw new Error("Measured assumption bays extend beyond the proposed-chain frame");
  return { width: right + padding, height: bayTop + bayHeight + padding, treatment, heading, bandTop, bandBottom, bandWidth: graph.width, nodeWidth, nodeHeight, bayWidth, bayHeight, states: placedStates, bays };
}

export function StateChainBody({ layout, options }) {
  const theme = useTheme(), accent = options.accent || theme.colors.accent;
  const { treatment } = layout, { padding } = treatment;
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} border={false} finish="flat" lift={false} />
    <TextLines textLines={layout.heading} x={padding} y={padding} textColor={theme.colors.muted} />
    <Surface x={padding} y={layout.bandTop} width={layout.bandWidth} height={layout.bandBottom - layout.bandTop} fill={accentTint(accent, theme)} border={false} finish="flat" lift={false} />
    {layout.states.map(state => <g key={state.id} data-state-id={state.id}>
      <TitleBlock titleBlock={state.block} x={state.x + layout.nodeWidth / 2} y={roundCoordinate(state.y + (layout.nodeHeight - state.block.height) / 2)} anchor="middle" />
    </g>)}
    {layout.bays.map(bay => <g key={bay.from} data-assumption-from={bay.from} data-assumption-to={bay.to}>
      <Connector points={bay.points} route="orthogonal" lineWidth={treatment.lineWidth} dash={treatment.dash} head headStyle="open" />
      <Connector x1={bay.center} y1={bay.anchorY + 1} x2={bay.center} y2={bay.top - ASSUMPTION.shoulder} lineWidth={1} />
      <StyleShape points={bay.contour} treatment={treatment} color={accent}>
        <TitleBlock titleBlock={bay.block} x={bay.x + padding} y={bay.top + padding} />
      </StyleShape>
    </g>)}
  </g>;
}

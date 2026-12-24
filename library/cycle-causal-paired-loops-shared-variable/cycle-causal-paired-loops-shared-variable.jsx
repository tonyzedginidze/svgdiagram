import React from "react";
import { englishLabels, CONNECTOR_HEAD, Connector, Marker, StyleCard, Surface, TextFitError, TextLines, TYPE_SCALE, anyBoxesOverlap, cardShadowReach, styleGeometry, styleText, evenAngles, evenCeil, markerExtent, measureLines, placeRadialLabel, pointOnCircle, quotedText, radialBounds, useTheme, wrapLines } from "svgdiagram-ai/kit";

// Padding grows by SPACING_STEP per spacing step beyond compact.
const SPACING_STEP = 4;
const LOOP = Object.freeze({ radiusMinimum: 124, labelWidth: 128, variableWidth: 146, sharedWidthMinimum: 144, padding: 18, textGap: 6, labelGap: 14, portGap: 8, marker: "sm", footerGap: 16, wordCap: 260 });
const DEGREES = 180 / Math.PI;
export function layoutFeedback({ subject, left, right, edges }, measureText, cornerRadius, options, localize = englishLabels) {
  const geometry = styleGeometry({ ...options, cardFill: "tinted" }), text = styleText(options);
  const padding = LOOP.padding + geometry.spacing * SPACING_STEP, shadow = cardShadowReach(options);
  const wrap = (value, width, style) => wrapLines(value, { maxWidth: width * geometry.textScale, wordCap: LOOP.wordCap * geometry.textScale, style, measureText });
  const variables = [subject, ...left.nodes, ...right.nodes].map(node => ({ ...node, key: measureLines([quotedText(node.id).slice(1, -1)], { style: TYPE_SCALE.small, measureText }), titleBlock: wrap(node.title, LOOP.variableWidth, text.title) }));
  variables.forEach(node => { node.textWidth = Math.max(node.key.width, node.titleBlock.width); node.textHeight = node.key.height + LOOP.textGap + node.titleBlock.height; });
  const shared = variables[0], sharedRole = measureLines([localize("SHARED VARIABLE")], { style: TYPE_SCALE.eyebrow, measureText });
  shared.width = evenCeil(Math.max(LOOP.sharedWidthMinimum, shared.textWidth + padding * 2, sharedRole.width + padding * 2));
  const headings = [left, right].map(loop => wrap(loop.title, LOOP.labelWidth, TYPE_SCALE.bodyStrong));
  const reach = markerExtent(LOOP.marker, "ring"), portSeparation = Math.max(reach * 2, CONNECTOR_HEAD.halfWidth * 2 + geometry.lineWidth) + LOOP.portGap;
  const signLabels = { positive: measureLines(["+"], { style: TYPE_SCALE.bodyStrong, measureText }), negative: measureLines(["−"], { style: TYPE_SCALE.bodyStrong, measureText }) };
  const signReach = Math.max(...Object.values(signLabels).map(block => block.width / 2)) + LOOP.labelGap;
  const radius = evenCeil(Math.max(LOOP.radiusMinimum, (shared.width / 2 + Math.max(...headings.map(block => block.width)) + LOOP.labelGap * 2 + signReach) / 2, shared.width / 2 + cornerRadius + padding));
  shared.height = evenCeil(Math.max(sharedRole.height + LOOP.textGap + shared.textHeight + padding * 2, 2 * Math.sqrt(radius * portSeparation - portSeparation * portSeparation / 4)));
  if (shared.height >= radius * 2) throw new TextFitError(`Shared variable ${subject.id} cannot reserve four distinct loop ports at this measured text height`);
  const sharedAngle = Math.asin(shared.height / (radius * 2)) * DEGREES;
  const markerGap = 2 * Math.asin(reach / (radius * 2)) * DEGREES;
  const loops = [left, right].map((loop, index) => ({ ...loop, index, cx: radius * (index ? 3 : 1), cy: 0, radius, heading: headings[index], angles: evenAngles(3, { start: index ? 270 : 90 }) }));
  shared.x = radius * 2 - shared.width / 2; shared.y = -shared.height / 2;
  const discs = loops.map(loop => ({ x: loop.cx, y: loop.cy, radius: radius + CONNECTOR_HEAD.halfWidth + geometry.lineWidth / 2 }));
  loops.forEach(loop => {
    loop.headingX = loop.index ? shared.x + shared.width + LOOP.labelGap : shared.x - LOOP.labelGap - loop.heading.width;
    loop.headingY = -loop.heading.height / 2;
    loop.nodes.forEach((node, i) => {
      const entry = variables.find(entry => entry.id === node.id), angle = loop.angles[i + 1];
      const [x, y] = pointOnCircle({ cx: loop.cx, cy: loop.cy, radius, angle });
      entry.point = [x, y]; entry.angle = angle;
      entry.label = placeRadialLabel({ x, y, angle, offset: reach + LOOP.labelGap, width: entry.textWidth, height: entry.textHeight, discs });
    });
  });
  const links = loops.flatMap(loop => {
    const ids = [subject.id, ...loop.nodes.map(node => node.id)];
    return ids.map((from, i) => {
      const to = ids[(i + 1) % ids.length], edge = edges.find(edge => edge.from === from && edge.to === to);
      const rawStart = loop.angles[i] + (i === 0 ? sharedAngle : 0), rawEnd = (i === 2 ? loop.angles[0] + 360 - sharedAngle : loop.angles[i + 1]);
      const startPoint = pointOnCircle({ cx: loop.cx, cy: loop.cy, radius, angle: rawStart }), endPoint = pointOnCircle({ cx: loop.cx, cy: loop.cy, radius, angle: rawEnd });
      return { ...edge, loopIndex: loop.index, arc: { cx: loop.cx, cy: loop.cy, radius, start: rawStart + markerGap, end: rawEnd - markerGap }, startPoint, endPoint, label: signLabels[edge.polarity] };
    });
  });
  const ports = links.flatMap(link => [...(link.from === subject.id ? [{ pair: [link.from, link.to], kind: "outgoing", point: link.startPoint }] : []), ...(link.to === subject.id ? [{ pair: [link.from, link.to], kind: "incoming", point: link.endPoint }] : [])]);
  for (let i = 0; i < ports.length; i++) for (let j = i + 1; j < ports.length; j++) if (Math.hypot(ports[i].point[0] - ports[j].point[0], ports[i].point[1] - ports[j].point[1]) < portSeparation) throw new TextFitError(`Shared variable ${subject.id} has overlapping projected loop port envelopes for ${JSON.stringify(ports[i].pair)} and ${JSON.stringify(ports[j].pair)}`);
  const labelBoxes = variables.slice(1).map(node => node.label);
  if (anyBoxesOverlap(labelBoxes, LOOP.labelGap)) throw new TextFitError("The supplied variable labels do not fit their independent feedback fields");
  const bounds = radialBounds([...labelBoxes, { left: shared.x, top: shared.y, right: shared.x + shared.width, bottom: shared.y + shared.height }], discs);
  const dx = Math.ceil(padding - bounds.left), dy = Math.ceil(padding - bounds.top), graphWidth = evenCeil(bounds.right + dx + padding), graphHeight = evenCeil(bounds.bottom + dy);
  shared.x += dx; shared.y += dy;
  loops.forEach(loop => { loop.cx += dx; loop.cy += dy; loop.headingX += dx; loop.headingY += dy; });
  variables.slice(1).forEach(node => { node.point = [node.point[0] + dx, node.point[1] + dy]; node.label = { ...node.label, left: node.label.left + dx, right: node.label.right + dx, top: node.label.top + dy, bottom: node.label.bottom + dy, textX: node.label.textX + dx }; });
  links.forEach(link => { link.arc.cx += dx; link.arc.cy += dy; link.startPoint = [link.startPoint[0] + dx, link.startPoint[1] + dy]; link.endPoint = [link.endPoint[0] + dx, link.endPoint[1] + dy]; });
  ports.forEach(port => { port.point = [port.point[0] + dx, port.point[1] + dy]; });
  const legend = measureLines([localize("+ Same relative direction · − Opposite relative direction")], { style: TYPE_SCALE.small, measureText });
  const caption = measureLines([localize("Proposed influences, with other influences held fixed.")], { style: TYPE_SCALE.small, measureText });
  const legendY = graphHeight + LOOP.footerGap, captionY = legendY + legend.height + LOOP.textGap;
  return { geometry, padding, shadow, width: Math.max(graphWidth, evenCeil(legend.width + padding * 2), evenCeil(caption.width + padding * 2)), height: evenCeil(captionY + caption.height + padding), graphWidth, graphHeight, radius, reach, portSeparation, shared, sharedRole, variables, loops, links, ports, legend, legendY, caption, captionY };
}
// Reads the shared card's own theme, so its muted text stays readable on a solid card.
function SharedText({ layout: l, padding }) {
  const muted = useTheme().colors.muted, x = l.shared.x + padding, roleY = l.shared.y + padding, keyY = roleY + l.sharedRole.height + LOOP.textGap;
  return <g>
    <TextLines textLines={l.sharedRole} x={x} y={roleY} textColor={muted} />
    <TextLines textLines={l.shared.key} x={x} y={keyY} textColor={muted} />
    <TextLines textLines={l.shared.titleBlock} x={x} y={keyY + l.shared.key.height + LOOP.textGap} />
  </g>;
}

export function FeedbackBody({ layout: l, options }) {
  const theme = useTheme(), accent = options.accent ?? theme.colors.accent, { geometry, padding } = l;
  return <g>
    <Surface x={0} y={0} width={l.width} height={l.height} fill={theme.colors.soft} border={false} />
    {l.links.map(link => <g key={JSON.stringify([link.from, link.to])} data-influence-from={link.from} data-influence-to={link.to} data-influence-polarity={link.polarity}>
      <Connector route="arc" arc={link.arc} head={true} headStyle="open" color={accent} lineWidth={geometry.lineWidth} dash={geometry.dash} label={link.label} textColor={theme.colors.strong} />
    </g>)}
    {l.loops.map(loop => <TextLines key={loop.index} textLines={loop.heading} x={loop.headingX} y={loop.headingY} textColor={theme.colors.muted} />)}
    <g data-variable-id={l.shared.id} data-shared-variable="true">
      <StyleCard x={l.shared.x} y={l.shared.y} width={l.shared.width + l.shadow} height={l.shared.height + l.shadow} color={accent} treatment={geometry}>
        <SharedText layout={l} padding={padding} />
      </StyleCard>
      {l.ports.map(port => <g key={JSON.stringify(port.pair)} data-shared-port-link={JSON.stringify(port.pair)} data-shared-port-kind={port.kind}><Marker x={port.point[0]} y={port.point[1]} size={LOOP.marker} kind="ring" color={accent} /></g>)}
    </g>
    {l.variables.slice(1).map(node => <g key={node.id} data-variable-id={node.id}>
      <Marker x={node.point[0]} y={node.point[1]} size={LOOP.marker} kind="ring" color={accent} />
      <TextLines textLines={node.key} x={node.label.textX} y={node.label.top} anchor={node.label.anchor} textColor={theme.colors.muted} />
      <TextLines textLines={node.titleBlock} x={node.label.textX} y={node.label.top + node.key.height + LOOP.textGap} anchor={node.label.anchor} />
    </g>)}
    <TextLines textLines={l.legend} x={padding} y={l.legendY} textColor={theme.colors.muted} />
    <TextLines textLines={l.caption} x={padding} y={l.captionY} textColor={theme.colors.muted} />
  </g>;
}

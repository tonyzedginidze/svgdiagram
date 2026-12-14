import React from "react";
import { Connector, Surface, TextLines, TYPE_SCALE, TitleBlock, accentTint, textOn, evenCeil, styleGeometry, styleText, useTheme, wrapEyebrow, wrapLines, wrapTitleBlock } from "svgdiagram-ai/kit";
// Distinct side ports retain every threat/consequence path; controls occupy only their declared path.
const BOW = Object.freeze({ pathWidth: 120, controlWidth: 116, focalWidth: 142, inset: 10, routeGap: 32 });
export function layoutRiskBowTie(parameters, measureText, options) {
  const { padding, gap } = styleGeometry(options), textStyle = styleText(options);
  const hazard = wrapTitleBlock({ eyebrow: parameters.hazard.title, title: parameters.hazard.label }, { maxWidth: BOW.focalWidth, wordCap: 48 * textStyle.title.size, measureText, style: textStyle });
  const event = wrapTitleBlock({ eyebrow: parameters.topEvent.title, title: parameters.topEvent.label }, { maxWidth: BOW.focalWidth, wordCap: 48 * textStyle.title.size, measureText, style: textStyle });
  const headings = ["causes", "prevention", "recovery", "consequences"].map(id => wrapEyebrow(parameters.groups.find(group => group.id === id).name, { maxWidth: BOW.pathWidth, wordCap: 22 * TYPE_SCALE.eyebrow.size, measureText }));
  const sides = ["causes", "consequences"].map(role => ({ role, paths: parameters[role].map(path => { const barrier = parameters.barriers.find(barrier => barrier.path === path.id); return { ...path, text: wrapLines(path.label, { style: TYPE_SCALE.small, maxWidth: BOW.pathWidth, wordCap: 40 * TYPE_SCALE.small.size, measureText }), barrier: barrier ? wrapLines(barrier.label, { style: TYPE_SCALE.smallStrong, maxWidth: BOW.controlWidth, wordCap: 40 * TYPE_SCALE.smallStrong.size, measureText }) : undefined, missing: barrier ? undefined : wrapLines(parameters.status, { style: TYPE_SCALE.small, maxWidth: BOW.controlWidth, wordCap: 24 * TYPE_SCALE.small.size, measureText }) }; }), empty: parameters[role].length ? undefined : wrapLines(parameters.status, { style: TYPE_SCALE.small, maxWidth: BOW.pathWidth, wordCap: 24 * TYPE_SCALE.small.size, measureText }) }));
  const pathWidth = evenCeil(Math.max(...headings.filter((_, index) => index === 0 || index === 3).map(block => block.width), ...sides.flatMap(side => [side.empty?.width ?? 0, ...side.paths.map(path => path.text.width)]), BOW.pathWidth));
  const controlWidth = evenCeil(Math.max(...headings.filter((_, index) => index === 1 || index === 2).map(block => block.width), ...sides.flatMap(side => side.paths.flatMap(path => [path.barrier?.width ?? 0, path.missing?.width ?? 0])), BOW.controlWidth) + padding);
  const focalWidth = evenCeil(Math.max(hazard.width, event.width) + padding * 2);
  const pitch = evenCeil(Math.max(...sides.flatMap(side => side.paths.flatMap(path => [path.text.height, (path.barrier?.height ?? path.missing.height) + padding])), TYPE_SCALE.small.lineSpacing) + gap);
  const bodyHeight = evenCeil(Math.max(event.height + padding * 2, ...sides.map(side => Math.max(1, side.paths.length) * pitch)));
  const headingsTop = BOW.inset + hazard.height + padding * 2 + gap;
  const bodyTop = headingsTop + Math.max(...headings.map(block => block.height)) + gap;
  const eventLeft = BOW.inset + pathWidth + BOW.routeGap + controlWidth + BOW.routeGap;
  const eventHeight = event.height + padding * 2, eventTop = bodyTop + (bodyHeight - eventHeight) / 2;
  const width = eventLeft + focalWidth + BOW.routeGap * 2 + controlWidth + pathWidth + BOW.inset;
  const note = wrapLines(parameters.relation, { style: TYPE_SCALE.small, maxWidth: width - BOW.inset * 2, wordCap: Math.max(width - BOW.inset * 2, 64 * TYPE_SCALE.small.size), measureText });
  return { hazard, event, headings, sides, pathWidth, controlWidth, focalWidth, pitch, bodyHeight, headingsTop, bodyTop, eventLeft, eventTop, eventHeight, padding, gap, note, width, height: bodyTop + bodyHeight + gap + note.height + BOW.inset };
}
export function RiskBowTieBody({ layout: l, options }) {
  const theme = useTheme(), accent = options.accent ?? theme.colors.accent, eventFill = accentTint(accent, theme);
  const leftPath = BOW.inset, leftControl = leftPath + l.pathWidth + BOW.routeGap;
  const rightControl = l.eventLeft + l.focalWidth + BOW.routeGap, rightPath = rightControl + l.controlWidth + BOW.routeGap;
  const headingX = [leftPath, leftControl, rightControl, rightPath];
  return <g>
    <Surface x={l.eventLeft} y={BOW.inset} width={l.focalWidth} height={l.hazard.height + l.padding * 2} fill={theme.colors.soft} />
    <TitleBlock titleBlock={l.hazard} x={l.eventLeft + l.padding} y={BOW.inset + l.padding} />
    <Connector x1={l.eventLeft + l.focalWidth / 2} y1={BOW.inset + l.hazard.height + l.padding * 2} x2={l.eventLeft + l.focalWidth / 2} y2={l.eventTop} />
    <Surface x={l.eventLeft} y={l.eventTop} width={l.focalWidth} height={l.eventHeight} fill={eventFill} border={false} />
    <TitleBlock titleBlock={l.event} eyebrowColor={textOn(eventFill)} x={l.eventLeft + l.padding} y={l.eventTop + l.padding} />
    {l.headings.map((heading, index) => <g key={index}><Surface x={headingX[index]} y={l.headingsTop} width={index === 0 || index === 3 ? l.pathWidth : l.controlWidth} height={heading.height} border={false} /><TextLines textLines={heading} x={headingX[index]} y={l.headingsTop} textColor={theme.colors.muted} /></g>)}
    {l.sides.map((side, sideIndex) => <g key={side.role}>
      {side.empty && <g><Surface x={sideIndex ? rightPath : leftPath} y={l.bodyTop + (l.bodyHeight - side.empty.height) / 2} width={l.pathWidth} height={side.empty.height} border={false} /><TextLines textLines={side.empty} x={sideIndex ? rightPath : leftPath} y={l.bodyTop + (l.bodyHeight - side.empty.height) / 2} textColor={theme.colors.muted} /></g>}
      {side.paths.map((path, index) => {
        const pathX = sideIndex ? rightPath : leftPath, controlX = sideIndex ? rightControl : leftControl;
        const y = l.bodyTop + l.bodyHeight / 2 + (index - (side.paths.length - 1) / 2) * l.pitch;
        const port = l.eventTop + (index + 1) * l.eventHeight / (side.paths.length + 1);
        const barrierHeight = path.barrier ? path.barrier.height + l.padding : 0;
        return <g key={path.id}>
          {path.barrier ? <g>
            <Connector x1={sideIndex ? controlX + l.controlWidth : pathX + l.pathWidth} y1={y} x2={sideIndex ? pathX : controlX} y2={y} head />
            <Surface x={controlX} y={y - barrierHeight / 2} width={l.controlWidth} height={barrierHeight} />
            <TextLines textLines={path.barrier} x={controlX + (l.controlWidth - path.barrier.width) / 2} y={y - path.barrier.height / 2} />
          </g> : <g>
            <Connector x1={sideIndex ? controlX : pathX + l.pathWidth} y1={y} x2={sideIndex ? pathX : controlX + l.controlWidth} y2={y} dash="dashed" head />
            <Surface x={controlX} y={y + l.gap / 2} width={l.controlWidth} height={path.missing.height} border={false} />
            <TextLines textLines={path.missing} x={controlX + (l.controlWidth - path.missing.width) / 2} y={y + l.gap / 2} textColor={theme.colors.muted} />
          </g>}
          <Connector x1={sideIndex ? l.eventLeft + l.focalWidth : controlX + l.controlWidth} y1={sideIndex ? port : y} x2={sideIndex ? controlX : l.eventLeft} y2={sideIndex ? y : port} route="curve" orientation="horizontal" head />
          <Surface x={pathX} y={y - path.text.height / 2} width={l.pathWidth} height={path.text.height} border={false} />
          <TextLines textLines={path.text} x={pathX} y={y - path.text.height / 2} />
        </g>;
      })}
    </g>)}
    <Surface x={BOW.inset} y={l.height - BOW.inset - l.note.height} width={l.width - BOW.inset * 2} height={l.note.height} border={false} />
    <TextLines textLines={l.note} x={l.width / 2} y={l.height - BOW.inset - l.note.height} anchor="middle" textColor={theme.colors.muted} />
  </g>;
}

import React from "react";
import { englishLabels, TYPE_SCALE, styleText, StyleSolid, TextLines, Connector, wrapLines, amountFormatter, itemColors, mixHex, styleGeometry, useTheme, evenCeil, roundCoordinate, TextFitError } from "svgdiagram-ai/kit";
const TAPER = Object.freeze({ maximumHeight: 220, minimumPitch: 156, depthX: 32, depthY: -19, headingGap: 8, datumGap: 18, margin: 16 });
export function layoutTaperSections(parameters, measureText, options = {}, localize = englishLabels) {
 const format = amountFormatter(parameters.stages.map(({ value }) => value), undefined, localize.language);
 const labels = parameters.stages.map((stage) => ({ ...stage, titleBlock: wrapLines(stage.title, { style: styleText(options).title, maxWidth: 132, wordCap: Infinity, measureText }), valueBlock: wrapLines(format(stage.value), { style: TYPE_SCALE.display, maxWidth: 132, wordCap: Infinity, measureText }) }));
 const unit = wrapLines(parameters.unit, { style: TYPE_SCALE.body, maxWidth: 240, wordCap: Infinity, measureText });
 const labelHeight = Math.max(...labels.map(({ titleBlock, valueBlock }) => titleBlock.height + TAPER.headingGap + valueBlock.height));
 const pitch = evenCeil(Math.max(TAPER.minimumPitch, ...labels.map(({ titleBlock, valueBlock }) => Math.max(titleBlock.width, valueBlock.width) + 24)));
 const extent = parameters.stages[0].value ? TAPER.maximumHeight : 0, top = TAPER.margin + labelHeight + TAPER.datumGap - TAPER.depthY, centerY = top + extent / 2;
 const sections = labels.map((stage, index) => { const height = parameters.stages[0].value ? roundCoordinate(stage.value / parameters.stages[0].value * extent) : 0; if (stage.value > 0 && height < 2) throw new TextFitError("A positive cohort section falls below two represented pixels on its common count scale"); return { ...stage, x: TAPER.margin + pitch / 2 + index * pitch, top: centerY - height / 2, bottom: centerY + height / 2, height }; });
 const segments = sections.slice(0, -1).map((left, index) => { const right = sections[index + 1]; if (!left.height && !right.height) return null; const upperLeft = [left.x, left.top], upperRight = [right.x, right.top], back = ([x, y]) => [x + TAPER.depthX, y + TAPER.depthY]; const front = right.height ? [upperLeft, upperRight, [right.x, right.bottom], [left.x, left.bottom]] : [upperLeft, upperRight, [left.x, left.bottom]]; const sides = [{ facing: "left", points: front }]; if (index === sections.length - 2 && right.height) sides.push({ facing: "right", points: [upperRight, back(upperRight), back([right.x, right.bottom]), [right.x, right.bottom]] }); return { top: [upperLeft, back(upperLeft), back(upperRight), upperRight], sides }; });
 const unitY = centerY + extent / 2 + 18;
 return { sections, segments, unit, centerY, unitY, width: Math.max(unit.width + TAPER.margin * 2, sections.at(-1).x + pitch / 2 + TAPER.depthX + TAPER.margin), height: evenCeil(unitY + unit.height + TAPER.margin) };
}
export function TaperSectionsBody({ layout: l }) {
 const theme = useTheme(), colors = itemColors(l.segments.length, { colors: "palette", palette: theme.colors.palette }), treatment = styleGeometry({ cardFill: "solid", borderWeight: "none", shadow: "none" });
 return <g>
  {l.segments.map((faces, index) => faces && <StyleSolid key={index} faces={faces} color={mixHex(colors[index], theme.colors.surface, .55)} treatment={treatment} />)}
  <Connector x1={l.sections[0].x} x2={l.sections.at(-1).x} y1={l.centerY} y2={l.centerY} lineWidth={1} lineOpacity={.3} />
  {l.sections.map((section, index) => <g key={index}>
   <TextLines textLines={section.titleBlock} x={section.x} y={TAPER.margin} anchor="middle" /><TextLines textLines={section.valueBlock} x={section.x} y={TAPER.margin + section.titleBlock.height + TAPER.headingGap} anchor="middle" />
   <Connector x1={section.x} x2={section.x} y1={TAPER.margin + section.titleBlock.height + TAPER.headingGap + section.valueBlock.height + 6} y2={section.top - 3} lineWidth={1} />
   {section.height > 0 && <Connector x1={section.x} x2={section.x} y1={section.top} y2={section.bottom} lineWidth={1} lineOpacity={.6} />}
   <circle cx={section.x} cy={section.top} r={3} fill={theme.colors.surface} stroke={theme.colors.accent} strokeWidth={1.5} />
  </g>)}
  <TextLines textLines={l.unit} x={l.width / 2} y={l.unitY} anchor="middle" />
 </g>;
}

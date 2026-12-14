import React from "react";
import { Connector, StyleCard, StyleShape, Surface, TextLines, TYPE_SCALE, cardShadowReach, evenCeil, styleGeometry, styleText, useTheme, wrapEyebrow, wrapLines } from "svgdiagram-ai/kit";

// Column widths are minimums; padding and gaps grow by SPACING_STEP per spacing step beyond compact.
const SEAM = Object.freeze({ padding: 16, gap: 14, aspectWidth: 102, stateWidth: 180, changeWidth: 166, point: 18, headingGap: 12, wordCap: 320 });
const SPACING_STEP = 4;

function seamTreatment(options) {
  const geometry = styleGeometry({ ...options, cardFill: "tinted" });
  const step = geometry.spacing * SPACING_STEP;
  return { geometry, band: styleGeometry({ ...options, cardFill: "neutral", shadow: "none" }), text: styleText(options), padding: SEAM.padding + step, gap: SEAM.gap + step, shadow: cardShadowReach(options) };
}

export function layoutInterventionSeams(parameters, measureText, options) {
  const treatment = seamTreatment(options);
  const { padding, gap, text } = treatment;
  const titleCap = SEAM.wordCap * treatment.geometry.textScale;
  const changeMin = evenCeil(SEAM.changeWidth * treatment.geometry.textScale);
  const rows = parameters.rows.map(row => ({
    aspect: wrapLines(row.aspect, { maxWidth: SEAM.aspectWidth, wordCap: SEAM.wordCap, style: TYPE_SCALE.smallStrong, measureText }),
    before: wrapLines(row.before, { maxWidth: SEAM.stateWidth, wordCap: SEAM.wordCap, style: text.description, measureText }),
    title: wrapLines(row.title, { maxWidth: changeMin - padding * 2, wordCap: titleCap, style: text.title, measureText }),
    after: wrapLines(row.after, { maxWidth: SEAM.stateWidth, wordCap: SEAM.wordCap, style: text.description, measureText }),
  }));
  const headings = [parameters.beforeLabel, parameters.center, parameters.afterLabel].map(label => wrapEyebrow(label, { maxWidth: SEAM.stateWidth, measureText }));
  const aspectWidth = evenCeil(Math.max(SEAM.aspectWidth, ...rows.map(row => row.aspect.width)));
  const stateWidth = evenCeil(Math.max(SEAM.stateWidth, headings[0].width, headings[2].width, ...rows.flatMap(row => [row.before.width, row.after.width])));
  const changeWidth = evenCeil(Math.max(changeMin, headings[1].width + padding * 2, ...rows.map(row => row.title.width + padding * 2)));
  const beforeX = padding + aspectWidth + gap;
  const changeX = beforeX + stateWidth + padding * 2;
  const afterX = changeX + changeWidth + SEAM.point;
  const width = afterX + stateWidth + padding * 2;
  const headerHeight = Math.max(...headings.map(heading => heading.height)) + padding * 2;
  const pitch = evenCeil(Math.max(...rows.flatMap(row => [row.aspect.height, row.before.height, row.title.height, row.after.height])) + padding * 2);
  rows.forEach((row, index) => { row.y = headerHeight + SEAM.headingGap + index * (pitch + gap); row.height = pitch; });
  return { treatment, rows, headings, aspectWidth, stateWidth, changeWidth, beforeX, changeX, afterX, width, headerHeight, height: rows.at(-1).y + pitch + Math.max(padding, treatment.shadow) };
}

export function InterventionSeamsBody({ layout, options }) {
  const theme = useTheme();
  const accent = options.accent ?? theme.colors.accent;
  const { treatment } = layout;
  const { padding, gap } = treatment;
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={theme.colors.soft} border={false} />
    <Surface x={layout.beforeX} y={0} width={layout.width - layout.beforeX} height={layout.headerHeight} />
    {layout.headings.map((heading, index) => <TextLines key={index} textLines={heading} x={[layout.beforeX + padding, layout.changeX + layout.changeWidth / 2, layout.afterX + padding][index]} y={(layout.headerHeight - heading.height) / 2} anchor={index === 1 ? "middle" : "start"} textColor={theme.colors.muted} />)}
    {layout.rows.map((row, index) => {
      const middle = row.y + row.height / 2;
      const points = [[layout.changeX, row.y], [layout.changeX + layout.changeWidth, row.y], [layout.afterX, middle], [layout.changeX + layout.changeWidth, row.y + row.height], [layout.changeX, row.y + row.height], [layout.changeX + SEAM.point, middle]];
      return <g key={index}>
        <TextLines textLines={row.aspect} x={padding} y={middle - row.aspect.height / 2} textColor={theme.colors.strong} />
        <Connector x1={layout.beforeX - gap / 2} y1={row.y + 6} x2={layout.beforeX - gap / 2} y2={row.y + row.height - 6} lineWidth={1.5} />
        <StyleCard x={layout.beforeX} y={row.y} width={layout.width - layout.beforeX} height={row.height} treatment={treatment.band}>
          <TextLines textLines={row.before} x={layout.beforeX + padding} y={middle - row.before.height / 2} />
          <TextLines textLines={row.after} x={layout.afterX + padding} y={middle - row.after.height / 2} />
        </StyleCard>
        <StyleShape points={points} color={accent} treatment={treatment.geometry}>
          <TextLines textLines={row.title} x={layout.changeX + SEAM.point + (layout.changeWidth - SEAM.point) / 2} y={middle - row.title.height / 2} anchor="middle" />
        </StyleShape>
      </g>;
    })}
  </g>;
}

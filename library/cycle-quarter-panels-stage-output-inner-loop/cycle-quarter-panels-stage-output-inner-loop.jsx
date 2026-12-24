import React from "react";
import { englishLabels, Badge, Connector, Marker, StyleShape, Surface, TextLines, TYPE_SCALE, badgeDimensions, cardShadowReach, evenCeil, pointOnCircle, styleGeometry, styleText, useTheme, wrapEyebrow, wrapLines } from "svgdiagram-ai/kit";

// Padding grows by SPACING_STEP per spacing step beyond compact.
const SPACING_STEP = 4;
const FIELD = Object.freeze({ padding: 16, gap: 18, textWidth: 182, wordCap: 300, badgeGap: 10, contentGap: 9, hubPadding: 10, loopGap: 18, headReach: 6, arcGap: 12 });
const ANGLES = Object.freeze([315, 405, 495, 585]);

export function layoutQuarterLoop(center, stages, outputs, measureText, options, localize = englishLabels) {
  const treatment = styleGeometry({ ...options, cardFill: "tinted" }), text = styleText(options);
  const padding = FIELD.padding + treatment.spacing * SPACING_STEP, shadow = cardShadowReach(options);
  const textWidth = FIELD.textWidth * treatment.textScale, wordCap = FIELD.wordCap * treatment.textScale;
  const badgeSize = badgeDimensions(treatment.icon).badgeSize;
  const question = wrapLines(center, { maxWidth: 94, wordCap: 240, style: TYPE_SCALE.smallStrong, measureText });
  const hubRadius = evenCeil(Math.hypot(question.width / 2, question.height / 2) + FIELD.hubPadding);
  const radius = hubRadius + FIELD.loopGap;
  const notch = evenCeil(Math.SQRT2 * (radius + FIELD.headReach + 10) - FIELD.gap);
  const outputHeading = wrapEyebrow(localize("Output"), { maxWidth: textWidth, measureText });
  const fields = stages.map(stage => {
    const title = wrapLines(stage.title, { maxWidth: textWidth, wordCap, style: text.title, measureText });
    const action = wrapLines(stage.description, { maxWidth: textWidth, wordCap, style: text.description, measureText });
    const output = wrapLines(outputs.find(record => record.stage === stage.id).title, { maxWidth: textWidth, wordCap, style: TYPE_SCALE.smallStrong, measureText });
    const headingHeight = Math.max(title.height, badgeSize);
    return { title, action, output, headingHeight, contentHeight: headingHeight + action.height + outputHeading.height + output.height + FIELD.contentGap * 3 };
  });
  const contentWidth = Math.max(textWidth, ...fields.flatMap(field => [field.title.width + badgeSize + FIELD.badgeGap, field.action.width, field.output.width]));
  const panelWidth = evenCeil(contentWidth + padding * 2 + notch / 2);
  const panelHeight = evenCeil(Math.max(...fields.map(field => field.contentHeight)) + padding * 2 + notch / 2);
  const cx = panelWidth + FIELD.gap / 2, cy = panelHeight + FIELD.gap / 2;
  const width = panelWidth * 2 + FIELD.gap + shadow;
  const height = panelHeight * 2 + FIELD.gap + shadow;
  const positions = [[0, 0], [panelWidth + FIELD.gap, 0], [panelWidth + FIELD.gap, panelHeight + FIELD.gap], [0, panelHeight + FIELD.gap]];
  fields.forEach((field, i) => {
    const [x, y] = positions[i];
    const right = i === 1 || i === 2, bottom = i > 1;
    field.x = x; field.y = y;
    field.textX = x + padding + (right ? notch / 2 : 0);
    field.textY = y + padding + (bottom ? notch / 2 : 0);
    const corners = [[x, y], [x + panelWidth, y], [x + panelWidth, y + panelHeight], [x, y + panelHeight]];
    const inner = [2, 3, 0, 1][i];
    field.points = corners.flatMap((corner, index) => {
      if (index !== inner) return [corner];
      const previous = corners[(index + 3) % 4], next = corners[(index + 1) % 4];
      return [[corner[0] + Math.sign(previous[0] - corner[0]) * notch, corner[1] + Math.sign(previous[1] - corner[1]) * notch], [corner[0] + Math.sign(next[0] - corner[0]) * notch, corner[1] + Math.sign(next[1] - corner[1]) * notch]];
    });
    field.marker = pointOnCircle({ cx, cy, radius, angle: ANGLES[i] });
  });
  return { treatment, width, height, fields, question, hubRadius, radius, cx, cy, outputHeading, badgeSize };
}

// Reads the field's own theme, so its text stays readable on any field fill.
function FieldContent({ field, stage, layout, accent }) {
  const { colors } = useTheme(), { treatment, badgeSize, outputHeading } = layout;
  const actionY = field.textY + field.headingHeight + FIELD.contentGap, outputHeadingY = actionY + field.action.height + FIELD.contentGap;
  return <g>
    <Badge icon={stage.icon} size={treatment.icon} shape={treatment.iconShape} radius={treatment.iconRadius} shell={treatment.shell} variant={treatment.options.iconPaint} x={field.textX} y={field.textY + (field.headingHeight - badgeSize) / 2} color={accent} />
    <TextLines textLines={field.title} x={field.textX + badgeSize + FIELD.badgeGap} y={field.textY + (field.headingHeight - field.title.height) / 2} textColor={colors.strong} />
    <TextLines textLines={field.action} x={field.textX} y={actionY} />
    <TextLines textLines={outputHeading} x={field.textX} y={outputHeadingY} textColor={colors.muted} />
    <TextLines textLines={field.output} x={field.textX} y={outputHeadingY + outputHeading.height + FIELD.contentGap} textColor={colors.strong} />
  </g>;
}

export function QuarterLoopBody({ layout, stages, options }) {
  const theme = useTheme();
  const accent = options.accent ?? theme.colors.accent;
  const { treatment } = layout;
  return <g>
    {layout.fields.map((field, i) => <StyleShape key={stages[i].id} points={field.points} color={accent} treatment={treatment}>
      <FieldContent field={field} stage={stages[i]} layout={layout} accent={accent} />
    </StyleShape>)}
    {layout.fields.map((field, i) => <g key={i}>
      <Connector route="arc" arc={{ cx: layout.cx, cy: layout.cy, radius: layout.radius, start: ANGLES[i] + FIELD.arcGap, end: ANGLES[i] + 90 - FIELD.arcGap }} lineWidth={treatment.lineWidth} dash={treatment.dash} head headStyle="open" />
      <Marker x={field.marker[0]} y={field.marker[1]} size="sm" color={accent} />
    </g>)}
    <Surface x={layout.cx - layout.hubRadius} y={layout.cy - layout.hubRadius} width={layout.hubRadius * 2} height={layout.hubRadius * 2} radius="full" />
    <TextLines textLines={layout.question} x={layout.cx} y={layout.cy - layout.question.height / 2} anchor="middle" textColor={theme.colors.strong} />
  </g>;
}

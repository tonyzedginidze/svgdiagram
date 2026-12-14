import React from 'react';
import { loadFont } from '../fonts/load-font.js';
import { renderBodyMarkup, diagramContent, composeDiagram } from '../export/compose-diagram.js';
import { withTheme } from '../themes/theme-context.js';
import { StyleCard } from '../stable/style-card.jsx';
import { Badge } from '../primitives/badge.jsx';
import { TextLines } from '../primitives/text-lines.jsx';
import { wrapLines } from '../text/text-blocks.js';
import { styleGeometry, styleText } from '../stable/design-styles.js';
import { normalizeStyleSettings, resolveRuntimeStyle } from './style-presets.js';

export async function renderStylePreview(input) {
  const settings = normalizeStyleSettings(input);
  const theme = resolveRuntimeStyle(settings);
  const { measureText } = await loadFont(settings.fontId);
  const treatment = styleGeometry(settings.options);
  const text = styleText(settings.options);
  const body = <g>{['Plan', 'Launch'].map((label, index) => {
    const x = index * 170;
    const color = settings.palette[settings.options.colors === 'palette' ? index % settings.palette.length : 0];
    return <StyleCard key={label} x={x} y={0} width={160} height={110} color={color} treatment={treatment}>
      <Badge x={x + 16} y={14} size="md" icon={index ? 'tabler:rocket' : 'tabler:calendar'} color={color} shape={settings.options.iconShape === 'hexagon' ? 'hexagon' : 'square'} radius={treatment.iconRadius} shell={treatment.shell} />
      <TextLines x={x + 16} y={65} textLines={wrapLines(label, { style: text.title, maxWidth: 120, measureText })} />
    </StyleCard>;
  })}</g>;
  const content = diagramContent({ fontId: settings.fontId, width: 330, height: 110, markup: renderBodyMarkup(withTheme(theme, body)), text: {} });
  return (await composeDiagram(content, { padding: 10, background: settings.appearance === 'dark' ? '#0f172a' : '#ffffff' })).svg;
}

import React from "react";
import {
  BADGE_SIZES, Badge, Connector, StylePersonCard, Surface, TextLines,
  evenCeil, itemColors, measureAvatar, personAvatar, personText, styleGeometry, styleText,
  useTheme, wrapLines, wrapTitleBlock, cardShadowReach,
} from "svgdiagram-ai/kit";

const TEXT = Object.freeze({ minWidth: 124, maxWidth: 184, wordCap: 460 });
const HEADER = Object.freeze({ maxWidth: 216, wordCap: 480 });
const LINKS = Object.freeze({ clearance: 8, levelGap: 64 });

export function layoutDepartments({ leader, departments, members }, measureText, options) {
  const treatment = styleGeometry(options), style = styleText(options);
  const shadow = cardShadowReach(options);
  const avatarSize = BADGE_SIZES[treatment.icon].badgeSize;
  const people = [leader, ...members];
  const avatars = people.map(person => measureAvatar(personAvatar(person), { size: treatment.icon, measureText }));
  const blocks = people.map(person => wrapTitleBlock(personText(person), { maxWidth: TEXT.maxWidth, wordCap: TEXT.wordCap * treatment.textScale, measureText, style }));
  const textWidth = evenCeil(Math.max(TEXT.minWidth, ...blocks.map(block => block.width)));
  const textHeight = Math.max(...blocks.map(block => block.height));
  const contentWidth = treatment.centered ? Math.max(avatarSize, textWidth) : avatarSize + treatment.gap + textWidth;
  const contentHeight = treatment.centered ? avatarSize + treatment.gap + textHeight : Math.max(avatarSize, textHeight);
  const rowWidth = evenCeil(contentWidth + treatment.padding * 2 + shadow);
  const rowHeight = evenCeil(contentHeight + treatment.padding * 2 + shadow);
  const labels = departments.map(department => wrapLines(department.name, { maxWidth: HEADER.maxWidth, wordCap: HEADER.wordCap * treatment.textScale, measureText, style: style.title }));
  const headerWidth = Math.max(...labels.map(label => avatarSize + treatment.gap + label.width));
  const headerHeight = evenCeil(Math.max(avatarSize, ...labels.map(label => label.height)));
  const panelWidth = evenCeil(Math.max(rowWidth, headerWidth) + treatment.padding * 2);
  const rows = departments.map(department => members.map((member, index) => ({ person: member, block: blocks[index + 1], avatar: avatars[index + 1] })).filter(row => row.person.department === department.name));
  const rowGap = treatment.gap;
  const most = Math.max(...rows.map(group => group.length));
  const panelHeight = treatment.padding * 2 + headerHeight + treatment.gap + most * rowHeight + (most - 1) * rowGap;
  const panelGap = treatment.gap * 2;
  const width = departments.length * panelWidth + (departments.length - 1) * panelGap;
  const panelTop = rowHeight + LINKS.levelGap + treatment.gap;
  const panels = departments.map((department, index) => {
    const left = index * (panelWidth + panelGap);
    const rowsTop = panelTop + treatment.padding + headerHeight + treatment.gap;
    return { department, left, label: labels[index], rows: rows[index].map((row, rowIndex) => ({ ...row, left: left + (panelWidth - rowWidth) / 2, top: rowsTop + rowIndex * (rowHeight + rowGap) })) };
  });
  return {
    width, height: panelTop + panelHeight, treatment, shadow, avatarSize, rowWidth, rowHeight,
    panelTop, panelWidth, panelHeight, headerHeight, panels,
    leader: { person: leader, block: blocks[0], avatar: avatars[0], left: (width - rowWidth) / 2, top: 0 },
    busY: rowHeight + (panelTop - rowHeight) / 2,
  };
}

function Department({ panel, layout, color, options }) {
  const theme = useTheme();
  const { panelTop, panelWidth, panelHeight, headerHeight, treatment, avatarSize } = layout;
  const y = panelTop + treatment.padding + headerHeight / 2;
  const headerWidth = avatarSize + treatment.gap + panel.label.width;
  const x = treatment.centered ? panel.left + (panelWidth - headerWidth) / 2 : panel.left + treatment.padding;
  return <g>
    <Surface x={panel.left} y={panelTop} width={panelWidth} height={panelHeight} fill={theme.colors.soft} border={false} finish="flat" lift={false} />
    <Badge icon={panel.department.icon} size={treatment.icon} x={x} y={y - avatarSize / 2} radius={treatment.iconRadius} shape={treatment.iconShape} shell={treatment.shell} color={color} />
    <TextLines textLines={panel.label} x={x + avatarSize + treatment.gap} y={y - panel.label.height / 2} />
    {panel.rows.map((row, index) => <StylePersonCard key={index} avatar={row.avatar} titleBlock={row.block} x={row.left} y={row.top} width={layout.rowWidth} height={layout.rowHeight} color={color} treatment={treatment} avatarShape={options.avatarShape} />)}
  </g>;
}

export function DepartmentsBody({ layout, options }) {
  const theme = useTheme();
  const colors = itemColors(layout.panels.length, { ...options, palette: options.palette || theme.colors.palette });
  const cx = layout.width / 2;
  const first = layout.panels[0].left + layout.panelWidth / 2, last = layout.panels.at(-1).left + layout.panelWidth / 2;
  const line = { lineWidth: layout.treatment.lineWidth, dash: layout.treatment.dash };
  return <g>
    <Connector x1={cx} y1={layout.rowHeight + LINKS.clearance} x2={cx} y2={layout.busY} {...line} />
    <Connector x1={first} y1={layout.busY} x2={last} y2={layout.busY} {...line} />
    {layout.panels.map((panel, index) => <Connector key={index} x1={panel.left + layout.panelWidth / 2} y1={layout.busY} x2={panel.left + layout.panelWidth / 2} y2={layout.panelTop - LINKS.clearance} {...line} />)}
    <StylePersonCard avatar={layout.leader.avatar} titleBlock={layout.leader.block} x={layout.leader.left} y={layout.leader.top} width={layout.rowWidth} height={layout.rowHeight} color={options.accent || theme.colors.accent} treatment={layout.treatment} avatarShape={options.avatarShape} />
    {layout.panels.map((panel, index) => <Department key={panel.department.name} panel={panel} layout={layout} color={colors[index]} options={options} />)}
  </g>;
}

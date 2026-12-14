import React from "react";
import { Avatar, BADGE_SIZES, Pill, StyleCard, Surface, TextLines, TitleBlock, evenCeil, flowRows, gridCells, itemColors, measureAvatar, measurePill, personAvatar, personText, roundCoordinate, stackOffsets, styleGeometry, styleText, useTheme, wrapLines, wrapTitleBlock, cardShadowReach } from "svgdiagram-ai/kit";
const CONTENT = Object.freeze({ width: 210, wordCap: 440, pillGap: 6 });
export function layoutProfileCards(people, measureText, options) {
  const treatment = styleGeometry(options);
  const style = styleText(options);
  const avatarSize = BADGE_SIZES[treatment.icon].badgeSize;
  const shadow = cardShadowReach(options);
  const measured = people.map(person => {
    const avatar = measureAvatar(personAvatar(person), { size: treatment.icon, measureText });
    const title = wrapTitleBlock(personText(person), { maxWidth: CONTENT.width, wordCap: CONTENT.wordCap * treatment.textScale, measureText, style });
    const description = person.description === undefined ? undefined : wrapLines(person.description, { style: style.description, maxWidth: CONTENT.width, wordCap: CONTENT.wordCap, measureText });
    const pills = (person.tags || []).map(tag => measurePill(tag, { measureText }));
    return { avatar, title, description, pills, textHeight: title.height + (description ? treatment.gap + description.height : 0) };
  });
  const contentWidth = evenCeil(Math.max(CONTENT.width, avatarSize, ...measured.map(p => Math.max(p.title.width, p.description?.width || 0, ...p.pills.map(pill => pill.width)))));
  const cardWidth = contentWidth + treatment.padding * 2 + shadow;
  const persons = measured.map(person => ({ ...person, tags: flowRows(person.pills, { maxWidth: contentWidth, gap: CONTENT.pillGap, rowHeight: person.pills[0]?.height || 0 }) }));
  const grid = gridCells(people.length, options.columns);
  const textTop = avatarSize / 2 + treatment.gap;
  const rowHeights = Array.from({ length: grid.rows }, (_, row) => evenCeil(textTop + treatment.padding + shadow + Math.max(...persons.flatMap((p, i) => grid.cells[i].row === row ? [p.textHeight + (p.tags.lines.length ? treatment.gap + p.tags.height : 0)] : []))));
  const tops = stackOffsets(rowHeights, treatment.gap + avatarSize / 2);
  const items = grid.cells.map(({ row, column }, index) => {
    const x = treatment.padding + column * (cardWidth + treatment.gap);
    const y = treatment.padding + avatarSize / 2 + tops[row];
    return { x, y, row, height: rowHeights[row], avatarX: x + (treatment.centered ? (cardWidth - shadow - avatarSize) / 2 : treatment.padding), avatarY: y - avatarSize / 2, person: persons[index] };
  });
  return { width: treatment.padding * 2 + grid.columns * cardWidth + (grid.columns - 1) * treatment.gap, height: items.at(-1).y + rowHeights.at(-1) + treatment.padding, items, grid, rowHeights, contentWidth, cardWidth, textTop, avatarSize, shadow, treatment };
}
function ProfileCard({ item, layout, color, options }) {
  const { person } = item;
  const { treatment, shadow } = layout;
  const center = item.x + (layout.cardWidth - shadow) / 2;
  const textX = treatment.centered ? center : item.x + treatment.padding;
  const anchor = treatment.centered ? "middle" : "start";
  const textY = item.y + layout.textTop;
  const tagsY = item.y + item.height - shadow - treatment.padding - person.tags.height;
  return <StyleCard x={item.x} y={item.y} width={layout.cardWidth} height={item.height} color={color} treatment={treatment}>
    <Avatar avatar={person.avatar} x={roundCoordinate(item.avatarX)} y={roundCoordinate(item.avatarY)} shape={options.avatarShape} shell={treatment.shell} color={color} />
    <TitleBlock titleBlock={person.title} x={textX} y={textY} anchor={anchor} />
    {person.description && <TextLines textLines={person.description} x={textX} y={textY + person.title.height + treatment.gap} anchor={anchor} />}
    {person.tags.lines.flatMap(line => line.items.map(({ item: pill, x }, index) => <Pill key={`${line.y}-${index}`} pill={pill} x={roundCoordinate(item.x + treatment.padding + (treatment.centered ? (layout.contentWidth - line.width) / 2 : 0) + x)} y={tagsY + line.y} color={color} variant="outline" />))}
  </StyleCard>;
}
export function ProfileCardsBody({ people, layout, options }) {
  const theme = useTheme();
  const colors = itemColors(people.length, { ...options, palette: options.palette || theme.colors.palette });
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={theme.colors.soft} border={false} finish="flat" lift={false} />
    {layout.items.map((item, index) => <ProfileCard key={index} item={item} layout={layout} color={colors[index]} options={options} />)}
  </g>;
}

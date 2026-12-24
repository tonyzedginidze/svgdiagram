import React from "react";
import {
  englishLabels,
  BULLET,
  BULLET_GEOMETRY,
  Badge,
  Bracket,
  Bullet,
  Divider,
  Surface,
  TextLines,
  TYPE_SCALE,
  accentPaint,
  accentTint,
  badgeDimensions,
  evenCeil,
  measureBracket,
  mixHex,
  roundCoordinate,
  roundedPolygonPath,
  scopedId,
  seriesColors,
  styleGeometry,
  textOn,
  useTheme,
  wordFitWidth, wrapLines,
} from "svgdiagram-ai/kit";

// Canonical Osterwalder Business Model Canvas blocks in fixed structural roles.
export const BMC_BLOCKS = Object.freeze([
  Object.freeze({ id: "key-partners", title: "Key Partners", icon: "tabler:users-group", role: "infrastructure" }),
  Object.freeze({ id: "key-activities", title: "Key Activities", icon: "tabler:settings", role: "infrastructure" }),
  Object.freeze({ id: "key-resources", title: "Key Resources", icon: "tabler:box", role: "infrastructure" }),
  Object.freeze({ id: "value-propositions", title: "Value Propositions", icon: "tabler:diamond", role: "value" }),
  Object.freeze({ id: "customer-relationships", title: "Customer Relationships", icon: "tabler:heart-handshake", role: "market" }),
  Object.freeze({ id: "channels", title: "Channels", icon: "tabler:truck-delivery", role: "market" }),
  Object.freeze({ id: "customer-segments", title: "Customer Segments", icon: "tabler:users", role: "market" }),
  Object.freeze({ id: "cost-structure", title: "Cost Structure", icon: "tabler:receipt", role: "cost" }),
  Object.freeze({ id: "revenue-streams", title: "Revenue Streams", icon: "tabler:coins", role: "revenue" }),
]);

export const BMC_BLOCK_IDS = Object.freeze(BMC_BLOCKS.map((entry) => entry.id));

// Measured geometry constants for the nine-block architectural canvas.
const CANVAS = Object.freeze({
  padX: 16,
  padY: 16,
  colGap: 10,
  stackGap: 10,
  crestRise: 10,
  crestChamfer: 10,
  colWidth: 174,
  trussGapTop: 8,
  trussGapBottom: 8,
  fulcrumHalf: 6,
  fulcrumClearance: 12,
});

// Internal card typography and padding dimensions.
const BLOCK = Object.freeze({
  padX: 12,
  padY: 10,
  headerPadX: 10,
  headerPadY: 8,
  iconGap: 8,
  pointGap: 6,
  bottomColumnGap: 20,
  minUpperHeight: 280,
  minBottomHeight: 112,
});

function measureBlockContent(entry, { width, twoColumns, measureText, titleStyle }, localize) {
  const badgeSize = badgeDimensions("sm").badgeSize;
  const headerTextWidth = width - BLOCK.headerPadX * 2 - badgeSize - BLOCK.iconGap;
  const titleLines = wrapLines(entry.title, {
    style: titleStyle,
    maxWidth: headerTextWidth,
    wordCap: headerTextWidth,
    measureText,
  });
  const headerHeight = Math.max(badgeSize, titleLines.height) + BLOCK.headerPadY * 2;

  const bulletIndent = BULLET_GEOMETRY.dot.width + BULLET.gap;
  const innerWidth = width - BLOCK.padX * 2;

  if (!entry.points.length) {
    const emptyText = wrapLines(localize("Not specified"), {
      style: TYPE_SCALE.small,
      maxWidth: innerWidth,
      measureText,
    });
    return {
      ...entry,
      titleLines,
      headerHeight,
      columns: [[{ text: emptyText, empty: true }]],
      columnWidth: innerWidth,
      contentHeight: emptyText.height,
      minHeight: evenCeil(headerHeight + BLOCK.padY * 2 + emptyText.height),
    };
  }

  const colCount = twoColumns && entry.points.length > 1 ? 2 : 1;
  const columnWidth = colCount === 2 ? Math.floor((innerWidth - BLOCK.bottomColumnGap) / 2) : innerWidth;
  const textMaxWidth = columnWidth - bulletIndent;

  const measuredPoints = entry.points.map((point) => ({
    text: wrapLines(point, {
      style: TYPE_SCALE.small,
      maxWidth: textMaxWidth,
      wordCap: textMaxWidth,
      measureText,
    }),
    empty: false,
  }));

  const splitAt = colCount === 2 ? Math.ceil(measuredPoints.length / 2) : measuredPoints.length;
  const columns =
    colCount === 2
      ? [measuredPoints.slice(0, splitAt), measuredPoints.slice(splitAt)]
      : [measuredPoints];

  const columnHeight = (items) =>
    items.reduce((sum, item) => sum + item.text.height, 0) + Math.max(0, items.length - 1) * BLOCK.pointGap;
  const contentHeight = Math.max(...columns.map(columnHeight));

  return {
    ...entry,
    titleLines,
    headerHeight,
    columns,
    columnWidth,
    contentHeight,
    minHeight: evenCeil(headerHeight + BLOCK.padY * 2 + contentHeight),
  };
}

export function layout(parameters, measureText, options = {}, localize = englishLabels) {
  const geometry = styleGeometry(options);
  const spacing = geometry.spacing ?? 1;
  const scale = Math.min(1.18, geometry.textScale);
  const titleStyle = {
    ...TYPE_SCALE.bodyStrong,
    size: Math.round(13 * scale),
    lineSpacing: Math.round(17 * scale),
  };

  const padX = CANVAS.padX + spacing * 2;
  const padY = CANVAS.padY + spacing * 2;
  const colGap = CANVAS.colGap + spacing * 2;
  const stackGap = CANVAS.stackGap + spacing * 2;
  const badgeWidth = badgeDimensions("sm").badgeSize;
  const pointPadding = BLOCK.padX * 2 + BULLET_GEOMETRY.dot.width + BULLET.gap;
  const headerPadding = BLOCK.headerPadX * 2 + badgeWidth + BLOCK.iconGap;
  const minColumnWidth = CANVAS.colWidth * scale;
  const suppliedById = new Map(parameters.blocks.map(item => [item.block, item]));
  const blocks = BMC_BLOCKS.map(spec => {
    const supplied = suppliedById.get(spec.id);
    return { ...spec, title: supplied.title ?? localize(spec.title), points: supplied.points };
  });
  const measuredWidths = blocks.flatMap(({ title, points, id: block }) => {
    const titleWidth = wordFitWidth(title, titleStyle, { maxWidth: 0, wordCap: Infinity, measureText }) + headerPadding;
    const pointWidth = Math.max(0, ...points.map((point) => wordFitWidth(point, TYPE_SCALE.small, { maxWidth: 0, wordCap: Infinity, measureText })));
    const bottom = block === "cost-structure" || block === "revenue-streams";
    const requiredWidth = bottom && points.length > 1
      ? ((pointWidth + BULLET_GEOMETRY.dot.width + BULLET.gap) * 2 + BLOCK.padX * 2 + BLOCK.bottomColumnGap - colGap * 3) * 2 / 5
      : pointWidth + pointPadding;
    return [titleWidth, requiredWidth];
  });
  const colWidth = evenCeil(Math.max(minColumnWidth, ...measuredWidths));
  const innerWidth = colWidth * 5 + colGap * 4;
  const halfWidth = roundCoordinate((innerWidth - colGap) / 2);

  const measured = new Map();
  for (const entry of blocks) {
    const isBottom = entry.id === "cost-structure" || entry.id === "revenue-streams";
    measured.set(
      entry.id,
      measureBlockContent(entry, {
        width: isBottom ? halfWidth : colWidth,
        twoColumns: isBottom,
        measureText,
        titleStyle,
      }, localize),
    );
  }

  const kp = measured.get("key-partners");
  const ka = measured.get("key-activities");
  const kr = measured.get("key-resources");
  const vp = measured.get("value-propositions");
  const cr = measured.get("customer-relationships");
  const ch = measured.get("channels");
  const cs = measured.get("customer-segments");
  const cost = measured.get("cost-structure");
  const rev = measured.get("revenue-streams");

  const topStackMin = Math.max(ka.minHeight, cr.minHeight);
  const bottomStackMin = Math.max(kr.minHeight, ch.minHeight);
  const upperHeight = evenCeil(
    Math.max(
      BLOCK.minUpperHeight,
      kp.minHeight,
      vp.minHeight - CANVAS.crestRise,
      cs.minHeight,
      topStackMin + stackGap + bottomStackMin,
    ),
  );

  // Align the horizontal split seam cleanly across Key Activities/Resources and Customer Relationships/Channels.
  const evenSplit = Math.floor((upperHeight - stackGap) / 2);
  let topSplitHeight = evenSplit;
  if (topStackMin > evenSplit) topSplitHeight = topStackMin;
  else if (bottomStackMin > upperHeight - stackGap - evenSplit) {
    topSplitHeight = upperHeight - stackGap - bottomStackMin;
  }
  const bottomSplitHeight = upperHeight - stackGap - topSplitHeight;

  const bottomHeight = evenCeil(Math.max(BLOCK.minBottomHeight, cost.minHeight, rev.minHeight));

  const upperTop = padY + CANVAS.crestRise;
  const colX = (index) => roundCoordinate(padX + index * (colWidth + colGap));

  const midX = roundCoordinate(padX + innerWidth / 2);
  const leftBracketLength = roundCoordinate(midX - CANVAS.fulcrumClearance - padX);
  const rightBracketX = roundCoordinate(midX + CANVAS.fulcrumClearance);
  const rightBracketLength = roundCoordinate(padX + innerWidth - rightBracketX);

  const leftBracket = measureBracket({}, { length: leftBracketLength, shape: "curly", side: "bottom" });
  const rightBracket = measureBracket({}, { length: rightBracketLength, shape: "curly", side: "bottom" });

  const upperBottom = upperTop + upperHeight;
  const trussY = roundCoordinate(upperBottom + CANVAS.trussGapTop);
  const bottomTop = roundCoordinate(trussY + leftBracket.reach + CANVAS.trussGapBottom);

  const placements = [
    { block: kp, x: colX(0), y: upperTop, width: colWidth, height: upperHeight },
    { block: ka, x: colX(1), y: upperTop, width: colWidth, height: topSplitHeight },
    { block: kr, x: colX(1), y: upperTop + topSplitHeight + stackGap, width: colWidth, height: bottomSplitHeight },
    {
      block: vp,
      x: colX(2),
      y: padY,
      width: colWidth,
      height: upperHeight + CANVAS.crestRise,
      keystone: true,
    },
    { block: cr, x: colX(3), y: upperTop, width: colWidth, height: topSplitHeight },
    { block: ch, x: colX(3), y: upperTop + topSplitHeight + stackGap, width: colWidth, height: bottomSplitHeight },
    { block: cs, x: colX(4), y: upperTop, width: colWidth, height: upperHeight },
    { block: cost, x: padX, y: bottomTop, width: halfWidth, height: bottomHeight, twoColumns: true },
    {
      block: rev,
      x: roundCoordinate(padX + halfWidth + colGap),
      y: bottomTop,
      width: halfWidth,
      height: bottomHeight,
      twoColumns: true,
    },
  ];

  const width = evenCeil(padX * 2 + innerWidth);
  const height = evenCeil(bottomTop + bottomHeight + padY);

  return {
    width,
    height,
    padX,
    padY,
    midX,
    trussY,
    fulcrumY: roundCoordinate(trussY + leftBracket.reach / 2),
    leftBracket: { bracket: leftBracket, x: padX, y: trussY },
    rightBracket: { bracket: rightBracket, x: rightBracketX, y: trussY },
    placements,
    badgeSize: badgeDimensions("sm").badgeSize,
  };
}

function roleColors(theme, options) {
  const accent = options.accent ?? theme.colors.accent;
  const usePalette = (options.colors ?? "palette") === "palette";
  if (!usePalette) {
    return {
      value: accent,
      infrastructure: mixHex(accent, theme.colors.strong, 0.25),
      market: mixHex(accent, theme.colors.surface, 0.12),
      cost: mixHex(accent, theme.colors.strong, 0.4),
      revenue: accent,
    };
  }
  const palette = seriesColors(5, { palette: options.palette || theme.colors.palette, theme });
  return {
    value: palette[0],
    infrastructure: palette[1],
    market: palette[3],
    cost: palette[2],
    revenue: palette[4],
  };
}

function BlockPoints({ placement, dotColor }) {
  const { colors } = useTheme();
  const { block, x, y, width, height } = placement;
  const contentTop = roundCoordinate(y + block.headerHeight + BLOCK.padY);
  const bulletIndent = BULLET_GEOMETRY.dot.width + BULLET.gap;
  const hasTwoCols = block.columns.length === 2;
  const dividerX = hasTwoCols ? roundCoordinate(x + width / 2) : null;
  const dividerHeight = Math.max(12, roundCoordinate(height - block.headerHeight - BLOCK.padY * 2));

  return (
    <g>
      {block.columns.map((column, colIndex) => {
        const colX = roundCoordinate(
          x + BLOCK.padX + colIndex * (block.columnWidth + BLOCK.bottomColumnGap),
        );
        let cursorY = contentTop;
        return (
          <g key={colIndex}>
            {column.map((item, itemIndex) => {
              const itemY = roundCoordinate(cursorY);
              cursorY += item.text.height + BLOCK.pointGap;
              if (item.empty) {
                return (
                  <TextLines
                    key={itemIndex}
                    textLines={item.text}
                    x={colX}
                    y={itemY}
                    textColor={colors.muted}
                  />
                );
              }
              return (
                <g key={itemIndex}>
                  <Bullet
                    x={colX}
                    y={itemY}
                    lineSpacing={item.text.style.lineSpacing}
                    kind="dot"
                    color={dotColor}
                  />
                  <TextLines
                    textLines={item.text}
                    x={roundCoordinate(colX + bulletIndent)}
                    y={itemY}
                    textColor={colors.body}
                  />
                </g>
              );
            })}
          </g>
        );
      })}
      {hasTwoCols ? (
        <Divider
          x={dividerX}
          y={contentTop}
          length={dividerHeight}
          orientation="vertical"
          color={colors.edge}
        />
      ) : null}
    </g>
  );
}

function KeystoneCard({ placement, roleColor, badgeSize }) {
  const theme = useTheme();
  const { block, x, y, width, height } = placement;
  const c = CANVAS.crestChamfer;
  const outlinePoints = [
    [x + c, y],
    [x + width - c, y],
    [x + width, y + c],
    [x + width, y + height],
    [x, y + height],
    [x, y + c],
  ];
  const outerPath = roundedPolygonPath(outlinePoints, 6);
  const clipId = scopedId("bmc-keystone", [x, y, width, height]);
  const headerInk = textOn(roleColor);
  const bodyTint = accentTint(roleColor, theme);
  const titleX = roundCoordinate(x + BLOCK.headerPadX + badgeSize + BLOCK.iconGap);
  const titleY = roundCoordinate(y + (block.headerHeight - block.titleLines.height) / 2);
  const badgeY = roundCoordinate(y + (block.headerHeight - badgeSize) / 2);

  return (
    <g className="diagram-bmc-keystone">
      <defs>
        <clipPath id={clipId}>
          <path d={outerPath} />
        </clipPath>
      </defs>
      <path d={outerPath} fill={bodyTint} />
      <g clipPath={`url(#${clipId})`}>
        <rect x={x} y={y} width={width} height={block.headerHeight} fill={roleColor} />
      </g>
      <path d={outerPath} fill="none" stroke={mixHex(roleColor, theme.colors.edge, 0.55)} strokeWidth={1.5} />
      <Badge
        icon={block.icon}
        size="sm"
        radius="full"
        shell
        variant="tint"
        borderStyle="none"
        color={roleColor}
        x={roundCoordinate(x + BLOCK.headerPadX)}
        y={badgeY}
      />
      <TextLines
        textLines={block.titleLines}
        x={titleX}
        y={titleY}
        textColor={headerInk}
      />
      <BlockPoints placement={placement} dotColor={roleColor} />
    </g>
  );
}

function StandardBlockCard({ placement, roleColor, badgeSize }) {
  const theme = useTheme();
  const { block, x, y, width, height } = placement;
  const headerFill = accentTint(roleColor, theme);
  const paint = accentPaint(roleColor, "tint", theme);
  const titleX = roundCoordinate(x + BLOCK.headerPadX + badgeSize + BLOCK.iconGap);
  const titleY = roundCoordinate(y + (block.headerHeight - block.titleLines.height) / 2);
  const badgeY = roundCoordinate(y + (block.headerHeight - badgeSize) / 2);

  return (
    <g className="diagram-bmc-block">
      <Surface
        x={x}
        y={y}
        width={width}
        height={height}
        fill={theme.colors.surface}
        border={theme.colors.edge}
        header={{ height: block.headerHeight, fill: headerFill, rule: true }}
      />
      <Badge
        icon={block.icon}
        size="sm"
        radius="full"
        shell
        variant="tint"
        borderStyle="none"
        color={roleColor}
        x={roundCoordinate(x + BLOCK.headerPadX)}
        y={badgeY}
      />
      <TextLines
        textLines={block.titleLines}
        x={titleX}
        y={titleY}
        textColor={paint.text}
      />
      <BlockPoints placement={placement} dotColor={roleColor} />
    </g>
  );
}

export function Body({ layout: measured, options = {} }) {
  const theme = useTheme();
  const roles = roleColors(theme, options);
  const fulcrum = CANVAS.fulcrumHalf;
  const fulcrumPath = [
    `M${measured.midX} ${roundCoordinate(measured.fulcrumY - fulcrum)}`,
    `L${roundCoordinate(measured.midX + fulcrum)} ${measured.fulcrumY}`,
    `L${measured.midX} ${roundCoordinate(measured.fulcrumY + fulcrum)}`,
    `L${roundCoordinate(measured.midX - fulcrum)} ${measured.fulcrumY}Z`,
  ].join("");

  return (
    <g>
      <Surface
        x={0}
        y={0}
        width={measured.width}
        height={measured.height}
        fill={theme.colors.soft}
        border={theme.colors.edge}
      />

      {measured.placements.map((placement) =>
        placement.keystone ? (
          <KeystoneCard
            key={placement.block.id}
            placement={placement}
            roleColor={roles[placement.block.role]}
            badgeSize={measured.badgeSize}
          />
        ) : (
          <StandardBlockCard
            key={placement.block.id}
            placement={placement}
            roleColor={roles[placement.block.role]}
            badgeSize={measured.badgeSize}
          />
        ),
      )}

      <g className="diagram-bmc-truss">
        <Bracket
          bracket={measured.leftBracket.bracket}
          x={measured.leftBracket.x}
          y={measured.leftBracket.y}
          lineColor={theme.colors.line}
        />
        <Bracket
          bracket={measured.rightBracket.bracket}
          x={measured.rightBracket.x}
          y={measured.rightBracket.y}
          lineColor={theme.colors.line}
        />
        <path
          d={fulcrumPath}
          fill={accentTint(roles.value, theme)}
          stroke={roles.value}
          strokeWidth={1.5}
        />
      </g>
    </g>
  );
}

import React from "react";
import {
  Avatar,
  Bracket,
  Connector,
  LINE_WIDTHS,
  Marker,
  TYPE_SCALE,
  TitleBlock,
  accentTint,
  badgeDimensions,
  itemColors,
  markerExtent,
  measureAvatar,
  measureBracket,
  mixHex,
  personAvatar,
  personText,
  roundCoordinate,
  roundedRectPath,
  scopedId,
  useTheme,
  wrapEyebrow,
  wrapTitleBlock,
} from "svgdiagram-ai/kit";

// Card widths, banner crest geometry, avatar sizes, and internal padding for each tier.
const CARD = Object.freeze({
  radius: 12,
  shadowDx: 0,
  shadowDy: 3,
  shadowOpacity: 0.06,
  execWidth: 236,
  managerWidth: 206,
  reportWidth: 140,
  execPadX: 16,
  managerPadX: 14,
  reportPadX: 10,
  execBannerH: 46,
  managerBannerH: 42,
  reportBannerH: 34,
  crestCurve: 10,
  avatarCradlePad: 5,
  textGapTop: 10,
  padBottom: 14,
  reportPadBottom: 12,
  execAvatar: "lg",
  managerAvatar: "lg",
  reportAvatar: "md",
});

// Horizontal and vertical spacing between tiers, department columns, connectors, and brackets.
const TREE = Object.freeze({
  reportGap: 10,
  departmentGap: 20,
  bus1Drop: 24,
  bus1Rise: 24,
  bus2Drop: 18,
  bus2Rise: 20,
  connectorRadius: 8,
  head: Object.freeze({ length: 7, halfWidth: 4 }),
  markerSize: "sm",
  bracketGap: 10,
});

// Typography styles for executive/manager cards vs compact direct-report cards.
const LEAD_TEXT_STYLE = Object.freeze({
  title: TYPE_SCALE.title,
  description: TYPE_SCALE.small,
  gap: 3,
});

const REPORT_TEXT_STYLE = Object.freeze({
  title: TYPE_SCALE.bodyStrong,
  description: TYPE_SCALE.small,
  gap: 2,
});

function measurePortraitCard(person, { width, padX, bannerH, avatarSize, textStyle, padBottom, measureText }) {
  const avatarDim = badgeDimensions(avatarSize).badgeSize;
  const avatar = measureAvatar(personAvatar(person), { size: avatarSize, measureText });
  const textMaxWidth = width - padX * 2;
  const textBlock = wrapTitleBlock(personText(person), {
    maxWidth: textMaxWidth,
    wordCap: Infinity,
    measureText,
    style: textStyle,
  });
  const textTopOffset = bannerH + avatarDim / 2 + CARD.avatarCradlePad + CARD.textGapTop;
  const height = Math.ceil(textTopOffset + textBlock.height + padBottom);
  return {
    person,
    avatar,
    avatarSize,
    avatarDim,
    bannerH,
    textBlock,
    textTopOffset,
    width: Math.max(width, Math.ceil(textBlock.width + padX * 2)),
    height,
  };
}

export function layoutDepartmentPortraits({ leader, departments, members }, measureText) {
  const execCard = measurePortraitCard(leader, {
    width: CARD.execWidth,
    padX: CARD.execPadX,
    bannerH: CARD.execBannerH,
    avatarSize: CARD.execAvatar,
    textStyle: LEAD_TEXT_STYLE,
    padBottom: CARD.padBottom,
    measureText,
  });

  const deptGroups = departments.map((dept) => {
    const managerCard = measurePortraitCard(dept.leader, {
      width: CARD.managerWidth,
      padX: CARD.managerPadX,
      bannerH: CARD.managerBannerH,
      avatarSize: CARD.managerAvatar,
      textStyle: LEAD_TEXT_STYLE,
      padBottom: CARD.padBottom,
      measureText,
    });
    const deptMembers = members.filter((member) => member.department === dept.name);
    const reportCards = deptMembers.map((member) => measurePortraitCard(member, {
      width: CARD.reportWidth,
      padX: CARD.reportPadX,
      bannerH: CARD.reportBannerH,
      avatarSize: CARD.reportAvatar,
      textStyle: REPORT_TEXT_STYLE,
      padBottom: CARD.reportPadBottom,
      measureText,
    }));
    const reportWidth = Math.max(...reportCards.map((card) => card.width));
    const reportsSpan = reportCards.length * reportWidth + Math.max(0, reportCards.length - 1) * TREE.reportGap;
    const contentWidth = Math.max(managerCard.width, reportsSpan);
    const bracketLabel = wrapEyebrow(dept.name, { maxWidth: Math.max(80, contentWidth - 48), wordCap: Infinity, measureText });
    const columnWidth = Math.max(contentWidth, bracketLabel.width + 48);
    const inlineOk = bracketLabel.lines.length === 1 && bracketLabel.width <= columnWidth - 64;
    const bracket = measureBracket(
      { label: bracketLabel },
      {
        length: columnWidth,
        shape: "square",
        side: "bottom",
        labelPosition: inlineOk ? "inline" : "outside",
      },
    );
    return {
      name: dept.name,
      managerCard,
      reportCards,
      reportWidth,
      reportsSpan,
      columnWidth,
      bracket,
    };
  });

  // Equalize card heights within each tier so all managers and all direct reports align cleanly.
  const managerHeight = Math.max(...deptGroups.map((group) => group.managerCard.height));
  const reportHeight = Math.max(...deptGroups.flatMap((group) => group.reportCards.map((card) => card.height)));
  const maxBracketReach = Math.max(...deptGroups.map((group) => group.bracket.reach));

  const totalWidth = deptGroups.reduce((sum, group) => sum + group.columnWidth, 0)
    + Math.max(0, deptGroups.length - 1) * TREE.departmentGap;

  const execX = roundCoordinate((totalWidth - execCard.width) / 2);
  const execY = 0;
  const execCx = roundCoordinate(execX + execCard.width / 2);
  const execBottom = execY + execCard.height;
  const bus1Y = roundCoordinate(execBottom + TREE.bus1Drop);
  const managerY = roundCoordinate(bus1Y + TREE.bus1Rise);
  const managerBottom = managerY + managerHeight;
  const bus2Y = roundCoordinate(managerBottom + TREE.bus2Drop);
  const reportY = roundCoordinate(bus2Y + TREE.bus2Rise);
  const reportBottom = reportY + reportHeight;
  const bracketY = roundCoordinate(reportBottom + TREE.bracketGap);
  const totalHeight = Math.ceil(bracketY + maxBracketReach + 2);

  let cursorX = 0;
  const placedDepartments = deptGroups.map((group) => {
    const colX = roundCoordinate(cursorX);
    const colCx = roundCoordinate(colX + group.columnWidth / 2);
    const managerX = roundCoordinate(colCx - group.managerCard.width / 2);
    const reportsStartX = roundCoordinate(colCx - group.reportsSpan / 2);
    const reports = group.reportCards.map((card, index) => {
      const x = roundCoordinate(reportsStartX + index * (group.reportWidth + TREE.reportGap));
      return {
        ...card,
        height: reportHeight,
        x,
        y: reportY,
        cx: roundCoordinate(x + card.width / 2),
      };
    });
    cursorX += group.columnWidth + TREE.departmentGap;
    return {
      name: group.name,
      colX,
      colCx,
      columnWidth: group.columnWidth,
      manager: {
        ...group.managerCard,
        height: managerHeight,
        x: managerX,
        y: managerY,
        cx: colCx,
      },
      reports,
      bracket: group.bracket,
      bracketX: colX,
      bracketY,
    };
  });

  return {
    width: Math.ceil(totalWidth),
    height: totalHeight,
    exec: { ...execCard, x: execX, y: execY, cx: execCx },
    bus1Y,
    bus2Y,
    departments: placedDepartments,
    markerReach: markerExtent(TREE.markerSize),
  };
}

// One sculpted curved-crest portrait card with a concentric circular avatar cradle.
function PortraitCard({ card, color, tier, theme }) {
  const { x, y, width, height, bannerH, avatar, avatarDim, textBlock, textTopOffset } = card;
  const cx = roundCoordinate(x + width / 2);
  const cy = roundCoordinate(y + bannerH);
  const cardPath = roundedRectPath({ x, y, width, height, radius: CARD.radius });
  const clipId = scopedId("portrait-card", [x, y, width, height, tier]);

  const [lightRole, shadeRole] = theme.mode === "dark"
    ? [theme.colors.strong, theme.colors.surface]
    : [theme.colors.surface, theme.colors.strong];

  // Three-tier banner progression: deep anchor for executive, mid-tone for managers, pale tint for reports.
  const bannerFill = tier === "exec"
    ? mixHex(color, shadeRole, theme.mode === "dark" ? 0.1 : 0.18)
    : tier === "manager"
      ? color
      : accentTint(color, theme);
  const bannerSheen = tier === "report"
    ? mixHex(color, theme.colors.surface, theme.mode === "dark" ? 0.65 : 0.8)
    : mixHex(bannerFill, lightRole, 0.24);
  const crestStroke = tier === "report"
    ? mixHex(color, theme.colors.edge, 0.55)
    : lightRole;
  const crestStrokeOpacity = tier === "report" ? 0.8 : 0.3;

  const sideY = roundCoordinate(y + bannerH - CARD.crestCurve * 0.5);
  const dipY = roundCoordinate(y + bannerH + CARD.crestCurve);
  const bannerPath = `M${roundCoordinate(x)} ${roundCoordinate(y)}H${roundCoordinate(x + width)}V${sideY}Q${cx} ${dipY} ${roundCoordinate(x)} ${sideY}Z`;
  const crestCurvePath = `M${roundCoordinate(x)} ${sideY}Q${cx} ${dipY} ${roundCoordinate(x + width)} ${sideY}`;
  const sheenPath = `M${roundCoordinate(x)} ${roundCoordinate(y)}H${roundCoordinate(x + width * 0.68)}Q${roundCoordinate(x + width * 0.34)} ${roundCoordinate(y + bannerH * 0.72)} ${roundCoordinate(x)} ${roundCoordinate(y + bannerH * 0.62)}Z`;

  const cradleRadius = avatarDim / 2 + CARD.avatarCradlePad;
  const cradleRingColor = tier === "report"
    ? mixHex(color, theme.colors.edge, 0.45)
    : mixHex(color, theme.colors.surface, theme.mode === "dark" ? 0.35 : 0.45);
  const avatarX = roundCoordinate(cx - avatarDim / 2);
  const avatarY = roundCoordinate(cy - avatarDim / 2);

  return (
    <g className={`org-portrait-card org-portrait-card-${tier}`}>
      {theme.mode !== "dark" ? (
        <path
          d={roundedRectPath({ x: x + CARD.shadowDx, y: y + CARD.shadowDy, width, height, radius: CARD.radius })}
          fill={theme.colors.strong}
          fillOpacity={CARD.shadowOpacity}
        />
      ) : null}
      <defs>
        <clipPath id={clipId}>
          <path d={cardPath} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clipId})`}>
        <path d={cardPath} fill={theme.colors.surface} />
        <path d={bannerPath} fill={bannerFill} />
        <path d={sheenPath} fill={bannerSheen} fillOpacity={tier === "report" ? 0.55 : 0.32} />
        <path d={crestCurvePath} fill="none" stroke={crestStroke} strokeOpacity={crestStrokeOpacity} strokeWidth={LINE_WIDTHS.hairline} />
      </g>
      <path d={cardPath} fill="none" stroke={theme.colors.edge} strokeWidth={LINE_WIDTHS.hairline} />
      <circle cx={cx} cy={cy} r={cradleRadius} fill={theme.colors.surface} stroke={cradleRingColor} strokeWidth={LINE_WIDTHS.light} />
      <Avatar
        avatar={avatar}
        x={avatarX}
        y={avatarY}
        color={color}
        variant={tier === "exec" ? "solid" : "tint"}
        shape="circle"
        shell={false}
      />
      <TitleBlock
        titleBlock={textBlock}
        x={cx}
        y={roundCoordinate(y + textTopOffset)}
        anchor="middle"
      />
    </g>
  );
}

// Orthogonal reporting bus from one parent card bottom center to one or more child card top centers.
function ReportingBus({ parentX, parentBottom, busY, targets, markerReach }) {
  const trunkStartY = roundCoordinate(parentBottom + markerReach);
  const singleDirect = targets.length === 1 && Math.abs(targets[0].cx - parentX) < 0.5;
  return (
    <g className="org-reporting-bus">
      {singleDirect ? (
        <Connector
          x1={parentX}
          y1={trunkStartY}
          x2={targets[0].cx}
          y2={targets[0].y}
          lineWidth={LINE_WIDTHS.light}
          head={TREE.head}
        />
      ) : (
        <>
          <Connector
            x1={parentX}
            y1={trunkStartY}
            x2={parentX}
            y2={busY}
            lineWidth={LINE_WIDTHS.light}
          />
          {targets.map((target, index) => {
            const aligned = Math.abs(target.cx - parentX) < 0.5;
            return aligned ? (
              <Connector
                key={index}
                x1={parentX}
                y1={busY}
                x2={target.cx}
                y2={target.y}
                lineWidth={LINE_WIDTHS.light}
                head={TREE.head}
              />
            ) : (
              <Connector
                key={index}
                route="orthogonal"
                points={[
                  [parentX, busY],
                  [target.cx, busY],
                  [target.cx, target.y],
                ]}
                radius={TREE.connectorRadius}
                lineWidth={LINE_WIDTHS.light}
                head={TREE.head}
              />
            );
          })}
        </>
      )}
    </g>
  );
}

export function DepartmentPortraitsBody({ layout, options = {} }) {
  const theme = useTheme();
  const baseAccent = options.accent ?? theme.colors.accent;
  const palette = options.palette || theme.colors.palette;
  const deptColors = itemColors(layout.departments.length, {
    accent: baseAccent,
    colors: options.colors,
    palette,
  });
  const execColor = options.colors === "palette" ? theme.colors.strong : baseAccent;
  const execBottom = roundCoordinate(layout.exec.y + layout.exec.height);

  return (
    <g className="org-chart-department-portraits">
      <ReportingBus
        parentX={layout.exec.cx}
        parentBottom={execBottom}
        busY={layout.bus1Y}
        targets={layout.departments.map((dept) => dept.manager)}
        markerReach={layout.markerReach}
      />

      {layout.departments.map((dept) => (
        <ReportingBus
          key={`bus-${dept.name}`}
          parentX={dept.manager.cx}
          parentBottom={roundCoordinate(dept.manager.y + dept.manager.height)}
          busY={layout.bus2Y}
          targets={dept.reports}
          markerReach={layout.markerReach}
        />
      ))}

      <PortraitCard card={layout.exec} color={execColor} tier="exec" theme={theme} />

      {layout.departments.map((dept, index) => {
        const deptColor = deptColors[index];
        return (
          <g key={`dept-${dept.name}`} className="org-department-column">
            <PortraitCard card={dept.manager} color={deptColor} tier="manager" theme={theme} />
            {dept.reports.map((report, reportIndex) => (
              <PortraitCard
                key={`report-${dept.name}-${reportIndex}`}
                card={report}
                color={deptColor}
                tier="report"
                theme={theme}
              />
            ))}
            <Bracket
              bracket={dept.bracket}
              x={dept.bracketX}
              y={dept.bracketY}
              lineWidth={LINE_WIDTHS.hairline}
            />
          </g>
        );
      })}

      <Marker x={layout.exec.cx} y={execBottom} size={TREE.markerSize} kind="ring" color={execColor} />
      {layout.departments.map((dept, index) => (
        <Marker
          key={`port-${dept.name}`}
          x={dept.manager.cx}
          y={roundCoordinate(dept.manager.y + dept.manager.height)}
          size={TREE.markerSize}
          kind="ring"
          color={deptColors[index]}
        />
      ))}
    </g>
  );
}

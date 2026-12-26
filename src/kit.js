// Each primitive with the choice lists its props take (sizes, kinds, shapes, styles) and its own constants (defaults,
// gaps, line widths), so designs and stories enumerate and size against them rather than repeat them (docs/primitives.md).
export { Icon, ICON_PROPS } from "./primitives/icon.jsx";
export { StableIcon } from "./stable/stable-icon.jsx";
export { DASHES, LINE_CAPS, LINE_WIDTHS, ORIENTATIONS } from "./primitives/lines.js";
export { DEPTHS, FINISHES, SURFACE_DEPTHS, SURFACE_LIFTS } from "./primitives/finish.jsx";
export {
  BADGE_BORDER_STYLES, BADGE_COUNT, BADGE_COUNT_SIZES, BADGE_PROPS, BADGE_SHAPES, BADGE_SIZES, BADGE_SIZE_KEYS, BADGE_VARIANTS, Badge, badgeDimensions,
  measureBadgeLabel,
} from "./primitives/badge.jsx";
export { MARKER_CARRIER, MARKER_DOUBLE_RING, MARKER_KINDS, MARKER_PROPS, MARKER_SIZES, MARKER_SIZE_KEYS, Marker, markerDimensions, markerExtent, measureMarkerLabel } from "./primitives/marker.jsx";
export { PILL, PILL_PROPS, PILL_SIZES, PILL_SIZE_KEYS, Pill, measurePill } from "./primitives/pill.jsx";
export { AmountLabel, measureAmountLabel } from "./stable/amount-label.jsx";
export { CONNECTOR, CONNECTOR_HEAD, CONNECTOR_LABEL, CONNECTOR_PROPS, CONNECTOR_HEAD_STYLES, CONNECTOR_ROUTES, Connector, connectorLabelDimensions } from "./primitives/connector.jsx";
export { SURFACE, SURFACE_FINISHES, SURFACE_PROPS, Surface } from "./primitives/surface.jsx";
export { PROGRESS_BAR, PROGRESS_BAR_PROPS, PROGRESS_BAR_SIZES, PROGRESS_BAR_SIZE_KEYS, ProgressBar, measureProgressLabel } from "./primitives/progress-bar.jsx";
export { FLOW_SHAPE, FLOW_SHAPES, FLOW_SHAPE_PROPS, FlowShape, measureFlowShape } from "./primitives/flow-shape.jsx";
export { BULLET, BULLET_KINDS, BULLET_GEOMETRY, BULLET_PROPS, Bullet, measureBulletNumber } from "./primitives/bullet.jsx";
export { RATING, RATING_EMPTY_STYLES, RATING_PROPS, RATING_SHAPES, RATING_SIZES, RATING_SIZE_KEYS, Rating, ratingDimensions } from "./primitives/rating.jsx";
export {
  LEGEND_ITEM, LEGEND_ITEM_PROPS, LEGEND_ITEM_SHAPES, LEGEND_ITEM_SIZES, LEGEND_ITEM_SIZE_KEYS, LEGEND_VALUE_STYLE, LegendItem, legendColumns, measureLegendItem,
} from "./primitives/legend-item.jsx";
export { COLOR_SCALE, COLOR_SCALE_PROPS, ColorScale, measureColorScale } from "./primitives/color-scale.jsx";
export { AXIS, AXIS_PROPS, AXIS_SIDES, Axis, measureAxis } from "./primitives/axis.jsx";
export { CALLOUT, CALLOUT_MARKER, CALLOUT_PROPS, CALLOUT_ROUTES, CALLOUT_SIDES, Callout, measureCallout } from "./primitives/callout.jsx";
export { BRACKET, BRACKET_LABEL_POSITIONS, BRACKET_PROPS, BRACKET_SHAPES, BRACKET_SIDES, Bracket, measureBracket } from "./primitives/bracket.jsx";
export { DIVIDER, DIVIDER_PROPS, Divider } from "./primitives/divider.jsx";
export { AVATAR_INITIALS_SIZES, AVATAR_PROPS, AVATAR_SHAPES, Avatar, avatarColor, initials, measureAvatar } from "./primitives/avatar.jsx";
export { KEY_VALUE, KEY_VALUE_PROPS, KEY_VALUE_STYLE, KeyValue, measureKeyValue } from "./primitives/key-value.jsx";

export { TEXT_ANCHORS, TEXT_LINES_PROPS, TextLines, TitleBlock } from "./primitives/text-lines.jsx";
export { TITLE_BLOCK_STYLE, centeredBaseline, measureLines, wordFitWidth, wrapEyebrow, wrapLines, wrapTitleBlock } from "./text/text-blocks.js";
export { uppercaseText } from "./text/drawable-text.js";
export { spaceSeparatedWords } from "./text/line-breaks.js";
export { FONT_WEIGHTS, TYPE_SCALE } from "./text/type-scale.js";
export { TextFitError } from "./text/text-fit-error.js";
export { sumAmounts, sumAmountProducts, equalAmountSums, decimalIntegerGrid } from "./layout/amount-sum.js";
export { rationalNumber } from "./layout/rational-number.js";
export { sampleQuantile } from "./layout/sample-quantile.js";
export { intersectAmountLines } from "./layout/amount-lines.js";
export { amountFormatter, localeNumberFormat, percentageValue } from "./text/amount-format.js";
export { englishLabels } from "./library/label-formatter.js";
export { quotedText } from "./text/quoted-text.js";

export { evenCeil, roundCoordinate } from "./layout/coordinates.js";
export { arcPath, evenAngles, pointOnCircle, sectorPath } from "./layout/radial.js";
export { directedChordPath } from "./layout/directed-chord.js";
export { ribbonPath } from "./layout/ribbon.js";
export { extrudedWalls, offsetBand, twistLobes } from "./layout/band.js";
export { FEELINGS, FEELING_IDS } from "./stable/journey-feelings.js";
export { triangleContours } from "./layout/triangle-contours.js";
export { voronoiCells } from "./layout/voronoi-cells.js";
export { linearProgram } from "./layout/linear-program.js";
export { requireRepresentedPolygon, rationalText } from "./layout/half-plane-vertices.js";
export { cubeNetFaces } from "./layout/cube-net.js";
export { cutCornerBar, floorChannelOutline } from "./layout/floor-outlines.js";
export { boxFaces, castShadow, contactShadow, cylinderFaces, diagonalFloor, diagonalFloorPoint, extrusionFaces, flatFaceTransform, floorCirclePoint, frontFacingFootprint, intersectParts, isometricPaintOrder, isometricProjection, prismFaces, ringSectorFaces, ringSectorPaintOrder, shadowFootprint, unionParts, uprightFaceTransform, visibleParts } from "./layout/isometric.js";
export { criticalPath } from "./layout/critical-path.js";
export { BOOLEAN_VARIABLE_ID_PATTERN, karnaughMap } from "./layout/karnaugh-map.js";
export { anyBoxesOverlap, boxesOverlap, placeRadialLabel, radialBounds, radialBoxReach } from "./layout/radial-labels.js";
export { segmentBoxRange } from "./layout/segment-box.js";
export { gridCells, stackOffsets } from "./layout/grid.js";
export { layoutHeaderGrid } from "./layout/header-grid.js";
export { flowRows } from "./layout/flow-rows.js";
export { layoutFlow } from "./layout/flow-layout.js";
export { buildTree, flattenTree, spreadTree, topDownLinks } from "./layout/tidy-tree.js";
export { assignTracks, spreadPorts } from "./layout/layer-routing.js";
export { columnStacks, orderColumns } from "./layout/column-order.js";
export { layoutColumns } from "./layout/column-layout.js";
export { layoutGraph } from "./layout/graph-layout.js";
export { roundedPolygonPath, roundedRectPath, trapezoidPoints } from "./layout/polygon.js";
export { valuePosition, valueScale } from "./layout/value-scale.js";
export { squarify, stripRows } from "./layout/treemap.js";
export { encloseCircles, packCircles } from "./layout/circle-packing.js";

export { useTheme, withTheme } from "./themes/theme-context.js";
export { contrastRatio, mixHex, readableInk } from "./color/hex-color.js";
export {
  ACCENT_PALETTE, PAINT_VARIANTS, STATUS_TONES, STATUS_TONE_IDS, accentPaint, accentShade, accentTint, itemColors, paletteColor, prismFaceFills, rampColors, seriesColors, textOn,
} from "./color/palette.js";

export {
  NODE_ID_PROPERTIES, STABLE_RESPONSE_PROPERTIES, labelComparisonKey, optionalPercentage, optionalPresentationText, optionalText, optionalTimeLabel, optionalUnit, periodSpan, presentationText,
  requireAllOrNone, requireChoice, requireDistinctIdentifiers, requireDistinctText, requireIndex, requireKnownFields, requireList, requireObject, requirePeriodSpan, requiredIcon, requiredText, requiredExactText,
  validHierarchy, validPeriods,
} from "./stable/parameter-validation.js";
export { calendarDate, calendarDay, calendarMonths } from "./stable/calendar-days.js";
export { scheduleTasksSchema, validateScheduleTasks } from "./stable/schedule-tasks.js";
export { NODE_ICON_INSTRUCTION, presentationInstruction } from "./stable/instructions.js";
export { edgeSchema, nodeIds, nodeSchema, requireConnectedGraph, validEdges, validNode } from "./stable/graph-parameters.js";
export { PERSON_INSTRUCTION, PERSON_PROPERTIES, PERSON_SCHEMA, personAvatar, personText, settlePeople, validPerson } from "./stable/people.js";
export { ancestorTree, descendantTree, familyInstruction, familySchema, foundingUnion, lifespanText, requireEveryPerson, validFamily } from "./stable/family-tree.js";
export { MIND_MAP_ICON_INSTRUCTION, mindMapSchema, validMindMap } from "./stable/mind-map.js";
export { CONCEPT_MAP_TEXT, conceptLevels, conceptMapInstruction, conceptMapSchema, validConceptMap } from "./stable/concept-map.js";
export { MATRIX_AXIS_TEXT, matrixAxisSchema, validateMatrixAxis, measureMatrixAxis } from "./stable/matrix-axes.js";
export { SWOT_PARTS, SWOT_LABEL_MAX, SWOT_POINT_COUNT, swotSchema, validateSwot } from "./stable/swot.js";
export { FLOW_NODE_KINDS, branchingFlow, validFlowEdge } from "./stable/branching-flow.js";
export { FISHBONE_LIMITS, countedFishboneInstruction, countedFishboneSchema, fishboneInstruction, fishboneSchema, validCategorizedCauses, validCountedFishbone, validFishbone } from "./stable/fishbone.js";

export { DESIGN_STYLE_OPTIONS, LINE_STYLE_OPTIONS, TIMELINE_STYLE_OPTIONS, GRID_STYLE_OPTIONS, PERSON_STYLE_OPTIONS, cardShadowReach, hasDesignStyleOptions, styleGeometry, styleText, styleOptionSchema } from "./stable/design-styles.js";
export { styleFixtures } from "./styles/style-presets.js";

export { StylePersonCard } from "./stable/style-person-card.jsx";
export { StyleCard, StyleShape, styleCardFill, styleShapeFills } from "./stable/style-card.jsx";
export { SOLID_FACE_RADIUS, SolidShadow, StyleSolid } from "./stable/style-solid.jsx";
export { TwistShade } from "./stable/twist-shade.jsx";
export { StyleNodeCard, measureNodeCards } from "./stable/style-node-card.jsx";
export { LABEL_GAP, StyleLink, labelledLink } from "./stable/style-link.jsx";
export { GRAPH_LINK, graphDepth, layoutLinkedGraph } from "./stable/linked-graph.js";
export { PanelColumnsBody, layoutPanelColumns } from "./stable/panel-columns.jsx";

export { scopedId } from "./primitives/svg-ids.js";
export { placePointLabels } from "./layout/point-labels.js";
export { clipGeographicPolygons, featureBounds, geographicPath, groupRings, insidePolygon } from "./layout/geographic-geometry.js";
export { GEOGRAPHIC_FEATURES, GEOGRAPHIC_PROJECTIONS, GEOGRAPHY_PROVENANCE, geographicMap } from "./layout/geographic-map.js";
export { layoutGeographicKeys } from "./layout/geographic-keys.js";
export { geographicNodesSchema, validateGeographicNodes } from "./stable/geographic-nodes.js";
export { LOCATED_NODE_TEXT, LOCATED_VALUE_PROPERTIES, locatedNodesInstruction, locatedNodesSchema, validLocatedNodes, validLocatedValueLabels } from "./stable/located-nodes.js";
export { NUMERIC_AXIS_SCHEMA, PLOT_STYLE_OPTIONS, requiredNumber, validNumericAxis, requirePercentageTotal } from "./stable/chart-parameters.js";
export { measureNumericAxis, NumericAxis } from "./stable/numeric-axis.jsx";

export { spreadLabels } from "./layout/label-stacks.js";

export { layoutTextTable, TextTable, TABLE_STYLE_OPTIONS } from "./stable/text-table.jsx";

export { layoutScatter, ScatterBody } from "./stable/scatter-plot.jsx";
export { seriesSchema, validSeries } from "./stable/series-parameters.js";
export { SEGMENT_LIMITS, segmentsInstruction, segmentsSchema, validSegments } from "./stable/segment-parameters.js";
export { measureChartLabels, measureChartLegend, ChartLegend, PlotAnnotation, plotAnnotationCorners, layoutCategoryPlot, CategoryPlotAxes } from "./stable/category-plot.jsx";
export { layoutSeriesPlot, SeriesPlotBody } from "./stable/series-plot.jsx";
export { countShareText, sharesOf, shareTexts } from "./layout/amount-shares.js";
export { pieCallouts, pieSlices } from "./layout/pie-slices.js";

// Geometry engines (docs/primitives.md#geometry): each wraps one layout library behind validated input and a
// repeatable result.
export { SMOOTH_CURVES, monotoneTangents, smoothPath } from "./layout/curve.js";
export { seededRandom } from "./layout/seeded-random.js";
export { pathLength, pointAlongPath } from "./layout/path-points.js";
export { interiorLabelPoint } from "./layout/label-point.js";
export { densityContours } from "./layout/density-contours.js";
export { SANKEY_ALIGNMENTS, layoutSankey } from "./layout/sankey-layout.js";
export { layoutVenn } from "./layout/venn-layout.js";
export { layoutVoronoiTreemap } from "./layout/voronoi-treemap.js";
export { layoutForceGraph } from "./layout/force-graph.js";
export { layoutBeeswarm } from "./layout/beeswarm.js";

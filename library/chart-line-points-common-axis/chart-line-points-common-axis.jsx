import React from 'react';
import { layoutSeriesPlot, SeriesPlotBody } from 'svgdiagram-ai/kit';
export function renderBody(parameters, { measureText, options }) {
  const layout = layoutSeriesPlot(parameters, measureText, options, 'line');
  return {body: <SeriesPlotBody layout={layout} />, width:layout.width, height:layout.height};
}

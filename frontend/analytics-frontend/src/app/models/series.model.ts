export interface Series {
  id: string;
  name: string;
  sensorName: string | null;
  sensorName2?: string | null;
  assetId: string;
  seriesType: SeriesType;
  transformFunction?: TransformFunction;
  transformParams?: TransformParams;
  color: string;
  lineStyle: LineStyle;
  visible: boolean;
  data: DataPoint[];
}

export type SeriesType = 'raw' | 'derived';

export type TransformFunction =
  | 'difference'
  | 'ratio'
  | 'delta'
  | 'moving_avg'
  | 'moving_std'
  | 'normalize'
  | 'rate_of_change'
  | 'cumulative_sum';

export interface TransformParams {
  windowSize?: number;
}

export type LineStyle = 'solid' | 'dashed' | 'dotted';

export interface DataPoint {
  time: string;
  value: number;
}

export interface AddSeriesRequest {
  figureId: string;
  sensorName: string;
  assetId: string;
  seriesName?: string;
  color?: string;
}

export interface AddDerivedSeriesRequest {
  figureId: string;
  function: TransformFunction;
  sensor1: string;
  sensor2?: string;
  assetId: string;
  windowSize?: number;
  seriesName: string;
  color?: string;
}

export const CHART_COLORS = [
  '#1976d2',
  '#ff6b6b',
  '#4ecdc4',
  '#ffeb3b',
  '#9c27b0',
  '#ff9800',
  '#4caf50',
  '#e91e63',
  '#00bcd4',
  '#795548'
];

export function getNextColor(usedColors: string[]): string {
  for (const color of CHART_COLORS) {
    if (!usedColors.includes(color)) {
      return color;
    }
  }
  return CHART_COLORS[usedColors.length % CHART_COLORS.length];
}

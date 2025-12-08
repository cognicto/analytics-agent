import { Series } from './series.model';
import { Annotation } from './annotation.model';
import { Cursor } from './cursor.model';

export interface Figure {
  id: string;
  title: string;
  series: { [id: string]: Series };
  seriesOrder: string[];
  annotations: Annotation[];
  cursors: Cursor[];
  layout: FigureLayout;
  createdAt: string;
  updatedAt: string;
}

export interface FigureLayout {
  xAxisLabel: string;
  yAxisLabel: string;
  showLegend: boolean;
  showGrid: boolean;
  height?: number;
  margin?: {
    t: number;
    r: number;
    b: number;
    l: number;
  };
}

export interface CreateFigureRequest {
  title?: string;
  yAxisLabel?: string;
}

export interface FigureResponse {
  id: string;
  title: string;
  series: Series[];
  annotations: Annotation[];
  cursors: Cursor[];
}

export const defaultFigureLayout: FigureLayout = {
  xAxisLabel: 'Time',
  yAxisLabel: 'Value',
  showLegend: true,
  showGrid: true,
  margin: { t: 40, r: 20, b: 60, l: 60 }
};

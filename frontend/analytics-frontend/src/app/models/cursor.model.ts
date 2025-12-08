export interface Cursor {
  id: string;
  figureId: string;
  name: string;
  time: string;
  color: string;
  lineStyle: 'solid' | 'dashed' | 'dotted';
  createdAt: string;
}

export interface AddCursorRequest {
  figureId: string;
  cursorName: string;
  timestamp: string;
  color?: string;
}

export interface CursorDelta {
  cursor1: string;
  cursor2: string;
  timeDelta: number;
  timeDeltaFormatted: string;
  seriesDeltas: {
    seriesName: string;
    value1: number;
    value2: number;
    delta: number;
    percentChange: number;
  }[];
}

export const defaultCursorColor = '#4ecdc4';

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: ApiError;
}

export interface ApiError {
  code: string;
  message: string;
  details?: Record<string, unknown>;
}

export interface QueryRequest {
  query: string;
  sessionId?: string;
  context?: QueryContext;
}

export interface QueryContext {
  currentTimeRange?: {
    start: string;
    end: string;
  };
  activeFigures?: string[];
}

export interface QueryResponse {
  success: boolean;
  actions: QueryAction[];
  message: string;
  tokensUsed?: number;
}

export interface QueryAction {
  type: QueryActionType;
  figureId?: string;
  series?: {
    id: string;
    name: string;
    data: { time: string; value: number }[];
  };
  annotation?: {
    id: string;
    time: string;
    text: string;
  };
  cursor?: {
    id: string;
    name: string;
    time: string;
  };
  cursorDelta?: {
    timeDelta: string;
    valueDeltas: { series: string; delta: number }[];
  };
  timeRange?: {
    start: string;
    end: string;
  };
  session?: {
    id: string;
    name: string;
  };
}

export type QueryActionType =
  | 'create_figure'
  | 'display_series'
  | 'add_derived_series'
  | 'add_annotation'
  | 'add_cursor'
  | 'show_cursor_delta'
  | 'set_time_range'
  | 'save_session'
  | 'load_session'
  | 'remove_series'
  | 'remove_figure'
  | 'list_sensors'
  | 'list_assets'
  | 'list_sessions';

export interface UploadResponse {
  success: boolean;
  uploadId: string;
  sensorsCreated: {
    name: string;
    table: string;
    rows: number;
  }[];
  timeRange: {
    start: string;
    end: string;
  };
  totalRows: number;
}

export interface HealthResponse {
  status: 'healthy' | 'unhealthy';
  database: 'connected' | 'disconnected';
  modelLoaded: boolean;
  version: string;
}

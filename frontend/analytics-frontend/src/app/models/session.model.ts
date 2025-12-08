import { Figure } from './figure.model';
import { TimeRange } from './time-range.model';

export interface Session {
  id: string;
  name: string;
  description?: string;
  timeRange: TimeRange;
  figures: Figure[];
  createdAt: string;
  updatedAt: string;
}

export interface SessionSummary {
  id: string;
  name: string;
  description?: string;
  figureCount: number;
  createdAt: string;
}

export interface SaveSessionRequest {
  name: string;
  description?: string;
}

export interface LoadSessionResponse {
  id: string;
  name: string;
  timeRange: TimeRange;
  figures: Figure[];
}

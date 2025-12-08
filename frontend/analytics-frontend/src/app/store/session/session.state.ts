import { SessionSummary } from '../../models';

export interface SessionState {
  currentSessionId: string | null;
  currentSessionName: string | null;
  isDirty: boolean;
  availableSessions: SessionSummary[];
  loading: boolean;
  error: string | null;
}

export const initialSessionState: SessionState = {
  currentSessionId: null,
  currentSessionName: null,
  isDirty: false,
  availableSessions: [],
  loading: false,
  error: null
};

import { createAction, props } from '@ngrx/store';
import { Session, SessionSummary } from '../../models';

// Load Sessions List
export const loadSessions = createAction(
  '[Session] Load Sessions'
);

export const loadSessionsSuccess = createAction(
  '[Session] Load Sessions Success',
  props<{ sessions: SessionSummary[] }>()
);

export const loadSessionsFailure = createAction(
  '[Session] Load Sessions Failure',
  props<{ error: string }>()
);

// Load Session
export const loadSession = createAction(
  '[Session] Load Session',
  props<{ sessionId: string }>()
);

export const loadSessionByName = createAction(
  '[Session] Load Session By Name',
  props<{ sessionName: string }>()
);

export const loadSessionSuccess = createAction(
  '[Session] Load Session Success',
  props<{ session: Session }>()
);

export const loadSessionFailure = createAction(
  '[Session] Load Session Failure',
  props<{ error: string }>()
);

// Save Session
export const saveSession = createAction(
  '[Session] Save Session',
  props<{ name: string; description?: string }>()
);

export const saveSessionSuccess = createAction(
  '[Session] Save Session Success',
  props<{ sessionId: string; name: string }>()
);

export const saveSessionFailure = createAction(
  '[Session] Save Session Failure',
  props<{ error: string }>()
);

// Delete Session
export const deleteSession = createAction(
  '[Session] Delete Session',
  props<{ sessionId: string }>()
);

export const deleteSessionSuccess = createAction(
  '[Session] Delete Session Success',
  props<{ sessionId: string }>()
);

export const deleteSessionFailure = createAction(
  '[Session] Delete Session Failure',
  props<{ error: string }>()
);

// New Session
export const newSession = createAction(
  '[Session] New Session'
);

// Dirty State
export const markSessionDirty = createAction(
  '[Session] Mark Session Dirty'
);

export const markSessionClean = createAction(
  '[Session] Mark Session Clean'
);

// Error Handling
export const clearSessionError = createAction(
  '[Session] Clear Session Error'
);

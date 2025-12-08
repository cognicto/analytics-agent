import { createReducer, on } from '@ngrx/store';
import { initialSessionState, SessionState } from './session.state';
import * as SessionActions from './session.actions';

export const sessionReducer = createReducer(
  initialSessionState,

  // Load Sessions List
  on(SessionActions.loadSessions, (state): SessionState => ({
    ...state,
    loading: true,
    error: null
  })),

  on(SessionActions.loadSessionsSuccess, (state, { sessions }): SessionState => ({
    ...state,
    availableSessions: sessions,
    loading: false
  })),

  on(SessionActions.loadSessionsFailure, (state, { error }): SessionState => ({
    ...state,
    loading: false,
    error
  })),

  // Load Session
  on(SessionActions.loadSession, (state): SessionState => ({
    ...state,
    loading: true,
    error: null
  })),

  on(SessionActions.loadSessionByName, (state): SessionState => ({
    ...state,
    loading: true,
    error: null
  })),

  on(SessionActions.loadSessionSuccess, (state, { session }): SessionState => ({
    ...state,
    currentSessionId: session.id,
    currentSessionName: session.name,
    isDirty: false,
    loading: false
  })),

  on(SessionActions.loadSessionFailure, (state, { error }): SessionState => ({
    ...state,
    loading: false,
    error
  })),

  // Save Session
  on(SessionActions.saveSession, (state): SessionState => ({
    ...state,
    loading: true,
    error: null
  })),

  on(SessionActions.saveSessionSuccess, (state, { sessionId, name }): SessionState => ({
    ...state,
    currentSessionId: sessionId,
    currentSessionName: name,
    isDirty: false,
    loading: false
  })),

  on(SessionActions.saveSessionFailure, (state, { error }): SessionState => ({
    ...state,
    loading: false,
    error
  })),

  // Delete Session
  on(SessionActions.deleteSession, (state): SessionState => ({
    ...state,
    loading: true,
    error: null
  })),

  on(SessionActions.deleteSessionSuccess, (state, { sessionId }): SessionState => ({
    ...state,
    availableSessions: state.availableSessions.filter(s => s.id !== sessionId),
    currentSessionId: state.currentSessionId === sessionId ? null : state.currentSessionId,
    currentSessionName: state.currentSessionId === sessionId ? null : state.currentSessionName,
    loading: false
  })),

  on(SessionActions.deleteSessionFailure, (state, { error }): SessionState => ({
    ...state,
    loading: false,
    error
  })),

  // New Session
  on(SessionActions.newSession, (state): SessionState => ({
    ...state,
    currentSessionId: null,
    currentSessionName: null,
    isDirty: false
  })),

  // Dirty State
  on(SessionActions.markSessionDirty, (state): SessionState => ({
    ...state,
    isDirty: true
  })),

  on(SessionActions.markSessionClean, (state): SessionState => ({
    ...state,
    isDirty: false
  })),

  // Error Handling
  on(SessionActions.clearSessionError, (state): SessionState => ({
    ...state,
    error: null
  }))
);

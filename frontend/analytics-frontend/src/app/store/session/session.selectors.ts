import { createFeatureSelector, createSelector } from '@ngrx/store';
import { SessionState } from './session.state';

export const selectSessionState = createFeatureSelector<SessionState>('session');

export const selectCurrentSessionId = createSelector(
  selectSessionState,
  (state) => state.currentSessionId
);

export const selectCurrentSessionName = createSelector(
  selectSessionState,
  (state) => state.currentSessionName
);

export const selectIsSessionDirty = createSelector(
  selectSessionState,
  (state) => state.isDirty
);

export const selectAvailableSessions = createSelector(
  selectSessionState,
  (state) => state.availableSessions
);

export const selectSessionLoading = createSelector(
  selectSessionState,
  (state) => state.loading
);

export const selectSessionError = createSelector(
  selectSessionState,
  (state) => state.error
);

export const selectHasCurrentSession = createSelector(
  selectCurrentSessionId,
  (id) => id !== null
);

export const selectSessionDisplayName = createSelector(
  selectCurrentSessionName,
  selectIsSessionDirty,
  (name, isDirty) => {
    if (!name) return 'Untitled Session';
    return isDirty ? `${name} *` : name;
  }
);

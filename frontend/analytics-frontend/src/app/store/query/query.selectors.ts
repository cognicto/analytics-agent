import { createFeatureSelector, createSelector } from '@ngrx/store';
import { QueryState } from './query.state';

export const selectQueryState = createFeatureSelector<QueryState>('query');

export const selectCurrentQuery = createSelector(
  selectQueryState,
  (state) => state.currentQuery
);

export const selectIsProcessing = createSelector(
  selectQueryState,
  (state) => state.isProcessing
);

export const selectQueryHistory = createSelector(
  selectQueryState,
  (state) => state.history
);

export const selectLastError = createSelector(
  selectQueryState,
  (state) => state.lastError
);

export const selectLastMessage = createSelector(
  selectQueryState,
  (state) => state.lastMessage
);

export const selectRecentQueries = createSelector(
  selectQueryHistory,
  (history) => history.slice(0, 10)
);

export const selectSuccessfulQueries = createSelector(
  selectQueryHistory,
  (history) => history.filter(h => h.success)
);

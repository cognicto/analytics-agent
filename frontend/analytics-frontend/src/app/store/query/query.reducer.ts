import { createReducer, on } from '@ngrx/store';
import { initialQueryState, QueryState, QueryHistoryItem } from './query.state';
import * as QueryActions from './query.actions';

function generateId(): string {
  return `query_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

export const queryReducer = createReducer(
  initialQueryState,

  on(QueryActions.setCurrentQuery, (state, { query }): QueryState => ({
    ...state,
    currentQuery: query
  })),

  on(QueryActions.submitQuery, (state, { query }): QueryState => ({
    ...state,
    currentQuery: query,
    isProcessing: true,
    lastError: null
  })),

  on(QueryActions.submitQuerySuccess, (state, { response }): QueryState => {
    const historyItem: QueryHistoryItem = {
      id: generateId(),
      query: state.currentQuery,
      timestamp: new Date().toISOString(),
      success: response.success,
      message: response.message
    };

    return {
      ...state,
      isProcessing: false,
      currentQuery: '',
      lastMessage: response.message,
      lastError: null,
      history: [historyItem, ...state.history].slice(0, 50) // Keep last 50 queries
    };
  }),

  on(QueryActions.submitQueryFailure, (state, { error }): QueryState => {
    const historyItem: QueryHistoryItem = {
      id: generateId(),
      query: state.currentQuery,
      timestamp: new Date().toISOString(),
      success: false,
      message: error
    };

    return {
      ...state,
      isProcessing: false,
      lastError: error,
      lastMessage: null,
      history: [historyItem, ...state.history].slice(0, 50)
    };
  }),

  on(QueryActions.clearQueryError, (state): QueryState => ({
    ...state,
    lastError: null
  })),

  on(QueryActions.clearQueryHistory, (state): QueryState => ({
    ...state,
    history: []
  }))
);

import { createAction, props } from '@ngrx/store';
import { QueryResponse } from '../../models';

export const setCurrentQuery = createAction(
  '[Query] Set Current Query',
  props<{ query: string }>()
);

export const submitQuery = createAction(
  '[Query] Submit Query',
  props<{ query: string }>()
);

export const submitQuerySuccess = createAction(
  '[Query] Submit Query Success',
  props<{ response: QueryResponse }>()
);

export const submitQueryFailure = createAction(
  '[Query] Submit Query Failure',
  props<{ error: string }>()
);

export const clearQueryError = createAction(
  '[Query] Clear Query Error'
);

export const clearQueryHistory = createAction(
  '[Query] Clear Query History'
);

export const replayQuery = createAction(
  '[Query] Replay Query',
  props<{ historyId: string }>()
);

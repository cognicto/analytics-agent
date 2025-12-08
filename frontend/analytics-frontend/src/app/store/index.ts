import { isDevMode } from '@angular/core';
import { ActionReducerMap, MetaReducer } from '@ngrx/store';
import { AppState } from './app.state';

import { figuresReducer } from './figures/figures.reducer';
import { timeRangeReducer } from './time-range/time-range.reducer';
import { queryReducer } from './query/query.reducer';
import { sessionReducer } from './session/session.reducer';
import { sensorsReducer } from './sensors/sensors.reducer';

export const reducers: ActionReducerMap<AppState> = {
  figures: figuresReducer,
  timeRange: timeRangeReducer,
  query: queryReducer,
  session: sessionReducer,
  sensors: sensorsReducer
};

export const metaReducers: MetaReducer<AppState>[] = isDevMode() ? [] : [];

// Re-export state interfaces
export * from './app.state';
export * from './figures/figures.state';
export * from './time-range/time-range.state';
export * from './query/query.state';
export * from './session/session.state';
export * from './sensors/sensors.state';

// Re-export actions
export * as FiguresActions from './figures/figures.actions';
export * as TimeRangeActions from './time-range/time-range.actions';
export * as QueryActions from './query/query.actions';
export * as SessionActions from './session/session.actions';
export * as SensorsActions from './sensors/sensors.actions';

// Re-export selectors
export * from './figures/figures.selectors';
export * from './time-range/time-range.selectors';
export * from './query/query.selectors';
export * from './session/session.selectors';
export * from './sensors/sensors.selectors';

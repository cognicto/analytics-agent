import { createReducer, on } from '@ngrx/store';
import { initialTimeRangeState, TimeRangeState } from './time-range.state';
import * as TimeRangeActions from './time-range.actions';
import { getRelativeTimeRange } from '../../models';

export const timeRangeReducer = createReducer(
  initialTimeRangeState,

  on(TimeRangeActions.setTimeRange, (state, { start, end }): TimeRangeState => ({
    ...state,
    start,
    end,
    isRelative: false,
    relativeValue: null
  })),

  on(TimeRangeActions.setRelativeTimeRange, (state, { relativeValue }): TimeRangeState => {
    const { start, end } = getRelativeTimeRange(relativeValue);
    return {
      ...state,
      start,
      end,
      isRelative: true,
      relativeValue
    };
  }),

  on(TimeRangeActions.toggleSyncEnabled, (state): TimeRangeState => ({
    ...state,
    syncEnabled: !state.syncEnabled
  })),

  on(TimeRangeActions.setSyncEnabled, (state, { enabled }): TimeRangeState => ({
    ...state,
    syncEnabled: enabled
  })),

  on(TimeRangeActions.refreshRelativeTimeRange, (state): TimeRangeState => {
    if (!state.isRelative || !state.relativeValue) {
      return state;
    }
    const { start, end } = getRelativeTimeRange(state.relativeValue);
    return {
      ...state,
      start,
      end
    };
  }),

  on(TimeRangeActions.zoomToRange, (state, { start, end }): TimeRangeState => ({
    ...state,
    start,
    end,
    isRelative: false,
    relativeValue: null
  })),

  on(TimeRangeActions.resetTimeRange, (): TimeRangeState => initialTimeRangeState)
);

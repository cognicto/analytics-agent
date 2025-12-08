import { createFeatureSelector, createSelector } from '@ngrx/store';
import { TimeRangeState } from './time-range.state';
import { formatTimeRange } from '../../models';

export const selectTimeRangeState = createFeatureSelector<TimeRangeState>('timeRange');

export const selectTimeRange = createSelector(
  selectTimeRangeState,
  (state) => ({
    start: state.start,
    end: state.end,
    isRelative: state.isRelative,
    relativeValue: state.relativeValue
  })
);

export const selectTimeRangeStart = createSelector(
  selectTimeRangeState,
  (state) => state.start
);

export const selectTimeRangeEnd = createSelector(
  selectTimeRangeState,
  (state) => state.end
);

export const selectIsRelativeTimeRange = createSelector(
  selectTimeRangeState,
  (state) => state.isRelative
);

export const selectRelativeTimeValue = createSelector(
  selectTimeRangeState,
  (state) => state.relativeValue
);

export const selectSyncEnabled = createSelector(
  selectTimeRangeState,
  (state) => state.syncEnabled
);

export const selectFormattedTimeRange = createSelector(
  selectTimeRange,
  (range) => formatTimeRange(range)
);

export const selectTimeRangeDuration = createSelector(
  selectTimeRangeState,
  (state) => {
    const start = new Date(state.start).getTime();
    const end = new Date(state.end).getTime();
    return end - start;
  }
);

import { createAction, props } from '@ngrx/store';
import { RelativeTimeValue } from '../../models';

export const setTimeRange = createAction(
  '[Time Range] Set Time Range',
  props<{ start: string; end: string }>()
);

export const setRelativeTimeRange = createAction(
  '[Time Range] Set Relative Time Range',
  props<{ relativeValue: RelativeTimeValue }>()
);

export const toggleSyncEnabled = createAction(
  '[Time Range] Toggle Sync Enabled'
);

export const setSyncEnabled = createAction(
  '[Time Range] Set Sync Enabled',
  props<{ enabled: boolean }>()
);

export const refreshRelativeTimeRange = createAction(
  '[Time Range] Refresh Relative Time Range'
);

export const zoomToRange = createAction(
  '[Time Range] Zoom To Range',
  props<{ start: string; end: string }>()
);

export const resetTimeRange = createAction(
  '[Time Range] Reset Time Range'
);

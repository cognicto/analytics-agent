import { createAction, props } from '@ngrx/store';
import { Sensor, Asset } from '../../models';

// Load Sensors
export const loadSensors = createAction(
  '[Sensors] Load Sensors',
  props<{ assetId?: string }>()
);

export const loadSensorsSuccess = createAction(
  '[Sensors] Load Sensors Success',
  props<{ sensors: Sensor[] }>()
);

export const loadSensorsFailure = createAction(
  '[Sensors] Load Sensors Failure',
  props<{ error: string }>()
);

// Load Assets
export const loadAssets = createAction(
  '[Sensors] Load Assets'
);

export const loadAssetsSuccess = createAction(
  '[Sensors] Load Assets Success',
  props<{ assets: Asset[] }>()
);

export const loadAssetsFailure = createAction(
  '[Sensors] Load Assets Failure',
  props<{ error: string }>()
);

// Select Asset
export const selectAsset = createAction(
  '[Sensors] Select Asset',
  props<{ assetId: string | null }>()
);

// Clear Error
export const clearSensorsError = createAction(
  '[Sensors] Clear Error'
);

// Refresh (after upload)
export const refreshSensorsAndAssets = createAction(
  '[Sensors] Refresh Sensors And Assets'
);
